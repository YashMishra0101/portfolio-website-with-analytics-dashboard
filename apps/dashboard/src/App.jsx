import { useEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "./firebase";
import Login from "./pages/Login";
import Layout from "./components/Layout";
import Summary from "./pages/Summary";
import Visitors from "./pages/Visitors";
import ContentManager from "./pages/ContentManager";
import Security from "./pages/Security";
import OwnerActivity from "./pages/OwnerActivity";
import VisitorManagement from "./pages/VisitorManagement";
import { AuthProvider, useAuth } from "./context/AuthProvider";
import { clearStoredAdminSession } from "./utils/sessionIdentity";

// ─── Global Auth Loading Screen ───────────────────────────────────────────────
// Shown while Firebase resolves the auth state on app load.
// Prevents login page from flashing for authenticated users.
const AuthLoadingScreen = () => (
  <div
    className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center"
    style={{
      backgroundImage:
        "radial-gradient(circle at center, #18181b 0%, #09090b 100%)",
    }}
  >
    {/* Scanline overlay — matches Login page aesthetic */}
    <div
      className="pointer-events-none fixed inset-0 z-0 opacity-[0.04]"
      style={{
        backgroundImage:
          "linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))",
        backgroundSize: "100% 2px, 3px 100%",
      }}
    />

    <div className="relative z-10 flex flex-col items-center gap-6">
      {/* Animated logo mark */}
      <div className="relative w-14 h-14 flex items-center justify-center">
        {/* Outer spinning ring */}
        <div className="absolute inset-0 border-2 border-emerald-600/30 rounded-full" />
        <div className="absolute inset-0 border-t-2 border-emerald-500 rounded-full animate-spin" />
        {/* Inner pulsing dot */}
        <div className="w-3 h-3 bg-emerald-500 rounded-sm animate-pulse" />
      </div>

      {/* Status text */}
      <div className="flex flex-col items-center gap-1">
        <p className="text-emerald-500 font-mono text-[11px] uppercase tracking-[0.3em] font-bold">
          Authenticating
        </p>
        {/* Animated dots */}
        <div className="flex gap-1 mt-1">
          <span
            className="w-1 h-1 bg-emerald-600 rounded-full animate-bounce"
            style={{ animationDelay: "0ms" }}
          />
          <span
            className="w-1 h-1 bg-emerald-600 rounded-full animate-bounce"
            style={{ animationDelay: "150ms" }}
          />
          <span
            className="w-1 h-1 bg-emerald-600 rounded-full animate-bounce"
            style={{ animationDelay: "300ms" }}
          />
        </div>
      </div>

      <p className="text-zinc-600 font-mono text-[9px] uppercase tracking-[0.2em]">
        Portfolio Monitor · Secure Gateway
      </p>
    </div>
  </div>
);

function AuthRetryScreen({ retry }) {
  const [retrying, setRetrying] = useState(false);

  async function handleRetry() {
    setRetrying(true);
    try {
      await retry();
    } finally {
      setRetrying(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-zinc-950 p-4">
      <div className="tactical-card w-full max-w-sm space-y-4 p-6 text-zinc-100">
        <h1 className="tactical-header text-sm">Session check unavailable</h1>
        <p role="status" className="text-xs text-zinc-400">
          {retrying ? "Checking your session…" : "The dashboard is locked until Firebase can verify your session."}
        </p>
        <button type="button" onClick={handleRetry} disabled={retrying}
          className="border border-emerald-700 bg-emerald-950 px-3 py-2 text-xs font-semibold text-emerald-300 hover:border-emerald-400 disabled:opacity-50">
          {retrying ? "Checking…" : "Retry session check"}
        </button>
      </div>
    </main>
  );
}

const ProtectedRoute = ({ children }) => {
  const { user, status, isMfaVerified } = useAuth();

  useEffect(() => {
    if (user && auth.currentUser === user && (status === "unverified" || status === "invalid")) {
      signOut(auth)
        .then(() => {
          try {
            localStorage.removeItem("securityKeyVerified");
            sessionStorage.removeItem("securityKeyVerified");
          } catch {
            // ignore storage errors
          }
          clearStoredAdminSession();
        })
        .catch(console.error);
    }
  }, [status, user]);

  if (status === "checking") {
    return <AuthLoadingScreen />;
  }

  // No Firebase session or password-only session without server-verified MFA
  if (!user || !isMfaVerified) {
    return <Navigate to="/" replace />;
  }

  return children;
};

function AppRoutes() {
  const { status, refreshAuthState } = useAuth();

  if (status === "restoring") {
    return <AuthLoadingScreen />;
  }

  if (status === "unavailable") {
    return <AuthRetryScreen retry={refreshAuthState} />;
  }

  return (
    <Routes>
      <Route path="/" element={<Login />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="analytics" replace />} />
        <Route path="analytics" element={<Summary />} />
        <Route path="visitors" element={<Visitors />} />
        <Route path="content" element={<ContentManager />} />
        <Route path="security" element={<Security />} />
        <Route path="owner-activity" element={<OwnerActivity />} />
        <Route path="visitor-management" element={<VisitorManagement />} />
      </Route>
    </Routes>
  );
}

// ─── Root App ──────────────────────────────────────────────────────────────────
function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
