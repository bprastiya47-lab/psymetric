import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { PsyMetricLogo } from './PsyMetricLogo';

interface SiteIntroProps {
  onComplete: () => void;
}

const PARTICLE_COUNT = 2600;
const GLYPHS = ['r', 'α', 'p', 'μ', 'σ', 'R²', 'df', 'SD'];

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
    const radius = 6.5 + rand() * 5.0;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }

  return positions;
}

function buildWireframe(brainPos: Float32Array, sampleNodes = 320): THREE.BufferGeometry {
  const stride = Math.max(1, Math.floor(PARTICLE_COUNT / sampleNodes));
  const nodes: THREE.Vector3[] = [];
  for (let i = 0; i < PARTICLE_COUNT && nodes.length < sampleNodes; i += stride) {
    nodes.push(
      new THREE.Vector3(brainPos[i * 3], brainPos[i * 3 + 1], brainPos[i * 3 + 2])
    );
  }

  const linePositions: number[] = [];
  const maxDistSq = 0.44 * 0.44;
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

function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/**
 * Full-screen 3.6-second Three.js + Brand Reveal intro overlay.
 * Phase 1 (0.0s–1.4s): Statistical glyph stream + particles converge into 3D cerebral cortex.
 * Phase 2 (1.4s–2.6s): 3D cortex condenses cleanly into the official PsyMetric logo & wordmark.
 * Phase 3 (2.6s–3.6s): Smooth upward curtain slide revealing the Landing Page.
 */
export function SiteIntro({ onComplete }: SiteIntroProps) {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);

  const [phase, setPhase] = useState<1 | 2 | 3>(1);
  const [curtainUp, setCurtainUp] = useState(false);

  const finishIntro = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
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
    camera.position.set(0, 0, width < 640 ? 9.0 : 7.4);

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
    const slate = new THREE.Color('#E4E4E7');
    const teal = new THREE.Color('#14B8A6');
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const c = i % 3 === 0 ? teal : slate;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const pGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(currentPos, 3);
    pGeo.setAttribute('position', posAttr);
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pMat = new THREE.PointsMaterial({
      size: 0.045,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      sizeAttenuation: true,
      depthWrite: false,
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

    scene.add(group);

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.position.z = w < 640 ? 9.0 : 7.4;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let reportedPhase: 1 | 2 | 3 = 1;
    let curtainTriggered = false;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      const arr = posAttr.array as Float32Array;

      if (elapsed < 1.4) {
        // Phase 1: Converge from outer coordinates into 3D cerebral cortex
        const p = easeOutExpo(elapsed / 1.4);
        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
          arr[i] = startPos[i] + (brainPos[i] - startPos[i]) * p;
        }
        wMat.opacity = Math.max(0, (p - 0.45) * 0.48);
        pMat.opacity = 0.92;
        group.rotation.y = elapsed * 0.65;
        group.rotation.x = 0.14;
      } else if (elapsed < 2.6) {
        // Phase 2: Condense cortex cleanly into brand mark reveal (no overlap!)
        if (reportedPhase !== 2) {
          reportedPhase = 2;
          setPhase(2);
        }
        const m = easeInOutCubic((elapsed - 1.4) / 0.85);
        const shrink = Math.max(0.04, 1 - m * 0.94);
        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
          arr[i] = brainPos[i] * shrink;
        }
        wMat.opacity = Math.max(0, 0.26 * (1 - m * 1.4));
        pMat.opacity = Math.max(0, 0.92 * (1 - m * 1.15));
        group.rotation.y = 1.4 * 0.65 + (elapsed - 1.4) * 1.1;
      } else {
        // Phase 3: Curtain slide-up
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
      }

      if (elapsed >= 3.6) {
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
      pGeo.dispose();
      pMat.dispose();
      wGeo.dispose();
      wMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#0B0C0E] text-[#F4F4F2] overflow-hidden transition-transform duration-700 ease-in-out ${
        curtainUp ? '-translate-y-full' : 'translate-y-0'
      }`}
      aria-label="Intro 3D PsyMetric"
    >
      {/* Three.js Canvas Layer */}
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {/* Phase 1 Subtle Floating Statistical Coordinate Glyphs */}
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
          phase === 1 ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {GLYPHS.map((glyph, idx) => {
          const positions = [
            'top-[18%] left-[14%]',
            'top-[24%] right-[16%]',
            'bottom-[26%] left-[18%]',
            'bottom-[22%] right-[20%]',
            'top-[44%] left-[10%]',
            'top-[48%] right-[11%]',
            'top-[14%] left-[48%]',
            'bottom-[16%] left-[46%]',
          ];
          return (
            <span
              key={glyph}
              className={`absolute ${positions[idx]} font-mono-num text-xs text-[#14B8A6]/70 tracking-widest`}
            >
              {glyph}
            </span>
          );
        })}
      </div>

      {/* Phase 2 Clean Centered Official Brand Reveal (Zero Overlapping Text) */}
      <div className="relative z-10 w-full h-full flex flex-col items-center justify-center px-6 pointer-events-none">
        <div
          className={`flex flex-col items-center text-center transition-all duration-500 ${
            phase >= 2 ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
        >
          <PsyMetricLogo variant="dark" size={52} showWordmark={false} />
          <h1 className="font-display font-bold text-4xl sm:text-5xl tracking-[-0.03em] text-[#F4F4F2] mt-5">
            Psy<span className="text-[#14B8A6]">Metric</span>
          </h1>
          <p className="font-mono-num text-[11px] tracking-[0.22em] uppercase text-[#A1A1AA] mt-2.5">
            PSYCHOMETRICS &amp; STATISTICAL COMPUTATION
          </p>
        </div>
      </div>

      {/* Top-Left Minimal Phase Telemetry */}
      <div className="absolute top-6 left-6 z-20 flex items-center gap-2.5 font-mono-num text-[10px] tracking-[0.16em] uppercase text-[#71717A]">
        <span className="w-1.5 h-1.5 bg-[#14B8A6]" />
        <span>
          {phase === 1
            ? '01 / TOPOLOGI KORTEKS'
            : phase === 2
              ? '02 / IDENTITAS PSYMETRIC'
              : '03 / MEMBUKA RUANG'}
        </span>
      </div>

      {/* Bottom-Right Skip Control */}
      <button
        type="button"
        onClick={finishIntro}
        className="absolute bottom-6 right-6 z-20 px-3 py-1.5 font-mono-num text-[11px] tracking-[0.08em] text-[#A1A1AA] border border-[#27272A] bg-[#111214] hover:border-[#14B8A6] hover:text-white transition-colors cursor-pointer"
      >
        Lewati [ESC]
      </button>
    </div>
  );
}
