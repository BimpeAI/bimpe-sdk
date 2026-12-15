import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import { WebhookSignatureError, constructWebhookEvent, verifyWebhookSignature } from '../../../src';
import { Webhooks } from '../../../src/resources/webhooks';

const sign = (secret: string, body: string, t: number) =>
  createHmac('sha256', secret).update(`${t}.${body}`, 'utf8').digest('hex');

const body = JSON.stringify({
  id: 'evt_1',
  type: 'message.received',
  createdAt: '2026-12-08T09:30:12.418Z',
  teamId: 'team_1',
  agentId: 'a_1',
  data: { message: 'Hi' },
});
const now = 1_800_000_000;

describe('verifyWebhookSignature', () => {
  it('accepts a valid signature', async () => {
    const header = `t=${now},v1=${sign('whsec_a', body, now)}`;
    expect(await verifyWebhookSignature(body, header, 'whsec_a', { now })).toBe(true);
  });

  it('accepts raw bytes as well as strings', async () => {
    const header = `t=${now},v1=${sign('whsec_a', body, now)}`;
    expect(
      await verifyWebhookSignature(new TextEncoder().encode(body), header, 'whsec_a', { now }),
    ).toBe(true);
  });

  it('accepts either signature during a rotation, and a list of secrets', async () => {
    const header = `t=${now},v1=${sign('whsec_new', body, now)},v1=${sign('whsec_old', body, now)}`;
    expect(await verifyWebhookSignature(body, header, 'whsec_old', { now })).toBe(true);
    expect(await verifyWebhookSignature(body, header, ['whsec_other', 'whsec_new'], { now })).toBe(
      true,
    );
  });

  it('rejects a wrong secret, a changed body, an old timestamp and a missing header', async () => {
    const header = `t=${now},v1=${sign('whsec_a', body, now)}`;
    expect(await verifyWebhookSignature(body, header, 'whsec_b', { now })).toBe(false);
    expect(await verifyWebhookSignature(`${body} `, header, 'whsec_a', { now })).toBe(false);
    expect(await verifyWebhookSignature(body, header, 'whsec_a', { now: now + 301 })).toBe(false);
    expect(
      await verifyWebhookSignature(body, header, 'whsec_a', {
        now: now + 301,
        toleranceSeconds: 600,
      }),
    ).toBe(true);
    expect(await verifyWebhookSignature(body, undefined, 'whsec_a', { now })).toBe(false);
    expect(await verifyWebhookSignature(body, 'garbage', 'whsec_a', { now })).toBe(false);
  });
});

describe('constructWebhookEvent', () => {
  it('returns the parsed event when the signature is valid', async () => {
    const header = `t=${now},v1=${sign('whsec_a', body, now)}`;
    const event = await constructWebhookEvent(body, header, 'whsec_a', { now });
    expect(event.type).toBe('message.received');
    expect(event.data).toEqual({ message: 'Hi' });
  });

  it('throws WebhookSignatureError otherwise', async () => {
    await expect(
      constructWebhookEvent(body, 't=1,v1=00', 'whsec_a', { now }),
    ).rejects.toBeInstanceOf(WebhookSignatureError);
  });
});

describe('client.webhooks', () => {
  it('eventTypes() GETs /webhooks/event-types', async () => {
    const requestImpl = vi.fn().mockResolvedValue({
      data: [{ type: 'channel.connected', label: 'Channel connected', description: '…' }],
      meta: null,
      requestId: 'r1',
      status: 200,
      headers: new Headers(),
    });
    const out = await new Webhooks({ request: requestImpl } as never).eventTypes();
    expect(out[0]?.type).toBe('channel.connected');
    expect(requestImpl).toHaveBeenCalledWith({ method: 'GET', path: '/webhooks/event-types' });
  });
});
