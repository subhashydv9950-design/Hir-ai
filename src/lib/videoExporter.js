const palettes = [['#9a83ff','#4ecdc4'],['#4ecdc4','#77a7ff'],['#ffb86b','#9a83ff'],['#77a7ff','#e78ac3'],['#e78ac3','#ffb86b']];

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}
function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = String(text || '').split(/\\s+/); let line = ''; let lines = 0;
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      ctx.fillText(line, x, y); y += lineHeight; line = word; lines++;
      if (lines >= maxLines - 1) break;
    } else line = next;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y);
}

function drawFrame(ctx, scene, index, progress, elapsed, width, height) {
  const [accent, second] = palettes[index % palettes.length];
  const portrait = height > width;
  const scale = Math.min(width / 1280, height / 720);
  ctx.fillStyle = '#101321'; ctx.fillRect(0, 0, width, height);
  const glow = ctx.createRadialGradient(width * .72, height * .36, 10, width * .72, height * .36, width * .65);
  glow.addColorStop(0, accent + '55'); glow.addColorStop(1, '#10132100');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);
  const cx = width * (portrait ? .5 : .72), cy = height * (portrait ? .36 : .48);
  const radius = Math.min(width, height) * .19;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(elapsed * .25);
  ctx.strokeStyle = second; ctx.lineWidth = Math.max(2, radius * .025);
  ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.45, radius * .55, -.45, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = accent; ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.2, radius * .7, .7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = radius * .45;
  ctx.beginPath(); ctx.arc(0, 0, radius * (.48 + Math.sin(elapsed * 2) * .025), 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
  for (let i = 0; i < 7; i++) {
    const a = elapsed * .4 + i * Math.PI * 2 / 7;
    ctx.fillStyle = i % 2 ? '#ffffff' : second;
    ctx.beginPath(); ctx.arc(Math.cos(a) * radius * 1.65, Math.sin(a) * radius * 1.65, radius * .045, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  const left = width * (portrait ? .08 : .075);
  const textWidth = width * (portrait ? .84 : .48);
  const titleY = height * (portrait ? .64 : .39);
  ctx.fillStyle = '#c2b4ff'; ctx.font = `700 ${Math.round(16 * scale)}px system-ui`;
  ctx.fillText(`HIR AI  /  SCENE ${String(index + 1).padStart(2, '0')}`, left, titleY - 55 * scale);
  ctx.fillStyle = '#ffffff'; ctx.font = `800 ${Math.round((portrait ? 42 : 48) * scale)}px system-ui`;
  wrapText(ctx, scene.title || `Scene ${index + 1}`, left, titleY, textWidth, 1.18 * (portrait ? 42 : 48) * scale, 3);
  ctx.fillStyle = '#c4c7d8'; ctx.font = `${Math.round(20 * scale)}px system-ui`;
  wrapText(ctx, scene.voice || '', left, titleY + 125 * scale, textWidth, 1.55 * 20 * scale, 4);
  ctx.fillStyle = '#ffffff22'; roundedRect(ctx, left, height - 48 * scale, width - left * 2, 5 * scale, 3 * scale);
  ctx.fillStyle = accent; roundedRect(ctx, left, height - 48 * scale, (width - left * 2) * progress, 5 * scale, 3 * scale);
  ctx.fillStyle = '#aeb2c8'; ctx.font = `${Math.round(13 * scale)}px system-ui`;
  ctx.fillText('HIR AI  ·  VISUAL STORYTELLING', left, height - 20 * scale);
}

export function chooseVideoMimeType(isSupported, includeAudio = false) {
  const candidates = includeAudio
    ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus']
    : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  return candidates.find(type => isSupported(type)) || null;
}

export async function exportStoryboard(scenes, format, onProgress = () => {}, audioFiles = []) {
  if (!Array.isArray(scenes) || !scenes.length) throw new Error('Create a storyboard before exporting.');
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) throw new Error('Video recording is not supported in this browser. Try a recent desktop version of Chrome or Edge.');
  const files = Array.isArray(audioFiles) ? audioFiles : [];
  const hasAudio = files.some(Boolean);
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (hasAudio && !AudioContextClass) throw new Error('This browser cannot mix uploaded narration audio into the video.');
  const canvas = document.createElement('canvas');
  canvas.width = format === '9:16' ? 720 : 1280;
  canvas.height = format === '9:16' ? 1280 : 720;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(30);
  let audioContext = null;
  let audioElement = null;
  const audioUrls = [];
  let recorder = null;
  let finished = null;
  try {
    if (hasAudio) {
      audioContext = new AudioContextClass();
      await audioContext.resume();
      const destination = audioContext.createMediaStreamDestination();
      audioElement = new Audio();
      const source = audioContext.createMediaElementSource(audioElement);
      source.connect(destination);
      destination.stream.getAudioTracks().forEach(track => stream.addTrack(track));
    }
    const mime = chooseVideoMimeType(type => MediaRecorder.isTypeSupported(type), hasAudio);
    if (!mime) throw new Error(hasAudio ? 'This browser cannot export WebM with narration audio. Try a recent desktop version of Chrome or Edge.' : 'This browser cannot encode WebM video.');
    recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 5_000_000 });
    const chunks = [];
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
    finished = new Promise((resolve, reject) => {
      recorder.onerror = () => reject(new Error('Video recording failed.'));
      recorder.onstop = () => resolve(new Blob(chunks, { type: mime }));
    });
    recorder.start(250);
    for (let i = 0; i < scenes.length; i++) {
      let audioDuration = 0;
      if (audioElement) {
        audioElement.pause(); audioElement.removeAttribute('src'); audioElement.load();
        if (files[i]) {
          const audioUrl = URL.createObjectURL(files[i]); audioUrls.push(audioUrl);
          await new Promise((resolve, reject) => {
            audioElement.onloadedmetadata = resolve;
            audioElement.onerror = () => reject(new Error('Could not load a narration audio file for scene ' + (i + 1) + '.'));
            audioElement.src = audioUrl;
            audioElement.load();
          });
          audioDuration = Number.isFinite(audioElement.duration) ? audioElement.duration : 0;
          audioElement.currentTime = 0;
          await audioElement.play();
        }
      }
      const duration = Math.max(3, Math.min(20, Number(scenes[i].seconds) || 5), audioDuration);
      const start = performance.now();
      while (true) {
        const elapsed = (performance.now() - start) / 1000;
        const progress = Math.min(1, elapsed / duration);
        drawFrame(ctx, scenes[i], i, progress, elapsed, canvas.width, canvas.height);
        onProgress({ scene: i + 1, total: scenes.length, percent: Math.round(((i + progress) / scenes.length) * 100) });
        if (progress >= 1) break;
        await new Promise(requestAnimationFrame);
      }
    }
    recorder.stop();
    const blob = await finished;
    if (!blob.size) throw new Error('The exported video was empty. Please try again.');
    return blob;
  } catch (error) {
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    if (finished) await finished.catch(() => {});
    throw error;
  } finally {
    if (audioElement) { audioElement.pause(); audioElement.removeAttribute('src'); }
    audioUrls.forEach(url => URL.revokeObjectURL(url));
    if (audioContext) await audioContext.close().catch(() => {});
    stream.getTracks().forEach(track => track.stop());
    canvas.width = 1; canvas.height = 1;
  }
}
