import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { PsyMetricLogo } from './PsyMetricLogo';

interface SiteIntroProps {
  onComplete: () => void;
}

const PARTICLE_COUNT = 3400;
const TOTAL_DURATION = 3.55;

function createSoftPointTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.2)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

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
    let x = sinPhi * cosTheta * 1.18 * shell;
    let y = cosPhi * 1.34 * shell;
    let z = sinPhi * sinTheta * 1.94 * shell;

    // Flatten medial wall along the longitudinal fissure
    const medialSign = hemisphere * x < 0 ? 0.22 : 1.0;
    x = x * medialSign + hemisphere * 0.74;

    if (z > 0) {
      x *= 1 - 0.1 * (z / 2.1);
    }

    const temporalMask = Math.exp(
      -Math.pow((y + 0.45) * 1.8, 2) - Math.pow((z - 0.1) * 1.1, 2)
    );
    x += hemisphere * 0.24 * temporalMask;
    y -= 0.14 * temporalMask;

    const fold =
      0.068 * Math.sin(x * 4.9 + z * 3.3) * Math.cos(y * 4.5 - z * 2.6) +
      0.036 * Math.cos(x * 8.1 - y * 6.4);
    const rScale = 1 + fold;

    positions[i * 3] = x * rScale * 1.02;
    positions[i * 3 + 1] = y * rScale * 0.98;
    positions[i * 3 + 2] = z * rScale * 1.0;
  }

  return positions;
}

function generateStartPositions(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  let seed = 7711;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const radius = 7.2 + rand() * 5.8;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }

  return positions;
}

function buildWireframe(brainPos: Float32Array, sampleNodes = 360): THREE.BufferGeometry {
  const stride = Math.max(1, Math.floor(PARTICLE_COUNT / sampleNodes));
  const nodes: THREE.Vector3[] = [];
  for (let i = 0; i < PARTICLE_COUNT && nodes.length < sampleNodes; i += stride) {
    nodes.push(
      new THREE.Vector3(brainPos[i * 3], brainPos[i * 3 + 1], brainPos[i * 3 + 2])
    );
  }

  const linePositions: number[] = [];
  const maxDistSq = 0.45 * 0.45;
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

function easeOutExpo(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
}

function easeInOutQuart(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 8 * c * c * c * c : 1 - Math.pow(-2 * c + 2, 4) / 2;
}

/**
 * High-precision 3.55s Three.js + Brand Reveal intro overlay.
 * Act 1 (0.00s–1.35s): Radial telemetry particles assemble into 3D cerebral cortex + orbital rings.
 * Act 2 (1.35s–2.65s): Laser calibration sweep + cortex condenses into crisp PsyMetric brand reveal.
 * Act 3 (2.65s–3.55s): Physics-eased curtain lift seamlessly revealing the 3D Hero.
 */
export function SiteIntro({ onComplete }: SiteIntroProps) {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);

  const [phase, setPhase] = useState<1 | 2 | 3>(1);
  const [progress, setProgress] = useState(0);
  const [curtainUp, setCurtainUp] = useState(false);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    // Respect prefers-reduced-motion: complete quickly without heavy motion
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      const timer = window.setTimeout(() => finishIntro(), 450);
      return () => window.clearTimeout(timer);
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        finishIntro();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = canvasHostRef.current;
    if (!container) return;

    const width = window.innerWidth;
    const height = window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, width < 640 ? 9.4 : 7.3);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const startPos = generateStartPositions(PARTICLE_COUNT);
    const brainPos = generateBrainPositions(PARTICLE_COUNT);
    const currentPos = new Float32Array(startPos);

    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const paper = new THREE.Color('#F4F4F2');
    const teal = new THREE.Color('#14B8A6');
    const cyan = new THREE.Color('#5EEAD4');
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const c = i % 5 === 0 ? cyan : i % 3 === 0 ? teal : paper;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const pointTexture = createSoftPointTexture();
    const pGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(currentPos, 3);
    pGeo.setAttribute('position', posAttr);
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pMat = new THREE.PointsMaterial({
      size: 0.085,
      map: pointTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const group = new THREE.Group();
    const points = new THREE.Points(pGeo, pMat);
    group.add(points);

    const wGeo = buildWireframe(brainPos);
    const wMat = new THREE.LineBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const wireframe = new THREE.LineSegments(wGeo, wMat);
    group.add(wireframe);

    // Precision calibrated orbital rings around the cortex
    const ringGeo1 = new THREE.TorusGeometry(2.65, 0.006, 8, 128);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 2.25;
    group.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(3.15, 0.005, 8, 128);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0xf4f4f2,
      transparent: true,
      opacity: 0,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = Math.PI / 1.75;
    ring2.rotation.y = Math.PI / 6;
    group.add(ring2);

    scene.add(group);

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.position.z = w < 640 ? 9.4 : 7.3;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let reportedPhase: 1 | 2 | 3 = 1;
    let lastPct = 0;
    let curtainTriggered = false;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const pct = Math.min(100, Math.round((elapsed / 2.65) * 100));
      if (pct !== lastPct) {
        lastPct = pct;
        setProgress(pct);
      }

      const arr = posAttr.array as Float32Array;

      if (elapsed < 1.35) {
        // Act 1: High-velocity particle assembly into 3D cerebral cortex
        const p = easeOutExpo(elapsed / 1.35);
        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
          arr[i] = startPos[i] + (brainPos[i] - startPos[i]) * p;
        }
        wMat.opacity = Math.max(0, (p - 0.35) * 0.42);
        ringMat1.opacity = Math.max(0, (p - 0.25) * 0.38);
        ringMat2.opacity = Math.max(0, (p - 0.4) * 0.16);
        pMat.opacity = 0.95;

        // Subtle camera dolly-in
        const baseZ = window.innerWidth < 640 ? 9.4 : 7.3;
        camera.position.z = baseZ + (1 - p) * 1.6;

        group.rotation.y = elapsed * 0.72;
        group.rotation.x = 0.16;
        ring1.rotation.z = elapsed * 0.55;
        ring2.rotation.z = -elapsed * 0.35;
      } else if (elapsed < 2.65) {
        // Act 2: Precision calibration pulse & collapse into PsyMetric emblem
        if (reportedPhase !== 2) {
          reportedPhase = 2;
          setPhase(2);
        }
        const m = easeInOutQuart((elapsed - 1.35) / 0.95);
        const shock = 1 + Math.sin(Math.min(1, (elapsed - 1.35) / 0.35) * Math.PI) * 0.08;
        const shrink = Math.max(0.02, (1 - m * 0.96) * shock);

        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
          arr[i] = brainPos[i] * shrink;
        }

        wMat.opacity = Math.max(0, 0.28 * (1 - m * 1.45));
        ringMat1.opacity = Math.max(0, 0.32 * (1 - m * 1.25));
        ringMat2.opacity = Math.max(0, 0.14 * (1 - m * 1.25));
        ring1.scale.setScalar(1 + m * 0.55);
        ring2.scale.setScalar(1 + m * 0.85);
        pMat.opacity = Math.max(0, 0.95 * (1 - m * 1.12));

        group.rotation.y = 1.35 * 0.72 + (elapsed - 1.35) * 1.35;
      } else {
        // Act 3: Physics curtain lift
        if (reportedPhase !== 3) {
          reportedPhase = 3;
          setPhase(3);
        }
        if (!curtainTriggered) {
          curtainTriggered = true;
          setCurtainUp(true);
        }
        wMat.opacity = 0;
        pMat.opacity = 0;
        ringMat1.opacity = 0;
        ringMat2.opacity = 0;
      }

      if (elapsed >= TOTAL_DURATION) {
        finishIntro();
        return;
      }

      posAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      pointTexture.dispose();
      pGeo.dispose();
      pMat.dispose();
      wGeo.dispose();
      wMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#090A0C] text-[#F5F5F3] overflow-hidden lab-grid-dark transition-transform duration-[850ms] ease-[cubic-bezier(0.76,0,0.24,1)] ${
        curtainUp ? '-translate-y-full' : 'translate-y-0'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Intro 3D PsyMetric"
    >
      {/* Radial depth vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(20,184,166,0.12) 0%, rgba(9,10,12,0.4) 48%, rgba(9,10,12,0.96) 100%)',
        }}
      />

      {/* Three.js WebGL Layer */}
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {/* Act 2 Horizontal Laser Calibration Sweep */}
      {phase >= 2 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#14B8A6] to-transparent shadow-[0_0_24px_rgba(20,184,166,0.9)] animate-scan-sweep z-20"
        />
      )}

      {/* Architectural Corner Telemetry Frames */}
      <div className="pointer-events-none absolute top-6 left-6 z-20 flex items-center gap-3 font-mono-num text-[10px] tracking-[0.18em] uppercase text-[#A1A1AA]">
        <span className="relative flex h-2 w-2">
          <span className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#14B8A6] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#14B8A6]" />
        </span>
        <span>
          {phase === 1
            ? '01 / TOPOLOGI KORTEKS 3D'
            : phase === 2
              ? '02 / KALIBRASI ENGINE LOKAL'
              : '03 / MEMBUKA RUANG'}
        </span>
      </div>

      <div className="pointer-events-none absolute top-6 right-6 z-20 hidden sm:flex items-center gap-4 font-mono-num text-[10px] tracking-[0.16em] uppercase text-[#71717A]">
        <span>CLIENT-SIDE WEBGPU/WEBGL</span>
        <span className="text-[#14B8A6]">{String(progress).padStart(3, '0')}%</span>
      </div>

      {/* Act 2 Centered Brand Identity Reveal */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-6 pointer-events-none">
        <div
          className={`flex flex-col items-center text-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            phase >= 2
              ? 'opacity-100 scale-100 translate-y-0'
              : 'opacity-0 scale-95 translate-y-4'
          }`}
        >
          <div className="p-2 rounded-2xl border border-white/10 bg-[#111318]/80 shadow-[0_0_50px_rgba(20,184,166,0.2)]">
            <PsyMetricLogo variant="dark" size={52} showWordmark={false} />
          </div>

          <h1 className="font-display font-bold text-5xl sm:text-6xl tracking-[-0.04em] text-[#F5F5F3] mt-6">
            Psy<span className="text-[#14B8A6]">Metric</span>
          </h1>

          <p className="font-mono-num text-[11px] tracking-[0.26em] uppercase text-[#A1A1AA] mt-3">
            PSYCHOMETRICS &amp; STATISTICAL INSTRUMENT
          </p>

          <div className="mt-6 flex items-center gap-4 px-4 py-1.5 rounded-full border border-white/10 bg-white/[0.03] font-mono-num text-[10px] tracking-[0.14em] text-[#D4D4D8]">
            <span>α · CRONBACH</span>
            <span className="text-[#14B8A6]">•</span>
            <span>IQR · TUKEY</span>
            <span className="text-[#14B8A6]">•</span>
            <span>APA 7TH</span>
          </div>
        </div>
      </div>

      {/* Bottom Telemetry Bar + Accessible Skip Button */}
      <div className="absolute bottom-6 inset-x-6 z-20 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 font-mono-num text-[10px] tracking-[0.14em] text-[#71717A]">
          <span className="hidden sm:inline">ZERO SERVER UPLOAD</span>
          <div className="w-28 sm:w-44 h-[2px] bg-[#23262F] overflow-hidden rounded-full">
            <div
              className="h-full bg-[#14B8A6] transition-all duration-100"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={finishIntro}
          className="px-4 py-2 rounded-full font-mono-num text-[11px] tracking-[0.08em] text-[#D4D4D8] border border-white/15 bg-[#111318]/90 hover:border-[#14B8A6] hover:text-white transition-colors cursor-pointer min-h-[36px]"
        >
          Lewati [ESC]
        </button>
      </div>
    </div>
  );
}
