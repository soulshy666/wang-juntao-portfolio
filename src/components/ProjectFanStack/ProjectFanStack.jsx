import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import Balatro from "../Balatro/Balatro";
import { PackOpening } from "./ProjectPacks";
import { SakugaButton, SakugaTooltip } from "../SakugaUI/SakugaUI";
import "./ProjectFanStack.css";

const SUITS = [
  { mark: "◆", ink: "#91501f" }, { mark: "♣", ink: "#265849" },
  { mark: "♥", ink: "#a5364b" }, { mark: "♠", ink: "#3d477f" },
];
const LIFT_TRANSITION = { duration: 0.68, ease: [0.22, 1, 0.36, 1] };
const SWITCH_TRANSITION = { type: "spring", stiffness: 280, damping: 28, mass: 0.9 };
const GATHER_TRANSITION = { duration: 0.38, ease: [0.42, 0, 0.22, 1] };
const SPREAD_DURATION = 0.50;
const PAIR_DELAY = 0.03;
const TURN_POSES = {
  idle: { rotateY: 0, scale: 1, transition: { duration: 0 } },
  gather: { rotateY: 0, scale: 0.96, transition: GATHER_TRANSITION },
  "flip-out": { rotateY: 90, scale: 0.96, transition: { duration: 0.22, ease: "easeIn" } },
  "open-pack": { rotateY: 90, scale: 0.96, transition: { duration: 0 } },
  "flip-in": { rotateY: [-90, 0], scale: 0.96, transition: { duration: 0.25, ease: "easeOut" } },
  spread: { rotateY: 0, scale: 1, transition: { duration: SPREAD_DURATION + 4 * PAIR_DELAY, ease: "easeOut" } },
};

function cardTransition(phase, depth, reduceMotion, interactive) {
  if (reduceMotion) return { duration: 0 };
  if (phase === "spread") return { duration: SPREAD_DURATION, delay: depth * PAIR_DELAY, ease: [0.22, 0.8, 0.28, 1.06] };
  if (phase !== "idle") return GATHER_TRANSITION;
  if (interactive) return SWITCH_TRANSITION;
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

export default function ProjectFanStack({
  items, activeIndex = 0, filterPhase = "idle", pack, onFilterPhaseComplete, onChange, onOpenProject, balatroSettings,
}) {
  const reduceMotion = useReducedMotion();
  const fanRef = useRef(null);
  const stageRef = useRef(null);
  const entered = useInView(stageRef, { once: true, amount: 0.4, margin: "0px 0px -8% 0px" });
  const isInView = useInView(fanRef, { amount: 0.28 });
  const [entranceComplete, setEntranceComplete] = useState(false);
  const [initialSelection] = useState(() => ({ items, activeIndex }));
  const [balatroReady, setBalatroReady] = useState(false);
  const changingFilter = filterPhase !== "idle";
  const skipEntrance = changingFilter || reduceMotion || items !== initialSelection.items || activeIndex !== initialSelection.activeIndex;
  const interactive = entranceComplete || skipEntrance;
  const lifted = entered || interactive;
  const spread = lifted && (!changingFilter || filterPhase === "spread");
  const active = wrapIndex(activeIndex, items.length);
  const activeProject = items[active];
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
          distance,
          active: offset === 0,
          x: `${offset * 65}%`,
          y: distance * 15,
          rotateZ: offset * 13,
          rotateX: distance ? 7 : 0,
          scale: distance ? 0.9 : 1,
          zIndex: 20 - distance,
        };
      }),
    [active, items],
  );

  useEffect(() => {
    if (skipEntrance) setEntranceComplete(true);
  }, [skipEntrance]);

  useEffect(() => {
    if (!isInView || !interactive || balatroReady) return undefined;
    const timer = window.setTimeout(() => setBalatroReady(true), 620);
    return () => window.clearTimeout(timer);
  }, [balatroReady, interactive, isInView]);

  const selectProject = (index) => {
    if (changingFilter) return;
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
      data-transition={filterPhase} inert={changingFilter} onKeyDown={handleKeyDown}>
      <div className="projectFanStage" ref={stageRef} tabIndex={0} aria-label="游戏项目卡组，使用左右方向键切换">
        <motion.div
          className="projectFanDeck"
          initial={false}
          animate={{ y: lifted ? 0 : 58 }}
          transition={interactive ? { duration: 0 } : LIFT_TRANSITION}
        >
          <motion.div className="projectFanTurn" initial={false} animate={filterPhase} variants={TURN_POSES}
            onAnimationComplete={(phase) => {
              if (phase !== "idle" && phase !== "open-pack") onFilterPhaseComplete?.(phase);
            }}>
            {cardStates.map((card) => {
              const stackDepth = Math.min(card.distance, 4);
              const lastPair = card.distance === Math.floor(items.length / 2);
              const suit = SUITS[card.index % SUITS.length];
              const rank = String(card.index + 1).padStart(2, "0");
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
                  style={{
                    "--card-ink": suit.ink,
                    zIndex: card.zIndex,
                  }}
                  initial={false}
                  animate={{
                    x: spread ? card.x : "0%",
                    y: spread ? (card.active ? -8 : card.y) : -8 + stackDepth * 4,
                    rotateZ: spread ? card.rotateZ : 0,
                    rotateX: spread ? card.rotateX : 0,
                    scale: spread ? card.scale : 0.96 - stackDepth * 0.006,
                  }}
                  transition={cardTransition(filterPhase, stackDepth, reduceMotion, interactive)}
                  onAnimationComplete={entered && !interactive && lastPair ? () => setEntranceComplete(true) : undefined}
                  onClick={() => selectProject(card.index)}
                  aria-current={card.active ? "true" : undefined}
                  {...dragProps}
                >
                  <div className="projectFanDepth">
                    <div className="projectCardIndex" aria-hidden="true">
                      <b>{rank} <span>{suit.mark}</span></b><i /><span>{card.item.period}</span>
                    </div>
                    <div className="projectFanArt">
                      {card.item.slug === "balatro-shader" ? (
                        <div className="projectFanBalatro" aria-hidden="true">
                          {balatroReady && <Balatro {...balatroProps} active={isInView} />}
                        </div>
                      ) : (
                        <img
                          src={card.item.image}
                          alt=""
                          draggable="false"
                          loading="lazy"
                          decoding="async"
                          fetchPriority={card.active ? "high" : "low"}
                        />
                      )}
                    </div>
                    <div className="projectFanCardCopy">
                      <p>{card.item.meta}</p>
                      <h3>{card.item.title}</h3>
                      <p className="projectFanDescription">{card.item.featuredBadge || card.item.desc}</p>
                    </div>
                    <div className="projectCardFoot">
                      <span aria-hidden="true">{suit.mark}</span>
                      {card.active && (
                        <div className="projectFanMoreWrap">
                          <SakugaButton
                            size="sm"
                            onClick={(event) => {
                              event.stopPropagation();
                              if (!onOpenProject) return;
                              onOpenProject(card.item, event.currentTarget.closest(".projectFanCard"));
                            }}
                            onPointerDown={(event) => event.stopPropagation()}
                          >
                            查看项目
                          </SakugaButton>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </motion.div>
        </motion.div>
        {filterPhase === "open-pack" && <PackOpening pack={pack} onComplete={() => onFilterPhaseComplete("open-pack")} />}
      </div>

      <div className="projectFanControls">
        <SakugaButton
          variant="secondary"
          size="sm"
          onClick={() => selectProject(active - 1)}
          ariaLabel="上一个项目"
        >
          <ArrowLeft size={16} />
          上一个
        </SakugaButton>
        <div className="projectFanDots" aria-label="选择项目">
          {items.map((item, index) => (
            <button
              type="button"
              key={item.title}
              className={index === active ? "isActive" : ""}
              onClick={() => selectProject(index)}
              aria-label={`查看${item.title}`}
              aria-current={index === active ? "true" : undefined}
            />
          ))}
        </div>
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
        <output className="projectFanPageNumber" aria-label="当前项目序号" aria-live="off">
          {active + 1}/{items.length}
        </output>
      </div>
    </div>
  );
}
