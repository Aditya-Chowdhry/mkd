const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  platform: process.platform,
  getDocument: () => ipcRenderer.invoke('document:get'),
  update: (content, diskVersion) => ipcRenderer.invoke('document:update', content, diskVersion),
  action: name => ipcRenderer.invoke('document:action', name),
  openExternal: url => ipcRenderer.invoke('link:open', url),
  getRecent: () => ipcRenderer.invoke('recent:get'),
  openRecent: file => ipcRenderer.invoke('recent:open', file),
  onRecent: callback => {
    const handler = (_, files) => callback(files);
    ipcRenderer.on('recent:changed', handler);
    return () => ipcRenderer.removeListener('recent:changed', handler);
  },
  onDocument: callback => {
    const handler = (_, document) => callback(document);
    ipcRenderer.on('document:loaded', handler);
    return () => ipcRenderer.removeListener('document:loaded', handler);
  },
  onCommand: callback => {
    const handler = (_, name) => callback(name);
    ipcRenderer.on('command', handler);
    return () => ipcRenderer.removeListener('command', handler);
  },
});
