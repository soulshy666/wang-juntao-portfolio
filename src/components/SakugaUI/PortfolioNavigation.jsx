import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import "./PortfolioNavigation.css";

const sections = [
  { value: "#top", label: "主页" },
  { value: "#activities", label: "荣誉" },
  { value: "#internships", label: "实习经历" },
  { value: "#projects", label: "项目" },
  { value: "#strengths", label: "最爱" },
  { value: "#profile", label: "联系我" },
];

// Adapted from React Bits StaggeredMenu (JS-CSS). See /licenses/react-bits-staggered-menu.txt.
function StaggeredMenu({ selectedIndex = sections.length - 1, locked, onNavigate }) {
  const [expanded, setExpanded] = useState(false);
  const navRef = useRef(null);
  const toggleRef = useRef(null);
  const motion = useRef(null);
  const listId = useId();

  useLayoutEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ctx = gsap.context(() => {
      const select = gsap.utils.selector(navRef.current);
      const layers = select(".portfolioMenu__layer");
      const panel = select(".portfolioMenu__panel");
      const labels = select(".portfolioMenu__label");
      const numbers = select(".portfolioMenu__number");
      gsap.set([...layers, ...panel], { xPercent: 100 });
      gsap.set(labels, { yPercent: 140, rotation: 10, transformOrigin: "50% 100%" });
      gsap.set(numbers, { opacity: 0 });
      gsap.set(".portfolioMenu__sheets", { visibility: "visible" });
      motion.current = gsap.timeline({ paused: true, defaults: { ease: "power4.out" } })
        .to(layers, { xPercent: 0, duration: 0.5, stagger: 0.07 }, 0)
        .to(panel, { xPercent: 0, duration: 0.65 }, 0.15)
        .to(labels, { yPercent: 0, rotation: 0, duration: 0.9, stagger: 0.095 }, 0.25)
        .to(numbers, { opacity: 1, duration: 0.5, stagger: 0.08 }, 0.35);
    }, navRef);
    function settle() {
      if (reduce.matches) motion.current.progress(toggleRef.current?.getAttribute("aria-expanded") === "true" ? 1 : 0).pause();
    }
    reduce.addEventListener("change", settle);
    return () => {
      reduce.removeEventListener("change", settle);
      ctx.revert();
      motion.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const timeline = motion.current;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timeline.progress(expanded ? 1 : 0).pause();
    } else if (expanded) {
      timeline.timeScale(1).play();
    } else {
      timeline.timeScale(2.8).reverse();
    }
  }, [expanded]);

  function closeMenu() {
    toggleRef.current?.focus({ preventScroll: true });
    setExpanded(false);
  }

  useEffect(() => {
    if (!expanded) return;
    const nav = navRef.current;
    const siblings = [...nav.parentElement.children].filter(el => el !== nav && !el.inert);
    for (const el of siblings) el.inert = true;
    const root = document.documentElement;
    const { overflow, scrollbarGutter } = root.style;
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    function onKey(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
      } else if (event.key === "Tab") {
        const links = nav.querySelectorAll("a[href]");
        const first = toggleRef.current;
        const last = links[links.length - 1];
        const from = document.activeElement;
        if (event.shiftKey && (from === first || !nav.contains(from))) {
          event.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!event.shiftKey && (from === last || !nav.contains(from))) {
          event.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      root.style.overflow = overflow;
      root.style.scrollbarGutter = scrollbarGutter;
      for (const el of siblings) el.inert = false;
    };
  }, [expanded]);

  function followLink(event, hash) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    closeMenu();
    if (onNavigate) {
      event.preventDefault();
      onNavigate(hash);
    }
  }

  return (
    <nav
      ref={navRef}
      className="portfolioMenu"
      aria-label="主导航栏"
      data-open={expanded}
      inert={locked}
    >
      <div className="portfolioMenu__backdrop" aria-hidden="true" onClick={closeMenu} />
      <button
        ref={toggleRef}
        type="button"
        className="portfolioMenu__toggle"
        aria-label={expanded ? "关闭菜单" : "菜单"}
        aria-expanded={expanded}
        aria-controls={listId}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="portfolioMenu__words" aria-hidden="true">
          <span><b>菜单</b><b>关闭</b></span>
        </span>
        <span className="portfolioMenu__plus" aria-hidden="true" />
      </button>
      <div className="portfolioMenu__sheets">
        <div className="portfolioMenu__layer" aria-hidden="true" />
        <div className="portfolioMenu__layer" aria-hidden="true" />
        <div className="portfolioMenu__panel" id={listId} inert={!expanded} aria-hidden={!expanded}>
          <ul>
            {sections.map(({ value, label }, index) => (
              <li key={value}>
                <a href={`/${value}`} aria-current={index === selectedIndex ? "location" : undefined}
                  onClick={(event) => followLink(event, value)}>
                  <span className="portfolioMenu__label">{label}</span>
                  <span className="portfolioMenu__number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  );
}

export default function PortfolioNavigation({ hidden = false, ...props }) {
  return hidden ? null : <StaggeredMenu {...props} />;
}
