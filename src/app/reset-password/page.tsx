"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { Store, Lock, Eye, EyeOff, ArrowRight, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

export default function VendorResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [hasRecoverySession, setHasRecoverySession] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data?.session) {
        setHasRecoverySession(true);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || (session && event === "SIGNED_IN")) {
        setHasRecoverySession(true);
      }
    });

    const timer = setTimeout(async () => {
      if (!active) return;
      const { data } = await supabase.auth.getSession();
      setHasRecoverySession(Boolean(data?.session));
    }, 900);

    return () => {
      active = false;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError(updateErr.message || "Could not update password. Your reset link may have expired.");
      } else {
        setSuccess(true);
        setTimeout(() => {
          router.replace("/login");
        }, 1800);
      }
    } catch (err: any) {
      setError(err?.message || "Unexpected error updating password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "24px", background: "#FAF6F0", color: "#2A1713" }}>
      <div style={{ width: "100%", maxWidth: "430px", background: "#FFFFFF", borderRadius: "24px", padding: "32px", boxShadow: "0 20px 50px rgba(42, 23, 19, 0.1)", border: "1px solid #EAE0CD" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "20px" }}>
          <div style={{ width: "42px", height: "42px", borderRadius: "12px", background: "#4F5D2F", color: "#FAF6F0", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Store size={22} />
          </div>
          <div>
            <div style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "#B88426" }}>
              SwadDesh Artisan Portal
            </div>
            <h1 style={{ fontSize: "20px", fontWeight: 800, margin: 0 }}>Set New Password</h1>
          </div>
        </div>

        {success ? (
          <div style={{ padding: "16px", borderRadius: "14px", background: "#ecfdf5", border: "1px solid #a7f3d0", color: "#065f46" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
              <CheckCircle2 size={18} />
              <span>Password updated!</span>
            </div>
            <p style={{ margin: "6px 0 0", fontSize: "13px" }}>Redirecting to artisan sign in...</p>
          </div>
        ) : hasRecoverySession === false ? (
          <div style={{ padding: "16px", borderRadius: "14px", background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700 }}>
              <AlertCircle size={18} />
              <span>Reset Link Invalid or Expired</span>
            </div>
            <p style={{ margin: "6px 0 12px", fontSize: "13px" }}>
              Please request a new password reset link from the Artisan Sign In page.
            </p>
            <Link href="/login" style={{ display: "inline-block", padding: "10px 16px", borderRadius: "10px", background: "#4F5D2F", color: "#fff", textDecoration: "none", fontWeight: 700, fontSize: "13px" }}>
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "6px" }}>New Password</label>
              <div style={{ position: "relative" }}>
                <Lock size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Minimum 8 characters"
                  style={{ width: "100%", padding: "11px 40px 11px 38px", borderRadius: "12px", border: "1px solid #d1d5db", fontSize: "14px" }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#6b7280" }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "6px" }}>Confirm New Password</label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={8}
                placeholder="Re-enter password"
                style={{ width: "100%", padding: "11px 14px", borderRadius: "12px", border: "1px solid #d1d5db", fontSize: "14px" }}
              />
            </div>

            {error && (
              <div style={{ padding: "10px 12px", borderRadius: "10px", background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", fontSize: "13px", fontWeight: 600 }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || hasRecoverySession === null}
              style={{ width: "100%", padding: "12px 16px", borderRadius: "12px", border: "none", background: "#4F5D2F", color: "#fff", fontWeight: 700, fontSize: "14px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", opacity: submitting || hasRecoverySession === null ? 0.65 : 1 }}
            >
              {submitting && <Loader2 size={16} className="animate-spin" />}
              <span>{submitting ? "Updating Password..." : "Save Password"}</span>
              {!submitting && <ArrowRight size={16} />}
            </button>

            <Link href="/login" style={{ textAlign: "center", fontSize: "13px", fontWeight: 600, color: "#4F5D2F", textDecoration: "none" }}>
              Return to Sign In
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}
