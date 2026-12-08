const { app, BrowserWindow, Menu, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const FILTERS = { pdf: 'PDF', xlsx: 'Excel', json: 'Yedek dosyası' };
function create() {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({
    width: 560, height: 920, title: 'Soket Hesabı', backgroundColor: '#f4f4f1',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (/^https?:/i.test(url)) { e.preventDefault(); shell.openExternal(url); }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
}
ipcMain.handle('save-file', async (e, data, name) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const ext = (path.extname(name).slice(1) || 'pdf').toLowerCase();
  const r = await dialog.showSaveDialog(win, {
    title: 'Kaydet',
    defaultPath: path.join(app.getPath('documents'), name),
    filters: [{ name: FILTERS[ext] || ext.toUpperCase(), extensions: [ext] }]
  });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, Buffer.from(data));
  if (ext !== 'json') shell.openPath(r.filePath);
  return r.filePath;
});
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
