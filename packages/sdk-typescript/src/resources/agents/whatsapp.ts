import type { RequestExecutor, RequestOptions } from '../../core/types';
import type {
  CreateWhatsAppTemplateBody,
  ListWhatsAppTemplatesQuery,
  SendWhatsAppTemplateBody,
  SentWhatsAppTemplate,
  UpdateWhatsAppTemplateBody,
  WhatsAppTemplate,
  WhatsAppTemplateSyncResult,
} from './types';

/** WhatsApp message templates for the agent's connected number. */
export class AgentWhatsAppTemplates {
  constructor(private readonly client: RequestExecutor) {}

  async list(
    agentId: string,
    query: ListWhatsAppTemplatesQuery = {},
  ): Promise<readonly WhatsAppTemplate[]> {
    const res = await this.client.request<WhatsAppTemplate[]>({
      method: 'GET',
      path: `/agents/${agentId}/whatsapp/templates`,
      query: { status: query.status, sync: query.sync },
    });
    return res.data;
  }

  /** Submits the template to Meta; it starts as `pending`. A `template.status` webhook reports the outcome. */
  async create(
    agentId: string,
    body: CreateWhatsAppTemplateBody,
    options: RequestOptions = {},
  ): Promise<WhatsAppTemplate> {
    const res = await this.client.request<WhatsAppTemplate>({
      method: 'POST',
      path: `/agents/${agentId}/whatsapp/templates`,
      body,
      ...options,
    });
    return res.data;
  }

  async retrieve(agentId: string, templateId: string): Promise<WhatsAppTemplate> {
    const res = await this.client.request<WhatsAppTemplate>({
      method: 'GET',
      path: `/agents/${agentId}/whatsapp/templates/${templateId}`,
    });
    return res.data;
  }

  /** Edit an approved, rejected or paused template; it goes back to Meta for review. */
  async update(
    agentId: string,
    templateId: string,
    body: UpdateWhatsAppTemplateBody,
  ): Promise<WhatsAppTemplate> {
    const res = await this.client.request<WhatsAppTemplate>({
      method: 'PATCH',
      path: `/agents/${agentId}/whatsapp/templates/${templateId}`,
      body,
    });
    return res.data;
  }

  async delete(agentId: string, templateId: string): Promise<void> {
    await this.client.request<unknown>({
      method: 'DELETE',
      path: `/agents/${agentId}/whatsapp/templates/${templateId}`,
    });
  }

  /** Pull every template from Meta (status, quality, components). */
  async sync(agentId: string): Promise<WhatsAppTemplateSyncResult> {
    const res = await this.client.request<WhatsAppTemplateSyncResult>({
      method: 'POST',
      path: `/agents/${agentId}/whatsapp/templates/sync`,
    });
    return res.data;
  }
}

export class AgentWhatsApp {
  readonly templates: AgentWhatsAppTemplates;

  constructor(private readonly client: RequestExecutor) {
    this.templates = new AgentWhatsAppTemplates(client);
  }

  /** Send an approved template, for example to message a customer outside the 24-hour window. */
  async sendTemplate(
    agentId: string,
    body: SendWhatsAppTemplateBody,
    options: RequestOptions = {},
  ): Promise<SentWhatsAppTemplate> {
    const res = await this.client.request<SentWhatsAppTemplate>({
      method: 'POST',
      path: `/agents/${agentId}/messages/template`,
      body,
      ...options,
    });
    return res.data;
  }
}
