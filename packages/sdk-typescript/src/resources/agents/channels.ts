import type { RequestExecutor, RequestOptions } from '../../core/types';
import type {
  AgentChannel,
  ConnectSession,
  ConnectSessionWithUrl,
  ConnectWhatsAppBody,
  CreateConnectSessionBody,
  ListConnectSessionsQuery,
  WhatsAppConnection,
  WhatsAppHealth,
} from './types';

/** The agent's WhatsApp number. */
export class AgentWhatsAppChannel {
  constructor(private readonly client: RequestExecutor) {}

  /** Connect or replace the number with credentials from Meta (for example from Embedded Signup). */
  async connect(
    agentId: string,
    body: ConnectWhatsAppBody,
    options: RequestOptions = {},
  ): Promise<WhatsAppConnection> {
    const res = await this.client.request<WhatsAppConnection>({
      method: 'POST',
      path: `/agents/${agentId}/channels/whatsapp`,
      body,
      ...options,
    });
    return res.data;
  }

  /** Status, quality rating and messaging limit, read live from Meta. */
  async health(agentId: string): Promise<WhatsAppHealth> {
    const res = await this.client.request<WhatsAppHealth>({
      method: 'GET',
      path: `/agents/${agentId}/channels/whatsapp/health`,
    });
    return res.data;
  }
}

/**
 * Hosted setup links: a page where your customer connects WhatsApp, Instagram
 * or Messenger to the agent without a Bimpe account.
 */
export class AgentConnectSessions {
  constructor(private readonly client: RequestExecutor) {}

  /** The response's `url` is returned only once. */
  async create(
    agentId: string,
    body: CreateConnectSessionBody = {},
    options: RequestOptions = {},
  ): Promise<ConnectSessionWithUrl> {
    const res = await this.client.request<ConnectSessionWithUrl>({
      method: 'POST',
      path: `/agents/${agentId}/channels/connect-sessions`,
      body,
      ...options,
    });
    return res.data;
  }

  async list(
    agentId: string,
    query: ListConnectSessionsQuery = {},
  ): Promise<readonly ConnectSession[]> {
    const res = await this.client.request<ConnectSession[]>({
      method: 'GET',
      path: `/agents/${agentId}/channels/connect-sessions`,
      query: { limit: query.limit },
    });
    return res.data;
  }

  async retrieve(agentId: string, sessionId: string): Promise<ConnectSession> {
    const res = await this.client.request<ConnectSession>({
      method: 'GET',
      path: `/agents/${agentId}/channels/connect-sessions/${sessionId}`,
    });
    return res.data;
  }

  /** The link stops working at once; channels it already connected stay connected. */
  async revoke(agentId: string, sessionId: string): Promise<ConnectSession> {
    const res = await this.client.request<ConnectSession>({
      method: 'DELETE',
      path: `/agents/${agentId}/channels/connect-sessions/${sessionId}`,
    });
    return res.data;
  }
}

export class AgentChannels {
  readonly whatsapp: AgentWhatsAppChannel;
  readonly connectSessions: AgentConnectSessions;

  constructor(private readonly client: RequestExecutor) {
    this.whatsapp = new AgentWhatsAppChannel(client);
    this.connectSessions = new AgentConnectSessions(client);
  }

  async list(agentId: string): Promise<readonly AgentChannel[]> {
    const res = await this.client.request<AgentChannel[]>({
      method: 'GET',
      path: `/agents/${agentId}/channels`,
    });
    return res.data;
  }
}
