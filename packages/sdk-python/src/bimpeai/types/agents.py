from __future__ import annotations

from typing import TYPE_CHECKING, Any, Literal

from pydantic import BaseModel, ConfigDict
from typing_extensions import NotRequired, TypedDict

if TYPE_CHECKING:
    from .workflows import WorkflowDetail

AgentPersona = Literal["professional", "friendly", "concise"]
AgentLiveStatusValue = Literal["development", "live", "paused"]


class _Model(BaseModel):
    model_config = ConfigDict(extra="allow", frozen=True)


class Rule(_Model):
    # Only `id` is guaranteed. The rest are optional so a workflow carrying a
    # partially-populated rule (e.g. one created without `enabled`) can never
    # fail validation of the whole workflow on read-back.
    id: str
    name: str | None = None
    trigger: str | None = None
    condition: str | None = None
    response: str | None = None
    action: str | None = None
    enabled: bool | None = None


class IntegrationConfigField(_Model):
    key: str
    label: str
    type: str
    required: bool


class IntegrationAction(_Model):
    action_name: str
    name: str
    description: str | None = None
    category: str
    is_enabled: bool
    require_human_approval: bool


class IntegrationSummary(_Model):
    id: str
    type: str
    name: str
    status: str
    is_connected: bool


class AgentIntegration(IntegrationSummary):
    config_fields: list[IntegrationConfigField] = []
    actions: list[IntegrationAction] = []


class AgentChannel(_Model):
    id: str
    type: str
    name: str
    status: str
    is_connected: bool


class AgentAction(_Model):
    id: str
    integration_id: str
    integration_type: str
    integration_name: str
    name: str
    action_name: str
    description: str | None = None
    is_enabled: bool


class KnowledgeBaseSummary(_Model):
    id: str
    type: Literal["text", "url"]
    name: str
    description: str | None = None


class KnowledgeBaseItem(KnowledgeBaseSummary):
    url: str | None = None
    content: str | None = None


class Agent(_Model):
    id: str
    name: str
    description: str
    language: str | None = None
    persona: AgentPersona | None = None
    workflow_id: str | None = None
    timezone: str | None = None
    logo: str | None = None
    business_name: str | None = None
    business_address: str | None = None
    business_email: str | None = None
    business_description: str | None = None
    test_channel_code: str | None = None
    status: AgentLiveStatusValue | None = None
    status_reason: str | None = None
    escalation_email: str | None = None
    created_at: str
    updated_at: str


class AgentDetail(Agent):
    knowledge_bases: list[KnowledgeBaseSummary] = []
    integrations: list[IntegrationSummary] = []
    channels: list[AgentChannel] = []


class AgentCreateResponse(Agent):
    workflow: WorkflowDetail | None = None


class AgentLiveStatus(_Model):
    status: str
    status_reason: str | None = None


class BulkActionUpdate(_Model):
    updated_count: int


class RuleInput(TypedDict):
    id: str
    name: str
    trigger: str
    response: str
    enabled: bool
    condition: NotRequired[str | None]
    action: NotRequired[str | None]


class CreateAgentBody(TypedDict):
    workflow_id: str
    name: str
    description: str
    language: NotRequired[str]
    persona: NotRequired[AgentPersona]
    timezone: NotRequired[str]
    logo: NotRequired[str]
    business_name: NotRequired[str]
    business_address: NotRequired[str]
    business_email: NotRequired[str]
    business_description: NotRequired[str]
    escalation_email: NotRequired[str]


class UpdateAgentBody(TypedDict, total=False):
    workflow_id: str
    name: str
    description: str
    language: str
    persona: AgentPersona
    timezone: str
    logo: str
    business_name: str
    business_address: str
    business_email: str
    business_description: str
    escalation_email: str


class UpdateLiveStatusBody(TypedDict):
    status: AgentLiveStatusValue
    status_reason: NotRequired[str]


class BulkActionIdsBody(TypedDict):
    action_ids: list[str]


class CreateKnowledgeBaseTextBody(TypedDict):
    type: Literal["text"]
    name: str
    content: str
    description: NotRequired[str | None]


class CreateKnowledgeBaseUrlBody(TypedDict):
    type: Literal["url"]
    name: str
    url: str
    description: NotRequired[str | None]


CreateKnowledgeBaseBody = CreateKnowledgeBaseTextBody | CreateKnowledgeBaseUrlBody


class UpdateKnowledgeBaseBody(TypedDict, total=False):
    name: str
    description: str | None
    content: str | None
    url: str | None


BimpeaiIntegrationType = Literal["bumpa", "google_calendar", "google_sheets", "paystack", "stripe"]


class BimpeaiIntegration(_Model):
    id: str | None = None
    type: BimpeaiIntegrationType
    name: str
    status: str
    is_connected: bool


class OnboardingUrl(_Model):
    onboarding_url: str


class DeploymentWhatsAppChannel(_Model):
    is_enabled: bool
    start_message: str
    phone_number: str | None = None
    url: str | None = None


class DeploymentInstagramChannel(_Model):
    is_enabled: bool
    start_message: str
    username: str | None = None
    url: str | None = None


class DeploymentMessengerChannel(_Model):
    is_enabled: bool
    start_message: str
    page: str | None = None
    url: str | None = None


class DeploymentTelephonyChannel(_Model):
    is_enabled: bool


class DeploymentChannels(_Model):
    whatsapp: DeploymentWhatsAppChannel
    instagram: DeploymentInstagramChannel
    messenger: DeploymentMessengerChannel
    telephony: DeploymentTelephonyChannel


class AgentTestCode(_Model):
    code: str
    channels: DeploymentChannels


class BimpeaiConfigureBody(TypedDict):
    type: BimpeaiIntegrationType
    token: NotRequired[str]
    public_key: NotRequired[str]
    secret_key: NotRequired[str]
    currency: NotRequired[str]


IntegrationAuthType = Literal["none", "bearer", "basic", "api_key", "custom"]
ParameterType = Literal["string", "number", "integer", "boolean", "array", "object"]
ToolHttpMethod = Literal["GET", "POST", "PUT", "DELETE", "PATCH"]
McpServerTransport = Literal["http_sse", "streamable_http"]


class IntegrationTool(_Model):
    id: str
    action_name: str
    name: str
    description: str | None = None
    category: str
    is_enabled: bool


class CustomApiConfig(_Model):
    name: str
    base_url: str | None = None
    auth_type: str
    forward_context: bool | None = None


class CustomApiIntegration(_Model):
    id: str
    config: CustomApiConfig


class McpServerConfig(_Model):
    name: str
    server_url: str
    transport: McpServerTransport
    auth_type: str
    forward_context: bool | None = None


class McpServerIntegration(_Model):
    id: str
    config: McpServerConfig


class McpServerTestResult(_Model):
    success: bool
    message: str
    error: str | None = None
    tools_count: int | None = None


class McpServerDiscoverResult(_Model):
    discovered: int
    created: int
    updated: int
    disabled: int


class PipedreamIntegrationConfig(_Model):
    app_slug: str
    app_name: str | None = None
    app_icon: str | None = None
    server_url: str


class PipedreamIntegration(_Model):
    id: str
    channel_type: str
    config: PipedreamIntegrationConfig


class IntegrationAuthConfig(TypedDict, total=False):
    token: str
    api_key: str
    header_name: str
    username: str
    password: str


class ToolResponseMapping(TypedDict, total=False):
    path: str
    success_message: str
    error_message: str


class CustomApiConfigureBody(TypedDict):
    name: str
    description: NotRequired[str]
    base_url: NotRequired[str]
    auth_type: NotRequired[IntegrationAuthType]
    auth_config: NotRequired[IntegrationAuthConfig]
    test_endpoint: NotRequired[str]
    forward_context: NotRequired[bool]


class ParameterDefinition(TypedDict):
    name: str
    type: ParameterType
    description: str
    required: NotRequired[bool]
    items: NotRequired[ParameterDefinition]
    properties: NotRequired[dict[str, Any]]


class CustomApiCreateToolBody(TypedDict):
    name: str
    http_method: ToolHttpMethod
    url_template: str
    description: NotRequired[str]
    url_params: NotRequired[list[ParameterDefinition]]
    body_params: NotRequired[list[ParameterDefinition]]
    headers_template: NotRequired[dict[str, Any]]
    body_template: NotRequired[dict[str, Any]]
    auth_type: NotRequired[IntegrationAuthType]
    auth_config: NotRequired[dict[str, Any]]
    response_mapping: NotRequired[ToolResponseMapping]
    category: NotRequired[str]
    require_human_approval: NotRequired[bool]
    timeout: NotRequired[int]


class McpServerConfigureBody(TypedDict):
    name: str
    server_url: str
    transport: NotRequired[McpServerTransport]
    auth_type: NotRequired[IntegrationAuthType]
    auth_config: NotRequired[IntegrationAuthConfig]
    forward_context: NotRequired[bool]


class PipedreamConfigureBody(TypedDict):
    app_slug: str
    app_name: NotRequired[str]
    app_icon: NotRequired[str]


# ---------------------------------------------------------------- Webhook endpoints


class WebhookEndpoint(_Model):
    id: str
    agent_id: str
    name: str
    url: str
    secret_last4: str
    events: list[str]
    is_active: bool
    created_at: str
    updated_at: str


class WebhookEndpointWithSecret(WebhookEndpoint):
    secret: str


class RotatedWebhookEndpoint(WebhookEndpointWithSecret):
    previous_secret_expires_at: str


class WebhookTestResult(_Model):
    event_id: str


class WebhookDeliveryEvent(_Model):
    id: str
    type: str
    created_at: str


class WebhookDelivery(_Model):
    id: str
    status: str
    attempt: int
    http_status: int | None = None
    error_message: str | None = None
    created_at: str
    completed_at: str | None = None
    event: WebhookDeliveryEvent


class CreateWebhookBody(TypedDict):
    name: str
    url: str
    events: list[str]


class UpdateWebhookBody(TypedDict, total=False):
    name: str
    url: str
    events: list[str]
    is_active: bool


# ---------------------------------------------------------------- WhatsApp number


class ConnectWhatsAppBody(TypedDict):
    token: str
    phone_no_id: str
    waba_id: str


class WhatsAppConnection(_Model):
    id: str
    channel_type: str
    channel_status: str
    is_connected: bool
    created_at: str
    updated_at: str


WhatsAppHealthStatus = Literal["connected", "pending", "restricted", "disconnected"]


class WhatsAppHealth(_Model):
    channel_id: str
    status: str
    is_connected: bool
    channel_status: str
    phone_number_id: str | None = None
    waba_id: str | None = None
    display_phone_number: str | None = None
    verified_name: str | None = None
    meta_status: str | None = None
    quality_rating: str | None = None
    messaging_limit_tier: str | None = None
    name_status: str | None = None
    throughput: str | None = None
    meta_error: str | None = None
    checked_at: str


# ---------------------------------------------------------------- WhatsApp templates

WhatsAppTemplateCategory = Literal[
    "utility", "marketing", "authentication", "UTILITY", "MARKETING", "AUTHENTICATION"
]


class WhatsAppTemplateComponent(TypedDict):
    type: str
    format: NotRequired[str]
    text: NotRequired[str]
    example: NotRequired[dict[str, Any]]
    buttons: NotRequired[list[dict[str, Any]]]


class WhatsAppTemplate(_Model):
    id: str
    agent_id: str
    channel_id: str
    meta_template_id: str | None = None
    name: str
    language: str
    category: str
    status: str
    rejected_reason: str | None = None
    quality_score: str | None = None
    components: Any = None
    last_synced_at: str | None = None
    created_at: str
    updated_at: str


class WhatsAppTemplateSyncResult(_Model):
    synced: int
    removed: int


class CreateWhatsAppTemplateBody(TypedDict):
    name: str
    language: str
    category: WhatsAppTemplateCategory
    components: list[WhatsAppTemplateComponent]
    allow_category_change: NotRequired[bool]


class UpdateWhatsAppTemplateBody(TypedDict, total=False):
    components: list[WhatsAppTemplateComponent]
    category: WhatsAppTemplateCategory


class TemplateHeaderMedia(TypedDict):
    type: Literal["image", "video", "document"]
    url: str
    filename: NotRequired[str]


class TemplateButtonVariable(TypedDict):
    index: int
    value: str


class SendWhatsAppTemplateBody(TypedDict):
    to: str
    template_name: str
    language: str
    variables: NotRequired[list[str]]
    header_variables: NotRequired[list[str]]
    header_media: NotRequired[TemplateHeaderMedia]
    button_url_variables: NotRequired[list[TemplateButtonVariable]]
    components: NotRequired[list[Any]]
    customer_name: NotRequired[str]


class SentWhatsAppTemplate(_Model):
    conversation_id: str
    message_id: str
    channel_message_id: str | None = None
    status: str | None = None
    message: str
    created_at: str


# ---------------------------------------------------------------- Setup links

ConnectSessionChannel = Literal["whatsapp", "instagram", "messenger"]


class CreateConnectSessionBody(TypedDict, total=False):
    channels: list[ConnectSessionChannel]
    return_url: str
    reference: str
    expires_in_minutes: int


class ConnectSession(_Model):
    id: str
    agent_id: str
    status: str
    channels: list[str]
    connected: dict[str, Any] = {}
    reference: str | None = None
    return_url: str | None = None
    expires_at: str
    last_opened_at: str | None = None
    completed_at: str | None = None
    revoked_at: str | None = None
    created_at: str


class ConnectSessionWithUrl(ConnectSession):
    url: str
