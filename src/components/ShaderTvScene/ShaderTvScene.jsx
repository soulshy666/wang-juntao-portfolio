import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { createScreenProjection } from "./screenProjection";
import { observeRenderVisibility } from "../observeRenderVisibility";
import "./ShaderTvScene.css";

function ShaderComputerModel({ isSettled, travelRef, visible, mouseRef, screenSlotRef, zoom, aimX, aimY }) {
  const [gltf, setGltf] = useState(null);
  const { camera, size, gl, invalidate } = useThree();
  const projection = useMemo(createScreenProjection, []);
  const wideEye = useMemo(() => new THREE.Vector3(0, 0.18, 4.5), []);
  const wideTarget = useMemo(() => new THREE.Vector3(0, -0.08, 0), []);
  const travel = useRef(0);
  const lastReadoutMix = useRef(-1);
  const reducedMotion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)"), []);

  useEffect(() => {
    let cancelled = false;
    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath("/assets/shader-tv/draco/");
    loader.setDRACOLoader(dracoLoader);

    loader.load(
      "/assets/shader-tv/computer.glb",
      (loaded) => {
        if (cancelled) return;
        loaded.scene.traverse((child) => {
          if (!child.isMesh) return;
          child.castShadow = true;
          child.receiveShadow = true;
          const name = (child.name || "").toLowerCase();
          if (name === "background") {
            // The page background shows through the transparent canvas around the cabinet.
            child.visible = false;
          } else if (child.material) {
            child.material = child.material.clone();
            if ("roughness" in child.material && name === "computer") {
              child.material.roughness = Math.min(child.material.roughness ?? 0.52, 0.52);
              child.material.metalness = Math.max(child.material.metalness ?? 0.14, 0.14);
            }
          }
        });
        setGltf(loaded);
      },
      undefined,
      (error) => {
        console.error("Failed to load shader.se computer.glb:", error);
      },
    );

    return () => {
      cancelled = true;
      dracoLoader.dispose();
    };
  }, []);

  const aspect = size.width / Math.max(size.height, 1);
  const isCompactLayout = size.width <= 960;

  // Adaptive camera distance & TV framing (referencing shader.se's width/aspect breakpoints)
  const cameraZ = useMemo(() => {
    if (isCompactLayout) {
      return aspect < 0.75 ? 6.8 : aspect < 1.0 ? 5.8 : 5.0;
    }
    return aspect < 1.45 ? 4.5 + (1.45 - aspect) * 2.4 : 4.5;
  }, [aspect, isCompactLayout]);

  const desktopOffsetX = isCompactLayout ? -1.32 : aspect > 1.7 ? -0.14 : -0.32;
  const tvOffsetY = isCompactLayout ? -0.15 : -0.22;
  const tvScale = isCompactLayout
    ? aspect < 0.8
      ? 0.78
      : 0.9
    : size.width > 1440
      ? 1.08
      : size.width > 1180
        ? 1.02
        : 0.94;

  useEffect(() => {
    // Only the camera moves. The model and the studio lights share one shadow map.
    gl.shadowMap.autoUpdate = false;
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [gl, gltf, desktopOffsetX, tvOffsetY, tvScale, invalidate]);

  useEffect(() => {
    if (!visible) return;
    // A second frame also covers scroll progress written by the page's own rAF.
    const requestInputFrames = () => invalidate(2);
    requestInputFrames();
    window.addEventListener("scroll", requestInputFrames, { passive: true });
    if (isSettled) window.addEventListener("pointermove", requestInputFrames, { passive: true });
    return () => {
      window.removeEventListener("scroll", requestInputFrames);
      window.removeEventListener("pointermove", requestInputFrames);
    };
  }, [visible, isSettled, invalidate]);

  useFrame((_, delta) => {
    if (!visible || !gltf || !screenSlotRef.current || size.width === 0 || size.height === 0) return;
    const target = isSettled ? 1 : 0;
    let progress;
    if (travelRef) {
      progress = reducedMotion.matches ? target : THREE.MathUtils.clamp(travelRef.current, 0, 1);
    } else {
      const direction = isSettled ? 1 : -1;
      travel.current = reducedMotion.matches ? target : THREE.MathUtils.clamp(travel.current + direction * delta / 0.82, 0, 1);
      progress = THREE.MathUtils.smootherstep(travel.current, 0, 1);
    }
    // Fade out the fine ASCII strokes before they shrink below a display pixel.
    const readoutMix = THREE.MathUtils.smoothstep(progress, 0.16, 0.70);
    if (readoutMix !== lastReadoutMix.current) {
      const slot = screenSlotRef.current;
      slot.style.setProperty("--tv-readout-mix", String(readoutMix));
      slot.toggleAttribute("data-compact", readoutMix === 1);
      lastReadoutMix.current = readoutMix;
    }

    const parallax = isSettled && !reducedMotion.matches;
    const damping = 1 - Math.exp(-8 * delta);
    const eyeX = parallax ? mouseRef.current.x * 0.1 : 0;
    const eyeY = 0.18 + (parallax ? mouseRef.current.y * 0.06 : 0);
    wideEye.x = THREE.MathUtils.lerp(wideEye.x, eyeX, damping);
    wideEye.y = THREE.MathUtils.lerp(wideEye.y, eyeY, damping);
    const cameraMoving = Math.abs(wideEye.x - eyeX) + Math.abs(wideEye.y - eyeY) > 0.0001;
    if (!reducedMotion.matches && progress > 0 && (cameraMoving || (!travelRef && travel.current !== target))) {
      invalidate();
    }
    wideEye.z = cameraZ / zoom;
    const viewHeight = 2 * wideEye.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    wideTarget.set(aimX * viewHeight * camera.aspect, -0.08 - aimY * viewHeight, 0);
    projection.update(camera, gltf.scene, screenSlotRef.current, size.width, size.height, progress, wideEye, wideTarget);
  });

  return (
    <group
      position={[desktopOffsetX, tvOffsetY, 0.95]}
      scale={tvScale}
      rotation-y={0.735}
    >
      <group position={[-1.1, -1.4, 0]} scale={0.14} rotation-y={Math.PI}>
        {gltf && <primitive object={gltf.scene} />}
      </group>
    </group>
  );
}

export default function ShaderTvScene({ isSettled = false, travelRef, screenSlotRef, zoom = 1, aimX = 0, aimY = 0 }) {
  const mouseRef = useRef({ x: 0, y: 0 });
  const backdropRef = useRef(null);
  const [visibility, setVisibility] = useState("initial");
  const visible = visibility === "visible";
  useEffect(() => observeRenderVisibility(backdropRef.current, (next) => {
    setVisibility(next ? "visible" : "hidden");
  }), []);

  useEffect(() => {
    if (!visible) return;
    const onPointerMove = (event) => {
      const nx = (event.clientX / window.innerWidth) * 2 - 1;
      const ny = -((event.clientY / window.innerHeight) * 2 - 1);
      mouseRef.current.x = nx;
      mouseRef.current.y = ny;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [visible]);

  return (
    <div ref={backdropRef} className="shaderTvBackdrop" aria-hidden="true">
      {visibility !== "initial" && <Canvas
        resize={{ scroll: false, offsetSize: true }}
        frameloop={visible ? "demand" : "never"}
        dpr={[1, 1.5]}
        shadows
        camera={{ fov: 48, near: 0.1, far: 100, position: [0, 0.18, 4.5] }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <ambientLight intensity={1.65} color="#ffffff" />
        <directionalLight
          position={[1.2, 6.2, 4.8]}
          intensity={2.2}
          color="#fffaf2"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-5, 2.5, 1.5]} intensity={1.4} color="#b8b3ff" />
        <directionalLight position={[4, 3, -3]} intensity={1.1} color="#ffd1e8" />
        <pointLight position={[1.1, 0.15, 1.6]} intensity={1.6} distance={5} color="#a78bfa" />

        <Suspense fallback={null}>
          <ShaderComputerModel
            isSettled={isSettled}
            visible={visible}
            travelRef={travelRef}
            mouseRef={mouseRef}
            screenSlotRef={screenSlotRef}
            zoom={zoom}
            aimX={aimX}
            aimY={aimY}
          />
        </Suspense>
      </Canvas>}
    </div>
  );
}
