import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_IMAGE_BYTES, parseAllowedOrigins, isOriginAllowed,
  validateImageMetadata, validateImageSignature, kigaliDateKey, safeModelName
} from '../src/core.js';

test('origin allowlist matches exact origins only', () => {
  const allow = parseAllowedOrigins('http://127.0.0.1:4173, https://preview.example.test');
  assert.equal(isOriginAllowed('http://127.0.0.1:4173', allow), true);
  assert.equal(isOriginAllowed('https://preview.example.test', allow), true);
  assert.equal(isOriginAllowed('https://evil.example.test', allow), false);
});

test('image validator accepts supported image formats within limit', () => {
  assert.deepEqual(validateImageMetadata({ type: 'image/jpeg', size: 1000 }), { ok: true });
  assert.deepEqual(validateImageMetadata({ type: 'image/png', size: MAX_IMAGE_BYTES }), { ok: true });
});

test('image validator rejects unsupported, empty and oversized files', () => {
  assert.equal(validateImageMetadata({ type: 'application/pdf', size: 1000 }).status, 415);
  assert.equal(validateImageMetadata({ type: 'image/png', size: 0 }).status, 400);
  assert.equal(validateImageMetadata({ type: 'image/png', size: MAX_IMAGE_BYTES + 1 }).status, 413);
});

test('Kigali day key follows Africa/Kigali midnight rather than UTC midnight', () => {
  assert.equal(kigaliDateKey(new Date('2026-11-27T22:30:00.000Z')), '2026-11-28');
  assert.equal(kigaliDateKey(new Date('2026-11-28T22:30:00.000Z')), '2026-11-29');
});

test('model names reject unsafe values and keep configured identifiers', () => {
  assert.equal(safeModelName('openai/gpt-oss-120b', 'fallback'), 'openai/gpt-oss-120b');
  assert.equal(safeModelName('bad model name', 'fallback'), 'fallback');
  assert.equal(safeModelName('', 'fallback'), 'fallback');
});


test('image signature check rejects MIME spoofing', () => {
  assert.equal(validateImageSignature(new Uint8Array([0xff, 0xd8, 0xff, 0x00]), 'image/jpeg'), true);
  assert.equal(validateImageSignature(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'image/png'), true);
  assert.equal(validateImageSignature(new Uint8Array([0x00, 0x01, 0x02]), 'image/png'), false);
  assert.equal(validateImageSignature(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]), 'image/gif'), true);
  assert.equal(validateImageSignature(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), 'image/webp'), true);
});
