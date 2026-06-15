const saveDirInput = document.querySelector("#saveDir");
const chooseDirButton = document.querySelector("#chooseDir");
const hotkeyInput = document.querySelector("#hotkey");
const recordHotkeyButton = document.querySelector("#recordHotkey");
const autoStartInput = document.querySelector("#autoStart");
const saveButton = document.querySelector("#save");
const statusText = document.querySelector("#status");
const permissionPanel = document.querySelector("#permissionPanel");
const permissionStatus = document.querySelector("#permissionStatus");
const openPermissionButton = document.querySelector("#openPermission");
let recordingHotkey = false;
let hotkeyBeforeRecording = "";

async function loadSettings() {
  const config = await window.snapSave.getSettings();
  saveDirInput.value = config.saveDir;
  hotkeyInput.value = config.hotkey;
  autoStartInput.checked = config.autoStart;
  await loadPermissionStatus();
}

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle("error", isError);
}

function setRecordingHotkey(nextRecording) {
  recordingHotkey = nextRecording;
  recordHotkeyButton.classList.toggle("is-recording", recordingHotkey);
  recordHotkeyButton.textContent = recordingHotkey ? "输入中" : "录制";
  if (recordingHotkey) {
    hotkeyBeforeRecording = hotkeyInput.value;
    hotkeyInput.value = "";
    setStatus("按下新的快捷键组合。");
  }
}

chooseDirButton.addEventListener("click", async () => {
  const selected = await window.snapSave.chooseSaveDir();
  if (selected) saveDirInput.value = selected;
});

openPermissionButton.addEventListener("click", async () => {
  await window.snapSave.openScreenPermissionSettings();
});

recordHotkeyButton.addEventListener("click", () => {
  setRecordingHotkey(true);
  hotkeyInput.focus();
});

hotkeyInput.addEventListener("click", () => {
  setRecordingHotkey(true);
});

window.addEventListener("keydown", (event) => {
  if (!recordingHotkey) return;
  event.preventDefault();
  event.stopPropagation();

  if (event.key === "Escape") {
    hotkeyInput.value = hotkeyBeforeRecording;
    setRecordingHotkey(false);
    setStatus("");
    return;
  }

  const accelerator = window.hotkeyMap.acceleratorFromEvent(event);
  if (!accelerator) {
    setStatus("请至少包含一个修饰键，或使用 F1-F24。", true);
    return;
  }

  hotkeyInput.value = accelerator;
  setRecordingHotkey(false);
  setStatus("");
});

saveButton.addEventListener("click", async () => {
  setStatus("");
  const hotkey = hotkeyInput.value.trim();
  if (!hotkey) {
    setStatus("请填写截图快捷键。", true);
    return;
  }

  const result = await window.snapSave.saveSettings({
    saveDir: saveDirInput.value,
    hotkey,
    autoStart: autoStartInput.checked
  });

  if (!result.hotkeyRegistered) {
    setStatus("设置已保存，但快捷键可能已被占用。", true);
    return;
  }
  if (!result.autoStartUpdated) {
    setStatus("设置已保存，但开机自启动未能写入系统设置。", true);
    return;
  }
  setStatus("设置已保存。");
});

loadSettings();

async function loadPermissionStatus() {
  const status = await window.snapSave.getScreenPermissionStatus();
  if (status === "granted") {
    permissionPanel.hidden = true;
    return;
  }

  permissionPanel.hidden = false;
  const labelByStatus = {
    denied: "未授权，截图会失败。",
    restricted: "系统限制，截图会失败。",
    "not-determined": "尚未授权，首次截图时可能需要允许。",
    unknown: "未知状态，请确认系统权限。"
  };
  permissionStatus.textContent = labelByStatus[status] || labelByStatus.unknown;
}
