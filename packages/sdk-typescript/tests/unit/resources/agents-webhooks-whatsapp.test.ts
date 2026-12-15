import { describe, expect, it, vi } from 'vitest';
import { Agents } from '../../../src/resources/agents/agents';

const okResponse = <T>(data: T, meta: unknown = null) => ({
  data,
  meta,
  requestId: 'r1',
  status: 200,
  headers: new Headers(),
});

const makeAgents = (requestImpl: ReturnType<typeof vi.fn>) =>
  new Agents({ request: requestImpl } as never);

const endpoint = {
  id: 'wh_1',
  agent_id: 'a_1',
  name: 'Backend',
  url: 'https://example.com/hook',
  secret_last4: 'abcd',
  events: ['message.received'],
  is_active: true,
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-01T00:00:00.000Z',
};

describe('agents.webhooks', () => {
  it('list() GETs /agents/{id}/webhooks', async () => {
    const requestImpl = vi.fn().mockResolvedValue(okResponse([endpoint]));
    const out = await makeAgents(requestImpl).webhooks.list('a_1');
    expect(out[0]?.secret_last4).toBe('abcd');
    expect(requestImpl).toHaveBeenCalledWith({ method: 'GET', path: '/agents/a_1/webhooks' });
  });

  it('create() POSTs the body and forwards request options', async () => {
    const requestImpl = vi.fn().mockResolvedValue(okResponse({ ...endpoint, secret: 'whsec_x' }));
    const body = { name: 'Backend', url: 'https://example.com/hook', events: ['message.received'] };
    const out = await makeAgents(requestImpl).webhooks.create('a_1', body, {
      idempotencyKey: 'k1',
    });
    expect(out.secret).toBe('whsec_x');
    expect(requestImpl).toHaveBeenCalledWith({
      method: 'POST',
      path: '/agents/a_1/webhooks',
      body,
      idempotencyKey: 'k1',
    });
  });

  it('update(), delete(), rotateSecret() and test() hit the endpoint routes', async () => {
    const requestImpl = vi
      .fn()
      .mockResolvedValueOnce(okResponse({ ...endpoint, is_active: false }))
      .mockResolvedValueOnce(okResponse(null))
      .mockResolvedValueOnce(
        okResponse({ ...endpoint, secret: 'whsec_new', previous_secret_expires_at: 'x' }),
      )
      .mockResolvedValueOnce(okResponse({ event_id: 'evt_1' }));
    const agents = makeAgents(requestImpl);

    expect((await agents.webhooks.update('a_1', 'wh_1', { is_active: false })).is_active).toBe(
      false,
    );
    await agents.webhooks.delete('a_1', 'wh_1');
    expect((await agents.webhooks.rotateSecret('a_1', 'wh_1')).secret).toBe('whsec_new');
    expect((await agents.webhooks.test('a_1', 'wh_1')).event_id).toBe('evt_1');

    expect(requestImpl.mock.calls.map(([spec]) => `${spec.method} ${spec.path}`)).toEqual([
      'PATCH /agents/a_1/webhooks/wh_1',
      'DELETE /agents/a_1/webhooks/wh_1',
      'POST /agents/a_1/webhooks/wh_1/rotate-secret',
      'POST /agents/a_1/webhooks/wh_1/test',
    ]);
    expect(requestImpl.mock.calls[0]?.[0].body).toEqual({ is_active: false });
  });

  it('deliveries() pages using the route’s { total, page, limit } meta', async () => {
    const delivery = {
      id: 'd_1',
      status: 'succeeded',
      attempt: 1,
      http_status: 200,
      error_message: null,
      created_at: 'x',
      completed_at: 'x',
      event: { id: 'evt_1', type: 'message.received', created_at: 'x' },
    };
    const requestImpl = vi
      .fn()
      .mockResolvedValueOnce(okResponse([delivery, delivery], { total: 3, page: 1, limit: 2 }))
      .mockResolvedValueOnce(okResponse([delivery], { total: 3, page: 2, limit: 2 }));

    const page = await makeAgents(requestImpl).webhooks.deliveries('a_1', 'wh_1', { limit: 2 });
    expect(page.data).toHaveLength(2);
    expect(page.hasNextPage).toBe(true);
    const next = await page.getNextPage();
    expect(next?.data).toHaveLength(1);
    expect(next?.hasNextPage).toBe(false);
    expect(requestImpl.mock.calls[1]?.[0]).toEqual({
      method: 'GET',
      path: '/agents/a_1/webhooks/wh_1/deliveries',
      query: { page: 2, limit: 2 },
    });
  });
});

describe('agents.whatsapp', () => {
  it('templates.list() passes status and sync', async () => {
    const requestImpl = vi.fn().mockResolvedValue(okResponse([]));
    await makeAgents(requestImpl).whatsapp.templates.list('a_1', {
      status: 'approved',
      sync: true,
    });
    expect(requestImpl).toHaveBeenCalledWith({
      method: 'GET',
      path: '/agents/a_1/whatsapp/templates',
      query: { status: 'approved', sync: true },
    });
  });

  it('templates CRUD and sync hit the template routes', async () => {
    const tpl = { id: 't_1', name: 'reminder', status: 'pending' };
    const requestImpl = vi
      .fn()
      .mockResolvedValueOnce(okResponse(tpl))
      .mockResolvedValueOnce(okResponse(tpl))
      .mockResolvedValueOnce(okResponse(tpl))
      .mockResolvedValueOnce(okResponse({ id: 't_1' }))
      .mockResolvedValueOnce(okResponse({ synced: 4, removed: 1 }));
    const { templates } = makeAgents(requestImpl).whatsapp;
    const body = {
      name: 'reminder',
      language: 'en',
      category: 'utility' as const,
      components: [{ type: 'BODY', text: 'Hi {{1}}' }],
    };
    await templates.create('a_1', body);
    await templates.retrieve('a_1', 't_1');
    await templates.update('a_1', 't_1', { category: 'utility' });
    await templates.delete('a_1', 't_1');
    expect(await templates.sync('a_1')).toEqual({ synced: 4, removed: 1 });
    expect(requestImpl.mock.calls.map(([spec]) => `${spec.method} ${spec.path}`)).toEqual([
      'POST /agents/a_1/whatsapp/templates',
      'GET /agents/a_1/whatsapp/templates/t_1',
      'PATCH /agents/a_1/whatsapp/templates/t_1',
      'DELETE /agents/a_1/whatsapp/templates/t_1',
      'POST /agents/a_1/whatsapp/templates/sync',
    ]);
    expect(requestImpl.mock.calls[0]?.[0].body).toEqual(body);
  });

  it('sendTemplate() POSTs /agents/{id}/messages/template', async () => {
    const requestImpl = vi
      .fn()
      .mockResolvedValue(okResponse({ conversation_id: 'c_1', message_id: 'm_1', status: 'sent' }));
    const body = {
      to: '2348012345678',
      template_name: 'reminder',
      language: 'en',
      variables: ['Awa'],
    };
    const out = await makeAgents(requestImpl).whatsapp.sendTemplate('a_1', body);
    expect(out.status).toBe('sent');
    expect(requestImpl).toHaveBeenCalledWith({
      method: 'POST',
      path: '/agents/a_1/messages/template',
      body,
    });
  });
});

describe('agents.channels', () => {
  it('whatsapp.connect() and health() use the Console WhatsApp routes', async () => {
    const requestImpl = vi
      .fn()
      .mockResolvedValueOnce(okResponse({ id: 'ch_1', is_connected: true }))
      .mockResolvedValueOnce(okResponse({ channel_id: 'ch_1', status: 'connected' }));
    const { channels } = makeAgents(requestImpl);
    const body = { token: 'EAAG', phone_no_id: '1', waba_id: '2' };
    expect((await channels.whatsapp.connect('a_1', body)).is_connected).toBe(true);
    expect((await channels.whatsapp.health('a_1')).status).toBe('connected');
    expect(requestImpl.mock.calls[0]?.[0]).toEqual({
      method: 'POST',
      path: '/agents/a_1/channels/whatsapp',
      body,
    });
    expect(requestImpl.mock.calls[1]?.[0]).toEqual({
      method: 'GET',
      path: '/agents/a_1/channels/whatsapp/health',
    });
  });

  it('connectSessions create/list/retrieve/revoke hit the setup-link routes', async () => {
    const session = { id: 's_1', status: 'pending' };
    const requestImpl = vi
      .fn()
      .mockResolvedValueOnce(okResponse({ ...session, url: 'https://agent.bimpe.ai/connect/t' }))
      .mockResolvedValueOnce(okResponse([session]))
      .mockResolvedValueOnce(okResponse(session))
      .mockResolvedValueOnce(okResponse({ ...session, status: 'revoked' }));
    const { connectSessions } = makeAgents(requestImpl).channels;

    const created = await connectSessions.create('a_1', { channels: ['whatsapp'], reference: 'r' });
    expect(created.url).toContain('/connect/');
    await connectSessions.list('a_1', { limit: 5 });
    await connectSessions.retrieve('a_1', 's_1');
    expect((await connectSessions.revoke('a_1', 's_1')).status).toBe('revoked');

    expect(requestImpl.mock.calls.map(([spec]) => spec)).toEqual([
      {
        method: 'POST',
        path: '/agents/a_1/channels/connect-sessions',
        body: { channels: ['whatsapp'], reference: 'r' },
      },
      { method: 'GET', path: '/agents/a_1/channels/connect-sessions', query: { limit: 5 } },
      { method: 'GET', path: '/agents/a_1/channels/connect-sessions/s_1' },
      { method: 'DELETE', path: '/agents/a_1/channels/connect-sessions/s_1' },
    ]);
  });

  it('channels.list() is unchanged', async () => {
    const requestImpl = vi.fn().mockResolvedValue(okResponse([]));
    await makeAgents(requestImpl).channels.list('a_1');
    expect(requestImpl).toHaveBeenCalledWith({ method: 'GET', path: '/agents/a_1/channels' });
  });
});

describe('forward_context', () => {
  it('is sent when configuring an MCP server', async () => {
    const requestImpl = vi.fn().mockResolvedValue(
      okResponse({
        id: 'm_1',
        config: {
          name: 'x',
          server_url: 'https://x',
          transport: 'streamable_http',
          auth_type: 'none',
          forward_context: true,
        },
      }),
    );
    const out = await makeAgents(requestImpl).integrations.mcpServer.configure('a_1', {
      name: 'x',
      server_url: 'https://x',
      forward_context: true,
    });
    expect(out.config.forward_context).toBe(true);
    expect(requestImpl.mock.calls[0]?.[0].body).toMatchObject({ forward_context: true });
  });
});
