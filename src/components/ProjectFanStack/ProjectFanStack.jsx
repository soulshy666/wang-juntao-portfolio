import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Balatro from "../Balatro/Balatro";
import { SakugaButton, SakugaTooltip } from "../SakugaUI/SakugaUI";
import { useProjectEditions } from "./editions/projectEditions";
import "../ProjectHoverTip.css";
import "./ProjectFanStack.css";

const CARD_ACCENTS = ["#9eff63", "#62e3d1", "#ff6978"];
const LIFT_TRANSITION = { duration: 0.68, ease: [0.22, 1, 0.36, 1] };
const SWITCH_TRANSITION = { type: "spring", stiffness: 280, damping: 28, mass: 0.9 };
const GATHER_TRANSITION = { duration: 0.38, ease: [0.42, 0, 0.22, 1] };
const SPREAD_DURATION = 0.50;
const PAIR_DELAY = 0.03;
const TURN_POSES = {
  idle: { rotateY: 0, scale: 1, transition: { duration: 0 } },
  gather: { rotateY: 0, scale: 0.96, transition: GATHER_TRANSITION },
  "flip-out": { rotateY: 90, scale: 0.96, transition: { duration: 0.22, ease: "easeIn" } },
  "flip-in": { rotateY: [-90, 0], scale: 0.96, transition: { duration: 0.25, ease: "easeOut" } },
  spread: { rotateY: 0, scale: 1, transition: { duration: SPREAD_DURATION + 4 * PAIR_DELAY, ease: "easeOut" } },
};

function cardTransition(phase, depth, reduceMotion, interactive, packMode) {
  if (reduceMotion) return { duration: 0 };
  if (phase === "spread") return { duration: SPREAD_DURATION, delay: depth * PAIR_DELAY, ease: [0.22, 0.8, 0.28, 1.06] };
  if (phase !== "idle") return GATHER_TRANSITION;
  if (interactive) return SWITCH_TRANSITION;
  if (packMode) return { duration: 0.56, delay: depth * 0.045, ease: [0.24, 0.8, 0.28, 1.08] };
  return { duration: 1.05, delay: 0.42 + depth * 0.055, ease: [0.24, 0.8, 0.28, 1.08] };
}

function wrapIndex(index, length) {
  if (!length) return 0;
  return ((index % length) + length) % length;
}

function signedOffset(index, activeIndex, length) {
  const rawOffset = index - activeIndex;
  const wrappedOffset = rawOffset > 0 ? rawOffset - length : rawOffset + length;
  return Math.abs(wrappedOffset) < Math.abs(rawOffset) ? wrappedOffset : rawOffset;
}

function projectTags(item) {
  return [...new Set([
    ...(item.featuredBadge?.split(/\s+\/\s+/) ?? []),
    ...(item.featuredAwards ?? []),
  ].map(text => text.trim()).filter(Boolean))];
}

function ProjectTagTip({ tip, fanRef, onEnter, onLeave, onDismiss }) {
  const elementRef = useRef(null);
  const screen = fanRef.current?.closest(".pp-screen");
  useLayoutEffect(() => {
    const panel = elementRef.current;
    const container = screen ?? fanRef.current;
    const viewport = screen ?? document.documentElement;
    let frame;
    let position = "";
    const clamp = (value, start, end) => Math.min(Math.max(value, start), Math.max(start, end));
    function place() {
      const anchor = tip.anchor.getBoundingClientRect();
      const origin = container.getBoundingClientRect();
      const bounds = viewport.getBoundingClientRect();
      const left = Math.max(0, bounds.left) + 10;
      const top = Math.max(0, bounds.top) + 10;
      const right = Math.min(window.innerWidth, bounds.right) - 10;
      const bottom = Math.min(window.innerHeight, bounds.bottom) - 10;
      const center = (Math.max(left, anchor.left) + Math.min(right, anchor.right)) / 2;
      let x = clamp(center - panel.offsetWidth / 2, left, right - panel.offsetWidth);
      const above = anchor.top - panel.offsetHeight - 12;
      const below = above < top && bottom - anchor.bottom > anchor.top - top;
      let y = clamp(below ? anchor.bottom + 12 : above, top, bottom - panel.offsetHeight);
      let placement = below ? "below" : "above";
      let tail = Math.round(clamp(center - x, 12, panel.offsetWidth - 12));
      if (above < top) {
        const roomOnRight = right - anchor.right >= panel.offsetWidth + 12;
        const roomOnLeft = anchor.left - left >= panel.offsetWidth + 12;
        if (roomOnRight || roomOnLeft) {
          placement = roomOnRight ? "right" : "left";
          x = roomOnRight ? anchor.right + 12 : anchor.left - panel.offsetWidth - 12;
          const middle = anchor.top + anchor.height / 2;
          y = clamp(middle - panel.offsetHeight / 2, top, bottom - panel.offsetHeight);
          tail = Math.round(clamp(middle - y, 12, panel.offsetHeight - 12));
        }
      }
      const translate = `${Math.round(x - origin.left)}px ${Math.round(y - origin.top)}px`;
      const next = `${translate} ${tail} ${placement}`;
      if (next !== position) {
        panel.style.translate = translate;
        panel.style.setProperty("--tip-tail", `${tail}px`);
        panel.dataset.placement = placement;
        position = next;
      }
      frame = requestAnimationFrame(place);
    }
    place();
    const dismiss = event => { if (event.key === "Escape") onDismiss(); };
    document.addEventListener("keydown", dismiss);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("keydown", dismiss);
    };
  }, [tip, fanRef, onDismiss, screen]);

  const panel = <div ref={elementRef} className="projectHoverTip projectFanTagTip" role="tooltip"
    onPointerEnter={onEnter} onPointerLeave={onLeave}>
    <strong>{tip.title}</strong>
    <ul>{tip.tags.map(tag => <li key={tag}>{tag}</li>)}</ul>
  </div>;
  return screen ? createPortal(panel, screen) : panel;
}

export function ProjectFanDots({ items, active, onChange }) {
  return <div className="projectFanDots" role="group" aria-label="选择项目">
    {items.map((item, index) => (
      <button type="button" key={item.slug ?? item.title}
        className={index === active ? "isActive" : ""} onClick={() => onChange(index)}
        aria-label={`查看${item.title}`} aria-current={index === active ? "true" : undefined}/>
    ))}
  </div>;
}

export function ProjectFanPageNumber({ active, count }) {
  return <output className="projectFanPageNumber" aria-label="当前项目序号" aria-live="off">
    {active + 1}/{count}
  </output>;
}

export default function ProjectFanStack({
  items, activeIndex = 0, filterPhase = "idle", onFilterPhaseComplete, onChange, onOpenProject, balatroSettings, packMode = false,
  editionDeal, playEdition, onEditionIntroComplete,
}) {
  const reduceMotion = useReducedMotion();
  const fanRef = useRef(null);
  useProjectEditions(fanRef, editionDeal, playEdition, onEditionIntroComplete);
  const stageRef = useRef(null);
  const entered = useInView(stageRef, { once: true, amount: 0.4, margin: "0px 0px -8% 0px" });
  const isInView = useInView(fanRef, { amount: 0.28 });
  const [entranceComplete, setEntranceComplete] = useState(false);
  const [spreadComplete, setSpreadComplete] = useState(false);
  const deckSettled = useRef(false);
  const settledCards = useRef(new Set());
  const [initialSelection] = useState(() => ({ items, activeIndex }));
  const [balatroReady, setBalatroReady] = useState(false);
  const [spacing, setSpacing] = useState(224);
  const [dealt, setDealt] = useState(false);
  const [tagTip, setTagTip] = useState(null);
  const tagId = useId();
  const tagEnterTimer = useRef(0);
  const tagLeaveTimer = useRef(0);
  const changingFilter = filterPhase !== "idle";
  const skipEntrance = changingFilter || reduceMotion || items !== initialSelection.items || activeIndex !== initialSelection.activeIndex;
  const interactive = entranceComplete || skipEntrance;
  const lifted = (packMode ? dealt : entered) || interactive;
  const spread = lifted && (!changingFilter || filterPhase === "spread");
  const active = wrapIndex(activeIndex, items.length);
  const activeProject = items[active];
  const cancelTagTimers = useCallback(() => {
    window.clearTimeout(tagEnterTimer.current);
    window.clearTimeout(tagLeaveTimer.current);
  }, []);
  const dismissTagTip = useCallback(() => {
    cancelTagTimers();
    setTagTip(null);
  }, [cancelTagTimers]);
  const balatroProps = balatroSettings
    ? {
        spinRotation: balatroSettings.spinRotation,
        spinSpeed: balatroSettings.spinSpeed,
        offset: [balatroSettings.offsetX, balatroSettings.offsetY],
        color1: balatroSettings.colorOne,
        color2: balatroSettings.colorTwo,
        color3: balatroSettings.colorThree,
        contrast: balatroSettings.contrast,
        lighting: balatroSettings.lighting,
        spinAmount: balatroSettings.spinAmount,
        pixelFilter: balatroSettings.pixelFilter,
        spinEase: balatroSettings.spinEase,
        isRotate: balatroSettings.isRotate,
        mouseInteraction: balatroSettings.mouseInteraction,
      }
    : { isRotate: true, mouseInteraction: true };

  const cardStates = useMemo(
    () =>
      items.map((item, index) => {
        const offset = signedOffset(index, active, items.length);
        const distance = Math.abs(offset);

        return {
          item,
          index,
          tags: projectTags(item),
          distance,
          active: offset === 0,
          x: offset * spacing,
          y: distance * 26,
          rotateZ: offset * 13,
          rotateX: distance ? 7 : 0,
          scale: distance ? 0.9 : 1,
          zIndex: 20 - distance,
        };
      }),
    [active, items, spacing],
  );

  useLayoutEffect(() => {
    if (!packMode || !stageRef.current) return;
    const stage = stageRef.current;
    const measure = () => setSpacing(Math.max(48, Math.min(224, stage.clientWidth * 0.175)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [packMode]);

  useEffect(() => {
    if (skipEntrance) setEntranceComplete(true);
  }, [skipEntrance]);

  useEffect(() => {
    if (!packMode || skipEntrance) return;
    const frame = requestAnimationFrame(() => setDealt(true));
    return () => cancelAnimationFrame(frame);
  }, [packMode, skipEntrance]);

  useEffect(() => {
    if (!isInView || !interactive || balatroReady) return undefined;
    const timer = window.setTimeout(() => setBalatroReady(true), 620);
    return () => window.clearTimeout(timer);
  }, [balatroReady, interactive, isInView]);
  useEffect(() => cancelTagTimers, [cancelTagTimers]);
  useEffect(dismissTagTip, [active, changingFilter, dismissTagTip]);

  function checkSpread() {
    if (!spreadComplete && deckSettled.current && settledCards.current.size === items.length) {
      setSpreadComplete(true);
      setEntranceComplete(true);
    }
  }

  function showTags(anchor, card, hovered = false) {
    if (changingFilter || !card.tags.length) return;
    cancelTagTimers();
    if (tagTip?.anchor === anchor) return;
    const next = { anchor, title: card.item.title, tags: card.tags };
    // Give the pointer time to cross a neighboring card on its way to the tooltip.
    if (hovered && tagTip) tagEnterTimer.current = window.setTimeout(() => setTagTip(next), 105);
    else setTagTip(next);
  }
  function hideTags() {
    cancelTagTimers();
    tagLeaveTimer.current = window.setTimeout(dismissTagTip, 180);
  }

  const selectProject = (index) => {
    if (changingFilter) return;
    if (index !== active) dismissTagTip();
    setEntranceComplete(true);
    onChange?.(index);
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectProject(active - 1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectProject(active + 1);
    }
  };

  if (!activeProject) return null;

  return (
    <div ref={fanRef} className={`projectFan${isInView ? " isRevealed" : ""}`}
      data-transition={filterPhase} data-spread-ready={Boolean(reduceMotion || spreadComplete)}
      inert={changingFilter} onKeyDown={packMode ? undefined : handleKeyDown}>
      <div className="projectFanStage" ref={stageRef} tabIndex={0} aria-label="游戏项目卡组，使用左右方向键切换">
        <motion.div
          className="projectFanDeck"
          initial={false}
          animate={{ y: lifted ? 0 : 58 }}
          transition={interactive ? { duration: 0 } : LIFT_TRANSITION}
          onAnimationComplete={pose => {
            if (pose.y !== 0) return;
            deckSettled.current = true;
            checkSpread();
          }}
        >
          <motion.div className="projectFanTurn" initial={false} animate={filterPhase} variants={TURN_POSES}
            onAnimationComplete={(phase) => { if (phase !== "idle") onFilterPhaseComplete?.(phase); }}>
            {cardStates.map((card) => {
              const edition = editionDeal?.types[card.item.slug];
              const stackDepth = Math.min(card.distance, 4);
              const dragProps = card.active && !changingFilter
                ? {
                    drag: "x",
                    dragConstraints: { left: 0, right: 0 },
                    dragElastic: 0.16,
                    onDragEnd: (_event, info) => {
                      if (info.offset.x > 120 || info.velocity.x > 600) selectProject(active - 1);
                      if (info.offset.x < -120 || info.velocity.x < -600) selectProject(active + 1);
                    },
                  }
                : {};

              return (
                <motion.article
                  key={card.item.title}
                  className={`projectFanCard${card.active ? " isActive" : ""}`}
                  data-edition={edition}
                  data-edition-project={edition ? card.item.slug : undefined}
                  style={{
                    "--project-accent": CARD_ACCENTS[card.index % CARD_ACCENTS.length],
                    zIndex: card.zIndex,
                  }}
                  initial={false}
                  animate={spread ? "spread" : "stack"}
                  variants={{
                    spread: { x: card.x, y: card.active ? -22 : card.y, rotateZ: card.rotateZ,
                      rotateX: card.rotateX, scale: card.scale },
                    stack: { x: 0, y: -22 + stackDepth * 5, rotateZ: 0, rotateX: 0,
                      scale: 0.96 - stackDepth * 0.006 },
                  }}
                  transition={cardTransition(filterPhase, stackDepth, reduceMotion, interactive, packMode)}
                  onAnimationStart={pose => {
                    if (pose !== "spread" || spreadComplete) return;
                    settledCards.current.delete(card.index);
                  }}
                  onAnimationComplete={pose => {
                    if (pose !== "spread" || changingFilter || spreadComplete) return;
                    settledCards.current.add(card.index);
                    checkSpread();
                  }}
                  onClick={() => selectProject(card.index)}
                  aria-current={card.active ? "true" : undefined}
                  tabIndex={card.active && card.tags.length ? 0 : undefined}
                  aria-describedby={card.tags.length ? `${tagId}-${card.index}` : undefined}
                  onPointerEnter={event => { if (event.pointerType !== "touch") showTags(event.currentTarget, card, true); }}
                  onPointerLeave={event => { if (event.pointerType !== "touch") hideTags(); }}
                  onFocus={event => { if (event.target.matches(":focus-visible")) showTags(event.currentTarget, card); }}
                  onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) hideTags(); }}
                  {...dragProps}
                >
                  {card.tags.length > 0 && <span id={`${tagId}-${card.index}`} hidden>{card.tags.join("；")}</span>}
                  <div className="projectFanDepth projectFanFace">
                    {card.item.slug === "balatro-shader" ? (
                      <div className="projectFanBalatro" aria-hidden="true">
                        {balatroReady && <Balatro {...balatroProps} active={isInView} />}
                      </div>
                    ) : (
                      <img
                        src={card.item.image}
                        alt={`${card.item.title}项目视觉`}
                        draggable="false"
                        loading="lazy"
                        decoding="async"
                        fetchPriority={card.active ? "high" : "low"}
                      />
                    )}
                    {edition && <div className="projectFanEdition" aria-hidden="true">
                      <canvas className="projectFanEditionCanvas"/>
                    </div>}
                    <div className="projectFanShade" aria-hidden="true" />
                    <div className="projectFanCardTop">
                      <small>{card.item.taptapReleaseDate
                        ? <>上线 <time dateTime={card.item.taptapReleaseDate}>{card.item.taptapReleaseDate.replaceAll("-", ".")}</time></>
                        : card.item.period}</small>
                    </div>
                    <div className="projectFanCardCopy">
                      <p>{card.item.cardMeta ?? card.item.meta}</p>
                      <h3>{card.item.title}</h3>
                      <p className="projectFanDescription">{card.item.cardDesc ?? card.item.desc}</p>
                      <div className="projectFanMoreWrap" inert={packMode && !card.active}>
                        <SakugaButton
                          size="sm"
                          clickMarks={false}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (!onOpenProject) return;
                            dismissTagTip();
                            onOpenProject(card.item, event.currentTarget.closest(".projectFanCard"));
                          }}
                          onPointerDown={(event) => event.stopPropagation()}
                        >
                          查看更多
                        </SakugaButton>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        </motion.div>
      </div>
      {tagTip && isInView && !changingFilter && <ProjectTagTip tip={tagTip} fanRef={fanRef}
        onEnter={cancelTagTimers} onLeave={hideTags} onDismiss={dismissTagTip}/>}

      {!packMode && <div className="projectFanControls">
        <SakugaButton
          variant="secondary"
          size="sm"
          onClick={() => selectProject(active - 1)}
          ariaLabel="上一个项目"
        >
          <ArrowLeft size={16} />
          上一个
        </SakugaButton>
        <ProjectFanDots items={items} active={active} onChange={selectProject}/>
        <SakugaButton
          variant="secondary"
          size="sm"
          onClick={() => selectProject(active + 1)}
          ariaLabel="下一个项目"
        >
          下一个
          <ArrowRight size={16} />
        </SakugaButton>
        <SakugaTooltip
          text="支持左右拖拽卡片、按键盘 ← → 方向键或滚轮切换项目！"
          label="交互操作提示"
        />
        <ProjectFanPageNumber active={active} count={items.length}/>
      </div>}
    </div>
  );
}
