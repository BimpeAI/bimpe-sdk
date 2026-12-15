"""Agent sub-resources for webhooks, WhatsApp and hosted setup links."""

from __future__ import annotations

import math
from typing import Any, cast

from typing_extensions import Unpack

from .._models import PaginationMeta
from .._request import RequestOptions
from ..pagination import AsyncPage, Page
from ..types.agents import (
    ConnectSession,
    ConnectSessionWithUrl,
    ConnectWhatsAppBody,
    CreateConnectSessionBody,
    CreateWebhookBody,
    CreateWhatsAppTemplateBody,
    RotatedWebhookEndpoint,
    SendWhatsAppTemplateBody,
    SentWhatsAppTemplate,
    UpdateWebhookBody,
    UpdateWhatsAppTemplateBody,
    WebhookDelivery,
    WebhookEndpoint,
    WebhookEndpointWithSecret,
    WebhookTestResult,
    WhatsAppConnection,
    WhatsAppHealth,
    WhatsAppTemplate,
    WhatsAppTemplateSyncResult,
)
from ._specs import (
    AsyncTransport,
    SyncTransport,
    connect_whatsapp_spec,
    create_connect_session_spec,
    create_webhook_spec,
    create_whatsapp_template_spec,
    delete_webhook_spec,
    delete_whatsapp_template_spec,
    list_connect_sessions_spec,
    list_webhook_deliveries_spec,
    list_webhooks_spec,
    list_whatsapp_templates_spec,
    retrieve_connect_session_spec,
    retrieve_whatsapp_template_spec,
    revoke_connect_session_spec,
    rotate_webhook_secret_spec,
    send_whatsapp_template_spec,
    sync_whatsapp_templates_spec,
    test_webhook_spec,
    update_webhook_spec,
    update_whatsapp_template_spec,
    whatsapp_health_spec,
)


def _options(
    idempotency_key: str | None,
    timeout: float | None,
    max_retries: int | None,
    headers: dict[str, str] | None,
) -> RequestOptions:
    return RequestOptions(
        idempotency_key=idempotency_key,
        timeout=timeout,
        max_retries=max_retries,
        headers=headers,
    )


def _deliveries_meta(raw: Any, page: int, count: int) -> PaginationMeta | None:
    """The deliveries route reports ``{total, page, limit}``; map it to standard pagination."""
    if not isinstance(raw, dict):
        return None
    fields = cast("dict[str, Any]", raw)
    total = fields.get("total")
    if not isinstance(total, int):
        return None
    current = int(fields.get("page") or page)
    limit = int(fields.get("limit") or count)
    page_count = math.ceil(total / limit) if limit > 0 else 0
    return PaginationMeta(
        total_count=total,
        page_count=page_count,
        current_page=current,
        limit=limit,
        has_next_page=current < page_count,
        has_previous_page=current > 1,
    )


# ---------------------------------------------------------------- webhooks (sync)


class AgentWebhooks:
    """Outbound webhook endpoints for one agent (up to three)."""

    def __init__(self, client: SyncTransport) -> None:
        self._client = client

    def list(self, agent_id: str) -> list[WebhookEndpoint]:
        resp = self._client.request(list_webhooks_spec(agent_id))
        return [WebhookEndpoint.model_validate(x) for x in resp.data]

    def create(
        self,
        agent_id: str,
        *,
        idempotency_key: str | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        headers: dict[str, str] | None = None,
        **body: Unpack[CreateWebhookBody],
    ) -> WebhookEndpointWithSecret:
        """The result carries ``secret``; store it now, it is not returned again."""
        options = _options(idempotency_key, timeout, max_retries, headers)
        resp = self._client.request(create_webhook_spec(agent_id, dict(body), options))
        return WebhookEndpointWithSecret.model_validate(resp.data)

    def update(
        self, agent_id: str, webhook_id: str, **body: Unpack[UpdateWebhookBody]
    ) -> WebhookEndpoint:
        resp = self._client.request(update_webhook_spec(agent_id, webhook_id, dict(body)))
        return WebhookEndpoint.model_validate(resp.data)

    def delete(self, agent_id: str, webhook_id: str) -> None:
        self._client.request(delete_webhook_spec(agent_id, webhook_id))

    def rotate_secret(self, agent_id: str, webhook_id: str) -> RotatedWebhookEndpoint:
        """New secret; the previous one keeps working until ``previous_secret_expires_at``."""
        resp = self._client.request(rotate_webhook_secret_spec(agent_id, webhook_id))
        return RotatedWebhookEndpoint.model_validate(resp.data)

    def test(self, agent_id: str, webhook_id: str) -> WebhookTestResult:
        """Queue a signed ``webhook.test`` event to the endpoint."""
        resp = self._client.request(test_webhook_spec(agent_id, webhook_id))
        return WebhookTestResult.model_validate(resp.data)

    def deliveries(
        self, agent_id: str, webhook_id: str, *, page: int = 1, limit: int | None = None
    ) -> Page[WebhookDelivery]:
        """Recent delivery attempts, newest first (kept 7 days)."""

        def fetch(current: int) -> Page[WebhookDelivery]:
            resp = self._client.request(
                list_webhook_deliveries_spec(agent_id, webhook_id, page=current, limit=limit)
            )
            data = [WebhookDelivery.model_validate(x) for x in resp.data]
            meta = resp.meta or _deliveries_meta(resp.raw_meta, current, len(data))
            return Page(data=data, meta=meta, request_id=resp.request_id, fetcher=fetch)

        return fetch(page)


# ---------------------------------------------------------------- webhooks (async)


class AsyncAgentWebhooks:
    """Outbound webhook endpoints for one agent (up to three)."""

    def __init__(self, client: AsyncTransport) -> None:
        self._client = client

    async def list(self, agent_id: str) -> list[WebhookEndpoint]:
        resp = await self._client.request(list_webhooks_spec(agent_id))
        return [WebhookEndpoint.model_validate(x) for x in resp.data]

    async def create(
        self,
        agent_id: str,
        *,
        idempotency_key: str | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        headers: dict[str, str] | None = None,
        **body: Unpack[CreateWebhookBody],
    ) -> WebhookEndpointWithSecret:
        options = _options(idempotency_key, timeout, max_retries, headers)
        resp = await self._client.request(create_webhook_spec(agent_id, dict(body), options))
        return WebhookEndpointWithSecret.model_validate(resp.data)

    async def update(
        self, agent_id: str, webhook_id: str, **body: Unpack[UpdateWebhookBody]
    ) -> WebhookEndpoint:
        resp = await self._client.request(update_webhook_spec(agent_id, webhook_id, dict(body)))
        return WebhookEndpoint.model_validate(resp.data)

    async def delete(self, agent_id: str, webhook_id: str) -> None:
        await self._client.request(delete_webhook_spec(agent_id, webhook_id))

    async def rotate_secret(self, agent_id: str, webhook_id: str) -> RotatedWebhookEndpoint:
        resp = await self._client.request(rotate_webhook_secret_spec(agent_id, webhook_id))
        return RotatedWebhookEndpoint.model_validate(resp.data)

    async def test(self, agent_id: str, webhook_id: str) -> WebhookTestResult:
        resp = await self._client.request(test_webhook_spec(agent_id, webhook_id))
        return WebhookTestResult.model_validate(resp.data)

    async def deliveries(
        self, agent_id: str, webhook_id: str, *, page: int = 1, limit: int | None = None
    ) -> AsyncPage[WebhookDelivery]:
        async def fetch(current: int) -> AsyncPage[WebhookDelivery]:
            resp = await self._client.request(
                list_webhook_deliveries_spec(agent_id, webhook_id, page=current, limit=limit)
            )
            data = [WebhookDelivery.model_validate(x) for x in resp.data]
            meta = resp.meta or _deliveries_meta(resp.raw_meta, current, len(data))
            return AsyncPage(data=data, meta=meta, request_id=resp.request_id, fetcher=fetch)

        return await fetch(page)


# ---------------------------------------------------------------- WhatsApp (sync)


class AgentWhatsAppTemplates:
    """WhatsApp message templates for the agent's connected number."""

    def __init__(self, client: SyncTransport) -> None:
        self._client = client

    def list(
        self, agent_id: str, *, status: str | None = None, sync: bool | None = None
    ) -> list[WhatsAppTemplate]:
        resp = self._client.request(
            list_whatsapp_templates_spec(agent_id, status=status, sync=sync)
        )
        return [WhatsAppTemplate.model_validate(x) for x in resp.data]

    def create(
        self,
        agent_id: str,
        *,
        idempotency_key: str | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        headers: dict[str, str] | None = None,
        **body: Unpack[CreateWhatsAppTemplateBody],
    ) -> WhatsAppTemplate:
        """Submit to Meta; starts ``pending``. ``template.status`` reports the outcome."""
        options = _options(idempotency_key, timeout, max_retries, headers)
        resp = self._client.request(create_whatsapp_template_spec(agent_id, dict(body), options))
        return WhatsAppTemplate.model_validate(resp.data)

    def retrieve(self, agent_id: str, template_id: str) -> WhatsAppTemplate:
        resp = self._client.request(retrieve_whatsapp_template_spec(agent_id, template_id))
        return WhatsAppTemplate.model_validate(resp.data)

    def update(
        self, agent_id: str, template_id: str, **body: Unpack[UpdateWhatsAppTemplateBody]
    ) -> WhatsAppTemplate:
        resp = self._client.request(
            update_whatsapp_template_spec(agent_id, template_id, dict(body))
        )
        return WhatsAppTemplate.model_validate(resp.data)

    def delete(self, agent_id: str, template_id: str) -> None:
        self._client.request(delete_whatsapp_template_spec(agent_id, template_id))

    def sync(self, agent_id: str) -> WhatsAppTemplateSyncResult:
        resp = self._client.request(sync_whatsapp_templates_spec(agent_id))
        return WhatsAppTemplateSyncResult.model_validate(resp.data)


class AgentWhatsApp:
    def __init__(self, client: SyncTransport) -> None:
        self._client = client
        self.templates = AgentWhatsAppTemplates(client)

    def send_template(
        self,
        agent_id: str,
        *,
        idempotency_key: str | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        headers: dict[str, str] | None = None,
        **body: Unpack[SendWhatsAppTemplateBody],
    ) -> SentWhatsAppTemplate:
        """Send an approved template, e.g. to message a customer outside the 24-hour window."""
        options = _options(idempotency_key, timeout, max_retries, headers)
        resp = self._client.request(send_whatsapp_template_spec(agent_id, dict(body), options))
        return SentWhatsAppTemplate.model_validate(resp.data)


class AgentWhatsAppChannel:
    """The agent's WhatsApp number."""

    def __init__(self, client: SyncTransport) -> None:
        self._client = client

    def connect(
        self,
        agent_id: str,
        *,
        idempotency_key: str | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        headers: dict[str, str] | None = None,
        **body: Unpack[ConnectWhatsAppBody],
    ) -> WhatsAppConnection:
        options = _options(idempotency_key, timeout, max_retries, headers)
        resp = self._client.request(connect_whatsapp_spec(agent_id, dict(body), options))
        return WhatsAppConnection.model_validate(resp.data)

    def health(self, agent_id: str) -> WhatsAppHealth:
        resp = self._client.request(whatsapp_health_spec(agent_id))
        return WhatsAppHealth.model_validate(resp.data)


class AgentConnectSessions:
    """Hosted setup links where a customer connects channels without a Bimpe account."""

    def __init__(self, client: SyncTransport) -> None:
        self._client = client

    def create(
        self,
        agent_id: str,
        *,
        idempotency_key: str | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        headers: dict[str, str] | None = None,
        **body: Unpack[CreateConnectSessionBody],
    ) -> ConnectSessionWithUrl:
        """The result's ``url`` is returned only once."""
        options = _options(idempotency_key, timeout, max_retries, headers)
        resp = self._client.request(create_connect_session_spec(agent_id, dict(body), options))
        return ConnectSessionWithUrl.model_validate(resp.data)

    def list(self, agent_id: str, *, limit: int | None = None) -> list[ConnectSession]:
        resp = self._client.request(list_connect_sessions_spec(agent_id, limit=limit))
        return [ConnectSession.model_validate(x) for x in resp.data]

    def retrieve(self, agent_id: str, session_id: str) -> ConnectSession:
        resp = self._client.request(retrieve_connect_session_spec(agent_id, session_id))
        return ConnectSession.model_validate(resp.data)

    def revoke(self, agent_id: str, session_id: str) -> ConnectSession:
        """The link stops working at once; channels it already connected stay connected."""
        resp = self._client.request(revoke_connect_session_spec(agent_id, session_id))
        return ConnectSession.model_validate(resp.data)


# ---------------------------------------------------------------- WhatsApp (async)


class AsyncAgentWhatsAppTemplates:
    def __init__(self, client: AsyncTransport) -> None:
        self._client = client

    async def list(
        self, agent_id: str, *, status: str | None = None, sync: bool | None = None
    ) -> list[WhatsAppTemplate]:
        resp = await self._client.request(
            list_whatsapp_templates_spec(agent_id, status=status, sync=sync)
        )
        return [WhatsAppTemplate.model_validate(x) for x in resp.data]

    async def create(
        self,
        agent_id: str,
        *,
        idempotency_key: str | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        headers: dict[str, str] | None = None,
        **body: Unpack[CreateWhatsAppTemplateBody],
    ) -> WhatsAppTemplate:
        options = _options(idempotency_key, timeout, max_retries, headers)
        resp = await self._client.request(
            create_whatsapp_template_spec(agent_id, dict(body), options)
        )
        return WhatsAppTemplate.model_validate(resp.data)

    async def retrieve(self, agent_id: str, template_id: str) -> WhatsAppTemplate:
        resp = await self._client.request(retrieve_whatsapp_template_spec(agent_id, template_id))
        return WhatsAppTemplate.model_validate(resp.data)

    async def update(
        self, agent_id: str, template_id: str, **body: Unpack[UpdateWhatsAppTemplateBody]
    ) -> WhatsAppTemplate:
        resp = await self._client.request(
            update_whatsapp_template_spec(agent_id, template_id, dict(body))
        )
        return WhatsAppTemplate.model_validate(resp.data)

    async def delete(self, agent_id: str, template_id: str) -> None:
        await self._client.request(delete_whatsapp_template_spec(agent_id, template_id))

    async def sync(self, agent_id: str) -> WhatsAppTemplateSyncResult:
        resp = await self._client.request(sync_whatsapp_templates_spec(agent_id))
        return WhatsAppTemplateSyncResult.model_validate(resp.data)


class AsyncAgentWhatsApp:
    def __init__(self, client: AsyncTransport) -> None:
        self._client = client
        self.templates = AsyncAgentWhatsAppTemplates(client)

    async def send_template(
        self,
        agent_id: str,
        *,
        idempotency_key: str | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        headers: dict[str, str] | None = None,
        **body: Unpack[SendWhatsAppTemplateBody],
    ) -> SentWhatsAppTemplate:
        options = _options(idempotency_key, timeout, max_retries, headers)
        resp = await self._client.request(
            send_whatsapp_template_spec(agent_id, dict(body), options)
        )
        return SentWhatsAppTemplate.model_validate(resp.data)


class AsyncAgentWhatsAppChannel:
    def __init__(self, client: AsyncTransport) -> None:
        self._client = client

    async def connect(
        self,
        agent_id: str,
        *,
        idempotency_key: str | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        headers: dict[str, str] | None = None,
        **body: Unpack[ConnectWhatsAppBody],
    ) -> WhatsAppConnection:
        options = _options(idempotency_key, timeout, max_retries, headers)
        resp = await self._client.request(connect_whatsapp_spec(agent_id, dict(body), options))
        return WhatsAppConnection.model_validate(resp.data)

    async def health(self, agent_id: str) -> WhatsAppHealth:
        resp = await self._client.request(whatsapp_health_spec(agent_id))
        return WhatsAppHealth.model_validate(resp.data)


class AsyncAgentConnectSessions:
    def __init__(self, client: AsyncTransport) -> None:
        self._client = client

    async def create(
        self,
        agent_id: str,
        *,
        idempotency_key: str | None = None,
        timeout: float | None = None,
        max_retries: int | None = None,
        headers: dict[str, str] | None = None,
        **body: Unpack[CreateConnectSessionBody],
    ) -> ConnectSessionWithUrl:
        options = _options(idempotency_key, timeout, max_retries, headers)
        resp = await self._client.request(
            create_connect_session_spec(agent_id, dict(body), options)
        )
        return ConnectSessionWithUrl.model_validate(resp.data)

    async def list(self, agent_id: str, *, limit: int | None = None) -> list[ConnectSession]:
        resp = await self._client.request(list_connect_sessions_spec(agent_id, limit=limit))
        return [ConnectSession.model_validate(x) for x in resp.data]

    async def retrieve(self, agent_id: str, session_id: str) -> ConnectSession:
        resp = await self._client.request(retrieve_connect_session_spec(agent_id, session_id))
        return ConnectSession.model_validate(resp.data)

    async def revoke(self, agent_id: str, session_id: str) -> ConnectSession:
        resp = await self._client.request(revoke_connect_session_spec(agent_id, session_id))
        return ConnectSession.model_validate(resp.data)
