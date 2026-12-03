import { Gamepad2, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { SakugaButton } from "../SakugaUI/SakugaUI";
import "./UnityGameEmbed.css";

export default function UnityGameEmbed({ autoStart = false, active = true, compact = false }) {
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!autoStart || !active || started) return undefined;

    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setStarted(true), reduceMotion ? 240 : 1800);
    return () => window.clearTimeout(timer);
  }, [active, autoStart, started]);

  return (
    <section className={`unityGameSection${compact ? " isCompact" : ""}`} aria-labelledby="unity-game-title">
      <div className="unityGameHeading">
        <div>
          <p>PLAYABLE WEBGL BUILD</p>
          <h2 id="unity-game-title">在线试玩</h2>
        </div>
        <span>Unity WebGL / 约 39 MB</span>
      </div>

      <div className="unityGameViewport">
        {started ? (
          <iframe
            className="unityGameFrame"
            src="/games/balatro/index.html"
            title="小丑牌 Shader 复刻在线试玩"
            allow="fullscreen; autoplay"
            allowFullScreen
          />
        ) : (
          <div className="unityGameLaunch">
            <span className="unityGameLaunchIcon" aria-hidden="true">
              <Gamepad2 size={32} strokeWidth={2} />
            </span>
            <div>
              <strong>运行游戏原型</strong>
              <p>推荐使用桌面浏览器游玩。</p>
            </div>
            {autoStart ? (
              <span className="unityGameAutoload" role="status">
                <i aria-hidden="true" />
                即将自动加载
              </span>
            ) : (
              <SakugaButton size="sm" onClick={() => setStarted(true)}>
                <Play size={18} fill="currentColor" />
                启动游戏
              </SakugaButton>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
