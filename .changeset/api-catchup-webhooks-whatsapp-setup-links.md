---
'@bimpeai/sdk': minor
---

Add webhooks, WhatsApp and hosted setup links. Additive only: no existing method, type or field changes.

- `agents.webhooks`: list, create, update, delete, rotateSecret, test and deliveries (paginated).
- `webhooks.eventTypes()`, plus `verifyWebhookSignature` and `constructWebhookEvent` for checking `Bimpe-Signature` on incoming deliveries (Web Crypto, so it runs on Node, Bun, Deno, browsers and edge), and typed event payloads.
- `agents.channels.whatsapp`: connect and health.
- `agents.whatsapp.templates`: list, create, retrieve, update, delete and sync; `agents.whatsapp.sendTemplate`.
- `agents.channels.connectSessions`: create, list, retrieve and revoke hosted setup links.
- Optional `forward_context` on MCP server and Custom API configuration.
- Optional `attachments` on `conversations.messages.send` for WhatsApp media replies.
