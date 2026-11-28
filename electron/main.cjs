// Desktop shell for SIX IDIOTS. "No limits": uncapped frame rate, vsync off,
// always use the high-performance GPU, ignore the GPU blocklist.
const { app, BrowserWindow, Menu, globalShortcut } = require('electron');
const path = require('node:path');

app.commandLine.appendSwitch('force_high_performance_gpu');
app.commandLine.appendSwitch('disable-frame-rate-limit');
app.commandLine.appendSwitch('disable-gpu-vsync');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('enable-zero-copy');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function createWindow() {
  const win = new BrowserWindow({
    width: 1600, height: 900, fullscreen: true, backgroundColor: '#9fd3f0',
    title: 'SIX IDIOTS: A NORMAL DAY', autoHideMenuBar: true,
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: { backgroundThrottling: false, spellcheck: false, contextIsolation: true },
  });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), { query: { desktop: '1' } });
  // F11 toggles fullscreen, Ctrl+Shift+I opens devtools for debugging
  win.webContents.on('before-input-event', (_e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11') win.setFullScreen(!win.isFullScreen());
    if (input.control && input.shift && input.key.toLowerCase() === 'i') win.webContents.toggleDevTools();
  });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => globalShortcut.unregisterAll());
