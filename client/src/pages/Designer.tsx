import { useState, useRef, Suspense } from "react";
import { Loader2 } from "lucide-react";
import ThreeCanvas from "@/components/ThreeCanvas";
import { Sidebar } from "@/components/Sidebar";
import { useDesigns, useCreateDesign, useDeleteDesign } from "@/hooks/use-designs";
import { useToast } from "@/hooks/use-toast";

// Default start state
const DEFAULT_DESIGN = {
  name: "My New Container",
  width: 100,
  length: 100,
  depth: 50,
  radius: 10,
  wallThickness: 2,
  color: "#3b82f6"
};

export default function Designer() {
  // State for the container parameters
  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const [scaleReference, setScaleReference] = useState<'none' | 'banana' | 'aa-battery' | 'coin'>('none');
  
  // Ref to hold the export function from the Canvas component
  const exportRef = useRef<() => void>(() => {});

  // API Hooks
  const { data: savedDesigns, isLoading: isLoadingDesigns } = useDesigns();
  const createMutation = useCreateDesign();
  const deleteMutation = useDeleteDesign();
  const { toast } = useToast();

  const handleParamChange = (key: keyof typeof design, value: string | number) => {
    setDesign(prev => ({ ...prev, [key]: value }));
  };

  const handleDownload = () => {
    if (exportRef.current) {
      exportRef.current();
      toast({ title: "Downloading STL", description: "Your file is being generated..." });
    }
  };

  const handleSave = () => {
    createMutation.mutate(design);
  };

  const handleLoad = (saved: any) => {
    setDesign({
      name: saved.name,
      width: saved.width,
      length: saved.length,
      depth: saved.depth,
      radius: saved.radius,
      wallThickness: saved.wallThickness,
      color: saved.color,
    });
    toast({ title: "Design Loaded", description: `Loaded "${saved.name}"` });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this design?")) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-full overflow-hidden bg-background">
      {/* Left Sidebar Controls */}
      <Sidebar 
        values={design}
        onChange={handleParamChange}
        onDownload={handleDownload}
        onSave={handleSave}
        isSaving={createMutation.isPending}
        savedDesigns={savedDesigns}
        onLoadDesign={handleLoad}
        onDeleteDesign={handleDelete}
        scaleReference={scaleReference}
        onScaleReferenceChange={setScaleReference}
      />

      {/* Main 3D Viewport */}
      <main className="flex-1 relative h-[50vh] md:h-screen canvas-container">
        <Suspense fallback={
          <div className="w-full h-full flex items-center justify-center text-muted-foreground">
             <div className="flex flex-col items-center gap-2">
               <Loader2 className="w-8 h-8 animate-spin text-primary" />
               <p>Loading 3D Engine...</p>
             </div>
          </div>
        }>
          <ThreeCanvas 
            {...design} 
            onExportRef={(fn) => { exportRef.current = fn; }}
            scaleReference={scaleReference}
          />
        </Suspense>

        {/* Viewport Overlay Controls (Zoom hints etc) */}
        <div className="absolute bottom-6 right-6 pointer-events-none select-none hidden md:block">
           <div className="bg-card/80 backdrop-blur border border-border px-4 py-2 rounded-full text-xs text-muted-foreground shadow-lg">
             Left Click: Rotate • Right Click: Pan • Scroll: Zoom
           </div>
        </div>
      </main>
    </div>
  );
}
