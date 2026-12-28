'use strict'
const koffi=require('koffi')
const u=koffi.load('user32.dll')
const foreground=u.func('uintptr_t __stdcall GetForegroundWindow()')
const title=u.func('int __stdcall GetWindowTextW(uintptr_t window, _Out_ uint8_t *buf, int length)')
const keyState=u.func('short __stdcall GetAsyncKeyState(int key)')
const sequence=u.func('uint32_t __stdcall GetClipboardSequenceNumber()')
const key=u.func('void __stdcall keybd_event(uint8_t key, uint8_t scan, uint32_t flags, uintptr_t extra)')
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const register=u.func('int __stdcall RegisterHotKey(uintptr_t hwnd, int id, uint32_t mods, uint32_t vk)')
const unregister=u.func('int __stdcall UnregisterHotKey(uintptr_t hwnd, int id)')
const mapKey=u.func('uint32_t __stdcall MapVirtualKeyW(uint32_t code, uint32_t mode)')
const defaultKey='`'
const WM_HOTKEY=0x312,ID=0x4153,PROBE=0x4154
function binding(name){
  if(typeof name!=='string'||name.length>25)return null
  const parts=name.split('+'),last=parts.pop()
  const allowed=['Ctrl','Alt','Shift']
  if(allowed.filter(m=>parts.includes(m)).join('+')!==parts.join('+')||parts.includes(''))return null
  let trigger
  if(last===defaultKey)trigger=mapKey(0x29,3)||0xc0
  else if(last==='Space')trigger=32
  else if(/^F(?:[1-9]|1[01])$/.test(last))trigger=111+Number(last.slice(1))
  else if(/^[A-Z0-9]$/.test(last))trigger=last.charCodeAt(0)
  else return null
  if(!parts.length&&last!=='`'&&!/^F\d+$/.test(last))return null
  if(['Ctrl+C','Ctrl+Alt+C','Ctrl+V','Alt+F4','Alt+Space'].includes(name))return null
  return {trigger,mods:0x4000|(parts.includes('Ctrl')?2:0)|(parts.includes('Alt')?1:0)|(parts.includes('Shift')?4:0)}
}
function handle(win){return win.getNativeWindowHandle().readBigUInt64LE(0)}
function validate(win,name){
  const b=binding(name)
  if(!b)return 'Use a letter, digit or Space with a modifier, F1–F11 or the backtick key. Avoid copy and system shortcuts.'
  const hwnd=handle(win)
  if(!register(hwnd,PROBE,b.mods,b.trigger))return 'Windows could not reserve that key. Try another combination.'
  unregister(hwnd,PROBE)
  return ''
}
function inGame(){
  const b=Buffer.alloc(512)
  const n=title(foreground(),b,256)
  return b.toString('utf16le',0,n*2)==='Path of Exile 2'
}
function start(win,onItem,error,status,shortcut=defaultKey){
  const hwnd=handle(win)
  const {trigger,mods}=binding(shortcut)
  const held=code=>Boolean(keyState(code)&0x8000)
  const clicking=()=>held(1)||held(2)
  let registered=false,busy=false,done=false,retry=0,last=''
  async function copy(){
    if(done||busy||!inGame())return
    busy=true
    try {
      const deadline=Date.now()+2000
      const mouseError='Hover the item without clicking, then tap '+shortcut+'.'
      if(clicking())return error(mouseError)
      while([16,17,18,trigger,91,92].some(held)){
        if(done||!inGame())return
        if(clicking())return error(mouseError)
        if(Date.now()>deadline)return error('Release '+shortcut+' while hovering the item.')
        await sleep(20)
      }
      if(done||!inGame())return
      if(clicking())return error(mouseError)
      const old=sequence()
      for(const code of [17,18,67])key(code,0,0,0)
      for(const code of [67,18,17])key(code,0,2,0)
      // Check the change counter only. Read the text once after the game has copied.
      await sleep(220)
      const until=Date.now()+1000
      while(!done&&old===sequence()&&Date.now()<until)await sleep(40)
      if(done)return
      if(old===sequence())return error('No item copied. Hover without clicking and tap '+shortcut+'. Or press Ctrl+C and use Clipboard.')
      await onItem()
    }catch(e){error(e.message)}finally{busy=false}
  }
  function check(){
    const active=inGame()
    if(active&&!registered&&Date.now()>=retry){
      registered=!!register(hwnd,ID,mods,trigger)
      if(!registered)retry=Date.now()+3000
    }
    if(!active&&registered){unregister(hwnd,ID);registered=false}
    const msg=registered?'Ready':active?'Shortcut busy':'Standby'
    if(msg!==last){last=msg;status(msg)}
  }
  win.hookWindowMessage(WM_HOTKEY,(param)=>{
    if(registered&&param.readUInt32LE(0)===ID)setImmediate(copy)
  })
  check()
  const timer=setInterval(check,100)
  return ()=>{done=true;clearInterval(timer);if(registered)unregister(hwnd,ID);if(!win.isDestroyed())win.unhookWindowMessage(WM_HOTKEY)}
}
module.exports={start,inGame,binding,validate,defaultKey}
