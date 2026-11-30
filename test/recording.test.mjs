import test from 'node:test';
import assert from 'node:assert/strict';
import { beginRecording } from '../public/voice.mjs';

test('recording stays open through pauses after sound but stops if no sound is detected', async t => {
  let level = 0;
  let elapsed = 0;
  let recorder;
  let trackStops = 0;

  class Recorder {
    constructor() {
      recorder = this;
    }

    start() {
      this.state = 'recording';
    }

    stop() {
      this.state = 'inactive';
      queueMicrotask(() => this.onstop());
    }
  }

  class Context {
    state = 'running';

    createMediaStreamSource() {
      return { connect() {}, disconnect() {} };
    }

    createAnalyser() {
      return { fftSize: 32, getFloatTimeDomainData: samples => samples.fill(level) };
    }

    async resume() {}
    async close() {}
  }

  for (const [name, value] of Object.entries({
    window: globalThis,
    navigator: { mediaDevices: { getUserMedia: async () => ({
      getTracks: () => [{ stop() { trackStops += 1; } }]
    }) } },
    MediaRecorder: Recorder,
    AudioContext: Context,
    OfflineAudioContext: class {}
  })) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }
  t.mock.method(performance, 'now', () => elapsed);
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] });
  const advance = (ms, sample) => {
    elapsed += ms;
    level = sample;
    t.mock.timers.tick(ms);
  };

  const speech = Promise.withResolvers();
  const stop = await beginRecording(speech.resolve);
  advance(200, .1);
  advance(8_500, 0);
  assert.equal(recorder.state, 'recording');
  assert.equal(trackStops, 0);
  stop();
  await speech.promise;
  assert.equal(trackStops, 1);

  const idle = Promise.withResolvers();
  const feedback = [];
  await beginRecording(idle.resolve, (...args) => feedback.push(args));
  advance(3_000, 0);
  assert.deepEqual(feedback.at(-1), [0, 3, true]);
  advance(4_900, 0);
  advance(100, 0);
  assert.deepEqual(await idle.promise, { silence: true });
  assert.equal(trackStops, 2);
});
