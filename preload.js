const { contextBridge, ipcRenderer } = require('electron');

// Вікну відкрито лише ці виклики. Нічого зайвого
contextBridge.exposeInMainWorld('api', {
    ping: () => ipcRenderer.invoke('ping'),
    plantsList: () => ipcRenderer.invoke('plants:list'),
    plantsCreate: (data) => ipcRenderer.invoke('plants:create', data),
    plantsUpdate: (id, data) => ipcRenderer.invoke('plants:update', id, data),
    plantsDelete: (id) => ipcRenderer.invoke('plants:delete', id),
    historyList: () => ipcRenderer.invoke('history:list'),
    historyCreate: (action) => ipcRenderer.invoke('history:create', action),
    ordersCreate: (items) => ipcRenderer.invoke('orders:create', items),
    ordersList: () => ipcRenderer.invoke('orders:list'),
    // Меню надсилає лише назву дії; вікно передає її у функцію callback
    onMenuAction: (callback) => ipcRenderer.on('menu:action', (event, action) => callback(String(action)))
});