import { BimpeAIError } from '../../core/errors';
import type { VerifyWebhookOptions, WebhookEvent } from './types';

/** Thrown by `constructWebhookEvent` when a request is not a genuine, fresh Bimpe delivery. */
export class WebhookSignatureError extends BimpeAIError {}

const DEFAULT_TOLERANCE_SECONDS = 300;
const encoder = new TextEncoder();

function parseHeader(header: string): { timestamp: string | null; signatures: string[] } {
  let timestamp: string | null = null;
  const signatures: string[] = [];
  for (const part of header.split(',')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key === 't') timestamp = value;
    else if (key === 'v1' && value) signatures.push(value);
  }
  return { timestamp, signatures };
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmacHex(secret: string, message: Uint8Array<ArrayBuffer>): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle)
    throw new BimpeAIError('Web Crypto (crypto.subtle) is not available in this runtime');
  const key = await subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return toHex(await subtle.sign('HMAC', key, message));
}

function concat(prefix: string, body: string | Uint8Array): Uint8Array<ArrayBuffer> {
  const head = encoder.encode(`${prefix}.`);
  const tail = typeof body === 'string' ? encoder.encode(body) : body;
  const out = new Uint8Array(head.length + tail.length);
  out.set(head, 0);
  out.set(tail, head.length);
  return out;
}

/**
 * Check a webhook's `Bimpe-Signature` header against the raw request body.
 * Pass the body exactly as received, before any JSON parsing. `secret` may be
 * a list, to accept both secrets while you roll out a rotation.
 */
export async function verifyWebhookSignature(
  payload: string | Uint8Array,
  header: string | null | undefined,
  secret: string | readonly string[],
  options: VerifyWebhookOptions = {},
): Promise<boolean> {
  if (!header) return false;
  const { timestamp, signatures } = parseHeader(header);
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return false;
  const now = options.now ?? Math.floor(Date.now() / 1000);
  const tolerance = options.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;
  if (Math.abs(now - Number(timestamp)) > tolerance) return false;

  const message = concat(timestamp, payload);
  const secrets = typeof secret === 'string' ? [secret] : secret;
  for (const candidate of secrets) {
    if (!candidate) continue;
    const expected = await hmacHex(candidate, message);
    if (signatures.some((s) => constantTimeEqual(s, expected))) return true;
  }
  return false;
}

/**
 * Verify the signature, then parse the body into a typed event. Throws
 * `WebhookSignatureError` if the signature is missing, wrong or too old.
 */
export async function constructWebhookEvent<T extends WebhookEvent = WebhookEvent>(
  payload: string | Uint8Array,
  header: string | null | undefined,
  secret: string | readonly string[],
  options: VerifyWebhookOptions = {},
): Promise<T> {
  if (!(await verifyWebhookSignature(payload, header, secret, options))) {
    throw new WebhookSignatureError('Webhook signature is missing, invalid or expired');
  }
  const text = typeof payload === 'string' ? payload : new TextDecoder().decode(payload);
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new WebhookSignatureError('Webhook body is not valid JSON');
  }
}
