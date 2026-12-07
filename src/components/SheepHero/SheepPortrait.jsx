import { useEffect, useRef } from "react";
import { observeRenderVisibility } from "../observeRenderVisibility";
import { createDepthRenderer, createFlatRenderer } from "./sheepRenderer";

const imageRoot = "/assets/sheep-hero";
const ordinaryImage = `${imageRoot}/ordinary.webp`;
const astronautImage = `${imageRoot}/astronaut-hard-shell.webp`;
const depthImage = `${imageRoot}/depth.webp`;
const brushSize = 256;
const brushRadius = brushSize * 0.17;
const fadeDuration = 2300;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function createBrushStamp() {
  const stamp = document.createElement("canvas");
  stamp.width = stamp.height = 80;
  const ctx = stamp.getContext("2d");
  const radius = stamp.width / 2;
  const gradient = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
  gradient.addColorStop(0, "white");
  gradient.addColorStop(0.67, "white");
  gradient.addColorStop(0.84, "rgba(255,255,255,0.53)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, stamp.width, stamp.height);
  return stamp;
}

export default function SheepPortrait({ active = true, suitOn = false }) {
  const root = useRef(null);
  const poster = useRef(null);
  const suitTarget = useRef(suitOn);
  const repaint = useRef(null);

  useEffect(() => {
    suitTarget.current = suitOn;
    repaint.current?.();
  }, [suitOn]);

  useEffect(() => {
    if (!active) return;
    const element = root.current;
    const section = element.closest("section") ?? element;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const brush = document.createElement("canvas");
    brush.width = brush.height = brushSize;
    const ink = brush.getContext("2d");
    if (!ink) return;
    const stamp = createBrushStamp();
    const look = { x: 0, y: 0 };
    const target = { x: 0, y: 0 };
    let visible = false, disposed = false, loading = false;
    let suit = Number(suitTarget.current), lastStamp = null;
    let brushChanged = true, strokeTime = 0, lastFrame = 0, frame = 0;
    let canvas, renderer, images;

    function schedule() {
      if (visible && renderer && !frame) frame = requestAnimationFrame(render);
    }

    function clearStroke() {
      ink.clearRect(0, 0, brushSize, brushSize);
      brushChanged = true;
      strokeTime = 0;
      lastStamp = null;
    }

    function render(now) {
      frame = 0;
      const elapsed = Math.max(0, now - (lastFrame || now));
      lastFrame = now;
      const easing = reduced.matches ? 1 : 1 - Math.exp(-elapsed / 105);
      const suitGoal = Number(suitTarget.current);
      look.x += ((reduced.matches ? 0 : target.x) - look.x) * easing;
      look.y += ((reduced.matches ? 0 : target.y) - look.y) * easing;
      suit += (suitGoal - suit) * easing;
      const settling = Math.abs(suit - suitGoal) > 0.001
        || (!reduced.matches && Math.hypot(target.x - look.x, target.y - look.y) > 0.001);
      if (!settling) suit = suitGoal;
      if (strokeTime && !reduced.matches) {
        if (now - strokeTime > fadeDuration) {
          clearStroke();
        } else {
          ink.globalCompositeOperation = "destination-out";
          // Clamp after idle so the very first new mark does not vanish in one frame.
          ink.fillStyle = `rgba(0,0,0,${1 - Math.exp(-Math.min(elapsed, 50) / 565)})`;
          ink.fillRect(0, 0, brushSize, brushSize);
          ink.globalCompositeOperation = "source-over";
          brushChanged = true;
        }
      }
      renderer.draw(look, suit, brushChanged);
      brushChanged = false;
      canvas.hidden = false;
      poster.current.style.visibility = "hidden";
      if (settling || (strokeTime && !reduced.matches)) schedule();
      else lastFrame = 0;
    }

    function resize() {
      if (!canvas) return;
      const box = element.getBoundingClientRect();
      const resolution = Math.min(1.65, window.devicePixelRatio || 1);
      const size = Math.max(1, Math.min(1400, Math.round(Math.min(box.width, box.height) * resolution)));
      if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
      schedule();
    }

    function setupRenderer(flatOnly = false) {
      const newCanvas = () => {
        const node = document.createElement("canvas");
        node.className = "sheepPortrait__canvas";
        node.setAttribute("aria-hidden", "true");
        node.hidden = true;
        return node;
      };
      canvas = newCanvas();
      if (!flatOnly && images[2]) renderer = createDepthRenderer(canvas, images, brush);
      if (!renderer) {
        canvas = newCanvas();
        renderer = createFlatRenderer(canvas, images, brush);
      } else {
        canvas.addEventListener("webglcontextlost", lostContext);
      }
      if (!renderer) return;
      element.appendChild(canvas);
      resize();
    }

    function lostContext(event) {
      event.preventDefault();
      canvas.removeEventListener("webglcontextlost", lostContext);
      canvas.remove();
      renderer = null;
      poster.current.style.visibility = "";
      if (!disposed) setupRenderer(true);
    }

    async function start() {
      if (loading) return;
      loading = true;
      try {
        images = await Promise.all([loadImage(ordinaryImage), loadImage(astronautImage), loadImage(depthImage).catch(() => null)]);
      } catch {
        // Keep the accessible static portrait if an outfit asset could not load.
        loading = false;
        return;
      }
      if (!disposed) setupRenderer();
    }

    function pointerMove(event) {
      if (!visible || event.pointerType === "touch") return;
      const bounds = element.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      target.x = Math.max(-1, Math.min(1, x * 2 - 1));
      target.y = Math.max(-1, Math.min(1, y * 2 - 1));
      if (x >= 0 && x <= 1 && y >= 0 && y <= 1 && !suitTarget.current) {
        if (reduced.matches) clearStroke();
        const end = { x: x * brushSize, y: y * brushSize };
        const from = lastStamp ?? end;
        const distance = Math.hypot(end.x - from.x, end.y - from.y);
        const steps = Math.max(1, Math.ceil(distance / (brushRadius * 0.28)));
        for (let step = 1; step <= steps; step++) {
          const t = step / steps;
          ink.drawImage(stamp, from.x + (end.x - from.x) * t - brushRadius,
            from.y + (end.y - from.y) * t - brushRadius, brushRadius * 2, brushRadius * 2);
        }
        lastStamp = end;
        strokeTime = performance.now();
        brushChanged = true;
      } else {
        lastStamp = null;
        if (reduced.matches && strokeTime) clearStroke();
      }
      schedule();
    }

    function pointerLeave() {
      target.x = target.y = 0;
      lastStamp = null;
      if (reduced.matches) clearStroke();
      schedule();
    }

    function motionChanged() {
      clearStroke();
      pointerLeave();
    }

    const stopObserving = observeRenderVisibility(element, (next) => {
      visible = next;
      if (visible) {
        if (!renderer) void start();
        resize();
      } else {
        cancelAnimationFrame(frame);
        frame = lastFrame = 0;
        look.x = look.y = target.x = target.y = 0;
        clearStroke();
      }
    });
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    section.addEventListener("pointermove", pointerMove, { passive: true });
    section.addEventListener("pointerleave", pointerLeave);
    reduced.addEventListener("change", motionChanged);
    repaint.current = schedule;
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      stopObserving();
      observer.disconnect();
      section.removeEventListener("pointermove", pointerMove);
      section.removeEventListener("pointerleave", pointerLeave);
      reduced.removeEventListener("change", motionChanged);
      canvas?.removeEventListener("webglcontextlost", lostContext);
      renderer?.release();
      canvas?.remove();
      if (poster.current) poster.current.style.visibility = "";
      repaint.current = null;
    };
  }, [active]);

  return (
    <div ref={root} className="sheepPortrait" aria-hidden="true">
      <img ref={poster} className="sheepPortrait__poster" src={suitOn ? astronautImage : ordinaryImage}
        alt="" width="1254" height="1254" draggable="false" fetchPriority="high" />
    </div>
  );
}
