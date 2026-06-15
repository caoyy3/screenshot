const canvas = document.querySelector("#canvas");
const ctx = canvas.getContext("2d");
const selectionEl = document.querySelector("#selection");
const confirmButton = document.querySelector("#confirm");
const cancelButton = document.querySelector("#cancel");

const MIN_SIZE = 8;
let screenshot = null;
let rect = null;
let drag = null;
let canvasScale = 1;

function normalizeRect(startX, startY, endX, endY) {
  const x = Math.min(startX, endX);
  const y = Math.min(startY, endY);
  return {
    x,
    y,
    width: Math.abs(endX - startX),
    height: Math.abs(endY - startY)
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function pointFromEvent(event) {
  return {
    x: clamp(event.clientX, 0, window.innerWidth),
    y: clamp(event.clientY, 0, window.innerHeight)
  };
}

function setRect(nextRect) {
  rect = {
    x: clamp(nextRect.x, 0, window.innerWidth - MIN_SIZE),
    y: clamp(nextRect.y, 0, window.innerHeight - MIN_SIZE),
    width: clamp(nextRect.width, MIN_SIZE, window.innerWidth),
    height: clamp(nextRect.height, MIN_SIZE, window.innerHeight)
  };
  if (rect.x + rect.width > window.innerWidth) rect.width = window.innerWidth - rect.x;
  if (rect.y + rect.height > window.innerHeight) rect.height = window.innerHeight - rect.y;
  render();
}

function render() {
  canvasScale = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.round(width * canvasScale);
  canvas.height = Math.round(height * canvasScale);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.clearRect(0, 0, width, height);
  if (screenshot) {
    ctx.drawImage(screenshot, 0, 0, width, height);
  }
  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.fillRect(0, 0, width, height);

  if (!rect) {
    selectionEl.hidden = true;
    return;
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.width, rect.height);
  ctx.clip();
  ctx.drawImage(screenshot, 0, 0, width, height);
  ctx.restore();

  selectionEl.hidden = false;
  selectionEl.style.left = `${rect.x}px`;
  selectionEl.style.top = `${rect.y}px`;
  selectionEl.style.width = `${rect.width}px`;
  selectionEl.style.height = `${rect.height}px`;
}

function resizeRect(handle, origin, current) {
  const left = origin.x;
  const top = origin.y;
  const right = origin.x + origin.width;
  const bottom = origin.y + origin.height;

  const next = { left, top, right, bottom };
  if (handle.includes("n")) next.top = current.y;
  if (handle.includes("s")) next.bottom = current.y;
  if (handle.includes("w")) next.left = current.x;
  if (handle.includes("e")) next.right = current.x;

  if (next.right - next.left < MIN_SIZE) {
    if (handle.includes("w")) next.left = next.right - MIN_SIZE;
    else next.right = next.left + MIN_SIZE;
  }
  if (next.bottom - next.top < MIN_SIZE) {
    if (handle.includes("n")) next.top = next.bottom - MIN_SIZE;
    else next.bottom = next.top + MIN_SIZE;
  }

  return normalizeRect(next.left, next.top, next.right, next.bottom);
}

canvas.addEventListener("pointerdown", (event) => {
  const point = pointFromEvent(event);
  drag = { type: "create", start: point };
  setRect({ x: point.x, y: point.y, width: MIN_SIZE, height: MIN_SIZE });
});

selectionEl.addEventListener("pointerdown", (event) => {
  if (!rect) return;
  event.stopPropagation();
  const handle = event.target.dataset.handle;
  const point = pointFromEvent(event);
  drag = {
    type: handle ? "resize" : "move",
    handle,
    start: point,
    origin: { ...rect }
  };
});

window.addEventListener("pointermove", (event) => {
  if (!drag) return;
  const point = pointFromEvent(event);

  if (drag.type === "create") {
    setRect(normalizeRect(drag.start.x, drag.start.y, point.x, point.y));
    return;
  }

  if (drag.type === "move") {
    setRect({
      ...drag.origin,
      x: drag.origin.x + point.x - drag.start.x,
      y: drag.origin.y + point.y - drag.start.y
    });
    return;
  }

  setRect(resizeRect(drag.handle, drag.origin, point));
});

window.addEventListener("pointerup", () => {
  drag = null;
});

confirmButton.addEventListener("click", async (event) => {
  event.stopPropagation();
  if (rect) await window.snapSave.confirmCapture(rect);
});

cancelButton.addEventListener("click", async (event) => {
  event.stopPropagation();
  await window.snapSave.cancelCapture();
});

window.addEventListener("keydown", async (event) => {
  if (event.key === "Escape") {
    await window.snapSave.cancelCapture();
    return;
  }
  if (event.key === "Enter" && rect) {
    await window.snapSave.confirmCapture(rect);
  }
});

window.addEventListener("resize", render);

async function init() {
  const capture = await window.snapSave.getCaptureImage();
  if (!capture) return;
  screenshot = new Image();
  screenshot.onload = () => {
    render();
    window.snapSave.markOverlayReady();
  };
  screenshot.src = capture.dataUrl;
}

init();
