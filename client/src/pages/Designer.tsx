import { useState, useRef, Suspense } from "react";
import { Loader2 } from "lucide-react";
import ThreeCanvas from "@/components/ThreeCanvas";
import { Sidebar } from "@/components/Sidebar";
import { useSavedDesigns } from "@/hooks/use-saved-designs";
import { useToast } from "@/hooks/use-toast";

// Default start state
const DEFAULT_DESIGN = {
  name: "My New Container",
  width: 4,
  length: 4,
  depth: 2,
  radius: 1,
  wallThickness: 0.125,
  color: "#3b82f6"
};

export default function Designer() {
  // State for the container parameters
  const [design, setDesign] = useState(DEFAULT_DESIGN);
  const [scaleReference, setScaleReference] = useState<'none' | 'banana' | 'aa-battery' | 'coin' | 'credit-card' | 'soda-can' | 'baseball'>('none');
  // Ref to hold the export function from the Canvas component
  const exportRef = useRef<() => void>(() => {});

  const { savedDesigns, saveDesign, deleteDesign, isSaving } = useSavedDesigns();
  const { toast } = useToast();

  const handleParamChange = (key: keyof typeof design, value: string | number) => {
    const numeric = typeof value === "string" ? Number(value) : value;
    if (!Number.isFinite(numeric)) {
      setDesign(prev => ({ ...prev, [key]: value }));
      return;
    }
    const rounded =
      key === "wallThickness"
        ? Math.max(1 / 128, Math.round(numeric * 128) / 128)
        : key === "width" || key === "length" || key === "depth"
          ? Math.round(numeric * 10) / 10
          : Math.round(numeric * 100) / 100;
    setDesign(prev => ({ ...prev, [key]: rounded }));
  };

  const handleApplyTemplate = (template: Partial<typeof design> & { name?: string }) => {
    setDesign(prev => ({
      ...prev,
      ...template,
      name: template.name ?? prev.name,
    }));
  };

  const handleDownload = () => {
    if (exportRef.current) {
      exportRef.current();
      toast({ title: "Downloading STL", description: "Your file is being generated..." });
    }
  };

  const handleSave = () => {
    saveDesign(design);
    toast({ title: "Design saved", description: "Saved locally in this browser." });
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
      deleteDesign(id);
      toast({ title: "Design deleted" });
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
        isSaving={isSaving}
        savedDesigns={savedDesigns}
        onLoadDesign={handleLoad}
        onDeleteDesign={handleDelete}
        scaleReference={scaleReference}
        onScaleReferenceChange={setScaleReference}
        onApplyTemplate={handleApplyTemplate}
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
