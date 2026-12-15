export interface WebhookEventType {
  readonly type: string;
  readonly label: string;
  readonly description: string;
}

/** Every delivery is a POST with this JSON envelope. `id` stays the same across retries. */
export interface WebhookEvent<TType extends string = string, TData = Record<string, unknown>> {
  readonly id: string;
  readonly type: TType;
  readonly createdAt: string;
  readonly teamId: string;
  readonly agentId: string;
  readonly data: TData;
}

/** `data` of `message.received`, `message.sent` and `message.status`. */
export interface MessageEventData {
  readonly agent_id: string;
  readonly conversation_id: string;
  readonly message_id: string;
  readonly channel_message_id: string | null;
  readonly channel_type: string;
  readonly channel_user_id: string;
  readonly channel_username: string | null;
  /** `user` (customer), `assistant` (agent) or `human` (a person replying). */
  readonly role: string;
  readonly message: string | null;
  readonly message_type: string | null;
  readonly attachments: readonly {
    readonly type: string;
    readonly url: string;
    readonly mime?: string | null;
    readonly transcript?: string | null;
  }[];
  readonly tool_calls: readonly unknown[];
  /** `sent`, `delivered`, `read` or `failed` (message.status). */
  readonly status: string | null;
  readonly error_code: number | string | null;
  readonly error_title: string | null;
  readonly created_at: string;
  /** `agent`, `api`, `dashboard` or `template` (message.sent). */
  readonly source: string | null;
  readonly template: { readonly name: string; readonly language: string } | null;
}

/** `data` of `conversation.handoff.triggered`. */
export interface HandoffEventData {
  readonly conversationId: string;
  readonly channel: string;
  readonly channelUserId: string;
  readonly reason: string | null;
  readonly summary: string | null;
  readonly needsAttention: boolean;
  readonly aiPaused: boolean;
  readonly [key: string]: unknown;
}

/** `data` of `template.status`. */
export interface TemplateStatusEventData {
  readonly template_id: string;
  readonly meta_template_id: string | null;
  readonly name: string;
  readonly language: string;
  readonly category: string;
  readonly status: string;
  readonly previous_status: string | null;
  readonly rejected_reason: string | null;
  readonly quality_score: string | null;
  /** The Meta field that changed. */
  readonly change: string;
}

/** `data` of `channel.connected`. */
export interface ChannelConnectedEventData {
  readonly channel: 'whatsapp' | 'instagram' | 'messenger';
  readonly session_id: string;
  readonly reference: string | null;
  /** `completed` once every channel on the setup link is connected. */
  readonly session_status: string;
  readonly details: Readonly<Record<string, unknown>>;
}

export type MessageReceivedEvent = WebhookEvent<'message.received', MessageEventData>;
export type MessageSentEvent = WebhookEvent<'message.sent', MessageEventData>;
export type MessageStatusEvent = WebhookEvent<'message.status', MessageEventData>;
export type HandoffTriggeredEvent = WebhookEvent<
  'conversation.handoff.triggered',
  HandoffEventData
>;
export type TemplateStatusEvent = WebhookEvent<'template.status', TemplateStatusEventData>;
export type ChannelConnectedEvent = WebhookEvent<'channel.connected', ChannelConnectedEventData>;

export interface VerifyWebhookOptions {
  /** Reject signatures older than this many seconds. Default 300. */
  toleranceSeconds?: number;
  /** Current time in seconds, for tests. */
  now?: number;
}
