export function observeRenderVisibility(element, onChange, { pauseDuringScroll = false } = {}) {
  let intersects = false;
  let active = false;
  let resumeTimer = 0;
  const update = () => {
    const next = intersects && !document.hidden && !resumeTimer;
    if (next === active) return;
    active = next;
    onChange(active);
  };
  const onScroll = () => {
    clearTimeout(resumeTimer);
    resumeTimer = window.setTimeout(() => {
      resumeTimer = 0;
      update();
    }, 110);
    update();
  };
  const observer = new IntersectionObserver(([entry]) => {
    const { width, height } = entry.intersectionRect;
    intersects = entry.isIntersecting && width > 0 && height > 0;
    if (pauseDuringScroll) {
      if (intersects) window.addEventListener("scroll", onScroll, { passive: true });
      else {
        window.removeEventListener("scroll", onScroll);
        clearTimeout(resumeTimer);
        resumeTimer = 0;
      }
    }
    update();
  }, { threshold: [0, 0.001] });
  observer.observe(element);
  document.addEventListener("visibilitychange", update);
  return () => {
    observer.disconnect();
    clearTimeout(resumeTimer);
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", update);
  };
}
