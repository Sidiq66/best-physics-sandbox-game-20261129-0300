// TUMBLEWORKS — tiny synthesised sounds, all WebAudio, no audio files.
// The context is created on the first user gesture, so autoplay rules never
// block the game; every sound is a short oscillator or noise burst.

let ctx = null;

function audio() {
  if (!ctx) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioContext();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noiseBurst(dur, gain, lowFreq) {
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter);
  filter.connect(amp);
  amp.connect(ac.destination);
  src.start();
}

/** Play one named game sound. Unknown names are ignored. */
export function playSound(name) {
  if (name === 'click') tone(660, 0.06, 'sine', 0.12);
  else if (name === 'place') tone(440, 0.08, 'triangle', 0.15, 520);
  else if (name === 'erase') tone(300, 0.1, 'sawtooth', 0.08, 140);
  else if (name === 'snap') noiseBurst(0.12, 0.25, 900);
  else if (name === 'boom') {
    noiseBurst(0.5, 0.5, 300);
    tone(90, 0.45, 'sine', 0.4, 35);
  } else if (name === 'star') {
    [523, 659, 784, 1047].forEach((freq, i) => {
      setTimeout(() => tone(freq, 0.22, 'triangle', 0.18), i * 90);
    });
  }
}
