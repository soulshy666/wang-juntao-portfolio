import { Texture } from "ogl";

export function createProjectImageTexture(gl, image, filter = gl.LINEAR) {
  const texture = new Texture(gl, {
    image,
    flipY: false,
    generateMipmaps: false,
    minFilter: filter,
    magFilter: filter,
  });
  // WebGL 1 only supports the S and T wrap parameters for this 2D texture.
  if (gl.TEXTURE_WRAP_R === undefined) texture.state.wrapR = texture.wrapR;
  return texture;
}
