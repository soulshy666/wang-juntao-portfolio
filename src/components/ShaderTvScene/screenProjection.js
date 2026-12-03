import { MathUtils, Matrix4, Vector3, Vector4 } from "three";

// Inner edges of the CRT glass, in computer.glb's baked mesh coordinates.
const GLASS_TOP_LEFT = new Vector3(-18.182, 14.160, 5.799);
const GLASS_TOP_RIGHT = new Vector3(-25.792, 14.160, -0.807);
const GLASS_BOTTOM_LEFT = new Vector3(-17.753, 6.520, 5.324);
const WORLD_UP = new Vector3(0, 1, 0);
const CLOSE_VIEW_FRACTION = 0.82;

// Keep clip-space w: perspective division will happen in CSS exactly as in WebGL.
function toViewport(point, viewProjection, width, height, result) {
  result.set(point.x, point.y, point.z, 1).applyMatrix4(viewProjection);
  result.x = (result.x + result.w) * width / 2;
  result.y = (result.w - result.y) * height / 2;
}

export function createScreenProjection() {
  const topLeft = new Vector3();
  const topRight = new Vector3();
  const bottomLeft = new Vector3();
  const right = new Vector3();
  const up = new Vector3();
  const normal = new Vector3();
  const center = new Vector3();
  const closeEye = new Vector3();
  const target = new Vector3();
  const viewProjection = new Matrix4();
  const tl = new Vector4();
  const tr = new Vector4();
  const bl = new Vector4();
  let previousSlot = null;
  let previousWidth = 0;
  let previousHeight = 0;
  let previousTransform = "";

  return {
    update(camera, modelRoot, slot, width, height, progress, wideEye, wideTarget) {
      if (!camera || !modelRoot || !slot || width <= 0 || height <= 0) return;

      modelRoot.updateWorldMatrix(true, false);
      topLeft.copy(GLASS_TOP_LEFT).applyMatrix4(modelRoot.matrixWorld);
      topRight.copy(GLASS_TOP_RIGHT).applyMatrix4(modelRoot.matrixWorld);
      bottomLeft.copy(GLASS_BOTTOM_LEFT).applyMatrix4(modelRoot.matrixWorld);
      right.subVectors(topRight, topLeft);
      up.subVectors(topLeft, bottomLeft);
      const glassWidth = right.length();
      const glassHeight = up.length();
      if (!glassWidth || !glassHeight) return;
      normal.crossVectors(right, up).normalize();
      up.normalize();
      center.addVectors(topRight, bottomLeft).multiplyScalar(0.5);

      // Frame the close view inside the rounded glass. At this distance a CSS
      // pixel in the centered homepage corresponds to one pixel in the viewport.
      const aspect = width / height;
      const closeViewHeight = Math.min(glassHeight, glassWidth / aspect) * CLOSE_VIEW_FRACTION;
      const closeDistance = closeViewHeight / (2 * Math.tan(MathUtils.degToRad(camera.getEffectiveFOV() / 2)));
      const pixelsPerUnit = height / closeViewHeight;
      const slotWidth = glassWidth * pixelsPerUnit;
      const slotHeight = glassHeight * pixelsPerUnit;
      if (camera.aspect !== aspect) {
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
      }
      closeEye.copy(center).addScaledVector(normal, closeDistance);
      const amount = MathUtils.clamp(progress, 0, 1);
      camera.position.lerpVectors(closeEye, wideEye, amount);
      camera.up.lerpVectors(up, WORLD_UP, amount).normalize();
      camera.lookAt(target.lerpVectors(center, wideTarget, amount));
      camera.updateMatrixWorld(true);

      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      toViewport(topLeft, viewProjection, width, height, tl);
      toViewport(topRight, viewProjection, width, height, tr);
      toViewport(bottomLeft, viewProjection, width, height, bl);
      if (Math.min(tl.w, tr.w, bl.w) <= 0) return;

      // The fourth corner is implied by the planar glass. The CSS matrix maps
      // local (x,y,0,1) into viewport (x*w,y*w,0,w) in column-major order.
      const sx = 1 / (slotWidth * tl.w);
      const sy = 1 / (slotHeight * tl.w);
      const matrix = [
        (tr.x - tl.x) * sx, (tr.y - tl.y) * sx, 0, (tr.w - tl.w) * sx,
        (bl.x - tl.x) * sy, (bl.y - tl.y) * sy, 0, (bl.w - tl.w) * sy,
        0, 0, 1, 0,
        tl.x / tl.w, tl.y / tl.w, 0, 1,
      ];
      const transform = `matrix3d(${matrix.join(",")})`;
      if (slot !== previousSlot) {
        previousSlot = slot;
        previousWidth = previousHeight = 0;
        previousTransform = "";
        slot.style.transformOrigin = "0 0";
        slot.style.left = "0";
        slot.style.top = "0";
      }
      if (slotWidth !== previousWidth || slotHeight !== previousHeight) {
        slot.style.width = `${slotWidth}px`;
        slot.style.height = `${slotHeight}px`;
        previousWidth = slotWidth;
        previousHeight = slotHeight;
      }
      if (transform !== previousTransform) {
        slot.style.transform = transform;
        previousTransform = transform;
      }
      if (slot.dataset.projected !== "true") slot.dataset.projected = "true";
    },
  };
}
