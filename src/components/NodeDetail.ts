/**
 * NodeDetail: renders the full detail panel for a node template
 */
import type {
  ToscaNodeTemplate,
  ToscaInterfaceAssignment,
  ToscaOperationAssignment,
} from "@/parser";
import { escH, escQ, fmtVal, getImplPath } from "@/utils/ui";

// ─── Node Template Detail ──────────────────────────────────────────────────────

export function renderNodeDetail(name: string, tpl: ToscaNodeTemplate): string {
  const col = typeColor(tpl.type);
  let html = renderOverviewCard(name, tpl, col);
  html += renderRequirements(tpl);
  html += renderCapabilities(tpl);
  html += renderArtifacts(tpl);
  html += renderInterfaces(name, tpl);
  return html;
}

function renderOverviewCard(name: string, tpl: ToscaNodeTemplate, col: string): string {
  const props = tpl.properties ?? {};
  const hasProps = Object.keys(props).length > 0;

  let body = "";
  if (tpl.directives?.length) {
    body += `<div class="sl" style="margin-bottom:6px">Directives</div>
    <div style="display:flex;gap:6px;margin-bottom:10px">
      ${tpl.directives.map((d) => `<span style="font-size:9px;padding:2px 8px;border:1px solid rgba(0,212,255,.3);color:var(--a);background:var(--a-dim)">${escH(d)}</span>`).join("")}
    </div>`;
  }
  if (tpl.count != null && tpl.count !== 1) {
    body += `<div style="font-size:10px;color:var(--t-dim);margin-bottom:8px">
      Count: <span style="color:var(--yellow)">${tpl.count}</span>
    </div>`;
  }
  if (hasProps) {
    body += `<div class="sl" style="margin-bottom:8px">Properties</div>
    <div class="pg">
      ${Object.entries(props).map(([k, v]) => `
        <div class="pk">${escH(k)}</div>
        <div class="pv">${fmtVal(v)}</div>`).join("")}
    </div>`;
  } else {
    body += `<span style="font-size:10px;color:var(--t-dim)">No properties defined</span>`;
  }

  return `<div class="card">
    <div class="card-hd">
      <div class="card-title">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="1" y="1" width="14" height="14" rx="2"/>
          <circle cx="8" cy="8" r="3"/>
        </svg>
        ${escH(name)}
      </div>
      <span class="type-pill" style="color:${col};border-color:${col}40;background:${col}12;font-size:9px;padding:2px 8px;letter-spacing:1px">
        ${escH(tpl.type)}
      </span>
    </div>
    <div class="card-body">${body}</div>
    <div class="card-actions">
      <button class="btn primary" onclick="window.__tosca.deployNode('${escQ(name)}')">▶ Deploy</button>
      <button class="btn" onclick="window.__tosca.validateNode('${escQ(name)}')">⊕ Validate</button>
      <button class="btn" onclick="window.__tosca.exportNode('${escQ(name)}')">↓ Export YAML</button>
      <button class="btn danger" onclick="window.__tosca.removeNode('${escQ(name)}')">✕ Remove</button>
    </div>
  </div>`;
}

function renderRequirements(tpl: ToscaNodeTemplate): string {
  const reqs = tpl.requirements ?? [];
  const flat = reqs.flatMap((r) => Object.entries(r));
  if (!flat.length) return "";

  const rows = flat
    .map(([reqName, val]) => {
      let target = "—";
      let cap = "";
      let relType = "";
      let isOptional = false;

      if (typeof val === "string") {
        target = val;
      } else if (val && typeof val === "object") {
        const v = val as Record<string, unknown>;
        const node = v["node"];
        target = Array.isArray(node)
          ? `${node[0]}[${node[1]}]`
          : node != null
          ? String(node)
          : "—";
        cap = typeof v["capability"] === "string" ? v["capability"] : "";
        relType =
          typeof v["relationship"] === "string"
            ? v["relationship"]
            : typeof v["relationship"] === "object" && v["relationship"] != null
            ? String((v["relationship"] as Record<string, unknown>)["type"] ?? "")
            : "";
        isOptional = Boolean(v["optional"]);
      }

      return `<div class="req-block">
        <span class="req-name">${escH(reqName)}</span>
        <span class="req-arrow">→</span>
        <span class="req-target">${escH(target)}</span>
        ${cap ? `<span style="font-size:9px;color:var(--t-dim);margin-left:6px">cap: ${escH(cap)}</span>` : ""}
        ${relType ? `<span style="font-size:9px;color:var(--purple);margin-left:6px">rel: ${escH(relType)}</span>` : ""}
        ${isOptional ? `<span style="font-size:9px;color:var(--yellow);margin-left:6px">[optional]</span>` : ""}
      </div>`;
    })
    .join("");

  return `<div class="card">
    <div class="card-hd">
      <div class="card-title">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M2 8h12M10 4l4 4-4 4"/>
        </svg>
        Requirements (${flat.length})
      </div>
    </div>
    <div class="card-body">${rows}</div>
  </div>`;
}

function renderCapabilities(tpl: ToscaNodeTemplate): string {
  const caps = tpl.capabilities ?? {};
  if (!Object.keys(caps).length) return "";

  const rows = Object.entries(caps)
    .map(
      ([k, v]) => `
      <div class="pk">${escH(k)}</div>
      <div class="pv ac">${v.properties ? escH(JSON.stringify(v.properties)) : "defined"}</div>`
    )
    .join("");

  return `<div class="card">
    <div class="card-hd">
      <div class="card-title">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M8 2l1.5 4.5H14l-3.7 2.7 1.4 4.3L8 11l-3.7 2.5 1.4-4.3L2 6.5h4.5z"/>
        </svg>
        Capabilities (${Object.keys(caps).length})
      </div>
    </div>
    <div class="card-body"><div class="pg">${rows}</div></div>
  </div>`;
}

function renderArtifacts(tpl: ToscaNodeTemplate): string {
  const arts = tpl.artifacts ?? {};
  if (!Object.keys(arts).length) return "";

  const rows = Object.entries(arts)
    .map(
      ([k, v]) => `
      <div class="pk">${escH(k)}</div>
      <div class="pv ok">${escH(v.file ?? "")}
        <span style="color:var(--t-dim);font-size:9px;margin-left:6px">[${escH(v.type ?? "")}]</span>
      </div>`
    )
    .join("");

  return `<div class="card">
    <div class="card-hd">
      <div class="card-title">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="1" y="4" width="14" height="11" rx="1"/>
          <path d="M5 4V2h6v2"/>
        </svg>
        Artifacts (${Object.keys(arts).length})
      </div>
    </div>
    <div class="card-body"><div class="pg">${rows}</div></div>
  </div>`;
}

function renderInterfaces(name: string, tpl: ToscaNodeTemplate): string {
  const ifaces = tpl.interfaces ?? {};
  if (!Object.keys(ifaces).length) return "";

  const ifaceBlocks = Object.entries(ifaces)
    .map(([ifName, iface]) => renderIfaceBlock(name, ifName, iface))
    .join("");

  return `<div class="card">
    <div class="card-hd">
      <div class="card-title">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M2 4h12M2 8h8M2 12h10"/>
        </svg>
        Interfaces &amp; Operations
      </div>
      <span class="toggle-link" onclick="window.__tosca.toggleAllIfaces(this)">COLLAPSE ALL</span>
    </div>
    <div class="card-body">
      <div class="ifaces">${ifaceBlocks}</div>
    </div>
  </div>`;
}

function renderIfaceBlock(
  nodeName: string,
  ifName: string,
  iface: ToscaInterfaceAssignment
): string {
  const ops = iface.operations ?? {};
  const notifs = iface.notifications ?? {};
  const opCount = Object.keys(ops).length + Object.keys(notifs).length;

  let body = "";

  // Interface-level inputs
  if (iface.inputs && Object.keys(iface.inputs).length) {
    body += `<div class="sl" style="margin-bottom:4px">Interface Inputs</div>
    <div class="pg" style="margin-bottom:6px">
      ${Object.entries(iface.inputs)
        .map(([k, v]) => `<div class="pk">${escH(k)}</div><div class="pv">${fmtVal(v)}</div>`)
        .join("")}
    </div>`;
  }

  // Operations
  for (const [opName, op] of Object.entries(ops)) {
    body += renderOpCard(nodeName, ifName, opName, op, "OP");
  }
  // Notifications (TOSCA v2.0)
  for (const [nName, n] of Object.entries(notifs)) {
    body += renderOpCard(nodeName, ifName, nName, n, "NOTIF");
  }

  return `<div class="ifb" id="ifb-${CSS.escape(ifName)}">
    <div class="ifb-hd" onclick="window.__tosca.toggleIface('${escQ(ifName)}')">
      <svg width="13" height="13" viewBox="0 0 14 14" fill="none"
           stroke="var(--a)" stroke-width="1.5">
        <rect x="1" y="1" width="12" height="12" rx="1"/>
        <path d="M4 7h6M7 4v6"/>
      </svg>
      <span class="ifb-name">${escH(ifName)}</span>
      <span class="ifb-cnt">${opCount} OPS</span>
      <svg class="chev" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M2 4l4 4 4-4"/>
      </svg>
    </div>
    <div class="ops-list">${body}</div>
  </div>`;
}

function renderOpCard(
  nodeName: string,
  ifName: string,
  opName: string,
  op: ToscaOperationAssignment | string,
  kind: "OP" | "NOTIF"
): string {
  const impl = typeof op === "string" ? op : op?.implementation;
  const implPath = getImplPath(impl);
  const implObj = typeof impl === "object" && impl ? (impl as Record<string, unknown>) : null;
  const inputs =
    typeof op === "object" && op?.inputs ? (op.inputs as Record<string, unknown>) : {};
  const outputs =
    typeof op === "object" && op?.outputs ? (op.outputs as Record<string, unknown>) : {};
  const description =
    typeof op === "object" && (op as Record<string, unknown>)?.["description"]
      ? String((op as Record<string, unknown>)["description"])
      : "";

  const badgeCls = kind === "NOTIF" ? "notif-badge" : "op-badge";

  let body = "";

  if (implPath) {
    body += `<div class="op-impl">
      <span class="impl-lbl">IMPL</span>
      <span class="impl-val">${escH(implPath)}</span>
    </div>`;
  }
  if (implObj?.["operation_host"]) {
    body += `<div class="op-impl">
      <span class="impl-lbl">HOST</span>
      <span class="impl-val" style="color:var(--yellow)">${escH(String(implObj["operation_host"]))}</span>
    </div>`;
  }
  if (implObj?.["timeout"]) {
    body += `<div class="op-impl">
      <span class="impl-lbl">TIMEOUT</span>
      <span class="impl-val" style="color:var(--yellow)">${escH(String(implObj["timeout"]))}s</span>
    </div>`;
  }
  if (implObj?.["dependencies"] && Array.isArray(implObj["dependencies"])) {
    const deps = (implObj["dependencies"] as unknown[])
      .map((d) => (typeof d === "string" ? d : (d as Record<string, unknown>)?.["file"] ?? ""))
      .join(", ");
    body += `<div style="font-size:9px;color:var(--t-dim)">deps: ${escH(deps)}</div>`;
  }

  if (Object.keys(inputs).length) {
    body += `<table class="it">
      <thead><tr><th>INPUT</th><th>TYPE</th><th>VALUE / DEFAULT</th></tr></thead>
      <tbody>
        ${Object.entries(inputs)
          .map(([k, v]) => {
            const type =
              typeof v === "object" && v != null
                ? String((v as Record<string, unknown>)["type"] ?? "—")
                : typeof v;
            const val =
              typeof v === "object" && v != null
                ? ((v as Record<string, unknown>)["default"] ??
                  (v as Record<string, unknown>)["value"] ??
                  v)
                : v;
            return `<tr>
              <td class="k">${escH(k)}</td>
              <td class="ty">${escH(type)}</td>
              <td>${fmtVal(val)}</td>
            </tr>`;
          })
          .join("")}
      </tbody>
    </table>`;
  }

  if (Object.keys(outputs).length) {
    body += `<table class="it" style="margin-top:4px">
      <thead><tr><th>OUTPUT</th><th>MAPS TO ATTRIBUTE</th></tr></thead>
      <tbody>
        ${Object.entries(outputs)
          .map(([k, v]) => `<tr><td class="k">${escH(k)}</td><td style="color:var(--ok)">${fmtVal(v)}</td></tr>`)
          .join("")}
      </tbody>
    </table>`;
  }

  body += `<div class="op-actions">
    <button class="btn sm primary"
      onclick="window.__tosca.runOp('${escQ(nodeName)}','${escQ(ifName)}','${escQ(opName)}')">
      ▶ Run
    </button>
    <button class="btn sm"
      onclick="window.__tosca.dryRunOp('${escQ(opName)}')">
      ◈ Dry Run
    </button>
    <button class="btn sm"
      onclick="window.__tosca.copyRef('${escQ(nodeName)}','${escQ(ifName)}','${escQ(opName)}')">
      ⊞ Copy Ref
    </button>
  </div>`;

  return `<div class="op-card">
    <div class="op-hd">
      <span class="${badgeCls}">${kind}</span>
      <span class="op-name">${escH(opName)}</span>
      ${description ? `<span style="font-size:9px;color:var(--t-dim)">${escH(description)}</span>` : ""}
    </div>
    <div class="op-body">${body}</div>
  </div>`;
}

// ── inline helper (kept local) ────────────────────────────────────────────────
function typeColor(type = ""): string {
  const map: Record<string, string> = {
    compute: "#00d4ff", network: "#9f7aea", storage: "#f0a500",
    software: "#00e5a0", container: "#ff6b35", service: "#ff4da6",
    server: "#00d4ff", database: "#f0a500", host: "#00d4ff",
  };
  const lower = type.toLowerCase();
  for (const [k, v] of Object.entries(map)) if (lower.includes(k)) return v;
  return "#4a6a80";
}
