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

export function restoreWorkspace(saved) {
  const fallback = ['How does the internet work?', 'The water cycle', 'A beginner guide to statistics'];
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
    return { topic: '', format: '16:9', scenes: [], active: 0, projects: fallback };
  }
  const projects = Array.isArray(saved.projects)
    ? saved.projects.filter(item => typeof item === 'string' && item.trim()).slice(0, 12)
    : fallback;
  let scenes = [];
  if (Array.isArray(saved.scenes) && saved.scenes.length > 0 && saved.scenes.length <= 20) {
    try {
      scenes = saved.scenes.map((scene, index) => {
        if (!scene || typeof scene.title !== 'string' || typeof scene.voice !== 'string' || !Number.isFinite(Number(scene.seconds))) {
          throw new Error(`Invalid saved scene ${index + 1}`);
        }
        return {
          title: scene.title.slice(0, 160),
          voice: scene.voice.slice(0, 4000),
          seconds: Math.min(20, Math.max(3, Number(scene.seconds))),
          visual: typeof scene.visual === 'string' ? scene.visual.slice(0, 100) : 'Custom scene'
        };
      });
    } catch { scenes = []; }
  }
  return {
    topic: typeof saved.topic === 'string' ? saved.topic.slice(0, 200) : '',
    format: saved.format === '9:16' ? '9:16' : '16:9',
    scenes,
    active: scenes.length ? Math.min(Math.max(0, Math.floor(Number(saved.active) || 0)), scenes.length - 1) : 0,
    projects
  };
}
