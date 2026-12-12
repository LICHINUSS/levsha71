"use strict";

/**
 * Mobile touch precision & tactile feedback layer for Jacksmith:
 * - Subtle golden pointer reticle so fingers never obscure molten metal pouring / hammering.
 * - Accidental palm / secondary-touch rejection while dragging with the primary finger.
 * - Native Android haptic micro-tick bridge (zero extra permissions, throttled safely).
 */
(() => {
  let activePointerId = null;
  let lastHapticMs = 0;

  const ring = document.createElement("div");
  ring.id = "touch-ring";
  ring.setAttribute("aria-hidden", "true");

  function attachRing() {
    if (!ring.parentNode && document.body) {
      document.body.appendChild(ring);
    }
  }

  function moveRing(x, y, dragging) {
    attachRing();
    ring.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${dragging ? 0.86 : 1})`;
    ring.classList.add("visible");
  }

  function hideRing() {
    ring.classList.remove("visible");
  }

  function hapticTick() {
    const now = performance.now();
    if (now - lastHapticMs < 38) return;
    lastHapticMs = now;
    try {
      window.LavkaHapticBridge?.tick();
    } catch (_) {}
  }

  function onPointerDown(e) {
    if (e.pointerType !== "touch") return;
    if (activePointerId !== null && activePointerId !== e.pointerId) {
      // Ignore stray secondary palm touches while primary finger is pouring or hammering
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }
    activePointerId = e.pointerId;
    moveRing(e.clientX, e.clientY, false);
    hapticTick();
  }

  function onPointerMove(e) {
    if (e.pointerType !== "touch") return;
    if (activePointerId !== null && activePointerId !== e.pointerId) {
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }
    if (activePointerId === e.pointerId) {
      moveRing(e.clientX, e.clientY, true);
    }
  }

  function onPointerEnd(e) {
    if (e.pointerType !== "touch") return;
    if (activePointerId === e.pointerId) {
      activePointerId = null;
      hideRing();
    }
  }

  function resetPointer() {
    activePointerId = null;
    hideRing();
  }

  function init() {
    attachRing();
    const stage = document.querySelector("#stage");
    if (!stage) return;
    stage.addEventListener("pointerdown", onPointerDown, { capture: true, passive: false });
    stage.addEventListener("pointermove", onPointerMove, { capture: true, passive: false });
    window.addEventListener("pointerup", onPointerEnd, { capture: true, passive: true });
    window.addEventListener("pointercancel", onPointerEnd, { capture: true, passive: true });
    window.addEventListener("blur", resetPointer);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible") resetPointer();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
