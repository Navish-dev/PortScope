import { defineConfig } from "vite";
import { execFile } from "node:child_process";
import { statSync } from "node:fs";
import { listeners } from "./src/reports.js";

function install(server) {
  server.middlewares.use("/api/listeners", (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    if (
      req.method !== "POST" ||
      req.headers["x-portscope"] !== "local" ||
      req.headers.origin !== `http://${req.headers.host}` ||
      !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host)
    ) {
      res.writeHead(403).end("{}");
      return;
    }
    const windows = process.platform === "win32";
    execFile(
      windows ? "netstat.exe" : "ss",
      windows ? ["-an"] : ["-Hlnt"],
      { timeout: 8000, windowsHide: true },
      (error, output) => {
        const ports = listeners(output);
        if (error || !ports.length) res.writeHead(503).end("{}");
        else res.end(JSON.stringify(ports));
      },
    );
  });
}

export default defineConfig({
  base: "./",
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1" },
  define: { __REPORT_TIME__: statSync("scan_report.txt").mtimeMs },
  plugins: [
    {
      name: "local-inventory",
      configureServer: install,
      configurePreviewServer: install,
    },
  ],
});
