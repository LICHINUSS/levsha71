"use strict";

(() => {
  let debounceTimer = 0;

  function collectRuffleEntries() {
    const entries = {};
    let totalBytes = 0;
    let slotCount = 0;
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (!k || k.startsWith("sf_ui_")) continue;
        const v = window.localStorage.getItem(k);
        if (typeof v !== "string") continue;
        entries[k] = v;
        totalBytes += v.length;
        if (k.toLowerCase().includes("superfighter") || v.length > 32) {
          slotCount++;
        }
      }
    } catch (_) {}

    let score = 0;
    if (slotCount > 0 && totalBytes > 24) {
      let checksum = 0;
      for (const val of Object.values(entries)) {
        for (let i = 0; i < val.length; i++) {
          checksum = (checksum + val.charCodeAt(i)) & 0xFFFF;
        }
      }
      score = totalBytes * 10 + slotCount * 100 + (checksum % 97);
    }
    return {
      entries,
      slot_count: slotCount,
      bytes: totalBytes,
      progress_score: score
    };
  }

  function flushBridge(isMutation) {
    if (debounceTimer) {
      window.clearTimeout(debounceTimer);
      debounceTimer = 0;
    }
    try {
      const data = collectRuffleEntries();
      window.LavkaSaveBridge?.onSaveSnapshot(JSON.stringify(data), Boolean(isMutation));
    } catch (_) {}
  }

  function scheduleBridgeMutation() {
    if (debounceTimer) window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => flushBridge(true), 280);
  }

  const origSetItem = Storage.prototype.setItem;
  const origRemoveItem = Storage.prototype.removeItem;
  const origClear = Storage.prototype.clear;

  Storage.prototype.setItem = function (k, v) {
    origSetItem.call(this, k, v);
    if (this === window.localStorage && !String(k).startsWith("sf_ui_")) scheduleBridgeMutation();
  };
  Storage.prototype.removeItem = function (k) {
    origRemoveItem.call(this, k);
    if (this === window.localStorage && !String(k).startsWith("sf_ui_")) scheduleBridgeMutation();
  };
  Storage.prototype.clear = function () {
    origClear.call(this);
    if (this === window.localStorage) scheduleBridgeMutation();
  };

  window.lavkaExportSaves = () => {
    flushBridge(false);
    return true;
  };

  window.lavkaApplyCloudSave = (entriesJsonStr) => {
    try {
      const entries = JSON.parse(entriesJsonStr);
      if (!entries || typeof entries !== "object") return false;
      let gameChanged = false;
      let controlsChanged = false;
      for (const [k, v] of Object.entries(entries)) {
        if (typeof v !== "string" || k.startsWith("sf_ui_")) continue;
        if (window.localStorage.getItem(k) !== v) {
          origSetItem.call(window.localStorage, k, v);
          if (k === "sf_cloud_controls_v1") controlsChanged = true;
          else gameChanged = true;
        }
      }
      if (controlsChanged) {
        try { window.sfControls?.reloadCloudControls?.(); } catch (_) {}
      }
      if (gameChanged) {
        window.setTimeout(() => window.location.reload(), 80);
      }
      return gameChanged || controlsChanged;
    } catch (_) {
      return false;
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushBridge(true);
  });
})();
