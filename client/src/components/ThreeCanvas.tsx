import { useRef, useMemo, useEffect, useState, useLayoutEffect } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Stage, Grid, Environment } from "@react-three/drei";
import { STLExporter } from "three-stdlib";

interface ContainerProps {
  width: number;
  length: number;
  depth: number;
  radius: number;
  wallThickness: number;
  color: string;
}

// Procedural Container Mesh
function ContainerMesh({ width, length, depth, radius, wallThickness, color }: ContainerProps) {
  const meshRef = useRef<THREE.Mesh>(null);

  const geometry = useMemo(() => {
    // 1. Create rounded rectangle shape for the outer shell
    const shape = new THREE.Shape();
    const w = width / 2;
    const l = length / 2;
    const r = Math.min(radius, Math.min(width, length) / 2); // Clamp radius

    shape.moveTo(-w + r, -l);
    shape.lineTo(w - r, -l);
    shape.quadraticCurveTo(w, -l, w, -l + r);
    shape.lineTo(w, l - r);
    shape.quadraticCurveTo(w, l, w - r, l);
    shape.lineTo(-w + r, l);
    shape.quadraticCurveTo(-w, l, -w, l - r);
    shape.lineTo(-w, -l + r);
    shape.quadraticCurveTo(-w, -l, -w + r, -l);

    // 2. Create the inner hole shape (offset by wall thickness)
    const holePath = new THREE.Path();
    const iw = w - wallThickness;
    const il = l - wallThickness;
    // Inner radius needs to be smaller by thickness, but at least slightly rounded or 0
    const ir = Math.max(0, r - wallThickness); 

    if (iw > 0 && il > 0) {
      holePath.moveTo(-iw + ir, -il);
      holePath.lineTo(iw - ir, -il);
      holePath.quadraticCurveTo(iw, -il, iw, -il + ir);
      holePath.lineTo(iw, il - ir);
      holePath.quadraticCurveTo(iw, il, iw - ir, il);
      holePath.lineTo(-iw + ir, il);
      holePath.quadraticCurveTo(-iw, il, -iw, il - ir);
      holePath.lineTo(-iw, -il + ir);
      holePath.quadraticCurveTo(-iw, -il, -iw + ir, -il);
      
      shape.holes.push(holePath);
    }

    // 3. Extrude settings
    const extrudeSettings = {
      depth: depth, // This is the height in Z (which we'll rotate to be Y)
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.5, // Tiny bevel for realism
      bevelThickness: 0.5,
      curveSegments: 32 // Smooth curves
    };

    const geom = new THREE.ExtrudeGeometry(shape, extrudeSettings);
    
    // 4. We need a floor too, because the hole makes it a tube.
    // Let's create a floor shape and merge or just render it as part of the extrusion if we didn't use holes.
    // Actually, ExtrudeGeometry with a hole creates a hollow tube. We need a bottom.
    // A simpler way for a "Container" is to Subtract volume, but Three CSG is heavy.
    //
    // Alternative approach: Extrude the solid shape for the "floor" thickness, 
    // then extrude the "walls" (shape minus hole) for the rest of the height.
    
    // Let's do the "Floor + Walls" approach in a single geometry or group?
    // For a single mesh export, merging geometries is best. 
    // But for simplicity in React Three Fiber, we can return a Group with two meshes, 
    // OR we can construct the geometry manually.
    
    // Let's try to make a proper single geometry so exporting is easier.
    // We will use the "Walls" geometry we just made, but start it slightly higher?
    // Actually, let's refine:
    
    // Floor Shape (Full Solid)
    const floorShape = new THREE.Shape();
    floorShape.moveTo(-w + r, -l);
    floorShape.lineTo(w - r, -l);
    floorShape.quadraticCurveTo(w, -l, w, -l + r);
    floorShape.lineTo(w, l - r);
    floorShape.quadraticCurveTo(w, l, w - r, l);
    floorShape.lineTo(-w + r, l);
    floorShape.quadraticCurveTo(-w, l, -w, l - r);
    floorShape.lineTo(-w, -l + r);
    floorShape.quadraticCurveTo(-w, -l, -w + r, -l);
    
    const floorGeom = new THREE.ExtrudeGeometry(floorShape, {
      depth: wallThickness, // Floor thickness
      bevelEnabled: false,
      curveSegments: 32
    });

    // Walls Shape (Hollow) - same as `shape` defined above with hole
    const wallGeom = new THREE.ExtrudeGeometry(shape, {
      depth: depth - wallThickness, // Remaining height
      bevelEnabled: false,
      curveSegments: 32
    });
    
    // Translate walls up to sit on floor
    wallGeom.translate(0, 0, wallThickness);

    // Merge for single mesh export
    // Note: merging geometries in raw Three.js is efficient.
    // We can use BufferGeometryUtils.mergeGeometries but it needs import.
    // For this demo, let's keep it simple: Return a Group, and the Exporter handles groups!
    
    // BUT STLExporter handles scene hierarchies nicely.
    
    return { floorGeom, wallGeom };

  }, [width, length, depth, radius, wallThickness]);

  // Center the pivot
  // Rotate -90 on X so Z-up becomes Y-up
  return (
    <group rotation={[-Math.PI / 2, 0, 0]} name="container-group">
      <mesh geometry={geometry.floorGeom} receiveShadow castShadow>
         <meshStandardMaterial color={color} roughness={0.3} metalness={0.1} />
      </mesh>
      <mesh geometry={geometry.wallGeom} receiveShadow castShadow>
         <meshStandardMaterial color={color} roughness={0.3} metalness={0.1} />
      </mesh>
    </group>
  );
}

// Scale Reference Objects (e.g., Banana)
function createCanvasTexture(draw: (ctx: CanvasRenderingContext2D) => void) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  draw(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function ScaleReference({
  type,
  position,
  onPositionChange,
  onDragChange,
}: {
  type:
    | 'none'
    | 'banana'
    | 'aa-battery'
    | 'coin'
    | 'credit-card'
    | 'soda-can'
    | 'baseball';
  position: [number, number, number];
  onPositionChange: (pos: [number, number, number]) => void;
  onDragChange: (dragging: boolean) => void;
}) {
  if (type === 'none') return null;
  const groupRef = useRef<THREE.Group>(null);
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const dragOffset = useRef<THREE.Vector3 | null>(null);
  const mmToIn = 1 / 25.4;

  const setFromRay = (ray: THREE.Ray) => {
    if (!groupRef.current) return;
    const hit = new THREE.Vector3();
    if (!ray.intersectPlane(plane, hit)) return;
    const next = hit.add(dragOffset.current ?? new THREE.Vector3());
    groupRef.current.position.set(next.x, position[1], next.z);
    onPositionChange([next.x, position[1], next.z]);
  };

  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    if (groupRef.current) {
      const hit = new THREE.Vector3();
      if (e.ray.intersectPlane(plane, hit)) {
        dragOffset.current = groupRef.current.position.clone().sub(hit);
      } else {
        dragOffset.current = new THREE.Vector3();
      }
    }
    onDragChange(true);
  };

  const handlePointerMove = (e: any) => {
    if (!dragOffset.current) return;
    setFromRay(e.ray);
  };

  const handlePointerUp = (e: any) => {
    dragOffset.current = null;
    onDragChange(false);
  };

  // Dimensions modeled in mm and scaled to inches for display.
  // Banana: ~7.9in length, curved (approx)
  // AA Battery: 0.57in dia x 1.99in height
  // Quarter: 0.96in dia x 0.07in thickness
  // Credit card (ISO/IEC 7810 ID-1): 3.37 x 2.13 x 0.03 in
  // Soda can (12oz): 2.61in dia x 4.80in height
  // Baseball: 2.87in diameter

  const bananaTexture = useMemo(
    () =>
      createCanvasTexture((ctx) => {
        ctx.fillStyle = "#facc15";
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 120; i += 1) {
          ctx.fillStyle = i % 2 === 0 ? "#f59e0b" : "#fde047";
          ctx.fillRect(i * 2, 0, 2, 256);
        }
        ctx.fillStyle = "rgba(120, 70, 30, 0.2)";
        for (let i = 0; i < 120; i += 1) {
          ctx.beginPath();
          ctx.arc(
            (Math.random() * 256) | 0,
            (Math.random() * 256) | 0,
            2,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }),
    [],
  );

  const batteryTexture = useMemo(
    () =>
      createCanvasTexture((ctx) => {
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = "#111827";
        ctx.fillRect(0, 0, 256, 40);
        ctx.fillRect(0, 216, 256, 40);
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(40, 80, 176, 96);
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 28px sans-serif";
        ctx.fillText("AA", 110, 135);
      }),
    [],
  );

  const cardTexture = useMemo(
    () =>
      createCanvasTexture((ctx) => {
        ctx.fillStyle = "#1d4ed8";
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = "rgba(255,255,255,0.15)";
        ctx.fillRect(0, 0, 256, 40);
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 180, 256, 40);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(170, 90, 60, 40);
        ctx.strokeStyle = "rgba(255,255,255,0.3)";
        ctx.lineWidth = 4;
        ctx.strokeRect(12, 12, 232, 232);
      }),
    [],
  );

  const canTexture = useMemo(
    () =>
      createCanvasTexture((ctx) => {
        ctx.fillStyle = "#e11d48";
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = "#be123c";
        for (let y = 0; y < 256; y += 32) {
          ctx.fillRect(0, y, 256, 16);
        }
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 28px sans-serif";
        ctx.fillText("COLA", 80, 130);
      }),
    [],
  );

  const ballTexture = useMemo(
    () =>
      createCanvasTexture((ctx) => {
        ctx.fillStyle = "#f8fafc";
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(128, 128, 90, -0.7, 0.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(128, 128, 90, Math.PI - 0.7, Math.PI + 0.7);
        ctx.stroke();
      }),
    [],
  );

  return (
    <group
      ref={groupRef}
      position={position}
      scale={mmToIn}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {type === 'banana' && (
        <group rotation={[0, Math.PI / 6, Math.PI / 2]} position={[0, 18, 0]}>
          <mesh>
            <cylinderGeometry args={[16, 18, 180, 24]} />
            <meshStandardMaterial color="#facc15" roughness={0.55} map={bananaTexture ?? undefined} />
          </mesh>
          <mesh position={[0, 90, 0]}>
            <sphereGeometry args={[18, 24, 16]} />
            <meshStandardMaterial color="#ffe135" roughness={0.55} />
          </mesh>
          <mesh position={[0, -90, 0]}>
            <sphereGeometry args={[14, 24, 16]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.55} />
          </mesh>
          <mesh position={[0, 102, 0]}>
            <coneGeometry args={[5, 14, 12]} />
            <meshStandardMaterial color="#8b5e34" roughness={0.8} />
          </mesh>
          <mesh position={[0, -102, 0]} rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[4, 10, 12]} />
            <meshStandardMaterial color="#a16207" roughness={0.9} />
          </mesh>
        </group>
      )}
      {type === 'aa-battery' && (
        <group position={[0, 25.25, 0]}>
          <mesh>
            <cylinderGeometry args={[7.25, 7.25, 50.5, 48]} />
            <meshStandardMaterial color="#1f2937" roughness={0.35} metalness={0.2} map={batteryTexture ?? undefined} />
          </mesh>
          <mesh position={[0, 22, 0]}>
            <cylinderGeometry args={[7.3, 7.3, 3, 48]} />
            <meshStandardMaterial color="#111827" roughness={0.3} />
          </mesh>
          <mesh position={[0, -22, 0]}>
            <cylinderGeometry args={[7.3, 7.3, 3, 48]} />
            <meshStandardMaterial color="#111827" roughness={0.3} />
          </mesh>
          <mesh position={[0, 26.5, 0]}>
            <cylinderGeometry args={[3, 3, 2, 24]} />
            <meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, 10, 0]}>
            <cylinderGeometry args={[7.28, 7.28, 12, 48]} />
            <meshStandardMaterial color="#ef4444" roughness={0.4} map={batteryTexture ?? undefined} />
          </mesh>
        </group>
      )}
      {type === 'coin' && (
        <group position={[0, 0.875, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[12.13, 12.13, 1.75, 64]} />
            <meshStandardMaterial color="#b0b0b0" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[11.2, 11.2, 1.9, 64]} />
            <meshStandardMaterial color="#d1d5db" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh>
            <torusGeometry args={[12.13, 0.2, 12, 96]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.9} roughness={0.3} />
          </mesh>
        </group>
      )}
      {type === 'credit-card' && (
        <group position={[0, 0.38, 0]}>
          <mesh>
            <boxGeometry args={[85.6, 0.76, 53.98]} />
            <meshStandardMaterial color="#1d4ed8" roughness={0.4} metalness={0.2} map={cardTexture ?? undefined} />
          </mesh>
          <mesh position={[20, 0.45, 8]}>
            <boxGeometry args={[16, 0.2, 12]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.42, -18]}>
            <boxGeometry args={[80, 0.1, 6]} />
            <meshStandardMaterial color="#0f172a" roughness={0.6} />
          </mesh>
        </group>
      )}
      {type === 'soda-can' && (
        <group position={[0, 61, 0]}>
          <mesh>
            <cylinderGeometry args={[33.1, 33.1, 122, 64]} />
            <meshStandardMaterial color="#e11d48" roughness={0.35} metalness={0.6} map={canTexture ?? undefined} />
          </mesh>
          <mesh position={[0, 60.5, 0]}>
            <cylinderGeometry args={[33.8, 33.8, 2, 64]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, -60.5, 0]}>
            <cylinderGeometry args={[33.8, 33.8, 2, 64]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, 61.5, 0]}>
            <cylinderGeometry args={[30, 30, 1, 64]} />
            <meshStandardMaterial color="#d1d5db" metalness={0.85} roughness={0.2} />
          </mesh>
          <mesh position={[6, 63, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[6, 1, 12, 24]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      )}
      {type === 'baseball' && (
        <group position={[0, 36.5, 0]}>
          <mesh>
            <sphereGeometry args={[36.5, 48, 48]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.65} map={ballTexture ?? undefined} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 8]}>
            <torusGeometry args={[28, 0.6, 8, 96]} />
            <meshStandardMaterial color="#ef4444" roughness={0.4} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, Math.PI / 8]}>
            <torusGeometry args={[28, 0.6, 8, 96]} />
            <meshStandardMaterial color="#ef4444" roughness={0.4} />
          </mesh>
        </group>
      )}
    </group>
  );
}

// Scene setup with lights and environment
function SceneContents({
  width,
  length,
  depth,
  radius,
  wallThickness,
  color,
  onExportRef,
  scaleReference,
}: ContainerProps & {
  onExportRef: (fn: () => void) => void;
  scaleReference: 'none' | 'banana' | 'aa-battery' | 'coin' | 'credit-card' | 'soda-can' | 'baseball';
}) {
  const sceneRef = useRef<THREE.Group>(null);
  const boundsRef = useRef<THREE.Group>(null);
  const getScaleStartPosition = () => {
    const offset = Math.max(1, Math.max(width, length) * 0.35);
    return [width / 2 + offset, 0, length / 2 + offset] as [number, number, number];
  };
  const [scalePosition, setScalePosition] = useState<[number, number, number]>(() => getScaleStartPosition());
  const [isDraggingScale, setIsDraggingScale] = useState(false);
  const prevScaleRef = useRef(scaleReference);
  const controlsRef = useRef<any>(null);
  const { camera } = useThree();
  const didInitialFit = useRef(false);
  const animationRef = useRef<{
    startTime: number;
    duration: number;
    startPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endPos: THREE.Vector3;
    endTarget: THREE.Vector3;
  } | null>(null);

  const fitToBounds = (animate: boolean, padding = 1.2) => {
    if (!boundsRef.current || !controlsRef.current) return;
    boundsRef.current.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(boundsRef.current);
    if (box.isEmpty()) return;

    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);

    const maxSize = Math.max(size.x, size.y, size.z);
    const fitHeight = maxSize / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)));
    const fitWidth = fitHeight / camera.aspect;
    const distance = Math.max(fitHeight, fitWidth) * padding;

    const currentTarget = controlsRef.current.target.clone();
    const direction = camera.position.clone().sub(currentTarget).normalize();
    const endPos = center.clone().add(direction.multiplyScalar(distance));

    if (!animate) {
      camera.position.copy(endPos);
      controlsRef.current.target.copy(center);
      controlsRef.current.update();
      animationRef.current = null;
      return;
    }

    animationRef.current = {
      startTime: performance.now(),
      duration: 600,
      startPos: camera.position.clone(),
      startTarget: currentTarget,
      endPos,
      endTarget: center,
    };
  };

  useFrame(() => {
    if (!animationRef.current || !controlsRef.current) return;
    const { startTime, duration, startPos, startTarget, endPos, endTarget } = animationRef.current;
    const t = Math.min((performance.now() - startTime) / duration, 1);
    const ease = t < 1 ? 1 - Math.pow(1 - t, 3) : 1;

    camera.position.lerpVectors(startPos, endPos, ease);
    controlsRef.current.target.lerpVectors(startTarget, endTarget, ease);
    controlsRef.current.update();

    if (t >= 1) {
      animationRef.current = null;
    }
  });

  // Expose export function to parent
  useEffect(() => {
    const prev = prevScaleRef.current;
    prevScaleRef.current = scaleReference;
    if (prev === "none" && scaleReference !== "none") {
      setScalePosition(getScaleStartPosition());
      requestAnimationFrame(() => fitToBounds(true, 1.2));
    }
    if (onExportRef) {
      onExportRef(() => {
        if (!sceneRef.current) return;
        const exporter = new STLExporter();
        const result = exporter.parse(sceneRef.current, { 
          binary: true,
        });
        const blob = new Blob([result], { type: 'application/octet-stream' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'container-design.stl';
        link.click();
      });
    }
  }, [onExportRef, scaleReference]);

  useLayoutEffect(() => {
    if (didInitialFit.current) return;
    didInitialFit.current = true;
    requestAnimationFrame(() => fitToBounds(false, 1.4));
  }, [width, length, depth, radius, wallThickness]);

  return (
    <>
      <fog attach="fog" args={['#f0f0f0', 100, 1000]} />
      <Environment preset="studio" />
      <ambientLight intensity={0.5} />
      <directionalLight 
        position={[50, 100, 50]} 
        intensity={1} 
        castShadow 
        shadow-mapSize={[1024, 1024]} 
      />

      <Stage environment={null} intensity={0.5} contactShadow={false} adjustCamera={false}>
        <group ref={boundsRef}>
          <group ref={sceneRef}>
            <ContainerMesh 
              width={width} 
              length={length} 
              depth={depth} 
              radius={radius} 
              wallThickness={wallThickness}
              color={color}
            />
          </group>
          <ScaleReference
            type={scaleReference}
            position={scalePosition}
            onPositionChange={setScalePosition}
            onDragChange={setIsDraggingScale}
          />
        </group>
      </Stage>

      <Grid 
        renderOrder={-1} 
        position={[0, 0, 0]} 
        infiniteGrid 
        cellSize={10} 
        sectionSize={100} 
        fadeDistance={400} 
        sectionColor="#a0a0a0" 
        cellColor="#e0e0e0" 
      />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        minPolarAngle={0}
        maxPolarAngle={Math.PI / 2}
        enabled={!isDraggingScale}
      />
    </>
  );
}

export default function ThreeCanvas({ 
  width, length, depth, radius, wallThickness, color,
  onExportRef,
  scaleReference = 'none'
}: ContainerProps & { 
  onExportRef: (fn: () => void) => void,
  scaleReference?: 'none' | 'banana' | 'aa-battery' | 'coin' | 'credit-card' | 'soda-can' | 'baseball'
}) {
  return (
    <Canvas
      className="canvas-fade-in"
      shadows
      camera={{ position: [200, 200, 200], fov: 45 }}
    >
      <SceneContents
        width={width}
        length={length}
        depth={depth}
        radius={radius}
        wallThickness={wallThickness}
        color={color}
        onExportRef={onExportRef}
        scaleReference={scaleReference}
      />
    </Canvas>
  );
}
