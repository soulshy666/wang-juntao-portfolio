import { useId, useState } from "react";
import { ArrowDown, ArrowDownRight, Orbit, Scan } from "lucide-react";
import SheepPortrait from "./SheepPortrait";
import "./SheepHero.css";

export default function SheepHero({ sectionRef, active, onNavigate }) {
  const [suitOn, setSuitOn] = useState(false);
  const suitId = useId();

  function navigate(event, hash) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onNavigate(hash);
  }

  return (
    <section id="top" className="sheepHero" ref={sectionRef} aria-labelledby="sheepHeroTitle">
      <header className="sheepHero__masthead">
        <span className="sheepHero__monogram" aria-hidden="true">WJT<span>.</span></span>
        <span className="sheepHero__byline">王俊涛<span aria-hidden="true"> / </span>个人作品集</span>
      </header>

      <div className="sheepHero__spread">
        <div className="sheepHero__orbit" aria-hidden="true"><i /></div>
        <div className="sheepHero__intro">
          <h1 id="sheepHeroTitle">羊哞哞<span aria-hidden="true">.</span></h1>
          <p>游戏策划<span aria-hidden="true"> / </span>程序开发</p>
          <a className="sheepHero__projects" href="#projects" onClick={(e) => navigate(e, "#projects")}>
            游戏作品 <ArrowDownRight size={19} aria-hidden="true" />
          </a>
        </div>
        <label className="sheepHero__art" htmlFor={suitId} aria-label="羊哞哞的互动肖像">
          <SheepPortrait active={active} suitOn={suitOn} />
        </label>
      </div>

      <footer className="sheepHero__bar">
        <a href="#activities" className="sheepHero__scroll" onClick={(e) => navigate(e, "#activities")}>
          <span><ArrowDown size={15} aria-hidden="true" /></span> 浏览荣誉
        </a>
        <span className="sheepHero__hint"><Scan size={17} aria-hidden="true" /> 划过羊脸，试戴头盔</span>
        <label className="sheepHero__toggle">
          <input id={suitId} type="checkbox" checked={suitOn} onChange={e => setSuitOn(e.target.checked)} aria-label="显示完整宇航服" />
          <span className="sheepHero__toggleFace"><Orbit size={17} aria-hidden="true" /> 宇航服 <i aria-hidden="true" /></span>
        </label>
      </footer>
    </section>
  );
}
