import { ReactNode } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { PageLayout } from "@/components/layout/PageLayout";
import { supabase } from "@/integrations/supabase/client";

export function ProgramOnlyAccess({ children }: { children: ReactNode }) {
  const [searchParams] = useSearchParams();
  const programId = searchParams.get("programId");
  const { data: program, isLoading } = useQuery({
    queryKey: ["public-program-access", programId],
    enabled: Boolean(programId),
    queryFn: async () => {
      if (!programId) return null;
      const { data, error } = await supabase.from("programs").select("id").eq("id", programId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  if (!programId) return <Navigate to="/" replace />;
  if (isLoading) {
    return (
      <PageLayout>
        <div className="container flex min-h-[50vh] items-center justify-center text-muted-foreground">Loading program…</div>
      </PageLayout>
    );
  }
  if (!program) return <Navigate to="/" replace />;
  return children;
}