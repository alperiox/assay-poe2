const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('assay',{
  send:(action,data)=>ipcRenderer.invoke('assay',action,data),
  on:fn=>ipcRenderer.on('assay-event',(_event,type,payload)=>fn(type,payload))
})
