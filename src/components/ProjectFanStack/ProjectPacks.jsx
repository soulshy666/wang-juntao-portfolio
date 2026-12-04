import { motion } from "framer-motion";
import "./ProjectPacks.css";

function Sleeve({ pack }) {
  return (
    <span className="packSleeve" data-pack={pack.value} aria-hidden="true">
      <span className="packSeal packSealTop" />
      <span className="packPrint">
        <span className="packArt" />
        <strong>{pack.label}</strong>
      </span>
      <span className="packSeal packSealBottom" />
    </span>
  );
}

export function ProjectPackShelf({ packs, selected, busy, onSelect }) {
  return (
    <div className="packShelf" role="group" aria-label="拆开分类卡包">
      <p className="packShelfTitle">拆开分类卡包</p>
      <div className="packShelfRow">
        {packs.map((pack, index) => (
          <button type="button" key={pack.value} className="packChoice"
            aria-label={`拆开${pack.label}卡包，${pack.items.length} 张项目卡`}
            aria-disabled={busy} aria-pressed={index === selected}
            onClick={() => { if (!busy) onSelect(index); }}>
            <Sleeve pack={pack} />
            <span className="packCount">{pack.items.length} 张</span>
          </button>
        ))}
      </div>
      <span className="packAnnouncement" role="status">
        {busy ? "" : `当前卡组：${packs[selected].label}，共 ${packs[selected].items.length} 张项目卡`}
      </span>
    </div>
  );
}

export function PackOpening({ pack, onComplete }) {
  return (
    <div className="packOpening" aria-hidden="true">
      <motion.div className="packOpeningMotion"
        initial={{ y: "42%", scale: 0.68, rotate: -10, opacity: 0 }}
        animate={{ y: ["42%", "0%", "0%", "13%"], scale: [0.68, 1.04, 1, 0.95],
          rotate: [-10, 2, -2, 3], opacity: [0, 1, 1, 0] }}
        transition={{ duration: 0.86, times: [0, 0.27, 0.7, 1], ease: "easeOut" }}
        onAnimationComplete={onComplete}>
        <span className="packDrawnCard"><i>✦</i></span>
        <Sleeve pack={pack} />
        <span className="packBurst">
          {Array.from({ length: 10 }, (_, index) =>
            <i key={index} style={{ "--ray": `${index * 36}deg` }} />)}
        </span>
      </motion.div>
    </div>
  );
}
