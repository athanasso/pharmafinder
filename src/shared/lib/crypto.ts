/**
 * Fernet-style payload decryption used by PharmaFinder's public web client.
 * Ported from https://github.com/eliac7/pharmafinder-greece `shared/lib/crypto.ts`.
 *
 * Requires Web Crypto (`crypto.subtle`) — available on modern Expo / Hermes builds.
 */

import { env } from '@/shared/config/env';

export class DecryptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DecryptionError';
  }
}

function getSubtle(): SubtleCrypto {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new DecryptionError(
      'Web Crypto API (crypto.subtle) is unavailable in this runtime.',
    );
  }
  return subtle;
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const binString = globalThis.atob(base64 + padding);
  return Uint8Array.from(binString, (c) => c.charCodeAt(0));
}

function unpad(data: Uint8Array): Uint8Array {
  const padLen = data[data.length - 1];
  if (padLen < 1 || padLen > 16) return data;
  for (let i = 0; i < padLen; i++) {
    if (data[data.length - 1 - i] !== padLen) return data;
  }
  return data.slice(0, data.length - padLen);
}

async function deriveKeys(secret: string, salt: string) {
  const subtle = getSubtle();
  const enc = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );

  const derivedBits = await subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(salt),
      iterations: 100_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );

  const signingKeyBuf = derivedBits.slice(0, 16);
  const encryptionKeyBuf = derivedBits.slice(16, 32);

  const [signingKey, encryptionKey] = await Promise.all([
    subtle.importKey(
      'raw',
      signingKeyBuf,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign', 'verify'],
    ),
    subtle.importKey('raw', encryptionKeyBuf, { name: 'AES-CBC' }, false, [
      'encrypt',
      'decrypt',
    ]),
  ]);

  return { signingKey, encryptionKey };
}

/**
 * Decrypts a PharmaFinder `{ encrypted }` BFF payload into JSON.
 */
export async function decryptPayload<T = unknown>(
  encryptedToken: string,
  secretKey = env.encryptionSecret,
  saltValue = env.encryptionSalt,
): Promise<T> {
  if (!secretKey || !saltValue) {
    throw new DecryptionError(
      'Missing EXPO_PUBLIC_ENCRYPTION_SECRET / EXPO_PUBLIC_ENCRYPTION_SALT in .env',
    );
  }

  try {
    const subtle = getSubtle();
    const data = base64UrlToUint8Array(encryptedToken);

    if (data.length < 57) {
      throw new DecryptionError('Token too short');
    }
    if (data[0] !== 0x80) {
      throw new DecryptionError('Unsupported Fernet version');
    }

    const iv = data.slice(9, 25);
    const hmac = data.slice(data.length - 32);
    const ciphertext = data.slice(25, data.length - 32);
    const dataToSign = data.slice(0, data.length - 32);

    const { signingKey, encryptionKey } = await deriveKeys(
      secretKey,
      saltValue,
    );

    const isValid = await subtle.verify('HMAC', signingKey, hmac, dataToSign);
    if (!isValid) {
      throw new DecryptionError('Invalid HMAC signature');
    }

    const decryptedBuffer = await subtle.decrypt(
      { name: 'AES-CBC', iv },
      encryptionKey,
      ciphertext,
    );

    const unpadded = unpad(new Uint8Array(decryptedBuffer));
    return JSON.parse(new TextDecoder().decode(unpadded)) as T;
  } catch (error) {
    if (error instanceof DecryptionError) throw error;
    console.error('[decryptPayload] failed:', error);
    throw new DecryptionError('Failed to decrypt payload');
  }
}
