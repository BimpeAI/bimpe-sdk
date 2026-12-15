"""Verify and parse Bimpe webhook deliveries.

Each delivery carries ``Bimpe-Signature: t=<unix seconds>,v1=<hex>``, an
HMAC-SHA256 of ``"<t>.<raw body>"`` keyed with the endpoint secret. After a
secret rotation the header holds two ``v1`` values for 24 hours.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import time
from collections.abc import Iterable

from ._exceptions import BimpeAIError
from .types.webhooks import WebhookEvent

DEFAULT_TOLERANCE_SECONDS = 300

__all__ = [
    "DEFAULT_TOLERANCE_SECONDS",
    "WebhookSignatureError",
    "construct_event",
    "verify_signature",
]


class WebhookSignatureError(BimpeAIError):
    """Raised by ``construct_event`` when a request is not a genuine, fresh Bimpe delivery."""


def _parse_header(header: str) -> tuple[str | None, list[str]]:
    timestamp: str | None = None
    signatures: list[str] = []
    for part in header.split(","):
        key, sep, value = part.partition("=")
        if not sep:
            continue
        key, value = key.strip(), value.strip()
        if key == "t":
            timestamp = value
        elif key == "v1" and value:
            signatures.append(value)
    return timestamp, signatures


def verify_signature(
    payload: str | bytes,
    header: str | None,
    secret: str | Iterable[str],
    *,
    tolerance_seconds: int = DEFAULT_TOLERANCE_SECONDS,
    now: float | None = None,
) -> bool:
    """Return True if ``header`` is a valid, fresh signature of ``payload``.

    Pass the raw request body exactly as received, before parsing it. ``secret``
    may be several secrets, to accept both while you roll out a rotation.
    """
    if not header:
        return False
    timestamp, signatures = _parse_header(header)
    if not timestamp or not timestamp.isdigit() or not signatures:
        return False
    current = time.time() if now is None else now
    if abs(current - int(timestamp)) > tolerance_seconds:
        return False

    body = payload.encode("utf-8") if isinstance(payload, str) else payload
    message = timestamp.encode("ascii") + b"." + body
    secrets = [secret] if isinstance(secret, str) else list(secret)
    for candidate in secrets:
        if not candidate:
            continue
        expected = hmac.new(candidate.encode("utf-8"), message, hashlib.sha256).hexdigest()
        if any(hmac.compare_digest(sig, expected) for sig in signatures):
            return True
    return False


def construct_event(
    payload: str | bytes,
    header: str | None,
    secret: str | Iterable[str],
    *,
    tolerance_seconds: int = DEFAULT_TOLERANCE_SECONDS,
    now: float | None = None,
) -> WebhookEvent:
    """Verify the signature, then parse the body. Raises ``WebhookSignatureError``."""
    if not verify_signature(payload, header, secret, tolerance_seconds=tolerance_seconds, now=now):
        raise WebhookSignatureError("Webhook signature is missing, invalid or expired")
    try:
        return WebhookEvent.model_validate(json.loads(payload))
    except ValueError as exc:
        raise WebhookSignatureError("Webhook body is not a valid event") from exc
