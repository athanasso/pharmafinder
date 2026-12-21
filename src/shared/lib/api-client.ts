/**
 * Lightweight typed fetch helpers used by domain API services.
 */

import { decryptPayload } from '@/shared/lib/crypto';

export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  constructor(message: string, status: number, body: unknown = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

type RequestOptions = {
  signal?: AbortSignal;
  headers?: Record<string, string>;
  body?: unknown;
};

async function parseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError('Invalid JSON response', response.status, text);
  }
}

/**
 * POST JSON to the PharmaFinder BFF.
 * Automatically decrypts `{ encrypted }` envelopes used by pharmafinder.app.
 */
export async function apiPost<T>(
  url: string,
  options: RequestOptions = {},
): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    signal: options.signal,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...options.headers,
    },
    body:
      options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const payload = await parseJson(response);

  if (!response.ok) {
    throw new ApiError(
      `Request failed with status ${response.status}`,
      response.status,
      payload,
    );
  }

  if (
    payload &&
    typeof payload === 'object' &&
    'encrypted' in payload &&
    typeof (payload as { encrypted: unknown }).encrypted === 'string'
  ) {
    return decryptPayload<T>((payload as { encrypted: string }).encrypted);
  }

  return payload as T;
}
