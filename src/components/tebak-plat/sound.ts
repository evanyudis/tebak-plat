"use client";

import { useSyncExternalStore } from "react";
import { createUISFX, type CueName, type UISFXPlayer } from "uisfx";

const KEY = "tp-sound";
const DEFAULTS = { enabled: true, volume: 0.7 };
let preferences = DEFAULTS;
let player: UISFXPlayer | null = null;
let unlocked = false;
let owners = 0;
let revision = 0;
const listeners = new Set<() => void>();

function loadPreferences() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    preferences = {
      enabled: typeof saved?.enabled === "boolean" ? saved.enabled : true,
      volume:
        typeof saved?.volume === "number" && Number.isFinite(saved.volume)
          ? Math.max(0, Math.min(1, saved.volume))
          : 0.7,
    };
  } catch {
    preferences = DEFAULTS;
  }
  listeners.forEach((notify) => notify());
}

function savePreferences() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(preferences));
  } catch {
    // Private browsing can deny storage; the current session still keeps mute.
  }
  listeners.forEach((notify) => notify());
}

function fromGesture() {
  if (typeof window === "undefined" || !owners || !preferences.enabled)
    return null;
  player ??= createUISFX({ pack: "arcade", ...preferences });
  const current = player;
  // unlock() calls AudioContext.resume synchronously, before the handler yields.
  void current.unlock().then((ready) => {
    if (player === current) unlocked = ready;
  });
  return current;
}

function stopAll() {
  revision++;
  player?.stopAll();
}

export const sound = {
  retain() {
    if (typeof window === "undefined") return () => {};
    if (owners++ === 0) loadPreferences();
    return () => {
      if (--owners !== 0) return;
      stopAll();
      // Strict Mode's immediate remount reuses the player; final teardown disposes it.
      queueMicrotask(() => {
        if (owners) return;
        const disposed = player;
        player = null;
        unlocked = false;
        void disposed?.destroy();
      });
    };
  },
  play(cue: CueName) {
    // A null handle (muted or Web Audio unavailable) needs no deferred playback.
    return fromGesture()?.play(cue) ?? null;
  },
  outcome() {
    const current = fromGesture();
    const started = revision;
    return (cue: CueName) => {
      if (
        current &&
        current === player &&
        started === revision &&
        owners &&
        unlocked &&
        preferences.enabled
      )
        current.play(cue);
    };
  },
  stopAll,
  setEnabled(enabled: boolean) {
    if (!enabled) stopAll();
    preferences = { ...preferences, enabled };
    player?.setEnabled(enabled);
    savePreferences();
    if (enabled) sound.play("toggle-on");
  },
  setVolume(volume: number) {
    preferences = { ...preferences, volume: Math.max(0, Math.min(1, volume)) };
    player?.setVolume(preferences.volume);
    savePreferences();
  },
};

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export function useSoundPreferences() {
  return useSyncExternalStore(
    subscribe,
    () => preferences,
    () => DEFAULTS,
  );
}
