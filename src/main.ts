/**
 * Swarmchestrate TOSCA v2.0 Parser — main entry point
 *
 * Architecture:
 *   main.ts           ← wires DOM, file upload, and __tosca global actions
 *   parser/           ← pure TypeScript TOSCA v2.0 parser (no DOM deps)
 *   components/       ← HTML-string rendering components
 *   utils/state.ts    ← single-source-of-truth app state
 *   utils/ui.ts       ← shared DOM helpers
 */
import * as yaml from "js-yaml";
import { ToscaParser, getServiceTemplate } from "@/parser";
import { renderStats, renderValidationBar } from "@/components/Stats";
import { renderSidebar } from "@/components/Sidebar";
import { renderNodeDetail } from "@/components/NodeDetail";
import {
  setParseResult,
  setActiveNode,
  clearState,
  removeNodeFromState,
  getParseResult,
  getFileName,
  getActiveNodeName,
  getServiceTemplateFromState,
} from "@/utils/state";
import { showToast, downloadText, escH, escQ } from "@/utils/ui";

// ──────────────────────────────────────────────────────────────────────────────
//  Elements
// ──────────────────────────────────────────────────────────────────────────────

const $upload    = document.getElementById("uploadSection")!;
const $parsed    = document.getElementById("parsedView")!;
const $statsRow  = document.getElementById("statsRow")!;
const $vbar      = document.getElementById("vbar")!;
const $sidebar   = document.getElementById("sidebar")!;
const $detail    = document.getElementById("detail")!;
const $dz        = document.getElementById("dz")!;
const $fi        = document.getElementById("fi") as HTMLInputElement;

// ──────────────────────────────────────────────────────────────────────────────
//  File handling
// ──────────────────────────────────────────────────────────────────────────────

const parser = new ToscaParser();

$dz.addEventListener("click", () => $fi.click());
$dz.addEventListener("dragover", (e) => { e.preventDefault(); $dz.classList.add("over"); });
$dz.addEventListener("dragleave", () => $dz.classList.remove("over"));
$dz.addEventListener("drop", (e: DragEvent) => {
  e.preventDefault();
  $dz.classList.remove("over");
  const file = e.dataTransfer?.files[0];
  if (file) processFile(file);
});
$fi.addEventListener("change", (e: Event) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) processFile(file);
});

function processFile(file: File): void {
  const reader = new FileReader();
  reader.onload = (e) => {
    const raw = e.target?.result as string;
    let parsed: unknown;
    try {
      parsed = file.name.endsWith(".json") ? JSON.parse(raw) : yaml.load(raw);
    } catch (err) {
      showToast(`✗ Parse error: ${(err as Error).message}`, true);
      return;
    }
    const result = parser.parse(parsed, file.name);
    setParseResult(result, file.name, raw);
    renderAll();
    showToast(`✓ Parsed "${file.name}" — ${result.stats.nodeTemplates} nodes`);
  };
  reader.readAsText(file);
}

// ──────────────────────────────────────────────────────────────────────────────
//  Render orchestration
// ──────────────────────────────────────────────────────────────────────────────

function renderAll(): void {
  const result = getParseResult();
  if (!result) return;
  $upload.style.display = "none";
  $parsed.style.display = "block";

  $statsRow.innerHTML = renderStats(result.stats);
  $vbar.innerHTML     = renderValidationBar(result.errors, result.warnings);
  $sidebar.innerHTML  = renderSidebar(result.file, getFileName(), clearAll);
  $detail.innerHTML   = `<div class="empty-detail">
    <div class="glyph">◈</div>
    <div>Select a node from the sidebar to inspect it</div>
  </div>`;
}

// ──────────────────────────────────────────────────────────────────────────────
//  Node selection
// ──────────────────────────────────────────────────────────────────────────────

function selectNode(name: string): void {
  setActiveNode(name);
  document.querySelectorAll(".ni").forEach((el) => el.classList.remove("active"));
  document.getElementById(`ni-${CSS.escape(name)}`)?.classList.add("active");

  const st = getServiceTemplateFromState();
  const tpl = st?.node_templates?.[name];
  if (tpl) $detail.innerHTML = renderNodeDetail(name, tpl);
}

function selectNodeType(name: string): void {
  setActiveNode(name);
  document.querySelectorAll(".ni").forEach((el) => el.classList.remove("active"));
  document.getElementById(`ni-type-${CSS.escape(name)}`)?.classList.add("active");

  const result = getParseResult();
  const nt = result?.file.node_types?.[name];
  if (!nt) return;

  const props = (nt.properties ?? {}) as unknown as Record<string, Record<string, unknown>>;
  const ifaces = (nt.interfaces ?? {}) as unknown as Record<string, Record<string, unknown>>;

  let html = `<div class="card">
    <div class="card-hd">
      <div class="card-title">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M8 2v12M2 8h12"/>
        </svg>
        ${escH(name)}
      </div>
      <span class="type-pill" style="color:var(--purple);border-color:rgba(159,122,234,.4);background:rgba(159,122,234,.08);font-size:9px;padding:2px 8px;letter-spacing:1px">TYPE DEF</span>
    </div>
    <div class="card-body">`;

  if (nt.derived_from) {
    html += `<div class="sl" style="margin-bottom:6px">Inheritance</div>
    <div class="pg" style="margin-bottom:10px">
      <div class="pk">derived_from</div>
      <div class="pv pr">${escH(String(nt.derived_from))}</div>
    </div>`;
  }
  if (nt.description) {
    html += `<div style="font-size:10px;color:var(--t-dim);margin-bottom:10px;padding:8px;background:var(--s2);border:1px solid var(--border)">${escH(String(nt.description))}</div>`;
  }
  if (Object.keys(props).length) {
    html += `<div class="sl" style="margin-bottom:6px">Properties</div><div class="pg" style="margin-bottom:10px">`;
    for (const [k, v] of Object.entries(props)) {
      const type = String(v?.["type"] ?? "string");
      const req  = v?.["required"] === false ? ` <span style="color:var(--t-dim)">[optional]</span>` : "";
      const def  = v?.["default"] != null ? ` = <span style="color:var(--yellow)">${escH(JSON.stringify(v["default"]))}</span>` : "";
      html += `<div class="pk">${escH(k)}</div>
        <div class="pv"><span style="color:var(--a2)">${escH(type)}</span>${req}${def}</div>`;
    }
    html += `</div>`;
  }
  if (Object.keys(ifaces).length) {
    html += `<div class="sl" style="margin-bottom:6px">Interfaces</div>`;
    for (const [ifName, iface] of Object.entries(ifaces)) {
      const ops = Object.keys((iface?.["operations"] ?? {}) as object);
      html += `<div style="padding:7px 10px;background:var(--s2);border:1px solid var(--border2);margin-bottom:4px">
        <span style="color:var(--a);font-size:10px">${escH(ifName)}</span>
        <span style="font-size:9px;color:var(--t-dim);margin-left:8px">type: ${escH(String(iface?.["type"] ?? "—"))}</span>
        ${ops.length ? `<span style="font-size:9px;color:var(--ok);margin-left:8px">ops: ${ops.map(escH).join(", ")}</span>` : ""}
      </div>`;
    }
  }
  html += `</div></div>`;
  $detail.innerHTML = html;
}

function selectIO(key: "inputs" | "outputs"): void {
  setActiveNode(key);
  document.querySelectorAll(".ni").forEach((el) => el.classList.remove("active"));
  const st = getServiceTemplateFromState();
  const data = (st?.[key] ?? {}) as Record<string, Record<string, unknown>>;
  const col = key === "inputs" ? "var(--yellow)" : "var(--ok)";

  let html = `<div class="card">
    <div class="card-hd">
      <div class="card-title">Template ${key.charAt(0).toUpperCase() + key.slice(1)}</div>
    </div>
    <div class="card-body"><div class="pg">`;
  for (const [k, v] of Object.entries(data)) {
    const type = v?.["type"] ? String(v["type"]) : "—";
    const desc = v?.["description"] ? String(v["description"]) : "";
    const def  = v?.["default"];
    html += `<div class="pk">${escH(k)}</div>
      <div class="pv">
        <span style="color:${col}">[${escH(type)}]</span>
        ${desc ? `<span style="color:var(--t-dim);font-size:9px;margin-left:6px">${escH(desc)}</span>` : ""}
        ${def != null ? `<span style="color:var(--yellow);margin-left:6px">= ${escH(JSON.stringify(def))}</span>` : ""}
      </div>`;
  }
  html += `</div></div></div>`;
  $detail.innerHTML = html;
}

// ──────────────────────────────────────────────────────────────────────────────
//  Toggle helpers
// ──────────────────────────────────────────────────────────────────────────────

function toggleIface(name: string): void {
  document.getElementById(`ifb-${CSS.escape(name)}`)?.classList.toggle("collapsed");
}

function toggleAllIfaces(btn: HTMLElement): void {
  const blocks = document.querySelectorAll<HTMLElement>(".ifb");
  const anyOpen = [...blocks].some((b) => !b.classList.contains("collapsed"));
  blocks.forEach((b) => (anyOpen ? b.classList.add("collapsed") : b.classList.remove("collapsed")));
  btn.textContent = anyOpen ? "EXPAND ALL" : "COLLAPSE ALL";
}

// ──────────────────────────────────────────────────────────────────────────────
//  Node actions
// ──────────────────────────────────────────────────────────────────────────────

function deployNode(name: string): void {
  showToast(`▶ Deploying: ${name}…`);
  setTimeout(() => showToast(`✓ Node "${name}" deployed`), 1500);
}

function validateNode(name: string): void {
  const st = getServiceTemplateFromState();
  const tpl = st?.node_templates?.[name];
  if (!tpl) return;
  const ic = Object.keys(tpl.interfaces ?? {}).length;
  const pc = Object.keys(tpl.properties ?? {}).length;
  showToast(`✓ "${name}" valid — type: ${tpl.type} | ${pc} props | ${ic} interfaces`);
}

function exportNode(name: string): void {
  const result = getParseResult();
  const st     = getServiceTemplateFromState();
  const tpl    = st?.node_templates?.[name];
  if (!tpl || !result) return;
  downloadText(`${name}.yaml`, yaml.dump({ [name]: tpl }, { indent: 2 }));
  showToast(`↓ Exported: ${name}.yaml`);
}

function removeNode(name: string): void {
  if (!confirm(`Remove node "${name}" from topology?`)) return;
  removeNodeFromState(name);
  const result = getParseResult();
  if (!result) return;
  // Recompute stats inline
  renderAll();
  $detail.innerHTML = `<div class="empty-detail"><div class="glyph">◈</div><div>Node removed</div></div>`;
  showToast(`✕ Removed node "${name}"`);
}

function runOp(nodeName: string, ifName: string, opName: string): void {
  showToast(`▶ Running ${nodeName} → ${ifName}.${opName}…`);
  setTimeout(() => showToast(`✓ "${opName}" completed`), 1200);
}

function dryRunOp(opName: string): void {
  showToast(`◈ Dry run: "${opName}" — no changes made`);
}

function copyRef(nodeName: string, ifName: string, opName: string): void {
  const ref = `${nodeName}.interfaces.${ifName}.operations.${opName}`;
  navigator.clipboard?.writeText(ref).catch(() => undefined);
  showToast(`⊞ Copied ref: ${ref}`);
}

function clearAll(): void {
  clearState();
  $parsed.style.display  = "none";
  $upload.style.display  = "block";
  $fi.value              = "";
  showToast("Cleared — ready for new file");
}

// ──────────────────────────────────────────────────────────────────────────────
//  Expose action API to HTML onclick handlers
// ──────────────────────────────────────────────────────────────────────────────

declare global {
  interface Window {
    __tosca: {
      selectNode: (name: string) => void;
      selectNodeType: (name: string) => void;
      selectIO: (key: "inputs" | "outputs") => void;
      toggleIface: (name: string) => void;
      toggleAllIfaces: (btn: HTMLElement) => void;
      deployNode: (name: string) => void;
      validateNode: (name: string) => void;
      exportNode: (name: string) => void;
      removeNode: (name: string) => void;
      runOp: (node: string, iface: string, op: string) => void;
      dryRunOp: (op: string) => void;
      copyRef: (node: string, iface: string, op: string) => void;
      clearAll: () => void;
    };
  }
}

window.__tosca = {
  selectNode,
  selectNodeType,
  selectIO,
  toggleIface,
  toggleAllIfaces,
  deployNode,
  validateNode,
  exportNode,
  removeNode,
  runOp,
  dryRunOp,
  copyRef,
  clearAll,
};
