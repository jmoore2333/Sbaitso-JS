/**
 * Unit tests for the js-dos audio tap and the speech-end tracker
 * (src/tts/audio-activity.js), with a fake Web Audio graph.
 */

import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  JSDOS_PROCESSOR_NAME,
  TAP_FFT_SIZE,
  installAudioTap,
  audioLevel,
  audioTapAvailable,
  releaseAudioTap,
  audioActivity,
  createSpeechEndTracker,
  __resetAudioTapForTest,
} from '../src/tts/audio-activity.js';

// ---------------------------------------------------------------
// Fake Web Audio
// ---------------------------------------------------------------

class FakeNode {
  constructor(context) {
    this.context = context;
    this.connections = [];
  }

  connect(destination) {
    this.connections.push(destination);
    return destination;
  }
}

class FakeAnalyser extends FakeNode {
  constructor(context) {
    super(context);
    this.fftSize = 2048;
    this.data = null; // Float32Array the next read returns (zeros if null)
  }

  getFloatTimeDomainData(target) {
    target.fill(0);
    if (this.data) target.set(this.data.subarray(0, target.length));
  }
}

class FakeGain extends FakeNode {
  constructor(context) {
    super(context);
    this.gain = { value: 1 };
  }
}

function makeContext({ state = 'running', failAnalyser = false } = {}) {
  const context = {
    state,
    destination: { name: 'destination' },
    analysers: [],
    gains: [],
    createAnalyser() {
      if (failAnalyser) throw new Error('no analyser');
      const analyser = new FakeAnalyser(context);
      context.analysers.push(analyser);
      return analyser;
    },
    createGain() {
      const gain = new FakeGain(context);
      context.gains.push(gain);
      return gain;
    },
  };
  return context;
}

/** Stand-in for the browser's AudioWorkletNode; records its arguments. */
class FakeAudioWorkletNode extends FakeNode {
  constructor(context, name, options) {
    super(context);
    this.args = [...arguments];
    this.processorName = name;
    this.options = options;
  }
}

function makeScope() {
  return { AudioWorkletNode: FakeAudioWorkletNode };
}

/** What js-dos 8.5.4 does in createAudioPort(). */
function createJsDosNode(scope, context) {
  const node = new scope.AudioWorkletNode(context, 'jsdos-audio', {
    numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1],
  });
  node.connect(context.destination);
  return node;
}

/** Run fn with console.warn silenced; returns the warnings. */
function quietWarn(fn) {
  const saved = console.warn;
  const warnings = [];
  console.warn = (...args) => warnings.push(args);
  try {
    fn();
  } finally {
    console.warn = saved;
  }
  return warnings;
}

// ---------------------------------------------------------------
// installAudioTap
// ---------------------------------------------------------------

describe('installAudioTap', () => {
  beforeEach(() => __resetAudioTapForTest());
  afterEach(() => __resetAudioTapForTest());

  it('targets the js-dos 8.5.4 processor with a 2048-sample window', () => {
    assert.equal(JSDOS_PROCESSOR_NAME, 'jsdos-audio');
    assert.equal(TAP_FFT_SIZE, 2048);
  });

  it('is a no-op without AudioWorkletNode (Node, old browsers)', () => {
    assert.equal(installAudioTap(), false); // Node's globalThis has none
    assert.equal(globalThis.AudioWorkletNode, undefined);
    const scope = {};
    assert.equal(installAudioTap(scope), false);
    assert.deepEqual(scope, {});
    assert.equal(installAudioTap(null), false);
    assert.equal(audioTapAvailable(), false);
    assert.equal(audioLevel(), 0);
  });

  it('is idempotent', () => {
    const scope = makeScope();
    assert.equal(installAudioTap(scope), true);
    const wrapped = scope.AudioWorkletNode;
    assert.notEqual(wrapped, FakeAudioWorkletNode);
    assert.equal(installAudioTap(scope), true);
    assert.equal(scope.AudioWorkletNode, wrapped, 'wrapped twice');

    const context = makeContext();
    createJsDosNode(scope, context);
    assert.equal(context.analysers.length, 1, 'one node got two taps');
  });

  it("taps only 'jsdos-audio' nodes", () => {
    const scope = makeScope();
    installAudioTap(scope);
    const context = makeContext();
    const other = new scope.AudioWorkletNode(context, 'some-other-processor');
    other.connect(context.destination);
    assert.equal(context.analysers.length, 0);
    assert.deepEqual(other.connections, [context.destination]);
    assert.equal(audioTapAvailable(), false);

    const node = createJsDosNode(scope, context);
    assert.equal(context.analysers.length, 1);
    assert.equal(audioTapAvailable(), true);
    assert.equal(node.processorName, 'jsdos-audio');
  });

  it('passes every argument through and keeps instanceof working', () => {
    const scope = makeScope();
    installAudioTap(scope);
    const context = makeContext();
    const options = { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1] };
    const node = new scope.AudioWorkletNode(context, 'jsdos-audio', options);
    assert.equal(node.args.length, 3);
    assert.equal(node.args[0], context);
    assert.equal(node.args[1], 'jsdos-audio');
    assert.equal(node.args[2], options);
    assert.equal(new scope.AudioWorkletNode(context, 'x').args.length, 2);
    assert.ok(node instanceof FakeAudioWorkletNode);
    assert.ok(node instanceof scope.AudioWorkletNode);
  });

  it("leaves js-dos's path to the speakers alone and adds a muted analyser branch", () => {
    const scope = makeScope();
    installAudioTap(scope);
    const context = makeContext();
    const node = createJsDosNode(scope, context);
    const [analyser] = context.analysers;
    const [sink] = context.gains;
    assert.equal(analyser.fftSize, TAP_FFT_SIZE);
    assert.deepEqual(node.connections, [analyser, context.destination]);
    assert.deepEqual(analyser.connections, [sink]);
    assert.equal(sink.gain.value, 0, 'the analyser branch must be silent');
    assert.deepEqual(sink.connections, [context.destination]);
  });

  it('coexists with another connect() wrapper (e.g. an E2E audio tap)', () => {
    const scope = makeScope();
    const seen = [];
    const original = FakeNode.prototype.connect;
    FakeNode.prototype.connect = function (destination, ...rest) {
      if (destination && destination.name === 'destination') seen.push(this);
      return original.call(this, destination, ...rest);
    };
    try {
      installAudioTap(scope);
      const context = makeContext();
      const node = createJsDosNode(scope, context);
      assert.ok(seen.includes(node), "the other wrapper missed js-dos's connect");
      assert.equal(context.analysers.length, 1);
      assert.ok(node.connections.includes(context.analysers[0]));
    } finally {
      FakeNode.prototype.connect = original;
    }
  });

  it('never breaks js-dos when the analyser cannot be built', () => {
    const scope = makeScope();
    installAudioTap(scope);
    const context = makeContext({ failAnalyser: true });
    let node;
    const warnings = quietWarn(() => { node = createJsDosNode(scope, context); });
    assert.deepEqual(node.connections, [context.destination]);
    assert.equal(audioTapAvailable(), false);
    assert.equal(warnings.length, 1);
  });

  it('keeps timed pacing when the global cannot be replaced', () => {
    const scope = {};
    Object.defineProperty(scope, 'AudioWorkletNode', { value: FakeAudioWorkletNode, writable: false });
    assert.equal(installAudioTap(scope), false);
    assert.equal(scope.AudioWorkletNode, FakeAudioWorkletNode);
  });
});

// ---------------------------------------------------------------
// The detector
// ---------------------------------------------------------------

describe('audioLevel / audioTapAvailable', () => {
  beforeEach(() => __resetAudioTapForTest());
  afterEach(() => __resetAudioTapForTest());

  it('reads the RMS of the latest analyser window', () => {
    const scope = makeScope();
    installAudioTap(scope);
    const context = makeContext();
    createJsDosNode(scope, context);
    const [analyser] = context.analysers;
    assert.equal(audioLevel(), 0);
    analyser.data = new Float32Array(TAP_FFT_SIZE).fill(0.5);
    assert.ok(Math.abs(audioLevel() - 0.5) < 1e-9);
    const half = new Float32Array(TAP_FFT_SIZE);
    half.fill(0.2, 0, TAP_FFT_SIZE / 2); // half the window loud, half silent
    analyser.data = half;
    assert.ok(Math.abs(audioLevel() - 0.2 / Math.SQRT2) < 1e-6);
    assert.equal(audioActivity.level(), audioLevel());
  });

  it('is available only while the tapped context is running', () => {
    const scope = makeScope();
    installAudioTap(scope);
    const context = makeContext({ state: 'suspended' });
    createJsDosNode(scope, context);
    assert.equal(audioTapAvailable(), false);
    context.state = 'running';
    assert.equal(audioTapAvailable(), true);
    assert.equal(audioActivity.available(), true);
    context.state = 'closed';
    assert.equal(audioTapAvailable(), false);
  });

  it('follows the newest js-dos node and forgets it on release', () => {
    const scope = makeScope();
    installAudioTap(scope);
    const first = makeContext({ state: 'closed' });
    createJsDosNode(scope, first);
    const second = makeContext();
    createJsDosNode(scope, second);
    assert.equal(audioTapAvailable(), true);
    releaseAudioTap();
    assert.equal(audioTapAvailable(), false);
    assert.equal(audioLevel(), 0);
  });
});

// ---------------------------------------------------------------
// createSpeechEndTracker
// ---------------------------------------------------------------

describe('createSpeechEndTracker', () => {
  const OPTIONS = { startLevel: 0.01, quietLevel: 0.001, silenceMs: 600, startTimeoutMs: 2000 };

  /** Feed [t, level, countable?] samples; returns the phase after each. */
  function run(samples, options = OPTIONS) {
    const tracker = createSpeechEndTracker(options);
    return samples.map(([t, level, countable = true]) => tracker.update(t, level, countable));
  }

  it('ends after speech and then silenceMs of quiet', () => {
    const phases = run([[0, 0], [200, 0.05], [800, 0.05], [900, 0], [1400, 0], [1499, 0], [1500, 0]]);
    assert.deepEqual(phases, ['waiting', 'speaking', 'speaking', 'speaking', 'speaking', 'speaking', 'ended']);
  });

  it('does not end on pauses shorter than silenceMs', () => {
    const phases = run([[200, 0.05], [300, 0], [850, 0], [890, 0.0015], [1400, 0], [1999, 0], [2000, 0]]);
    assert.deepEqual(phases.slice(0, 6), Array(6).fill('speaking'));
    assert.equal(phases[6], 'ended');
  });

  it('needs the start level to start but only the quiet level to stay loud', () => {
    const phases = run([[100, 0.005], [200, 0.009], [300, 0.01], [400, 0.002], [950, 0.002]]);
    assert.deepEqual(phases, ['waiting', 'waiting', 'speaking', 'speaking', 'speaking']);
  });

  it('gives up when nothing starts within startTimeoutMs', () => {
    const phases = run([[0, 0], [1999, 0.005], [2000, 0], [2500, 0.5]]);
    assert.deepEqual(phases, ['waiting', 'waiting', 'no-start', 'no-start']);
  });

  it('ignores loud and quiet levels on uncountable polls', () => {
    // A suspended or hidden context neither starts speech nor counts quiet
    assert.deepEqual(run([[100, 0.5, false], [200, 0.5]]), ['waiting', 'speaking']);
    const phases = run([[100, 0.5], [200, 0], [700, 0, false], [800, 0], [1399, 0], [1400, 0]]);
    assert.deepEqual(phases, ['speaking', 'speaking', 'speaking', 'speaking', 'speaking', 'ended']);
  });

  it('requires a fresh quiet window after restartQuiet()', () => {
    const tracker = createSpeechEndTracker(OPTIONS);
    tracker.update(100, 0.5, true);
    tracker.update(200, 0, true);
    tracker.update(700, 0, true);
    tracker.restartQuiet();
    assert.equal(tracker.update(800, 0, true), 'speaking');
    assert.equal(tracker.update(1399, 0, true), 'speaking');
    assert.equal(tracker.update(1400, 0, true), 'ended');
    assert.equal(tracker.phase, 'ended');
    assert.equal(tracker.update(1500, 0.5, true), 'ended', 'ended is final');
  });
});
