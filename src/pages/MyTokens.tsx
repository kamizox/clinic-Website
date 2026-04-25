import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Ticket, Loader2, MapPin, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface MyToken {
  id: string;
  number: number;
  status: "waiting" | "serving" | "served" | "cancelled";
  company_id: string;
  booked_for_date: string;
  companies: { name: string; address_label: string } | null;
}

const statusStyles: Record<string, string> = {
  waiting: "bg-muted text-foreground",
  serving: "bg-gradient-primary text-primary-foreground shadow-glow",
  served: "bg-secondary text-secondary-foreground",
  cancelled: "bg-destructive/10 text-destructive",
};

const MyTokens = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tokens, setTokens] = useState<MyToken[]>([]);
  const [aheadMap, setAheadMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("tokens")
      .select("id,number,status,company_id,booked_for_date,companies(name,address_label)")
      .eq("customer_id", user.uid)
      .order("created_at", { ascending: false });
    const list = (data ?? []) as unknown as MyToken[];
    setTokens(list);

    const ahead: Record<string, number> = {};
    await Promise.all(
      list.filter((t) => t.status === "waiting").map(async (t) => {
        const { count } = await supabase
          .from("tokens")
          .select("*", { count: "exact", head: true })
          .eq("company_id", t.company_id)
          .eq("booked_for_date", t.booked_for_date)
          .lt("number", t.number)
          .in("status", ["waiting", "serving"]);
        ahead[t.id] = count ?? 0;
      })
    );
    setAheadMap(ahead);
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!user) return;
    const ch = supabase.channel("my-tokens")
      .on("postgres_changes", { event: "*", schema: "public", table: "tokens" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, load]);

  const cancel = async (id: string) => {
    const { error } = await supabase.from("tokens").update({ status: "cancelled" }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Token cancelled");
    load();
  };

  return (
    <div className="min-h-screen bg-gradient-warm">
      <header className="px-6 py-5 max-w-3xl mx-auto flex items-center justify-between">
        <button onClick={() => navigate("/")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> <span className="text-sm font-medium">Home</span>
        </button>
        <h1 className="font-display font-bold text-lg">My tokens</h1>
        <div className="w-16" />
      </header>

      <main className="max-w-3xl mx-auto px-6 pb-16">
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : tokens.length === 0 ? (
          <div className="text-center py-16 animate-fade-in">
            <div className="h-20 w-20 rounded-3xl bg-card shadow-soft flex items-center justify-center mx-auto mb-6">
              <Ticket className="h-10 w-10 text-muted-foreground" />
            </div>
            <h2 className="text-2xl font-display font-bold mb-2">No tokens yet</h2>
            <p className="text-muted-foreground mb-6">Discover companies and grab your first token.</p>
            <Button onClick={() => navigate("/discover")} className="bg-gradient-primary text-primary-foreground shadow-glow">
              Discover companies
            </Button>
          </div>
        ) : (
          <div className="space-y-3 animate-fade-in">
            {tokens.map((t) => (
              <div key={t.id} className="bg-card rounded-2xl p-5 shadow-soft border border-border flex items-center gap-4">
                <div className={`h-20 w-20 rounded-2xl flex flex-col items-center justify-center shrink-0 ${statusStyles[t.status]}`}>
                  <span className="text-[10px] uppercase opacity-80">Token</span>
                  <span className="font-display font-extrabold text-2xl leading-none">#{t.number}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display font-bold text-lg truncate">{t.companies?.name ?? "Company"}</h3>
                  <p className="text-xs text-muted-foreground flex items-start gap-1 mt-0.5">
                    <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                    <span className="line-clamp-1">{t.companies?.address_label}</span>
                  </p>
                  <div className="mt-2 text-sm">
                    {t.status === "serving" && <span className="font-semibold text-primary">It's your turn now!</span>}
                    {t.status === "waiting" && (
                      <span className="text-muted-foreground">{aheadMap[t.id] ?? 0} ahead of you</span>
                    )}
                    {t.status === "served" && <span className="text-muted-foreground">Completed</span>}
                    {t.status === "cancelled" && <span className="text-muted-foreground">Cancelled</span>}
                  </div>
                </div>
                {(t.status === "waiting" || t.status === "serving") && (
                  <Button variant="ghost" size="icon" onClick={() => cancel(t.id)} aria-label="Cancel token">
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default MyTokens;
