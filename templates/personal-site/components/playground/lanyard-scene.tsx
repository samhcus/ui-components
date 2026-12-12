"use client";

import * as THREE from "three";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { extend, useFrame, useThree, type ThreeElement } from "@react-three/fiber";
import { Environment, Lightformer, RoundedBox } from "@react-three/drei";
import {
  BallCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  useRopeJoint,
  useSphericalJoint,
  type RapierRigidBody,
} from "@react-three/rapier";
import { MeshLineGeometry, MeshLineMaterial } from "meshline";
import type { BadgeConfig } from "@/lib/playground/config";
import { drawBadgeFace, makeBandTexture } from "@/lib/playground/draw-badge";

extend({ MeshLineGeometry, MeshLineMaterial });

declare module "@react-three/fiber" {
  interface ThreeElements {
    meshLineGeometry: ThreeElement<typeof MeshLineGeometry>;
    meshLineMaterial: ThreeElement<typeof MeshLineMaterial>;
  }
}

type SceneProps = {
  config: BadgeConfig;
  onExportRef?: (obj: THREE.Object3D | null) => void;
};

/** CanvasTexture that redraws whenever the config changes. */
function useFaceTexture(config: BadgeConfig) {
  const texture = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 640;
    cv.height = 960;
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

  useEffect(() => {
    let alive = true;
    drawBadgeFace(texture.image as HTMLCanvasElement, config, "lanyard").then(() => {
      if (alive) texture.needsUpdate = true;
    });
    return () => {
      alive = false;
    };
  }, [config, texture]);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function Band({ config, onExportRef }: SceneProps) {
  const band = useRef<THREE.Mesh>(null);
  const fixed = useRef<RapierRigidBody>(null!);
  const j1 = useRef<RapierRigidBody>(null!);
  const j2 = useRef<RapierRigidBody>(null!);
  const j3 = useRef<RapierRigidBody>(null!);
  const card = useRef<RapierRigidBody>(null!);
  const cardVisual = useRef<THREE.Group>(null);

  const { width, height } = useThree((s) => s.size);
  const resolution = useMemo(() => new THREE.Vector2(width, height), [width, height]);
  const [dragged, setDragged] = useState<false | THREE.Vector3>(false);
  const [hovered, setHovered] = useState(false);
  // Band stays hidden until the rope has real points, so a degenerate
  // meshline never flashes a full-screen quad.
  const [ready, setReady] = useState(false);

  const faceTexture = useFaceTexture(config);
  const bandTexture = useMemo(
    () => makeBandTexture(config.accent, config.pattern),
    [config.accent, config.pattern]
  );
  useEffect(() => () => bandTexture.dispose(), [bandTexture]);

  // Reusable temporaries — never allocate inside useFrame.
  const vec = useMemo(() => new THREE.Vector3(), []);
  const dir = useMemo(() => new THREE.Vector3(), []);
  const curve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]),
    []
  );

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], 0.7]);
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], 0.7]);
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], 0.7]);
  useSphericalJoint(j3, card, [[0, 0, 0], [0, 1.45, 0]]);

  useEffect(() => {
    onExportRef?.(cardVisual.current);
    return () => onExportRef?.(null);
  }, [onExportRef]);

  useEffect(() => {
    if (hovered || dragged) {
      document.body.style.cursor = dragged ? "grabbing" : "grab";
      return () => {
        document.body.style.cursor = "auto";
      };
    }
  }, [hovered, dragged]);

  useFrame((state, delta) => {
    if (dragged) {
      vec.set(state.pointer.x, state.pointer.y, 0.5).unproject(state.camera);
      dir.copy(vec).sub(state.camera.position).normalize();
      vec.add(dir.multiplyScalar(state.camera.position.length()));
      [card, j1, j2, j3, fixed].forEach((r) => r.current?.wakeUp());
      card.current?.setNextKinematicTranslation({
        x: vec.x - dragged.x,
        y: vec.y - dragged.y,
        z: vec.z - dragged.z,
      });
    }

    if (fixed.current && j1.current && j2.current && j3.current) {
      curve.points[0].copy(fixed.current.translation() as THREE.Vector3);
      curve.points[1].copy(j1.current.translation() as THREE.Vector3);
      curve.points[2].copy(j2.current.translation() as THREE.Vector3);
      curve.points[3].copy(j3.current.translation() as THREE.Vector3);
      const mesh = band.current;
      if (mesh) {
        (mesh.geometry as unknown as { setPoints: (p: THREE.Vector3[]) => void }).setPoints(
          curve.getPoints(32)
        );
        if (!ready) setReady(true);
      }
      // Gently damp the card back to a readable, forward-facing pose.
      const cardBody = card.current;
      if (cardBody && !dragged) {
        const av = cardBody.angvel();
        cardBody.setAngvel({ x: av.x * (1 - delta), y: av.y * (1 - delta * 2), z: av.z * (1 - delta) }, true);
      }
    }
  });

  return (
    <>
      <group>
        <RigidBody ref={fixed} type="fixed" position={[0, 2.8, 0]} />
        <RigidBody position={[0.5, 2.8, 0]} ref={j1} angularDamping={2} linearDamping={2} canSleep={false}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1, 2.8, 0]} ref={j2} angularDamping={2} linearDamping={2} canSleep={false}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1.5, 2.8, 0]} ref={j3} angularDamping={2} linearDamping={2} canSleep={false}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody
          position={[2, 2.8, 0]}
          ref={card}
          angularDamping={2}
          linearDamping={2}
          canSleep={false}
          type={dragged ? "kinematicPosition" : "dynamic"}
        >
          <CuboidCollider args={[0.8, 1.15, 0.01]} />
          <group
            ref={cardVisual}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onPointerUp={(e) => {
              (e.target as Element).releasePointerCapture?.(e.pointerId);
              setDragged(false);
            }}
            onPointerDown={(e) => {
              (e.target as Element).setPointerCapture?.(e.pointerId);
              const t = card.current!.translation();
              setDragged(new THREE.Vector3().copy(e.point).sub(new THREE.Vector3(t.x, t.y, t.z)));
            }}
          >
            {/* Metal clip, sitting just above the card's top edge */}
            <mesh position={[0, 1.32, 0]}>
              <boxGeometry args={[0.16, 0.22, 0.05]} />
              <meshStandardMaterial color="#c9ccd6" metalness={1} roughness={0.25} />
            </mesh>
            <mesh position={[0, 1.18, 0]}>
              <torusGeometry args={[0.08, 0.025, 12, 24]} />
              <meshStandardMaterial color="#c9ccd6" metalness={1} roughness={0.25} />
            </mesh>
            {/* Card body — matched to the CuboidCollider (1.6 × 2.3) */}
            <RoundedBox args={[1.6, 2.3, 0.05]} radius={0.09} smoothness={4}>
              <meshPhysicalMaterial color="#0b0a12" clearcoat={1} clearcoatRoughness={0.2} roughness={0.5} metalness={0.2} />
            </RoundedBox>
            {/* Printed face on a clean-UV plane so the texture never distorts */}
            <mesh position={[0, 0, 0.028]}>
              <planeGeometry args={[1.5, 2.2]} />
              <meshPhysicalMaterial
                map={faceTexture}
                clearcoat={1}
                clearcoatRoughness={0.16}
                roughness={0.42}
                metalness={0.1}
                toneMapped={false}
              />
            </mesh>
          </group>
        </RigidBody>
      </group>

      <mesh ref={band} visible={ready}>
        <meshLineGeometry />
        <meshLineMaterial
          args={[{ resolution }]}
          color={config.accent}
          depthTest={false}
          resolution={resolution}
          useMap={1}
          map={bandTexture}
          lineWidth={0.5}
        />
      </mesh>
    </>
  );
}

export function LanyardScene({ config, onExportRef }: SceneProps) {
  return (
    <>
      <ambientLight intensity={Math.PI * 0.4} />
      <directionalLight position={[3, 5, 4]} intensity={1.4} />
      <Suspense fallback={null}>
        <Physics gravity={[0, -40, 0]} timeStep={1 / 60}>
          <Band config={config} onExportRef={onExportRef} />
        </Physics>
      </Suspense>
      <Environment blur={0.75}>
        <Lightformer intensity={2} color="white" position={[0, -1, 5]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[-1, -1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[1, 1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={6} color="white" position={[-10, 0, 14]} rotation={[0, Math.PI / 2, Math.PI / 3]} scale={[100, 10, 1]} />
      </Environment>
    </>
  );
}
