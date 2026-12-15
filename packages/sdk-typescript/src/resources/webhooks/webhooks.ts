import type { RequestExecutor } from '../../core/types';
import { constructWebhookEvent, verifyWebhookSignature } from './signature';
import type { VerifyWebhookOptions, WebhookEvent, WebhookEventType } from './types';

/** Team-wide webhook helpers. Endpoints themselves live on `agents.webhooks`. */
export class Webhooks {
  constructor(private readonly client: RequestExecutor) {}

  /** Every event type an endpoint can subscribe to. */
  async eventTypes(): Promise<readonly WebhookEventType[]> {
    const res = await this.client.request<WebhookEventType[]>({
      method: 'GET',
      path: '/webhooks/event-types',
    });
    return res.data;
  }

  /** Same as the standalone `verifyWebhookSignature`. */
  verifySignature(
    payload: string | Uint8Array,
    header: string | null | undefined,
    secret: string | readonly string[],
    options?: VerifyWebhookOptions,
  ): Promise<boolean> {
    return verifyWebhookSignature(payload, header, secret, options);
  }

  /** Same as the standalone `constructWebhookEvent`. */
  constructEvent<T extends WebhookEvent = WebhookEvent>(
    payload: string | Uint8Array,
    header: string | null | undefined,
    secret: string | readonly string[],
    options?: VerifyWebhookOptions,
  ): Promise<T> {
    return constructWebhookEvent<T>(payload, header, secret, options);
  }
}
