const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
function create() {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: 520, height: 900, title: 'Soket Hesabı', backgroundColor: '#f4f4f1',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
}
ipcMain.handle('save-pdf', async (e, data, name) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await dialog.showSaveDialog(win, {
    title: 'PDF olarak kaydet',
    defaultPath: path.join(app.getPath('documents'), name),
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, Buffer.from(data));
  shell.openPath(r.filePath);
  return r.filePath;
});
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
