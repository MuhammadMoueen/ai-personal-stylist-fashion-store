import { useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest, invalidateCsrfToken } from "../lib/apiClient.js";
import { resetWelcomePopupDismissal } from "../lib/welcomePopupState.js";
import { AuthContext } from "./AuthContext.js";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState("");

  const refreshAuth = useCallback(async () => {
    const response = await apiRequest("/auth/status/");
    const nextUser = response.authenticated ? response.user : null;
    setUser(nextUser);
    setAuthError("");
    return nextUser;
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/auth/status/")
      .then((response) => {
        if (!active) return;
        setUser(response.authenticated ? response.user : null);
        setAuthError("");
      })
      .catch((error) => {
        if (active) {
          setUser(null);
          setAuthError(error.message);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (credentials) => {
    const response = await apiRequest("/auth/login/", {
      method: "POST",
      body: credentials,
    });
    invalidateCsrfToken();
    resetWelcomePopupDismissal();
    setUser(response.user);
    setAuthError("");
    return response.user;
  }, []);

  const signUp = useCallback(async (details) => {
    const response = await apiRequest("/auth/register/", {
      method: "POST",
      body: details,
    });
    invalidateCsrfToken();
    resetWelcomePopupDismissal();
    setUser(response.user);
    setAuthError("");
    return response.user;
  }, []);

  const signOut = useCallback(async () => {
    await apiRequest("/auth/logout/", { method: "POST" });
    invalidateCsrfToken();
    resetWelcomePopupDismissal();
    setUser(null);
    setAuthError("");
    window.dispatchEvent(new Event("ai-fashion:session-ended"));
  }, []);

  const value = useMemo(
    () => ({
      authError,
      isAuthenticated: Boolean(user),
      isLoading,
      refreshAuth,
      signIn,
      signOut,
      signUp,
      user,
    }),
    [authError, isLoading, refreshAuth, signIn, signOut, signUp, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
