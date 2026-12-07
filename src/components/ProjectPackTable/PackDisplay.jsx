import { useEffect, useLayoutEffect, useRef } from "react";
import { crtBend, crtScale } from "./CrtFilter";
import { hasEnteredPackTable, packEntranceMs, paintPackScene } from "./transitionToPackTable";
import {atlasUrl, packRows, makeRenderer, createSoftwarePack, burnAt, goneAt, revealAt, makeBurst, drawBurst} from "./packScene";

const riseMs = 430;

function easeVisibility(coverage) {
  const t = Math.max(0, Math.min(1, (coverage - 0.04) / 0.88));
  return t * t * (3 - 2 * t);
}

function coatGlass(canvas,w,h){
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext("2d");
  // Invert the template's vertical sampling transform. Extra rows cover the corners.
  const reach=h*(1+crtBend[1])/2;
  ctx.strokeStyle="rgba(3,13,18,.13)";ctx.lineWidth=.85;ctx.beginPath();
  for(let row=-Math.ceil(reach/3)*3;row<=reach;row+=3){
    for(let col=0;col<=48;col++){
      const u=(col/24-1)*crtScale;
      const y=h/2+row/(crtScale*(1+u*u*crtBend[1]));
      if(col===0)ctx.moveTo(0,y);else ctx.lineTo(col*w/48,y);
    }
  }
  ctx.stroke();
}
export default function PackDisplay({anchor,backdropRef,pack,opened,opening,onReveal,playSound,active}){
  const host=useRef(null),controls=useRef(null),current=useRef(null);
  useLayoutEffect(()=>{
    current.current={anchor,pack,opened,opening,onReveal,playSound,active};
    controls.current?.refresh();
  },[anchor,pack,opened,opening,onReveal,playSound,active]);
  useEffect(()=>{
    const element=host.current,screen=element.parentElement;
    const backdrop=backdropRef.current;
    const field=document.createElement("div");
    field.className="pp-field";
    const glCanvas=document.createElement("canvas"),fx=document.createElement("canvas"),glass=document.createElement("canvas");
    glCanvas.className="pp-gl";fx.className="pp-fx";glass.className="pp-glass";
    field.append(glCanvas);backdrop.append(field);
    element.append(fx);screen.append(glass);
    const ctx=fx.getContext("2d");
    const image=new Image();image.src=atlasUrl;
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let gpu=null,software=null,attempted=false,disposed=false,inView=false,raf=0,previous=0,painted=-1000,clock=0;
    let flight=null,lastOpening=null,bounds=null,dest=null;
    let coverage=0, arrival=0, lastFieldOpacity=0;
    let entered=false, wasEntered=false, entrance=null;
    let glNeedsPaint=true;
    let lastActive=current.current.active, viewport=null;
    function setArrival(value,fieldOpacity=value){
      if(lastFieldOpacity!==fieldOpacity){
        lastFieldOpacity=fieldOpacity;
        field.toggleAttribute("data-visible",fieldOpacity>0);
        field.style.setProperty("--pp-arrival",fieldOpacity.toFixed(3));
      }
      screen.style.setProperty("--pp-arrival",value.toFixed(3));
    }
    function measureCoverage(){
      const box=element.getBoundingClientRect();
      entered=hasEnteredPackTable(box);
      if(bounds && box.height)bounds=box;
      const visibleHeight=Math.min(box.bottom, window.innerHeight)-Math.max(box.top, 0);
      coverage=box.height ? easeVisibility(visibleHeight/Math.min(box.height, window.innerHeight)) : 0;
    }
    function measure(){
      measureCoverage();
      bounds=element.getBoundingClientRect();
      const next=field.getBoundingClientRect();
      if(next.width && next.height && (next.width!==viewport?.width || next.height!==viewport?.height)){
        viewport=next;
        gpu?.resize(next.width,next.height);
        glNeedsPaint=true;
      }
      if(!bounds.width||!bounds.height)return;
      const r=anchor.current?.getBoundingClientRect();
      if(r?.width)dest={x:r.left+r.width/2-bounds.left,y:r.top+r.height/2-bounds.top,w:r.width,h:r.height};
      const w=Math.round(bounds.width),h=Math.round(bounds.height);
      if(fx.width!==w||fx.height!==h){
        fx.width=w;fx.height=h;coatGlass(glass,w,h);
      }
    }
    function init(forSnapshot){
      if((!inView&&!forSnapshot)||!image.complete||!image.naturalWidth||attempted)return;
      attempted=true;software=createSoftwarePack(image);
      try{gpu=makeRenderer(glCanvas,image);}catch(error){console.warn("卡包台使用 Canvas 2D",error);}
      if(gpu && viewport)gpu.resize(viewport.width,viewport.height);
      field.dataset.renderer=gpu?"webgl":"canvas2d";
      screen.dataset.renderer=gpu?"webgl":"canvas2d";
    }
    function schedule(){ if(!disposed&&!raf)raf=requestAnimationFrame(frame); }
    function refresh(){
      const {opening,active}=current.current;
      if(active!==lastActive){
        arrival=0;
        wasEntered=false;
        entrance=null;
        setArrival(arrival);
        lastActive=active;
      }
      if(opening && opening!==lastOpening){
        measure();lastOpening=opening;
        const sprite=opening.source;
        const source=sprite?.getBoundingClientRect();
        const origin=source?.width && bounds?.width ? {
          x:(source.left+source.width/2-bounds.left)/bounds.width,
          y:(source.top+source.height/2-bounds.top)/bounds.height,
          w:sprite.offsetWidth,
        } : null;
        flight={key:opening.key,automatic:opening.automatic,elapsed:0,origin,sparks:makeBurst(),buildupPlayed:false,releasePlayed:false};
        previous=performance.now();
      }else if(!opening){flight=null;lastOpening=null;}
      measure();painted=-1000;schedule();
    }
    function frame(now,forSnapshot=false){
      raf=0;
      const handoff=backdrop.hasAttribute("data-project-handoff");
      if(disposed||document.hidden||!current.current.active||(!forSnapshot&&!inView&&!handoff&&lastFieldOpacity===0))return;
      init(forSnapshot);
      const delta=Math.max(0,Math.min(85,now-(previous||now)));previous=now;
      const moving=flight!==null;
      const playing=moving && (!flight.automatic || (entered && coverage >= 0.6));
      if(!reduced.matches)clock+=delta/1000;
      if(playing)flight.elapsed+=delta;
      const goal=entered ? (playing ? 1 : coverage) : 0;
      const immediate=reduced.matches || document.documentElement.classList.contains("pp-scene-crossfade");
      if(!entered || immediate)entrance=null;
      else if(!wasEntered)entrance={start:now,from:arrival};
      wasEntered=entered;

      if(immediate)arrival=goal;
      else if(entrance){
        const t=Math.min(1,(now-entrance.start)/packEntranceMs);
        const eased=t*t*(3-2*t);
        arrival=entrance.from+(goal-entrance.from)*eased;
        if(t===1)entrance=null;
      }else{
        const settleTime=entered ? 145 : 105;
        arrival+=(goal-arrival)*(1-Math.exp(-delta/settleTime));
        if(Math.abs(goal-arrival)<.004)arrival=goal;
      }
      // Composite the fade independently of how often the canvases are redrawn.
      // Keep the purple field underneath while the favorites video fades in above it.
      const fieldOpacity=handoff ? 1 : arrival;
      setArrival(arrival,fieldOpacity);
      const {pack,opened}=current.current;
      if(!dest||!bounds?.width){measure();schedule();return;}
      if(now-painted>=(moving?15:40)||reduced.matches){
        painted=now;
        const riseDuration=flight?.origin ? riseMs : 0;
        const age=moving ? flight.elapsed-riseDuration : 0, row=packRows[flight?.key??pack.value];
        const rising=moving && age<0;
        const progress=Math.max(0,Math.min(1,(age-burnAt)/(goneAt-burnAt)));
        let w=dest.w*(1+progress*.14), x=dest.x, y=dest.y+(moving?0:Math.sin(clock*1.6)*3);
        let angle=moving?-.065+progress*.045*(Math.cos(clock*67)+Math.sin(clock*41)):-.065+.014*Math.sin(clock*1.5);
        if(rising){
          const t=flight.elapsed/riseDuration, ease=t*t*(3-2*t);
          const origin=flight.origin;
          x=origin.x*bounds.width*(1-ease)+dest.x*ease;
          y=origin.y*bounds.height*(1-ease)+dest.y*ease;
          w=origin.w*(1-ease)+dest.w*ease;
          angle-=Math.sin(Math.PI*t)*.14;
        }
        const heat=moving?Math.min(1,Math.max(0,age/400))*Math.min(1,Math.max(0,(revealAt-age)/520)):0;
        const pose={x,y,w,h:w*190/142,angle,row,t:clock,burn:progress<.9?progress/3:.3+7*(progress-.9),
          visible:entered&&(moving?age<goneAt:!opened),heat};
        field.style.setProperty("--pp-heat", heat.toFixed(3));
        ctx.clearRect(0,0,fx.width,fx.height);
        if(gpu && viewport){
          if(glNeedsPaint||fieldOpacity>0){
            gpu.draw({...pose,x:x+bounds.left-viewport.left,y:y+bounds.top-viewport.top,
              clipTop:bounds.top-viewport.top,clipBottom:bounds.bottom-viewport.top});
            glNeedsPaint=false;
          }
        }else software?.(ctx,pose);
        if(moving && age>=goneAt)drawBurst(ctx,flight.sparks,age-goneAt,dest.x,dest.y,dest.w);
        screen.dataset.stage=moving?(rising?"rise":age<burnAt?"priming":age<goneAt?"dissolve":"burst"):opened?"cards":"sealed";
        if(moving && age>=burnAt && !flight.buildupPlayed){
          flight.buildupPlayed=true;
          current.current.playSound("buildup",flight.automatic);
        }
        if(moving && age>=goneAt && !flight.releasePlayed){
          flight.releasePlayed=true;
          current.current.playSound("release",flight.automatic);
        }
        if(moving&&(age>=revealAt||reduced.matches)){
          const {key,automatic}=flight;flight=null;
          current.current.onReveal(key,automatic);return;
        }
      }
      if((!reduced.matches||flight) && (inView||lastFieldOpacity>0))schedule();
    }
    function sync(){
      if(document.hidden){
        cancelAnimationFrame(raf);raf=0;
      }else{
        previous=performance.now();
        refresh();
      }
    }
    function scroll(){
      measureCoverage();
      if(inView && current.current.active)schedule();
    }
    function paintSnapshot(){
      if(!current.current.active)return;
      refresh();
      if(!entered)return;
      cancelAnimationFrame(raf);
      frame(performance.now(),true);
    }
    function lost(e){e.preventDefault();gpu=null;field.dataset.renderer=screen.dataset.renderer="canvas2d";schedule();}
    const viewObserver=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();});
    viewObserver.observe(element);
    const sizeObserver=new ResizeObserver(refresh);sizeObserver.observe(element);if(anchor.current)sizeObserver.observe(anchor.current);
    const handoffObserver=new MutationObserver(schedule);
    handoffObserver.observe(backdrop,{attributes:true,attributeFilter:["data-project-handoff"]});
    controls.current={refresh};image.onload=refresh;
    glCanvas.addEventListener("webglcontextlost",lost);
    document.addEventListener("visibilitychange",sync);reduced.addEventListener("change",sync);
    document.addEventListener(paintPackScene,paintSnapshot);
    window.addEventListener("scroll",scroll,{passive:true});
    refresh();
    return ()=>{
      disposed=true;controls.current=null;image.onload=null;cancelAnimationFrame(raf);
      glCanvas.removeEventListener("webglcontextlost",lost);viewObserver.disconnect();sizeObserver.disconnect();
      handoffObserver.disconnect();
      document.removeEventListener("visibilitychange",sync);reduced.removeEventListener("change",sync);
      document.removeEventListener(paintPackScene,paintSnapshot);
      window.removeEventListener("scroll",scroll);
      gpu?.dispose();field.remove();fx.remove();glass.remove();
    };
  },[anchor,backdropRef]);
  return <div ref={host} className="pp-render" aria-hidden="true"/>;
}
