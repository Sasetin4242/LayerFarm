import { useNavigate } from "react-router-dom";
import { Egg, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="w-20 h-20 rounded-2xl bg-brand-green/10 flex items-center justify-center mx-auto mb-6">
          <Egg className="w-10 h-10 text-brand-green" />
        </div>
        <h1 className="font-display text-6xl font-extrabold text-brand-green mb-2">404</h1>
        <h2 className="font-display text-2xl font-bold text-foreground mb-3">Page Not Found</h2>
        <p className="text-muted-foreground mb-8">The page you're looking for doesn't exist or has been moved.</p>
        <div className="flex gap-3 justify-center">
          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 border border-border text-foreground font-semibold px-5 py-2.5 rounded-xl hover:bg-muted transition-colors text-sm">
            <ArrowLeft className="w-4 h-4" />Go Back
          </button>
          <button onClick={() => navigate("/dashboard")} className="inline-flex items-center gap-2 bg-brand-green text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-brand-green-light transition-colors text-sm">
            <Home className="w-4 h-4" />Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
