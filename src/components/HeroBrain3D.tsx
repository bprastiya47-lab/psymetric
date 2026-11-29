import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ArrowRight, Database, RotateCcw, FastForward } from 'lucide-react';

interface HeroBrain3DProps {
  onOpenWorkspace: () => void;
  onLoadSample: () => void;
}

type IntroPhase = 1 | 2 | 3;

const PARTICLE_COUNT = 3400;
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
    // Uniform spherical sampling with slight surface bias
    const u = rand();
    const v = rand();
    const theta = u * 2 * Math.PI;
    const phi = Math.acos(2 * v - 1);

    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);

    // Base ellipsoid for one hemisphere
    const shell = 0.88 + rand() * 0.14;
    let x = sinPhi * cosTheta * 1.15 * shell;
    let y = cosPhi * 1.32 * shell;
    let z = sinPhi * sinTheta * 1.95 * shell;

    // Flatten medial wall along the longitudinal fissure
    const medialSign = hemisphere * x < 0 ? 0.25 : 1.0;
    x = x * medialSign + hemisphere * 0.72;

    // Taper frontal lobe (positive z) slightly and round occipital lobe
    if (z > 0) {
      x *= 1 - 0.1 * (z / 2.1);
    }

    // Subtle temporal lobe bulge on lower-outer flanks
    const temporalMask = Math.exp(-Math.pow((y + 0.45) * 1.8, 2) - Math.pow((z - 0.1) * 1.1, 2));
    x += hemisphere * 0.24 * temporalMask;
    y -= 0.14 * temporalMask;

    // Cortical gyri/sulci micro-folds
    const fold =
      0.065 * Math.sin(x * 4.8 + z * 3.2) * Math.cos(y * 4.5 - z * 2.6) +
      0.035 * Math.cos(x * 8.1 - y * 6.4);
    const rScale = 1 + fold;

    positions[i * 3] = x * rScale * 1.12;
    positions[i * 3 + 1] = (y * rScale + 0.1) * 1.05;
    positions[i * 3 + 2] = z * rScale * 1.08;
  }

  return positions;
}

/**
 * Generates initial scattered inflow coordinates from the screen perimeter.
 */
function generateStartPositions(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const side = i % 4;
    let x = 0;
    let y = 0;
    const z = (rand() - 0.5) * 6.0;

    if (side === 0) {
      // Left edge inflow
      x = -9.5 - rand() * 5.5;
      y = (rand() - 0.5) * 7.5;
    } else if (side === 1) {
      // Right edge inflow
      x = 9.5 + rand() * 5.5;
      y = (rand() - 0.5) * 7.5;
    } else if (side === 2) {
      // Top edge inflow
      x = (rand() - 0.5) * 14.0;
      y = 5.5 + rand() * 3.5;
    } else {
      // Bottom edge inflow
      x = (rand() - 0.5) * 14.0;
      y = -5.5 - rand() * 3.5;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
  }

  return positions;
}

/**
 * Samples 3D coordinates of the word "PsyMetric" via HTML5 Offscreen Canvas.
 * Requires zero external JSON font files.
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
  ctx.fillText(text, width / 2, height / 2 + 6);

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

  // Shuffle sampled coordinates deterministically
  for (let i = sampled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = sampled[i];
    sampled[i] = sampled[j];
    sampled[j] = tmp;
  }

  const worldWidth = 7.4;
  const scale = worldWidth / width;

  for (let i = 0; i < count; i++) {
    const pt = sampled.length > 0 ? sampled[i % sampled.length] : { x: width / 2, y: height / 2 };
    const jitterX = (rand() - 0.5) * 0.025;
    const jitterY = (rand() - 0.5) * 0.025;
    // Stratified 3D depth for crisp sculptural typography
    const depth = (rand() - 0.5) * 0.42;

    positions[i * 3] = (pt.x - width / 2) * scale + jitterX;
    positions[i * 3 + 1] = -(pt.y - height / 2) * scale + 0.48 + jitterY;
    positions[i * 3 + 2] = depth;
  }

  return positions;
}

/**
 * Builds fine hairline cortical wireframe edges between nearby brain surface nodes.
 */
function buildCorticalWireframeGeometry(brainPos: Float32Array, sampleNodes = 360): THREE.BufferGeometry {
  const stride = Math.max(1, Math.floor(PARTICLE_COUNT / sampleNodes));
  const nodes: THREE.Vector3[] = [];
  for (let i = 0; i < PARTICLE_COUNT && nodes.length < sampleNodes; i += stride) {
    nodes.push(new THREE.Vector3(brainPos[i * 3], brainPos[i * 3 + 1], brainPos[i * 3 + 2]));
  }

  const linePositions: number[] = [];
  const maxDistSq = 0.42 * 0.42;

  for (let i = 0; i < nodes.length; i++) {
    let connections = 0;
    for (let j = i + 1; j < nodes.length && connections < 4; j++) {
      // Keep hemispheres cleanly separated across the midline
      if (nodes[i].x * nodes[j].x < -0.04) continue;
      if (nodes[i].distanceToSquared(nodes[j]) < maxDistSq) {
        linePositions.push(
          nodes[i].x, nodes[i].y, nodes[i].z,
          nodes[j].x, nodes[j].y, nodes[j].z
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

export function HeroBrain3D({ onOpenWorkspace, onLoadSample }: HeroBrain3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const elapsedRef = useRef<number>(0);
  const skippedRef = useRef<boolean>(false);

  const [phase, setPhase] = useState<IntroPhase>(1);
  const [introComplete, setIntroComplete] = useState<boolean>(false);

  const handleReplay = () => {
    elapsedRef.current = 0;
    skippedRef.current = false;
    setPhase(1);
    setIntroComplete(false);
  };

  const handleSkip = () => {
    elapsedRef.current = TOTAL_INTRO_DURATION;
    skippedRef.current = true;
    setPhase(3);
    setIntroComplete(true);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 640;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0A0B0D');

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 8.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    // Precompute all 3 phase target arrays
    const startPos = generateStartPositions(PARTICLE_COUNT);
    const brainPos = generateBrainPositions(PARTICLE_COUNT);
    const textPos = sampleTextPositions('PsyMetric', PARTICLE_COUNT);
    const currentPos = new Float32Array(startPos);

    // Dual-tone scientific particle palette (#E2E8F0 & #14B8A6)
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
      size: 0.046,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: true,
      depthWrite: false,
    });

    const group = new THREE.Group();
    const pointsMesh = new THREE.Points(particleGeometry, particleMaterial);
    group.add(pointsMesh);

    // Fine hairline cortical wireframe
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

    // Mouse parallax state
    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      pointer.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointer.targetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      // Pull camera slightly back on narrow viewports so "PsyMetric" never clips
      camera.position.z = w < 640 ? 11.4 : w < 900 ? 9.6 : 8.2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    onResize();
    window.addEventListener('resize', onResize);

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

      // Smooth pointer interpolation
      pointer.x += (pointer.targetX - pointer.x) * 0.06;
      pointer.y += (pointer.targetY - pointer.y) * 0.06;

      // Determine current phase & notify React state only on transitions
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
        // Phase 1: Particle inflow from edges into brain topology
        const p = easeOutExpo(t / 1.3);
        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
          posArr[i] = startPos[i] + (brainPos[i] - startPos[i]) * p;
        }
        wireframeMaterial.opacity = Math.max(0, (p - 0.55) * 0.42);
        group.rotation.y = (1 - p) * -0.5 + pointer.x * 0.25;
        group.rotation.x = pointer.y * 0.15;
      } else if (t < 2.8) {
        // Phase 2: Rotating 3D cerebral cortex with fine hairline wireframe
        const localT = t - 1.3;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const idx = i * 3;
          const pulse = 1 + 0.012 * Math.sin(localT * 3.2 + i * 0.03);
          posArr[idx] = brainPos[idx] * pulse;
          posArr[idx + 1] = brainPos[idx + 1] * pulse;
          posArr[idx + 2] = brainPos[idx + 2] * pulse;
        }
        wireframeMaterial.opacity = 0.24;
        group.rotation.y = localT * 0.65 + pointer.x * 0.35;
        group.rotation.x = 0.14 + pointer.y * 0.22;
      } else if (t < TOTAL_INTRO_DURATION) {
        // Phase 3: Morphing from 3D brain into 3D "PsyMetric" typography
        const morphProgress = easeInOutCubic((t - 2.8) / (TOTAL_INTRO_DURATION - 2.8));
        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
          posArr[i] = brainPos[i] + (textPos[i] - brainPos[i]) * morphProgress;
        }
        wireframeMaterial.opacity = Math.max(0, 0.24 * (1 - morphProgress * 1.4));
        // Smoothly unwind rotation to face forward
        const brainEndRotY = 1.5 * 0.65;
        group.rotation.y = brainEndRotY * (1 - morphProgress) + pointer.x * 0.16;
        group.rotation.x = 0.14 * (1 - morphProgress) + pointer.y * 0.1;
      } else {
        // Resting interactive 3D "PsyMetric" typography state
        const idleT = t - TOTAL_INTRO_DURATION;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const idx = i * 3;
          posArr[idx] = textPos[idx];
          posArr[idx + 1] = textPos[idx + 1] + Math.sin(idleT * 1.4 + textPos[idx] * 0.9) * 0.012;
          posArr[idx + 2] = textPos[idx + 2];
        }
        wireframeMaterial.opacity = 0;
        group.rotation.y = pointer.x * 0.14;
        group.rotation.x = pointer.y * 0.08;
      }

      posAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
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
    1: 'FASE 01 / 03 — INGESTI PARTIKEL DATA',
    2: 'FASE 02 / 03 — TOPOLOGI KORTEKS 3D',
    3: 'FASE 03 / 03 — PROYEKSI PSYMETRIC',
  };

  return (
    <section className="relative w-full min-h-[86vh] lg:min-h-[90vh] bg-[#0A0B0D] text-[#F8F9FA] overflow-hidden border-b border-[#1E293B]">
      {/* 3D WebGL Canvas */}
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Visualisasi 3D korteks otak dan tipografi PsyMetric"
      />

      {/* Top Editorial Bar */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-block w-2 h-2 bg-[#14B8A6]" />
          <span className="font-mono-num text-[11px] tracking-[0.16em] uppercase text-[#94A3B8]">
            {phaseLabels[phase]}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {!introComplete && (
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] border border-white/15 bg-[#0A0B0D] hover:border-[#14B8A6] hover:text-white transition-colors cursor-pointer"
            >
              <FastForward className="w-3.5 h-3.5" strokeWidth={1.5} />
              Lewati Intro
            </button>
          )}
          <button
            type="button"
            onClick={handleReplay}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] border border-white/15 bg-[#0A0B0D] hover:border-[#14B8A6] hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
            Putar Ulang Intro
          </button>
        </div>
      </div>

      {/* Bottom Editorial Copy & CTAs revealed in Phase 3 */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 min-h-[calc(86vh-64px)] lg:min-h-[calc(90vh-64px)] flex flex-col justify-end pb-14 pointer-events-none">
        <div
          className={`max-w-3xl transition-all duration-700 pointer-events-auto ${
            introComplete ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
          }`}
        >
          <p className="font-mono-num text-xs tracking-[0.14em] uppercase text-[#14B8A6] mb-3">
            Instrumen Riset Psikologi &amp; Analisis Kuantitatif · 100% Client-Side
          </p>
          <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] tracking-[-0.01em] text-white mb-4">
            Komputasi Psikometri &amp; Analisis Statistik Langsung di Browser
          </h1>
          <p className="text-sm sm:text-base text-[#CBD5E1] max-w-2xl leading-relaxed mb-7">
            Evaluasi distribusi data, deteksi outlier IQR, uji validitas aitem &amp; reliabilitas Cronbach&apos;s Alpha,
            korelasi-regresi linear, hingga susun laporan ilmiah berstandar APA 7th Edition tanpa mengirim data responden ke server eksternal.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onOpenWorkspace}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#0F766E] text-white border border-[#14B8A6]/40 hover:bg-[#115E59] transition-colors cursor-pointer"
            >
              Buka Ruang Kerja Analisis
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium bg-[#0A0B0D] text-[#E2E8F0] border border-white/25 hover:border-white hover:text-white transition-colors cursor-pointer"
            >
              <Database className="w-4 h-4" strokeWidth={1.5} />
              Muat Data Sampel
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
