const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("snapSave", {
  getSettings: () => ipcRenderer.invoke("settings:get"),
  chooseSaveDir: () => ipcRenderer.invoke("settings:choose-save-dir"),
  saveSettings: (config) => ipcRenderer.invoke("settings:save", config),
  getScreenPermissionStatus: () => ipcRenderer.invoke("permissions:get-screen-status"),
  openScreenPermissionSettings: () => ipcRenderer.invoke("permissions:open-screen-settings"),
  getCaptureImage: () => ipcRenderer.invoke("capture:get-image"),
  markOverlayReady: () => ipcRenderer.send("capture:overlay-ready"),
  confirmCapture: (rect) => ipcRenderer.invoke("capture:confirm", rect),
  cancelCapture: () => ipcRenderer.invoke("capture:cancel")
});
