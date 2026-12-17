const { contextBridge, ipcRenderer } = require('electron');

// Відкриваємо безпечний API для сторінки
contextBridge.exposeInMainWorld('api', {
    ping: () => ipcRenderer.invoke('ping')
});