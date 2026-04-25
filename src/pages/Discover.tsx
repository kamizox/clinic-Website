import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Search, MapPin, Clock, Ticket, Loader2, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

interface CompanyRow {
  id: string;
  name: string;
  since: string | null;
  open_time: string;
  close_time: string;
  address_label: string;
}

const Discover = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [waiting, setWaiting] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("companies").select("*").order("created_at", { ascending: false });
    setCompanies(data ?? []);
    if (data?.length) {
      const today = new Date().toISOString().slice(0, 10);
      const { data: ts } = await supabase
        .from("tokens")
        .select("company_id,status")
        .in("company_id", data.map((c) => c.id))
        .eq("booked_for_date", today)
        .eq("status", "waiting");
      const map: Record<string, number> = {};
      (ts ?? []).forEach((t) => { map[t.company_id] = (map[t.company_id] ?? 0) + 1; });
      setWaiting(map);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return companies;
    return companies.filter((c) => c.name.toLowerCase().includes(s) || c.address_label.toLowerCase().includes(s));
  }, [companies, q]);

  const book = async (companyId: string) => {
    if (!user) return;
    setBookingId(companyId);
    const today = new Date().toISOString().slice(0, 10);

    // Get next token number for this company today
    const { data: existing } = await supabase
      .from("tokens")
      .select("number")
      .eq("company_id", companyId)
      .eq("booked_for_date", today)
      .order("number", { ascending: false })
      .limit(1);

    const nextNumber = existing && existing.length > 0 ? existing[0].number + 1 : 1;

    const { error } = await supabase.from("tokens").insert({
      company_id: companyId,
      customer_id: user.uid,
      number: nextNumber,
      status: "waiting",
      booked_for_date: today,
    });

    setBookingId(null);
    if (error) return toast.error(error.message);
    toast.success(`Token #${nextNumber} booked!`);
    navigate("/my-tokens");
  };

  return (
    <div className="min-h-screen bg-gradient-warm">
      <header className="px-6 py-5 max-w-5xl mx-auto flex items-center justify-between">
        <button onClick={() => navigate("/")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> <span className="text-sm font-medium">Home</span>
        </button>
        <h1 className="font-display font-bold text-lg">Discover</h1>
        <button onClick={() => navigate("/my-tokens")} className="text-sm font-medium text-primary hover:underline">
          My tokens
        </button>
      </header>

      <main className="max-w-5xl mx-auto px-6 pb-16">
        <div className="relative mb-6 animate-fade-in">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search companies or location…" className="pl-10 h-12" />
        </div>

        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 animate-fade-in">
            <div className="h-20 w-20 rounded-3xl bg-card shadow-soft flex items-center justify-center mx-auto mb-6">
              <Search className="h-10 w-10 text-muted-foreground" />
            </div>
            <h2 className="text-2xl font-display font-bold mb-2">No companies found</h2>
            <p className="text-muted-foreground">Try a different search term.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4 animate-fade-in">
            {filtered.map((c) => (
              <div key={c.id} className="bg-card rounded-2xl p-5 shadow-soft border border-border hover:shadow-elevated transition">
                <div className="flex items-start justify-between mb-3 gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-lg truncate">{c.name}</h3>
                    {c.since && <p className="text-xs text-muted-foreground">Since {c.since}</p>}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10px] uppercase text-muted-foreground flex items-center gap-1 justify-end"><Users className="h-3 w-3" /> Waiting</p>
                    <p className="font-display font-extrabold text-xl">{waiting[c.id] ?? 0}</p>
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
                <Button
                  onClick={() => book(c.id)}
                  disabled={bookingId === c.id}
                  className="w-full bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-95"
                >
                  {bookingId === c.id ? <Loader2 className="h-4 w-4 animate-spin" /> : (<><Ticket className="h-4 w-4 mr-1" /> Grab a token</>)}
                </Button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Discover;
