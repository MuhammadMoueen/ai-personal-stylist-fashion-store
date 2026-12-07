import { cwd } from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ command, mode }) => {
  const { VITE_API_BASE_URL } = loadEnv(mode, cwd(), "");
  const apiBaseUrl = VITE_API_BASE_URL?.trim();

  if (command === "build") {
    if (!apiBaseUrl || !URL.canParse(apiBaseUrl)) {
      throw new Error(
        "VITE_API_BASE_URL must be an absolute URL when building the frontend.",
      );
    }

    const apiUrl = new URL(apiBaseUrl);
    if (
      apiUrl.protocol !== "https:" ||
      !apiUrl.pathname.replace(/\/+$/, "").endsWith("/api/v1") ||
      apiUrl.username ||
      apiUrl.password
    ) {
      throw new Error(
        "Production VITE_API_BASE_URL must use HTTPS, end in /api/v1, and contain no credentials.",
      );
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      dedupe: ["react", "react-dom"],
    },
  };
});