const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const DEFAULT_HOTKEY = "CommandOrControl+Shift+A";

function defaultSaveDir() {
  return path.join(os.homedir(), "Pictures", "Screenshots");
}

function createConfigStore(app) {
  const configPath = path.join(app.getPath("userData"), "config.json");

  function defaults() {
    return {
      saveDir: defaultSaveDir(),
      hotkey: DEFAULT_HOTKEY,
      autoStart: false
    };
  }

  function read() {
    try {
      const raw = fs.readFileSync(configPath, "utf8");
      return normalizeConfig({ ...defaults(), ...JSON.parse(raw) });
    } catch {
      return defaults();
    }
  }

  function write(nextConfig) {
    const normalized = normalizeConfig({ ...defaults(), ...nextConfig });
    fs.mkdirSync(path.dirname(configPath), { recursive: true });
    fs.writeFileSync(configPath, JSON.stringify(normalized, null, 2));
    return normalized;
  }

  return { configPath, read, write, defaults };
}

function normalizeConfig(config) {
  const saveDir =
    typeof config.saveDir === "string" && config.saveDir.trim()
      ? config.saveDir
      : defaultSaveDir();
  const hotkey =
    typeof config.hotkey === "string" && config.hotkey.trim()
      ? config.hotkey
      : DEFAULT_HOTKEY;

  return {
    saveDir,
    hotkey,
    autoStart: Boolean(config.autoStart)
  };
}

module.exports = {
  DEFAULT_HOTKEY,
  createConfigStore,
  defaultSaveDir,
  normalizeConfig
};
