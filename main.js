require('dotenv').config();
const { app, BrowserWindow, ipcMain, Menu, dialog } = require('electron');
const path = require('path');
const db = require('./db');

function createWindow() {
    const win = new BrowserWindow({
        width: 1100,
        height: 750,
        minWidth: 1024,
        minHeight: 700,
        title: 'Зелений куточок — каталог рослин',
        icon: path.join(__dirname, 'assets', 'icon.png'),
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });
    win.loadFile('index.html');
}

// Меню програми: Файл, Вигляд, Довідка. Клавіші працюють без миші
function buildMenu() {
    // Надсилаємо вікну лише назву дії (рядок), а не код
    const send = (action) => () => {
        const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
        if (win) win.webContents.send('menu:action', action);
    };
    const template = [
        { label: 'Файл', submenu: [
            { id: 'new-plant', label: 'Новий запис', accelerator: 'CmdOrCtrl+N', click: send('new-plant') },
            { id: 'open-cart', label: 'Кошик', accelerator: 'CmdOrCtrl+B', click: send('open-cart') },
            { type: 'separator' },
            { label: 'Вихід', accelerator: 'CmdOrCtrl+Q', role: 'quit' },
        ] },
        { label: 'Вигляд', submenu: [
            { label: 'Перезавантажити', role: 'reload' },
            { label: 'Інструменти розробника', role: 'toggleDevTools' },
        ] },
        { label: 'Довідка', submenu: [
            { id: 'about', label: 'Про програму', click: () => dialog.showMessageBox({
                type: 'info',
                title: 'Про програму',
                message: 'Зелений куточок',
                detail: 'Версія ' + app.getVersion() + '\nКаталог кімнатних рослин на Electron і MongoDB.',
            }) },
        ] },
    ];
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// Обгортка для каналів: завжди повертає { ok: true, data }
// або { ok: false, error: 'текст' }
function handle(channel, fn) {
    ipcMain.handle(channel, async (event, ...args) => {
        try {
            return { ok: true, data: await fn(...args) };
        } catch (err) {
            // Помилки зв'язку з сервером бази показуємо зрозумілою мовою
            const lost = /^Mongo(ServerSelection|Network)/.test(err.name || '');
            return { ok: false, error: lost
                ? "Немає зв'язку з базою даних. Перевірте, що службу MongoDB запущено."
                : err.message };
        }
    });
}

handle('ping', async () => 'pong');
handle('plants:list', () => db.listPlants());
handle('plants:create', (data) => db.createPlant(data));
handle('plants:update', (id, data) => db.updatePlant(id, data));
handle('plants:delete', (id) => db.removePlant(id));
handle('history:list', () => db.listHistory());
handle('history:create', (action) => db.addHistory(action));
handle('orders:create', (items) => db.createOrder(items));
handle('orders:list', () => db.listOrders());

app.whenReady().then(async () => {
    try {
        await db.connect();
    } catch (err) {
        console.error(err.message); // програма все одно відкриється
    }
    buildMenu();
    createWindow();
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('before-quit', () => { db.close(); });

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});