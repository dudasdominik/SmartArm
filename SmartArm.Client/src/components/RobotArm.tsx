
import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";

interface RobotArmProps {
  angles: {
    base: number;
    shoulder: number;
    elbow: number;
    gripper: number;
  };
}

const degToRad = THREE.MathUtils.degToRad;

function Joint() {
  return (
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.24, 0.24, 0.48, 32]} />
      <meshStandardMaterial
        color="#94a3b8"
        metalness={0.65}
        roughness={0.35}
      />
    </mesh>
  );
}

function ArmModel({ angles }: RobotArmProps) {
  const baseRef = useRef<THREE.Group>(null!);
  const shoulderRef = useRef<THREE.Group>(null!);
  const elbowRef = useRef<THREE.Group>(null!);
  const leftFingerRef = useRef<THREE.Group>(null!);
  const rightFingerRef = useRef<THREE.Group>(null!);

  useFrame((_, delta) => {
    const damping = 7;

    baseRef.current.rotation.y = THREE.MathUtils.damp(
      baseRef.current.rotation.y,
      degToRad(angles.base - 90),
      damping,
      delta
    );

    shoulderRef.current.rotation.z = THREE.MathUtils.damp(
      shoulderRef.current.rotation.z,
      degToRad(angles.shoulder - 120),
      damping,
      delta
    );

    elbowRef.current.rotation.z = THREE.MathUtils.damp(
      elbowRef.current.rotation.z,
      degToRad(angles.elbow - 140),
      damping,
      delta
    );

    const opening = 0.09 + (angles.gripper / 180) * 0.22;

    leftFingerRef.current.position.x = THREE.MathUtils.damp(
      leftFingerRef.current.position.x,
      -opening,
      damping,
      delta
    );

    rightFingerRef.current.position.x = THREE.MathUtils.damp(
      rightFingerRef.current.position.x,
      opening,
      damping,
      delta
    );
  });

  return (
    <group>
      {/* Fixed base plate */}
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.85, 0.95, 0.3, 64]} />
        <meshStandardMaterial
          color="#475569"
          metalness={0.7}
          roughness={0.35}
        />
      </mesh>

      {/* Base bolts */}
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i / 8) * Math.PI * 2;

        return (
          <mesh
            key={i}
            position={[
              Math.cos(angle) * 0.72,
              0.33,
              Math.sin(angle) * 0.72,
            ]}
          >
            <cylinderGeometry args={[0.055, 0.055, 0.06, 6]} />
            <meshStandardMaterial color="#cbd5e1" />
          </mesh>
        );
      })}

      {/* Rotating base */}
      <group ref={baseRef} position={[0, 0.3, 0]}>
        <mesh position={[0, 0.23, 0]}>
          <cylinderGeometry args={[0.45, 0.6, 0.46, 48]} />
          <meshStandardMaterial color="#2563eb" />
        </mesh>

        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[0.48, 0.45, 0.48]} />
          <meshStandardMaterial color="#334155" />
        </mesh>

        {/* Shoulder joint */}
        <group ref={shoulderRef} position={[0, 0.75, 0]}>
          <Joint />

          {/* Upper arm */}
          <mesh position={[0, 0.75, 0]}>
            <boxGeometry args={[0.32, 1.5, 0.38]} />
            <meshStandardMaterial
              color="#3b82f6"
              metalness={0.3}
              roughness={0.4}
            />
          </mesh>

          <mesh position={[0, 0.75, 0.2]}>
            <boxGeometry args={[0.14, 1.1, 0.04]} />
            <meshStandardMaterial color="#1e3a8a" />
          </mesh>

          {/* Elbow joint */}
          <group ref={elbowRef} position={[0, 1.5, 0]}>
            <Joint />

            {/* Forearm */}
            <mesh position={[0, 0.6, 0]}>
              <boxGeometry args={[0.28, 1.2, 0.32]} />
              <meshStandardMaterial
                color="#3b82f6"
                metalness={0.3}
                roughness={0.4}
              />
            </mesh>

            {/* Gripper assembly */}
            <group position={[0, 1.2, 0]}>
              <mesh position={[0, 0.1, 0]}>
                <boxGeometry args={[0.75, 0.25, 0.4]} />
                <meshStandardMaterial
                  color="#64748b"
                  metalness={0.7}
                  roughness={0.3}
                />
              </mesh>

              {/* Left finger */}
              <group
                ref={leftFingerRef}
                position={[-0.2, 0.25, 0]}
              >
                <mesh position={[0, 0.2, 0]}>
                  <boxGeometry args={[0.12, 0.4, 0.22]} />
                  <meshStandardMaterial color="#cbd5e1" />
                </mesh>

                <mesh position={[0.045, 0.39, 0]}>
                  <boxGeometry args={[0.21, 0.1, 0.22]} />
                  <meshStandardMaterial color="#334155" />
                </mesh>
              </group>

              {/* Right finger */}
              <group
                ref={rightFingerRef}
                position={[0.2, 0.25, 0]}
              >
                <mesh position={[0, 0.2, 0]}>
                  <boxGeometry args={[0.12, 0.4, 0.22]} />
                  <meshStandardMaterial color="#cbd5e1" />
                </mesh>

                <mesh position={[-0.045, 0.39, 0]}>
                  <boxGeometry args={[0.21, 0.1, 0.22]} />
                  <meshStandardMaterial color="#334155" />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

export default function RobotArm({ angles }: RobotArmProps) {
  return (
    <div style={{ width: "100%", height: "450px" }}>
      <Canvas
        camera={{
          position: [5, 4, 7],
          fov: 45,
        }}
      >
        <color attach="background" args={["#0b1120"]} />

        <ambientLight intensity={0.8} />

        <directionalLight
          position={[5, 8, 5]}
          intensity={3}
        />

        <directionalLight
          position={[-5, 3, -5]}
          intensity={1.5}
          color="#60a5fa"
        />

        <gridHelper
          args={[14, 28, "#475569", "#1e293b"]}
        />

        <axesHelper args={[1.5]} />

        <ArmModel angles={angles} />

        <OrbitControls
          target={[0, 1.6, 0]}
          enableDamping
          minDistance={3}
          maxDistance={15}
          maxPolarAngle={Math.PI / 2}
        />
      </Canvas>
    </div>
  );
}
