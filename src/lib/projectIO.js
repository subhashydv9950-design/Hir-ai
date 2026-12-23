export function parseProjectFile(source) {
  let data;
  try { data = typeof source === 'string' ? JSON.parse(source) : source; }
  catch { throw new Error('Invalid JSON'); }
  if (!data || data.app !== 'HIR AI' || !Array.isArray(data.scenes)) throw new Error('Not a HIR AI project');
  if (data.scenes.length < 1 || data.scenes.length > 20) throw new Error('A project must contain between 1 and 20 scenes');
  const scenes = data.scenes.map((scene, index) => {
    if (!scene || typeof scene.title !== 'string' || typeof scene.voice !== 'string') throw new Error(`Scene ${index + 1} has invalid text fields`);
    const seconds = Number(scene.seconds);
    if (!Number.isFinite(seconds)) throw new Error(`Scene ${index + 1} has an invalid duration`);
    return { title: scene.title.slice(0, 160), voice: scene.voice.slice(0, 4000), seconds: Math.min(20, Math.max(3, seconds)), visual: typeof scene.visual === 'string' ? scene.visual.slice(0, 100) : 'Custom scene' };
  });
  return { topic: typeof data.topic === 'string' ? data.topic.slice(0, 200) : 'Imported project', format: data.format === '9:16' ? '9:16' : '16:9', scenes };
}
