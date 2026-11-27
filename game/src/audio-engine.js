// All sound is synthesised live with WebAudio — a two-oscillator engine
// whose pitch follows the throttle, wind that rises with airspeed, a chime
// for each ring and a soft thud for touchdown. No audio files at all.
"use strict";
function createAudioEngine() {
  let context = null, engineOsc = null, engineGain = null, windGain = null;
  function start() {
    if (context) { if (context.state === "suspended") context.resume(); return; }
    try {
      context = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = context.createOscillator(); engineOsc.type = "sawtooth";
      const engineFilter = context.createBiquadFilter(); engineFilter.type = "lowpass"; engineFilter.frequency.value = 420;
      engineGain = context.createGain(); engineGain.gain.value = 0.0;
      engineOsc.connect(engineFilter).connect(engineGain).connect(context.destination);
      engineOsc.start();
      const windBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = windBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const wind = context.createBufferSource(); wind.buffer = windBuffer; wind.loop = true;
      const windFilter = context.createBiquadFilter(); windFilter.type = "bandpass"; windFilter.frequency.value = 800;
      windGain = context.createGain(); windGain.gain.value = 0.0;
      wind.connect(windFilter).connect(windGain).connect(context.destination);
      wind.start();
    } catch (err) { context = null; }
  }
  function update(plane) {
    if (!context || !engineOsc) return;
    engineOsc.frequency.value = 52 + plane.throttle * 68 + plane.speed * 0.22;
    engineGain.gain.value = plane.crashed ? 0 : 0.028 + plane.throttle * 0.03;
    windGain.gain.value = Math.min(0.09, plane.speed / 118 * 0.09);
  }
  function blip(freqA, freqB, seconds) {
    if (!context) return;
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freqA, context.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freqB, context.currentTime + seconds);
    gain.gain.setValueAtTime(0.12, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
    osc.connect(gain).connect(context.destination);
    osc.start(); osc.stop(context.currentTime + seconds);
  }
  return {
    start, update,
    ringChime() { blip(880, 1320, 0.28); },
    thud() { blip(120, 45, 0.3); },
    fanfare() { blip(523, 784, 0.4); setTimeout(() => blip(659, 988, 0.5), 160); },
  };
}
