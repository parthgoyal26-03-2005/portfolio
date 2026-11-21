"use client";

import { Suspense, useEffect, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { RoundedBox, useTexture } from "@react-three/drei";
import { Group, SRGBColorSpace } from "three";
import type { Work } from "@/app/lib/portfolio";
import { smoothRange, type StoryController } from "./story-progress";

type Props = { projects: readonly Work[]; controller: StoryController; visible: boolean; onReady: () => void };

function Display({ work, onReady }: { work: Work; onReady: () => void }) {
  const { gl } = useThree();
  const texture = useTexture(work.image!, loaded => {
    const image = Array.isArray(loaded) ? loaded[0] : loaded;
    image.colorSpace = SRGBColorSpace;
    image.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
  });
  const source = texture.image;
  const aspect = source instanceof HTMLImageElement ? source.naturalWidth / source.naturalHeight : 1.5;
  const width = Math.min(6, 4 * aspect);
  const height = width / aspect;
  const ready = useRef(onReady);
  useEffect(() => { ready.current(); }, []);
  return <>
    <RoundedBox args={[width + 0.07, height + 0.07, 0.06]} radius={0.025} smoothness={3}><meshStandardMaterial color="#77777d" metalness={0.35} roughness={0.65} /></RoundedBox>
    <mesh position={[0, 0, 0.035]}><planeGeometry args={[width, height]} /><meshBasicMaterial map={texture} toneMapped={false} /></mesh>
  </>;
}

function Composition({ projects, controller, onReady }: Omit<Props, "visible">) {
  const groups = useRef<(Group | null)[]>([]);
  const { camera, invalidate, size } = useThree();
  useEffect(() => controller.subscribe(({ entrance, position }) => {
    groups.current.forEach((group, index) => {
      if (!group) return;
      const distance = index - position;
      const spacing = 4.4 + 2.4 * smoothRange(Math.abs(distance), 0.5, 1);
      group.position.set(distance * spacing, Math.abs(distance) * -0.25 + (1 - entrance) * -0.65, -Math.abs(distance) * 1.6 - (1 - entrance) * 3.2);
      group.rotation.set((1 - entrance) * 0.07, -distance * 0.10 + (1 - entrance) * -0.12, -distance * 0.018);
      group.scale.setScalar(1 - Math.min(1, Math.abs(distance)) * 0.10);
      group.visible = (index === 0 || entrance === 1) && Math.abs(distance) < 0.999;
    });
    const aspect = size.width / size.height;
    camera.position.set((1 - entrance) * -0.3, (1 - entrance) * 0.35, Math.max(6.8, 9.7 / aspect) + (1 - entrance) * 1.6);
    camera.lookAt(0, 0, -0.1);
    invalidate();
  }), [controller, camera, invalidate, size.width, size.height]);
  return <>
    <ambientLight intensity={1.6} /><directionalLight position={[0, 4, 6]} intensity={2} color="#fff4ea" />
    <pointLight position={[-4, 1, 3]} intensity={10} color="#f55b3b" distance={12} />
    {projects.map((work, index) => <group key={work.id} ref={group => { groups.current[index] = group; }}><Suspense fallback={null}><Display work={work} onReady={onReady} /></Suspense></group>)}
  </>;
}

export default function ProjectScene(props: Props) {
  return <Canvas className="project-canvas" aria-label="Scroll-controlled three dimensional project surfaces" camera={{ position: [0, 0, 8], fov: 35, near: 0.1, far: 35 }} dpr={[1, 2]} frameloop={props.visible ? "demand" : "never"} gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "low-power" }}><Composition {...props} /></Canvas>;
}
