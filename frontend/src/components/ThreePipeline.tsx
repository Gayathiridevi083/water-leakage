import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Tube, Sphere, Text } from '@react-three/drei';
import * as THREE from 'three';

interface PipelineProps {
    status: string;
}

export function Pipeline3D({ status }: PipelineProps) {
    const pipeRef = useRef<THREE.Mesh>(null);

    // Create a curve for the pipeline
    const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-10, 0, 0),
        new THREE.Vector3(-5, 2, 0),
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(5, -2, 0),
        new THREE.Vector3(10, 0, 0),
    ]);

    useFrame((state) => {
        if (pipeRef.current) {
            // Animate texture offset to simulate flow
            (pipeRef.current.material as THREE.MeshStandardMaterial).map!.offset.x -= 0.01;
        }
    });

    // Color Logic
    const pipeColor = status === 'CRITICAL' ? '#ef4444' : status === 'WARNING' ? '#a855f7' : '#22c55e';
    const pulseSpeed = status === 'CRITICAL' ? 2 : 0;

    return (
        <group>
            {/* Ambient Light */}
            <ambientLight intensity={0.5} />
            <pointLight position={[10, 10, 10]} />

            {/* The Pipe */}
            <Tube args={[curve, 64, 1, 8, false]} ref={pipeRef}>
                <meshStandardMaterial
                    color={pipeColor}
                    transparent
                    opacity={0.8}
                    roughness={0.1}
                    metalness={0.8}
                />
            </Tube>

            {/* Nodes */}
            <Sphere position={[-10, 0, 0]} args={[1.5, 32, 32]}>
                <meshStandardMaterial color={pipeColor} />
            </Sphere>
            <Sphere position={[10, 0, 0]} args={[1.5, 32, 32]}>
                <meshStandardMaterial color={pipeColor} />
            </Sphere>

            {status === 'CRITICAL' && (
                <Text position={[0, 3, 0]} fontSize={1} color="red">
                    LEAK DETECTED!
                </Text>
            )}
        </group>
    );
}
