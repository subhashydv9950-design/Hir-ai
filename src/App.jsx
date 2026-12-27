import About from './components/About';
import Chat from './components/Chat';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Plus, Sparkles, FolderKanban, Film, Settings, Play, Pause, SkipBack, SkipForward, ArrowRight, CheckCircle2, Download, Upload, Volume2, VolumeX, Copy, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import { planScenes } from './lib/scenePlanner';
import SceneCanvas from './components/SceneCanvas';
import { exportStoryboard } from './lib/videoExporter';
import { parseProjectFile, restoreWorkspace } from './lib/projectIO';
import { loadSceneAudio, saveSceneAudio } from './lib/audioStorage';

const STORAGE_KEY = 'hir-ai-workspace-v1';
function loadWorkspace() {
  try {
    return restoreWorkspace(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'));
  } catch {
    return restoreWorkspace(null);
  }
}

export default function App() {
  const [initial] = useState(loadWorkspace);
  const [page, setPage] = useState(() => ['#about','#chat'].includes(window.location.hash) ? window.location.hash.slice(1) : 'workspace');
  useEffect(() => { const sync = () => setPage(['#about','#chat'].includes(window.location.hash) ? window.location.hash.slice(1) : 'workspace'); window.addEventListener('hashchange', sync); return () => window.removeEventListener('hashchange', sync); }, []);
  function navigate(next) { window.location.hash = next === 'about' ? 'about' : ''; setPage(next); }
  const [topic, setTopic] = useState(initial.topic);
  const [format, setFormat] = useState(initial.format);
  const [scenes, setScenes] = useState(initial.scenes);
  const [active, setActive] = useState(Math.min(initial.active || 0, Math.max(0, initial.scenes.length - 1)));
  const [projects, setProjects] = useState(initial.projects);
  const [show, setShow] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [speechPlaying, setSpeechPlaying] = useState(false);
  const [audioFiles, setAudioFiles] = useState([]);
  const [audioReady, setAudioReady] = useState(false);
  const importInput = useRef(null);
  const duration = useMemo(() => scenes.reduce((n, s) => n + Number(s.seconds || 0), 0), [scenes]);

  useEffect(() => {
    if (!isPlaying || scenes.length === 0) return undefined;
    const wait = Math.max(1, Number(scenes[active]?.seconds || 5)) * 1000;
    const timer = window.setTimeout(() => {
      if (active >= scenes.length - 1) setIsPlaying(false);
      else setActive(index => index + 1);
    }, wait);
    return () => window.clearTimeout(timer);
  }, [isPlaying, active, scenes]);

  useEffect(() => {
    window.speechSynthesis?.cancel();
    setSpeechPlaying(false);
  }, [active]);

  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  useEffect(() => {
    let cancelled = false;
    loadSceneAudio().then(files => { if (!cancelled) setAudioFiles(files); })
      .catch(() => { /* Audio storage may be unavailable in private browsing. */ })
      .finally(() => { if (!cancelled) setAudioReady(true); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (audioReady) saveSceneAudio(audioFiles).catch(() => { /* The editor remains usable if IndexedDB is unavailable. */ });
  }, [audioFiles, audioReady]);

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ topic, format, scenes, active, projects })); }
    catch { /* The editor remains usable if browser storage is unavailable. */ }
  }, [topic, format, scenes, active, projects]);

  function toggleSpeech() {
    if (!('speechSynthesis' in window)) { window.alert('Speech playback is not supported in this browser.'); return; }
    if (speechPlaying) { window.speechSynthesis.cancel(); setSpeechPlaying(false); return; }
    const text = scenes[active]?.voice?.trim();
    if (!text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = /[\u0900-\u097F]/.test(text) ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;
    utterance.onend = () => setSpeechPlaying(false);
    utterance.onerror = () => setSpeechPlaying(false);
    setSpeechPlaying(true);
    window.speechSynthesis.speak(utterance);
  }

  function duplicateScene() {
    if (scenes.length >= 20) { window.alert('A project can contain up to 20 scenes.'); return; }
    const copy = { ...scenes[active], title: scenes[active].title + ' (copy)' };
    setScenes(items => [...items.slice(0, active + 1), copy, ...items.slice(active + 1)]);
    setAudioFiles(items => [...items.slice(0, active + 1), items[active] || null, ...items.slice(active + 1)]);
    setActive(index => index + 1);
    setIsPlaying(false);
  }

  function deleteScene() {
    if (scenes.length <= 1) { window.alert('Keep at least one scene in your project.'); return; }
    setScenes(items => items.filter((_, index) => index !== active));
    setAudioFiles(items => items.filter((_, index) => index !== active));
    setActive(index => Math.max(0, Math.min(index, scenes.length - 2)));
    setIsPlaying(false);
    window.speechSynthesis?.cancel();
    setSpeechPlaying(false);
  }

  function moveScene(direction) {
    const target = active + direction;
    if (target < 0 || target >= scenes.length) return;
    setScenes(items => {
      const next = [...items];
      [next[active], next[target]] = [next[target], next[active]];
      return next;
    });
    setAudioFiles(items => { const next = [...items]; [next[active], next[target]] = [next[target], next[active]]; return next; });
    setActive(target);
    setIsPlaying(false);
  }

  function updateScene(field, value) {
    setScenes(items => items.map((item, i) => i === active ? { ...item, [field]: field === 'seconds' ? Number(value) : value } : item));
  }

  function exportProject() {
    const data = { app: 'HIR AI', version: 1, exportedAt: new Date().toISOString(), topic, format, scenes };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = (topic.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'hir-ai-project') + '.json';
    link.click();
    URL.revokeObjectURL(url);
  }
  async function importProject(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const project = parseProjectFile(await file.text());
      setTopic(project.topic);
      setFormat(project.format);
      setScenes(project.scenes);
      setAudioFiles([]);
      setActive(0);
      setIsPlaying(false);
      setProjects(items => [project.topic.trim() || 'Imported project', ...items].slice(0, 12));
    } catch {
      window.alert('This file is not a valid HIR AI project. Check that it contains 1 to 20 valid scenes.');
    } finally { event.target.value = ''; }
  }

  async function downloadVideo() {
    if (exporting || !scenes.length) return;
    setIsPlaying(false);
    setExporting(true);
    setExportProgress(0);
    try {
      let last = -1;
      const blob = await exportStoryboard(scenes, format, ({ percent }) => {
        if (percent !== last) { last = percent; setExportProgress(percent); }
      }, audioFiles);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = (topic.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'hir-ai-video') + '.webm';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      window.alert(error.message || 'Video export failed.');
    } finally {
      setExporting(false);
    }
  }

  function generate() {
    if (!topic.trim()) return;
    setIsPlaying(false);
    setScenes(planScenes(topic));
    setAudioFiles([]);
    setProjects(items => [topic.trim(), ...items.filter(item => item !== topic.trim())].slice(0, 12));
    setActive(0);
    setShow(false);
  }

  if (page === 'about') return <About onBack={() => navigate('workspace')} />;
  if (page === 'chat') return <Chat onBack={() => navigate('workspace')} />;
  return <div className="layout">
    <aside className="side">
      <div className="brand"><span className="logo"><Clapperboard /></span><span><b>HIR AI</b><small>CREATIVE STUDIO</small></span></div>
      <div className="workspace">MY WORKSPACE <span>⌄</span></div>
      <p className="muted label">MENU</p>
      <button className="nav selected"><FolderKanban /> Overview</button>
      <button className="nav" onClick={() => setShow(true)}><Film /> Video studio</button>
      <button className="nav" onClick={() => navigate('chat')}>AI Chat</button>
      <button className="nav" onClick={() => navigate('about')}>About</button>
      <button className="nav" onClick={() => window.alert('Workspace settings will be added in a later version.')}><Settings /> Settings</button>
      <div className="side-bottom"><div className="user"><span>H</span><div><b>HIR Creator</b><small>Personal workspace</small></div></div></div>
    </aside>
    <main>
      <header><span>Workspace / <b>Overview</b></span><span className="saved"><CheckCircle2 /> Saved in this browser</span></header>
      <div className="content">
        <section className="intro"><div><div className="eyebrow"><Sparkles /> IDEAS INTO VISUAL STORIES</div><h1>Create videos that <i>explain.</i></h1><p>Start with a topic. Build a story. Plan your scenes.</p></div><button className="primary" onClick={() => setShow(true)}><Plus /> New video</button></section>
        <section className="hero"><div><span className="tag">HIR AI STUDIO</span><h2>Make complex ideas<br />feel simple.</h2><p>Your creative workspace for planning animated explainers.</p><button className="light" onClick={() => setShow(true)}>Create a project <ArrowRight /></button></div><div className="art"><div className="orb"></div><div className="mock"><div className="play"><Play fill="currentColor" /></div><b>Visual storytelling</b><small>One scene at a time</small><div className="bars"><i /><i /><i /><i /><i /></div></div></div></section>
        <section className="metrics"><div><small>PROJECTS</small><b>{projects.length.toString().padStart(2, '0')}</b><span>In your workspace</span></div><div><small>SCENE PLANNER</small><b>Ready</b><span>Local demo mode</span></div><div><small>VIDEO FORMATS</small><b>2</b><span>Landscape and portrait</span></div></section>
        <section className="projects"><div className="section-title"><div><h3>Recent projects</h3><p>Continue shaping your ideas.</p></div><button onClick={() => setShow(true)}>New project <ArrowRight /></button></div><div className="project-grid">{projects.slice(0, 3).map((p, i) => <button className="project" key={p} onClick={() => { setTopic(p); setScenes(planScenes(p)); setActive(0); setShow(false); }}><div className={'thumb t' + i}><span>{['◌', '◈', '∑'][i]}</span><small>16:9</small></div><b>{p}</b><small>Saved project</small></button>)}</div></section>
        {scenes.length > 0 && <section className="planner">
          <div className="section-title"><div><h3>Scene editor</h3><p>{scenes.length} scenes · about {duration} seconds</p></div><div className="project-actions"><button onClick={() => importInput.current?.click()}><Upload /> Import</button><button onClick={exportProject}><Download /> Project JSON</button><button onClick={downloadVideo} disabled={exporting}><Film /> {exporting ? `Rendering ${exportProgress}%` : 'Export WebM'}</button><button onClick={() => moveScene(-1)} disabled={active === 0}><ChevronUp /> Move up</button><button onClick={() => moveScene(1)} disabled={active === scenes.length - 1}><ChevronDown /> Move down</button><button onClick={duplicateScene} disabled={scenes.length >= 20}><Copy /> Duplicate scene</button><button onClick={deleteScene} disabled={scenes.length <= 1}><Trash2 /> Delete scene</button><input ref={importInput} type="file" accept="application/json,.json" hidden onChange={importProject} /></div></div>
          <div className="playback-bar"><div><b>Scene playback</b><small>{isPlaying ? `Playing scene ${active + 1} of ${scenes.length}` : 'Preview your storyboard in sequence'}</small></div><div className="playback-controls"><button title="Previous scene" onClick={() => { setIsPlaying(false); setActive(i => Math.max(0, i - 1)); }} disabled={active === 0}><SkipBack /></button><button className="play-toggle" onClick={() => { if (active === scenes.length - 1 && !isPlaying) setActive(0); setIsPlaying(value => !value); }}>{isPlaying ? <Pause /> : <Play />}{isPlaying ? 'Pause' : 'Play all'}</button><button title="Next scene" onClick={() => { setIsPlaying(false); setActive(i => Math.min(scenes.length - 1, i + 1)); }} disabled={active === scenes.length - 1}><SkipForward /></button></div></div><div className="scene-layout">
            <div className="scene-list">{scenes.map((s, i) => <button className={active === i ? 'scene active' : 'scene'} onClick={() => { setIsPlaying(false); setActive(i); }} key={i}><span>{String(i + 1).padStart(2, '0')}</span><div><b>{s.title}</b><small>{s.seconds}s · {s.visual}</small></div></button>)}</div>
            <div className="preview"><small>HIR AI · LIVE 3D SCENE {active + 1}</small><SceneCanvas sceneIndex={active} format={format} /><h3>{scenes[active].title}</h3><p>{scenes[active].voice}</p><footer>Interactive Three.js preview <span>{format}</span></footer></div>
          </div>
          <div className="timeline"><div className="timeline-head"><b>Scene timing</b><span>{duration}s total</span></div><div className="timeline-track">{scenes.map((scene, i) => <button key={i} onClick={() => { setIsPlaying(false); setActive(i); }} className={active === i ? 'timeline-segment current' : 'timeline-segment'} style={{ flex: scene.seconds }} title={scene.title}><span>{i + 1}</span></button>)}</div>
            <div className="duration-control"><label htmlFor="scene-duration">SCENE {active + 1} DURATION</label><input id="scene-duration" type="range" min="3" max="20" value={scenes[active]?.seconds || 5} onChange={e => updateScene('seconds', e.target.value)} /><b>{scenes[active]?.seconds || 5} sec</b></div>
            <div className="scene-fields"><label htmlFor="scene-title">SCENE TITLE</label><input id="scene-title" value={scenes[active]?.title || ''} onChange={e => updateScene('title', e.target.value)} /><div className="voice-label"><label htmlFor="scene-voice">NARRATION / VOICEOVER SCRIPT</label><button type="button" className="voice-preview" onClick={toggleSpeech}>{speechPlaying ? <VolumeX /> : <Volume2 />}{speechPlaying ? "Stop voice" : "Listen to voice"}</button></div><textarea id="scene-voice" rows="4" value={scenes[active]?.voice || ''} onChange={e => updateScene('voice', e.target.value)} placeholder="Write what the narrator should say in this scene..." />
            <div className="audio-upload"><label htmlFor="scene-audio">SCENE NARRATION AUDIO</label><input id="scene-audio" type="file" accept="audio/*" onChange={e => setAudioFiles(items => { const next = [...items]; next[active] = e.target.files?.[0] || null; return next; })} /><small>{audioFiles[active]?.name || 'Optional audio, saved in this browser and included in WebM export.'}</small>{audioFiles[active] && <button type="button" onClick={() => setAudioFiles(items => { const next = [...items]; next[active] = null; return next; })}>Remove audio</button>}</div><p className="field-note">Edits save automatically. Listen to voice uses your browser speech engine. Uploaded audio is saved locally with IndexedDB and mixed into WebM export. MP4 export is not available yet.</p></div>
          </div>
        </section>}
        <div className="foot">HIR AI · Independent tools for visual storytelling.</div>
      </div>
    </main>
    {show && <div className="overlay"><div className="dialog"><button className="close" onClick={() => setShow(false)}>×</button><div className="eyebrow"><Sparkles /> NEW PROJECT</div><h2>What are we explaining?</h2><p>Enter a topic to create a starter scene outline. This version uses a local demo planner.</p><label>VIDEO TOPIC</label><textarea rows="3" value={topic} onChange={e => setTopic(e.target.value)} placeholder="For example: How does machine learning work?" /><label>VIDEO FORMAT</label><div className="formats"><button className={format === '16:9' ? 'chosen' : ''} onClick={() => setFormat('16:9')}>▰ Landscape <small>16:9</small></button><button className={format === '9:16' ? 'chosen' : ''} onClick={() => setFormat('9:16')}>▯ Portrait <small>9:16</small></button></div><button className="primary full" disabled={!topic.trim()} onClick={generate}><Sparkles /> Generate scene outline <ArrowRight /></button></div></div>}
  </div>;
}
