'use strict'
const $=id=>document.getElementById(id)
const send=window.assay.send
let prefs,item=null,revision=0,choices=[],next=0,selectedSample=false
let rates=null,listed=false,quoteID=0
const modes=['≤','=','>','Any'],descriptions=['At most this roll','Exactly this roll','Strictly higher','Require the stat at any value']
const note=s=>$('message').textContent=s
function text(tag,content,cl){
 const el=document.createElement(tag);el.textContent=content
 if(cl)el.className=cl
 return el
}
function store(){
 prefs.league=$('league').value.trim()||prefs.league
 $('league').value=prefs.league
 prefs.currency=$('currency').value
 prefs.auto=$('auto').checked
 prefs.scout=$('scoutOn').checked
 return send('settings',prefs)
}
function width(w){document.documentElement.style.setProperty('--left',Math.min(innerWidth-390,w)+'px')}
const split=$('divider')
split.onpointerdown=e=>{split.setPointerCapture(e.pointerId);split.classList.add('drag')}
split.onpointermove=e=>{
 if(!split.hasPointerCapture(e.pointerId))return
 prefs.width=Math.round(Math.max(390,Math.min(innerWidth-390,690,e.clientX)))
 width(prefs.width);send('width',prefs.width)
}
split.onlostpointercapture=()=>{split.classList.remove('drag');store()}
window.onresize=()=>width(prefs.width)
function timer(){
 const t=Math.ceil((next-Date.now())/1000)
 $('go').disabled=!item||t>0
 $('go').querySelector('span').textContent=t>0?'Search in '+t+'s':'Search trade'
}
setInterval(timer,250)
function reset(){
 choices=(item?.groups||[]).map(g=>({on:g.defaultOn,mode:g.numeric?'≤':'Any'}))
 render()
}
function render(){
 $('equipment').hidden=!!item?.exchange
 $('rates').hidden=!item?.exchange
 const groups=item?.groups||[]
 const n=choices.filter(x=>x.on).length
 $('total').textContent=item?n+' / '+groups.length:''
 $('reset').disabled=!item
 $('guide').hidden=!!item
 $('groups').replaceChildren()
 $('bulk').replaceChildren()
 for(const [i,mode] of modes.entries()){
   const b=text('button',mode);b.disabled=!n;b.title=descriptions[i]
   b.classList.toggle('active',!!n&&choices.every((c,j)=>!c.on||!groups[j].numeric||c.mode===mode))
   b.onclick=()=>{choices.forEach((c,j)=>{if(c.on&&groups[j].numeric)c.mode=mode});render()}
   $('bulk').append(b)
 }
 groups.forEach((g,i)=>{
  const c=choices[i],row=text('div','','affix'+(c.on?'':' off')),label=text('label','')
  const input=document.createElement('input');input.type='checkbox';input.checked=c.on
  input.onchange=()=>{c.on=input.checked;render()}
  const body=text('span','')
  const combined=g.lines.some(m=>m.combined)
  const tag=text('em',g.label+(combined?' · total':''),g.label.toLowerCase())
  body.append(tag)
  for(const [j,m] of g.lines.entries()){
    const line=text('div','')
    for(const part of m.text.split(/([+-]?\d+(?:\.\d+)?%?)/))line.append(/\d/.test(part)?text('strong',part):document.createTextNode(part))
    body.append(line)
    for(const {tier,rolls,actual} of m.sources){
      if(!tier&&!rolls.length&&!combined)continue
      const info=text('div','','rollmeta')
      if(tier)info.append(text('b','T'+tier))
      if(combined)info.append(text('span',actual+(rolls[0]?.unit||'')))
      if(rolls.length){
        info.append(text('span','Range '+rolls.map(r=>r.min+'–'+r.max+r.unit).join(' / ')))
        if(rolls.every(r=>Number(r.actual)===Number(r.max)&&Number(r.max)>Number(r.min)))
          info.append(text('b','Max roll'))
      }
      line.append(info)
    }
  }
  label.append(input,body)
  const sel=document.createElement('select');sel.setAttribute('aria-label','Roll for '+g.lines[0].text)
  modes.forEach((m,j)=>{const opt=new Option(m,m);opt.title=descriptions[j];sel.add(opt)})
  sel.value=c.mode;sel.disabled=!g.numeric||!c.on
  sel.onchange=()=>{c.mode=sel.value;render()}
  row.append(label,sel);$('groups').append(row)
 })
 timer()
}
function search(action='search'){
 if(!item&&action==='search')return
 note('')
 send(action,{revision,listed,choices:choices.map(c=>c.on?c.mode:null)}).catch(()=>note('Could not open this search. Check the item again.'))
}
async function price(){
 const id=revision,league=prefs.league
 $('scout').textContent='Checking PoE2Scout…'
 const msg=await send('scout',id)
 if(id===revision&&league===prefs.league)$('scout').textContent=msg
}
function inspect(data){
 item=data.item;revision=data.revision
 const sample=selectedSample&&item.display==='Ash Grasp'&&!data.auto
 selectedSample=false
 $('kind').textContent=[sample?'Sample':null,item.rarity,item.level?'ILVL '+item.level:null].filter(Boolean).join('  /  ')
 $('name').textContent=item.display
 $('base').textContent=item.display===item.base?'':item.base
 $('props').replaceChildren()
 for(const v of item.props){
  const [key,...rest]=v.split(':')
  const span=text('span',key+' ');span.append(text('b',rest.join(':').trim()));$('props').append(span)
 }
 $('scout').replaceChildren()
 if(item.exchange){
   listed=!item.tag
   rates=null
   $('qty').value=item.quantity
   exchangeControls()
   if(prefs.scout)fetchRates()
   else manualQuote()
 }else if(item.name){
  if(data.scout)price()
  else{const b=text('button','Check unique price');b.onclick=price;$('scout').append(b)}
 }
 $('source').hidden=false;$('source').open=false
 $('source').querySelector('pre').textContent=item.raw
 $('miss').textContent=item.miss.length?'Unfiltered · '+item.miss.join('  /  '):''
 document.querySelector('.scroll').scrollTop=0
 reset()
 if(!item.exchange)note('Uncheck to remove. Any keeps the stat without a limit.')
 $('lead').textContent=sample?'Sample loaded':'Ready to compare'
 $('hint').textContent=item.exchange?'Select a market and choose Search trade.':'Adjust the affixes, then select Search trade.'
 if(data.auto&&(item.exchange||item.name||choices.some(c=>c.on)||item.rarity==='Normal'))search()
}
function hot(s){$('hot').textContent=s;$('hot').classList.toggle('ready',s==='Ready')}
function event(type,data){
 switch(type){
 case 'hot':hot(data);break
 case 'item':inspect(data);break
 case 'empty':
  item=null;selectedSample=false;reset();note(data)
  $('kind').textContent='Item inspection';$('name').textContent='No item selected'
  for(const key of ['base','props','miss','scout'])$(key).replaceChildren()
  $('source').hidden=true;$('lead').textContent='Awaiting an item';$('hint').textContent='Hover equipment without clicking and tap '+prefs.shortcut+'.'
  break
 case 'layout':width(data);break
 case 'wait':next=data;timer();break
 case 'page':
  $('origin').textContent=data.origin||(data.state==='loading'?'Loading trade…':'Official trade')
  if(data.state==='idle'&&next>Date.now())$('hint').textContent='The latest search will load after the cooldown.'
  break
 case 'origin':$('origin').textContent=data;break
 case 'error':note(data);break
 }
}
let recording=false
function showShortcut(){
 document.querySelectorAll('[data-key]').forEach(el=>el.textContent=prefs.shortcut)
 $('shortcut').textContent='Change key'
 $('keyHelp').textContent=/[+][WASD]$/.test(prefs.shortcut)?'A movement key can close your stash. Choose a free key.':prefs.shortcut==='Ctrl+Space'?'If Space triggers dodge or another action, try the backtick key.':'Backtick is the key below Esc on most keyboards. Hover without clicking.'
 if(!item)$('hint').textContent='Hover equipment and tap '+prefs.shortcut+' to compare listings.'
}
async function changeKey(name){
 recording=false
 const reason=await send('shortcut',name)
 if(!reason)prefs.shortcut=name
 showShortcut()
 if(reason)$('keyHelp').textContent=reason+' Kept '+prefs.shortcut+'.'
}
function cancelRecording(){
 if(recording){recording=false;showShortcut()}
}
$('shortcut').onclick=()=>{
 if(recording)return cancelRecording()
 recording=true
 $('shortcut').textContent='Listening…'
 $('keyHelp').textContent='Press a shortcut now. Esc cancels. Use F1–F11, backtick, or a modifier with a letter, number or Space.'
}
$('shortcut').onblur=cancelRecording
$('settings').ontoggle=()=>{if(!$('settings').open)cancelRecording()}
window.addEventListener('blur',cancelRecording)
$('grave').onclick=()=>changeKey('`')
$('space').onclick=()=>changeKey('Ctrl+Space')
window.addEventListener('keydown',e=>{
 if(!recording)return
 e.preventDefault();e.stopPropagation()
 if(e.code==='Escape')return cancelRecording()
 if(e.repeat||['Control','Shift','Alt','Meta'].includes(e.key))return
 const key=e.code==='Backquote'?'`':e.code==='Space'?'Space':/^F(?:[1-9]|1[01])$/.test(e.code)?e.code:/^[a-zA-Z0-9]$/.test(e.key)?e.key.toUpperCase():''
 if(e.metaKey||!key){$('keyHelp').textContent='Unsupported key. Try another, or press Esc to cancel.';return}
 changeKey([e.ctrlKey&&'Ctrl',e.altKey&&'Alt',e.shiftKey&&'Shift',key].filter(Boolean).join('+'))
},true)
function exchangeControls(){
 $('bulkMode').disabled=!item.tag
 $('bulkMode').classList.toggle('active',!listed)
 $('listMode').classList.toggle('active',listed)
 let ref=prefs.currency==='All'?'Exalted':prefs.currency
 if(item.tag===ref.toLowerCase())ref=ref==='Exalted'?'Chaos':'Exalted'
 note(listed?'Search by item name without gear filters.':'Compare sellers asking for '+ref+' Orbs. Switch to Listed items for a name search.')
}
$('bulkMode').onclick=()=>{listed=false;exchangeControls();search()}
$('listMode').onclick=()=>{listed=true;exchangeControls();search()}
$('qty').oninput=()=>{if(rates)drawRates()}
function manualQuote(){
 $('stamp').textContent=''
 const button=text('button','Get PoE2Scout prices')
 button.onclick=fetchRates
 $('quotes').replaceChildren(button)
}
async function fetchRates(){
 const id=++quoteID,rev=revision
 $('quotes').textContent='Getting exchange prices…'
 $('stamp').textContent=''
 const result=await send('quote',rev)
 if(id!==quoteID||rev!==revision||!item?.exchange||!result)return
 if(result.error){manualQuote();$('stamp').textContent=result.error;return}
 rates=result
 drawRates()
}
function drawRates(){
 const qty=Number($('qty').value)
 const valid=Number.isInteger(qty)&&qty>=1&&qty<=9999999
 const fmt=n=>n.toLocaleString('en-US',{maximumSignificantDigits:5})
 const table=document.createElement('table')
 const tr=document.createElement('tr')
 for(const label of ['Currency','Each','Total'])tr.append(text('th',label))
 table.append(tr)
 for(const {currency,unit} of rates.rows){
   const row=document.createElement('tr')
   if(currency===prefs.currency)row.className='preferred'
   for(const value of [currency,fmt(unit),valid?fmt(unit*qty):'N/A'])row.append(text('td',value))
   table.append(row)
 }
 $('quotes').replaceChildren(table)
 $('stamp').textContent=valid?'PoE2Scout estimates  ·  fetched '+new Date(rates.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'  ·  cached for 1 hour':'Enter a whole quantity between 1 and 9,999,999.'
}

async function init(){
 const data=await send('init')
 const lookup=new Map(data.names.map(n=>[n.toLowerCase(),n]))
 $('exchangeList').replaceChildren(...data.names.map(n=>new Option(n,n)))
 $('lookup').onsubmit=e=>{
   e.preventDefault()
   const query=$('find').value.toLowerCase().trim()
   const matches=data.names.filter(n=>n.toLowerCase().includes(query))
   const pick=lookup.get(query)||(matches.length===1?matches[0]:null)
   if(!pick)return note('Choose an item from the suggestions.')
   $('find').value='';send('lookup',pick)
 }
 prefs=data.settings;next=data.next;hot(data.hotStatus);width(prefs.width)
 $('league').value=prefs.league;$('currency').value=prefs.currency
 showShortcut()
 $('auto').checked=prefs.auto;$('scoutOn').checked=prefs.scout
 for(const key of ['league','currency','auto','scoutOn'])$(key).onchange=()=>{
   store()
   if(item?.exchange){
     exchangeControls()
     if(key==='league'||key==='scoutOn'){
       quoteID++;rates=null
       if(prefs.scout)fetchRates()
       else manualQuote()
     }else if(rates)drawRates()
   }
   if(key==='league'&&item?.name){
      if(prefs.scout)price()
      else{const b=text('button','Check unique price');b.onclick=price;$('scout').replaceChildren(b)}
   }
 }
 $('home').onclick=$('enter').onclick=()=>send('home')
 $('external').onclick=()=>search('external')
 $('read').onclick=()=>send('read')
 $('sample').onclick=()=>{selectedSample=true;send('preview')}
 $('reset').onclick=reset;$('go').onclick=()=>search()
 $('league').onkeydown=e=>{if(e.key==='Enter')e.target.blur()}
 $('releases').onclick=$('update').onclick=()=>send('releases')
 $('coffee').hidden=!data.coffee
 $('coffee').onclick=()=>send('coffee')
 window.assay.on(event)
 send('check-release').then(tag=>{
   if(tag){$('update').textContent='Assay '+tag+' available  ·  View release ↗';$('update').hidden=false}
 }).catch(()=>{})
 if(data.latest)inspect(data.latest);else reset()
}
init()
