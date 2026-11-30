import { execFileSync } from 'node:child_process';
import { readdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { languages, inviteHindi, t, voiceProviderNames } from '../public/i18n.mjs';

const speakers = {
  hi: 'roopa_hi_companion',
  ta: 'gokul_ta_narration',
  bn: 'roopa_bn_conversational',
  or: 'ishita_enhi_companion',
  te: 'kavitha_te_conversation',
  kn: 'chaitra_kn_conversation',
  mr: 'ishita_mr_conversational',
  ml: 'ishita_enhi_companion',
  en: 'sanchita_en_companion'
};
const directory = new URL('../public/audio/', import.meta.url);
const filenames = new Set(await readdir(directory));
for (const code of Object.keys(languages)) {
  filenames.add(`prompt-${code}-explain-sarvam.mp3`);
  filenames.add(`prompt-${code}-workCheckIn.mp3`);
}
const prompts = [...filenames].flatMap(filename => {
  const prompt = /^prompt-([a-z]{2})-(.+)\.mp3$/.exec(filename);
  if (prompt) {
    const [, code, label] = prompt;
    const key = { selected: 'languageSelected', 'explain-sarvam': 'explain' }[label] ?? label;
    const text = t(key, code, {
      language: languages[code][0],
      room: t('room', code),
      provider: voiceProviderNames[label === 'explain-sarvam' ? 'sarvam' : 'wispr']
    });
    if (text === key || /\{\w+\}/.test(text)) throw new Error(`Missing text for ${filename}`);
    return [{ filename, code, text }];
  }
  const language = /^language-([a-z]{2})\.mp3$/.exec(filename)?.[1];
  if (language) return [{ filename, code: language, text: languages[language][2] }];
  if (filename === 'invite-hi.mp3') return [{ filename, code: 'hi', text: inviteHindi }];
  return [];
});
const filters = process.argv.slice(2);
const selected = filters.length ? prompts.filter(({ filename }) => filters.includes(filename)) : prompts;
if (!selected.length || selected.length < new Set(filters).size) throw new Error('Unknown prompt filename');

const apiKey = process.env.SARVAM_API_KEY?.trim();
if (!apiKey || apiKey.startsWith('<')) throw new Error('Set SARVAM_API_KEY before generating prompts');
execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });

const characters = selected.reduce((total, { text }) => total + [...text].length, 0);
console.log(`Generating ${selected.length} prompts (${characters} characters of built-in copy).`);
let next = 0;
let nextRequest = Date.now();
let completed = 0;
let failure;
const results = new Map();
async function generate() {
  while (next < selected.length && !failure) {
    const { filename, code, text } = selected[next++];
    const start = Math.max(Date.now(), nextRequest);
    nextRequest = start + 1_150;
    await delay(start - Date.now());
    if (failure) return;
    try {
      const response = await fetch('https://api.sarvam.ai/text-to-speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'api-subscription-key': apiKey },
        body: JSON.stringify({
          text, language_code: code === 'or' ? 'od-IN' : languages[code][1],
          speaker: speakers[code], model: 'bulbul:v4-flash', pace: 0.92, output_audio_codec: 'mp3'
        }),
        signal: AbortSignal.timeout(20_000)
      });
      if (!response.ok) throw new Error(`Sarvam returned HTTP ${response.status}`);
      const { audios } = await response.json();
      if (typeof audios?.[0] !== 'string') throw new Error('Sarvam returned no audio');
      const clip = execFileSync('ffmpeg', [
        '-hide_banner', '-loglevel', 'error', '-i', 'pipe:0',
        '-ac', '1', '-ar', '22050', '-b:a', '24k', '-f', 'mp3', 'pipe:1'
      ], { input: Buffer.from(audios[0], 'base64') });
      if (clip.length < 1_000) throw new Error('Clip is too short');
      results.set(filename, clip);
      completed += 1;
      if (completed % 30 === 0 || completed === selected.length) console.log(`Generated ${completed}/${selected.length} prompts.`);
    } catch (error) {
      failure ??= new Error(`${filename}: ${error.message}`);
    }
  }
}
await Promise.all(Array.from({ length: 4 }, generate));
if (failure) throw failure;
await Promise.all([...results].map(([filename, clip]) => writeFile(new URL(filename, directory), clip)));
