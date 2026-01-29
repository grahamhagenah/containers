import { motion } from "framer-motion";
import { Sliders, Box, Layers, Download, Save, Trash2, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface DesignState {
  width: number;
  length: number;
  depth: number;
  radius: number;
  wallThickness: number;
  color: string;
  name: string;
}

interface SidebarProps {
  values: DesignState;
  onChange: (key: keyof DesignState, value: string | number) => void;
  onDownload: () => void;
  onSave: () => void;
  isSaving: boolean;
  savedDesigns?: any[];
  onLoadDesign: (design: any) => void;
  onDeleteDesign: (id: number) => void;
  scaleReference: 'none' | 'banana' | 'aa-battery' | 'coin';
  onScaleReferenceChange: (value: 'none' | 'banana' | 'aa-battery' | 'coin') => void;
}

export function Sidebar({ 
  values, onChange, onDownload, onSave, isSaving, 
  savedDesigns, onLoadDesign, onDeleteDesign,
  scaleReference, onScaleReferenceChange
}: SidebarProps) {
  
  const InputGroup = ({ label, prop, min, max, unit = "mm" }: any) => (
    <div className="space-y-3 mb-6">
      <div className="flex justify-between items-center">
        <label className="text-sm font-medium text-muted-foreground">{label}</label>
        <span className="text-xs font-mono bg-secondary px-2 py-1 rounded text-secondary-foreground">
          {values[prop as keyof DesignState]}{unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={values[prop as keyof DesignState]}
        onChange={(e) => onChange(prop as keyof DesignState, Number(e.target.value))}
        className="w-full accent-primary"
      />
    </div>
  );

  return (
    <motion.aside 
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="w-full md:w-96 bg-card border-r border-border h-screen flex flex-col shadow-xl z-10"
    >
      <div className="p-6 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-20">
        <h1 className="text-2xl font-bold font-display tracking-tight flex items-center gap-2">
          <Box className="w-6 h-6 text-accent" />
          Containers
        </h1>
        <p className="text-sm text-muted-foreground mt-1">Procedural 3D Generator</p>
      </div>

      <ScrollArea className="flex-1 px-6">
        <div className="py-6 space-y-8">
          {/* Dimensions Section */}
          <section>
            <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4 flex items-center gap-2">
              <Sliders className="w-4 h-4" /> Dimensions
            </h3>
            
            <InputGroup label="Width" prop="width" min={20} max={300} />
            <InputGroup label="Length" prop="length" min={20} max={300} />
            <InputGroup label="Depth" prop="depth" min={10} max={200} />
          </section>

          <Separator />

          {/* Properties Section */}
          <section>
            <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4" /> Properties
            </h3>
            
            <InputGroup label="Corner Radius" prop="radius" min={0} max={50} />
            <InputGroup label="Wall Thickness" prop="wallThickness" min={1} max={10} />
            
            <div className="space-y-3 mb-6">
              <label className="text-sm font-medium text-muted-foreground">Material Color</label>
              <div className="flex gap-2 flex-wrap">
                {['#ffffff', '#1e293b', '#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'].map(c => (
                  <button
                    key={c}
                    onClick={() => onChange('color', c)}
                    className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${values.color === c ? 'border-primary ring-2 ring-primary/20' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                    aria-label={`Select color ${c}`}
                  />
                ))}
                <input 
                  type="color" 
                  value={values.color}
                  onChange={(e) => onChange('color', e.target.value)}
                  className="w-8 h-8 rounded-full cursor-pointer opacity-0 absolute"
                />
              </div>
            </div>
          </section>

          <Separator />

          {/* Scale Reference Section */}
          <section>
            <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4 flex items-center gap-2">
              <Box className="w-4 h-4" /> Scale Reference
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'none', label: 'None' },
                { id: 'banana', label: 'Banana' },
                { id: 'aa-battery', label: 'AA Battery' },
                { id: 'coin', label: 'Quarter' }
              ].map((ref) => (
                <Button
                  key={ref.id}
                  variant={scaleReference === ref.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => onScaleReferenceChange(ref.id as any)}
                  className="text-xs"
                >
                  {ref.label}
                </Button>
              ))}
            </div>
          </section>

          <Separator />
          {savedDesigns && savedDesigns.length > 0 && (
            <section>
               <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4 flex items-center gap-2">
                <FolderOpen className="w-4 h-4" /> Saved Designs
              </h3>
              <div className="space-y-2">
                {savedDesigns.map((design) => (
                  <div key={design.id} className="group flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors border border-transparent hover:border-border">
                    <button 
                      onClick={() => onLoadDesign(design)}
                      className="text-sm font-medium text-left truncate flex-1"
                    >
                      {design.name}
                      <span className="block text-xs text-muted-foreground mt-0.5">
                        {design.width}×{design.length}×{design.depth}mm
                      </span>
                    </button>
                    <button 
                      onClick={(e) => { e.stopPropagation(); onDeleteDesign(design.id); }}
                      className="opacity-0 group-hover:opacity-100 p-2 hover:bg-destructive/10 hover:text-destructive rounded-md transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </ScrollArea>

      <div className="p-6 border-t border-border bg-card space-y-3">
        <div className="flex gap-3">
           <input
             type="text"
             placeholder="Design Name"
             value={values.name}
             onChange={(e) => onChange('name', e.target.value)}
             className="flex-1 px-3 py-2 bg-secondary rounded-md text-sm outline-none focus:ring-2 focus:ring-primary/20"
           />
        </div>
        <div className="flex gap-3">
          <Button 
            onClick={onSave} 
            disabled={isSaving}
            className="flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isSaving ? "Saving..." : <><Save className="w-4 h-4 mr-2" /> Save</>}
          </Button>
          <Button 
            onClick={onDownload} 
            variant="outline"
            className="flex-1 border-primary/20 hover:bg-primary/5 hover:text-primary"
          >
            <Download className="w-4 h-4 mr-2" /> STL
          </Button>
        </div>
      </div>
    </motion.aside>
  );
}
