import hashlib
import hmac
import json
from typing import Any

import httpx
import pytest

from bimpeai import BimpeAI, WebhookSignatureError
from bimpeai._models import ApiResponse, unwrap_envelope
from bimpeai._request import RequestSpec
from bimpeai.resources.agents import Agents, AsyncAgents
from bimpeai.resources.webhooks import Webhooks
from bimpeai.webhooks import construct_event, verify_signature

ENDPOINT: dict[str, Any] = {
    "id": "wh_1",
    "agent_id": "a_1",
    "name": "Backend",
    "url": "https://example.com/hook",
    "secret_last4": "abcd",
    "events": ["message.received"],
    "is_active": True,
    "created_at": "x",
    "updated_at": "x",
}
DELIVERY: dict[str, Any] = {
    "id": "d_1",
    "status": "succeeded",
    "attempt": 1,
    "http_status": 200,
    "error_message": None,
    "created_at": "x",
    "completed_at": "x",
    "event": {"id": "evt_1", "type": "message.received", "created_at": "x"},
}


def response(data: Any, raw_meta: Any = None) -> ApiResponse[Any]:
    return ApiResponse(
        data=data, meta=None, request_id="r", status=200, headers=httpx.Headers(), raw_meta=raw_meta
    )


class Recorder:
    def __init__(self, *responses: ApiResponse[Any]) -> None:
        self._responses = list(responses)
        self.specs: list[RequestSpec] = []

    def request(self, spec: RequestSpec) -> ApiResponse[Any]:
        self.specs.append(spec)
        return self._responses.pop(0)


class AsyncRecorder(Recorder):
    async def request(self, spec: RequestSpec) -> ApiResponse[Any]:  # type: ignore[override]
        return super().request(spec)


def calls(rec: Recorder) -> list[str]:
    return [f"{s.method} {s.path}" for s in rec.specs]


# ---------------------------------------------------------------- agents.webhooks


def test_webhook_endpoint_routes() -> None:
    rec = Recorder(
        response([ENDPOINT]),
        response({**ENDPOINT, "secret": "whsec_x"}),
        response({**ENDPOINT, "is_active": False}),
        response(None),
        response({**ENDPOINT, "secret": "whsec_n", "previous_secret_expires_at": "t"}),
        response({"event_id": "evt_1"}),
    )
    hooks = Agents(rec).webhooks
    assert hooks.list("a_1")[0].secret_last4 == "abcd"
    created = hooks.create("a_1", name="Backend", url="https://e", events=["message.received"])
    assert created.secret == "whsec_x"
    assert hooks.update("a_1", "wh_1", is_active=False).is_active is False
    hooks.delete("a_1", "wh_1")
    assert hooks.rotate_secret("a_1", "wh_1").previous_secret_expires_at == "t"
    assert hooks.test("a_1", "wh_1").event_id == "evt_1"
    assert calls(rec) == [
        "GET /agents/a_1/webhooks",
        "POST /agents/a_1/webhooks",
        "PATCH /agents/a_1/webhooks/wh_1",
        "DELETE /agents/a_1/webhooks/wh_1",
        "POST /agents/a_1/webhooks/wh_1/rotate-secret",
        "POST /agents/a_1/webhooks/wh_1/test",
    ]
    assert rec.specs[1].body == {
        "name": "Backend",
        "url": "https://e",
        "events": ["message.received"],
    }
    assert rec.specs[2].body == {"is_active": False}


def test_deliveries_paginate_from_total_page_limit_meta() -> None:
    rec = Recorder(
        response([DELIVERY, DELIVERY], {"total": 3, "page": 1, "limit": 2}),
        response([DELIVERY], {"total": 3, "page": 2, "limit": 2}),
    )
    page = Agents(rec).webhooks.deliveries("a_1", "wh_1", limit=2)
    assert len(page.data) == 2
    assert page.has_next_page
    following = page.get_next_page()
    assert following is not None
    assert len(following.data) == 1
    assert not following.has_next_page
    assert rec.specs[1].query == {"page": 2, "limit": 2}


async def test_async_webhooks_and_deliveries() -> None:
    rec = AsyncRecorder(
        response([ENDPOINT]),
        response([DELIVERY], {"total": 1, "page": 1, "limit": 20}),
    )
    agents = AsyncAgents(rec)
    assert (await agents.webhooks.list("a_1"))[0].id == "wh_1"
    page = await agents.webhooks.deliveries("a_1", "wh_1")
    assert page.data[0].event.type == "message.received"
    assert not page.has_next_page


def test_non_standard_meta_no_longer_raises() -> None:
    out = unwrap_envelope(
        {"message": "ok", "data": [], "meta": {"total": 3, "page": 1, "limit": 2}}
    )
    assert out.meta is None
    assert out.raw_meta == {"total": 3, "page": 1, "limit": 2}


def test_standard_meta_still_parsed() -> None:
    meta = {
        "total_count": 3,
        "page_count": 2,
        "current_page": 1,
        "limit": 2,
        "has_next_page": True,
        "has_previous_page": False,
    }
    out = unwrap_envelope({"message": "ok", "data": [], "meta": meta})
    assert out.meta is not None and out.meta.has_next_page


# ---------------------------------------------------------------- WhatsApp + setup links


def test_whatsapp_templates_and_send() -> None:
    tpl: dict[str, Any] = {
        "id": "t_1",
        "agent_id": "a_1",
        "channel_id": "c_1",
        "name": "reminder",
        "language": "en",
        "category": "UTILITY",
        "status": "pending",
        "created_at": "x",
        "updated_at": "x",
    }
    rec = Recorder(
        response([tpl]),
        response(tpl),
        response(tpl),
        response(tpl),
        response({"id": "t_1"}),
        response({"synced": 2, "removed": 0}),
        response(
            {
                "conversation_id": "c",
                "message_id": "m",
                "status": "sent",
                "message": "Hi",
                "created_at": "x",
            }
        ),
    )
    wa = Agents(rec).whatsapp
    assert wa.templates.list("a_1", status="approved", sync=True)[0].name == "reminder"
    wa.templates.create(
        "a_1",
        name="reminder",
        language="en",
        category="utility",
        components=[{"type": "BODY", "text": "Hi {{1}}"}],
    )
    wa.templates.retrieve("a_1", "t_1")
    wa.templates.update("a_1", "t_1", category="utility")
    wa.templates.delete("a_1", "t_1")
    assert wa.templates.sync("a_1").synced == 2
    sent = wa.send_template("a_1", to="2348012345678", template_name="reminder", language="en")
    assert sent.status == "sent"
    assert calls(rec) == [
        "GET /agents/a_1/whatsapp/templates",
        "POST /agents/a_1/whatsapp/templates",
        "GET /agents/a_1/whatsapp/templates/t_1",
        "PATCH /agents/a_1/whatsapp/templates/t_1",
        "DELETE /agents/a_1/whatsapp/templates/t_1",
        "POST /agents/a_1/whatsapp/templates/sync",
        "POST /agents/a_1/messages/template",
    ]
    assert rec.specs[0].query == {"status": "approved", "sync": True}


def test_whatsapp_channel_and_connect_sessions() -> None:
    session: dict[str, Any] = {
        "id": "s_1",
        "agent_id": "a_1",
        "status": "pending",
        "channels": ["whatsapp"],
        "connected": {},
        "expires_at": "x",
        "created_at": "x",
    }
    rec = Recorder(
        response(
            {
                "id": "ch_1",
                "channel_type": "whatsapp",
                "channel_status": "active",
                "is_connected": True,
                "created_at": "x",
                "updated_at": "x",
            }
        ),
        response(
            {
                "channel_id": "ch_1",
                "status": "connected",
                "is_connected": True,
                "channel_status": "active",
                "checked_at": "x",
            }
        ),
        response({**session, "url": "https://agent.bimpe.ai/connect/t"}),
        response([session]),
        response(session),
        response({**session, "status": "revoked"}),
    )
    channels = Agents(rec).channels
    assert channels.whatsapp.connect("a_1", token="EAAG", phone_no_id="1", waba_id="2").is_connected
    assert channels.whatsapp.health("a_1").status == "connected"
    created = channels.connect_sessions.create("a_1", channels=["whatsapp"], reference="r")
    assert created.url.endswith("/connect/t")
    channels.connect_sessions.list("a_1", limit=5)
    channels.connect_sessions.retrieve("a_1", "s_1")
    assert channels.connect_sessions.revoke("a_1", "s_1").status == "revoked"
    assert calls(rec) == [
        "POST /agents/a_1/channels/whatsapp",
        "GET /agents/a_1/channels/whatsapp/health",
        "POST /agents/a_1/channels/connect-sessions",
        "GET /agents/a_1/channels/connect-sessions",
        "GET /agents/a_1/channels/connect-sessions/s_1",
        "DELETE /agents/a_1/channels/connect-sessions/s_1",
    ]
    assert rec.specs[2].body == {"channels": ["whatsapp"], "reference": "r"}
    assert rec.specs[3].query == {"limit": 5}


def test_channels_list_unchanged() -> None:
    rec = Recorder(response([]))
    Agents(rec).channels.list("a_1")
    assert calls(rec) == ["GET /agents/a_1/channels"]


def test_forward_context_round_trips() -> None:
    rec = Recorder(
        response(
            {
                "id": "m_1",
                "config": {
                    "name": "x",
                    "server_url": "https://x",
                    "transport": "streamable_http",
                    "auth_type": "none",
                    "forward_context": True,
                },
            }
        )
    )
    out = Agents(rec).integrations.mcp_server.configure(
        "a_1", name="x", server_url="https://x", forward_context=True
    )
    assert out.config.forward_context is True
    assert rec.specs[0].body["forward_context"] is True


# ---------------------------------------------------------------- signatures

BODY = json.dumps(
    {
        "id": "evt_1",
        "type": "message.received",
        "createdAt": "2026-12-08T09:30:12.418Z",
        "teamId": "team_1",
        "agentId": "a_1",
        "data": {"message": "Hi"},
    }
)
NOW = 1_800_000_000


def sign(secret: str, body: str, t: int) -> str:
    return hmac.new(secret.encode(), f"{t}.{body}".encode(), hashlib.sha256).hexdigest()


def test_verify_signature_accepts_valid_and_rotated() -> None:
    header = f"t={NOW},v1={sign('whsec_new', BODY, NOW)},v1={sign('whsec_old', BODY, NOW)}"
    assert verify_signature(BODY, header, "whsec_new", now=NOW)
    assert verify_signature(BODY.encode(), header, "whsec_old", now=NOW)
    assert verify_signature(BODY, header, ["other", "whsec_new"], now=NOW)


def test_verify_signature_rejects_bad_input() -> None:
    header = f"t={NOW},v1={sign('whsec_a', BODY, NOW)}"
    assert not verify_signature(BODY, header, "whsec_b", now=NOW)
    assert not verify_signature(BODY + " ", header, "whsec_a", now=NOW)
    assert not verify_signature(BODY, header, "whsec_a", now=NOW + 301)
    assert verify_signature(BODY, header, "whsec_a", now=NOW + 301, tolerance_seconds=600)
    assert not verify_signature(BODY, None, "whsec_a", now=NOW)
    assert not verify_signature(BODY, "garbage", "whsec_a", now=NOW)


def test_construct_event() -> None:
    header = f"t={NOW},v1={sign('whsec_a', BODY, NOW)}"
    event = construct_event(BODY, header, "whsec_a", now=NOW)
    assert event.type == "message.received"
    assert event.data == {"message": "Hi"}
    with pytest.raises(WebhookSignatureError):
        construct_event(BODY, "t=1,v1=00", "whsec_a", now=NOW)


def test_client_webhooks_event_types_and_helpers() -> None:
    rec = Recorder(response([{"type": "channel.connected", "label": "L", "description": "D"}]))
    assert Webhooks(rec).event_types()[0].type == "channel.connected"
    assert calls(rec) == ["GET /webhooks/event-types"]
    client = BimpeAI(api_key="sk_test")
    header = f"t={NOW},v1={sign('whsec_a', BODY, NOW)}"
    assert client.webhooks.verify_signature(BODY, header, "whsec_a", now=NOW)
