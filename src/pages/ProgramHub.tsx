import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  CreditCard,
  MapPin,
  PackageCheck,
  ReceiptText,
  Store,
  UserPlus,
  Users,
  Utensils,
} from "lucide-react";
import { PageLayout } from "@/components/layout/PageLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type Program = Tables<"programs"> & { panchayaths: { name: string } | null };

const modules = [
  { title: "Customer Registration", description: "Attendee registrations for this program", icon: UserPlus, href: "/customer-registration", tone: "text-primary" },
  { title: "Stall Enquiries", description: "Applications and follow-up for this event", icon: ClipboardList, href: "/stall-enquiry", tone: "text-accent-foreground" },
  { title: "Stall Booking & Food Court", description: "Stalls, products, and counters", icon: Store, href: "/food-court", tone: "text-warning" },
  { title: "Stall Billing", description: "Bills, receipts, and sales returns", icon: ReceiptText, href: "/billing", tone: "text-primary" },
  { title: "Food Coupon Booking", description: "Lunch bookings for this event", icon: Utensils, href: "/food-coupon", tone: "text-success" },
  { title: "Accounts & Cash Flow", description: "Collections, payments, and balance", icon: CreditCard, href: "/accounts", tone: "text-destructive" },
  { title: "Team Management", description: "Officials, volunteers, and shifts", icon: Users, href: "/team", tone: "text-accent-foreground" },
  { title: "Registrations & Receipts", description: "Employment and stall registration receipts", icon: PackageCheck, href: "/billing", tone: "text-warning" },
];

const countRows = async (table: "stalls" | "billing_transactions" | "stall_enquiries" | "customer_registrations" | "food_coupon_bookings" | "team_members", programId: string) => {
  const { count, error } = await supabase.from(table).select("id", { count: "exact", head: true }).eq("program_id", programId);
  if (error) throw error;
  return count || 0;
};

export default function ProgramHub() {
  const { programId = "" } = useParams();
  const { data: program, isLoading } = useQuery({
    queryKey: ["program-hub", programId],
    enabled: Boolean(programId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("programs")
        .select("*, panchayaths(name)")
        .eq("id", programId)
        .maybeSingle();
      if (error) throw error;
      return data as Program | null;
    },
  });
  const { data: stats } = useQuery({
    queryKey: ["program-hub-stats", programId],
    enabled: Boolean(programId && program),
    queryFn: async () => {
      const [stalls, billing, enquiries, customers, foodBookings, team, billRows] = await Promise.all([
        countRows("stalls", programId),
        countRows("billing_transactions", programId),
        countRows("stall_enquiries", programId),
        countRows("customer_registrations", programId),
        countRows("food_coupon_bookings", programId),
        countRows("team_members", programId),
        supabase.from("billing_transactions").select("total").eq("program_id", programId),
      ]);
      if (billRows.error) throw billRows.error;
      return {
        stalls,
        billing,
        enquiries,
        customers,
        foodBookings,
        team,
        billedAmount: (billRows.data || []).reduce((total, bill) => total + Number(bill.total || 0), 0),
      };
    },
  });

  if (isLoading) {
    return <PageLayout><div className="container flex min-h-[50vh] items-center justify-center text-muted-foreground">Loading program…</div></PageLayout>;
  }
  if (!program) return <PageLayout><div className="container py-16 text-center"><h1 className="text-2xl font-semibold">Program not found</h1><Link to="/" className="mt-4 inline-block"><Button variant="outline">Back to programs</Button></Link></div></PageLayout>;

  const nowDate = new Date().toISOString().slice(0, 10);
  const status = program.date < nowDate ? "Completed" : program.date === nowDate ? "Today" : "Upcoming";
  const eventArea = program.panchayaths?.name || program.venue;
  const dateLabel = new Date(`${program.date}T12:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
  const statsItems = [
    { label: "Attendees", value: stats?.customers ?? "—", icon: UserPlus },
    { label: "Enquiries", value: stats?.enquiries ?? "—", icon: ClipboardList },
    { label: "Active stalls", value: stats?.stalls ?? "—", icon: Store },
    { label: "Coupon bookings", value: stats?.foodBookings ?? "—", icon: Utensils },
  ];

  return (
    <PageLayout>
      <section className="border-b border-border bg-muted/30">
        <div className="container py-5">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> All programs
          </Link>
          <div className="mt-5 flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-3xl">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge variant={status === "Completed" ? "secondary" : "default"}>{status}</Badge>
                <span className="text-sm text-muted-foreground">{dateLabel} · {program.start_time.slice(0, 5)}–{program.end_time.slice(0, 5)}</span>
              </div>
              <h1 className="text-3xl font-bold text-foreground">{program.name}</h1>
              <p className="mt-2 flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4" />{eventArea}{program.venue !== eventArea ? ` · ${program.venue}` : ""}</p>
              {program.description && <p className="mt-3 text-muted-foreground">{program.description}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${program.venue}, ${eventArea}`)}`} target="_blank" rel="noreferrer">
                <Button variant="outline"><MapPin className="mr-2 h-4 w-4" />Open map</Button>
              </a>
              <Link to="/programs"><Button variant="ghost"><CalendarDays className="mr-2 h-4 w-4" />Manage programs</Button></Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-7">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statsItems.map(({ label, value, icon: Icon }) => (
            <Card key={label}>
              <CardContent className="flex items-center justify-between p-4">
                <div><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p></div>
                <Icon className="h-5 w-5 text-muted-foreground" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-y border-border py-3">
          <p className="text-sm text-muted-foreground">Program activity</p>
          <p className="font-medium">₹{(stats?.billedAmount ?? 0).toLocaleString()} billed <span className="mx-2 text-muted-foreground">·</span>{stats?.billing ?? 0} bills <span className="mx-2 text-muted-foreground">·</span>{stats?.team ?? 0} team members</p>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {modules.map(({ title, description, icon: Icon, href, tone }) => {
            const target = `${href}?programId=${encodeURIComponent(programId)}`;
            return (
              <Link key={title} to={target} className="group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Card className="h-full transition-colors group-hover:border-primary/50">
                  <CardContent className="flex h-full flex-col p-5">
                    <Icon className={`h-5 w-5 ${tone}`} />
                    <h2 className="mt-4 font-semibold">{title}</h2>
                    <p className="mt-1 flex-1 text-sm text-muted-foreground">{description}</p>
                    <span className="mt-4 text-sm font-medium text-primary">Open <span aria-hidden="true">→</span></span>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
        <div className="mt-8 flex flex-wrap gap-3 border-t border-border pt-5">
          <Link to="/survey"><Button variant="outline"><ClipboardList className="mr-2 h-4 w-4" />Survey</Button></Link>
          <Link to="/photo-gallery"><Button variant="outline"><BriefcaseBusiness className="mr-2 h-4 w-4" />Photo Gallery</Button></Link>
        </div>
      </section>
    </PageLayout>
  );
}