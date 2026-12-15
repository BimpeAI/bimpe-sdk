from __future__ import annotations

from collections.abc import Iterable

from ..types.webhooks import WebhookEvent, WebhookEventType
from ..webhooks import DEFAULT_TOLERANCE_SECONDS, construct_event, verify_signature
from ._specs import AsyncTransport, SyncTransport, list_webhook_event_types_spec


class _SignatureHelpers:
    @staticmethod
    def verify_signature(
        payload: str | bytes,
        header: str | None,
        secret: str | Iterable[str],
        *,
        tolerance_seconds: int = DEFAULT_TOLERANCE_SECONDS,
        now: float | None = None,
    ) -> bool:
        """Same as ``bimpeai.webhooks.verify_signature``."""
        return verify_signature(
            payload, header, secret, tolerance_seconds=tolerance_seconds, now=now
        )

    @staticmethod
    def construct_event(
        payload: str | bytes,
        header: str | None,
        secret: str | Iterable[str],
        *,
        tolerance_seconds: int = DEFAULT_TOLERANCE_SECONDS,
        now: float | None = None,
    ) -> WebhookEvent:
        """Same as ``bimpeai.webhooks.construct_event``."""
        return construct_event(
            payload, header, secret, tolerance_seconds=tolerance_seconds, now=now
        )


class Webhooks(_SignatureHelpers):
    """Team-wide webhook helpers. Endpoints live on ``agents.webhooks``."""

    def __init__(self, client: SyncTransport) -> None:
        self._client = client

    def event_types(self) -> list[WebhookEventType]:
        resp = self._client.request(list_webhook_event_types_spec())
        return [WebhookEventType.model_validate(x) for x in resp.data]


class AsyncWebhooks(_SignatureHelpers):
    def __init__(self, client: AsyncTransport) -> None:
        self._client = client

    async def event_types(self) -> list[WebhookEventType]:
        resp = await self._client.request(list_webhook_event_types_spec())
        return [WebhookEventType.model_validate(x) for x in resp.data]
