const { app, BrowserWindow, dialog } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

// Some Windows graphics drivers fail to initialize Chromium's GPU process,
// leaving an otherwise healthy Electron window completely black.
app.disableHardwareAcceleration();

function writeStartupError(message) {
  try {
    fs.appendFileSync(path.join(app.getPath('userData'), 'startup.log'), `${new Date().toISOString()} ${message}\n`);
  } catch { /* Logging must never prevent the app from opening. */ }
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 900,
    minHeight: 650,
    backgroundColor: '#0a0c08',
    icon: path.join(__dirname, '..', 'assets', 'xadrez-icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  window.webContents.on('did-fail-load', (_event, code, description, url) => {
    writeStartupError(`Failed to load ${url}: ${code} ${description}`);
    dialog.showErrorBox('XADREZ não conseguiu iniciar', `Não foi possível carregar a tela do jogo.\n\n${description} (${code})`);
  });
  window.webContents.on('render-process-gone', (_event, details) => {
    writeStartupError(`Renderer stopped: ${details.reason} (exit ${details.exitCode})`);
  });
  window.webContents.on('console-message', (_event, details) => {
    if (details.level >= 2) writeStartupError(`Renderer console: ${details.message} (${details.sourceId}:${details.lineNumber})`);
  });

  const indexPath = path.join(app.getAppPath(), 'dist', 'index.html');
  if (!fs.existsSync(indexPath)) {
    const message = `Build file missing: ${indexPath}`;
    writeStartupError(message);
    dialog.showErrorBox('XADREZ não conseguiu iniciar', 'Os arquivos do jogo estão incompletos. Reinstale o XADREZ.');
    app.quit();
    return;
  }
  window.loadFile(indexPath).catch((error) => {
    writeStartupError(`loadFile rejected: ${error?.stack || error}`);
    dialog.showErrorBox('XADREZ não conseguiu iniciar', String(error?.message || error));
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
