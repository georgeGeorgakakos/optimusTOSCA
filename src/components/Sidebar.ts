/**
 * Sidebar: node list, node types, and template I/O navigation
 */
import type { ToscaFile, ToscaNodeTemplate } from "@/parser";
import { getServiceTemplate } from "@/parser";
import { typeColor, escH, escQ } from "@/utils/ui";

export function renderSidebar(
  file: ToscaFile,
  fileName: string,
  onClear: () => void
): string {
  const st = getServiceTemplate(file);
  const nodes = Object.entries(st?.node_templates ?? {});
  const nodeTypes = Object.keys(file.node_types ?? {});
  const inputs = Object.keys(st?.inputs ?? {});
  const outputs = Object.keys(st?.outputs ?? {});

  let html = renderFileBar(fileName);

  if (nodes.length) {
    html += `<div class="sb-sect">Node Templates (${nodes.length})</div>`;
    html += nodes.map(([name, tpl]) => renderNodeItem(name, tpl)).join("");
  }

  if (nodeTypes.length) {
    html += `<div class="sb-sect" style="margin-top:10px">Node Types (${nodeTypes.length})</div>`;
    html += nodeTypes
      .map(
        (n) => `
      <div class="ni" id="ni-type-${CSS.escape(n)}"
           onclick="window.__tosca.selectNodeType('${escQ(n)}')">
        <div class="ni-dot" style="background:var(--purple)"></div>
        <span class="ni-name" style="color:var(--purple)">${escH(n)}</span>
      </div>`
      )
      .join("");
  }

  if (inputs.length || outputs.length) {
    html += `<div class="sb-sect" style="margin-top:10px">Template I/O</div>`;
    if (inputs.length)
      html += `<div class="ni" onclick="window.__tosca.selectIO('inputs')">
        <div class="ni-dot" style="background:var(--yellow)"></div>
        <span class="ni-name">inputs</span>
        <span class="ni-badge">${inputs.length}</span>
      </div>`;
    if (outputs.length)
      html += `<div class="ni" onclick="window.__tosca.selectIO('outputs')">
        <div class="ni-dot" style="background:var(--ok)"></div>
        <span class="ni-name">outputs</span>
        <span class="ni-badge">${outputs.length}</span>
      </div>`;
  }

  return html;
}

function renderFileBar(fileName: string): string {
  return `
  <div class="file-bar">
    <svg width="12" height="12" viewBox="0 0 16 16" fill="none"
         stroke="var(--a)" stroke-width="1.5" style="flex-shrink:0">
      <rect x="2" y="1" width="10" height="14" rx="1"/>
      <path d="M5 5h6M5 8h6M5 11h4"/>
    </svg>
    <span class="fn">${escH(fileName)}</span>
    <button class="clear-btn" onclick="window.__tosca.clearAll()">✕</button>
  </div>`;
}

function renderNodeItem(name: string, tpl: ToscaNodeTemplate): string {
  const col = typeColor(tpl.type);
  const ifaceCount = Object.keys(tpl.interfaces ?? {}).length;
  return `
  <div class="ni" id="ni-${CSS.escape(name)}"
       onclick="window.__tosca.selectNode('${escQ(name)}')">
    <div class="ni-dot" style="background:${col}"></div>
    <span class="ni-name">${escH(name)}</span>
    ${ifaceCount ? `<span class="ni-badge">${ifaceCount}if</span>` : ""}
  </div>`;
}
