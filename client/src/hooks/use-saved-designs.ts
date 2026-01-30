import { useCallback, useEffect, useState } from "react";

export interface DesignState {
  width: number;
  length: number;
  depth: number;
  radius: number;
  wallThickness: number;
  color: string;
  name: string;
}

export interface SavedDesign extends DesignState {
  id: number;
  createdAt: string;
}

const STORAGE_KEY = "saved-designs";

function readStorage(): SavedDesign[] {
  if (typeof window === "undefined") return [];
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SavedDesign[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((design) => {
      const needsConversion =
        design.width > 20 ||
        design.length > 20 ||
        design.depth > 20 ||
        design.radius > 5 ||
        design.wallThickness > 1;
      if (!needsConversion) return design;
      const toIn = (value: number) => Math.round((value / 25.4) * 10) / 10;
      const toInFraction = (value: number) =>
        Math.round((value / 25.4) * 128) / 128;
      return {
        ...design,
        width: toIn(design.width),
        length: toIn(design.length),
        depth: toIn(design.depth),
        radius: Math.round((design.radius / 25.4) * 100) / 100,
        wallThickness: toInFraction(design.wallThickness),
      };
    });
  } catch {
    return [];
  }
}

function writeStorage(designs: SavedDesign[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(designs));
}

export function useSavedDesigns() {
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);

  useEffect(() => {
    setSavedDesigns(readStorage());
  }, []);

  const saveDesign = useCallback((design: DesignState) => {
    const next: SavedDesign = {
      ...design,
      id: Date.now(),
      createdAt: new Date().toISOString(),
    };
    setSavedDesigns((current) => {
      const updated = [next, ...current];
      writeStorage(updated);
      return updated;
    });
    return next;
  }, []);

  const deleteDesign = useCallback((id: number) => {
    setSavedDesigns((current) => {
      const updated = current.filter((design) => design.id !== id);
      writeStorage(updated);
      return updated;
    });
  }, []);

  return {
    savedDesigns,
    saveDesign,
    deleteDesign,
    isSaving: false,
  };
}
