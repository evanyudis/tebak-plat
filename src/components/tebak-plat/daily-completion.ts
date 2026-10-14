"use client";
import { useSyncExternalStore } from "react";
import { jakartaDay, type Mode } from "./game";

const completionEvent = "tp-daily-completed";
const sessionCompleted = new Set<string>();

function completionKey(mode: Mode, day: string) {
  return `tp-daily-completed:${day}:${mode}`;
}

function isCompleted(mode: Mode) {
  const key = completionKey(mode, jakartaDay());
  if (sessionCompleted.has(key)) return true;
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function subscribe(update: () => void) {
  let midnight: ReturnType<typeof setTimeout>;
  function scheduleMidnight() {
    const nextDay = Date.parse(`${jakartaDay()}T00:00:00+07:00`) + 86400000;
    midnight = setTimeout(
      () => {
        update();
        scheduleMidnight();
      },
      nextDay - Date.now() + 1,
    );
  }
  function resume() {
    if (document.hidden) return;
    update();
    clearTimeout(midnight);
    scheduleMidnight();
  }
  window.addEventListener("storage", update);
  window.addEventListener(completionEvent, update);
  document.addEventListener("visibilitychange", resume);
  scheduleMidnight();
  return () => {
    clearTimeout(midnight);
    window.removeEventListener("storage", update);
    window.removeEventListener(completionEvent, update);
    document.removeEventListener("visibilitychange", resume);
  };
}

export function useDailyCompletion(mode: Mode) {
  return useSyncExternalStore(
    subscribe,
    () => isCompleted(mode),
    () => true,
  );
}

export function completeDaily(mode: Mode, day: string) {
  const key = completionKey(mode, day);
  sessionCompleted.add(key);
  try {
    localStorage.setItem(key, "1");
  } catch {
    // Completion still locks the chip for this session if browser storage is unavailable.
  }
  window.dispatchEvent(new Event(completionEvent));
}
