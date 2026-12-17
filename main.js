const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

// Створення головного вікна
function createWindow() {
    const mainWindow = new BrowserWindow({
        width: 1100,
        height: 750,
        minWidth: 1024,
        minHeight: 700,

        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    // Завантаження HTML-сторінки
    mainWindow.loadFile('index.html');
}

// Обробник перевірки зв'язку
ipcMain.handle('ping', async () => {
    return {
        ok: true,
        data: 'pong'
    };
});

// Запуск програми
app.whenReady().then(() => {
    createWindow();
});

// Закриття програми
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});