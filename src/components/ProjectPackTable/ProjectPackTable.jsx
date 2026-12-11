import { useCallback, useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Volume2 } from "lucide-react";
import CrtFilter from "./CrtFilter";
import PackDisplay from "./PackDisplay";
import ProjectFanStack, { ProjectFanDots, ProjectFanPageNumber } from "../ProjectFanStack/ProjectFanStack";
import { createProjectEditionDeal } from "../ProjectFanStack/editions/projectEditions";
import { SakugaButton } from "../SakugaUI/SakugaUI";
import { atlasUrl, packRows } from "./packScene";
import { createPackAudio } from "./packAudio";
import { packEntranceMs } from "./transitionToPackTable";
import "../ProjectHoverTip.css";
import "./ProjectPackTable.css";

const packDescriptions = {
  all: "收录作品集里的全部游戏项目。",
  jam: "在 Game Jam 限时创作活动中完成的游戏。",
  taptap: "收录有 TapTap 游戏页面的作品。",
  recreation: "围绕玩法、角色控制和画面效果的技术复刻。",
};

function Sleeve({ pack }) {
  return <span aria-hidden="true" className="pp-sprite" style={{
    backgroundImage: `url("${atlasUrl}")`,
    backgroundPosition: `0 ${packRows[pack.value] / 8 * 100}%`,
  }}/>;
}

function PackChoice({ pack, selected, busy, hovered, onHover, onLeave, onOpen }) {
  const descriptionId = useId();
  const [dismissed, setDismissed] = useState(false);
  return <div className="pp-pack-slot" data-help-dismissed={dismissed} data-help-hovered={hovered}
    onPointerEnter={event => {
      if (event.pointerType === "touch") return;
      onHover(pack.value);
    }}
    onPointerLeave={event => { if (event.pointerType !== "touch") onLeave(pack.value); }}>
    <button type="button" className="pp-choice" data-pack={pack.value}
      aria-label={`拆开${pack.label}卡包，${pack.items.length}张项目卡`} aria-pressed={selected}
      aria-describedby={descriptionId} aria-disabled={busy}
      onFocus={() => setDismissed(false)}
      onPointerMove={event => {
        if (dismissed && !busy && event.pointerType !== "touch") setDismissed(false);
      }}
      onKeyDown={event => { if (event.key === "Escape") setDismissed(true); }}
      onClick={event => {
        setDismissed(true);
        onOpen(pack.value, event.currentTarget.firstElementChild);
      }}><Sleeve pack={pack}/></button>
    <span id={descriptionId} className="projectHoverTip pp-pack-help" role="tooltip">
      <strong>{pack.label}</strong>
      <span>{packDescriptions[pack.value]}</span>
      <small>{pack.items.length} 张项目卡</small>
    </span>
  </div>;
}

function Arrow({ direction, label, busy, onStep }) {
  const previous = direction === "left";
  const Icon = previous ? ArrowLeft : ArrowRight;
  return <SakugaButton type="button" className={`pp-arrow pp-arrow-${direction}`}
    variant="secondary" size="sm" ariaLabel={label} disabled={busy} clickMarks={false}
    onClick={() => onStep(previous ? -1 : 1)}><Icon size={16} aria-hidden="true"/></SakugaButton>;
}

export default function ProjectPackTable({
  packs, openedKey, cardIndex, onReveal, onChange, onOpen, active, backdropRef, balatroSettings,
  introLocked, onIntroLockChange, canStartIntro, detailTransitionSource, onDetailGathered,
}) {
  const [swap, setSwap] = useState(null);
  const [editionDeal, setEditionDeal] = useState(null);
  const [completedEditionDeal, setCompletedEditionDeal] = useState(null);
  const [hoveredPack, setHoveredPack] = useState(null);
  const [offerSoundReplay, setOfferSoundReplay] = useState(false);
  const anchor = useRef(null), stage = useRef(null), fan = useRef(null), pending = useRef(false);
  const helpTimer = useRef(0);
  const introStarted = useRef(false);
  const introSoundPending = useRef(false);
  const restoreCardFocus = useRef(false);
  const audio = useRef(null);
  const filterId = useId();
  const pack = packs.find(p => p.value === openedKey) ?? packs[0];
  const requestedPack = packs.find(p => p.value === swap?.key) ?? pack;
  const opening = swap?.phase === "opening" ? swap : null;
  const count = pack.items.length;
  const index = Math.min(count - 1, Math.max(0, swap?.cardIndex ?? cardIndex));
  const item = pack.items[index];
  const cards = openedKey !== null && !opening;
  const revealingCards = editionDeal?.key === pack.value && editionDeal.announce && completedEditionDeal !== editionDeal;
  const detailTransitionActive = Boolean(detailTransitionSource);
  const gatheringDetail = active && detailTransitionSource === "projects" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const introComplete = openedKey !== null && !revealingCards;
  const busy = Boolean(introLocked || swap || revealingCards || detailTransitionActive);
  const lockScroll = detailTransitionActive || (active && busy);

  useLayoutEffect(() => {
    if (!lockScroll) return;
    const viewport = stage.current.closest(".pp-console");
    function preventPageScroll(event) {
      if (event.ctrlKey || event.touches?.length > 1) return;
      if (introLocked || detailTransitionActive) {
        event.preventDefault();
        return;
      }
      const bounds = viewport.getBoundingClientRect();
      const visibleHeight = Math.min(bounds.bottom, window.innerHeight) - Math.max(bounds.top, 0);
      if (bounds.height && visibleHeight >= Math.min(bounds.height, window.innerHeight) * 0.6) {
        event.preventDefault();
      }
    }
    const options = { capture: true, passive: false };
    function preventKeyScroll(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if ([" ", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(event.key)) {
        event.preventDefault();
      }
    }
    window.addEventListener("wheel", preventPageScroll, options);
    window.addEventListener("touchmove", preventPageScroll, options);
    if (introLocked || detailTransitionActive) window.addEventListener("keydown", preventKeyScroll, true);
    return () => {
      window.removeEventListener("wheel", preventPageScroll, true);
      window.removeEventListener("touchmove", preventPageScroll, true);
      window.removeEventListener("keydown", preventKeyScroll, true);
    };
  }, [detailTransitionActive, introLocked, lockScroll]);

  useEffect(() => {
    const player = createPackAudio();
    audio.current = player;
    const listeners = new AbortController();
    function unlockOnInput(event) {
      if (!event.isTrusted || navigator.userActivation?.isActive === false) return;
      if (event.type === "pointerdown" && event.pointerType !== "mouse") return;
      if (event.type === "pointerup" && event.pointerType === "mouse") return;
      player.unlock();
    }
    for (const type of ["pointerdown", "pointerup", "keydown", "click"]) {
      window.addEventListener(type, unlockOnInput, { capture: true, passive: true, signal: listeners.signal });
    }
    return () => {
      listeners.abort();
      audio.current = null;
      player.dispose();
    };
  }, []);
  const playSound = useCallback(cue => audio.current?.play(cue), []);
  const playOpeningSound = useCallback(async (cue, automatic) => {
    const played = await playSound(cue);
    if (automatic && !played && introSoundPending.current) setOfferSoundReplay(true);
  }, [playSound]);
  useEffect(() => () => window.clearTimeout(helpTimer.current), []);
  function showHelp(key) {
    window.clearTimeout(helpTimer.current);
    setHoveredPack(key);
  }
  function hideHelp(key) {
    window.clearTimeout(helpTimer.current);
    helpTimer.current = window.setTimeout(() => {
      setHoveredPack(current => current === key ? null : current);
    }, 180);
  }

  useLayoutEffect(() => {
    if (cards && !busy && restoreCardFocus.current) {
      fan.current?.querySelector(".projectFanStage")?.focus({ preventScroll: true });
      restoreCardFocus.current = false;
    }
  }, [cards, busy, editionDeal, item.slug]);

  const finish = useCallback((key, automatic = false) => {
    playOpeningSound("slide", automatic);
    const revealed = packs.find(candidate => candidate.value === key);
    if (revealed) setEditionDeal(createProjectEditionDeal(key, revealed.items));
    onReveal(key);
    setSwap(null);
    pending.current = false;
  }, [onReveal, packs, playOpeningSound]);

  useEffect(() => {
    if (!openedKey || editionDeal?.key === openedKey) return;
    setEditionDeal(createProjectEditionDeal(openedKey, pack.items, false));
  }, [editionDeal?.key, openedKey, pack.items]);

  useEffect(() => {
    if (!swap || opening) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const finishIfReduced = () => { if (reduced.matches) finish(swap.key, swap.automatic); };
    reduced.addEventListener("change", finishIfReduced);
    finishIfReduced();
    return () => reduced.removeEventListener("change", finishIfReduced);
  }, [swap, opening, finish]);

  function advance(from, to) {
    setSwap(current => current?.phase === from ? { ...current, phase: to } : current);
  }

  const open = useCallback((key, source = null, automatic = false) => {
    if (pending.current || revealingCards || (introLocked && !automatic)) return;
    introStarted.current = true;
    introSoundPending.current = automatic;
    setOfferSoundReplay(false);
    setHoveredPack(null);
    if (!automatic || navigator.userActivation?.hasBeenActive) audio.current?.unlock();
    if (!automatic) {
      const viewport = stage.current.closest(".pp-console");
      if (Math.abs(viewport.getBoundingClientRect().top) > 1) {
        viewport.scrollIntoView({ block: "start", behavior: "instant" });
      }
    }
    restoreCardFocus.current = !automatic && document.activeElement?.classList.contains("pp-hero-pack");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { finish(key, automatic); return; }
    pending.current = true;
    setSwap({ key, source, automatic, cardIndex: index, phase: cards ? "gather" : "opening" });
  }, [cards, finish, index, introLocked, revealingCards]);

  function replayWithSound() {
    if (opening?.automatic) {
      introSoundPending.current = false;
      setOfferSoundReplay(false);
      audio.current?.unlock();
      restoreCardFocus.current = true;
      setSwap({ ...opening, automatic: false });
    } else {
      open(packs[0].value);
      restoreCardFocus.current = true;
    }
  }

  const openIntro = useEffectEvent(() => open(packs[0].value, null, true));

  useEffect(() => {
    if (!active || introComplete || introStarted.current) return;
    const root = document.documentElement;
    const viewport = stage.current.closest(".pp-console");
    const section = viewport.parentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let held = false;
    let previousSide = 0;
    let timer = 0;

    function pin() {
      const top = section.getBoundingClientRect().top;
      if (Math.abs(top) > 1) window.scrollTo({ top: Math.ceil(window.scrollY + top), behavior: "instant" });
    }

    function begin() {
      timer = 0;
      if (document.hidden) return;
      if (root.classList.contains("pp-scene-crossfade")) {
        timer = window.setTimeout(begin, 110);
        return;
      }
      openIntro();
    }

    function checkArrival() {
      if (!held) {
        const bounds = section.getBoundingClientRect();
        const panelHeight = Math.min(viewport.offsetHeight, window.innerHeight);
        const side = bounds.top > 1 ? -1 : bounds.bottom < panelHeight * 0.92 ? 1 : 0;
        // A single wheel step or touch fling can cross the entire unopened section.
        const crossed = previousSide !== 0 && side === -previousSide;
        previousSide = side;
        if (!panelHeight || (!crossed && side !== 0) || introStarted.current
          || document.hidden || !canStartIntro() || document.querySelector(".portfolioMenu[data-open=true]")) return;

        held = true;
        root.setAttribute("data-pp-intro-locked", root.clientWidth < window.innerWidth ? "gutter" : "");
        onIntroLockChange(true);
      }
      pin();
      if (!timer && !introStarted.current && !document.hidden) {
        timer = window.setTimeout(begin, reduced.matches ? 170 : packEntranceMs + 60);
      }
    }

    window.addEventListener("scroll", checkArrival, { passive: true });
    window.addEventListener("resize", checkArrival);
    document.addEventListener("visibilitychange", checkArrival);
    checkArrival();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", checkArrival);
      window.removeEventListener("resize", checkArrival);
      document.removeEventListener("visibilitychange", checkArrival);
      if (held) {
        root.removeAttribute("data-pp-intro-locked");
        onIntroLockChange(false);
      }
    };
  }, [active, introComplete, canStartIntro, onIntroLockChange]);

  function selectCard(nextIndex) {
    if (!cards || busy || pending.current) return;
    const next = (nextIndex + count) % count;
    if (next === index) return;
    audio.current?.unlock();
    playSound("slide");
    onChange(next);
  }
  function step(direction) {
    selectCard(index + direction);
  }
  function onKeyDown(event) {
    if (!cards || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  }
  return <div className="pp-console">
    <div className="pp-screen" data-opening={Boolean(opening)} data-swap={swap?.phase}
      data-detail-opening={gatheringDetail || undefined}>
      <CrtFilter id={filterId}/>
      <PackDisplay anchor={anchor} backdropRef={backdropRef} pack={pack} opened={openedKey !== null} opening={opening}
        onReveal={finish} playSound={playOpeningSound} active={active}/>
      <div className="pp-surface" onKeyDown={onKeyDown}>
        {offerSoundReplay && <SakugaButton type="button" className="pp-sound-replay" size="sm"
          disabled={revealingCards}
          variant="secondary" onClick={replayWithSound}>
          <Volume2 size={16} aria-hidden="true"/> 有声重播
        </SakugaButton>}
        <div className="pp-stage" ref={stage}>
          <div className="pp-anchor" ref={anchor}>
            {!cards && !opening && <button type="button" className="pp-hero-pack" aria-label={`拆开${pack.label}卡包`} disabled={busy}
              onClick={() => open(pack.value)}><Sleeve pack={pack}/></button>}
          </div>
        </div>
        {cards && <div className="pp-progress" role="group" aria-label="当前卡包翻卡" inert={busy}>
          <div className="pp-progress-row">
            <Arrow direction="left" label="上一张项目卡" busy={busy} onStep={step}/>
            <ProjectFanDots items={pack.items} active={index} onChange={selectCard}/>
            <Arrow direction="right" label="下一张项目卡" busy={busy} onStep={step}/>
          </div>
          <ProjectFanPageNumber active={index} count={count}/>
        </div>}
        <div className="pp-shelf" role="group" aria-label="游戏分类卡包">
          {packs.map(p => <PackChoice key={p.value} pack={p} selected={p.value === requestedPack.value}
            busy={busy} hovered={hoveredPack === p.value} onHover={showHelp} onLeave={hideHelp} onOpen={open}/>)}
        </div>
        <span className="pp-announcement" role="status">{swap ? `正在拆开${requestedPack.label}卡包` : revealingCards ? "正在展示项目卡特效" :
          cards ? `${pack.label}，第 ${index + 1} 张，共 ${count} 张，${item.title}` : pack.label}</span>
      </div>
      {cards && <div className="pp-fan" ref={fan} inert={revealingCards} onKeyDown={onKeyDown}
        onAnimationEnd={event => {
          if (event.target === event.currentTarget && event.animationName === "ppLiftAway") advance("lift", "opening");
        }}>
        <ProjectFanStack key={pack.value} packMode items={pack.items} activeIndex={index}
          editionDeal={editionDeal?.key === pack.value ? editionDeal : null} playEdition={playSound}
          onEditionIntroComplete={setCompletedEditionDeal}
          filterPhase={swap || gatheringDetail ? "gather" : "idle"}
          onFilterPhaseComplete={phase => {
            if (phase !== "gather") return;
            if (gatheringDetail) onDetailGathered();
            else advance("gather", "lift");
          }}
          onChange={selectCard} onOpenProject={onOpen} balatroSettings={balatroSettings}/>
      </div>}
    </div>
  </div>;
}
