import { useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";
import "./ProjectCardWipe.css";

const coveredPose = "translate3d(0, 0, 0) rotate(-17deg) scale(1)";
const fold = "cubic-bezier(.46, .06, .36, 1)";
const sweep = "cubic-bezier(.42, .05, .4, .98)";

function placeToken(bounds, token, curtain) {
  Object.assign(token.style, {
    left: `${bounds.left}px`,
    top: `${bounds.top}px`,
    width: `${bounds.width}px`,
    height: `${bounds.height}px`,
  });
  curtain.style.setProperty("--wipe-origin-x", `${bounds.left + (bounds.width - window.innerWidth) / 2}px`);
  curtain.style.setProperty("--wipe-origin-y", `${bounds.top + (bounds.height - window.innerHeight) / 2}px`);
}

function fitCardToken(sourceCard, token, curtain, previews) {
  const bounds = sourceCard.getBoundingClientRect();
  const width = sourceCard.offsetWidth;
  const height = sourceCard.offsetHeight;
  if (!width || !height || !bounds.width || !bounds.height) {
    throw new Error("无法读取收拢后卡牌的位置");
  }
  placeToken(bounds, token, curtain);

  const sourceStyle = getComputedStyle(sourceCard);
  token.style.fontFamily = sourceStyle.fontFamily;
  for (const property of ["--sk-ink", "--sk-card", "--sk-soft", "--sk-btn-line", "--sk-btn-sh", "--sk-acc"]) {
    token.style.setProperty(property, sourceStyle.getPropertyValue(property));
  }
  for (const preview of previews) {
    Object.assign(preview.style, {
      width: `${width}px`,
      height: `${height}px`,
      scale: `${bounds.width / width} ${bounds.height / height}`,
    });
    copyProjectFace(sourceCard, preview);
  }
}

function fitAwardToken(sourceRow, preview, token, curtain) {
  const centerX = window.innerWidth / 2;
  const centerY = window.innerHeight / 2;
  const width = Math.min(460, window.innerWidth * 0.76, window.innerHeight * 0.73);
  const height = width * 20 / 32;
  placeToken({ left: centerX - width / 2, top: centerY - height / 2, width, height }, token, curtain);

  const row = sourceRow.getBoundingClientRect();
  const x = preview?.x ?? row.left + row.width / 2;
  const y = preview?.y ?? row.top + row.height / 2;
  const rotation = preview?.rotation ?? -9;
  const scale = preview ? preview.width / width : 0.86;
  return `translate3d(${x - centerX}px, ${y - centerY}px, 0) rotate(${rotation}deg) scale(${scale})`;
}

function copyProjectFace(sourceCard, preview) {
  const sourceFace = sourceCard.querySelector(".projectFanFace");
  const card = sourceCard.cloneNode(false);
  card.removeAttribute("style");
  card.removeAttribute("tabindex");
  card.removeAttribute("aria-describedby");
  const face = sourceFace.cloneNode(true);
  face.querySelectorAll("img").forEach(image => { image.loading = "eager"; });
  const canvases = face.querySelectorAll("canvas");
  sourceFace.querySelectorAll("canvas").forEach((canvas, index) => {
    if (canvas.width && canvas.height) canvases[index].getContext("2d")?.drawImage(canvas, 0, 0);
  });
  card.append(face);
  preview.replaceChildren(card);
}

export default function ProjectCardWipe({ transition, duration, deckGathered, onMidpoint, onComplete }) {
  const rootRef = useRef(null);
  const curtainRef = useRef(null);
  const tokenRef = useRef(null);
  const cardRef = useRef(null);
  const frontRef = useRef(null);
  const backRef = useRef(null);
  const award = transition.award;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ready = reduced || Boolean(award) || deckGathered;

  useLayoutEffect(() => {
    if (!ready) return;
    const root = rootRef.current;
    const curtain = curtainRef.current;
    const token = tokenRef.current;
    const card = cardRef.current;
    const source = transition.sourceElement;
    const fan = source.closest(".pp-fan");
    const sequence = Math.min(1300, Math.max(520, duration * 1350));
    const animations = [];
    let cancelled = false;
    let swapped = false;

    function animate(element, frames, durationMs, easing = "linear") {
      const animation = element.animate(frames, { duration: durationMs, easing, fill: "both" });
      animations.push(animation);
      return animation.finished;
    }

    function swap() {
      if (cancelled || swapped) return;
      swapped = true;
      flushSync(() => onMidpoint(transition));
    }

    async function play() {
      if (reduced) {
        root.dataset.phase = "cover";
        await animate(curtain, [{ opacity: 0 }, { opacity: 1 }], 95);
        if (cancelled) return;
        swap();
        root.dataset.phase = "reveal";
        await animate(curtain, [{ opacity: 1 }, { opacity: 0 }], 140);
        return;
      }

      if (award) {
        const start = fitAwardToken(source, award.preview, token, curtain);
        await animate(token, [
          { transform: start },
          { transform: "translate3d(0, 0, 0) rotate(0deg) scale(1)" },
        ], sequence * .39, sweep);
        if (cancelled) return;
      } else {
        fitCardToken(source, token, curtain, [frontRef.current, backRef.current]);
        fan?.setAttribute("data-route-flipping", "");
      }
      root.dataset.phase = "flip";
      await animate(card, [
        { transform: "rotateY(0deg)" },
        { transform: "rotateY(180deg)", offset: .82 },
        { transform: "rotateY(180deg)" },
      ], sequence * .42, fold);
      if (cancelled) return;

      root.dataset.phase = "cover";
      await animate(curtain, [
        { transform: "translate3d(var(--wipe-origin-x), var(--wipe-origin-y), 0) rotate(-32deg) scale(0)" },
        { transform: coveredPose },
      ], sequence * .26, sweep);
      if (cancelled) return;

      swap();
      root.dataset.phase = "reveal";
      await animate(curtain, [
        { transform: coveredPose },
        { transform: "translate3d(156vmax, -19vmax, 0) rotate(-12deg) scale(1)" },
      ], sequence * .32, sweep);
    }

    play().then(() => {
      if (!cancelled) onComplete();
    }, (error) => {
      if (cancelled) return;
      console.warn("项目转场动画未完成", error);
      swap();
      onComplete();
    });
    return () => {
      cancelled = true;
      fan?.removeAttribute("data-route-flipping");
      animations.forEach(animation => animation.cancel());
    };
  }, [award, duration, onComplete, onMidpoint, ready, reduced, transition]);

  const face = ref => award ? (
    <div className="projectCardWipe__awardFace awardPreviewFace">
      <img src={award.image} alt="" />
    </div>
  ) : <div className="projectCardWipe__preview pp-fan" ref={ref} />;

  return (
    <div className="projectCardWipe" ref={rootRef} data-award={award ? "" : undefined} data-phase="gather" aria-hidden="true">
      <div className="projectCardWipe__curtain" ref={curtainRef} />
      <div className="projectCardWipe__token" ref={tokenRef} inert>
        <div className="projectCardWipe__card" ref={cardRef}>
          <div className="projectCardWipe__face projectCardWipe__front">
            {face(frontRef)}
          </div>
          <div className="projectCardWipe__face projectCardWipe__back">
            {face(backRef)}
          </div>
        </div>
      </div>
    </div>
  );
}
