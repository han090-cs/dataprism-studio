'use strict';
/* DataPrism desktop shell (Electron). It starts the bundled server on this computer and shows the app in a window. */
const { app, BrowserWindow, shell, dialog } = require('electron');
const path = require('path');
const { start } = require('./server');

let win = null, srv = null;
const PORT = 47821;           // fixed so saved settings (AI address, language) stay between runs

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(async () => {
    try {
      srv = await start({ root: path.join(__dirname, 'app'), port: PORT, fallbackRandom: true, ai: process.env.DATAPRISM_AI || null });
    } catch (e) {
      dialog.showErrorBox('DataPrism could not start', String((e && e.message) || e));
      app.quit(); return;
    }
    win = new BrowserWindow({
      width: 1280, height: 860, minWidth: 420, minHeight: 600, title: 'DataPrism', backgroundColor: '#ffffff', autoHideMenuBar: true,
      icon: path.join(__dirname, 'build', 'icon.png'),
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true }
    });
    const external = u => /^https?:\/\//i.test(u) && !u.startsWith(srv.url);
    win.webContents.setWindowOpenHandler(({ url }) => { if (external(url)) shell.openExternal(url); return { action: 'deny' }; });
    win.webContents.on('will-navigate', (e, url) => { if (external(url)) { e.preventDefault(); shell.openExternal(url); } });
    win.on('closed', () => { win = null; });
    win.loadURL(srv.url);
  });
  app.on('window-all-closed', () => app.quit());
  app.on('before-quit', () => { if (srv) srv.close(); });
}
