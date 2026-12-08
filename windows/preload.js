const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktopBridge', {
  savePdf: (data, name) => ipcRenderer.invoke('save-file', data, name),
  saveFile: (data, name) => ipcRenderer.invoke('save-file', data, name)
});
