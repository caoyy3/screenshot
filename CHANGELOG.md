# Changelog

## 0.1.0 - 2026-06-15

Initial MVP for Snap Save.

### Added

- Electron desktop app for macOS and Windows.
- macOS menu bar item named `Snap`.
- Tray/menu commands: screenshot, settings, quit.
- Settings window for:
  - default screenshot save directory
  - screenshot hotkey
  - launch at login
  - macOS screen recording permission status
- Hotkey recording UI that maps key events to Electron accelerators.
- Global screenshot hotkey registration.
- Full-screen screenshot overlay.
- Drag-to-select capture region.
- Move and resize selected region with edge/corner handles.
- Confirm with green circular check button or `Enter`.
- Cancel with circular close button or `Esc`.
- Automatic PNG save after confirmation.
- Retina-aware overlay canvas rendering to avoid blurry selected regions.
- DPI-aware crop scaling based on real captured image size.
- Hidden-first capture overlay startup to avoid white flash before the screenshot is drawn.
- Unit tests for config, filename generation, crop bounds, and hotkey mapping.
- Electron smoke test for screen source access and PNG crop/save behavior.

### Changed

- Replaced free-text hotkey editing with key recording.
- Reworked capture action UI to a compact toolbar inspired by common chat-app screenshot controls.
- Reworked launch-at-login switch styling to fit the settings form.
- Switched macOS tray/menu bar indicator to a visible text item, `Snap`.

### Fixed

- Fixed selected screenshot preview appearing zoomed.
- Fixed selected screenshot preview appearing blurry on Retina displays.
- Fixed capture overlay flashing white before the screenshot UI appeared.
- Fixed `Esc` cancellation path to match the close button behavior.
- Avoided applying login item settings on every app startup.
- Added explicit macOS screen recording permission feedback.

### Verified

```bash
npm test
npm run smoke
npm audit
npm start
```

Notes:

- `npm audit` reports 0 vulnerabilities after upgrading Electron to `42.4.0`.
- `npm run smoke` may only partially validate real screen pixels if macOS screen capture permissions or the current execution environment restrict captured thumbnails. It still validates Electron startup and crop/save behavior.
