/**
 * Application state — single source of truth for the parsed TOSCA document
 */
import type { ToscaParseResult } from "@/parser";
import { getServiceTemplate } from "@/parser";

interface AppState {
  parseResult: ToscaParseResult | null;
  fileName: string;
  rawContent: string;
  activeNodeName: string | null;
}

const state: AppState = {
  parseResult: null,
  fileName: "",
  rawContent: "",
  activeNodeName: null,
};

// ─── Getters ──────────────────────────────────────────────────────────────────

export function getParseResult(): ToscaParseResult | null {
  return state.parseResult;
}

export function getFileName(): string {
  return state.fileName;
}

export function getRawContent(): string {
  return state.rawContent;
}

export function getActiveNodeName(): string | null {
  return state.activeNodeName;
}

export function getServiceTemplateFromState() {
  if (!state.parseResult) return undefined;
  return getServiceTemplate(state.parseResult.file);
}

// ─── Setters ──────────────────────────────────────────────────────────────────

export function setParseResult(result: ToscaParseResult, name: string, raw: string): void {
  state.parseResult = result;
  state.fileName = name;
  state.rawContent = raw;
  state.activeNodeName = null;
}

export function setActiveNode(name: string | null): void {
  state.activeNodeName = name;
}

export function clearState(): void {
  state.parseResult = null;
  state.fileName = "";
  state.rawContent = "";
  state.activeNodeName = null;
}

export function removeNodeFromState(name: string): void {
  const st = getServiceTemplateFromState();
  if (st?.node_templates?.[name]) {
    delete st.node_templates[name];
  }
}
