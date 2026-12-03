import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, Mail, MessageCircle, Phone } from "lucide-react";
import { SakugaButton } from "../SakugaUI/SakugaUI";
import addressIcon from "./reference/icon_address.svg";
import emailIcon from "./reference/icon_email.svg";
import qqIcon from "./reference/icon_qq.svg";
import wechatIcon from "./reference/icon_wechat.svg";
import telephone from "./reference/telephone.svg";
import "./ContactFooter.css";

const channels = [
  { label: "邮箱", value: "3414884729@qq.com", icon: Mail },
  { label: "微信", value: "w18359795479", icon: MessageCircle },
  { label: "电话", value: "18359795479", icon: Phone },
];

function CopyContact({ label, value, icon: Icon }) {
  const [status, setStatus] = useState("idle");
  const resetTimer = useRef();
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  async function copy() {
    window.clearTimeout(resetTimer.current);
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
      resetTimer.current = window.setTimeout(() => setStatus("idle"), 2200);
    } catch {
      setStatus("manual");
    }
  }

  const ButtonIcon = status === "copied" ? Check : Icon;
  return (
    <div className="contactFooter__channel">
      <SakugaButton size="sm" onClick={copy}>
        <ButtonIcon size={15} aria-hidden="true" />
        {status === "copied" ? "已复制" : "复制"}{label}
      </SakugaButton>
      <span className="contactFooter__value">{value}</span>
      <span className="contactFooter__copyStatus" role="status" data-manual={status === "manual" || undefined}>
        {status === "manual" ? `请选中${label}手动复制` : status === "copied" ? label + "已复制" : ""}
      </span>
    </div>
  );
}

const cordLength = 64;
const coils = 9;
function cordPath(x, y) {
  const length = Math.hypot(x, y) || 1;
  const points = ["0,0"];
  for (let i = 1; i < coils * 2; i++) {
    const position = i / (coils * 2);
    const side = i % 2 === 0 ? -4 : 4;
    points.push((x * position + side * y / length) + "," + (y * position - side * x / length));
  }
  points.push(x + "," + y);
  return points.join(" ");
}

function HangingPhone({ onBackToTop }) {
  const canvas = useRef(null);
  const cord = useRef(null);
  const receiver = useRef(null);
  const motion = useRef({ x: 0, y: cordLength, vx: 0, vy: 0, frame: 0, drag: null });
  useEffect(() => {
    const state = motion.current;
    return () => cancelAnimationFrame(state.frame);
  }, []);

  function render() {
    const { x, y } = motion.current;
    cord.current.setAttribute("points", cordPath(x, y));
    const angle = -Math.atan2(x, Math.max(22, y)) * 180 / Math.PI;
    receiver.current.setAttribute("transform", "translate(" + x + " " + y + ") rotate(" + angle + ")");
  }

  function localPoint(event) {
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(canvas.current.getScreenCTM().inverse());
  }

  function start(event) {
    if (!event.isPrimary || event.button !== 0) return;
    const state = motion.current;
    const point = localPoint(event);
    cancelAnimationFrame(state.frame);
    state.vx = state.vy = 0;
    state.drag = { id: event.pointerId, dx: point.x - state.x, dy: point.y - state.y, time: performance.now() };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event) {
    const state = motion.current;
    if (state.drag?.id !== event.pointerId) return;
    const point = localPoint(event);
    const x = Math.max(-155, Math.min(155, point.x - state.drag.dx));
    const y = Math.max(-16, Math.min(136, point.y - state.drag.dy));
    const now = performance.now();
    const dt = Math.max(8, now - state.drag.time) / 1000;
    state.vx = (x - state.x) / dt;
    state.vy = (y - state.y) / dt;
    Object.assign(state, { x, y });
    state.drag.time = now;
    render();
  }

  function finish(event) {
    const state = motion.current;
    if (state.drag?.id !== event.pointerId) return;
    const recent = performance.now() - state.drag.time < 110;
    const thrown = recent && Math.hypot(state.vx, state.vy) > 640;
    state.drag = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!recent) state.vx = state.vy = 0;
    if (thrown && event.type === "pointerup") onBackToTop?.();
    let last = performance.now();
    function settle(time) {
      const dt = Math.min(.025, (time - last) / 1000);
      last = time;
      state.vx += (-80 * state.x - 8 * state.vx) * dt;
      state.vy += (95 * (cordLength - state.y) - 10 * state.vy) * dt;
      state.x += state.vx * dt;
      state.y += state.vy * dt;
      if (reduced || Math.abs(state.x) + Math.abs(state.y - cordLength) + Math.hypot(state.vx, state.vy) < .4) {
        Object.assign(state, { x: 0, y: cordLength, vx: 0, vy: 0, frame: 0 });
      } else {
        state.frame = requestAnimationFrame(settle);
      }
      render();
    }
    state.frame = requestAnimationFrame(settle);
  }

  return (
    <svg className="contactFooter__phone" viewBox="-150 0 300 159" ref={canvas} aria-label="悬挂电话">
      <polyline ref={cord} points={cordPath(0, cordLength)} fill="none" stroke="var(--sk-soft)" strokeWidth="2.6" strokeLinejoin="round" />
      <g className="contactFooter__receiver" ref={receiver} transform={'translate(0 ' + cordLength + ')'}
        role="button" tabIndex="0" aria-label="回到首页" onPointerDown={start} onPointerMove={move}
        onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onBackToTop?.(); }
        }}>
        <title>拖动听筒，快速甩动回到首页</title>
        <rect x="-28" y="-3" width="56" height="99" rx="6" fill="transparent" />
        <image href={telephone} x="-16.4" y="-2" width="32.8" height="92" pointerEvents="none" />
      </g>
    </svg>
  );
}

export default function ContactFooter({ onOpenMessage, onBackToTop }) {
  function openMessage(event) {
    if (!onOpenMessage || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    onOpenMessage();
  }

  return (
    <footer className="contactFooter" aria-labelledby="contact-footer-title">
      <div className="contactFooter__stage">
        <div className="contactFooter__lockup">
          <h2 id="contact-footer-title"><a className="contactFooter__message" href="/contact/" onClick={openMessage} tabIndex={-1} lang="en">Contact me</a></h2>
          <img className="contactFooter__email" alt="" src={emailIcon} />
          <img className="contactFooter__addressPin" alt="" src={addressIcon} />
          <img className="contactFooter__qq" alt="" src={qqIcon} />
          <img className="contactFooter__wechat" alt="" src={wechatIcon} />
          <HangingPhone onBackToTop={onBackToTop} />
        </div>
      </div>
      <div className="contactFooter__action">
        <SakugaButton href="/contact/" onClick={openMessage} size="md">
          给我留言 <ArrowUpRight size={17} strokeWidth={2.5} aria-hidden="true" />
        </SakugaButton>
      </div>
      <div className="contactFooter__directory" role="group" aria-label="复制联系方式">
        {channels.map((channel) => <CopyContact key={channel.label} {...channel} />)}
      </div>
    </footer>
  );
}
