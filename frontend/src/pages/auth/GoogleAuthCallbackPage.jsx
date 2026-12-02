import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth.js";

const errorMessages = {
  account_conflict:
    "This Google account could not be safely linked. Try signing in with your existing email and password.",
  cancelled: "Google sign-in was cancelled. You can try again or use email and password.",
  invalid_state: "Google sign-in could not be validated. Please try again.",
  not_configured:
    "Google sign-in is not configured yet. Add the server-side Google OAuth settings before using this option.",
  oauth_failed: "Google sign-in could not be completed. Please try again.",
};

function getSafeNext(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "";
  try {
    const destination = new URL(value, window.location.origin);
    if (destination.origin !== window.location.origin) return "";
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "";
  }
}

function GoogleAuthCallbackPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { refreshAuth } = useAuth();
  const callbackError = new URLSearchParams(location.search).get("error");
  const callbackErrorMessage = errorMessages[callbackError] || "";
  const [message, setMessage] = useState("Completing Google sign-in...");
  const [sessionError, setSessionError] = useState("");
  const error =
    callbackErrorMessage ||
    (callbackError ? "Google sign-in could not be completed. Please try again." : "") ||
    sessionError;

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (callbackError) return undefined;

    let active = true;
    let redirectTimer;
    refreshAuth()
      .then((user) => {
        if (!active) return;
        if (!user) {
          setSessionError("Google sign-in did not establish a session. Please try again.");
          return;
        }

        setMessage("Google sign-in successful. Redirecting...");
        const next = getSafeNext(params.get("next"));
        const destination =
          next || (user.is_staff ? "/admin/dashboard" : "/");
        redirectTimer = window.setTimeout(
          () => navigate(destination, { replace: true }),
          500,
        );
      })
      .catch(() => {
        if (active) {
          setSessionError("We could not confirm your Google session. Please try again.");
        }
      });

    return () => {
      active = false;
      window.clearTimeout(redirectTimer);
    };
  }, [callbackError, location.search, navigate, refreshAuth]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fffaf6] px-5 py-12 text-[#21170f]">
      <section
        aria-labelledby="google-auth-heading"
        className="w-full max-w-lg rounded-3xl border border-[#ead9ca] bg-white p-8 text-center shadow-[0_12px_35px_rgba(83,48,16,0.1)]"
      >
        <h1
          id="google-auth-heading"
          className="font-display text-2xl font-bold text-[#302319]"
        >
          Google sign-in
        </h1>
        {error ? (
          <>
            <p role="alert" className="mt-4 text-sm leading-relaxed text-[#8d3528]">
              {error}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                to="/login"
                className="rounded-full bg-[#704316] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#8a5827]"
              >
                Back to login
              </Link>
              <Link
                to="/signup"
                className="rounded-full border border-[#d9c2aa] px-5 py-2.5 text-sm font-semibold text-[#593719] hover:bg-[#fff5e9]"
              >
                Sign up
              </Link>
            </div>
          </>
        ) : (
          <p role="status" aria-live="polite" className="mt-4 text-sm text-[#604a36]">
            {message}
          </p>
        )}
      </section>
    </main>
  );
}

export default GoogleAuthCallbackPage;
