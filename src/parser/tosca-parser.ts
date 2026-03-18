/**
 * TOSCA v2.0 Parser
 * Based on OASIS TOSCA Version 2.0 Committee Specification Draft 07 (October 2024)
 */

import type {
  ToscaFile,
  ToscaServiceTemplate,
  ToscaNodeTemplate,
  ToscaNodeType,
  ToscaInterfaceAssignment,
  ToscaInterfaceDefinition,
  ToscaOperationAssignment,
  ToscaOperationDefinition,
  ToscaNotificationAssignment,
  ToscaNotificationDefinition,
  ToscaOperationImplementation,
  ToscaArtifactInlineDefinition,
  ToscaRequirementDefinition,
  ToscaRequirementAssignment,
  ToscaCapabilityDefinition,
  ToscaCapabilityAssignment,
  ToscaRelationshipType,
  ToscaRelationshipTemplate,
  ToscaParameterDefinition,
  ToscaPropertyDefinition,
  ToscaAttributeDefinition,
  ToscaArtifactDefinition,
  ToscaArtifactType,
  ToscaGroupDefinition,
  ToscaGroupType,
  ToscaPolicyDefinition,
  ToscaPolicyType,
  ToscaSubstitutionMapping,
  ToscaWorkflowDefinition,
  ToscaImportDefinition,
  ToscaParseResult,
  ToscaValidationError,
  ToscaValidationWarning,
  ToscaStats,
  ToscaDataType,
  ToscaCapabilityType,
  ToscaInterfaceType,
} from "./tosca-types";

const SUPPORTED_VERSIONS = new Set([
  "tosca_2_0",
  "tosca_simple_yaml_1_0",
  "tosca_simple_yaml_1_1",
  "tosca_simple_yaml_1_2",
  "tosca_simple_yaml_1_3",
]);

export class ToscaParser {
  private errors: ToscaValidationError[] = [];
  private warnings: ToscaValidationWarning[] = [];

  parse(raw: unknown, sourceName = "<unknown>"): ToscaParseResult {
    this.errors = [];
    this.warnings = [];
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      this.addError("$", "Root document must be a YAML/JSON mapping object");
      return this.buildResult({} as ToscaFile);
    }
    const doc = raw as Record<string, unknown>;
    return this.buildResult(this.parseFile(doc, sourceName));
  }

  // ─── File ──────────────────────────────────────────────────────────────────

  private parseFile(doc: Record<string, unknown>, _source: string): ToscaFile {
    const version = this.requireString(doc, "tosca_definitions_version", "$");
    if (version && !SUPPORTED_VERSIONS.has(version)) {
      this.addWarning(
        "$.tosca_definitions_version",
        `Unrecognised TOSCA version "${version}"`
      );
    }
    const file: ToscaFile = {
      tosca_definitions_version: version ?? "tosca_2_0",
    };

    if (doc.description) file.description = String(doc.description);
    if (doc.metadata)    file.metadata    = doc.metadata as ToscaFile["metadata"];
    if (doc.profile)     file.profile     = String(doc.profile);
    if (doc.imports)     file.imports     = this.parseImports(doc.imports, "$.imports");

    // Passthrough type maps — cast through unknown to satisfy strict types
    if (doc.artifact_types)
      file.artifact_types = doc.artifact_types as unknown as Record<string, ToscaArtifactType>;
    if (doc.data_types)
      file.data_types = doc.data_types as unknown as Record<string, ToscaDataType>;
    if (doc.capability_types)
      file.capability_types = doc.capability_types as unknown as Record<string, ToscaCapabilityType>;
    if (doc.interface_types)
      file.interface_types = doc.interface_types as unknown as Record<string, ToscaInterfaceType>;
    if (doc.group_types)
      file.group_types = doc.group_types as unknown as Record<string, ToscaGroupType>;
    if (doc.policy_types)
      file.policy_types = doc.policy_types as unknown as Record<string, ToscaPolicyType>;

    // Fully-parsed sections
    if (doc.relationship_types)
      file.relationship_types = this.parseRelationshipTypes(
        doc.relationship_types, "$.relationship_types"
      );
    if (doc.node_types)
      file.node_types = this.parseNodeTypes(doc.node_types, "$.node_types");

    const stRaw = doc.service_template ?? doc.topology_template;
    const stKey = doc.service_template ? "service_template" : "topology_template";
    if (stRaw !== undefined) {
      const st = this.parseServiceTemplate(stRaw, `$.${stKey}`);
      if (stKey === "service_template") file.service_template = st;
      else                              file.topology_template = st;
    } else {
      this.addWarning("$", "No service_template (or topology_template) found");
    }
    return file;
  }

  // ─── Service Template ──────────────────────────────────────────────────────

  private parseServiceTemplate(raw: unknown, path: string): ToscaServiceTemplate {
    if (!this.assertObject(raw, path)) return { node_templates: {} };
    const doc = raw as Record<string, unknown>;
    const st: ToscaServiceTemplate = { node_templates: {} };

    if (doc.description) st.description = String(doc.description);
    if (doc.metadata)    st.metadata    = doc.metadata as ToscaServiceTemplate["metadata"];
    if (doc.inputs)      st.inputs      = this.parseParameterMap(doc.inputs,  `${path}.inputs`);
    if (doc.outputs)     st.outputs     = this.parseParameterMap(doc.outputs, `${path}.outputs`);

    if (doc.node_templates)
      st.node_templates = this.parseNodeTemplates(doc.node_templates, `${path}.node_templates`);
    else
      this.addWarning(path, "service_template has no node_templates section");

    if (doc.relationship_templates)
      st.relationship_templates = this.parseRelationshipTemplates(
        doc.relationship_templates, `${path}.relationship_templates`
      );
    if (doc.groups)
      st.groups = this.parseGroupDefinitions(doc.groups, `${path}.groups`);
    if (doc.policies)
      st.policies = this.parsePolicyDefinitions(doc.policies, `${path}.policies`);
    if (doc.substitution_mappings)
      st.substitution_mappings = this.parseSubstitutionMapping(
        doc.substitution_mappings, `${path}.substitution_mappings`
      );
    if (doc.workflows)
      st.workflows = this.parseWorkflows(doc.workflows, `${path}.workflows`);

    return st;
  }

  // ─── Node Templates ────────────────────────────────────────────────────────

  private parseNodeTemplates(raw: unknown, path: string): Record<string, ToscaNodeTemplate> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaNodeTemplate> = {};
    for (const [name, val] of Object.entries(map)) {
      result[name] = this.parseNodeTemplate(val, `${path}.${name}`);
    }
    return result;
  }

  private parseNodeTemplate(raw: unknown, path: string): ToscaNodeTemplate {
    if (!this.assertObject(raw, path)) return { type: "unknown" };
    const doc = raw as Record<string, unknown>;
    const type = this.requireString(doc, "type", path);
    if (!type) this.addError(path, "Node template must have a 'type' keyname");

    const tpl: ToscaNodeTemplate = { type: type ?? "unknown" };
    if (doc.description)  tpl.description = String(doc.description);
    if (doc.metadata)     tpl.metadata    = doc.metadata as ToscaNodeTemplate["metadata"];
    if (doc.directives)   tpl.directives  = this.parseList(doc.directives, `${path}.directives`) as ToscaNodeTemplate["directives"];
    if (doc.properties)   tpl.properties  = doc.properties as Record<string, unknown>;
    if (doc.attributes)   tpl.attributes  = doc.attributes as Record<string, unknown>;
    if (doc.count != null) tpl.count      = Number(doc.count);
    if (doc.node_filter)  tpl.node_filter = doc.node_filter;
    if (doc.copy)         tpl.copy        = String(doc.copy);

    if (doc.requirements)
      tpl.requirements = this.parseRequirementAssignmentsList(doc.requirements, `${path}.requirements`);
    if (doc.capabilities)
      tpl.capabilities = this.parseCapabilityAssignments(doc.capabilities, `${path}.capabilities`);
    if (doc.interfaces)
      tpl.interfaces   = this.parseInterfaceAssignments(doc.interfaces, `${path}.interfaces`);
    if (doc.artifacts)
      tpl.artifacts    = this.parseArtifactDefinitions(doc.artifacts, `${path}.artifacts`);

    return tpl;
  }

  // ─── Node Types ────────────────────────────────────────────────────────────

  private parseNodeTypes(raw: unknown, path: string): Record<string, ToscaNodeType> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaNodeType> = {};
    for (const [name, val] of Object.entries(map)) {
      result[name] = this.parseNodeType(val, `${path}.${name}`);
    }
    return result;
  }

  private parseNodeType(raw: unknown, path: string): ToscaNodeType {
    if (!this.assertObject(raw, path)) return {};
    const doc = raw as Record<string, unknown>;
    const nt: ToscaNodeType = {};
    if (doc.derived_from) nt.derived_from = String(doc.derived_from);
    if (doc.version)      nt.version      = String(doc.version);
    if (doc.description)  nt.description  = String(doc.description);
    if (doc.metadata)     nt.metadata     = doc.metadata as ToscaNodeType["metadata"];
    if (doc.properties)   nt.properties   = doc.properties as Record<string, ToscaPropertyDefinition>;
    if (doc.attributes)   nt.attributes   = doc.attributes as Record<string, ToscaAttributeDefinition>;
    if (doc.capabilities) nt.capabilities = doc.capabilities as Record<string, ToscaCapabilityDefinition>;
    if (doc.requirements) nt.requirements = doc.requirements as Array<Record<string, ToscaRequirementDefinition>>;
    if (doc.interfaces)   nt.interfaces   = this.parseInterfaceDefinitions(doc.interfaces, `${path}.interfaces`);
    if (doc.artifacts)    nt.artifacts    = doc.artifacts as Record<string, ToscaArtifactDefinition>;
    return nt;
  }

  // ─── Relationship Types ────────────────────────────────────────────────────

  private parseRelationshipTypes(raw: unknown, path: string): Record<string, ToscaRelationshipType> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaRelationshipType> = {};
    for (const [name, val] of Object.entries(map)) {
      if (!this.assertObject(val, `${path}.${name}`)) continue;
      const doc = val as Record<string, unknown>;
      const rt: ToscaRelationshipType = {};
      if (doc.derived_from)          rt.derived_from          = String(doc.derived_from);
      if (doc.version)               rt.version               = String(doc.version);
      if (doc.description)           rt.description           = String(doc.description);
      if (doc.metadata)              rt.metadata              = doc.metadata as ToscaRelationshipType["metadata"];
      if (doc.properties)            rt.properties            = doc.properties as Record<string, ToscaPropertyDefinition>;
      if (doc.attributes)            rt.attributes            = doc.attributes as Record<string, ToscaAttributeDefinition>;
      if (doc.interfaces)            rt.interfaces            = this.parseInterfaceDefinitions(doc.interfaces, `${path}.${name}.interfaces`);
      if (doc.valid_capability_types) rt.valid_capability_types = this.parseList(doc.valid_capability_types, `${path}.${name}.valid_capability_types`) as string[];
      if (doc.valid_target_node_types) rt.valid_target_node_types = this.parseList(doc.valid_target_node_types, `${path}.${name}.valid_target_node_types`) as string[];
      if (doc.valid_source_node_types) rt.valid_source_node_types = this.parseList(doc.valid_source_node_types, `${path}.${name}.valid_source_node_types`) as string[];
      result[name] = rt;
    }
    return result;
  }

  // ─── Relationship Templates ────────────────────────────────────────────────

  private parseRelationshipTemplates(raw: unknown, path: string): Record<string, ToscaRelationshipTemplate> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaRelationshipTemplate> = {};
    for (const [name, val] of Object.entries(map)) {
      if (!this.assertObject(val, `${path}.${name}`)) continue;
      const doc = val as Record<string, unknown>;
      const type = this.requireString(doc, "type", `${path}.${name}`);
      const rt: ToscaRelationshipTemplate = { type: type ?? "unknown" };
      if (doc.description) rt.description = String(doc.description);
      if (doc.metadata)    rt.metadata    = doc.metadata as ToscaRelationshipTemplate["metadata"];
      if (doc.properties)  rt.properties  = doc.properties as Record<string, unknown>;
      if (doc.attributes)  rt.attributes  = doc.attributes as Record<string, unknown>;
      if (doc.interfaces)  rt.interfaces  = this.parseInterfaceAssignments(doc.interfaces, `${path}.${name}.interfaces`);
      if (doc.copy)        rt.copy        = String(doc.copy);
      result[name] = rt;
    }
    return result;
  }

  // ─── Interface Definitions (in types) ─────────────────────────────────────

  private parseInterfaceDefinitions(raw: unknown, path: string): Record<string, ToscaInterfaceDefinition> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaInterfaceDefinition> = {};
    for (const [name, val] of Object.entries(map)) {
      if (!this.assertObject(val, `${path}.${name}`)) continue;
      const doc = val as Record<string, unknown>;
      const type = this.requireString(doc, "type", `${path}.${name}`);
      const iface: ToscaInterfaceDefinition = { type: type ?? "unknown" };
      if (doc.description) iface.description = String(doc.description);
      if (doc.inputs)      iface.inputs      = this.parseParameterMap(doc.inputs, `${path}.${name}.inputs`);
      if (doc.operations)  iface.operations  = this.parseOperationDefinitions(doc.operations, `${path}.${name}.operations`);
      if (doc.notifications) iface.notifications = this.parseOperationDefinitions(doc.notifications, `${path}.${name}.notifications`) as Record<string, ToscaNotificationDefinition>;
      result[name] = iface;
    }
    return result;
  }

  // ─── Interface Assignments (in templates) ─────────────────────────────────

  private parseInterfaceAssignments(raw: unknown, path: string): Record<string, ToscaInterfaceAssignment> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaInterfaceAssignment> = {};
    for (const [name, val] of Object.entries(map)) {
      if (val === null || val === undefined) continue;
      if (!this.assertObject(val, `${path}.${name}`)) continue;
      const doc = val as Record<string, unknown>;
      const iface: ToscaInterfaceAssignment = {};
      if (doc.inputs)        iface.inputs        = doc.inputs as Record<string, unknown>;
      if (doc.operations)    iface.operations    = this.parseOperationAssignments(doc.operations, `${path}.${name}.operations`);
      if (doc.notifications) iface.notifications = this.parseOperationAssignments(doc.notifications, `${path}.${name}.notifications`) as Record<string, ToscaNotificationAssignment | string>;
      result[name] = iface;
    }
    return result;
  }

  // ─── Operation Definitions ─────────────────────────────────────────────────

  private parseOperationDefinitions(raw: unknown, path: string): Record<string, ToscaOperationDefinition> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaOperationDefinition> = {};
    for (const [name, val] of Object.entries(map)) {
      result[name] = this.parseOperationDefinition(val, `${path}.${name}`);
    }
    return result;
  }

  private parseOperationDefinition(raw: unknown, path: string): ToscaOperationDefinition {
    if (typeof raw === "string") return { implementation: raw };
    if (!this.assertObject(raw, path)) return {};
    const doc = raw as Record<string, unknown>;
    const op: ToscaOperationDefinition = {};
    if (doc.description)     op.description     = String(doc.description);
    if (doc.implementation != null) op.implementation = this.parseImplementation(doc.implementation, `${path}.implementation`);
    if (doc.inputs)          op.inputs          = this.parseParameterMap(doc.inputs, `${path}.inputs`);
    if (doc.outputs)         op.outputs         = this.parseParameterMap(doc.outputs, `${path}.outputs`);
    return op;
  }

  // ─── Operation Assignments ─────────────────────────────────────────────────

  private parseOperationAssignments(raw: unknown, path: string): Record<string, ToscaOperationAssignment | string> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaOperationAssignment | string> = {};
    for (const [name, val] of Object.entries(map)) {
      if (typeof val === "string") { result[name] = val; continue; }
      if (!this.assertObject(val, `${path}.${name}`)) continue;
      const doc = val as Record<string, unknown>;
      const op: ToscaOperationAssignment = {};
      if (doc.implementation != null) op.implementation = this.parseImplementation(doc.implementation, `${path}.${name}.implementation`);
      if (doc.inputs)  op.inputs  = doc.inputs  as Record<string, unknown>;
      if (doc.outputs) op.outputs = doc.outputs as Record<string, string | string[]>;
      result[name] = op;
    }
    return result;
  }

  // ─── Implementation ────────────────────────────────────────────────────────

  private parseImplementation(raw: unknown, path: string): ToscaOperationImplementation | string {
    if (typeof raw === "string") return raw;
    if (!this.assertObject(raw, path)) return {};
    const doc = raw as Record<string, unknown>;
    const impl: ToscaOperationImplementation = {};
    if (doc.primary != null) {
      impl.primary = typeof doc.primary === "string"
        ? doc.primary
        : doc.primary as ToscaArtifactInlineDefinition;
    }
    if (doc.dependencies) {
      const deps = (this.parseList(doc.dependencies, `${path}.dependencies`) as unknown[])
        .map((d): string | ToscaArtifactInlineDefinition =>
          typeof d === "string" ? d : (d as ToscaArtifactInlineDefinition)
        );
      impl.dependencies = deps;
    }
    if (doc.timeout != null)       impl.timeout        = Number(doc.timeout);
    if (doc.operation_host)        impl.operation_host  = String(doc.operation_host);
    return impl;
  }

  // ─── Capabilities ──────────────────────────────────────────────────────────

  private parseCapabilityDefinitions(raw: unknown, path: string): Record<string, ToscaCapabilityDefinition> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaCapabilityDefinition> = {};
    for (const [name, val] of Object.entries(map)) {
      if (!this.assertObject(val, `${path}.${name}`)) continue;
      const doc = val as Record<string, unknown>;
      const type = this.requireString(doc, "type", `${path}.${name}`);
      const cap: ToscaCapabilityDefinition = { type: type ?? "unknown" };
      if (doc.description) cap.description = String(doc.description);
      if (doc.properties)  cap.properties  = doc.properties as Record<string, ToscaPropertyDefinition>;
      if (doc.valid_source_node_types) cap.valid_source_node_types = this.parseList(doc.valid_source_node_types, `${path}.${name}.valid_source_node_types`) as string[];
      if (doc.valid_relationship_types) cap.valid_relationship_types = this.parseList(doc.valid_relationship_types, `${path}.${name}.valid_relationship_types`) as string[];
      result[name] = cap;
    }
    return result;
  }

  private parseCapabilityAssignments(raw: unknown, path: string): Record<string, ToscaCapabilityAssignment> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaCapabilityAssignment> = {};
    for (const [name, val] of Object.entries(map)) {
      if (!this.assertObject(val, `${path}.${name}`)) continue;
      const doc = val as Record<string, unknown>;
      const cap: ToscaCapabilityAssignment = {};
      if (doc.properties) cap.properties = doc.properties as Record<string, unknown>;
      if (doc.attributes) cap.attributes = doc.attributes as Record<string, unknown>;
      if (doc.directives) cap.directives = this.parseList(doc.directives, `${path}.${name}.directives`) as ToscaCapabilityAssignment["directives"];
      result[name] = cap;
    }
    return result;
  }

  // ─── Requirements ──────────────────────────────────────────────────────────

  private parseRequirementAssignmentsList(raw: unknown, path: string): Array<Record<string, ToscaRequirementAssignment | string>> {
    if (!Array.isArray(raw)) {
      this.addError(path, "requirements must be a YAML sequence");
      return [];
    }
    return (raw as unknown[]).map((item, i) => {
      if (!this.assertObject(item, `${path}[${i}]`)) return {};
      const entry = item as Record<string, unknown>;
      const result: Record<string, ToscaRequirementAssignment | string> = {};
      for (const [name, val] of Object.entries(entry)) {
        if (typeof val === "string") { result[name] = val; continue; }
        if (!this.assertObject(val, `${path}[${i}].${name}`)) continue;
        const doc = val as Record<string, unknown>;
        const ra: ToscaRequirementAssignment = {};
        if (doc.capability)              ra.capability  = String(doc.capability);
        if (doc.node != null)            ra.node        = doc.node as ToscaRequirementAssignment["node"];
        if (doc.relationship != null)    ra.relationship = doc.relationship as ToscaRequirementAssignment["relationship"];
        if (doc.allocation)              ra.allocation   = doc.allocation as Record<string, unknown>;
        if (doc.count != null)           ra.count        = Number(doc.count);
        if (doc.node_filter)             ra.node_filter  = doc.node_filter;
        if (doc.directives)              ra.directives   = this.parseList(doc.directives, `${path}[${i}].${name}.directives`) as string[];
        if (doc.optional != null)        ra.optional     = Boolean(doc.optional);
        result[name] = ra;
      }
      return result;
    });
  }

  // ─── Groups ────────────────────────────────────────────────────────────────

  private parseGroupDefinitions(raw: unknown, path: string): Record<string, ToscaGroupDefinition> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaGroupDefinition> = {};
    for (const [name, val] of Object.entries(map)) {
      if (!this.assertObject(val, `${path}.${name}`)) continue;
      const doc = val as Record<string, unknown>;
      const type = this.requireString(doc, "type", `${path}.${name}`);
      const g: ToscaGroupDefinition = {
        type: type ?? "unknown",
        members: this.parseList(doc.members ?? [], `${path}.${name}.members`) as string[],
      };
      if (doc.description) g.description = String(doc.description);
      if (doc.properties)  g.properties  = doc.properties as Record<string, unknown>;
      result[name] = g;
    }
    return result;
  }

  // ─── Policies ──────────────────────────────────────────────────────────────

  private parsePolicyDefinitions(raw: unknown, path: string): Array<Record<string, ToscaPolicyDefinition>> {
    if (!Array.isArray(raw)) {
      this.addError(path, "policies must be a YAML sequence");
      return [];
    }
    return (raw as unknown[]).map((item, i) => {
      if (!this.assertObject(item, `${path}[${i}]`)) return {};
      const entry = item as Record<string, unknown>;
      const result: Record<string, ToscaPolicyDefinition> = {};
      for (const [name, val] of Object.entries(entry)) {
        if (!this.assertObject(val, `${path}[${i}].${name}`)) continue;
        const doc = val as Record<string, unknown>;
        const type = this.requireString(doc, "type", `${path}[${i}].${name}`);
        const p: ToscaPolicyDefinition = { type: type ?? "unknown" };
        if (doc.description) p.description = String(doc.description);
        if (doc.properties)  p.properties  = doc.properties as Record<string, unknown>;
        if (doc.targets)     p.targets     = this.parseList(doc.targets, `${path}[${i}].${name}.targets`) as string[];
        result[name] = p;
      }
      return result;
    });
  }

  // ─── Substitution Mapping ──────────────────────────────────────────────────

  private parseSubstitutionMapping(raw: unknown, path: string): ToscaSubstitutionMapping {
    if (!this.assertObject(raw, path)) return { node_type: "unknown" };
    const doc = raw as Record<string, unknown>;
    const nodeType = this.requireString(doc, "node_type", path);
    const sm: ToscaSubstitutionMapping = { node_type: nodeType ?? "unknown" };
    if (doc.properties)    sm.properties    = doc.properties    as Record<string, string[]>;
    if (doc.attributes)    sm.attributes    = doc.attributes    as Record<string, string[]>;
    if (doc.capabilities)  sm.capabilities  = doc.capabilities  as Record<string, string[]>;
    if (doc.requirements)  sm.requirements  = doc.requirements  as Record<string, string[]>;
    if (doc.interfaces)    sm.interfaces    = doc.interfaces    as Record<string, string[]>;
    return sm;
  }

  // ─── Workflows ─────────────────────────────────────────────────────────────

  private parseWorkflows(raw: unknown, path: string): Record<string, ToscaWorkflowDefinition> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaWorkflowDefinition> = {};
    for (const [name, val] of Object.entries(map)) {
      if (!this.assertObject(val, `${path}.${name}`)) continue;
      const doc = val as Record<string, unknown>;
      const wf: ToscaWorkflowDefinition = {};
      if (doc.description) wf.description = String(doc.description);
      if (doc.inputs)      wf.inputs      = this.parseParameterMap(doc.inputs, `${path}.${name}.inputs`);
      if (doc.steps)       wf.steps       = doc.steps as ToscaWorkflowDefinition["steps"];
      result[name] = wf;
    }
    return result;
  }

  // ─── Imports ───────────────────────────────────────────────────────────────

  private parseImports(raw: unknown, path: string): Array<ToscaImportDefinition | string> {
    if (!Array.isArray(raw)) {
      this.addError(path, "imports must be a YAML sequence");
      return [];
    }
    return (raw as unknown[]).map((item) => {
      if (typeof item === "string") return item;
      if (typeof item === "object" && item !== null) {
        const doc = item as Record<string, unknown>;
        const imp: ToscaImportDefinition = {};
        if (doc.url)        imp.url        = String(doc.url);
        if (doc.profile)    imp.profile    = String(doc.profile);
        if (doc.repository) imp.repository = String(doc.repository);
        if (doc.namespace)  imp.namespace  = String(doc.namespace);
        if (doc.description) imp.description = String(doc.description);
        return imp;
      }
      return String(item);
    });
  }

  // ─── Parameter Map ─────────────────────────────────────────────────────────

  private parseParameterMap(raw: unknown, path: string): Record<string, ToscaParameterDefinition> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaParameterDefinition> = {};
    for (const [name, val] of Object.entries(map)) {
      if (val === null || val === undefined) continue;
      if (typeof val !== "object" || Array.isArray(val)) {
        result[name] = { value: val };
        continue;
      }
      const doc = val as Record<string, unknown>;
      const p: ToscaParameterDefinition = {};
      if (doc.type)        p.type        = String(doc.type);
      if (doc.description) p.description = String(doc.description);
      if (doc.required != null) p.required = Boolean(doc.required);
      if (doc.default != null)  p.default  = doc.default;
      if (doc.value != null)    p.value    = doc.value;
      if (doc.validation != null) p.validation = doc.validation;
      if (doc.entry_schema != null) p.entry_schema = doc.entry_schema as ToscaParameterDefinition["entry_schema"];
      result[name] = p;
    }
    return result;
  }

  // ─── Artifact Definitions ──────────────────────────────────────────────────

  private parseArtifactDefinitions(raw: unknown, path: string): Record<string, ToscaArtifactDefinition> {
    if (!this.assertObject(raw, path)) return {};
    const map = raw as Record<string, unknown>;
    const result: Record<string, ToscaArtifactDefinition> = {};
    for (const [name, val] of Object.entries(map)) {
      if (typeof val === "string") {
        result[name] = { type: "tosca.artifacts.File", file: val };
        continue;
      }
      if (!this.assertObject(val, `${path}.${name}`)) continue;
      const doc = val as Record<string, unknown>;
      const type = this.requireString(doc, "type", `${path}.${name}`);
      const file = this.requireString(doc, "file", `${path}.${name}`);
      const art: ToscaArtifactDefinition = {
        type: type ?? "tosca.artifacts.File",
        file: file ?? "",
      };
      if (doc.description)         art.description         = String(doc.description);
      if (doc.repository)          art.repository          = String(doc.repository);
      if (doc.checksum)            art.checksum            = String(doc.checksum);
      if (doc.checksum_algorithm)  art.checksum_algorithm  = String(doc.checksum_algorithm);
      if (doc.properties)          art.properties          = doc.properties as Record<string, unknown>;
      result[name] = art;
    }
    return result;
  }

  // ─── Utilities ─────────────────────────────────────────────────────────────

  private assertObject(val: unknown, path: string): val is Record<string, unknown> {
    if (val === null || val === undefined) return false;
    if (typeof val !== "object" || Array.isArray(val)) {
      this.addWarning(path, `Expected a mapping but got ${Array.isArray(val) ? "sequence" : typeof val}`);
      return false;
    }
    return true;
  }

  private requireString(doc: Record<string, unknown>, key: string, path: string): string | undefined {
    const val = doc[key];
    if (val === undefined || val === null) return undefined;
    if (typeof val !== "string") {
      this.addWarning(`${path}.${key}`, `Expected string but got ${typeof val}`);
      return String(val);
    }
    return val;
  }

  private parseList(raw: unknown, path: string): unknown[] {
    if (!Array.isArray(raw)) {
      this.addWarning(path, `Expected a YAML sequence but got ${typeof raw}`);
      return typeof raw === "string" ? [raw] : [];
    }
    return raw;
  }

  private addError(path: string, message: string): void {
    this.errors.push({ path, message, severity: "error" });
  }

  private addWarning(path: string, message: string): void {
    this.warnings.push({ path, message, severity: "warning" });
  }

  private buildResult(file: ToscaFile): ToscaParseResult {
    return {
      file,
      errors:   this.errors,
      warnings: this.warnings,
      stats:    this.computeStats(file),
    };
  }

  private computeStats(file: ToscaFile): ToscaStats {
    const st    = file.service_template ?? file.topology_template;
    const nodes = Object.values(st?.node_templates ?? {});
    const allIfaces = nodes.flatMap(n => Object.values(n.interfaces ?? {}));
    const allOps    = allIfaces.flatMap(i => Object.values(i.operations    ?? {}));
    const allNotifs = allIfaces.flatMap(i => Object.values(i.notifications ?? {}));
    const allReqs   = nodes.flatMap(n => (n.requirements ?? []).flatMap(r => Object.values(r)));
    return {
      nodeTemplates:     Object.keys(st?.node_templates ?? {}).length,
      nodeTypes:         Object.keys(file.node_types        ?? {}).length,
      relationshipTypes: Object.keys(file.relationship_types ?? {}).length,
      capabilityTypes:   Object.keys(file.capability_types   ?? {}).length,
      interfaceTypes:    Object.keys(file.interface_types    ?? {}).length,
      artifactTypes:     Object.keys(file.artifact_types     ?? {}).length,
      dataTypes:         Object.keys(file.data_types         ?? {}).length,
      groupTypes:        Object.keys(file.group_types        ?? {}).length,
      policyTypes:       Object.keys(file.policy_types       ?? {}).length,
      interfaces:        allIfaces.length,
      operations:        allOps.length,
      notifications:     allNotifs.length,
      relationships:     allReqs.length,
      groups:            Object.keys(st?.groups    ?? {}).length,
      policies:          (st?.policies ?? []).length,
      inputs:            Object.keys(st?.inputs    ?? {}).length,
      outputs:           Object.keys(st?.outputs   ?? {}).length,
      workflows:         Object.keys(st?.workflows ?? {}).length,
      imports:           (file.imports ?? []).length,
    };
  }
}

// ─── Exported Helper Functions ─────────────────────────────────────────────────

export function getServiceTemplate(file: ToscaFile) {
  return file.service_template ?? file.topology_template;
}

export function getNodeTemplates(file: ToscaFile): Array<[string, ToscaNodeTemplate]> {
  const st = getServiceTemplate(file);
  if (!st) return [];
  return Object.entries(st.node_templates ?? {});
}

export function getInterfaces(node: ToscaNodeTemplate): Array<[string, ToscaInterfaceAssignment]> {
  return Object.entries(node.interfaces ?? {});
}

export function getOperations(iface: ToscaInterfaceAssignment): Array<[string, ToscaOperationAssignment | string]> {
  return Object.entries(iface.operations ?? {});
}

export function getAllOperations(node: ToscaNodeTemplate): Array<[string, string, ToscaOperationAssignment | string]> {
  const result: Array<[string, string, ToscaOperationAssignment | string]> = [];
  for (const [ifName, iface] of getInterfaces(node)) {
    for (const [opName, op] of getOperations(iface)) {
      result.push([ifName, opName, op]);
    }
  }
  return result;
}

export function getImplementationPath(impl?: ToscaOperationImplementation | string): string | undefined {
  if (!impl) return undefined;
  if (typeof impl === "string") return impl;
  if (typeof impl.primary === "string") return impl.primary;
  if (typeof impl.primary === "object" && impl.primary?.file) return impl.primary.file;
  return undefined;
}

export function normalizeRequirement(val: import("./tosca-types").ToscaRequirementAssignment | string) {
  if (typeof val === "string") return { node: val };
  return val;
}
