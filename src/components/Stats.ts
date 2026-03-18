/**
 * Stats bar — shows summary counts for the parsed TOSCA document
 */
import type { ToscaStats, ToscaValidationError, ToscaValidationWarning } from "@/parser";
import { escH } from "@/utils/ui";

export function renderStats(stats: ToscaStats): string {
  const items: Array<{ l: string; v: number; sub: string }> = [
    { l: "Nodes",       v: stats.nodeTemplates,    sub: "topology nodes" },
    { l: "Interfaces",  v: stats.interfaces,        sub: "defined" },
    { l: "Operations",  v: stats.operations,        sub: "lifecycle ops" },
    { l: "Node Types",  v: stats.nodeTypes,         sub: "type defs" },
    { l: "Rel. Types",  v: stats.relationshipTypes, sub: "rel defs" },
    { l: "Inputs",      v: stats.inputs,            sub: "parameters" },
    { l: "Outputs",     v: stats.outputs,           sub: "parameters" },
    { l: "Groups",      v: stats.groups,            sub: "groupings" },
    { l: "Policies",    v: stats.policies,          sub: "policy rules" },
    { l: "Imports",     v: stats.imports,           sub: "dependencies" },
  ];

  return items
    .map(
      (i) => `
    <div class="stat">
      <div class="stat-lbl">${i.l}</div>
      <div class="stat-val">${i.v}</div>
      <div class="stat-sub">${i.sub}</div>
    </div>`
    )
    .join("");
}

export function renderValidationBar(
  errors: ToscaValidationError[],
  warnings: ToscaValidationWarning[]
): string {
  if (!errors.length && !warnings.length) {
    return `<div class="vtag ok">✓ Valid TOSCA file — no issues detected</div>`;
  }
  let html = "";
  if (errors.length) {
    html += `<div class="vtag err">✗ ${errors.length} error${errors.length > 1 ? "s" : ""}: ${escH(errors[0]!.message)}</div>`;
  }
  if (warnings.length) {
    html += `<div class="vtag warn">⚠ ${warnings.length} warning${warnings.length > 1 ? "s" : ""}: ${escH(warnings[0]!.message)}</div>`;
  }
  return html;
}
