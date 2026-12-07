import { useLayoutEffect, useRef } from "react";

// The template's CRT.fs samples tc + tc * tc.yx² * (distortion_fac - 1).
// Encode that same offset for the HTML cards, shop sprites and Canvas 2D overlay.
export const crtScale = 0.992;
export const crtBend = [0.07, 0.10];

export default function CrtFilter({ id }) {
  const svg = useRef(null);
  const image = useRef(null);
  const displacement = useRef(null);

  useLayoutEffect(() => {
    const screen = svg.current.parentElement;
    const map = document.createElement("canvas");
    map.width = map.height = 128;
    const ctx = map.getContext("2d");
    const pixels = ctx.createImageData(map.width, map.height);
    let previousWidth = 0, previousHeight = 0;
    function resize() {
      const w = screen.clientWidth, h = screen.clientHeight;
      if (!w || !h || (w === previousWidth && h === previousHeight)) return;
      previousWidth = w;
      previousHeight = h;
      const range = Math.max(w * crtBend[0], h * crtBend[1]);
      for (let y = 0; y < map.height; y++) {
        const v = (2 * (y + 0.5) / map.height - 1) * crtScale;
        for (let x = 0; x < map.width; x++) {
          const u = (2 * (x + 0.5) / map.width - 1) * crtScale;
          const dx = u * (1 + v * v * crtBend[0]) - u / crtScale;
          const dy = v * (1 + u * u * crtBend[1]) - v / crtScale;
          const i = 4 * (y * map.width + x);
          pixels.data[i] = 255 * (0.5 + w * dx / (2 * range));
          pixels.data[i + 1] = 255 * (0.5 + h * dy / (2 * range));
          pixels.data[i + 3] = 255;
        }
      }
      ctx.putImageData(pixels, 0, 0);
      image.current.setAttribute("href", map.toDataURL("image/png"));
      displacement.current.setAttribute("scale", String(range));
      screen.style.setProperty("--pp-warp", `url(#${id})`);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(screen);
    resize();
    return () => {
      observer.disconnect();
      screen.style.removeProperty("--pp-warp");
    };
  }, [id]);

  return <svg ref={svg} width="0" height="0" className="pp-filter-defs" aria-hidden="true">
    <defs><filter id={id} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feImage ref={image} x="0%" y="0%" width="100%" height="100%" preserveAspectRatio="none" result="curve"/>
      <feDisplacementMap ref={displacement} in="SourceGraphic" in2="curve" scale="0" xChannelSelector="R" yChannelSelector="G"/>
    </filter></defs>
  </svg>;
}
