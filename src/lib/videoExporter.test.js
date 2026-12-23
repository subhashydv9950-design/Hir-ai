import test from 'node:test';
import assert from 'node:assert/strict';
import { chooseVideoMimeType } from './videoExporter.js';

test('prefers a WebM codec with Opus when narration audio is included', () => {
  const supported = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus'];
  assert.equal(chooseVideoMimeType(type => supported.includes(type), true), supported[0]);
});

test('uses VP8 with Opus when VP9 with Opus is unavailable', () => {
  assert.equal(
    chooseVideoMimeType(type => type === 'video/webm;codecs=vp8,opus', true),
    'video/webm;codecs=vp8,opus'
  );
});

test('does not select a video-only codec when audio is required', () => {
  assert.equal(
    chooseVideoMimeType(type => type === 'video/webm;codecs=vp8', true),
    null
  );
});

test('falls back to a supported video-only WebM codec without narration audio', () => {
  assert.equal(
    chooseVideoMimeType(type => type === 'video/webm;codecs=vp8', false),
    'video/webm;codecs=vp8'
  );
});

test('returns null when no supported WebM codec exists', () => {
  assert.equal(chooseVideoMimeType(() => false), null);
});
