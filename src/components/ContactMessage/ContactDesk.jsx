import { useEffect, useRef } from "react";
import lottie from "lottie-web/build/player/lottie_light";
import animationUrl from "./contact-desk.json?url";

export default function ContactDesk({ writing }) {
  const host = useRef(null);
  const player = useRef(null);
  const writingNow = useRef(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animation = lottie.loadAnimation({
      container: host.current,
      renderer: "svg",
      loop: true,
      autoplay: false,
      path: animationUrl,
      rendererSettings: { preserveAspectRatio: "xMidYMid meet", progressiveLoad: false },
    });
    player.current = animation;

    function applyMotion() {
      if (preference.matches) {
        animation.goToAndStop(writingNow.current ? 123 : 11, true);
      } else {
        animation.goToAndPlay(writingNow.current ? 104 : 0, true);
      }
    }
    function loopPose() {
      if (preference.matches) return;
      if (writingNow.current && animation.currentFrame >= 140) {
        animation.goToAndPlay(110, true);
      } else if (!writingNow.current && animation.currentFrame >= 91) {
        animation.goToAndPlay(0, true);
      }
    }
    animation.addEventListener("DOMLoaded", applyMotion);
    animation.addEventListener("enterFrame", loopPose);
    preference.addEventListener("change", applyMotion);
    return () => {
      preference.removeEventListener("change", applyMotion);
      animation.removeEventListener("enterFrame", loopPose);
      animation.removeEventListener("DOMLoaded", applyMotion);
      animation.destroy();
      player.current = null;
    };
  }, []);

  useEffect(() => {
    writingNow.current = writing;
    const animation = player.current;
    if (!animation?.isLoaded) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animation.goToAndStop(writing ? 123 : 11, true);
    } else if (writing && animation.currentFrame < 91) {
      animation.goToAndPlay(92, true);
    }
  }, [writing]);

  return <div className="message-room__desk" ref={host} aria-hidden="true" />;
}
