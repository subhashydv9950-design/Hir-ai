import test from 'node:test';
import assert from 'node:assert/strict';
import { parseProjectFile } from './projectIO.js';
const valid = { app: 'HIR AI', topic: 'Fractions', format: '9:16', scenes: [{ title: 'Introduction', voice: 'A fraction is part of a whole.', seconds: 8, visual: 'Opening' }] };
test('imports a valid project and keeps its format', () => { const p = parseProjectFile(JSON.stringify(valid)); assert.equal(p.topic, 'Fractions'); assert.equal(p.format, '9:16'); assert.equal(p.scenes.length, 1); });
test('clamps durations to supported range', () => { assert.equal(parseProjectFile({ ...valid, scenes: [{ ...valid.scenes[0], seconds: 90 }] }).scenes[0].seconds, 20); });
test('rejects another app and invalid JSON', () => { assert.throws(() => parseProjectFile({ ...valid, app: 'Other' })); assert.throws(() => parseProjectFile('{')); });
test('rejects empty and oversized storyboards', () => { assert.throws(() => parseProjectFile({ ...valid, scenes: [] })); assert.throws(() => parseProjectFile({ ...valid, scenes: Array(21).fill(valid.scenes[0]) })); });
test('rejects invalid scene fields and durations', () => { assert.throws(() => parseProjectFile({ ...valid, scenes: [{ title: 7, voice: 'Text', seconds: 5 }] })); assert.throws(() => parseProjectFile({ ...valid, scenes: [{ title: 'Title', voice: 'Text', seconds: 'bad' }] })); });
test('bounds imported text and supplies a visual fallback', () => { const p = parseProjectFile({ ...valid, topic: 'x'.repeat(300), scenes: [{ title: 'T'.repeat(200), voice: 'V', seconds: 5 }] }); assert.equal(p.topic.length, 200); assert.equal(p.scenes[0].title.length, 160); assert.equal(p.scenes[0].visual, 'Custom scene'); });

import { restoreWorkspace } from './projectIO.js';

test('restores a valid workspace and clamps the active scene', () => {
  const workspace = restoreWorkspace({ topic: 'Math', format: '9:16', active: 8, projects: ['Math'], scenes: valid.scenes });
  assert.equal(workspace.active, 0);
  assert.equal(workspace.format, '9:16');
  assert.equal(workspace.scenes.length, 1);
});

test('recovers safely from malformed saved workspace data', () => {
  const workspace = restoreWorkspace({ topic: 7, format: 'wide', active: -9, projects: 'bad', scenes: [{ title: 5 }] });
  assert.equal(workspace.topic, '');
  assert.equal(workspace.format, '16:9');
  assert.equal(workspace.active, 0);
  assert.equal(workspace.scenes.length, 0);
  assert.ok(Array.isArray(workspace.projects));
});

test('filters invalid project names and limits stored projects', () => {
  const workspace = restoreWorkspace({ projects: [...Array(15)].map((_, i) => 'Project ' + i).concat([null, '']) });
  assert.equal(workspace.projects.length, 12);
});

test('returns defaults when browser storage is empty or invalid', () => {
  assert.equal(restoreWorkspace(null).scenes.length, 0);
  assert.equal(restoreWorkspace([]).format, '16:9');
});
