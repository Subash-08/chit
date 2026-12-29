import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';

function getEncryptionKey(): Buffer {
  const hex =
    process.env.AADHAAR_ENCRYPTION_KEY ||
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  if (/^[0-9a-fA-F]{64}$/.test(hex)) {
    return Buffer.from(hex, 'hex');
  }
  return crypto.createHash('sha256').update(hex).digest();
}

export function normalizeAadhaar(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/\D/g, '');
}

export function maskAadhaar(last4?: string): string {
  if (!last4 || last4.length < 4) return 'Not provided';
  return `XXXX XXXX ${last4.slice(-4)}`;
}

export function encryptAadhaar(raw?: string): {
  aadhaarEncrypted: string;
  aadhaarLast4: string;
} {
  const digits = normalizeAadhaar(raw);
  if (!digits) {
    return { aadhaarEncrypted: '', aadhaarLast4: '' };
  }
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(digits, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    aadhaarEncrypted: `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`,
    aadhaarLast4: digits.slice(-4),
  };
}
