import test from 'node:test';
import assert from 'node:assert/strict';
import { planScenes } from '../src/lib/scenePlanner.js';

test('creates a five-scene explainer outline', () => {
  const scenes = planScenes('How do solar panels work?');
  assert.equal(scenes.length, 5);
  assert.deepEqual(scenes.map(scene => scene.title), [
    'Start with a question',
    'Explain the core idea',
    'Show the process',
    'Make it practical',
    'Wrap it up'
  ]);
});

test('includes the supplied topic in relevant narration', () => {
  const scenes = planScenes('Probability');
  assert.match(scenes[0].voice, /Probability/);
  assert.match(scenes[1].voice, /Probability/);
  assert.match(scenes[3].voice, /Probability/);
});

test('removes trailing punctuation from the topic', () => {
  const scenes = planScenes('Statistics!!!');
  assert.match(scenes[0].voice, /Statistics\?/);
  assert.doesNotMatch(scenes[0].voice, /Statistics!\?/);
});

test('provides valid editable scene data and positive durations', () => {
  for (const scene of planScenes('A topic')) {
    assert.equal(typeof scene.title, 'string');
    assert.equal(typeof scene.voice, 'string');
    assert.equal(typeof scene.visual, 'string');
    assert.ok(Number.isFinite(scene.seconds) && scene.seconds > 0);
  }
});

test('handles blank input with a safe fallback subject', () => {
  const scenes = planScenes('   ');
  assert.match(scenes[0].voice, /a new idea/i);
});
