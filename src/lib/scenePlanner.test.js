import test from 'node:test';
import assert from 'node:assert/strict';
import { planScenes } from './scenePlanner.js';

test('creates five scenes for a normal topic', () => {
  const scenes = planScenes('How does solar energy work?');
  assert.equal(scenes.length, 5);
  assert.ok(scenes.every(scene => typeof scene.title === 'string' && scene.title.length > 0));
  assert.ok(scenes.every(scene => typeof scene.voice === 'string' && scene.voice.length > 0));
});

test('includes the topic in relevant narration', () => {
  const scenes = planScenes('Probability');
  assert.match(scenes[0].voice, /Probability/);
  assert.match(scenes[1].voice, /Probability/);
  assert.match(scenes[3].voice, /Probability/);
});

test('trims whitespace and trailing punctuation from the topic', () => {
  const scenes = planScenes('  Statistics!!!  ');
  assert.match(scenes[0].voice, /Statistics/);
  assert.doesNotMatch(scenes[0].voice, /Statistics!/);
});

test('uses a safe fallback for an empty topic', () => {
  const scenes = planScenes('   ');
  assert.equal(scenes.length, 5);
  assert.match(scenes[0].voice, /A new idea/);
});

test('assigns positive scene durations and visual labels', () => {
  const scenes = planScenes('Geometry');
  assert.ok(scenes.every(scene => Number.isFinite(scene.seconds) && scene.seconds > 0));
  assert.ok(scenes.every(scene => typeof scene.visual === 'string' && scene.visual.length > 0));
});
