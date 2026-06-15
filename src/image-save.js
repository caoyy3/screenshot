const fs = require("node:fs");
const path = require("node:path");

function buildScreenshotName(date = new Date()) {
  const pad = (value) => String(value).padStart(2, "0");
  const stamp = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ].join("-");
  const time = [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join("-");
  return `Screenshot_${stamp}_${time}.png`;
}

function clampRect(rect, bounds) {
  const x = Math.max(0, Math.min(Math.round(rect.x), bounds.width));
  const y = Math.max(0, Math.min(Math.round(rect.y), bounds.height));
  const right = Math.max(x, Math.min(Math.round(rect.x + rect.width), bounds.width));
  const bottom = Math.max(y, Math.min(Math.round(rect.y + rect.height), bounds.height));

  return {
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, bottom - y)
  };
}

function saveCroppedImage({ image, rect, saveDir, date = new Date() }) {
  const size = image.getSize();
  const cropRect = clampRect(rect, size);
  const cropped = image.crop(cropRect);
  fs.mkdirSync(saveDir, { recursive: true });
  const filePath = path.join(saveDir, buildScreenshotName(date));
  fs.writeFileSync(filePath, cropped.toPNG());
  return { filePath, cropRect };
}

module.exports = {
  buildScreenshotName,
  clampRect,
  saveCroppedImage
};
