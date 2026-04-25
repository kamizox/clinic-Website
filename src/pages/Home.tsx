import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Building2, Search, LogOut, LayoutDashboard, Ticket } from "lucide-react";

const Home = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const displayName = user?.displayName || user?.email?.split("@")[0] || "there";

  return (
    <div className="min-h-screen bg-gradient-warm bg-gradient-hero">
      <header className="px-6 py-5 flex items-center justify-between max-w-5xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-xl bg-gradient-primary flex items-center justify-center shadow-glow">
            <LayoutDashboard className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display font-extrabold text-xl text-primary">QueueFlow</span>
        </div>
        <div className="flex items-center gap-3">
          {user?.photoURL && (
            <img src={user.photoURL} alt="avatar" className="h-8 w-8 rounded-full border-2 border-primary/30" />
          )}
          <span className="text-sm font-medium hidden sm:inline">{displayName}</span>
          <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 pb-16 pt-6 md:pt-12">
        <div className="text-center mb-10 animate-fade-in">
          <h1 className="text-4xl md:text-5xl font-display font-extrabold tracking-tight">
            Hey {displayName?.split(" ")[0]} 👋
          </h1>
          <p className="text-muted-foreground mt-3 text-lg">What would you like to do today?</p>
        </div>

        <div className="grid md:grid-cols-2 gap-5 animate-fade-in">
          <button
            onClick={() => navigate("/company")}
            className="group text-left bg-card hover:bg-card rounded-3xl p-8 shadow-soft hover:shadow-elevated transition-all border border-border hover:border-primary/40 hover:-translate-y-1 duration-300"
          >
            <div className="h-14 w-14 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow mb-5 group-hover:scale-110 transition-transform">
              <Building2 className="h-7 w-7 text-primary-foreground" />
            </div>
            <h2 className="text-2xl font-display font-bold mb-2">Are you a company?</h2>
            <p className="text-muted-foreground">Register your business and manage your daily queues.</p>
            <span className="inline-block mt-4 text-primary font-semibold group-hover:translate-x-1 transition-transform">
              Company Dashboard →
            </span>
          </button>

          <button
            onClick={() => navigate("/discover")}
            className="group text-left bg-secondary text-secondary-foreground rounded-3xl p-8 shadow-soft hover:shadow-elevated transition-all border border-secondary hover:-translate-y-1 duration-300"
          >
            <div className="h-14 w-14 rounded-2xl bg-accent flex items-center justify-center mb-5 group-hover:scale-110 transition-transform">
              <Search className="h-7 w-7 text-accent-foreground" />
            </div>
            <h2 className="text-2xl font-display font-bold mb-2">Looking for a token?</h2>
            <p className="text-secondary-foreground/70">Find businesses near you and grab your spot in the queue.</p>
            <span className="inline-block mt-4 text-accent font-semibold group-hover:translate-x-1 transition-transform">
              Discover →
            </span>
          </button>
        </div>

        <div className="text-center mt-8 animate-fade-in">
          <Button variant="ghost" onClick={() => navigate("/my-tokens")} className="text-muted-foreground">
            <Ticket className="h-4 w-4 mr-2" /> View my tokens
          </Button>
        </div>
      </main>
    </div>
  );
};

export default Home;
