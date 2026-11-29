import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type ManifoldMode = 'cortex' | 'gaussian' | 'lattice';

interface HeroBrain3DProps {
  /** Normalized hero scroll progress (0 = top of page, 1 = scrolled past hero) */
  scrollRatioRef: React.MutableRefObject<number>;
}

const PARTICLE_COUNT = 3400;

function createPointSprite(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.85)');
    grad.addColorStop(0.72, 'rgba(255, 255, 255, 0.18)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** 1. Bilateral 3D Cerebral Cortex coordinates */
function generateCortexPositions(count: number): Float32Array {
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
    let x = sinPhi * cosTheta * 1.16 * shell;
    let y = cosPhi * 1.32 * shell;
    let z = sinPhi * sinTheta * 1.92 * shell;

    const medialSign = hemisphere * x < 0 ? 0.23 : 1.0;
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
      0.068 * Math.sin(x * 4.8 + z * 3.2) * Math.cos(y * 4.5 - z * 2.6) +
      0.036 * Math.cos(x * 8.1 - y * 6.4);
    const rScale = 1 + fold;

    positions[i * 3] = x * rScale * 1.02;
    positions[i * 3 + 1] = y * rScale * 0.98;
    positions[i * 3 + 2] = z * rScale * 1.0;
  }

  return positions;
}

/** 2. 3D Bivariate Gaussian Normal Distribution Surface (IQR & Outlier tails) */
function generateGaussianPositions(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  const gridSide = Math.ceil(Math.sqrt(count));
  let idx = 0;

  for (let gx = 0; gx < gridSide && idx < count; gx++) {
    for (let gz = 0; gz < gridSide && idx < count; gz++) {
      const nx = (gx / (gridSide - 1) - 0.5) * 4.8;
      const nz = (gz / (gridSide - 1) - 0.5) * 4.8;
      const rSq = nx * nx + nz * nz;
      const bell = 2.45 * Math.exp(-rSq / 2.1) - 0.95;

      positions[idx * 3] = nx;
      positions[idx * 3 + 1] = bell;
      positions[idx * 3 + 2] = nz;
      idx++;
    }
  }
  return positions;
}

/** 3. 3D Latent Psychometric Factor Cluster Lattice (3 orthogonal constructs + eigenvectors) */
function generateLatticePositions(count: number): Float32Array {
  const positions = new Float32Array(count * 3);
  let seed = 5503;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const centers = [
    [-1.45, 0.55, 0.45],
    [1.4, -0.45, 0.65],
    [0.05, 0.15, -1.45],
  ];

  for (let i = 0; i < count; i++) {
    if (i < 420) {
      // Three orthogonal factor axes
      const axis = i % 3;
      const t = ((i / 420) - 0.5) * 4.8;
      positions[i * 3] = axis === 0 ? t : (rand() - 0.5) * 0.04;
      positions[i * 3 + 1] = axis === 1 ? t : (rand() - 0.5) * 0.04;
      positions[i * 3 + 2] = axis === 2 ? t : (rand() - 0.5) * 0.04;
    } else {
      const c = centers[i % 3];
      const u = rand() * Math.PI * 2;
      const v = Math.acos(2 * rand() - 1);
      const r = 0.2 + Math.pow(rand(), 0.65) * 1.15;
      positions[i * 3] = c[0] + r * Math.sin(v) * Math.cos(u);
      positions[i * 3 + 1] = c[1] + r * Math.cos(v);
      positions[i * 3 + 2] = c[2] + r * Math.sin(v) * Math.sin(u);
    }
  }

  return positions;
}

function buildCorticalWireframe(brainPos: Float32Array, sampleNodes = 360): THREE.BufferGeometry {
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

const MODE_META: Record<ManifoldMode, { code: string; label: string; formula: string }> = {
  cortex: {
    code: '01',
    label: 'Korteks',
    formula: 'TOPOLOGI KORTEKS · 3.400 NODUS',
  },
  gaussian: {
    code: '02',
    label: 'Gaussian',
    formula: 'f(x,y) = A·exp(−(x²+y²)/2σ²) · IQR',
  },
  lattice: {
    code: '03',
    label: 'Laten',
    formula: 'MATRIKS FAKTOR LATEN · α = .842',
  },
};

/**
 * Interactive, scroll-responsive 3D WebGL Psychometric Manifold for the Landing Page Hero.
 * Smoothly morphs between Cerebral Cortex, 3D Gaussian Normal Surface, and Latent Factor Lattice.
 */
export function HeroBrain3D({ scrollRatioRef }: HeroBrain3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<ManifoldMode>('cortex');
  const [activeMode, setActiveMode] = useState<ManifoldMode>('cortex');

  const handleSelectMode = (mode: ManifoldMode) => {
    modeRef.current = mode;
    setActiveMode(mode);
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const initW = container.clientWidth || 560;
    const initH = container.clientHeight || 480;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 100);
    camera.position.set(0, 0.25, 7.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    container.appendChild(renderer.domElement);

    const cortexPos = generateCortexPositions(PARTICLE_COUNT);
    const gaussianPos = generateGaussianPositions(PARTICLE_COUNT);
    const latticePos = generateLatticePositions(PARTICLE_COUNT);
    const currentPos = new Float32Array(cortexPos);

    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const colorPaper = new THREE.Color('#F5F5F3');
    const colorTeal = new THREE.Color('#14B8A6');
    const colorCyan = new THREE.Color('#5EEAD4');
    const colorAlert = new THREE.Color('#F87171');

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      let c = colorPaper;
      if (i % 19 === 0) {
        c = colorAlert; // subtle outlier/accent telemetry points
      } else if (i % 5 === 0) {
        c = colorCyan;
      } else if (i % 2 === 0) {
        c = colorTeal;
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const sprite = createPointSprite();
    const pGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(currentPos, 3);
    pGeo.setAttribute('position', posAttr);
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const pMat = new THREE.PointsMaterial({
      size: 0.082,
      map: sprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.94,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const group = new THREE.Group();
    const points = new THREE.Points(pGeo, pMat);
    group.add(points);

    const wGeo = buildCorticalWireframe(cortexPos);
    const wMat = new THREE.LineBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const wireframe = new THREE.LineSegments(wGeo, wMat);
    group.add(wireframe);

    // Calibrated equatorial telemetry ring
    const ringGeo = new THREE.TorusGeometry(2.72, 0.005, 8, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x14b8a6,
      transparent: true,
      opacity: 0.28,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.2;
    group.add(ring);

    scene.add(group);

    const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      pointer.targetX = Math.max(-1, Math.min(1, nx));
      pointer.targetY = Math.max(-1, Math.min(1, ny));
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const updateSize = () => {
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 480;
      const aspect = w / Math.max(1, h);
      camera.aspect = aspect;
      camera.position.z = w < 520 ? 8.8 : 7.4;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);
    updateSize();

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothScroll = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!reducedMotion) {
        elapsed += dt;
      }

      // Smoothly damp pointer & scroll ratio
      pointer.x += (pointer.targetX - pointer.x) * 0.06;
      pointer.y += (pointer.targetY - pointer.y) * 0.06;
      smoothScroll += (scrollRatioRef.current - smoothScroll) * 0.08;

      const mode = modeRef.current;
      const target =
        mode === 'cortex' ? cortexPos : mode === 'gaussian' ? gaussianPos : latticePos;

      const arr = posAttr.array as Float32Array;
      const lerpFactor = reducedMotion ? 1 : Math.min(1, dt * 5.2);

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const idx = i * 3;
        const breathe = reducedMotion
          ? 0
          : Math.sin(elapsed * 1.45 + i * 0.015) * 0.018;
        arr[idx] += (target[idx] - arr[idx]) * lerpFactor;
        arr[idx + 1] += (target[idx + 1] + breathe - arr[idx + 1]) * lerpFactor;
        arr[idx + 2] += (target[idx + 2] - arr[idx + 2]) * lerpFactor;
      }

      // Wireframe fades cleanly in only for cortex mode
      const targetWireOpacity = mode === 'cortex' ? 0.24 : 0;
      wMat.opacity += (targetWireOpacity - wMat.opacity) * 0.08;

      // Scroll-linked camera & rotation choreography
      const targetRotX =
        (mode === 'gaussian' ? 0.42 : 0.16) + pointer.y * 0.18 + smoothScroll * 0.35;
      group.rotation.x += (targetRotX - group.rotation.x) * 0.08;
      group.rotation.y =
        (reducedMotion ? 0.4 : elapsed * 0.24) + pointer.x * 0.32 + smoothScroll * 1.15;

      // Subtle scroll zoom & vertical parallax
      const baseZ = (container.clientWidth || 560) < 520 ? 8.8 : 7.4;
      camera.position.z = baseZ - smoothScroll * 0.85;
      camera.position.y = 0.22 - smoothScroll * 0.45;

      ring.rotation.z = elapsed * 0.2;
      ringMat.opacity = mode === 'gaussian' ? 0.14 : 0.28;

      posAttr.needsUpdate = true;
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      sprite.dispose();
      pGeo.dispose();
      pMat.dispose();
      wGeo.dispose();
      wMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [scrollRatioRef]);

  return (
    <div className="relative w-full flex flex-col">
      {/* Radial subtle laboratory backlight behind 3D canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(20,184,166,0.14) 0%, rgba(9,10,12,0) 68%)',
        }}
      />

      {/* Borderless WebGL Viewport */}
      <div
        ref={containerRef}
        className="relative w-full h-[340px] sm:h-[440px] lg:h-[520px]"
        role="img"
        aria-label={`Visualisasi 3D interaktif mode ${MODE_META[activeMode].label}`}
      />

      {/* Precision Mode Selector Strip */}
      <div className="relative z-10 mt-2 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
        <div className="inline-flex items-center gap-2 font-mono-num text-[10px] tracking-[0.14em] uppercase text-[#A1A1AA]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#14B8A6]" />
          <span>{MODE_META[activeMode].formula}</span>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-full bg-white/[0.04] border border-white/10"
          role="tablist"
          aria-label="Pilih model 3D psikometri"
        >
          {(Object.keys(MODE_META) as ManifoldMode[]).map((mode) => {
            const meta = MODE_META[mode];
            const selected = activeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => handleSelectMode(mode)}
                className={`px-3 py-1.5 rounded-full font-mono-num text-[11px] transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#14B8A6] text-[#090A0C] font-semibold'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {meta.code} {meta.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
