import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type CreateDesignRequest, type UpdateDesignRequest } from "@shared/routes";
import { useToast } from "./use-toast";

// GET /api/designs
export function useDesigns() {
  return useQuery({
    queryKey: [api.designs.list.path],
    queryFn: async () => {
      const res = await fetch(api.designs.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch designs");
      return api.designs.list.responses[200].parse(await res.json());
    },
  });
}

// GET /api/designs/:id
export function useDesign(id: number | null) {
  return useQuery({
    queryKey: [api.designs.get.path, id],
    enabled: !!id,
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.designs.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch design");
      return api.designs.get.responses[200].parse(await res.json());
    },
  });
}

// POST /api/designs
export function useCreateDesign() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateDesignRequest) => {
      const validated = api.designs.create.input.parse(data);
      const res = await fetch(api.designs.create.path, {
        method: api.designs.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.designs.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create design");
      }
      return api.designs.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.designs.list.path] });
      toast({ title: "Design saved", description: "Your container design has been saved." });
    },
    onError: (err) => {
      toast({ 
        title: "Error saving design", 
        description: err.message, 
        variant: "destructive" 
      });
    }
  });
}

// PUT /api/designs/:id
export function useUpdateDesign() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: number } & UpdateDesignRequest) => {
      const validated = api.designs.update.input.parse(updates);
      const url = buildUrl(api.designs.update.path, { id });
      
      const res = await fetch(url, {
        method: api.designs.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const error = api.designs.update.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        if (res.status === 404) throw new Error("Design not found");
        throw new Error("Failed to update design");
      }
      return api.designs.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.designs.list.path] });
      toast({ title: "Design updated", description: "Your changes have been saved." });
    },
    onError: (err) => {
      toast({ 
        title: "Update failed", 
        description: err.message, 
        variant: "destructive" 
      });
    }
  });
}

// DELETE /api/designs/:id
export function useDeleteDesign() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.designs.delete.path, { id });
      const res = await fetch(url, { 
        method: api.designs.delete.method, 
        credentials: "include" 
      });
      
      if (res.status === 404) throw new Error("Design not found");
      if (!res.ok) throw new Error("Failed to delete design");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.designs.list.path] });
      toast({ title: "Design deleted" });
    },
    onError: (err) => {
      toast({ 
        title: "Delete failed", 
        description: err.message, 
        variant: "destructive" 
      });
    }
  });
}
