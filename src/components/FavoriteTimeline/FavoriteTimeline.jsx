import { useCallback, useEffect, useRef } from "react";
import { SakugaButton } from "../SakugaUI/SakugaUI";
import "./FavoriteTimeline.css";

export function FavoriteVideoBackground({ items, activeIndex, isVisible }) {
  const videoRefs = useRef([]);
  const previousIndexRef = useRef(activeIndex);
  const previousVisibilityRef = useRef(false);

  const syncPlayback = useCallback(() => {
    const canPlay = isVisible && !document.hidden;
    const enteredSection = isVisible && !previousVisibilityRef.current;

    if (!canPlay) {
      videoRefs.current.forEach((video) => video?.pause());
      previousVisibilityRef.current = isVisible;
      return;
    }

    videoRefs.current.forEach((video, index) => {
      if (!video) return;

      if (index !== activeIndex) {
        video.pause();
        return;
      }

      if (previousIndexRef.current !== activeIndex || enteredSection || video.ended) {
        video.currentTime = 0;
      }
      video.play().catch(() => {});
    });

    previousIndexRef.current = activeIndex;
    previousVisibilityRef.current = isVisible;
  }, [activeIndex, isVisible]);

  useEffect(() => {
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      document.removeEventListener("visibilitychange", syncPlayback);
      videoRefs.current.forEach((video) => video?.pause());
    };
  }, [syncPlayback]);

  return (
    <div className="favoriteVideoStage">
      {items.map((item, index) => item.video ? (
        <video
          key={item.video}
          ref={(element) => { videoRefs.current[index] = element; }}
          className={`favoriteVideo${index === activeIndex ? " isActive" : ""}`}
          muted
          loop
          playsInline
          preload={isVisible && index === activeIndex ? "auto" : "none"}
          poster={item.poster || undefined}
        >
          <source src={item.video} type="video/mp4" />
        </video>
      ) : null)}
    </div>
  );
}

export default function FavoriteTimeline({ items, activeIndex, isVisible, onSelect, onOpenDetails, sectionRef }) {
  const progress = items.length > 1 ? activeIndex / (items.length - 1) : 0;
  return (
    <section
      ref={sectionRef}
      className={`favoriteTimelineSection pageSection${isVisible ? " isVisible" : ""}`}
      id="strengths"
      style={{ "--favorite-count": items.length, "--favorite-progress": progress }}
    >
      <div className="favoriteTimelineSticky">
        <header className="projectFanHeading favoriteTimelineHeading">
          <div>
            <p>Favorite Games</p>
            <h2>我的最爱</h2>
          </div>
          <span>
            {String(activeIndex + 1).padStart(2, "0")} / {String(items.length).padStart(2, "0")}
          </span>
        </header>

        <div className="favoriteTimelineRail" aria-label="选择喜欢的游戏">
          <span className="favoriteTimelineTrack" aria-hidden="true" />
          <span className="favoriteTimelineProgress" aria-hidden="true" />
          {items.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.title}
                className={`favoriteTimelineNode${index < activeIndex ? " isComplete" : ""}${index === activeIndex ? " isActive" : ""}`}
                style={{ "--node-position": items.length > 1 ? index / (items.length - 1) : 0 }}
                onClick={() => onSelect?.(index)}
                aria-label={`查看${item.title}`}
                aria-current={index === activeIndex ? "step" : undefined}
              >
                <Icon size={18} strokeWidth={2.3} />
              </button>
            );
          })}
        </div>
      </div>

      <div className="favoriteTimelineSteps">
        {items.map((item, index) => (
          <div
            className={`favoriteTimelineStep${index % 2 ? " isRight" : " isLeft"}${index === activeIndex ? " isActive" : ""}`}
            style={{ "--favorite-step": index }}
            key={item.title}
          >
            <article className="favoriteTimelineCard">
              <div className="favoriteTimelineCopy">
                <span>{item.label}</span>
                <h3>{item.title}</h3>
                {item.playtime ? (
                  <div className="favoriteTimelinePlaytime">
                    <small>游玩时长</small>
                    <strong>{item.playtime}</strong>
                  </div>
                ) : null}
                <p>{item.text}</p>
                <div className="favoriteTimelineTags">
                  {item.games.map((game) => (
                    <b key={game}>{game}</b>
                  ))}
                </div>
                <div className="favoriteDetailButtonWrap">
                  <SakugaButton
                    size="sm"
                    onClick={() => onOpenDetails?.(item)}
                  >
                    查看详情
                  </SakugaButton>
                </div>
              </div>
            </article>
          </div>
        ))}
      </div>
    </section>
  );
}
