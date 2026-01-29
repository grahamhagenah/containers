import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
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
    const ir = Math.max(0.1, r - wallThickness); 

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
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.2, 
      bevelThickness: 0.2,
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
function ScaleReference({ type }: { type: 'none' | 'banana' | 'aa-battery' | 'coin' }) {
  if (type === 'none') return null;

  // Approximate dimensions in mm
  // Banana: ~200mm length, curved
  // AA Battery: 14.5mm dia x 50.5mm height
  // Quarter: 24.26mm dia x 1.75mm thickness

  return (
    <group position={[150, 0, 150]}>
      {type === 'banana' && (
        <mesh rotation={[0, Math.PI / 4, Math.PI / 2]}>
          <torusGeometry args={[100, 15, 16, 32, Math.PI / 2]} />
          <meshStandardMaterial color="#ffe135" roughness={0.6} />
        </mesh>
      )}
      {type === 'aa-battery' && (
        <mesh position={[0, 25, 0]}>
          <cylinderGeometry args={[7.25, 7.25, 50.5, 32]} />
          <meshStandardMaterial color="#333" roughness={0.4} />
          <mesh position={[0, 26, 0]}>
            <cylinderGeometry args={[3, 3, 2, 16]} />
            <meshStandardMaterial color="#daa520" />
          </mesh>
        </mesh>
      )}
      {type === 'coin' && (
        <mesh position={[0, 0.875, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[12.13, 12.13, 1.75, 32]} />
          <meshStandardMaterial color="#a0a0a0" metalness={0.8} roughness={0.2} />
        </mesh>
      )}
    </group>
  );
}

// Scene setup with lights and environment
export default function ThreeCanvas({ 
  width, length, depth, radius, wallThickness, color,
  onExportRef,
  scaleReference = 'none'
}: ContainerProps & { 
  onExportRef: (fn: () => void) => void,
  scaleReference?: 'none' | 'banana' | 'aa-battery' | 'coin'
}) {
  
  const sceneRef = useRef<THREE.Group>(null);

  // Expose export function to parent
  useEffect(() => {
    if (onExportRef) {
      onExportRef(() => {
        if (!sceneRef.current) return;
        const exporter = new STLExporter();
        // Filter out scale references from export
        const result = exporter.parse(sceneRef.current, { 
          binary: true,
          // Custom filtering if supported by exporter or by manually hiding them
        });
        const blob = new Blob([result], { type: 'application/octet-stream' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'container-design.stl';
        link.click();
      });
    }
  }, [onExportRef]);

  return (
    <Canvas shadows camera={{ position: [200, 200, 200], fov: 45 }}>
      <fog attach="fog" args={['#f0f0f0', 100, 1000]} />
      
      {/* Lights & Environment */}
      <Environment preset="studio" />
      <ambientLight intensity={0.5} />
      <directionalLight 
        position={[50, 100, 50]} 
        intensity={1} 
        castShadow 
        shadow-mapSize={[1024, 1024]} 
      />

      <Stage environment={null} intensity={0.5} contactShadow={false} adjustCamera={true}>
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
        <ScaleReference type={scaleReference} />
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
      
      <OrbitControls makeDefault minPolarAngle={0} maxPolarAngle={Math.PI / 2} />
    </Canvas>
  );
}
