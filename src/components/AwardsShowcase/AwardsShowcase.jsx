import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import "./AwardsShowcase.css";

// Presentation priority is explicit; changing this list changes the display order.
const awardEntries = [
  {
    slug: "cat-shadow-stealth",
    nameEng: "NetEase Mini-Game 1st",
    nameZh: "网易游戏高校 MINI-GAME 决赛一等奖 · 三脚猫行动",
    time: "2026.08",
  },
  {
    slug: "beast-incarnation",
    nameEng: "Lilith Campus Jam 3rd",
    nameZh: "莉莉丝高校游戏创作大赛三等奖 · 万兽化身",
    time: "2026.06",
  },
  {
    slug: "anchor-cat",
    nameEng: "CiGA Game Jam 1st Place",
    nameZh: "CIGA 广州万物破元站第一名 · 锚了个猫",
    time: "2026",
  },
  {
    slug: "chrono-chick",
    nameEng: "JingZao 6H Jam Finalist",
    nameZh: "京造 6h Game Jam 晋级决赛 · 时光鸡：返祖时代",
    time: "2026",
  },
  {
    slug: "apple-falls-up",
    nameEng: "TapTap Rising Star",
    nameZh: "制造新星 Game Jam 制作新星奖 · 苹果怎么往上掉？",
    time: "2026",
  },
  {
    slug: "job-hop-life",
    nameEng: "TapTap Editor's Choice",
    nameZh: "TapTap 制造编辑推荐 · 5000+ 下载 · 跳槽人生",
    time: "2026",
  },
  {
    slug: "headhunter-company",
    nameEng: "TapTap 4,000+ Downloads",
    nameZh: "TapTap 上线玩家成绩 · 神人猎头公司",
    time: "2026.06",
  },
];

export default function AwardsShowcase({ projects, onOpenProject, active }) {
  const containerRef = useRef(null);
  const cardRef = useRef(null);
  const imgRef = useRef(null);
  const isInsideRef = useRef(false);
  const [hoveredIndex, setHoveredIndex] = useState(-1);

  const resolvedEntries = useMemo(
    () =>
      awardEntries
        .map((award) => {
          const project = projects.find((item) => item.slug === award.slug);
          return project ? { ...award, project, coverSrc: project.image } : null;
        })
        .filter(Boolean),
    [projects],
  );

  const hideCard = useCallback((immediate = false) => {
    if (!isInsideRef.current) return;
    isInsideRef.current = false;
    setHoveredIndex(-1);
    if (immediate) gsap.set(cardRef.current, { scale: 0, rotation: 30, overwrite: true });
    else gsap.to(cardRef.current, { scale: 0, rotation: 30, duration: 0.25, overwrite: true });
  }, []);

  useLayoutEffect(() => {
    if (!active) return;
    const list = containerRef.current;
    const rows = [...list.querySelectorAll("[data-award-index]")];
    const rowsFromBottom = [...rows].reverse();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const waiting = new Set();
    let timer = 0;
    let scrollY = window.scrollY;
    let scrollingUp = false;

    const trackScrollDirection = () => {
      const nextY = window.scrollY;
      if (nextY === scrollY) return;
      scrollingUp = nextY < scrollY;
      scrollY = nextY;
    };

    // Reveal the rows in the order the visitor reaches them.
    const revealNext = () => {
      timer = 0;
      trackScrollDirection();
      for (const row of scrollingUp ? rowsFromBottom : rows) {
        if (!waiting.delete(row)) continue;
        const { top, bottom } = row.getBoundingClientRect();
        if (bottom <= 0 || top >= window.innerHeight) continue;
        row.dataset.entered = "true";
        if (!reducedMotion.matches) {
          timer = window.setTimeout(revealNext, 320);
          break;
        }
      }
    };
    const resetRows = () => {
      window.clearTimeout(timer);
      timer = 0;
      waiting.clear();
      rows.forEach(row => { delete row.dataset.entered; });
    };
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.target === list && !entry.isIntersecting)) {
        resetRows();
        return;
      }
      entries.forEach(({ target, isIntersecting }) => {
        if (target === list || target.hasAttribute("data-entered")) return;
        if (isIntersecting) waiting.add(target);
        else waiting.delete(target);
      });
      if (!timer) revealNext();
    });
    observer.observe(list);
    rows.forEach(row => observer.observe(row));
    window.addEventListener("scroll", trackScrollDirection, { passive: true });
    return () => {
      window.removeEventListener("scroll", trackScrollDirection);
      observer.disconnect();
      resetRows();
      hideCard();
    };
  }, [active, resolvedEntries, hideCard]);

  useEffect(() => {
    const container = containerRef.current;
    const card = cardRef.current;
    const img = imgRef.current;
    if (!container || !card || !img) return;

    let pointer = null;
    let activeIndex = -1;
    let inView = false;
    let frameId = null;
    let lastX;
    let lastY;
    let width = card.offsetWidth;
    let height = card.offsetHeight;
    const observer = new ResizeObserver(() => {
      width = card.offsetWidth;
      height = card.offsetHeight;
    });
    observer.observe(card);
    gsap.set(card, { scale: 0, rotation: 30 });
    const sync = (target) => {
      const row = target?.closest?.("[data-award-index]");
      if (!row || !container.contains(row)) {
        hideCard();
        return;
      }

      const index = Number(row.dataset.awardIndex);
      const entry = resolvedEntries[index];
      if (!entry) return;
      // Allow for the rotated corners when the pointer is near a viewport edge.
      const padX = height * 0.13 + 8;
      const padY = width * 0.13 + 8;
      const x = gsap.utils.clamp(padX, Math.max(padX, window.innerWidth - width - padX), pointer.x - width * 0.1);
      const y = gsap.utils.clamp(padY, Math.max(padY, window.innerHeight - height - padY), pointer.y - height * 0.15);
      if (!isInsideRef.current || index !== activeIndex) {
        setHoveredIndex(index);
        activeIndex = index;
        img.src = entry.coverSrc;
        gsap.fromTo(img, { rotation: 30, scale: 1.3 }, { rotation: 0, scale: 1, duration: 0.5, ease: "power4.out", overwrite: true });
      }
      if (!isInsideRef.current) {
        isInsideRef.current = true;
        gsap.killTweensOf(card);
        gsap.set(card, { x, y });
        gsap.to(card, { scale: 1, rotation: -15, duration: 0.5, ease: "power4.out" });
      } else if (x !== lastX || y !== lastY) {
        gsap.to(card, { x, y, duration: 0.4, ease: "power2.out", overwrite: "auto" });
      }
      lastX = x;
      lastY = y;
    };
    const scheduleSync = () => {
      if (!inView || !pointer || frameId !== null) return;
      frameId = requestAnimationFrame(() => {
        frameId = null;
        if (inView && pointer) sync(document.elementFromPoint(pointer.x, pointer.y));
      });
    };
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) scheduleSync();
      else hideCard();
    });
    visibility.observe(container);
    const clear = () => {
      pointer = null;
      hideCard();
    };
    const handlePointer = (event) => {
      if (event.pointerType === "touch") {
        clear();
        return;
      }
      pointer = { x: event.clientX, y: event.clientY };
      scheduleSync();
    };
    const handleExit = (event) => {
      if (!event.relatedTarget) clear();
    };

    window.addEventListener("pointermove", handlePointer, { passive: true });
    window.addEventListener("pointerover", handlePointer, { passive: true });
    window.addEventListener("pointerdown", handlePointer, { passive: true });
    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("pointerout", handleExit);
    window.addEventListener("blur", clear);
    return () => {
      observer.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frameId);
      window.removeEventListener("pointermove", handlePointer);
      window.removeEventListener("pointerover", handlePointer);
      window.removeEventListener("pointerdown", handlePointer);
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("pointerout", handleExit);
      window.removeEventListener("blur", clear);
      isInsideRef.current = false;
      gsap.killTweensOf([card, img]);
    };
  }, [resolvedEntries, hideCard]);

  const handleRowClick = (entry, index, event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const card = cardRef.current;
    let preview = null;
    if (isInsideRef.current && hoveredIndex === index && card) {
      const scale = Number(gsap.getProperty(card, "scaleX"));
      if (scale > 0.12) {
        const bounds = card.getBoundingClientRect();
        preview = {
          x: bounds.left + bounds.width / 2,
          y: bounds.top + bounds.height / 2,
          width: card.offsetWidth * scale,
          rotation: Number(gsap.getProperty(card, "rotation")),
        };
      }
    }
    hideCard(true);
    onOpenProject?.(entry.project, event.currentTarget, { preview });
  };

  return (
    <div className="jiejoeAwardsRoot">
      <h2 id="awards-title" className="awardsHeading">获奖经历</h2>
      <div
        ref={containerRef}
        className="home_videos"
        aria-label="奖项与荣誉列表"
      >
        {resolvedEntries.map((entry, index) => (
          <a
            key={entry.slug}
            href={`/?project=${entry.slug}`}
            data-award-index={index}
            className={`home_videos_video${hoveredIndex === index ? " isHovered" : ""}`}
            onClick={(event) => handleRowClick(entry, index, event)}
          >
            <p className="hvv_nums">{String(index + 1).padStart(2, "0")}</p>
            <div className="hvv_information">
              <p className="hvv_title" lang="zh-CN">{entry.nameZh}</p>
              <p className="hvv_subtitle" lang="en">{entry.nameEng}</p>
            </div>
            <p className="hvv_time">{entry.time}</p>
          </a>
        ))}
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <div className="jiejoeAwardsCardPortal" aria-hidden="true">
            <div ref={cardRef} className="home_videos_card awardPreviewFace">
              <img
                ref={imgRef}
                alt=""
                src={resolvedEntries[0]?.coverSrc || ""}
              />
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
