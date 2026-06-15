(function initHotkeyMap(root) {
  const MODIFIER_KEYS = new Set([
    "Alt",
    "AltGraph",
    "Control",
    "Meta",
    "Shift"
  ]);

  const SPECIAL_KEYS = new Map([
    [" ", "Space"],
    ["Spacebar", "Space"],
    ["Escape", "Esc"],
    ["Esc", "Esc"],
    ["Enter", "Return"],
    ["Return", "Return"],
    ["Backspace", "Backspace"],
    ["Delete", "Delete"],
    ["Insert", "Insert"],
    ["Tab", "Tab"],
    ["Home", "Home"],
    ["End", "End"],
    ["PageUp", "PageUp"],
    ["PageDown", "PageDown"],
    ["ArrowUp", "Up"],
    ["ArrowDown", "Down"],
    ["ArrowLeft", "Left"],
    ["ArrowRight", "Right"],
    ["+", "Plus"],
    ["=", "Plus"],
    ["-", "Minus"],
    [",", ","],
    [".", "."],
    ["/", "/"],
    ["`", "`"],
    [";", ";"],
    ["'", "'"],
    ["[", "["],
    ["]", "]"],
    ["\\", "\\"]
  ]);

  function keyFromEvent(event) {
    if (MODIFIER_KEYS.has(event.key)) return "";

    if (/^Key[A-Z]$/.test(event.code)) return event.code.slice(3);
    if (/^Digit[0-9]$/.test(event.code)) return event.code.slice(5);
    if (/^Numpad[0-9]$/.test(event.code)) return `num${event.code.slice(6)}`;
    if (/^F([1-9]|1[0-9]|2[0-4])$/.test(event.key)) return event.key;

    return SPECIAL_KEYS.get(event.key) || "";
  }

  function acceleratorFromEvent(event) {
    const key = keyFromEvent(event);
    if (!key) return null;

    const parts = [];
    if (event.ctrlKey || event.metaKey) parts.push("CommandOrControl");
    if (event.altKey) parts.push("Alt");
    if (event.shiftKey) parts.push("Shift");

    if (!parts.length && !/^F([1-9]|1[0-9]|2[0-4])$/.test(key)) return null;
    parts.push(key);
    return parts.join("+");
  }

  const api = { acceleratorFromEvent, keyFromEvent };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.hotkeyMap = api;
})(typeof window !== "undefined" ? window : globalThis);
