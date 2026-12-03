import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ProgramFilter() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedProgram = searchParams.get("programId") || "all";
  const { data: programs = [] } = useQuery({
    queryKey: ["program-filter-options"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("programs")
        .select("id, name, panchayaths(name)")
        .order("date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const value = programs.some((program) => program.id === selectedProgram) ? selectedProgram : "all";

  return (
    <div className="flex min-w-56 flex-col gap-2">
      <Label htmlFor="program-filter">Program</Label>
      <Select
        value={value}
        onValueChange={(nextValue) => {
          const nextParams = new URLSearchParams(searchParams);
          if (nextValue === "all") nextParams.delete("programId");
          else nextParams.set("programId", nextValue);
          setSearchParams(nextParams);
        }}
      >
        <SelectTrigger id="program-filter">
          <SelectValue placeholder="Choose a program" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Programs</SelectItem>
          {programs.map((program) => (
            <SelectItem key={program.id} value={program.id}>
              {program.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}