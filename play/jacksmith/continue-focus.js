"use strict";

window.flashJacksmithFocus = (player) => {
  let pressed = null;

  function continueField(event) {
    if (!event.isTrusted || !event.isPrimary || event.button !== 0) return null;
    const root = player.shadowRoot;
    const field = root?.getElementById("virtual-keyboard");
    const canvas = root?.querySelector("canvas");
    if (!field || root.activeElement !== field || !canvas || !event.composedPath().includes(canvas)) return null;
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 640, rect.height / 480);
    if (!scale) return null;
    const x = (event.clientX - rect.left - (rect.width - 640 * scale) / 2) / scale;
    const y = (event.clientY - rect.top - (rect.height - 480 * scale) / 2) / scale;
    return x >= 350 && x <= 462 && y >= 302 && y <= 327 ? field : null;
  }

  const observe = { capture: true, passive: true };
  player.addEventListener("pointerdown", (event) => {
    const field = continueField(event);
    pressed = field ? { id: event.pointerId, field } : null;
  }, observe);
  player.addEventListener("pointercancel", () => { pressed = null; }, observe);
  player.addEventListener("pointerup", (event) => {
    const started = pressed;
    pressed = null;
    if (!started || started.id !== event.pointerId || continueField(event) !== started.field) return;
    const field = started.field;
    // Let Ruffle finish dispatching the original click before releasing DOM focus.
    setTimeout(() => {
      if (field.getRootNode().activeElement === field) field.blur();
    }, 0);
  }, observe);
};
