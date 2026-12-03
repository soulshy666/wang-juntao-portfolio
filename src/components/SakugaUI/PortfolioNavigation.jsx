import { useEffect, useId, useRef, useState } from "react";
import "./SakugaUI.css";

const sections = [
  { value: "#top", label: "主页" },
  { value: "#activities", label: "荣誉" },
  { value: "#projects", label: "项目" },
  { value: "#strengths", label: "最爱" },
  { value: "#profile", label: "联系我" },
];

export default function PortfolioNavigation({ selectedIndex = sections.length - 1, hidden = false, onNavigate }) {
  const [expanded, setExpanded] = useState(false);
  const navRef = useRef(null);
  const toggleRef = useRef(null);
  const listId = useId();

  useEffect(() => {
    if (!expanded) return;
    if (hidden) {
      setExpanded(false);
      return;
    }
    function dismissOutside(event) {
      if (!navRef.current?.contains(event.target)) setExpanded(false);
    }
    function dismissOnEscape(event) {
      if (event.key !== "Escape") return;
      setExpanded(false);
      toggleRef.current?.focus({ preventScroll: true });
    }
    document.addEventListener("pointerdown", dismissOutside, true);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside, true);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [expanded, hidden]);

  function followLink(event, hash) {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    setExpanded(false);
    if (onNavigate) {
      event.preventDefault();
      toggleRef.current?.focus({ preventScroll: true });
      onNavigate(hash);
    }
  }

  return (
    <nav
      ref={navRef}
      className="portfolioSakugaNav"
      aria-label="主导航栏"
      hidden={hidden}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
      }}
    >
      <button
        ref={toggleRef}
        type="button"
        className="portfolioSakugaNav__toggle"
        aria-expanded={expanded}
        aria-controls={listId}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="portfolioSakugaNav__icon" aria-hidden="true" />
        {expanded ? "收起" : "菜单"}
      </button>
      <ul className="portfolioSakugaNav__links" id={listId} hidden={!expanded}>
        {sections.map(({ value, label }, index) => (
          <li key={value}>
            <a href={`/${value}`} aria-current={index === selectedIndex ? "location" : undefined}
              onClick={(event) => followLink(event, value)}>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
