import { useEffect } from "react";
import { createEditionRenderer } from "./editionRenderer";

// Balatro's guaranteed edition pool with Negative excluded: 50 / 35 / 15.
export function createProjectEditionDeal(key, items, announce = true) {
  const types = {};
  for (const item of items) {
    if (!item.featuredBadge && !item.featuredAwards?.length) continue;
    const roll = Math.random();
    types[item.slug] = roll > .85 ? "polychrome" : roll > .5 ? "holo" : "foil";
  }
  return { key, types, presented: new Set(), announce };
}

function editionPulse(seconds, direction) {
  const remaining = Math.max(0, 1 - seconds / .4);
  return {
    scale: 1 + .33 * Math.sin(50.8 * seconds) * remaining ** 3,
    rotation: direction * .20 * Math.sin(40.8 * seconds) * remaining ** 2,
  };
}

function shakeCard(target) {
  const direction = Math.random() < .5 ? -1 : 1;
  const frames = Array.from({ length: 25 }, (_, index) => {
    const { scale, rotation } = editionPulse(.4 * index / 24, direction);
    return { transform: `rotate(${rotation}rad) scale(${scale})` };
  });
  target.direction = direction;
  target.card.classList.add("edition-revealing");
  const animation = target.face.animate(frames, { duration: 400, easing: "linear" });
  target.animation = animation;
  const clear = () => target.card.classList.remove("edition-revealing");
  return animation.finished.then(clear, clear);
}

export function useProjectEditions(fanRef, deal, playSound, onIntroComplete) {
  useEffect(() => {
    if (!deal) return;
    const fan = fanRef.current;
    const targets = new Map();
    const visible = new Set();
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let renderer, attempted = false, frame = 0, lastDraw = -Infinity;
    let nextReveal, introReadyAt;
    let pointer = null;
    let stopped = false;
    let introComplete = !deal.announce;
    let activeShakes = 0;
    let observedCards = false;

    function schedule() {
      if (!stopped && !frame && (visible.size || !introComplete) && !document.hidden) {
        frame = requestAnimationFrame(render);
      }
    }
    function render(now) {
      frame = 0;
      if (document.hidden || (!visible.size && introComplete)) return;
      const idle = fan.dataset.transition === "idle";
      if (fan.dataset.spreadReady !== "true") return;
      if (targets.size && !observedCards) return;
      if (!attempted && visible.size) {
        attempted = true;
        try { renderer = createEditionRenderer(); }
        catch (error) { console.warn("项目卡采用装饰效果", error); }
      }
      if (idle) {
        for (const card of visible) {
          if (!card.hasAttribute("data-edition-shown")
            && (!deal.announce || deal.presented.has(card.dataset.editionProject))) {
            card.setAttribute("data-edition-shown", "");
          }
        }
      }
      const pending = idle && deal.announce
        ? [...visible].filter(node => !deal.presented.has(node.dataset.editionProject)) : [];
      introReadyAt ??= now + (reducedMotion.matches ? 0 : 100);
      nextReveal ??= introReadyAt;
      if (pending.length && now >= nextReveal) {
        const center = fan.getBoundingClientRect().left + fan.clientWidth / 2;
        const distance = node => {
          const bounds = node.getBoundingClientRect();
          return Math.abs(bounds.left + bounds.width / 2 - center);
        };
        const card = pending.find(node => node.classList.contains("isActive"))
          ?? pending.reduce((nearest, node) => distance(node) < distance(nearest) ? node : nearest);
        const target = targets.get(card);
        deal.presented.add(card.dataset.editionProject);
        card.setAttribute("data-edition-shown", "");
        target.revealedAt = now;
        if (!reducedMotion.matches && target.face.animate) {
          activeShakes++;
          shakeCard(target).then(() => {
            activeShakes--;
            schedule();
          });
        }
        playSound?.(target.edition);
        nextReveal = now + 200;
      } else if (idle && !introComplete && now >= introReadyAt && !pending.length && !activeShakes) {
        introComplete = true;
        onIntroComplete?.(deal);
      }

      if (renderer && now - lastDraw >= 1000 / 24) {
        lastDraw = now;
        for (const card of visible) {
          if (!card.hasAttribute("data-edition-shown")) continue;
          const target = targets.get(card);
          const seconds = reducedMotion.matches ? 1.7 : now / 1000 + target.phase;
          const pulseAge = (now - target.revealedAt) / 1000;
          let tilt = pulseAge < .4 && !reducedMotion.matches ? editionPulse(pulseAge, target.direction).rotation * 20 : 0;
          if (pointer?.card === card && !reducedMotion.matches) {
            const bounds = card.getBoundingClientRect();
            tilt += ((pointer.x - bounds.left) / bounds.width - .5) * 1.2;
          }
          target.canvas.dataset.painted = renderer.draw(target, seconds, tilt) ? "true" : "false";
        }
      }
      if ((renderer && !reducedMotion.matches) || pending.length || (idle && !introComplete)) schedule();
    }

    const watcher = new IntersectionObserver(entries => {
      observedCards = true;
      for (const entry of entries) {
        if (entry.isIntersecting && entry.intersectionRatio >= .18) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      schedule();
    }, { threshold: .18 });
    const sizes = new ResizeObserver(() => { lastDraw = -Infinity; schedule(); });
    const poses = new MutationObserver(schedule);
    poses.observe(fan, { attributes: true, attributeFilter: ["data-spread-ready", "data-transition"] });
    for (const canvas of fan.querySelectorAll(".projectFanEditionCanvas")) {
      const card = canvas.closest("[data-edition-project]");
      const image = card.querySelector("img");
      const face = card.querySelector(".projectFanFace");
      const context = canvas.getContext("2d");
      if (!image || !face || !context) continue;
      if (!deal.presented.has(card.dataset.editionProject) && card.hasAttribute("data-edition-shown")) {
        card.removeAttribute("data-edition-shown");
        delete canvas.dataset.painted;
        context.clearRect(0, 0, canvas.width, canvas.height);
      }
      targets.set(card, { card, canvas, face, image, context,
        edition: card.dataset.edition, phase: targets.size * 1.7, revealedAt: -Infinity, direction: 0 });
      image.addEventListener("load", schedule);
      watcher.observe(card);
      sizes.observe(face);
    }
    function point(event) {
      pointer = { card: event.target.closest("[data-edition-project]"), x: event.clientX };
    }
    function clearPointer() { pointer = null; }
    function onMotionChange() {
      lastDraw = -Infinity;
      if (reducedMotion.matches) for (const target of targets.values()) target.animation?.cancel();
      schedule();
    }
    fan.addEventListener("pointermove", point, { passive: true });
    fan.addEventListener("pointerleave", clearPointer);
    document.addEventListener("visibilitychange", schedule);
    reducedMotion.addEventListener("change", onMotionChange);
    schedule();
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      watcher.disconnect();
      sizes.disconnect();
      poses.disconnect();
      fan.removeEventListener("pointermove", point);
      fan.removeEventListener("pointerleave", clearPointer);
      document.removeEventListener("visibilitychange", schedule);
      reducedMotion.removeEventListener("change", onMotionChange);
      for (const target of targets.values()) {
        target.animation?.cancel();
        target.image.removeEventListener("load", schedule);
      }
      renderer?.dispose();
    };
  }, [fanRef, deal, playSound, onIntroComplete]);
}
