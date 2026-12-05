import { normalizePath } from "vite";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// `process` is provided by Node when Vite loads this config; the ambient
// declaration keeps the type check self-contained (no @types/node dependency).
declare const process: {
  env: Record<string, string | undefined>;
  platform: string;
};
// Vite preserves the original config directory when bundling this file.
declare const __dirname: string;

const host = process.env.TAURI_DEV_HOST;
const tauriPlatform = process.env.TAURI_ENV_PLATFORM;
const buildPlatform = tauriPlatform ?? process.platform;
const windowsBuild = buildPlatform === "windows" || buildPlatform === "win32";
const preloadSettings = windowsBuild || buildPlatform === "linux";

// Match the JavaScript output to the native runtime baselines. macOS 13 ships
// Safari 16; current Tauri Windows builds require WebView2/Chromium 105.
const buildTarget =
  windowsBuild
    ? "chrome105"
    : buildPlatform === "darwin"
      ? "safari16"
      : "es2021";

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  // `vite build --mode development` intentionally keeps the local debugger.
  // A release build never resolves its UI, replay or observation modules.
  const developmentBuild = command === "serve" || mode === "development";
  const productionAdapter = `${normalizePath(__dirname)}/../src/lib/development/productionDevelopmentTools.ts`;
  return {
    plugins: [react()],
    envDir: false,
    css: { postcss: normalizePath(__dirname) },
    optimizeDeps: { entries: ["index.html"] },
    define: {
      __MIMI_DEVELOPMENT_BUILD__: JSON.stringify(developmentBuild),
      __MIMI_PRELOAD_SETTINGS__: JSON.stringify(preloadSettings),
    },
    resolve: {
      alias: developmentBuild ? [] : [
        { find: /^(?:.*\/)?DevelopmentDebugger(?:\.tsx)?$/, replacement: productionAdapter },
        { find: /^(?:.*\/)?DevelopmentOverlayTrace(?:\.tsx)?$/, replacement: productionAdapter },
        { find: /^(?:.*\/)?developmentTrace(?:\.ts)?$/, replacement: productionAdapter },
      ],
    },
    build: {
      target: buildTarget,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: "vendor-react",
                test: /[\\/]node_modules[\\/](?:react|react-dom|scheduler)[\\/]/,
                priority: 30,
              },
              {
                name: "locales-primary",
                test: /[\\/]src[\\/]lib[\\/]locales[\\/](?:zh|zh-TW|en|ja)(?:-supplemental|-development)?\.ts$/,
                priority: 25,
              },
              {
                name: "locales-europe",
                test: /[\\/]src[\\/]lib[\\/]locales[\\/](?:de|fr|ru)(?:-supplemental|-development)?\.ts$/,
                priority: 23,
              },
              {
                name: "locales-extra",
                test: /[\\/]src[\\/]lib[\\/]locales[\\/]/,
                priority: 20,
              },
              {
                name: "vendor",
                test: /[\\/]node_modules[\\/]/,
                priority: 10,
              },
            ],
          },
        },
      },
    },
    test: {
      dir: "src",
      pool: "threads",
      clearMocks: false,
    },

    // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
    //
    // 1. prevent vite from obscuring rust errors
    clearScreen: false,
    // 2. tauri expects a fixed port, fail if that port is not available
    server: {
      port: 1420,
      strictPort: true,
      host: host || false,
      forwardConsole: false,
      ws: host
        ? {
            protocol: "ws",
            host,
            port: 1421,
          }
        : undefined,
      watch: {
        // 3. tell vite to ignore watching `src-tauri`
        ignored: [
          "**/src-tauri/**",
          "**/shared/target/**",
          "**/.cargo-home/**",
          "**/.npm-cache/**",
          "**/android/**/build/**",
          "**/android/.gradle/**",
        ],
      },
    },
  };
});
