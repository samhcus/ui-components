"use client";

import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { easing } from "maath";
import type { BadgeConfig } from "@/lib/playground/config";
import { drawBadgeFace } from "@/lib/playground/draw-badge";

type SceneProps = {
  config: BadgeConfig;
  onExportRef?: (obj: THREE.Object3D | null) => void;
};

function useFaceTexture(config: BadgeConfig) {
  const texture = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 960;
    cv.height = 410;
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

  useEffect(() => {
    let alive = true;
    drawBadgeFace(texture.image as HTMLCanvasElement, config, "ticket", { transparentBg: false }).then(() => {
      if (alive) texture.needsUpdate = true;
    });
    return () => {
      alive = false;
    };
  }, [config, texture]);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function Ticket({ config, onExportRef }: SceneProps) {
  const group = useRef<THREE.Group>(null);
  const faceTexture = useFaceTexture(config);
  const pointer = useThree((s) => s.pointer);

  useEffect(() => {
    onExportRef?.(group.current);
    return () => onExportRef?.(null);
  }, [onExportRef]);

  useFrame((state, delta) => {
    const g = group.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    // Follow the pointer, with a slow idle breathing float layered on top.
    easing.dampE(
      g.rotation,
      [pointer.y * -0.32 + Math.sin(t * 0.6) * 0.04, pointer.x * 0.42 + Math.cos(t * 0.5) * 0.05, 0],
      0.3,
      delta
    );
    easing.damp3(g.position, [0, Math.sin(t * 0.8) * 0.06, 0], 0.4, delta);
  });

  return (
    <group ref={group}>
      {/* Physical ticket body — gives real thickness and rounded edges */}
      <RoundedBox args={[3.4, 1.5, 0.06]} radius={0.09} smoothness={5}>
        <meshStandardMaterial color="#0a0812" roughness={0.55} metalness={0.3} />
      </RoundedBox>
      {/* Crisp printed face — unlit so the ink never washes out under reflections */}
      <mesh position={[0, 0, 0.05]} renderOrder={1}>
        <planeGeometry args={[3.32, 1.42]} />
        <meshBasicMaterial map={faceTexture} toneMapped={false} />
      </mesh>
      {/* Holographic foil laminate — additive iridescent sheen that shifts with
          view angle and only adds highlights, keeping the print readable */}
      <mesh position={[0, 0, 0.052]} renderOrder={2}>
        <planeGeometry args={[3.32, 1.42]} />
        <meshPhysicalMaterial
          color="#000000"
          roughness={0.22}
          metalness={0.5}
          iridescence={1}
          iridescenceIOR={1.4}
          iridescenceThicknessRange={[100, 820]}
          envMapIntensity={0.42}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}

export function TicketScene({ config, onExportRef }: SceneProps) {
  return (
    <>
      <ambientLight intensity={Math.PI * 0.5} />
      <directionalLight position={[4, 4, 6]} intensity={1.2} />
      <Ticket config={config} onExportRef={onExportRef} />
      <Environment blur={0.6}>
        <Lightformer intensity={2.2} color="#c4b5fd" position={[-4, 2, 4]} scale={[9, 9, 1]} />
        <Lightformer intensity={2.2} color="#67e8f9" position={[4, -1, 4]} scale={[9, 9, 1]} />
        <Lightformer intensity={1.8} color="#f0abfc" position={[0, 4, -1]} scale={[10, 4, 1]} />
        <Lightformer intensity={2} color="white" position={[0, 0, 7]} scale={[12, 12, 1]} />
      </Environment>
    </>
  );
}
