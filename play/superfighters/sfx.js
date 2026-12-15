"use strict";

/**
 * Lightweight 8-bit Web Audio SFX for authentic Superfighters menus, editor, VS banner & emotes.
 * Respects global mute state (window.__sfMuted).
 */
(() => {
  let ctx = null;
  window.__sfMuted = false;

  function ensureCtx() {
    if (window.__sfMuted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (_) { return null; }
    }
    if (ctx.state === "suspended") {
      try { ctx.resume(); } catch (_) {}
    }
    return ctx;
  }

  function tone(freq, dur, type = "square", vol = 0.055, delay = 0, slideTo = 0) {
    const c = ensureCtx();
    if (!c) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo > 0) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.015);
    } catch (_) {}
  }

  window.sfSfx = {
    click() {
      tone(660, 0.045, "square", 0.04, 0, 880);
    },
    toggle() {
      tone(520, 0.04, "square", 0.04, 0, 740);
    },
    confirm() {
      tone(523, 0.06, "square", 0.05, 0);
      tone(784, 0.09, "square", 0.055, 0.055);
    },
    back() {
      tone(440, 0.05, "square", 0.04, 0, 300);
    },
    vs() {
      tone(220, 0.12, "sawtooth", 0.06, 0);
      tone(330, 0.12, "square", 0.06, 0.09);
      tone(440, 0.14, "square", 0.065, 0.18);
      tone(660, 0.24, "square", 0.07, 0.28);
    },
    invite() {
      tone(784, 0.07, "square", 0.055, 0);
      tone(988, 0.07, "square", 0.055, 0.08);
      tone(1175, 0.14, "square", 0.06, 0.16);
    },
    emote() {
      tone(587, 0.05, "triangle", 0.06, 0, 988);
      tone(880, 0.07, "square", 0.04, 0.045);
    },
    score() {
      tone(659, 0.06, "square", 0.05, 0);
      tone(880, 0.11, "square", 0.055, 0.06);
    },
  };
})();
