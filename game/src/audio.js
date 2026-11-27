// Small synthesized cockpit audio: engine hum, ring chime, landing thud.
export function createAudio() {
  let context = null;
  let engineOsc = null;
  let engineGain = null;
  let muted = false;

  function ensure() {
    if (context || muted) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    context = new AudioCtor();
    engineOsc = context.createOscillator();
    engineGain = context.createGain();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 72;
    engineGain.gain.value = 0.015;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    engineOsc.connect(filter).connect(engineGain).connect(context.destination);
    engineOsc.start();
  }

  return {
    unlock() {
      ensure();
      if (context && context.state === "suspended") context.resume();
    },
    setEngine(throttle, speed) {
      if (!context || !engineOsc || !engineGain) return;
      engineOsc.frequency.setTargetAtTime(58 + throttle * 64 + speed * 0.12, context.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(muted ? 0 : 0.012 + throttle * 0.02, context.currentTime, 0.08);
    },
    chime() {
      tone(880, 0.12, 0.05);
      tone(1320, 0.18, 0.035, 0.07);
    },
    thud() {
      tone(92, 0.22, 0.09);
    },
    toggleMute() {
      muted = !muted;
      if (engineGain && context) engineGain.gain.setTargetAtTime(muted ? 0 : 0.018, context.currentTime, 0.05);
      return muted;
    },
    get muted() {
      return muted;
    },
  };

  function tone(freq, seconds, volume, delay = 0) {
    ensure();
    if (!context || muted) return;
    const osc = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + delay;
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(context.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }
}
