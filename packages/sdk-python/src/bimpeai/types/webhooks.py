from __future__ import annotations

from typing import Any

from pydantic import BaseModel, ConfigDict


class _Model(BaseModel):
    model_config = ConfigDict(extra="allow", frozen=True)


class WebhookEventType(_Model):
    type: str
    label: str
    description: str


class WebhookEvent(_Model):
    """The envelope of every webhook delivery. `id` stays the same across retries."""

    id: str
    type: str
    createdAt: str  # noqa: N815 - matches the wire format
    teamId: str  # noqa: N815
    agentId: str  # noqa: N815
    data: dict[str, Any] = {}
