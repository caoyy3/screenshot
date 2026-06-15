const { app, BrowserWindow, Menu, Tray, globalShortcut, ipcMain, desktopCapturer, dialog, nativeImage, Notification, screen, shell, systemPreferences } = require("electron");
const path = require("node:path");
const { createConfigStore } = require("./config");
const { saveCroppedImage } = require("./image-save");

let tray = null;
let settingsWindow = null;
let overlayWindow = null;
let configStore = null;
let config = null;
let latestCapture = null;

const isMac = process.platform === "darwin";

function createTrayIcon() {
  if (isMac) {
    return nativeImage.createEmpty();
  }

  const icon = nativeImage.createFromDataURL(
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAMUlEQVR42mNkYGD4z0AEYBxVSFUBCjAyMDA8A6kGWxgYGFhIBmNkoMHAwECjAAAwOxECP7NkGAAAAABJRU5ErkJggg=="
  );
  return icon;
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    { label: "截图", click: startCapture },
    { label: "设置", click: showSettings },
    { type: "separator" },
    { label: "退出", click: () => app.quit() }
  ]);
}

function createTray() {
  tray = new Tray(createTrayIcon());
  if (isMac) {
    tray.setTitle("Snap");
  }
  tray.setToolTip("Snap Save");
  tray.setContextMenu(buildTrayMenu());
  tray.on("click", showSettings);
  console.log(`[snap-save] tray created: ${isMac ? "title=Snap" : "icon"}`);
}

function showSettings() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 520,
    height: 420,
    minWidth: 460,
    minHeight: 360,
    title: "Snap Save 设置",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js")
    }
  });

  settingsWindow.removeMenu();
  settingsWindow.loadFile(path.join(__dirname, "settings.html"));
  settingsWindow.once("ready-to-show", () => settingsWindow.show());
  settingsWindow.on("closed", () => {
    settingsWindow = null;
  });
}

function registerHotkey() {
  globalShortcut.unregisterAll();
  const ok = globalShortcut.register(config.hotkey, startCapture);
  if (!ok) {
    notify("快捷键注册失败", `${config.hotkey} 可能已被其他应用占用。`);
  }
  return ok;
}

function updateAutoStart(autoStart = config.autoStart) {
  try {
    app.setLoginItemSettings({
      openAtLogin: autoStart,
      openAsHidden: true
    });
    return true;
  } catch (error) {
    notify("开机自启动设置失败", error.message);
    return false;
  }
}

async function getPrimaryScreenImage() {
  if (isMac) {
    const status = systemPreferences.getMediaAccessStatus("screen");
    if (status === "denied" || status === "restricted") {
      throw new Error("没有屏幕录制权限，请在系统设置中允许 Snap Save 录制屏幕。");
    }
  }

  const primaryDisplay = screen.getPrimaryDisplay();
  const thumbnailSize = {
    width: Math.round(primaryDisplay.size.width * primaryDisplay.scaleFactor),
    height: Math.round(primaryDisplay.size.height * primaryDisplay.scaleFactor)
  };

  const sources = await desktopCapturer.getSources({
    types: ["screen"],
    thumbnailSize
  });

  const source =
    sources.find((item) => item.display_id === String(primaryDisplay.id)) ||
    sources[0];

  if (!source || source.thumbnail.isEmpty()) {
    throw new Error("无法获取屏幕截图，请检查系统屏幕录制权限。");
  }

  return {
    image: source.thumbnail,
    display: primaryDisplay
  };
}

async function startCapture() {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.focus();
    return;
  }

  try {
    latestCapture = await getPrimaryScreenImage();
    const { display } = latestCapture;

    overlayWindow = new BrowserWindow({
      x: display.bounds.x,
      y: display.bounds.y,
      width: display.bounds.width,
      height: display.bounds.height,
      show: false,
      backgroundColor: "#000000",
      frame: false,
      transparent: false,
      resizable: false,
      movable: false,
      fullscreenable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      title: "Snap Save 截图",
      webPreferences: {
        preload: path.join(__dirname, "preload.js")
      }
    });

    overlayWindow.setAlwaysOnTop(true, "screen-saver");
    overlayWindow.once("ready-to-show", () => {
      if (overlayWindow && !overlayWindow.isDestroyed()) {
        overlayWindow.setOpacity(0);
      }
    });
    overlayWindow.loadFile(path.join(__dirname, "overlay.html"));
    overlayWindow.on("closed", () => {
      overlayWindow = null;
      latestCapture = null;
    });
  } catch (error) {
    notify("截图失败", error.message);
  }
}

function notify(title, body) {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show();
  }
}

ipcMain.handle("settings:get", () => config);

ipcMain.handle("settings:choose-save-dir", async () => {
  const result = await dialog.showOpenDialog(settingsWindow, {
    title: "选择默认保存位置",
    properties: ["openDirectory", "createDirectory"]
  });
  if (result.canceled || !result.filePaths[0]) return null;
  return result.filePaths[0];
});

ipcMain.handle("settings:save", async (_event, nextConfig) => {
  const previousHotkey = config.hotkey;
  const previousAutoStart = config.autoStart;
  config = configStore.write({ ...config, ...nextConfig });

  let hotkeyRegistered = true;
  if (previousHotkey !== config.hotkey) {
    hotkeyRegistered = registerHotkey();
  }

  let autoStartUpdated = true;
  if (previousAutoStart !== config.autoStart) {
    autoStartUpdated = updateAutoStart(config.autoStart);
  }

  return { config, hotkeyRegistered, autoStartUpdated };
});

ipcMain.handle("permissions:get-screen-status", () => {
  if (!isMac) return "granted";
  return systemPreferences.getMediaAccessStatus("screen");
});

ipcMain.handle("permissions:open-screen-settings", async () => {
  if (!isMac) return;
  await shell.openExternal(
    "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture"
  );
});

ipcMain.handle("capture:get-image", () => {
  if (!latestCapture) return null;
  return {
    dataUrl: latestCapture.image.toDataURL(),
    imageSize: latestCapture.image.getSize(),
    displaySize: latestCapture.display.size,
    scaleFactor: latestCapture.display.scaleFactor
  };
});

ipcMain.on("capture:overlay-ready", () => {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  overlayWindow.show();
  overlayWindow.focus();
  overlayWindow.setOpacity(1);
});

ipcMain.handle("capture:cancel", () => {
  if (overlayWindow && !overlayWindow.isDestroyed()) overlayWindow.close();
});

ipcMain.handle("capture:confirm", async (_event, rect) => {
  if (!latestCapture) throw new Error("截图数据已失效。");
  const imageSize = latestCapture.image.getSize();
  const scaleX = imageSize.width / latestCapture.display.size.width;
  const scaleY = imageSize.height / latestCapture.display.size.height;
  const scaledRect = {
    x: rect.x * scaleX,
    y: rect.y * scaleY,
    width: rect.width * scaleX,
    height: rect.height * scaleY
  };
  const { filePath } = saveCroppedImage({
    image: latestCapture.image,
    rect: scaledRect,
    saveDir: config.saveDir
  });
  if (overlayWindow && !overlayWindow.isDestroyed()) overlayWindow.close();
  notify("截图已保存", filePath);
  return { filePath };
});

app.whenReady().then(() => {
  configStore = createConfigStore(app);
  config = configStore.write(configStore.read());
  createTray();
  registerHotkey();

  if (!app.commandLine.hasSwitch("hidden")) {
    showSettings();
  }
});

app.on("window-all-closed", () => {});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});
