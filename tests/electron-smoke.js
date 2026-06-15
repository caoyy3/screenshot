const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { app, desktopCapturer, nativeImage, systemPreferences } = require("electron");
const { saveCroppedImage } = require("../src/image-save");

async function run() {
  await app.whenReady();

  const sources = await desktopCapturer.getSources({
    types: ["screen"],
    thumbnailSize: { width: 320, height: 200 }
  });
  if (!sources.length) {
    throw new Error("desktopCapturer did not return any screen sources");
  }
  if (sources[0].thumbnail.isEmpty()) {
    const status =
      process.platform === "darwin"
        ? systemPreferences.getMediaAccessStatus("screen")
        : "unknown";
    console.warn(`screen capture thumbnail is empty; permission status=${status}`);
  }

  const bitmap = Buffer.alloc(20 * 20 * 4, 255);
  const image = nativeImage.createFromBitmap(bitmap, {
    width: 20,
    height: 20,
    scaleFactor: 1
  });
  const saveDir = fs.mkdtempSync(path.join(os.tmpdir(), "snap-save-"));
  const { filePath, cropRect } = saveCroppedImage({
    image,
    rect: { x: 4, y: 5, width: 9, height: 8 },
    saveDir,
    date: new Date(2026, 5, 15, 4, 3, 2)
  });

  if (!fs.existsSync(filePath)) {
    throw new Error("cropped file was not saved");
  }
  if (cropRect.width !== 9 || cropRect.height !== 8) {
    throw new Error(`unexpected crop rect: ${JSON.stringify(cropRect)}`);
  }

  app.quit();
}

run().catch((error) => {
  console.error(error);
  app.exit(1);
});
