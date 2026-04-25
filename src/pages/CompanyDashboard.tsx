import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { AddCompanyModal } from "@/components/AddCompanyModal";
import { Plus, ArrowLeft, MapPin, Clock, Building2, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CompanyRow {
  id: string;
  name: string;
  since: string | null;
  open_time: string;
  close_time: string;
  address_label: string;
}

interface TokenRow {
  id: string;
  number: number;
  status: "waiting" | "serving" | "served" | "cancelled";
  company_id: string;
}

const CompanyDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [tokens, setTokens] = useState<Record<string, TokenRow[]>>({});
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const { data: cs } = await supabase
      .from("companies").select("*").eq("owner_id", user.uid).order("created_at", { ascending: false });
    setCompanies(cs ?? []);
    const ids = (cs ?? []).map((c) => c.id);
    if (!ids.length) { setTokens({}); return; }
    const today = new Date().toISOString().slice(0, 10);
    const { data: ts } = await supabase
      .from("tokens").select("*").in("company_id", ids).eq("booked_for_date", today).order("number");
    const map: Record<string, TokenRow[]> = {};
    (ts ?? []).forEach((t) => { (map[t.company_id] ||= []).push(t as TokenRow); });
    setTokens(map);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  // realtime token updates
  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel("owner-tokens")
      .on("postgres_changes", { event: "*", schema: "public", table: "tokens" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, load]);

  const callNext = async (companyId: string) => {
    const list = tokens[companyId] ?? [];
    const currentServing = list.find((t) => t.status === "serving");
    const nextWaiting = list.find((t) => t.status === "waiting");
    if (currentServing) {
      await supabase.from("tokens").update({ status: "served" }).eq("id", currentServing.id);
    }
    if (nextWaiting) {
      await supabase.from("tokens").update({ status: "serving" }).eq("id", nextWaiting.id);
      toast.success(`Now serving #${nextWaiting.number}`);
    } else if (currentServing) {
      toast.success("Queue cleared");
    } else {
      toast("No tokens waiting");
    }
    load();
  };

  return (
    <div className="min-h-screen bg-gradient-warm">
      <header className="px-6 py-5 max-w-5xl mx-auto flex items-center justify-between">
        <button onClick={() => navigate("/")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition">
          <ArrowLeft className="h-4 w-4" /> <span className="text-sm font-medium">Home</span>
        </button>
        <h1 className="font-display font-bold text-lg">My companies</h1>
        <div className="w-16" />
      </header>

      <main className="max-w-5xl mx-auto px-6 pb-24">
        {companies.length === 0 ? (
          <div className="text-center py-16 md:py-24 animate-fade-in">
            <div className="h-20 w-20 rounded-3xl bg-card shadow-soft flex items-center justify-center mx-auto mb-6">
              <Building2 className="h-10 w-10 text-muted-foreground" />
            </div>
            <h2 className="text-2xl font-display font-bold mb-2">No companies yet</h2>
            <p className="text-muted-foreground mb-8 max-w-sm mx-auto">
              Tap the plus button to register your first company.
            </p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4 mt-2 animate-fade-in">
            {companies.map((c) => {
              const list = tokens[c.id] ?? [];
              const serving = list.find((t) => t.status === "serving");
              const waitingCount = list.filter((t) => t.status === "waiting").length;
              return (
                <div key={c.id} className="bg-card rounded-2xl p-5 shadow-soft border border-border hover:shadow-elevated transition">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-display font-bold text-lg">{c.name}</h3>
                      {c.since && <p className="text-xs text-muted-foreground">Since {c.since}</p>}
                    </div>
                  </div>
                  <div className="space-y-1.5 text-sm text-muted-foreground mb-4">
                    <div className="flex items-start gap-2">
                      <MapPin className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
                      <span className="line-clamp-2">{c.address_label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-primary" />
                      <span>{c.open_time} – {c.close_time}</span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-muted/50 p-3 mb-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground">Now serving</p>
                      <p className="font-display font-extrabold text-2xl">
                        {serving ? `#${serving.number}` : "—"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground flex items-center gap-1 justify-end"><Users className="h-3 w-3" />Waiting</p>
                      <p className="font-display font-extrabold text-2xl">{waitingCount}</p>
                    </div>
                  </div>

                  <Button onClick={() => callNext(c.id)} className="w-full bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-95">
                    Call next token
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        <Button
          onClick={() => setOpen(true)}
          size="icon"
          className="fixed bottom-8 right-8 h-16 w-16 rounded-full bg-gradient-primary text-primary-foreground shadow-glow hover:scale-110 transition-transform"
          aria-label="Add company"
        >
          <Plus className="h-7 w-7" />
        </Button>
      </main>

      <AddCompanyModal open={open} onOpenChange={setOpen} onCreated={load} />
    </div>
  );
};

export default CompanyDashboard;
