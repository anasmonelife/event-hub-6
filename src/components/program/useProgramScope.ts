import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

export interface ProgramScopeData {
  id: string;
  name: string;
  panchayath_id: string | null;
  panchayaths: { name: string } | null;
}

export function useProgramScope() {
  const [searchParams] = useSearchParams();
  const programId = searchParams.get("programId");
  const query = useQuery({
    queryKey: ["program-scope", programId],
    enabled: Boolean(programId),
    queryFn: async () => {
      if (!programId) return null;
      const { data, error } = await supabase
        .from("programs")
        .select("id, name, panchayath_id, panchayaths(name)")
        .eq("id", programId)
        .maybeSingle();
      if (error) throw error;
      return data as ProgramScopeData | null;
    },
  });

  return {
    programId,
    panchayathId: query.data?.panchayath_id ?? null,
    panchayathName: query.data?.panchayaths?.name ?? null,
    program: query.data ?? null,
    isLoading: query.isLoading,
  };
}