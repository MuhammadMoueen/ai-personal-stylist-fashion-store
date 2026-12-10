import { cwd } from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ command, mode }) => {
  const { VITE_API_BASE_URL } = loadEnv(mode, cwd(), "");
  const apiBaseUrl = VITE_API_BASE_URL?.trim();

  if (command === "build") {
    if (apiBaseUrl) {
      if (!URL.canParse(apiBaseUrl)) {
        throw new Error("VITE_API_BASE_URL must be an absolute URL.");
      }

      const apiUrl = new URL(apiBaseUrl);
      const isLocalApi =
        apiUrl.hostname === "localhost" ||
        apiUrl.hostname === "127.0.0.1" ||
        apiUrl.hostname === "[::1]";
      if (
        (!isLocalApi && apiUrl.protocol !== "https:") ||
        !apiUrl.pathname.replace(/\/+$/, "").endsWith("/api/v1") ||
        apiUrl.username ||
        apiUrl.password
      ) {
        throw new Error(
          "VITE_API_BASE_URL must end in /api/v1 and must not contain credentials; remote APIs must use HTTPS.",
        );
      }
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      dedupe: ["react", "react-dom"],
    },
  };
});