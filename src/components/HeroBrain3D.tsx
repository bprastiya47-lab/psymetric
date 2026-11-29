import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw, FastForward } from 'lucide-react';

type IntroPhase = 1 | 2 | 3;

const PARTICLE_COUNT = 3200;
const TOTAL_INTRO_DURATION = 4.2; // seconds

/**
 * Generates bilateral 3D cerebral cortex coordinates (left & right hemispheres
 * with longitudinal fissure, temporal lobes, and gyral surface modulation).
 */
function generateBrainPositions(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const hemisphere = i % 2 === 0 ? -1 : 1;
    const u = rand();
    const v = rand();
    const theta = u * 2 * Math.PI;
    const phi = Math.acos(2 * v - 1);

    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);

    const shell = 0.88 + rand() * 0.14;
    let x = sinPhi * cosTheta * 1.15 * shell;
    let y = cosPhi * 1.32 * shell;
    let z = sinPhi * sinTheta * 1.92 * shell;

    // Flatten medial wall along the longitudinal fissure
    const medialSign = hemisphere * x < 0 ? 0.24 : 1.0;
    x = x * medialSign + hemisphere * 0.72;

    if (z > 0) {
      x *= 1 - 0.1 * (z / 2.1);
    }

    const temporalMask = Math.exp(
      -Math.pow((y + 0.45) * 1.8, 2) - Math.pow((z - 0.1) * 1.1, 2)
    );
    x += hemisphere * 0.24 * temporalMask;
    y -= 0.14 * temporalMask;

    const fold =
      0.065 * Math.sin(x * 4.8 + z * 3.2) * Math.cos(y * 4.5 - z * 2.6) +
      0.035 * Math.cos(x * 8.1 - y * 6.4);
    const rScale = 1 + fold;

    positions[i * 3] = x * rScale * 0.96;
    positions[i * 3 + 1] = y * rScale * 0.94;
    positions[i * 3 + 2] = z * rScale * 0.96;
  }

  return positions;
}

/**
 * Generates initial scattered inflow coordinates from the perimeter.
 */
function generateStartPositions(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const radius = 5.4 + rand() * 3.6;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }

  return positions;
}

/**
 * Samples 3D coordinates of "PsyMetric" via HTML5 Offscreen Canvas.
 * Sized proportionally so it always fits comfortably inside the right-hand Hero column.
 */
function sampleTextPositions(text: string, count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const canvas = document.createElement('canvas');
  const width = 960;
  const height = 240;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return positions;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 148px "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(text, width / 2, height / 2 + 4);

  const imageData = ctx.getImageData(0, 0, width, height).data;
  const sampled: { x: number; y: number }[] = [];

  const step = 3;
  for (let py = 0; py < height; py += step) {
    for (let px = 0; px < width; px += step) {
      const alpha = imageData[(py * width + px) * 4 + 3];
      if (alpha > 110) {
        sampled.push({ x: px, y: py });
      }
    }
  }

  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = sampled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = sampled[i];
    sampled[i] = sampled[j];
    sampled[j] = tmp;
  }

  const worldWidth = 4.9;
  const scale = worldWidth / width;

  for (let i = 0; i < count; i++) {
    const pt =
      sampled.length > 0
        ? sampled[i % sampled.length]
        : { x: width / 2, y: height / 2 };
    const jitterX = (rand() - 0.5) * 0.018;
    const jitterY = (rand() - 0.5) * 0.018;
    const depth = (rand() - 0.5) * 0.34;

    positions[i * 3] = (pt.x - width / 2) * scale + jitterX;
    positions[i * 3 + 1] = -(pt.y - height / 2) * scale + jitterY;
    positions[i * 3 + 2] = depth;
  }

  return positions;
}

/**
 * Builds fine hairline cortical wireframe edges between nearby brain surface nodes.
 */
function buildCorticalWireframeGeometry(
  brainPos: Float32Array,
  sampleNodes = 360
): THREE.BufferGeometry {
  const stride = Math.max(1, Math.floor(PARTICLE_COUNT / sampleNodes));
  const nodes: THREE.Vector3[] = [];
  for (let i = 0; i < PARTICLE_COUNT && nodes.length < sampleNodes; i += stride) {
    nodes.push(
      new THREE.Vector3(brainPos[i * 3], brainPos[i * 3 + 1], brainPos[i * 3 + 2])
    );
  }

  const linePositions: number[] = [];
  const maxDistSq = 0.42 * 0.42;

  for (let i = 0; i < nodes.length; i++) {
    let connections = 0;
    for (let j = i + 1; j < nodes.length && connections < 4; j++) {
      if (nodes[i].x * nodes[j].x < -0.04) continue;
      if (nodes[i].distanceToSquared(nodes[j]) < maxDistSq) {
        linePositions.push(
          nodes[i].x,
          nodes[i].y,
          nodes[i].z,
          nodes[j].x,
          nodes[j].y,
          nodes[j].z
        );
        connections++;
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
  return geometry;
}

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeOutExpo(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
}

/**
 * Borderless, seamless 3D Hero canvas (transparent WebGL blending directly into #0A0B0D).
 * Runs the 3-phase intro (0–4.2s):
 *   Phase 1: Particle inflow ->
 *   Phase 2: 3D cerebral cortex + hairline wireframe ->
 *   Phase 3: Particle morphing into 3D "PsyMetric" typography (with Replay / Skip controls).
 */
export function HeroBrain3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const elapsedRef = useRef<number>(0);

  const [phase, setPhase] = useState<IntroPhase>(1);
  const [introComplete, setIntroComplete] = useState<boolean>(false);

  const handleReplay = () => {
    elapsedRef.current = 0;
    setPhase(1);
    setIntroComplete(false);
  };

  const handleSkip = () => {
    elapsedRef.current = TOTAL_INTRO_DURATION;
    setPhase(3);
    setIntroComplete(true);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initWidth = container.clientWidth || 560;
    const initHeight = container.clientHeight || 460;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(40, initWidth / initHeight, 0.1, 100);
    camera.position.set(0, 0, 7.6);

    // Transparent alpha so the 3D scene melts seamlessly into #0A0B0D with zero box/border
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initWidth, initHeight);
    container.appendChild(renderer.domElement);

    const startPos = generateStartPositions(PARTICLE_COUNT);
    const brainPos = generateBrainPositions(PARTICLE_COUNT);
    const textPos = sampleTextPositions('PsyMetric', PARTICLE_COUNT);
    const currentPos = new Float32Array(startPos);

    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const colorSlate = new THREE.Color('#E2E8F0');
    const colorTeal = new THREE.Color('#14B8A6');
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const c = i % 3 === 0 ? colorTeal : colorSlate;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const particleGeometry = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(currentPos, 3);
    particleGeometry.setAttribute('position', posAttr);
    particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.044,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: true,
      depthWrite: false,
    });

    const group = new THREE.Group();
    const pointsMesh = new THREE.Points(particleGeometry, particleMaterial);
    group.add(pointsMesh);

    const wireframeGeometry = buildCorticalWireframeGeometry(brainPos);
    const wireframeMaterial = new THREE.LineBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const wireframeMesh = new THREE.LineSegments(wireframeGeometry, wireframeMaterial);
    group.add(wireframeMesh);

    scene.add(group);

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      pointer.targetX = Math.max(-1.2, Math.min(1.2, nx));
      pointer.targetY = Math.max(-1.2, Math.min(1.2, ny));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const updateSize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 460;
      const aspect = w / Math.max(1, h);
      camera.aspect = aspect;

      // Dynamically fit 5.2-unit wide "PsyMetric" text comfortably at any aspect ratio
      const vFovRad = (camera.fov * Math.PI) / 180;
      const hFovHalfTan = Math.tan(vFovRad / 2) * aspect;
      const requiredZ = 2.95 / Math.max(0.28, hFovHalfTan);
      camera.position.z = Math.max(6.8, Math.min(11.5, requiredZ));
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => {
      updateSize();
    });
    resizeObserver.observe(container);
    updateSize();

    let rafId = 0;
    let lastTime = performance.now();
    let lastReportedPhase: IntroPhase = 1;
    let reportedComplete = false;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      elapsedRef.current += dt;
      const t = elapsedRef.current;

      pointer.x += (pointer.targetX - pointer.x) * 0.06;
      pointer.y += (pointer.targetY - pointer.y) * 0.06;

      const nextPhase: IntroPhase = t < 1.3 ? 1 : t < 2.8 ? 2 : 3;
      if (nextPhase !== lastReportedPhase) {
        lastReportedPhase = nextPhase;
        setPhase(nextPhase);
      }
      if (t >= TOTAL_INTRO_DURATION && !reportedComplete) {
        reportedComplete = true;
        setIntroComplete(true);
      } else if (t < TOTAL_INTRO_DURATION && reportedComplete) {
        reportedComplete = false;
      }

      const posArr = posAttr.array as Float32Array;

      if (t < 1.3) {
        // Phase 1: Particle inflow into 3D brain topology
        const p = easeOutExpo(t / 1.3);
        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
          posArr[i] = startPos[i] + (brainPos[i] - startPos[i]) * p;
        }
        wireframeMaterial.opacity = Math.max(0, (p - 0.55) * 0.44);
        group.rotation.y = (1 - p) * -0.45 + pointer.x * 0.24;
        group.rotation.x = pointer.y * 0.14;
      } else if (t < 2.8) {
        // Phase 2: Rotating 3D cerebral cortex + fine hairline wireframe
        const localT = t - 1.3;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const idx = i * 3;
          const pulse = 1 + 0.011 * Math.sin(localT * 3.0 + i * 0.03);
          posArr[idx] = brainPos[idx] * pulse;
          posArr[idx + 1] = brainPos[idx + 1] * pulse;
          posArr[idx + 2] = brainPos[idx + 2] * pulse;
        }
        wireframeMaterial.opacity = 0.25;
        group.rotation.y = localT * 0.65 + pointer.x * 0.34;
        group.rotation.x = 0.14 + pointer.y * 0.2;
      } else if (t < TOTAL_INTRO_DURATION) {
        // Phase 3: Smooth particle morphing into 3D "PsyMetric" typography
        const morphProgress = easeInOutCubic((t - 2.8) / (TOTAL_INTRO_DURATION - 2.8));
        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
          posArr[i] = brainPos[i] + (textPos[i] - brainPos[i]) * morphProgress;
        }
        wireframeMaterial.opacity = Math.max(0, 0.25 * (1 - morphProgress * 1.45));
        const brainEndRotY = 1.5 * 0.65;
        group.rotation.y = brainEndRotY * (1 - morphProgress) + pointer.x * 0.16;
        group.rotation.x = 0.14 * (1 - morphProgress) + pointer.y * 0.1;
      } else {
        // Resting interactive 3D "PsyMetric" typography state
        const idleT = t - TOTAL_INTRO_DURATION;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const idx = i * 3;
          posArr[idx] = textPos[idx];
          posArr[idx + 1] =
            textPos[idx + 1] + Math.sin(idleT * 1.4 + textPos[idx] * 0.9) * 0.012;
          posArr[idx + 2] = textPos[idx + 2];
        }
        wireframeMaterial.opacity = 0;
        group.rotation.y = pointer.x * 0.15;
        group.rotation.x = pointer.y * 0.09;
      }

      posAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      particleGeometry.dispose();
      particleMaterial.dispose();
      wireframeGeometry.dispose();
      wireframeMaterial.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const phaseLabels: Record<IntroPhase, string> = {
    1: 'FASE 01 · INGESTI PARTIKEL',
    2: 'FASE 02 · KORTEKS OTAK 3D',
    3: 'FASE 03 · PROYEKSI PSYMETRIC',
  };

  return (
    <div className="relative w-full flex flex-col">
      {/* Seamless borderless WebGL canvas */}
      <div
        ref={containerRef}
        className="w-full h-[320px] sm:h-[400px] lg:h-[470px]"
        aria-label="Animasi 3D partikel korteks otak dan tipografi PsyMetric"
      />

      {/* Minimal borderless intro controls positioned cleanly below the 3D scene */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 px-1">
        <span className="inline-flex items-center gap-2 font-mono-num text-[10px] tracking-[0.14em] uppercase text-[#64748B]">
          <span className="w-1.5 h-1.5 bg-[#14B8A6]" />
          {phaseLabels[phase]}
        </span>

        <div className="flex items-center gap-4">
          {!introComplete && (
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" strokeWidth={1.5} />
              Lewati Intro
            </button>
          )}
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#94A3B8] hover:text-[#14B8A6] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
            Putar Ulang Intro
          </button>
        </div>
      </div>
    </div>
  );
}
