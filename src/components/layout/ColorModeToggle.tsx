"use client";

import { useEffect, useSyncExternalStore } from "react";

const KEY = "depth-color-mode";
type Mode = "matrix" | "classic";
const listeners = new Set<() => void>();

function read(): Mode {
  return localStorage.getItem(KEY) === "classic" ? "classic" : "matrix";
}
function write(mode: Mode) {
  localStorage.setItem(KEY, mode);
  document.documentElement.dataset.colorMode = mode;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Applies the saved color mode on every page load. */
export function ColorModeInit() {
  useEffect(() => {
    document.documentElement.dataset.colorMode = read();
  }, []);
  return null;
}

/** Switches between MATRIX (white gains) and classic (green gains), saved in this browser. */
export function ColorModeToggle() {
  const mode = useSyncExternalStore(subscribe, read, () => "matrix" as Mode);
  return (
    <div className="flex gap-px" role="radiogroup" aria-label="Color mode">
      {(["matrix", "classic"] as const).map((m) => (
        <button
          key={m}
          role="radio"
          aria-checked={mode === m}
          onClick={() => write(m)}
          className={`label h-9 flex-1 cursor-pointer border ${mode === m ? "border-inverted bg-inverted text-on-inverted!" : "border-border bg-background hover:text-primary"}`}
        >
          {m}
        </button>
      ))}
    </div>
  );
}
