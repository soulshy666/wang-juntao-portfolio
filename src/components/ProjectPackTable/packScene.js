import { Geometry, Mesh, Program, Renderer } from "ogl";
import { createProjectImageTexture } from "../projectImageTexture";
import fieldSource from "./background.glsl?raw";
import boosterSource from "./booster.glsl?raw";
import atlasUrl from "./boosters.png";
import { crtScale, crtBend } from "./CrtFilter";

export { atlasUrl };
// Atlas coordinates from P_CENTERS.json. Each source cell is 142 × 190 (2×).
export const packRows = { all: 8, jam: 0, taptap: 1, recreation: 4 };
export const burnAt = 360;
export const goneAt = 1660;
export const revealAt = goneAt + 760;

const vertex = `attribute vec2 position;
void main(){ gl_Position = vec4(position,0.,1.); }`;
const fragment = `precision highp float;
#define extern uniform
#define number float
#define Image sampler2D
#define Texel texture2D
uniform vec2 love_ScreenSize, packCenter, packSize, packClip;
uniform sampler2D atlas;
uniform float row, tilt, showPack, heat;
#define effect field
#define time fieldTime
` + fieldSource + `
#undef effect
#undef time
#define effect foil
` + boosterSource + `
vec4 over(vec4 bottom, vec4 top){
  float alpha=clamp(top.a,0.,1.);
  float a=bottom.a*(1.-alpha)+alpha;
  return vec4((bottom.rgb*bottom.a*(1.-alpha)+top.rgb*alpha)/max(a,.00001),a);
}
void main(){
  vec2 xy=vec2(gl_FragCoord.x,love_ScreenSize.y-gl_FragCoord.y);
  vec2 axis=2.*xy/love_ScreenSize-1.;
  vec2 tc=axis*${crtScale};
  tc+=tc*tc.yx*tc.yx*vec2(${crtBend[0]},${crtBend[1]});
  vec2 sampleXY=(tc*.5+.5)*love_ScreenSize;
  vec4 bg=field(vec4(1.),atlas,vec2(0.),sampleXY);
  bg.rgb*=1.+.10*heat;
  bg.a=1.;
  vec2 d=sampleXY-packCenter;
  float c=cos(tilt),s=sin(tilt);
  vec2 uv=vec2(c*d.x+s*d.y,-s*d.x+c*d.y)/packSize+.5;
  if(showPack>.5 && xy.y>=packClip.x && xy.y<=packClip.y && min(uv.x,uv.y)>=0. && max(uv.x,uv.y)<=1.){
    vec2 at=(clamp(uv,vec2(.0028),vec2(.9972))+vec2(0.,row))/vec2(4.,9.);
    vec4 base=dissolve_mask(texture2D(atlas,at),at,uv);
    vec4 shine=foil(vec4(1.),atlas,at,xy);
    bg=over(over(bg,base),shine);
  }
  gl_FragColor=bg;
}`;

// Small/Big Blind use one base color with these center, light, and dark multipliers.
const tablePurple = [.46, .32, .61];
const tableColors = [.9, 1.3, .7].map(light => [...tablePurple.map(channel => channel * light), 1]);

export function makeRenderer(canvas, image) {
  // Probe before creating OGL resources: a failed WebGL context can still use the DOM fallback.
  const options={alpha:true,antialias:false,premultipliedAlpha:false};
  if (!canvas.getContext("webgl", options)) return null;
  const renderer=new Renderer({canvas,webgl:1,dpr:1,...options});
  const gl=renderer.gl;
  const tex=createProjectImageTexture(gl,image,gl.NEAREST);
  const values={
    atlas:tex,love_ScreenSize:[1,1],packCenter:[0,0],packSize:[1,1],packClip:[0,1],row:8,tilt:0,showPack:0,heat:0,
    fieldTime:0,time:0,spin_time:0,colour_1:tableColors[0],colour_2:tableColors[1],colour_3:tableColors[2],
    contrast:1,spin_amount:0,booster:[0,0],dissolve:0,texture_details:[0,8,71,95],
    image_details:[284,855],shadow:0,burn_colour_1:[1,.99,.89,1],burn_colour_2:[1,.86,.49,1]
  };
  const uniforms=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value}]));
  const geometry=new Geometry(gl,{position:{size:2,data:new Float32Array([-1,-1,3,-1,-1,3])}});
  const program=new Program(gl,{vertex,fragment,uniforms,depthTest:false,depthWrite:false,cullFace:null});
  if(!gl.getProgramParameter(program.program,gl.LINK_STATUS)) throw Error("项目卡包着色器未能链接");
  const mesh=new Mesh(gl,{geometry,program});
  let scale=1;
  return {
    resize(w,h){
      scale=Math.min(1,940/w,760/h);
      renderer.setSize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
      uniforms.love_ScreenSize.value=[canvas.width,canvas.height];
    },
    draw({t,x,y,w,h,angle,row,visible,burn,heat,clipTop,clipBottom}){
      uniforms.time.value=t;uniforms.fieldTime.value=t;
      uniforms.packCenter.value=[x*scale,y*scale];uniforms.packSize.value=[Math.max(1,w*scale),Math.max(1,h*scale)];
      uniforms.packClip.value=[clipTop*scale,clipBottom*scale];
      uniforms.tilt.value=angle;uniforms.row.value=row;uniforms.showPack.value=Number(visible);
      uniforms.heat.value=heat;
      uniforms.booster.value=[t*.18,0];uniforms.dissolve.value=burn;uniforms.texture_details.value=[0,row,71,95];
      renderer.render({scene:mesh});
    },
    dispose(){ geometry.remove();program.remove();gl.deleteTexture(tex.texture);gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  };
}

// Canvas fallback samples the same atlas and the original shader's three moving burn fields.
export function createSoftwarePack(image){
  const sheet=document.createElement("canvas"); sheet.width=71;sheet.height=95;
  const ctx=sheet.getContext("2d",{willReadFrequently:true});
  let lastRow=-1, source, mask;
  return function draw(ctxOut, pose){
    if(!pose.visible)return;
    const {x,y,w,h,angle,row,burn,t}=pose;
    let sprite=image, clip=[0,row*190,142,190];
    if(burn>0){
      if(lastRow!==row){
        ctx.clearRect(0,0,71,95);ctx.drawImage(image,...clip,0,0,71,95);
        source=ctx.getImageData(0,0,71,95);mask=ctx.createImageData(71,95);lastRow=row;
      }
      const a=burn*burn*(3-2*burn)*1.02-.01, z=t*10+2003;
      const shifts=[Math.sin(-z/143.634),Math.cos(-z/99.4324),Math.cos(z/53.1532),Math.cos(z/61.4532),Math.sin(-z/87.53218),Math.sin(-z/49)].map(n=>n*50);
      for(let i=0;i<71*95;i++){
        const ix=i%71,iy=Math.floor(i/71),u=ix/95,v=iy/95,cx=(u-.5)*218.5,cy=(v-.5)*218.5;
        const f=(1+Math.cos(Math.hypot(cx+shifts[0],cy+shifts[1])/19.483)+Math.sin(Math.hypot(cx+shifts[2],cy+shifts[3])/33.155)*Math.cos((cy+shifts[3])/15.73)+Math.cos(Math.hypot(cx+shifts[4],cy+shifts[5])/27.193)*Math.sin((cx+shifts[4])/21.92))/2;
        const border=Math.max(0,.2-u,u-.8)+Math.max(0,.2-v,v-.8);
        const field=.5+.5*Math.cos(a/82.612+(f-.5)*3.14)-border*(5+5*burn)*burn;
        const edge=field<a+.8*(.5-Math.abs(a-.5)),k=i*4;
        mask.data[k]=edge?255:source.data[k];mask.data[k+1]=edge?235:source.data[k+1];mask.data[k+2]=edge?151:source.data[k+2];mask.data[k+3]=field>a?source.data[k+3]:0;
      }
      ctx.putImageData(mask,0,0);sprite=sheet;clip=[0,0,71,95];
    }
    ctxOut.save();ctxOut.translate(x,y);ctxOut.rotate(angle);ctxOut.imageSmoothingEnabled=false;
    ctxOut.drawImage(sprite,...clip,-w/2,-h/2,w,h);ctxOut.restore();
  };
}

export function makeBurst(){
  return Array.from({length:104},(_,i)=>{
    const angle=(i*.618034+Math.random()*.05)*Math.PI*2,core=i<36;
    const velocity=(core?1.05:.52)+Math.random()*1.1;
    return {delay:core?Math.random()*32:32+Math.random()*190,life:365+Math.random()*165,
      vx:Math.cos(angle)*velocity,vy:Math.sin(angle)*velocity-.14,size:(core?.028:.014)+Math.random()*.034,
      spin:(Math.random()-.5)*4,angle,color:["#fffbe9","#fff2bc","#ffce70"][i%7<4?0:i%7<6?1:2]};
  });
}
export function drawBurst(ctx,parts,age,x,y,w){
  for(const p of parts){
    const a=age-p.delay,life=a/p.life;
    if(life<0||life>=1)continue;
    const t=a/1000,size=Math.max(1,p.size*w*Math.min(1,.35+life*3.5,(1-life)*2));
    ctx.save();ctx.translate(x+w*p.vx*t,y+w*(p.vy*t+.36*t*t));ctx.rotate(p.angle+t*p.spin);
    ctx.globalAlpha=Math.min(1,(1-life)*4);ctx.fillStyle=p.color;ctx.fillRect(-size/2,-size/2,size,size);ctx.restore();
  }
}
