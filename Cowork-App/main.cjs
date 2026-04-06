const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const dotenv = require('dotenv');

// Charge les variables d'environnement (secrets, clés API, …)
dotenv.config();
app.disableHardwareAcceleration();
let win;

function createWindow() {
  win = new BrowserWindow({
    width: 1024,
    height: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs')
    }
  });

  if (process.env.NODE_ENV === 'development') {
    win.loadURL('http://localhost:5173');
    win.webContents.openDevTools();
  } else {
    win.loadFile(path.join(__dirname, 'dist-electron', 'index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  ipcMain.handle('open-directory-dialog', async () => {
    return await dialog.showOpenDialog(win, {
      properties: ['openDirectory']
    });
  });

  ipcMain.handle('get-files', async (event, dir) => {
    const fs = require('fs');
    const { readdir } = fs;
    const pathModule = require('path');
    const fullDir = pathModule.resolve(dir);
    const files = await readdir(fullDir);
    return files.filter((f) => !f.includes('.')).slice(0, 30);
  });

  ipcMain.handle('scan-file', async (event, filePath) => {
    const { readFile } = require('fs');
    const imgBuffer = await readFile(filePath);
    const { createImage } = require('canvas');
    const image = createImage();
    image.src = imgBuffer;
    const ocr = require('@google-cloud/vision');
    const client = new ocr.ImageAnnotatorClient({ keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS });
    const [result] = await client.documentTextDetection(image);
    return result.fullTextAnnotation?.text;
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
