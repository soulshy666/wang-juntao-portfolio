import { useEffect, useRef } from "react";
import "./SakugaUI.css";

export function showSakugaToast(message) {
  if (typeof window !== "undefined" && typeof window.__showSakugaToast === "function") {
    window.__showSakugaToast(message);
  }
}

export function SakugaToastHost() {
  const toastRef = useRef(null);

  useEffect(() => {
    window.__showSakugaToast = (message) => {
      toastRef.current?.show?.(message);
    };
    return () => {
      delete window.__showSakugaToast;
    };
  }, []);

  return (
    <div className="sakugaToastDock">
      <sakuga-toast ref={toastRef} duration="2.8" />
    </div>
  );
}

export function SakugaButton({
  children,
  href,
  target,
  rel,
  type,
  variant = "primary",
  size = "md",
  className = "",
  disabled = false,
  clickMarks = true,
  doneOnClick = false,
  doneDelay = 420,
  toastMessage = "",
  onClick,
  onPointerDown,
  ariaLabel,
  style,
}) {
  const btnRef = useRef(null);

  const handleClick = (event) => {
    if (disabled) return;
    onClick?.(event);
    if (doneOnClick) {
      window.setTimeout(() => {
        btnRef.current?.done?.();
      }, doneDelay);
    }
    if (toastMessage) {
      showSakugaToast(toastMessage);
    }
  };

  return (
    <sakuga-button
      key={href == null ? "button" : "link"}
      ref={btnRef}
      href={href}
      target={target}
      rel={rel}
      type={type}
      variant={variant === "secondary" ? "secondary" : undefined}
      data-click-marks={clickMarks ? undefined : "off"}
      disabled={disabled}
      class={`skBtn skBtn--${size}${className ? ` ${className}` : ""}`}
      aria-label={ariaLabel}
      style={style}
      onClick={handleClick}
      onPointerDown={onPointerDown}
    >
      {children}
    </sakuga-button>
  );
}

export function SakugaTabs({
  options = [],
  selectedIndex = 0,
  onChange,
  label = "分类切换",
  className = "",
}) {
  const tabsRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return undefined;

    const handleChange = (event) => {
      if (event?.detail) {
        onChangeRef.current?.(event.detail);
      }
    };

    el.addEventListener("change", handleChange);
    return () => {
      el.removeEventListener("change", handleChange);
    };
  }, []);

  useEffect(() => {
    const el = tabsRef.current;
    if (!el) return;
    if (typeof el.selected === "number" && el.selected !== selectedIndex) {
      el.selected = selectedIndex;
    }
  }, [selectedIndex]);

  return (
    <sakuga-tabs
      ref={tabsRef}
      label={label}
      selected={String(selectedIndex)}
      class={`skTabs${className ? ` ${className}` : ""}`}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </sakuga-tabs>
  );
}

export function SakugaTooltip({ text, label = "提示", children, className = "" }) {
  return (
    <sakuga-tooltip
      text={text}
      label={label}
      class={`skTooltip${className ? ` ${className}` : ""}`}
    >
      {children}
    </sakuga-tooltip>
  );
}
