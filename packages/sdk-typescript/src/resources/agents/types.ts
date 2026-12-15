import type { WorkflowDetail } from '../workflows/types';

export interface Rule {
  // Only `id` is guaranteed; a workflow may carry a partially-populated rule.
  readonly id: string;
  readonly name: string | null;
  readonly trigger: string | null;
  readonly condition: string | null;
  readonly response: string | null;
  readonly action: string | null;
  readonly enabled: boolean | null;
}

export interface RuleInput {
  id: string;
  name: string;
  trigger: string;
  condition?: string | null;
  response: string;
  action?: string | null;
  enabled: boolean;
}

export type AgentPersona = 'professional' | 'friendly' | 'concise';
export type AgentLiveStatusValue = 'development' | 'live' | 'paused';

export interface Agent {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly language: string | null;
  readonly persona: AgentPersona | null;
  readonly workflow_id: string | null;
  readonly timezone: string | null;
  readonly logo: string | null;
  readonly business_name: string | null;
  readonly business_address: string | null;
  readonly business_email: string | null;
  readonly business_description: string | null;
  readonly test_channel_code: string | null;
  readonly status: AgentLiveStatusValue | null;
  readonly status_reason: string | null;
  readonly escalation_email: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface AgentDetail extends Agent {
  readonly knowledge_bases: readonly KnowledgeBaseSummary[];
  readonly integrations: readonly IntegrationSummary[];
  readonly channels: readonly AgentChannel[];
}

export interface AgentCreateResponse extends Agent {
  readonly workflow: WorkflowDetail | null;
}

export interface CreateAgentBody {
  workflow_id: string;
  name: string;
  description: string;
  language?: string;
  persona?: AgentPersona;
  timezone?: string;
  logo?: string;
  business_name?: string;
  business_address?: string;
  business_email?: string;
  business_description?: string;
  escalation_email?: string;
}

export type UpdateAgentBody = Partial<CreateAgentBody>;

export interface UpdateLiveStatusBody {
  status: AgentLiveStatusValue;
  status_reason?: string;
}

export interface AgentLiveStatus {
  readonly status: string;
  readonly status_reason: string | null;
}

export interface IntegrationConfigField {
  readonly key: string;
  readonly label: string;
  readonly type: string;
  readonly required: boolean;
}

export interface IntegrationAction {
  readonly action_name: string;
  readonly name: string;
  readonly description: string | null;
  readonly category: string;
  readonly is_enabled: boolean;
  readonly require_human_approval: boolean;
}

export interface IntegrationSummary {
  readonly id: string;
  readonly type: string;
  readonly name: string;
  readonly status: string;
  readonly is_connected: boolean;
}

export interface AgentIntegration extends IntegrationSummary {
  readonly config_fields: readonly IntegrationConfigField[];
  readonly actions: readonly IntegrationAction[];
}

export interface AgentChannel {
  readonly id: string;
  readonly type: string;
  readonly name: string;
  readonly status: string;
  readonly is_connected: boolean;
}

export interface AgentAction {
  readonly id: string;
  readonly integration_id: string;
  readonly integration_type: string;
  readonly integration_name: string;
  readonly name: string;
  readonly action_name: string;
  readonly description: string | null;
  readonly is_enabled: boolean;
}

export interface BulkActionIdsBody {
  action_ids: string[];
}

export interface BulkActionUpdate {
  readonly updated_count: number;
}

export interface KnowledgeBaseSummary {
  readonly id: string;
  readonly type: 'text' | 'url';
  readonly name: string;
  readonly description: string | null;
}

export interface KnowledgeBaseItem extends KnowledgeBaseSummary {
  readonly url: string | null;
  readonly content: string | null;
}

export interface CreateKnowledgeBaseTextBody {
  type: 'text';
  name: string;
  description?: string | null;
  content: string;
}

export interface CreateKnowledgeBaseUrlBody {
  type: 'url';
  name: string;
  description?: string | null;
  url: string;
}

export type CreateKnowledgeBaseBody = CreateKnowledgeBaseTextBody | CreateKnowledgeBaseUrlBody;

export interface UpdateKnowledgeBaseBody {
  name?: string;
  description?: string | null;
  content?: string | null;
  url?: string | null;
}

export type BimpeaiIntegrationType =
  | 'bumpa'
  | 'google_calendar'
  | 'google_sheets'
  | 'paystack'
  | 'stripe';

export interface BimpeaiIntegration {
  readonly id: string | null;
  readonly type: BimpeaiIntegrationType;
  readonly name: string;
  readonly status: string;
  readonly is_connected: boolean;
}

export interface BimpeaiConfigureBody {
  type: BimpeaiIntegrationType;
  token?: string;
  public_key?: string;
  secret_key?: string;
  currency?: string;
}

export interface OnboardingUrl {
  readonly onboarding_url: string;
}

export interface DeploymentWhatsAppChannel {
  readonly is_enabled: boolean;
  readonly start_message: string;
  readonly phone_number?: string | null;
  readonly url?: string | null;
}

export interface DeploymentInstagramChannel {
  readonly is_enabled: boolean;
  readonly start_message: string;
  readonly username?: string | null;
  readonly url?: string | null;
}

export interface DeploymentMessengerChannel {
  readonly is_enabled: boolean;
  readonly start_message: string;
  readonly page?: string | null;
  readonly url?: string | null;
}

export interface DeploymentTelephonyChannel {
  readonly is_enabled: boolean;
}

export interface DeploymentChannels {
  readonly whatsapp: DeploymentWhatsAppChannel;
  readonly instagram: DeploymentInstagramChannel;
  readonly messenger: DeploymentMessengerChannel;
  readonly telephony: DeploymentTelephonyChannel;
}

export interface AgentTestCode {
  readonly code: string;
  readonly channels: DeploymentChannels;
}

export type IntegrationAuthType = 'none' | 'bearer' | 'basic' | 'api_key' | 'custom';

export interface IntegrationAuthConfig {
  token?: string;
  api_key?: string;
  header_name?: string;
  username?: string;
  password?: string;
}

export interface IntegrationTool {
  readonly id: string;
  readonly action_name: string;
  readonly name: string;
  readonly description: string | null;
  readonly category: string;
  readonly is_enabled: boolean;
}

export interface CustomApiConfig {
  readonly name: string;
  readonly base_url?: string;
  readonly auth_type: string;
  /** Whether tool calls carry the X-Bimpe-* conversation headers. */
  readonly forward_context?: boolean;
}

export interface CustomApiIntegration {
  readonly id: string;
  readonly config: CustomApiConfig;
}

export interface CustomApiConfigureBody {
  name: string;
  description?: string;
  base_url?: string;
  auth_type?: IntegrationAuthType;
  auth_config?: IntegrationAuthConfig;
  test_endpoint?: string;
  /**
   * Send X-Bimpe-Agent-Id, X-Bimpe-Conversation-Id, X-Bimpe-Channel-User-Id and
   * X-Bimpe-Channel-Type with every tool call. Off by default.
   */
  forward_context?: boolean;
}

export type ParameterType = 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';

export interface ParameterDefinition {
  name: string;
  type: ParameterType;
  description: string;
  required?: boolean;
  items?: ParameterDefinition;
  properties?: Record<string, unknown>;
}

export type ToolHttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface ToolResponseMapping {
  path?: string;
  success_message?: string;
  error_message?: string;
}

export interface CustomApiCreateToolBody {
  name: string;
  http_method: ToolHttpMethod;
  url_template: string;
  description?: string;
  url_params?: ParameterDefinition[];
  body_params?: ParameterDefinition[];
  headers_template?: Record<string, unknown>;
  body_template?: Record<string, unknown>;
  auth_type?: IntegrationAuthType;
  auth_config?: Record<string, unknown>;
  response_mapping?: ToolResponseMapping;
  category?: string;
  require_human_approval?: boolean;
  timeout?: number;
}

export type McpServerTransport = 'http_sse' | 'streamable_http';

export interface McpServerConfig {
  readonly name: string;
  readonly server_url: string;
  readonly transport: McpServerTransport;
  readonly auth_type: string;
  /** Whether tool calls carry the X-Bimpe-* conversation headers. */
  readonly forward_context?: boolean;
}

export interface McpServerIntegration {
  readonly id: string;
  readonly config: McpServerConfig;
}

export interface McpServerConfigureBody {
  name: string;
  server_url: string;
  transport?: McpServerTransport;
  auth_type?: IntegrationAuthType;
  auth_config?: IntegrationAuthConfig;
  /**
   * Send X-Bimpe-Agent-Id, X-Bimpe-Conversation-Id, X-Bimpe-Channel-User-Id and
   * X-Bimpe-Channel-Type with every tool call. Off by default.
   */
  forward_context?: boolean;
}

export interface McpServerTestResult {
  readonly success: boolean;
  readonly message: string;
  readonly error?: string;
  readonly tools_count?: number;
}

export interface McpServerDiscoverResult {
  readonly discovered: number;
  readonly created: number;
  readonly updated: number;
  readonly disabled: number;
}

export interface PipedreamConfigureBody {
  app_slug: string;
  app_name?: string;
  app_icon?: string;
}

export interface PipedreamIntegrationConfig {
  readonly app_slug: string;
  readonly app_name?: string;
  readonly app_icon?: string | null;
  readonly server_url: string;
}

export interface PipedreamIntegration {
  readonly id: string;
  readonly channel_type: string;
  readonly config: PipedreamIntegrationConfig;
}

// ---------------------------------------------------------------- Webhook endpoints

export interface WebhookEndpoint {
  readonly id: string;
  readonly agent_id: string;
  readonly name: string;
  readonly url: string;
  /** Last four characters of the signing secret. */
  readonly secret_last4: string;
  readonly events: readonly string[];
  readonly is_active: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface WebhookEndpointWithSecret extends WebhookEndpoint {
  /** The full signing secret. Returned only when an endpoint is created or its secret rotated. */
  readonly secret: string;
}

export interface RotatedWebhookEndpoint extends WebhookEndpointWithSecret {
  /** Until this time requests are signed with both the new and the previous secret. */
  readonly previous_secret_expires_at: string;
}

export interface CreateWebhookBody {
  name: string;
  /** HTTPS URL that receives the events. */
  url: string;
  /** Event types to receive; see `webhooks.eventTypes()`. */
  events: string[];
}

export interface UpdateWebhookBody {
  name?: string;
  url?: string;
  events?: string[];
  is_active?: boolean;
}

export interface WebhookTestResult {
  readonly event_id: string;
}

export interface WebhookDelivery {
  readonly id: string;
  readonly status: string;
  readonly attempt: number;
  readonly http_status: number | null;
  readonly error_message: string | null;
  readonly created_at: string;
  readonly completed_at: string | null;
  readonly event: { readonly id: string; readonly type: string; readonly created_at: string };
}

export interface ListWebhookDeliveriesQuery {
  page?: number;
  /** 1 to 100, default 20. */
  limit?: number;
}

// ---------------------------------------------------------------- WhatsApp number

export interface ConnectWhatsAppBody {
  /** Access token from Meta (for example from Embedded Signup). */
  token: string;
  phone_no_id: string;
  waba_id: string;
}

export interface WhatsAppConnection {
  readonly id: string;
  readonly channel_type: string;
  readonly channel_status: string;
  readonly is_connected: boolean;
  readonly created_at: string;
  readonly updated_at: string;
}

export type WhatsAppHealthStatus = 'connected' | 'pending' | 'restricted' | 'disconnected';

export interface WhatsAppHealth {
  readonly channel_id: string;
  readonly status: WhatsAppHealthStatus;
  readonly is_connected: boolean;
  readonly channel_status: string;
  readonly phone_number_id: string | null;
  readonly waba_id: string | null;
  readonly display_phone_number: string | null;
  readonly verified_name: string | null;
  readonly meta_status: string | null;
  /** GREEN, YELLOW or RED. */
  readonly quality_rating: string | null;
  readonly messaging_limit_tier: string | null;
  readonly name_status: string | null;
  readonly throughput: string | null;
  readonly meta_error: string | null;
  readonly checked_at: string;
}

// ---------------------------------------------------------------- WhatsApp templates

export type WhatsAppTemplateCategory =
  | 'utility'
  | 'marketing'
  | 'authentication'
  | 'UTILITY'
  | 'MARKETING'
  | 'AUTHENTICATION';

export interface WhatsAppTemplateComponent {
  /** HEADER, BODY, FOOTER or BUTTONS. */
  type: string;
  format?: string;
  text?: string;
  /** Examples Meta requires, e.g. `{ body_text: [["Awa", "10:00"]] }`. */
  example?: Record<string, unknown>;
  buttons?: Array<Record<string, unknown>>;
}

export interface WhatsAppTemplate {
  readonly id: string;
  readonly agent_id: string;
  readonly channel_id: string;
  readonly meta_template_id: string | null;
  readonly name: string;
  readonly language: string;
  readonly category: string;
  /** pending, approved, rejected, paused or disabled. */
  readonly status: string;
  readonly rejected_reason: string | null;
  readonly quality_score: string | null;
  readonly components: unknown;
  readonly last_synced_at: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface ListWhatsAppTemplatesQuery {
  status?: string;
  /** Pull the latest from Meta before listing. */
  sync?: boolean;
}

export interface CreateWhatsAppTemplateBody {
  /** Lowercase letters, digits and underscores. */
  name: string;
  language: string;
  category: WhatsAppTemplateCategory;
  components: WhatsAppTemplateComponent[];
  allow_category_change?: boolean;
}

export interface UpdateWhatsAppTemplateBody {
  components?: WhatsAppTemplateComponent[];
  category?: WhatsAppTemplateCategory;
}

export interface WhatsAppTemplateSyncResult {
  readonly synced: number;
  readonly removed: number;
}

export interface SendWhatsAppTemplateBody {
  /** Customer phone number in international format. */
  to: string;
  template_name: string;
  language: string;
  /** Values for the body placeholders, in order. */
  variables?: string[];
  header_variables?: string[];
  header_media?: { type: 'image' | 'video' | 'document'; url: string; filename?: string };
  button_url_variables?: Array<{ index: number; value: string }>;
  /** Raw Meta components, for anything the fields above do not cover. */
  components?: unknown[];
  customer_name?: string;
}

export interface SentWhatsAppTemplate {
  readonly conversation_id: string;
  readonly message_id: string;
  readonly channel_message_id: string | null;
  readonly status: string | null;
  readonly message: string;
  readonly created_at: string;
}

// ---------------------------------------------------------------- Setup links

export type ConnectSessionChannel = 'whatsapp' | 'instagram' | 'messenger';

export interface CreateConnectSessionBody {
  /** Channels the link offers. Defaults to all three. */
  channels?: ConnectSessionChannel[];
  /** Must be https. Bimpe adds `session` and `status` query parameters. */
  return_url?: string;
  /** Your own id for this link, echoed in `channel.connected` events. */
  reference?: string;
  /** 15 to 10080 (7 days). Default 1440 (24 hours). */
  expires_in_minutes?: number;
}

export interface ConnectSession {
  readonly id: string;
  readonly agent_id: string;
  readonly status: 'pending' | 'completed' | 'revoked' | 'expired';
  readonly channels: readonly ConnectSessionChannel[];
  readonly connected: Readonly<Partial<Record<ConnectSessionChannel, Record<string, unknown>>>>;
  readonly reference: string | null;
  readonly return_url: string | null;
  readonly expires_at: string;
  readonly last_opened_at: string | null;
  readonly completed_at: string | null;
  readonly revoked_at: string | null;
  readonly created_at: string;
}

export interface ConnectSessionWithUrl extends ConnectSession {
  /** The link to send the customer. Returned only once. */
  readonly url: string;
}

export interface ListConnectSessionsQuery {
  /** 1 to 100, default 20. */
  limit?: number;
}
