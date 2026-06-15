# AGENTS.md

## Project Overview

Snap Save is a lightweight desktop screenshot tool built with Electron.

The product goal is intentionally small:

1. Trigger screenshot by global hotkey.
2. Select and resize a region.
3. Confirm with button or `Enter`.
4. Save PNG automatically to a configured default directory.
5. Configure save directory, hotkey, and launch-at-login.

This is not trying to become a full Snipaste clone. Keep the app focused unless the user explicitly asks for broader screenshot features such as annotation, OCR, pin-to-screen, cloud sync, or image editing.

## Tech Stack

- Runtime: Electron
- Language: JavaScript, HTML, CSS
- Main process entry: `src/main.js`
- Renderer preload: `src/preload.js`
- Settings UI: `src/settings.html`, `src/settings.js`
- Capture overlay UI: `src/overlay.html`, `src/overlay.js`
- Shared helpers:
  - `src/config.js`
  - `src/image-save.js`
  - `src/hotkey-map.js`
- Tests:
  - `tests/config.test.js`
  - `tests/electron-smoke.js`

The original technical preference was Tauri, but this machine did not have Rust/Cargo installed. Electron was chosen as the shortest working path for the current environment.

## Current UX

On launch:

- The app creates a macOS menu bar item named `Snap`.
- A settings window opens unless the app is launched with the `hidden` switch.
- The tray/menu item contains screenshot, settings, and quit actions.

Settings:

- Save directory is read-only text plus a native folder picker.
- Hotkey is recorded by pressing keys instead of typing accelerator text manually.
- `Ctrl` or `Cmd` maps to Electron's `CommandOrControl`.
- Launch-at-login is a compact switch row.
- macOS screen recording permission issues are surfaced in the settings window.

Capture overlay:

- Full-screen overlay displays the current screen image.
- User drags to create a selection.
- User can move or resize the selection.
- Selected area is shown at the same visual scale as the original screen.
- Confirm uses a green circular check button.
- Cancel uses a light circular close button.
- `Enter` confirms and saves.
- `Esc` cancels without saving.
- The overlay window is created hidden and only shown after the screenshot image has rendered, to avoid a white flash.

## Important Implementation Details

### Tray/Menu Bar

The menu bar item is created in `createTray()` inside `src/main.js`.

On macOS, use a text title:

```js
tray.setTitle("Snap");
```

Do not hide the Dock icon casually. A previous attempt with `app.dock.hide()` made the menu bar behavior harder to reason about in development.

The app logs successful tray creation:

```text
[snap-save] tray created: title=Snap
```

If the user says the menu bar item is missing, first confirm whether this log appears after `npm start`.

### Screenshot Capture

Screenshot acquisition uses Electron `desktopCapturer` in `getPrimaryScreenImage()` in `src/main.js`.

macOS requires screen recording permission. If screenshots fail or thumbnails are empty, check system permission before changing crop or canvas logic.

### Overlay Startup

The capture overlay must not be shown immediately after `new BrowserWindow()`.

Current flow:

1. Main process captures the screen bitmap.
2. Main process creates `overlayWindow` with `show: false` and `backgroundColor: "#000000"`.
3. Renderer loads the screenshot into the canvas.
4. Renderer calls `window.snapSave.markOverlayReady()`.
5. Main process handles `capture:overlay-ready` and then shows the window.

Do not replace this with immediate `show: true`; that causes a visible white flash before the overlay is drawn.

### DPI and Retina Handling

There are two separate scaling concerns:

1. Overlay rendering clarity.
2. Saved crop coordinates.

Overlay rendering is handled in `src/overlay.js`:

- Canvas backing size uses `window.devicePixelRatio`.
- CSS size stays in logical pixels.
- Context transform maps logical coordinates to backing pixels.

Saved crop scaling is handled in `capture:confirm` in `src/main.js`:

- Do not blindly multiply by `display.scaleFactor`.
- Compute scale from real captured image size:

```js
const imageSize = latestCapture.image.getSize();
const scaleX = imageSize.width / latestCapture.display.size.width;
const scaleY = imageSize.height / latestCapture.display.size.height;
```

This avoids crop drift across Retina and display scaling setups.

### Selection Preview

Do not crop a local source rectangle from the screenshot to redraw the selected area. That caused zoomed selection preview.

The correct approach is:

1. Draw full screenshot.
2. Draw dark overlay.
3. Clip to selection rect.
4. Draw the full screenshot again into the full viewport.

This keeps the selected region visually identical to the screen.

### Hotkey Recording

Hotkey mapping lives in `src/hotkey-map.js`.

Rules:

- Modifier-only shortcuts are invalid.
- Letter and digit keys come from `event.code` for keyboard-layout stability.
- `Ctrl` and `Cmd` both become `CommandOrControl`.
- F1-F24 can be used without modifiers.
- `Esc` cancels hotkey recording and restores the previous value.

When adding key support, add tests in `tests/config.test.js`.

### Saving Images

Image naming and cropping helpers live in `src/image-save.js`.

Filename format:

```text
Screenshot_YYYY-MM-DD_HH-MM-SS.png
```

Only PNG is currently supported.

## Commands

Install:

```bash
npm install
```

Run:

```bash
npm start
```

Unit tests:

```bash
npm test
```

Electron smoke test:

```bash
npm run smoke
```

Security audit:

```bash
npm audit
```

## Verification Expectations

Before reporting a UI or capture change as complete, run:

```bash
npm test
npm run smoke
```

For dependency changes, also run:

```bash
npm audit
```

For visual changes, start the app with:

```bash
npm start
```

Then manually verify:

- `Snap` appears in the macOS menu bar.
- Settings window opens.
- Hotkey recording works.
- Screenshot overlay is clear, not zoomed or blurry.
- Check button saves.
- Close button and `Esc` cancel without saving.

## Known Constraints

- Development runs as Electron, so macOS permission prompts and menu bar behavior may differ from a packaged app.
- macOS screen recording permission is required for real screenshot pixels.
- The current implementation captures the primary display.
- Multi-monitor behavior is not complete.
- Launch-at-login uses Electron `app.setLoginItemSettings`; packaged app behavior should be re-tested before distribution.

## Design Direction

Keep the interface quiet and utility-focused.

- Avoid big marketing-style UI.
- Avoid adding cards inside cards.
- Keep settings dense and predictable.
- Screenshot controls should feel like common production screenshot tools: compact, legible, and low-friction.

## Change Discipline

When modifying capture behavior, reason from the pixel pipeline:

1. What size is the captured bitmap?
2. What size is the overlay viewport?
3. What coordinate system is the user interaction in?
4. What coordinate system does `nativeImage.crop()` expect?

Most screenshot bugs come from mixing these coordinate systems.
