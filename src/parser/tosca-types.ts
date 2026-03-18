/**
 * TOSCA v2.0 Type Definitions
 * Based on OASIS TOSCA Version 2.0 Committee Specification Draft 07 (October 2024)
 * https://docs.oasis-open.org/tosca/TOSCA/v2.0/csd07/
 */

// ─── Primitives ───────────────────────────────────────────────────────────────

export type ToscaVersion = string;
export type ToscaScalar = string;
export type ToscaTimestamp = string;
export type ToscaPrimitive = string | number | boolean | null;
// Loosened to unknown so YAML-parsed maps (which may contain nested objects) are accepted
export type ToscaMetadata = Record<string, unknown>;

export type ToscaBuiltInType =
  | "string" | "integer" | "float" | "boolean"
  | "bytes" | "nil" | "timestamp" | "scalar" | "version"
  | "list" | "map";

// ─── Schema / Parameter Definitions ──────────────────────────────────────────

export interface ToscaSchemaDefinition {
  type?: string;
  description?: string;
  required?: boolean;
  default?: unknown;
  validation?: unknown;
  entry_schema?: ToscaSchemaDefinition | string;
  key_schema?: ToscaSchemaDefinition | string;
  metadata?: ToscaMetadata;
}

export interface ToscaPropertyDefinition extends ToscaSchemaDefinition {
  type: string;
}

export interface ToscaAttributeDefinition extends ToscaSchemaDefinition {
  type: string;
  value?: unknown;
}

export interface ToscaParameterDefinition extends ToscaSchemaDefinition {
  type?: string;
  value?: unknown;
  mapping?: string[];
}

// ─── Artifact ─────────────────────────────────────────────────────────────────

export interface ToscaArtifactType {
  derived_from?: string;
  version?: ToscaVersion;
  metadata?: ToscaMetadata;
  description?: string;
  mime_type?: string;
  file_ext?: string[];
  properties?: Record<string, ToscaPropertyDefinition>;
}

export interface ToscaArtifactInlineDefinition {
  file: string;
  type?: string;
  repository?: string;
  description?: string;
  properties?: Record<string, unknown>;
}

export interface ToscaArtifactDefinition {
  type: string;
  file: string;
  repository?: string;
  description?: string;
  metadata?: ToscaMetadata;
  artifact_version?: string;
  checksum?: string;
  checksum_algorithm?: string;
  properties?: Record<string, unknown>;
}

// ─── Implementation ────────────────────────────────────────────────────────────

export interface ToscaOperationImplementation {
  primary?: string | ToscaArtifactInlineDefinition;
  dependencies?: Array<string | ToscaArtifactInlineDefinition>;
  timeout?: number;
  operation_host?: string;
}

// ─── Operations & Notifications ───────────────────────────────────────────────

export interface ToscaOperationDefinition {
  description?: string;
  implementation?: ToscaOperationImplementation | string;
  inputs?: Record<string, ToscaParameterDefinition>;
  outputs?: Record<string, ToscaParameterDefinition>;
}

export interface ToscaOperationAssignment {
  implementation?: ToscaOperationImplementation | string;
  inputs?: Record<string, unknown>;
  outputs?: Record<string, string | string[]>;
}

export interface ToscaNotificationDefinition {
  description?: string;
  implementation?: ToscaOperationImplementation | string;
  inputs?: Record<string, ToscaParameterDefinition>;
  outputs?: Record<string, ToscaParameterDefinition>;
}

export interface ToscaNotificationAssignment {
  implementation?: ToscaOperationImplementation | string;
  inputs?: Record<string, unknown>;
  outputs?: Record<string, string | string[]>;
}

// ─── Interfaces ────────────────────────────────────────────────────────────────

export interface ToscaInterfaceType {
  derived_from?: string;
  version?: ToscaVersion;
  metadata?: ToscaMetadata;
  description?: string;
  inputs?: Record<string, ToscaParameterDefinition>;
  operations?: Record<string, ToscaOperationDefinition>;
  notifications?: Record<string, ToscaNotificationDefinition>;
}

export interface ToscaInterfaceDefinition {
  type: string;
  description?: string;
  metadata?: ToscaMetadata;
  inputs?: Record<string, ToscaParameterDefinition>;
  operations?: Record<string, ToscaOperationDefinition>;
  notifications?: Record<string, ToscaNotificationDefinition>;
}

export interface ToscaInterfaceAssignment {
  inputs?: Record<string, unknown>;
  operations?: Record<string, ToscaOperationAssignment | string>;
  notifications?: Record<string, ToscaNotificationAssignment | string>;
}

// ─── Capabilities ──────────────────────────────────────────────────────────────

export interface ToscaCapabilityType {
  derived_from?: string;
  version?: ToscaVersion;
  metadata?: ToscaMetadata;
  description?: string;
  properties?: Record<string, ToscaPropertyDefinition>;
  attributes?: Record<string, ToscaAttributeDefinition>;
  valid_source_node_types?: string[];
  valid_relationship_types?: string[];
}

export interface ToscaCapabilityDefinition {
  type: string;
  description?: string;
  properties?: Record<string, ToscaPropertyDefinition>;
  attributes?: Record<string, ToscaAttributeDefinition>;
  valid_source_node_types?: string[];
  valid_relationship_types?: string[];
}

export interface ToscaCapabilityAssignment {
  properties?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  directives?: Array<"internal" | "external">;
}

// ─── Requirements ──────────────────────────────────────────────────────────────

export interface ToscaRelationshipDefinition {
  type: string;
  description?: string;
  metadata?: ToscaMetadata;
  properties?: Record<string, ToscaPropertyDefinition>;
  attributes?: Record<string, ToscaAttributeDefinition>;
  interfaces?: Record<string, ToscaInterfaceDefinition>;
}

export interface ToscaRequirementDefinition {
  description?: string;
  metadata?: ToscaMetadata;
  capability: string;
  node?: string;
  relationship: string | ToscaRelationshipDefinition;
  node_filter?: unknown;
  count_range?: [number, number | "UNBOUNDED"];
}

export interface ToscaRelationshipAssignment {
  type?: string;
  properties?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  interfaces?: Record<string, ToscaInterfaceAssignment>;
}

export interface ToscaRequirementAssignment {
  capability?: string;
  node?: string | [string, number | "$node_index"];
  relationship?: string | ToscaRelationshipAssignment;
  allocation?: Record<string, unknown>;
  count?: number;
  node_filter?: unknown;
  directives?: string[];
  optional?: boolean;
}

// ─── Node Types & Templates ────────────────────────────────────────────────────

export interface ToscaNodeType {
  derived_from?: string;
  version?: ToscaVersion;
  metadata?: ToscaMetadata;
  description?: string;
  properties?: Record<string, ToscaPropertyDefinition>;
  attributes?: Record<string, ToscaAttributeDefinition>;
  capabilities?: Record<string, ToscaCapabilityDefinition>;
  requirements?: Array<Record<string, ToscaRequirementDefinition>>;
  interfaces?: Record<string, ToscaInterfaceDefinition>;
  artifacts?: Record<string, ToscaArtifactDefinition>;
}

export type ToscaDirective = "create" | "select" | "substitute";

export interface ToscaNodeTemplate {
  type: string;
  description?: string;
  metadata?: ToscaMetadata;
  directives?: ToscaDirective[];
  properties?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  requirements?: Array<Record<string, ToscaRequirementAssignment | string>>;
  capabilities?: Record<string, ToscaCapabilityAssignment>;
  interfaces?: Record<string, ToscaInterfaceAssignment>;
  artifacts?: Record<string, ToscaArtifactDefinition>;
  count?: number;
  node_filter?: unknown;
  copy?: string;
}

// ─── Relationship Types & Templates ───────────────────────────────────────────

export interface ToscaRelationshipType {
  derived_from?: string;
  version?: ToscaVersion;
  metadata?: ToscaMetadata;
  description?: string;
  properties?: Record<string, ToscaPropertyDefinition>;
  attributes?: Record<string, ToscaAttributeDefinition>;
  interfaces?: Record<string, ToscaInterfaceDefinition>;
  valid_capability_types?: string[];
  valid_target_node_types?: string[];
  valid_source_node_types?: string[];
}

export interface ToscaRelationshipTemplate {
  type: string;
  description?: string;
  metadata?: ToscaMetadata;
  properties?: Record<string, unknown>;
  attributes?: Record<string, unknown>;
  interfaces?: Record<string, ToscaInterfaceAssignment>;
  copy?: string;
}

// ─── Groups & Policies ────────────────────────────────────────────────────────

export interface ToscaGroupType {
  derived_from?: string;
  version?: ToscaVersion;
  metadata?: ToscaMetadata;
  description?: string;
  properties?: Record<string, ToscaPropertyDefinition>;
  attributes?: Record<string, ToscaAttributeDefinition>;
  members?: string[];
  interfaces?: Record<string, ToscaInterfaceDefinition>;
}

export interface ToscaGroupDefinition {
  type: string;
  description?: string;
  metadata?: ToscaMetadata;
  properties?: Record<string, unknown>;
  members: string[];
  interfaces?: Record<string, ToscaInterfaceAssignment>;
}

export interface ToscaTriggerDefinition {
  description?: string;
  event: string;
  condition?: unknown;
  action: unknown[];
}

export interface ToscaPolicyType {
  derived_from?: string;
  version?: ToscaVersion;
  metadata?: ToscaMetadata;
  description?: string;
  properties?: Record<string, ToscaPropertyDefinition>;
  targets?: string[];
  triggers?: Record<string, ToscaTriggerDefinition>;
}

export interface ToscaPolicyDefinition {
  type: string;
  description?: string;
  metadata?: ToscaMetadata;
  properties?: Record<string, unknown>;
  targets?: string[];
  triggers?: Record<string, ToscaTriggerDefinition>;
}

// ─── Substitution Mapping ──────────────────────────────────────────────────────

export interface ToscaSubstitutionMapping {
  node_type: string;
  substitution_filter?: unknown;
  properties?: Record<string, string[]>;
  attributes?: Record<string, string[]>;
  capabilities?: Record<string, string[]>;
  requirements?: Record<string, string[]>;
  interfaces?: Record<string, string[]>;
}

// ─── Workflows ─────────────────────────────────────────────────────────────────

export interface ToscaWorkflowDefinition {
  description?: string;
  metadata?: ToscaMetadata;
  inputs?: Record<string, ToscaParameterDefinition>;
  preconditions?: unknown[];
  steps?: Record<string, ToscaWorkflowStepDefinition>;
}

export interface ToscaWorkflowStepDefinition {
  target: string;
  target_relationship?: string;
  filter?: unknown[];
  activities: ToscaActivityDefinition[];
  on_success?: string[];
  on_failure?: string[];
}

export type ToscaActivityDefinition =
  | { delegate: string | { workflow: string; inputs?: Record<string, unknown> } }
  | { set_state: string }
  | { call_operation: string | { operation: string; inputs?: Record<string, unknown> } }
  | { inline: string | { workflow: string; inputs?: Record<string, unknown> } };

// ─── Import Definition ─────────────────────────────────────────────────────────

export interface ToscaImportDefinition {
  url?: string;
  profile?: string;
  repository?: string;
  namespace?: string;
  description?: string;
  metadata?: ToscaMetadata;
}

// ─── Function Definitions ──────────────────────────────────────────────────────

export interface ToscaFunctionSignature {
  arguments?: ToscaSchemaDefinition[];
  optional_arguments?: ToscaSchemaDefinition[];
  variadic?: boolean;
  result?: ToscaSchemaDefinition;
  implementation?: ToscaOperationImplementation | string;
}

export interface ToscaFunctionDefinition {
  signatures: ToscaFunctionSignature[];
  description?: string;
  metadata?: ToscaMetadata;
}

// ─── Data Types ────────────────────────────────────────────────────────────────

export interface ToscaDataType {
  derived_from?: string;
  version?: ToscaVersion;
  metadata?: ToscaMetadata;
  description?: string;
  validation?: unknown;
  properties?: Record<string, ToscaPropertyDefinition>;
}

// ─── Service Template ──────────────────────────────────────────────────────────

export interface ToscaServiceTemplate {
  description?: string;
  metadata?: ToscaMetadata;
  inputs?: Record<string, ToscaParameterDefinition>;
  outputs?: Record<string, ToscaParameterDefinition>;
  node_templates: Record<string, ToscaNodeTemplate>;
  relationship_templates?: Record<string, ToscaRelationshipTemplate>;
  groups?: Record<string, ToscaGroupDefinition>;
  policies?: Array<Record<string, ToscaPolicyDefinition>>;
  substitution_mappings?: ToscaSubstitutionMapping;
  workflows?: Record<string, ToscaWorkflowDefinition>;
}

// ─── Top-Level TOSCA File ──────────────────────────────────────────────────────

export interface ToscaFile {
  tosca_definitions_version: string;
  description?: string;
  metadata?: ToscaMetadata;
  profile?: string;
  imports?: Array<ToscaImportDefinition | string>;
  repositories?: Record<string, { url: string; description?: string }>;
  artifact_types?: Record<string, ToscaArtifactType>;
  data_types?: Record<string, ToscaDataType>;
  capability_types?: Record<string, ToscaCapabilityType>;
  interface_types?: Record<string, ToscaInterfaceType>;
  relationship_types?: Record<string, ToscaRelationshipType>;
  node_types?: Record<string, ToscaNodeType>;
  group_types?: Record<string, ToscaGroupType>;
  policy_types?: Record<string, ToscaPolicyType>;
  functions?: Record<string, ToscaFunctionDefinition>;
  service_template?: ToscaServiceTemplate;
  topology_template?: ToscaServiceTemplate;
}

// ─── Parser Result ─────────────────────────────────────────────────────────────

export interface ToscaParseResult {
  file: ToscaFile;
  errors: ToscaValidationError[];
  warnings: ToscaValidationWarning[];
  stats: ToscaStats;
}

export interface ToscaValidationError {
  path: string;
  message: string;
  severity: "error";
}

export interface ToscaValidationWarning {
  path: string;
  message: string;
  severity: "warning";
}

export interface ToscaStats {
  nodeTemplates: number;
  nodeTypes: number;
  relationshipTypes: number;
  capabilityTypes: number;
  interfaceTypes: number;
  artifactTypes: number;
  dataTypes: number;
  groupTypes: number;
  policyTypes: number;
  interfaces: number;
  operations: number;
  notifications: number;
  relationships: number;
  groups: number;
  policies: number;
  inputs: number;
  outputs: number;
  workflows: number;
  imports: number;
}
