import { flushSync } from "react-dom";
import "./PackTableTransition.css";

let activeTransition;
export const paintPackScene = "portfolio:paint-pack-scene";
export const packEntranceMs = 540;

export function hasEnteredPackTable({ top, bottom, height }) {
  return height > 0 && top <= 1 && bottom > 0;
}

// Hold the outgoing viewport while the project section is restored and its field paints.
export function transitionToPackTable(update) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }
  activeTransition?.skipTransition();
  const root = document.documentElement;
  root.classList.add("pp-scene-crossfade");
  const transition = document.startViewTransition(() => {
    flushSync(update);
    // Browsers can suspend requestAnimationFrame while capturing the new view.
    document.dispatchEvent(new Event(paintPackScene));
  });
  activeTransition = transition;
  const clear = () => {
    if (activeTransition !== transition) return;
    root.classList.remove("pp-scene-crossfade");
    activeTransition = null;
  };
  transition.finished.then(clear, clear);
}
