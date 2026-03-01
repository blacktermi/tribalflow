const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Persistance locale
  load: (name) => ipcRenderer.invoke('data:load', name),
  save: (name, data) => ipcRenderer.invoke('data:save', name, data),
  ready: () => ipcRenderer.invoke('app:ready'),
  notify: (title, body) => ipcRenderer.invoke('notification:send', title, body),
  getDataPath: () => ipcRenderer.invoke('app:datapath'),

  // Backend sync
  backendHealth: () => ipcRenderer.invoke('backend:health'),
  backendPush: () => ipcRenderer.invoke('backend:push'),
  backendPull: () => ipcRenderer.invoke('backend:pull'),
  backendRequest: (method, endpoint, body) => ipcRenderer.invoke('backend:request', method, endpoint, body)
});
