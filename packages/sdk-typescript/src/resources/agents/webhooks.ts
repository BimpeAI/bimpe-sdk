import { Page, PagePromise } from '../../core/pagination';
import type { PaginationMeta, RequestExecutor, RequestOptions } from '../../core/types';
import type {
  CreateWebhookBody,
  ListWebhookDeliveriesQuery,
  RotatedWebhookEndpoint,
  UpdateWebhookBody,
  WebhookDelivery,
  WebhookEndpoint,
  WebhookEndpointWithSecret,
  WebhookTestResult,
} from './types';

/** The deliveries route reports `{ total, page, limit }`; normalise it to the SDK's pagination meta. */
interface DeliveriesMeta {
  total?: number;
  page?: number;
  limit?: number;
}

/** Outbound webhook endpoints for one agent (up to three). */
export class AgentWebhooks {
  constructor(private readonly client: RequestExecutor) {}

  async list(agentId: string): Promise<readonly WebhookEndpoint[]> {
    const res = await this.client.request<WebhookEndpoint[]>({
      method: 'GET',
      path: `/agents/${agentId}/webhooks`,
    });
    return res.data;
  }

  /** The response carries `secret`; store it now, it is not returned again. */
  async create(
    agentId: string,
    body: CreateWebhookBody,
    options: RequestOptions = {},
  ): Promise<WebhookEndpointWithSecret> {
    const res = await this.client.request<WebhookEndpointWithSecret>({
      method: 'POST',
      path: `/agents/${agentId}/webhooks`,
      body,
      ...options,
    });
    return res.data;
  }

  async update(
    agentId: string,
    webhookId: string,
    body: UpdateWebhookBody,
  ): Promise<WebhookEndpoint> {
    const res = await this.client.request<WebhookEndpoint>({
      method: 'PATCH',
      path: `/agents/${agentId}/webhooks/${webhookId}`,
      body,
    });
    return res.data;
  }

  async delete(agentId: string, webhookId: string): Promise<void> {
    await this.client.request<null>({
      method: 'DELETE',
      path: `/agents/${agentId}/webhooks/${webhookId}`,
    });
  }

  /** New secret; the previous one keeps working until `previous_secret_expires_at`. */
  async rotateSecret(agentId: string, webhookId: string): Promise<RotatedWebhookEndpoint> {
    const res = await this.client.request<RotatedWebhookEndpoint>({
      method: 'POST',
      path: `/agents/${agentId}/webhooks/${webhookId}/rotate-secret`,
    });
    return res.data;
  }

  /** Queue a signed `webhook.test` event to the endpoint. */
  async test(agentId: string, webhookId: string): Promise<WebhookTestResult> {
    const res = await this.client.request<WebhookTestResult>({
      method: 'POST',
      path: `/agents/${agentId}/webhooks/${webhookId}/test`,
    });
    return res.data;
  }

  /** Recent delivery attempts, newest first (kept 7 days). */
  deliveries(
    agentId: string,
    webhookId: string,
    query: ListWebhookDeliveriesQuery = {},
  ): PagePromise<WebhookDelivery> {
    return new PagePromise(() => this.fetchDeliveries(agentId, webhookId, query.page ?? 1, query));
  }

  private async fetchDeliveries(
    agentId: string,
    webhookId: string,
    page: number,
    query: ListWebhookDeliveriesQuery,
  ): Promise<Page<WebhookDelivery>> {
    const res = await this.client.request<WebhookDelivery[]>({
      method: 'GET',
      path: `/agents/${agentId}/webhooks/${webhookId}/deliveries`,
      query: { page, limit: query.limit },
    });
    return new Page<WebhookDelivery>({
      data: res.data,
      meta: toPaginationMeta(res.meta as unknown as DeliveriesMeta | null, page, res.data.length),
      requestId: res.requestId,
      fetcher: (next) => this.fetchDeliveries(agentId, webhookId, next, query),
    });
  }
}

function toPaginationMeta(
  raw: DeliveriesMeta | null,
  page: number,
  count: number,
): PaginationMeta | null {
  if (!raw || typeof raw.total !== 'number') return null;
  const current = raw.page ?? page;
  const limit = raw.limit ?? count;
  const pageCount = limit > 0 ? Math.ceil(raw.total / limit) : 0;
  return {
    total_count: raw.total,
    page_count: pageCount,
    current_page: current,
    limit,
    has_next_page: current < pageCount,
    has_previous_page: current > 1,
  };
}
