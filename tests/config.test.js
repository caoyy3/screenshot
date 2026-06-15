const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { buildScreenshotName, clampRect } = require("../src/image-save");
const { normalizeConfig, DEFAULT_HOTKEY } = require("../src/config");
const { acceleratorFromEvent } = require("../src/hotkey-map");

test("buildScreenshotName creates stable png names", () => {
  const date = new Date(2026, 5, 15, 4, 3, 2);
  assert.equal(buildScreenshotName(date), "Screenshot_2026-06-15_04-03-02.png");
});

test("clampRect keeps crop inside image bounds", () => {
  assert.deepEqual(
    clampRect({ x: -5, y: 10, width: 120, height: 80 }, { width: 100, height: 50 }),
    { x: 0, y: 10, width: 100, height: 40 }
  );
});

test("normalizeConfig fills invalid values", () => {
  const config = normalizeConfig({ saveDir: "", hotkey: "", autoStart: 1 });
  assert.equal(config.hotkey, DEFAULT_HOTKEY);
  assert.equal(config.autoStart, true);
  assert.equal(path.basename(config.saveDir), "Screenshots");
});

test("acceleratorFromEvent maps modifiers and keys to Electron accelerator", () => {
  assert.equal(
    acceleratorFromEvent({
      key: "a",
      code: "KeyA",
      ctrlKey: true,
      metaKey: false,
      altKey: false,
      shiftKey: true
    }),
    "CommandOrControl+Shift+A"
  );
});

test("acceleratorFromEvent ignores modifier-only shortcuts", () => {
  assert.equal(
    acceleratorFromEvent({
      key: "Shift",
      code: "ShiftLeft",
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      shiftKey: true
    }),
    null
  );
});
