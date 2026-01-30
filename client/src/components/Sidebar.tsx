import { motion } from "framer-motion";
import { Sliders, Box, Layers, Download, Save, Trash2, FolderOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useEffect, useState } from "react";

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
  scaleReference: 'none' | 'banana' | 'aa-battery' | 'coin' | 'credit-card' | 'soda-can' | 'baseball';
  onScaleReferenceChange: (value: 'none' | 'banana' | 'aa-battery' | 'coin' | 'credit-card' | 'soda-can' | 'baseball') => void;
  onApplyTemplate: (template: Partial<DesignState> & { name?: string }) => void;
}

export function Sidebar({ 
  values, onChange, onDownload, onSave, isSaving, 
  savedDesigns, onLoadDesign, onDeleteDesign,
  scaleReference, onScaleReferenceChange,
  onApplyTemplate
}: SidebarProps) {
  const unitLabel = "in";
  const step = 0.1;
  const formatNumber = (valueIn: number, decimals = 2) => {
    const rounded = Math.round(valueIn * Math.pow(10, decimals)) / Math.pow(10, decimals);
    return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(decimals);
  };
  const formatFraction = (valueIn: number) =>
    Number.isInteger(valueIn) ? valueIn.toString() : valueIn.toFixed(3);

  const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, value));
  const roundToStep = (value: number, stepSize: number) =>
    Math.round(value / stepSize) * stepSize;
  
  const InputGroup = ({
    label,
    prop,
    min,
    max,
  }: {
    label: string;
    prop: keyof DesignState;
    min: number;
    max: number;
  }) => {
    const [draftIn, setDraftIn] = useState<number>(values[prop] as number);

    useEffect(() => {
      setDraftIn(values[prop] as number);
    }, [values[prop]]);

    return (
      <div className="space-y-2 mb-6">
        <div className="flex items-center justify-between gap-4">
          <label className="text-sm font-medium text-muted-foreground">{label}</label>
          <span className="text-xs text-muted-foreground">
            {formatNumber(draftIn)} {unitLabel}
          </span>
        </div>
        <Slider
          min={min}
          max={max}
          step={step}
          value={[draftIn]}
          onValueChange={(next) => setDraftIn(clamp(next[0], min, max))}
          onValueCommit={(next) =>
            onChange(prop as keyof DesignState, roundToStep(clamp(next[0], min, max), step))
          }
        />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {formatNumber(min)} {unitLabel}
          </span>
          <span>
            {formatNumber(max)} {unitLabel}
          </span>
        </div>
      </div>
    );
  };

  const WallThicknessGroup = () => {
    const min = 1 / 128;
    const max = 1;
    const wallStep = 1 / 128;
    const [draftIn, setDraftIn] = useState<number>(values.wallThickness);

    useEffect(() => {
      setDraftIn(values.wallThickness);
    }, [values.wallThickness]);

    const roundToStep = (value: number) =>
      Math.round(value / wallStep) * wallStep;

    return (
      <div className="space-y-2 mb-6">
        <div className="flex items-center justify-between gap-4">
          <label className="text-sm font-medium text-muted-foreground">
            Wall Thickness
          </label>
          <span className="text-xs text-muted-foreground">
            {formatFraction(draftIn)} {unitLabel}
          </span>
        </div>
        <Slider
          min={min}
          max={max}
          step={wallStep}
          value={[draftIn]}
          onValueChange={(next) => setDraftIn(clamp(next[0], min, max))}
          onValueCommit={(next) =>
            onChange("wallThickness", clamp(roundToStep(next[0]), min, max))
          }
        />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {formatFraction(min)} {unitLabel}
          </span>
          <span>
            {formatFraction(max)} {unitLabel}
          </span>
        </div>
      </div>
    );
  };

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

            <InputGroup label="Width" prop="width" min={1} max={12} />
            <InputGroup label="Length" prop="length" min={1} max={12} />
            <InputGroup label="Depth" prop="depth" min={1} max={8} />
          </section>

          <Separator />

          {/* Properties Section */}
          <section>
            <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4" /> Properties
            </h3>
            
            <InputGroup label="Corner Radius" prop="radius" min={0} max={2} />
            <WallThicknessGroup />
            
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

          {/* Templates Section */}
          <section>
            <h3 className="text-sm font-bold uppercase tracking-wider text-primary mb-4 flex items-center gap-2">
              <Box className="w-4 h-4" /> Templates
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() =>
                  onApplyTemplate({
                    name: "Shallow Tray",
                    width: 7,
                    length: 5,
                    depth: 1,
                    radius: 0,
                    wallThickness: 0,
                  })
                }
              >
                Shallow Tray
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() =>
                  onApplyTemplate({
                    name: "Deep Dish",
                    width: 6,
                    length: 6,
                    depth: 3,
                    radius: 1,
                    wallThickness: 0,
                  })
                }
              >
                Deep Dish
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() =>
                  onApplyTemplate({
                    name: "Organizer Bin",
                    width: 8,
                    length: 6,
                    depth: 2,
                    radius: 0,
                    wallThickness: 0,
                  })
                }
              >
                Organizer Bin
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                onClick={() =>
                  onApplyTemplate({
                    name: "Compact Cup",
                    width: 4,
                    length: 4,
                    depth: 5,
                    radius: 1,
                    wallThickness: 0,
                  })
                }
              >
                Compact Cup
              </Button>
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
                { id: 'coin', label: 'Quarter' },
                { id: 'credit-card', label: 'Credit Card' },
                { id: 'soda-can', label: 'Soda Can' },
                { id: 'baseball', label: 'Baseball' },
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
                        {formatNumber(design.width)}×{formatNumber(design.length)}×{formatNumber(design.depth)}{unitLabel}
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
