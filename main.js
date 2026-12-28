'use strict'
const {app,BrowserWindow,WebContentsView,Tray,Menu,nativeImage,screen,shell,ipcMain,clipboard}=require('electron')
const fs=require('node:fs'),path=require('node:path')
const market=require('./market')
const updates=require('./updates')
const checkRelease=updates.checker(app.getVersion())
const exchange=require('./exchange')
const hotkey=require('./hotkey')
app.setAppUserModelId('Assay.PriceCheck')
const icon=path.join(__dirname,'assay.ico')
const configFile=path.join(app.getPath('userData'),'settings.json')
let settings={league:'Conquerors of Wraeclast',currency:'All',auto:true,scout:true,width:456,shortcut:hotkey.defaultKey}
function options(input){
  return {league:typeof input.league==='string'&&input.league.trim()&&input.league.length<=95?input.league.trim():settings.league,
    shortcut:hotkey.binding(input.shortcut)?input.shortcut:hotkey.defaultKey,
    currency:['All','Divine','Exalted','Chaos'].includes(input.currency)?input.currency:'All',
    auto:input.auto!==false,scout:input.scout!==false,width:Math.round(Math.max(390,Math.min(690,Number(input.width)||456)))}
}
try{settings=options(JSON.parse(fs.readFileSync(configFile,'utf8')))}catch{}
let win,tray,trade,quitting=false,stopKeys,ready=false,latest=null,current=null,revision=0,scheduled=null,next=0,showPage=false,hotStatus='Standby',lastURL=''
function push(type,payload){
  if(ready&&!win.isDestroyed())win.webContents.send('assay-event',type,payload)
}
function restore(){
  if(!win||win.isDestroyed())return
  if(win.isMinimized())win.restore()
  win.show()
  win.focus()
}
function layout(){
  if(!trade||win.isDestroyed())return
  const [width,height]=win.getContentSize()
  const left=Math.min(width-390,settings.width)
  trade.setBounds({x:left+5,y:100,width:Math.max(1,width-left-5),height:Math.max(1,height-100)})
  trade.webContents.setZoomFactor(Math.max(.65,Math.min(1,(width-left-5)/1160)))
  push('layout',left)
}
function clearPage(){
  clearTimeout(scheduled);scheduled=null
  showPage=false
  if(trade)trade.setVisible(false)
  push('page',{state:'idle'})
}
function updateStatus(){
  tray.setToolTip('Assay  •  '+settings.shortcut+' in Path of Exile 2  •  '+hotStatus)
  push('hot',hotStatus)
}
async function readItem(auto){
  const before=revision
  try{
    const raw=await clipboard.readText()
    if(before===revision&&!quitting)receive(raw,auto)
  }catch{
    if(!quitting){restore();push('error','Clipboard unavailable. Copy the item and try again.')}
  }
}
function receive(raw,auto){
  clearPage()
  revision++
  current=null
  try{current=market.parse(raw)}catch(e){
    latest=null
    push('empty',e.message)
    restore()
    return
  }
  latest={item:current,revision,auto:auto&&settings.auto,scout:auto&&settings.scout}
  push('item',latest)
  restore()
}
function createTrade(){
  trade=new WebContentsView({webPreferences:{partition:'persist:officialtrade',sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,allowRunningInsecureContent:false}})
  trade.setBackgroundColor('#101010')
  trade.setVisible(false)
  win.contentView.addChildView(trade)
  const wc=trade.webContents
  wc.session.setPermissionRequestHandler((_wc,_p,cb)=>cb(false))
  wc.session.setPermissionCheckHandler(()=>false)
  wc.session.on('will-download',event=>event.preventDefault())
  wc.on('will-navigate',(e,url)=>{if(!url.startsWith('https://'))e.preventDefault()})
  wc.on('will-redirect',(e,url)=>{if(!url.startsWith('https://'))e.preventDefault()})
  wc.setWindowOpenHandler(({url})=>{
    if(url.startsWith('https://'))setImmediate(()=>{if(showPage&&!wc.isDestroyed())wc.loadURL(url).catch(()=>{})})
    return {action:'deny'}
  })
  wc.on('did-start-loading',()=>{if(showPage)push('page',{state:'loading'})})
  wc.on('did-navigate',(_e,url)=>{
    if(showPage&&url.startsWith('https://'))push('origin',new URL(url).origin)
  })
  wc.on('did-stop-loading',()=>{
    if(showPage)push('page',{state:'visible',origin:wc.getURL().startsWith('https://')?new URL(wc.getURL()).origin:''})
  })
  wc.on('render-process-gone',()=>{clearPage();push('error','Trade view stopped. Search again to reconnect.')})
  layout()
}
function request(url,external=false){
  clearTimeout(scheduled);scheduled=null
  const wait=next-Date.now()
  if(wait>0){
    if(!external)clearPage()
    push('wait',next)
    scheduled=setTimeout(()=>request(url,external),wait+15)
    return
  }
  next=Date.now()+6000
  push('wait',next)
  lastURL=url
  if(external){shell.openExternal(url).catch(()=>push('error','Unable to open your browser.'));return}
  if(!trade)createTrade()
  showPage=true
  trade.setVisible(true)
  push('page',{state:'loading'})
  layout()
  trade.webContents.loadURL(url).catch(e=>{
    if(e.code!=='ERR_ABORTED'&&showPage&&url===lastURL){
      push('error','Check the trade page or use Open in browser.')
    }
  })
}
function setup(){
  const {width,height}=screen.getPrimaryDisplay().workAreaSize
  win=new BrowserWindow({width:Math.min(1860,width-32),height:Math.min(1110,height-38),minWidth:930,minHeight:620,show:false,
    backgroundColor:'#101112',title:'Assay',icon,titleBarStyle:'hidden',titleBarOverlay:{color:'#101112',symbolColor:'#ddd3bc',height:51},
    webPreferences:{preload:path.join(__dirname,'preload.js'),contextIsolation:true,sandbox:true,nodeIntegration:false,backgroundThrottling:false}})
  Menu.setApplicationMenu(null)
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.on('resize',layout)
  win.on('close',event=>{
    if(!quitting&&tray){event.preventDefault();win.hide()}
  })
  win.on('query-session-end',()=>{quitting=true})
  win.on('closed',()=>{if(trade&&!trade.webContents.isDestroyed())trade.webContents.close()})
  tray=new Tray(nativeImage.createFromPath(path.join(__dirname,'mark.png')).resize({width:32,height:32}))
  tray.setContextMenu(Menu.buildFromTemplate([{label:'Open Assay',click:restore},{label:'Check clipboard',click:()=>readItem(false)},{type:'separator'},{label:'Quit Assay',click:()=>app.quit()}]))
  tray.on('click',restore)
  updateStatus()
  ipcMain.handle('assay',async(e,action,data)=>{
    if(e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('Untrusted request')
    switch(action){
      case 'check-release':return checkRelease()
      case 'releases':return shell.openExternal(updates.releases)
      case 'coffee':if(updates.support)return shell.openExternal(updates.support);return
      case 'init':
        ready=true
        return {settings,hotStatus,coffee:!!updates.support,names:exchange.names,latest:current?{...latest,auto:false,scout:false}:null,next}
      case 'shortcut':{
        if(settings.shortcut===data)return ''
        const reason=hotkey.validate(win,data)
        if(reason)return reason
        const updated={...settings,shortcut:data}
        try{fs.writeFileSync(configFile,JSON.stringify(updated))}catch{return 'Could not save the shortcut.'}
        settings=updated
        bindShortcut()
        return ''
      }
      case 'settings':
        settings=options({...data,shortcut:settings.shortcut})
        layout()
        try{fs.writeFileSync(configFile,JSON.stringify(settings))}catch{push('error','Preferences could not be saved.')}
        return settings
      case 'width':
        settings.width=options({...settings,width:data}).width
        layout();return
      case 'read':return readItem(false)
      case 'lookup':{
        try{receive(exchange.lookup(data),true)}catch(e){push('error',e.message)}
        return
      }
      case 'quote':{
        if(data!==revision||!current?.exchange)return null
        try{return await exchange.quote(current,settings.league)}
        catch(err){return {error:err.message}}
      }
      case 'preview':receive(require('./sample.json').text,false);return
      case 'home':request(market.home(settings.league));return
      case 'reset':clearPage();current=null;latest=null;revision++;return
      case 'scout':
        if(data!==revision||!current?.name)return ''
        try{return await market.scout(current,settings.league)}catch(err){return err.message}
      case 'external':
        if(!current){request(market.home(settings.league),true);return}
      case 'search':
        if(!current||revision!==data.revision)return
        request(market.link(current,settings.league,settings.currency,data.choices,data.listed===true),action==='external')
        return
    }
  })
  win.once('ready-to-show',()=>restore())
  win.loadFile('index.html')
  bindShortcut()
}
function bindShortcut(){
  stopKeys?.()
  stopKeys=hotkey.start(win,()=>readItem(true),msg=>{restore();push('error',msg)},state=>{hotStatus=state;updateStatus()},settings.shortcut)
}
if(!app.requestSingleInstanceLock())app.quit()
else{
  app.on('second-instance',restore)
  app.on('before-quit',()=>{
    quitting=true
    clearTimeout(scheduled)
    stopKeys?.()
    tray?.destroy()
  })
  app.whenReady().then(setup)
}

