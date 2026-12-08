const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');
function create() {
  Menu.setApplicationMenu(null);
  const win = new BrowserWindow({ width: 520, height: 900, title: 'Soket Hesabı', backgroundColor: '#f4f4f1' });
  win.loadFile(path.join(__dirname, 'index.html'));
}
app.whenReady().then(create);
app.on('window-all-closed', () => app.quit());
