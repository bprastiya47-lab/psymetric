import { useEffect, useRef } from 'react';
import * as THREE from 'three';

const PARTICLE_COUNT = 2800;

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

    // Taper frontal lobe slightly
    if (z > 0) {
      x *= 1 - 0.1 * (z / 2.1);
    }

    // Subtle temporal lobe bulge
    const temporalMask = Math.exp(
      -Math.pow((y + 0.45) * 1.8, 2) - Math.pow((z - 0.1) * 1.1, 2)
    );
    x += hemisphere * 0.24 * temporalMask;
    y -= 0.14 * temporalMask;

    // Cortical gyri/sulci micro-folds
    const fold =
      0.065 * Math.sin(x * 4.8 + z * 3.2) * Math.cos(y * 4.5 - z * 2.6) +
      0.035 * Math.cos(x * 8.1 - y * 6.4);
    const rScale = 1 + fold;

    positions[i * 3] = x * rScale * 1.06;
    positions[i * 3 + 1] = y * rScale * 1.02;
    positions[i * 3 + 2] = z * rScale * 1.04;
  }

  return positions;
}

/**
 * Generates initial dispersed particle positions for the smooth opening convergence.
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
    const radius = 4.8 + rand() * 3.2;

    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi);
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }

  return positions;
}

/**
 * Builds fine hairline cortical wireframe edges between nearby brain surface nodes.
 */
function buildCorticalWireframeGeometry(
  brainPos: Float32Array,
  sampleNodes = 340
): THREE.BufferGeometry {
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

/**
 * Strictly bounded 3D Cerebral Cortex Point-Cloud + Hairline Wireframe canvas.
 * Designed for the right-hand Hero column with zero overlap over copy.
 */
export function HeroBrain3D() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initWidth = container.clientWidth || 520;
    const initHeight = container.clientHeight || 440;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0A0B0D');

    const camera = new THREE.PerspectiveCamera(40, initWidth / initHeight, 0.1, 100);
    camera.position.set(0, 0.05, 6.9);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initWidth, initHeight);
    container.appendChild(renderer.domElement);

    const startPos = generateStartPositions(PARTICLE_COUNT);
    const brainPos = generateBrainPositions(PARTICLE_COUNT);
    const currentPos = new Float32Array(startPos);

    // Scientific dual-tone palette (#E2E8F0 slate & #14B8A6 clinical teal)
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

    // Subtle cursor parallax relative to canvas container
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
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.position.z = w < 420 ? 7.6 : 6.7;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => {
      updateSize();
    });
    resizeObserver.observe(container);
    updateSize();

    let rafId = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    const CONVERGE_DURATION = 1.6;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      pointer.x += (pointer.targetX - pointer.x) * 0.05;
      pointer.y += (pointer.targetY - pointer.y) * 0.05;

      const posArr = posAttr.array as Float32Array;

      if (elapsed < CONVERGE_DURATION) {
        const p = easeOutExpo(elapsed / CONVERGE_DURATION);
        for (let i = 0; i < PARTICLE_COUNT * 3; i++) {
          posArr[i] = startPos[i] + (brainPos[i] - startPos[i]) * p;
        }
        wireframeMaterial.opacity = Math.max(0, (p - 0.5) * 0.46);
      } else {
        const idleT = elapsed - CONVERGE_DURATION;
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const idx = i * 3;
          const pulse = 1 + 0.009 * Math.sin(idleT * 2.1 + i * 0.025);
          posArr[idx] = brainPos[idx] * pulse;
          posArr[idx + 1] = brainPos[idx + 1] * pulse;
          posArr[idx + 2] = brainPos[idx + 2] * pulse;
        }
        wireframeMaterial.opacity = 0.24;
      }

      // Gentle continuous axial rotation + responsive mouse parallax
      group.rotation.y = elapsed * 0.28 + pointer.x * 0.38;
      group.rotation.x = 0.14 + pointer.y * 0.22;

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

  return (
    <div className="relative w-full h-[340px] sm:h-[420px] lg:h-[480px] bg-[#0A0B0D] border border-[#1E293B] overflow-hidden">
      {/* WebGL Canvas */}
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label="Visualisasi 3D topologi korteks otak PsyMetric"
      />

      {/* Minimal Laboratory Telemetry Overlay */}
      <div className="pointer-events-none absolute top-3.5 left-4 right-4 flex items-center justify-between">
        <span className="inline-flex items-center gap-2 font-mono-num text-[10px] tracking-[0.14em] uppercase text-[#94A3B8]">
          <span className="w-1.5 h-1.5 bg-[#14B8A6]" />
          TOPOLOGI KORTEKS 3D
        </span>
        <span className="font-mono-num text-[10px] tracking-[0.12em] uppercase text-[#64748B]">
          2,800 NODES · WEBGL
        </span>
      </div>

      <div className="pointer-events-none absolute bottom-3.5 left-4 right-4 flex items-center justify-between border-t border-white/10 pt-2.5">
        <span className="font-mono-num text-[10px] text-[#64748B]">
          INTERAKSI: GERAKKAN KURSOR UNTUK ROTASI
        </span>
        <span className="font-mono-num text-[10px] text-[#14B8A6]">
          60 FPS
        </span>
      </div>
    </div>
  );
}
