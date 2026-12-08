const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktopBridge', {
  savePdf: (data, name) => ipcRenderer.invoke('save-pdf', data, name)
});
