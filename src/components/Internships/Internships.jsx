import { useEffect } from "react";
import penguin from "./qq-penguin.svg";
import ByteDanceMark from "./ByteDanceMark";
import "./Internships.css";

const placements = [
  {
    name: "腾讯", english: "Tencent", mark: <img className="placement__penguin" src={penguin} alt="" draggable="false" />,
    start: "2026-08", end: "2026-11",
  },
  {
    name: "字节跳动", english: "ByteDance", mark: <ByteDanceMark />,
    start: "2026-11",
  },
];

export default function Internships({ sectionRef }) {
  useEffect(() => {
    const section = sectionRef.current;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.4) section.setAttribute("data-marks-in", "");
      else if (!entry.isIntersecting) section.removeAttribute("data-marks-in");
    }, { threshold: [0, 0.4] });
    observer.observe(section.querySelector(".placements__spread"));
    return () => observer.disconnect();
  }, [sectionRef]);

  return (
    <section ref={sectionRef} id="internships" className="placements pageSection" aria-labelledby="placements-title">
      <h2 id="placements-title" className="placements__heading">实习经历</h2>
      <div className="placements__spread">
        {placements.map(({ name, english, mark, start, end }) => (
          <article className="placement" key={name}>
            <div className="placement__art" aria-hidden="true">
              {mark}
            </div>
            <div className="placement__copy">
              <span className="placement__english" lang="en">{english}</span>
              <h3 className="placement__name">{name}</h3>
              <p className="placement__dates">
                <time dateTime={start}>{start.replace("-", ".")}</time>
                <span aria-hidden="true"> — </span>
                {end ? <time dateTime={end}>{end.replace("-", ".")}</time> : <span>至今</span>}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
