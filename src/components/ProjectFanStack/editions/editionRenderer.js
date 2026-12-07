import { Mesh, Program, Renderer, Triangle } from "ogl";
import { createProjectImageTexture } from "../../projectImageTexture";
import foil from "./foil.glsl?raw";
import holo from "./holo.glsl?raw";
import polychrome from "./polychrome.glsl?raw";

const shaders = { foil, holo, polychrome };
const vertex = `
attribute vec2 position, uv;
varying vec2 vUv;
void main() {
  vUv = vec2(uv.x, 1. - uv.y);
  gl_Position = vec4(position, 0., 1.);
}`;

// The native effect receives the same card-local UVs as an atlas sprite. The
// sampler separately crops the portfolio image to match the card's object-fit.
function fragment(name) {
  return `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
#define extern uniform
#define number float
#define Image sampler2D
#define Texel(tex, point) texture2D(tex, (point) * cover.zw + cover.xy)
uniform sampler2D artwork;
uniform vec4 cover;
varying vec2 vUv;
${shaders[name]}
void main(){
  gl_FragColor = effect(vec4(1.), artwork, vUv, gl_FragCoord.xy);
}`;
}

export function createEditionRenderer() {
  const surface = document.createElement("canvas");
  const attributes = { alpha: true, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true };
  if (!surface.getContext("webgl", attributes)) return null;
  const renderer = new Renderer({ canvas: surface, webgl: 1, dpr: 1, ...attributes });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);
  const geometry = new Triangle(gl);
  const programs = new Map(), textures = new Map();

  function meshFor(name) {
    if (programs.has(name)) return programs.get(name);
    const values = { artwork: null, cover: [0, 0, 1, 1], [name]: [0, 0], time: 0,
      dissolve: 0, texture_details: [0, 0, 71, 95], image_details: [71, 95],
      burn_colour_1: [0, 0, 0, 0], burn_colour_2: [0, 0, 0, 0], shadow: 0 };
    const uniforms = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value }]));
    const program = new Program(gl, { vertex, fragment: fragment(name), uniforms, depthTest: false, depthWrite: false, cullFace: null });
    if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
      program.remove();
      programs.set(name, null);
      return null;
    }
    const mesh = new Mesh(gl, { geometry, program });
    programs.set(name, mesh);
    return mesh;
  }

  return {
    draw({ canvas, context, image, edition }, seconds, tilt) {
      if (!image.complete || !image.naturalWidth || gl.isContextLost()) return false;
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return false;
      const mesh = meshFor(edition);
      if (!mesh) return false;
      const width = Math.min(clientWidth, 300);
      const height = Math.max(1, Math.round(width * clientHeight / clientWidth));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      if (surface.width !== width || surface.height !== height) renderer.setSize(width, height);
      if (!textures.has(image)) {
        textures.set(image, createProjectImageTexture(gl, image));
      }
      const ratio = width / height;
      const imageRatio = image.naturalWidth / image.naturalHeight;
      const cropX = Math.min(1, ratio / imageRatio), cropY = Math.min(1, imageRatio / ratio);
      const uniforms = mesh.program.uniforms;
      uniforms.artwork.value = textures.get(image);
      uniforms.cover.value = [(1 - cropX) / 2, (1 - cropY) / 2, cropX, cropY];
      uniforms[edition].value = [seconds / 28 + tilt, seconds];
      uniforms.time.value = seconds;
      renderer.render({ scene: mesh });
      context.clearRect(0, 0, width, height);
      context.drawImage(surface, 0, 0);
      return true;
    },
    dispose() {
      geometry.remove();
      for (const mesh of programs.values()) mesh?.program.remove();
      for (const tex of textures.values()) gl.deleteTexture(tex.texture);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
