import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const PANORAMA_URL = "/panorama/downtown-360.webp";
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function directionFromAngles(yaw, pitch) {
  const horizontal = Math.cos(pitch);
  return new THREE.Vector3(
    Math.sin(yaw) * horizontal,
    Math.sin(pitch),
    -Math.cos(yaw) * horizontal
  );
}

function anglesFromControls(camera, controls) {
  const direction = controls.target.clone().sub(camera.position).normalize();
  return {
    yaw: Math.atan2(direction.x, -direction.z),
    pitch: Math.asin(clamp(direction.y, -1, 1))
  };
}

export function createCity(canvas, callbacks = {}) {
  const coarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches || window.innerWidth <= 760;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, coarsePointer ? 1.5 : 2.25);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !coarsePointer,
      alpha: false,
      powerPreference: "high-performance"
    });
  } catch (error) {
    console.warn("WebGL is unavailable; keeping the real-photo fallback visible.", error);
    canvas.hidden = true;
    callbacks.onFallback?.(error);
    return { setView() {}, setScrollProgress() {}, dispose() {} };
  }

  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight), false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x8bb6d7, 1);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8bb6d7);

  const camera = new THREE.PerspectiveCamera(72, 1, 0.01, 120);
  camera.position.set(0, 0, 0);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0, -1);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.minDistance = 0.42;
  controls.maxDistance = 1.85;
  controls.minPolarAngle = 0.18;
  controls.maxPolarAngle = Math.PI - 0.18;
  controls.minAzimuthAngle = -Math.PI + 0.04;
  controls.maxAzimuthAngle = Math.PI - 0.04;
  controls.rotateSpeed = coarsePointer ? 0.62 : 0.72;
  controls.zoomSpeed = 0.58;
  controls.screenSpacePanning = false;
  controls.update();

  let disposed = false;
  let animationId = 0;
  let resizeObserver = null;
  let texture = null;
  let panoramaMesh = null;
  let manualCamera = false;
  let scrollProgress = 0;
  let transition = null;

  const scrollWaypoints = [
    { yaw: 0, pitch: 0.015 },
    { yaw: -0.72, pitch: 0.005 },
    { yaw: 0.72, pitch: 0.005 },
    { yaw: 0, pitch: -0.035 }
  ];

  const updateOrientation = (yaw, pitch) => {
    controls.target.copy(directionFromAngles(yaw, pitch));
    controls.update();
  };

  const requestRender = () => {
    if (disposed || animationId) return;
    animationId = requestAnimationFrame(renderFrame);
  };

  const onControlsChange = () => requestRender();
  const onControlsStart = () => {
    manualCamera = true;
    transition = null;
  };
  controls.addEventListener("change", onControlsChange);
  controls.addEventListener("start", onControlsStart);

  function setScrollProgress(progress) {
    scrollProgress = clamp(Number(progress) || 0, 0, 1);
    manualCamera = false;
    transition = null;
    requestRender();
  }

  const presets = {
    street: { yaw: 0, pitch: 0.015 },
    left: { yaw: -0.72, pitch: 0.005 },
    right: { yaw: 0.72, pitch: 0.005 },
    reset: { yaw: 0, pitch: 0.015 }
  };

  function setView(name) {
    const target = presets[name];
    if (!target) return;
    manualCamera = true;
    const current = anglesFromControls(camera, controls);
    transition = {
      fromYaw: current.yaw,
      fromPitch: current.pitch,
      toYaw: target.yaw,
      toPitch: target.pitch,
      progress: 0
    };
    requestRender();
  }

  function applyScrollView() {
    const pathPosition = scrollProgress * (scrollWaypoints.length - 1);
    const segment = Math.min(scrollWaypoints.length - 2, Math.floor(pathPosition));
    const rawT = pathPosition - segment;
    const t = rawT * rawT * (3 - 2 * rawT);
    const from = scrollWaypoints[segment];
    const to = scrollWaypoints[segment + 1];
    updateOrientation(
      THREE.MathUtils.lerp(from.yaw, to.yaw, t),
      THREE.MathUtils.lerp(from.pitch, to.pitch, t)
    );
  }

  function renderFrame(now) {
    animationId = 0;
    if (disposed) return;

    if (transition) {
      transition.progress = Math.min(1, transition.progress + 0.055);
      const raw = transition.progress;
      const t = raw * raw * (3 - 2 * raw);
      updateOrientation(
        THREE.MathUtils.lerp(transition.fromYaw, transition.toYaw, t),
        THREE.MathUtils.lerp(transition.fromPitch, transition.toPitch, t)
      );
      if (transition.progress >= 1) transition = null;
    } else if (!manualCamera) {
      applyScrollView();
    }

    controls.update();
    renderer.render(scene, camera);

    if (transition) requestRender();
  }

  const resizeObserverCallback = () => {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    requestRender();
  };
  resizeObserver = new ResizeObserver(resizeObserverCallback);
  resizeObserver.observe(canvas);

  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");
  loader.load(
    PANORAMA_URL,
    (loadedTexture) => {
      if (disposed) {
        loadedTexture.dispose();
        return;
      }

      texture = loadedTexture;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = true;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

      // A high-resolution equirectangular photograph is mapped to the inside
      // of a sphere. Only the camera moves; buildings, cars and trees remain still.
      const geometry = new THREE.SphereGeometry(80, 128, 80);
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.BackSide,
        toneMapped: false
      });
      panoramaMesh = new THREE.Mesh(geometry, material);
      panoramaMesh.rotation.y = Math.PI / 2;
      scene.add(panoramaMesh);

      callbacks.onReady?.();
      requestRender();
    },
    undefined,
    (error) => {
      console.error("Could not load the 360-degree panorama texture:", error);
      canvas.hidden = true;
      callbacks.onFallback?.(error);
    }
  );

  const contextLost = (event) => {
    event.preventDefault();
    canvas.hidden = true;
    callbacks.onFallback?.(new Error("WebGL context lost"));
  };
  canvas.addEventListener("webglcontextlost", contextLost, false);

  document.addEventListener("visibilitychange", requestRender);

  return {
    setView,
    setScrollProgress,
    dispose() {
      disposed = true;
      if (animationId) cancelAnimationFrame(animationId);
      resizeObserver?.disconnect();
      controls.removeEventListener("change", onControlsChange);
      controls.removeEventListener("start", onControlsStart);
      controls.dispose();
      canvas.removeEventListener("webglcontextlost", contextLost);
      document.removeEventListener("visibilitychange", requestRender);
      panoramaMesh?.geometry?.dispose();
      panoramaMesh?.material?.dispose();
      texture?.dispose();
      renderer.dispose();
    }
  };
}
