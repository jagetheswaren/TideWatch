/**
 * WorldScene — the 3D beach world (Three.js / React Three Fiber).
 * Wraps R3F hooks safely inside <Canvas>, drives the authoritative simulation
 * tick each frame, renders procedural beach/ocean/tower/palms/weather/characters,
 * and falls back gracefully if WebGL is unavailable.
 */

import React, { Component, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorldStore } from '../simulation/useWorldStore';
import type { WeatherType } from '@tidewatch/shared-types';

const SAND_COLOR = 0xe8d8a6;
const WATER_DAY = new THREE.Color(0x0ea5c6);
const WATER_STORM = new THREE.Color(0x164e63);
const WATER_NIGHT = new THREE.Color(0x0b1a2a);
const SKY_DAWN = new THREE.Color(0xff9a76);
const SKY_DAY = new THREE.Color(0x87ceeb);
const SKY_SUNSET = new THREE.Color(0xff7e5f);
const SKY_NIGHT = new THREE.Color(0x0b1120);
const SKY_STORM = new THREE.Color(0x334155);

function computeSkyColor(timeOfDay: number, weather: WeatherType): THREE.Color {
  const t = ((timeOfDay % 24) + 24) % 24;
  let color: THREE.Color;
  if (t < 5 || t >= 20) {
    color = SKY_NIGHT.clone();
  } else if (t < 7) {
    color = SKY_NIGHT.clone().lerp(SKY_DAWN, (t - 5) / 2);
  } else if (t < 9) {
    color = SKY_DAWN.clone().lerp(SKY_DAY, (t - 7) / 2);
  } else if (t < 17) {
    color = SKY_DAY.clone();
  } else if (t < 18.5) {
    color = SKY_DAY.clone().lerp(SKY_SUNSET, (t - 17) / 1.5);
  } else {
    color = SKY_SUNSET.clone().lerp(SKY_NIGHT, (t - 18.5) / 1.5);
  }
  if (weather === 'storm') return color.lerp(SKY_STORM, 0.72);
  if (weather === 'rain') return color.lerp(SKY_STORM, 0.45);
  if (weather === 'cloudy') return color.lerp(new THREE.Color(0x94a3b8), 0.35);
  return color;
}

function Ocean({
  waveHeight,
  waveFrequency,
  color
}: {
  waveHeight: number;
  waveFrequency: number;
  color: THREE.Color;
}) {
  const meshRef = useRef<THREE.Mesh>(null!);
  const timeRef = useRef(0);

  useFrame((_state, dt) => {
    timeRef.current += Math.min(dt, 0.1);
    const mesh = meshRef.current;
    if (!mesh) return;
    const geometry = mesh.geometry as THREE.PlaneGeometry;
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const t = timeRef.current;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i);
      // After -PI/2 X-rotation, local y = -48 maps to world z = -4 (shoreline) and +48 to deep ocean
      const shoreDist = Math.max(0, ly + 48);
      const shoreFactor = Math.min(1, shoreDist / 16);
      // Plane is rotated -PI/2 on X, so local Z maps to world +Y (wave height)
      const h =
        (Math.sin(t * waveFrequency * 1.4 + lx * 0.22) * waveHeight * 0.4 +
          Math.cos(t * waveFrequency * 1.1 + ly * 0.25) * waveHeight * 0.28 +
          Math.sin(t * waveFrequency * 1.9 + (lx + ly) * 0.14) * waveHeight * 0.16) *
        shoreFactor;
      pos.setZ(i, h);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  });

  return (
    <mesh ref={meshRef} rotation-x={-Math.PI / 2} position={[0, 0.0, -52]} receiveShadow>
      <planeGeometry args={[220, 96, 56, 40]} />
      <meshStandardMaterial color={color} transparent opacity={0.88} roughness={0.28} metalness={0.1} />
    </mesh>
  );
}

function BeachSand() {
  return (
    <group>
      {/* Main dry beach behind the shoreline */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.35, 36]} receiveShadow>
        <planeGeometry args={[220, 88]} />
        <meshStandardMaterial color={SAND_COLOR} roughness={0.96} />
      </mesh>
      {/* Sloped shoreline into shallow water (prevents z-fighting with ocean plane) */}
      <mesh rotation-x={-Math.PI / 2 + 0.08} position={[0, -0.05, -10]} receiveShadow>
        <planeGeometry args={[220, 14]} />
        <meshStandardMaterial color={0xd9c38f} roughness={0.9} />
      </mesh>
      {/* Deep seabed */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -3.5, -52]}>
        <planeGeometry args={[220, 96]} />
        <meshStandardMaterial color={0x134e5e} roughness={1} />
      </mesh>
    </group>
  );
}

function ShoreFoam({ waveFrequency }: { waveFrequency: number }) {
  const ref = useRef<THREE.Mesh>(null!);
  const tRef = useRef(0);
  useFrame((_s, dt) => {
    tRef.current += Math.min(dt, 0.1);
    if (ref.current) {
      ref.current.position.z = -4.5 + Math.sin(tRef.current * waveFrequency * 1.4) * 1.2;
      (ref.current.material as THREE.MeshBasicMaterial).opacity =
        0.38 + Math.sin(tRef.current * waveFrequency * 1.4) * 0.15;
    }
  });
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} position={[0, 0.08, -4.5]}>
      <planeGeometry args={[220, 2.2]} />
      <meshBasicMaterial color={0xf0f9ff} transparent opacity={0.45} />
    </mesh>
  );
}

function LifeguardTower() {
  return (
    <group position={[-12, 0.35, 8]}>
      {/* Stilts */}
      {[-2.2, 2.2].map((sx) =>
        [-2.2, 2.2].map((sz) => (
          <mesh key={`${sx}-${sz}`} position={[sx, 2, sz]} castShadow>
            <boxGeometry args={[0.38, 4, 0.38]} />
            <meshStandardMaterial color={0x8d5b32} />
          </mesh>
        ))
      )}
      {/* Deck */}
      <mesh position={[0, 4.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 0.35, 6.2]} />
        <meshStandardMaterial color={0xc08a5b} />
      </mesh>
      {/* Cabin */}
      <mesh position={[0, 5.8, 0.3]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 3, 4.4]} />
        <meshStandardMaterial color={0xf8fafc} />
      </mesh>
      {/* Red rescue stripe */}
      <mesh position={[0, 5.2, -1.92]}>
        <boxGeometry args={[4.2, 0.45, 0.1]} />
        <meshStandardMaterial color={0xef4444} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, 7.6, 0.3]} castShadow>
        <boxGeometry args={[6.6, 0.45, 6.6]} />
        <meshStandardMaterial color={0xea580c} />
      </mesh>
      {/* Beacon lamp */}
      <mesh position={[0, 8.2, -1.5]}>
        <sphereGeometry args={[0.5, 16, 16]} />
        <meshStandardMaterial color={0xfde047} emissive={0xfacc15} emissiveIntensity={1.6} />
      </mesh>
    </group>
  );
}

function PalmTree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 3.2, 0]} rotation-z={0.08} castShadow>
        <cylinderGeometry args={[0.22, 0.42, 6.4, 8]} />
        <meshStandardMaterial color={0x78502e} roughness={0.95} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * 1.4 - 0.25, 6.1, Math.sin(angle) * 1.4]}
            rotation={[0.35 * Math.sin(angle), -angle, -0.35 * Math.cos(angle)]}
            castShadow
          >
            <boxGeometry args={[3, 0.12, 0.65]} />
            <meshStandardMaterial color={0x15803d} roughness={0.8} />
          </mesh>
        );
      })}
    </group>
  );
}

function BeachUmbrella({ position, color }: { position: [number, number, number]; color: number }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.5, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 3, 8]} />
        <meshStandardMaterial color={0xe2e8f0} />
      </mesh>
      <mesh position={[0, 3, 0]} castShadow>
        <coneGeometry args={[2.1, 0.85, 8]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

function RescueBoard({ x, z }: { x: number; z: number }) {
  return (
    <group position={[x, 0.52, z]} rotation-y={0.4}>
      <mesh castShadow>
        <boxGeometry args={[1.1, 0.18, 3.0]} />
        <meshStandardMaterial color={0xef4444} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.9, 0.04, 1.2]} />
        <meshStandardMaterial color={0xfef08a} />
      </mesh>
    </group>
  );
}

function PlayerAvatar({ x, y, z }: { x: number; y: number; z: number }) {
  const groupRef = useRef<THREE.Group>(null!);
  useFrame(() => {
    if (!groupRef.current) return;
    groupRef.current.position.set(x, y, z);
  });
  return (
    <group ref={groupRef} position={[x, y, z]}>
      {/* Body */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <capsuleGeometry args={[0.42, 0.9, 8, 12]} />
        <meshStandardMaterial color={0xef4444} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.9, 0]} castShadow>
        <sphereGeometry args={[0.38, 16, 16]} />
        <meshStandardMaterial color={0xfde68a} />
      </mesh>
      {/* Rescue buoy pack */}
      <mesh position={[0, 0.95, 0.5]} castShadow>
        <boxGeometry args={[0.45, 0.85, 0.24]} />
        <meshStandardMaterial color={0xf97316} />
      </mesh>
      {/* Ground selection ring */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.08, 0]}>
        <ringGeometry args={[0.7, 0.95, 24]} />
        <meshBasicMaterial color={0x38bdf8} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

function SwimmerAvatar({
  x,
  y,
  z,
  npcState,
  selected
}: {
  x: number;
  y: number;
  z: number;
  npcState: string;
  selected: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null!);
  const bobRef = useRef(0);

  useFrame((_state, dt) => {
    bobRef.current += Math.min(dt, 0.1) * (npcState === 'struggling' ? 5 : 2);
    if (!groupRef.current) return;
    groupRef.current.position.set(x, y + Math.sin(bobRef.current) * 0.22 + 0.15, z);
  });

  const color = npcState === 'rescued' ? 0x22c55e : npcState === 'struggling' ? 0xef4444 : 0x38bdf8;
  return (
    <group ref={groupRef} position={[x, y, z]}>
      <mesh castShadow>
        <sphereGeometry args={[0.55, 16, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={npcState === 'struggling' ? 0x7f1d1d : 0x000000}
          emissiveIntensity={npcState === 'struggling' ? 0.9 : 0}
        />
      </mesh>
      {/* Life ring indicator */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.05, 0]}>
        <ringGeometry args={[npcState === 'rescued' ? 0.9 : 1.15, selected ? 1.7 : 1.45, 28]} />
        <meshBasicMaterial color={selected ? 0xfacc15 : color} transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
      {/* Tall marker beacon for struggling swimmers */}
      {npcState === 'struggling' && (
        <mesh position={[0, 3.2, 0]}>
          <coneGeometry args={[0.45, 1.1, 8]} />
          <meshBasicMaterial color={0xfacc15} />
        </mesh>
      )}
    </group>
  );
}

function RipCurrentZones() {
  const zones = useWorldStore((s) => s.worldState.ocean.rippleCurrentZones);
  return (
    <>
      {zones
        .filter((z) => z.active)
        .map((z) => (
          <mesh key={z.id} rotation-x={-Math.PI / 2} position={[z.x, 0.28, z.z]}>
            <ringGeometry args={[Math.max(1, z.radius - 1.2), z.radius, 36]} />
            <meshBasicMaterial color={0xf97316} transparent opacity={0.65} side={THREE.DoubleSide} />
          </mesh>
        ))}
    </>
  );
}

function FloatSplash() {
  const throwInfo = useWorldStore((s) => s.lastFloatThrow);
  if (!throwInfo || Date.now() - throwInfo.time > 2500) return null;
  return (
    <mesh rotation-x={-Math.PI / 2} position={[throwInfo.x, 0.4, throwInfo.z]}>
      <torusGeometry args={[1.1, 0.22, 10, 24]} />
      <meshStandardMaterial color={0xf97316} emissive={0xf97316} emissiveIntensity={0.6} />
    </mesh>
  );
}

function RainParticles({ weather, intensity }: { weather: WeatherType; intensity: number }) {
  const pointsRef = useRef<THREE.Points>(null!);
  const count = 420;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 100;
      arr[i * 3 + 1] = Math.random() * 35;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 100 - 15;
    }
    return arr;
  }, []);

  useFrame((_s, dt) => {
    if (weather !== 'rain' && weather !== 'storm') return;
    const pts = pointsRef.current;
    if (!pts) return;
    const attr = pts.geometry.attributes.position as THREE.BufferAttribute;
    const fallSpeed = 24 + intensity * 18;
    for (let i = 0; i < count; i++) {
      let y = attr.getY(i) - fallSpeed * Math.min(dt, 0.1);
      if (y < 0) y = 35;
      attr.setY(i, y);
    }
    attr.needsUpdate = true;
  });

  if (weather !== 'rain' && weather !== 'storm') return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial color={0xbae6fd} size={0.35} transparent opacity={0.45 + intensity * 0.4} />
    </points>
  );
}

function SceneContent() {
  const worldState = useWorldStore((s) => s.worldState);
  const npcs = useWorldStore((s) => s.npcs);
  const player = useWorldStore((s) => s.player);
  const selectedTargetId = useWorldStore((s) => s.selectedTargetId);
  const { camera } = useThree();
  const targetVec = useRef(new THREE.Vector3());
  const lookVec = useRef(new THREE.Vector3());
  const simAccumRef = useRef(0);

  useFrame((_state, dt) => {
    const safeDt = Math.min(dt, 0.1);
    simAccumRef.current += safeDt;
    // Throttle store tick to ~10 Hz to avoid 60 Hz React re-renders (per performance-audit skill)
    if (simAccumRef.current >= 0.1) {
      useWorldStore.getState().tick(simAccumRef.current);
      simAccumRef.current = 0;
    }

    const state = useWorldStore.getState();
    const p = state.player;
    if (!p) return;

    if (state.worldState.godMode) {
      targetVec.current.set(p.x + 24, 34, p.z + 42);
      lookVec.current.set(p.x, 0, p.z - 18);
    } else {
      targetVec.current.set(p.x, 9, p.z + 16);
      lookVec.current.set(p.x, 0.5, p.z - 8);
    }
    camera.position.lerp(targetVec.current, 0.08);
    camera.lookAt(lookVec.current);
  });

  const skyColor = computeSkyColor(worldState.timeOfDay, worldState.weather.type);
  const isNight = worldState.timeOfDay < 6 || worldState.timeOfDay >= 19.5;
  const waterColor = isNight
    ? WATER_NIGHT.clone()
    : worldState.weather.type === 'storm'
      ? WATER_STORM.clone()
      : WATER_DAY.clone();
  const sunAngle = ((worldState.timeOfDay - 6) / 12) * Math.PI;
  const lightIntensity = isNight
    ? 0.35
    : worldState.weather.type === 'storm'
      ? 0.45
      : worldState.weather.type === 'rain'
        ? 0.65
        : 1.15;

  return (
    <>
      <color attach="background" args={[skyColor.getHex()]} />
      <fog attach="fog" args={[skyColor.getHex(), 28, worldState.environment.visibility * 145 + 30]} />

      <ambientLight intensity={isNight ? 0.3 : 0.62} />
      <directionalLight
        position={[Math.cos(sunAngle) * 50, Math.max(8, Math.sin(sunAngle) * 50), 22]}
        intensity={lightIntensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <pointLight position={[-12, 8.8, 6.5]} color={0xfde047} intensity={isNight ? 3.0 : 0.8} distance={50} />

      <BeachSand />
      <Ocean
        waveHeight={worldState.ocean.waveHeight}
        waveFrequency={worldState.ocean.waveFrequency}
        color={waterColor}
      />
      <ShoreFoam waveFrequency={worldState.ocean.waveFrequency} />
      <RipCurrentZones />
      <FloatSplash />
      <LifeguardTower />
      <RescueBoard x={-5} z={3} />
      <PalmTree position={[-24, 0.35, 16]} scale={1.15} />
      <PalmTree position={[22, 0.35, 18]} scale={1.0} />
      <PalmTree position={[32, 0.35, 12]} scale={0.9} />
      <BeachUmbrella position={[10, 0.35, 10]} color={0x0ea5e9} />
      <BeachUmbrella position={[18, 0.35, 12]} color={0xf97316} />
      <RainParticles weather={worldState.weather.type} intensity={worldState.weather.intensity} />

      {player && <PlayerAvatar x={player.x} y={Math.max(0.25, player.z < -4 ? 0.25 : 0.45)} z={player.z} />}

      {npcs.map((npc) => (
        <SwimmerAvatar
          key={npc.id}
          x={npc.x}
          y={npc.y}
          z={npc.z}
          npcState={npc.state}
          selected={selectedTargetId === npc.id}
        />
      ))}
    </>
  );
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class CanvasErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error) {
    console.error('[TideWatch] 3D renderer error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(180deg, #0c4a6e 0%, #0b2a3a 60%, #e8d8a6 100%)',
            color: '#f8fafc',
            textAlign: 'center',
            padding: 24
          }}
        >
          <div>
            <h2 style={{ margin: '0 0 8px' }}>3D View Unavailable</h2>
            <p style={{ margin: 0, opacity: 0.85, fontSize: 14 }}>
              WebGL could not initialize ({this.state.message}). Simulation controls remain active.
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function WorldScene() {
  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <CanvasErrorBoundary>
        <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 9, 18], fov: 55 }}>
          <SceneContent />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
