/**
 * UI utility functions for the TOSCA parser UI
 */

/** Map TOSCA type keyword fragments → display colours */
const TYPE_COLOR_MAP: Record<string, string> = {
  compute: "#00d4ff",
  network: "#9f7aea",
  storage: "#f0a500",
  software: "#00e5a0",
  container: "#ff6b35",
  service: "#ff4da6",
  server: "#00d4ff",
  database: "#f0a500",
  host: "#00d4ff",
};

export function typeColor(type = ""): string {
  const lower = type.toLowerCase();
  for (const [key, color] of Object.entries(TYPE_COLOR_MAP)) {
    if (lower.includes(key)) return color;
  }
  return "#4a6a80";
}

/** Escape HTML special characters */
export function escH(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Escape for use inside JS single-quoted string in onclick= attributes */
export function escQ(s: unknown): string {
  return String(s ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'");
}

/** Format a TOSCA value as coloured HTML */
export function fmtVal(v: unknown): string {
  if (v === null || v === undefined)
    return `<span style="color:var(--t-dim)">null</span>`;
  if (typeof v === "boolean")
    return `<span style="color:var(--a2)">${v}</span>`;
  if (typeof v === "number")
    return `<span style="color:var(--yellow)">${v}</span>`;
  if (typeof v === "object")
    return `<span style="color:var(--t-dim)">${escH(JSON.stringify(v))}</span>`;
  return escH(String(v));
}

/** Download text as a file */
export function downloadText(filename: string, content: string): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type: "text/plain" }));
  a.download = filename;
  a.click();
}

/** Simple toast notification */
let _toastTimer: ReturnType<typeof setTimeout> | null = null;

export function showToast(message: string, isError = false): void {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.style.borderLeftColor = isError ? "var(--warn)" : "var(--a)";
  el.textContent = message;
  document.body.appendChild(el);
  if (_toastTimer) clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.remove(), 3200);
}

/** Get implementation file path from an operation implementation */
export function getImplPath(
  impl: unknown
): string | undefined {
  if (!impl) return undefined;
  if (typeof impl === "string") return impl;
  if (typeof impl === "object" && impl !== null) {
    const o = impl as Record<string, unknown>;
    if (typeof o["primary"] === "string") return o["primary"];
    if (
      typeof o["primary"] === "object" &&
      o["primary"] !== null &&
      typeof (o["primary"] as Record<string, unknown>)["file"] === "string"
    ) {
      return (o["primary"] as Record<string, unknown>)["file"] as string;
    }
  }
  return undefined;
}
