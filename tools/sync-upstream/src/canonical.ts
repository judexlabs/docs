import { createHash } from 'node:crypto';

function compareUtf16(a: string, b: string) {
  if (a < b) {
    return -1;
  }

  if (a > b) {
    return 1;
  }

  return 0;
}

function normalizeJsonValue(value: unknown): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : normalizeJsonValue(item)));
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const normalized = Object.create(null) as Record<string, unknown>;

    for (const key of Object.keys(record).sort(compareUtf16)) {
      const entry = record[key];

      if (entry === undefined) {
        continue;
      }

      normalized[key] = normalizeJsonValue(entry);
    }

    return normalized;
  }

  throw new TypeError(`Cannot canonicalize value of type ${typeof value}`);
}

export function canonicalizeJson(value: unknown) {
  return `${JSON.stringify(normalizeJsonValue(value), null, 2)}\n`;
}

export function sha256Hex(content: string) {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}
