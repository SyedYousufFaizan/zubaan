import { languages } from './i18n.mjs';

let cancelPlayback = () => {};
let player;
export function stopAudio() {
  cancelPlayback();
  cancelPlayback = () => {};
  window.speechSynthesis?.cancel();
}

export function play(source) {
  stopAudio();
  return new Promise(resolve => {
    player ??= new Audio();
    player.src = source;
    let settled = false;
    const finish = result => {
      if (settled) return;
      settled = true;
      player.onended = null;
      player.onerror = null;
      player.pause();
      resolve(result);
    };
    cancelPlayback = () => finish(false);
    player.onended = () => finish(true);
    player.onerror = () => finish(false);
    player.play().catch(() => finish(false));
  });
}

export function speak(text, code, rate = .9) {
  stopAudio();
  const synthesizer = window.speechSynthesis;
  if (!synthesizer || !window.SpeechSynthesisUtterance || !text) return Promise.resolve(false);
  const locale = languages[code]?.[1] ?? 'en-IN';
  const tag = locale.toLowerCase();
  const language = tag.split('-')[0];
  const voices = synthesizer.getVoices();
  const matching = voices.filter(voice => voice.lang.toLowerCase().split(/[-_]/)[0] === language);
  const exact = matching.filter(voice => voice.lang.replace('_', '-').toLowerCase() === tag);
  const candidates = exact.length ? exact : matching;
  const voice = candidates.find(voice => voice.localService && /\b(enhanced|premium|natural)\b/i.test(voice.name)) ?? candidates[0];
  if (!voice && voices.length) return Promise.resolve(false);
  const spoken = new SpeechSynthesisUtterance(text);
  spoken.lang = locale;
  if (voice) spoken.voice = voice;
  spoken.rate = rate;
  return new Promise(resolve => {
    spoken.onend = () => resolve(true);
    spoken.onerror = () => resolve(false);
    cancelPlayback = () => { resolve(false); synthesizer.cancel(); };
    synthesizer.speak(spoken);
  });
}

function wave(samples) {
  const data = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(data);
  const tag = (offset, value) => Array.from(value).forEach((char, index) => view.setUint8(offset + index, char.charCodeAt(0)));
  tag(0, 'RIFF');
  view.setUint32(4, data.byteLength - 8, true);
  tag(8, 'WAVE');
  tag(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let index = 0; index < samples.length; index += 1) {
    const value = Math.max(-1, Math.min(1, samples[index]));
    view.setInt16(44 + index * 2, value * (value < 0 ? 32768 : 32767), true);
  }
  return new Blob([data], { type: 'audio/wav' });
}

async function encode(blob, context) {
  const decoded = await context.decodeAudioData(await blob.arrayBuffer());
  const offline = new OfflineAudioContext(1, Math.ceil(decoded.duration * 16000), 16000);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const rendered = await offline.startRendering();
  return base64(wave(rendered.getChannelData(0)));
}

function base64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export const recordingLimit = 29;

export async function beginRecording(onComplete, onLevel = () => {}) {
  stopAudio();
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder ||
    !window.AudioContext || !window.OfflineAudioContext) throw new Error('micDenied');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  let context;
  try {
    context = new AudioContext();
    const recorder = new MediaRecorder(stream);
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    source.connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const chunks = [];
    let cancelled = false;
    let timer;
    let silenceMonitor;
    let speechSamples = 0;
    let lastSpeech = 0;
    let silent = false;

    function releaseMicrophone() {
      clearTimeout(timer);
      clearInterval(silenceMonitor);
      source.disconnect();
      stream.getTracks().forEach(track => track.stop());
    }

    function stop(cancel = false) {
      cancelled ||= cancel;
      if (recorder.state !== 'inactive') {
        recorder.stop();
      } else {
        releaseMicrophone();
      }
    }

    recorder.ondataavailable = event => {
      if (!cancelled && event.data.size) chunks.push(event.data);
    };
    recorder.onstop = async () => {
      releaseMicrophone();
      try {
        if (cancelled) return;
        const result = chunks.length && !silent
          ? { audio: await encode(new Blob(chunks, { type: recorder.mimeType }), context) }
          : { silence: true };
        if (!cancelled) onComplete(result);
      } catch {
        if (!cancelled) onComplete({ error: 'voiceFailed' });
      } finally {
        await context.close().catch(() => {});
      }
    };
    recorder.onerror = () => {
      const shouldReport = !cancelled;
      stop(true);
      if (shouldReport) onComplete({ error: 'voiceFailed' });
    };
    recorder.start();
    const started = performance.now();
    void context.resume().catch(() => {});
    silenceMonitor = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const energy = samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length;
      const now = performance.now();
      const elapsed = now - started;
      if (energy >= .000144) {
        speechSamples += 1;
        lastSpeech = now;
      } else if (speechSamples >= 2 && now - lastSpeech >= 2_200) {
        stop();
        return;
      } else if (!speechSamples && elapsed >= 8_000 && context.state === 'running') {
        silent = true;
        stop();
        return;
      }
      onLevel(Math.min(1, Math.sqrt(energy) * 8), Math.floor(elapsed / 1000), !speechSamples && elapsed >= 3_000);
    }, 100);
    // Leave room below the server's WAV upload limit.
    timer = setTimeout(stop, recordingLimit * 1000);
    return stop;
  } catch {
    await context?.close().catch(() => {});
    stream.getTracks().forEach(track => track.stop());
    throw new Error('voiceFailed');
  }
}
