const vertexSource = `
  attribute vec2 aUv;
  uniform sampler2D uDepth;
  uniform vec2 uLook;
  varying vec2 vUv;
  varying vec2 vScreen;
  void main() {
    float depth = texture2D(uDepth, aUv).r;
    vec2 edge = smoothstep(vec2(0.0), vec2(0.055), aUv)
              * smoothstep(vec2(0.0), vec2(0.055), 1.0 - aUv);
    vUv = aUv;
    vScreen = aUv + uLook * vec2(0.016, 0.011) * depth * edge.x * edge.y;
    gl_Position = vec4(vScreen.x * 2.0 - 1.0, 1.0 - 2.0 * vScreen.y, 0.0, 1.0);
  }`;

const fragmentSource = `
  precision mediump float;
  uniform sampler2D uOrdinary;
  uniform sampler2D uAstronaut;
  uniform sampler2D uBrush;
  uniform float uSuit;
  varying vec2 vUv;
  varying vec2 vScreen;
  void main() {
    vec4 wool = texture2D(uOrdinary, vUv);
    vec4 suit = texture2D(uAstronaut, vUv);
    float brush = texture2D(uBrush, vScreen).r;
    float reveal = mix(brush, 1.0, uSuit);
    gl_FragColor = mix(wool, suit, reveal);
  }`;

function makeShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    throw new Error("Sheep portrait shader unavailable");
  }
  return shader;
}

// Displace one continuous mesh so the silhouette of the ears moves with the face.
function makeGrid(steps) {
  const uv = new Float32Array((steps + 1) ** 2 * 2);
  const indices = new Uint16Array(steps * steps * 6);
  let vertex = 0, triangle = 0;
  for (let y = 0; y <= steps; y++) {
    for (let x = 0; x <= steps; x++) {
      uv[vertex++] = x / steps;
      uv[vertex++] = y / steps;
      if (x === steps || y === steps) continue;
      const i = y * (steps + 1) + x;
      indices.set([i, i + 1, i + steps + 1, i + 1, i + steps + 2, i + steps + 1], triangle);
      triangle += 6;
    }
  }
  return { uv, indices };
}

export function createDepthRenderer(canvas, images, brush) {
  const gl = canvas.getContext("webgl", {
    alpha: true, antialias: false, depth: false, stencil: false, premultipliedAlpha: true,
  });
  if (!gl) return null;
  const release = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
  try {
    if (!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) throw new Error("No depth texture support");
    const vertex = makeShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = makeShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("No portrait program");
    gl.useProgram(program);

    const { uv, indices } = makeGrid(72);
    const positions = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positions);
    gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
    const attribute = gl.getAttribLocation(program, "aUv");
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
    const elements = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const textureNames = ["uOrdinary", "uAstronaut", "uDepth", "uBrush"];
    const textures = [...images, brush].map((source, unit) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) {
        gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
      }
      for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
        gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.uniform1i(gl.getUniformLocation(program, textureNames[unit]), unit);
      return texture;
    });
    const lookUniform = gl.getUniformLocation(program, "uLook");
    const suitUniform = gl.getUniformLocation(program, "uSuit");
    return {
      draw(look, suit, brushChanged) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        if (brushChanged) {
          gl.activeTexture(gl.TEXTURE3);
          gl.bindTexture(gl.TEXTURE_2D, textures[3]);
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, brush);
        }
        gl.uniform2f(lookUniform, look.x, look.y);
        gl.uniform1f(suitUniform, suit);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      },
      release,
    };
  } catch {
    release();
    return null;
  }
}

// Keep local outfit reveals available on devices with WebGL disabled.
export function createFlatRenderer(canvas, images, brush) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const overlay = document.createElement("canvas");
  const layer = overlay.getContext("2d");
  const mask = document.createElement("canvas");
  mask.width = mask.height = brush.width;
  const maskContext = mask.getContext("2d");
  return {
    draw(look, suit) {
      const size = canvas.width;
      if (overlay.width !== size || overlay.height !== size) overlay.width = overlay.height = size;
      maskContext.clearRect(0, 0, mask.width, mask.height);
      // White brush stamps carry identical premultiplied luminance and alpha.
      maskContext.drawImage(brush, 0, 0);
      maskContext.fillStyle = `rgba(255,255,255,${suit})`;
      maskContext.fillRect(0, 0, mask.width, mask.height);
      context.clearRect(0, 0, size, size);
      context.save();
      context.translate(look.x * size * 0.005, look.y * size * 0.004);
      context.drawImage(images[0], 0, 0, size, size);
      context.globalCompositeOperation = "destination-out";
      context.drawImage(mask, 0, 0, size, size);
      layer.clearRect(0, 0, size, size);
      layer.drawImage(images[1], 0, 0, size, size);
      layer.globalCompositeOperation = "destination-in";
      layer.drawImage(mask, 0, 0, size, size);
      layer.globalCompositeOperation = "source-over";
      context.globalCompositeOperation = "lighter";
      context.drawImage(overlay, 0, 0);
      context.restore();
    },
    release() {},
  };
}
