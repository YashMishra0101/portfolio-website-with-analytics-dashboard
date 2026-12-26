import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import {
  signInWithEmailAndPassword,
  signInWithCustomToken,
  signOut,
} from "firebase/auth";
import { db, auth } from "../firebase";
import { useAuth } from "../context/AuthProvider";
import { UAParser } from "ua-parser-js";
import { ShieldCheck, AlertTriangle, Key } from "lucide-react";
import {
  clearStoredAdminSession,
  createAdminSession,
  persistAdminSession,
} from "../utils/sessionIdentity";

export default function Login() {
  const [formData, setFormData] = useState({ email: "", pass: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("idle"); // 'idle', 'verifying', 'success', 'security-key'
  const [securityKey, setSecurityKey] = useState("");
  const [securityKeyError, setSecurityKeyError] = useState("");
  const [keyAttempts, setKeyAttempts] = useState(0);
  const [loginData, setLoginData] = useState(null); // Store login data for logging after security key
  const { user, isMfaVerified, refreshAuthState } = useAuth();
  // Synchronous guard: prevents duplicate submissions from rapid double-clicks.
  const isSubmittingRef = useRef(false);
  const navigate = useNavigate();

  // Only redirect when Firebase holds a server-verified custom-token session (MFA passed).
  useEffect(() => {
    if (user && isMfaVerified) {
      navigate("/dashboard", { replace: true });
    }
  }, [user, isMfaVerified, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setStatus("verifying");

    await processAuthentication();
  };

  const processAuthentication = async () => {
    // STEP 1: Verify credentials FIRST (fast)
    let credentialsValid = false;
    try {
      await signInWithEmailAndPassword(auth, formData.email, formData.pass);
      credentialsValid = true;
    } catch (authErr) {
      console.error(authErr);
    }

    // If credentials are wrong, fail immediately (no IP fetch needed)
    if (!credentialsValid) {
      setError("Invalid credentials.");
      setLoading(false);
      setStatus("idle");
      return;
    }

    // STEP 2: Only fetch IP data if credentials are correct
    const ipData = await (async () => {
      try {
        const res = await fetch("https://ipapi.co/json/");
        if (!res.ok) throw new Error("ipapi failed");
        return await res.json();
      } catch {
        try {
          const res = await fetch("https://api.db-ip.com/v2/free/self");
          if (!res.ok) throw new Error("db-ip failed");
          const d = await res.json();
          return { ip: d.ipAddress, city: d.city, country_name: d.countryName };
        } catch {
          try {
            const res = await fetch("https://api.ipify.org?format=json");
            if (!res.ok) throw new Error("ipify failed");
            const d = await res.json();
            return { ip: d.ip };
          } catch {
            return { ip: "unknown" };
          }
        }
      }
    })();

    const ip = ipData.ip || "unknown";
    const city = ipData.city || "Unknown";
    const country = ipData.country_name || "Unknown";
    const lat = ipData.latitude || null;
    const lng = ipData.longitude || null;

    // Parse User Agent
    const parser = new UAParser(navigator.userAgent);
    let result = parser.getResult();

    let deviceType = result.device.type || "desktop";
    let os = `${result.os.name || "Unknown OS"} ${result.os.version || ""}`;
    let browser = `${result.browser.name || "Unknown Browser"}`;
    let deviceModel = result.device.model
      ? `${result.device.vendor || ""} ${result.device.model}`
      : "PC/Mac";

    // @ts-ignore
    if (navigator.userAgentData) {
      // @ts-ignore
      const platform = navigator.userAgentData.platform;
      if (platform === "Windows") {
        os = "Windows 11";
        deviceType = "desktop";
        deviceModel = "PC";
      }
    }

    if (navigator.userAgent.includes("Windows")) {
      deviceType = "desktop";
      if (!os.includes("Windows")) os = "Windows";
      deviceModel = "PC";
    }

    // Store login data for logging after security key verification
    setLoginData({
      role: "admin",
      userId: formData.email,
      ip,
      city,
      country,
      location: lat && lng ? { lat, lng } : null,
      device: {
        type: deviceType,
        os,
        browser,
        model: deviceModel,
      },
      userAgent: (navigator.userAgent || "").slice(0, 512),
    });

    // Proceed to security key verification
    setStatus("security-key");
    setLoading(false);
  };

  const handleSecurityKeySubmit = async (e) => {
    // Synchronous double-submit guard — must be checked before any await
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setSecurityKeyError("");
    setLoading(true);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        isSubmittingRef.current = false;
        setSecurityKeyError("Session expired. Please sign in again.");
        setStatus("idle");
        setLoading(false);
        return;
      }

      const idToken = await currentUser.getIdToken();
      const response = await fetch("/api/verify-mfa", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          securityKey,
          meta: loginData
            ? {
                userId: loginData.userId,
                ip: loginData.ip,
                city: loginData.city,
                country: loginData.country,
                deviceType: loginData.device?.type,
                os: loginData.device?.os,
                browser: loginData.device?.browser,
                model: loginData.device?.model,
              }
            : {},
        }),
      });

      const payload = await response.json().catch(() => ({}));

      if (response.ok && typeof payload.customToken === "string") {
        // Exchange server-issued custom token so sign_in_provider becomes 'custom'.
        // Firestore rules enforce sign_in_provider == 'custom' server-side.
        await signInWithCustomToken(auth, payload.customToken);
        await refreshAuthState();

        const session = createAdminSession();
        if (loginData) {
          try {
            await addDoc(collection(db, "admin_logs"), {
              action: "LOGIN",
              status: "SUCCESS",
              ...loginData,
              sessionId: session.id,
              clientId: session.clientId,
              displayMode: session.displayMode,
              sessionStartedAt: session.startedAt,
              timestamp: serverTimestamp(),
            });
          } catch (err) {
            console.error("Log fail", err?.code || err?.message);
          }
        }

        persistAdminSession(session);
        try {
          localStorage.removeItem("securityKeyVerified");
        } catch {
          // ignore storage errors
        }

        isSubmittingRef.current = false;
        setStatus("success");
        setLoading(false);
        setTimeout(() => navigate("/dashboard", { replace: true }), 600);
        return;
      }

      if (response.status === 404) {
        isSubmittingRef.current = false;
        setSecurityKeyError(
          "Verification endpoint (/api/verify-mfa) not found. Restart dev server or deploy to Vercel."
        );
        setLoading(false);
        return;
      }

      if (response.status >= 500 || response.ok) {
        isSubmittingRef.current = false;
        setSecurityKeyError("The verification service is temporarily unavailable. Please try again later.");
        setLoading(false);
        return;
      }

      // Failed verification (401 / 429 / 403)
      const newAttempts = keyAttempts + 1;
      setKeyAttempts(newAttempts);
      const shouldTerminate =
        response.status === 429 ||
        response.status === 403 ||
        payload.attemptsRemaining === 0 ||
        newAttempts >= 5;

      if (shouldTerminate) {
        isSubmittingRef.current = false;
        setSecurityKeyError(
          payload.error || "Too many failed attempts. Session terminated."
        );
        setLoading(false);
        await signOut(auth);
        clearStoredAdminSession();
        try {
          localStorage.removeItem("securityKeyVerified");
          sessionStorage.removeItem("securityKeyVerified");
        } catch {
          // ignore storage errors
        }
        setTimeout(() => {
          setStatus("idle");
          setSecurityKey("");
          setSecurityKeyError("");
          setKeyAttempts(0);
          setFormData({ email: "", pass: "" });
          setLoginData(null);
        }, 2000);
      } else {
        isSubmittingRef.current = false;
        setSecurityKeyError(
          payload.error || "Invalid Security Key. Please try again."
        );
        setLoading(false);
        setSecurityKey("");
      }
    } catch (err) {
      console.error("Security key verification error:", err);
      isSubmittingRef.current = false;
      setSecurityKeyError("Verification failed. Please try again.");
      setLoading(false);
    }
  };

  const handleBackToLogin = async () => {
    await signOut(auth);
    try {
      localStorage.removeItem("securityKeyVerified");
      sessionStorage.removeItem("securityKeyVerified");
    } catch {
      // ignore storage errors
    }
    clearStoredAdminSession();
    setStatus("idle");
    setSecurityKey("");
    setSecurityKeyError("");
    setKeyAttempts(0);
    // formData is NOT cleared here, allowing persistence
    setLoginData(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 p-4 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-900 via-zinc-950 to-black">
      {/* Scanline Effect Overlay */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-5"
        style={{
          backgroundImage:
            "linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))",
          backgroundSize: "100% 2px, 3px 100%",
        }}
      ></div>

      <div className="w-full max-w-md tactical-card p-8 border-t-4 border-t-emerald-700 relative z-10">
        {/* Security Key Verification Screen */}
        {status === "security-key" && (
          <>
            <div className="mb-8 border-b border-zinc-800 pb-6 text-center">
              <div className="inline-flex items-center gap-2 text-amber-500 mb-2 border border-amber-900/30 bg-amber-900/10 px-3 py-1 rounded-none">
                <Key size={14} />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
                  Security Verification
                </span>
              </div>
              <h1 className="text-2xl font-bold text-white uppercase tracking-widest mt-2 font-mono">
                Enter Security Key
              </h1>
              <p className="text-zinc-500 text-[10px] uppercase tracking-wider mt-1">
                Additional verification required
              </p>
            </div>

            {securityKeyError && (
              <div className="mb-6 p-3 bg-red-900/20 border-l-2 border-red-600 flex items-start gap-3 text-red-400 text-xs font-mono">
                <AlertTriangle className="shrink-0" size={16} />
                <span className="font-bold uppercase">{securityKeyError}</span>
              </div>
            )}

            <form onSubmit={handleSecurityKeySubmit} className="space-y-6">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">
                  Security Key
                </label>
                <input
                  type="password"
                  required
                  autoComplete="one-time-code"
                  className="tactical-input"
                  placeholder="Enter your security key"
                  value={securityKey}
                  onChange={(e) => setSecurityKey(e.target.value)}
                  autoFocus
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full btn-tactical mt-4"
              >
                {loading ? "VERIFYING..." : "VERIFY & ACCESS"}
              </button>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="w-full text-zinc-500 text-xs hover:text-zinc-300 transition-colors mt-2"
              >
                ← Back to Login
              </button>
            </form>

            <div className="mt-8 pt-4 border-t border-zinc-800 text-center">
              <p className="text-[9px] text-zinc-600 font-mono uppercase tracking-widest">
                SECURITY: TWO-FACTOR AUTHENTICATION ENABLED
              </p>
            </div>
          </>
        )}

        {/* Main Login Screen */}
        {status !== "security-key" && (
          <>
            {/* Top Warning Banner */}
            <div className="mb-8 border-b border-zinc-800 pb-6 text-center">
              <div className="inline-flex items-center gap-2 text-emerald-600 mb-2 border border-emerald-900/30 bg-emerald-900/10 px-3 py-1 rounded-none">
                <ShieldCheck size={14} />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em]">
                  Secure Gateway
                </span>
              </div>
              <h1 className="text-2xl font-bold text-white uppercase tracking-widest mt-2 font-mono">
                Admin Login
              </h1>
              <p className="text-zinc-500 text-[10px] uppercase tracking-wider mt-1">
                Authorized Access Only
              </p>
            </div>

            {error && (
              <div className="mb-6 p-3 bg-red-900/20 border-l-2 border-red-600 flex items-start gap-3 text-red-400 text-xs font-mono">
                <AlertTriangle className="shrink-0" size={16} />
                <span className="font-bold uppercase">ACCESS DENIED: {error}</span>
              </div>
            )}

            {status === "success" && (
              <div className="mb-6 p-3 bg-emerald-900/30 border-l-2 border-emerald-500 flex items-center gap-3 text-emerald-400 text-xs font-mono">
                <div className="w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center">
                  <div className="w-1.5 h-2.5 border-r-2 border-b-2 border-black rotate-45 mb-0.5"></div>
                </div>
                <span className="uppercase font-bold tracking-wider">
                  Login Successful. Redirecting...
                </span>
              </div>
            )}

            {loading && status === "verifying" && (
              <div className="mb-6 p-3 bg-emerald-900/10 border-l-2 border-emerald-500/50 flex items-center gap-3 text-emerald-400 text-xs font-mono">
                <div className="flex flex-col gap-1 w-full">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-emerald-500 animate-ping rounded-full" />
                    <span className="uppercase font-bold tracking-wider">
                      Authenticating...
                    </span>
                  </div>
                  <span className="text-zinc-400 text-[10px] pl-4">
                    Verifying credentials. Please wait.
                  </span>
                </div>
              </div>
            )}

            {!loading && status !== "success" && (
              <form onSubmit={handleLogin} className="space-y-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    className="tactical-input"
                    placeholder="Email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    className="tactical-input"
                    placeholder="PASSWORD"
                    value={formData.pass}
                    onChange={(e) =>
                      setFormData({ ...formData, pass: e.target.value })
                    }
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full btn-tactical mt-4"
                >
                  ACCESS DASHBOARD
                </button>
              </form>
            )}

            <div className="mt-8 pt-4 border-t border-zinc-800 text-center">
              <p className="text-[9px] text-zinc-600 font-mono uppercase tracking-widest">
                SECURITY: TWO-FACTOR AUTHENTICATION ENABLED
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
