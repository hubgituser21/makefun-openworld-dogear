// The instruments. Everything you hear is made here from noise and a few waves: paper that creaks and
// slaps, a wind with a throat, a river, and small plucked and blown notes for the tune.

export function tuneUp() {
  const audio = new AudioContext();
  const out = audio.createDynamicsCompressor();
  const loud = audio.createGain();
  loud.gain.value = 1.7;
  out.connect(loud).connect(audio.destination);
  const noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const data = noise.getChannelData(0);
  let brown = 0;
  for (let i = 0; i < data.length; i += 1) {
    const white = Math.random() * 2 - 1;
    brown = (brown + 0.04 * white) / 1.04;
    data[i] = white * 0.5 + brown * 4;
  }

  /** A burst of noise through a filter that slides: { from, to, wide, seconds, level, kind }. */
  function rustle({ from = 2000, to = from, wide = 1, seconds = 0.1, level = 0.2, kind = 'bandpass', at = 0, attack = 0.004 }) {
    const start = audio.currentTime + at;
    const source = audio.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = kind;
    filter.Q.value = wide;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + seconds);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(gain).connect(out);
    source.start(start, Math.random());
    source.stop(start + seconds + 0.05);
  }

  /** One note: { pitch in hertz, seconds, level, wave, bend }. */
  function note({ pitch, seconds = 0.4, level = 0.1, wave = 'triangle', bend = 1, at = 0, attack = 0.006 }) {
    const start = audio.currentTime + at;
    const voice = audio.createOscillator();
    voice.type = wave;
    voice.frequency.setValueAtTime(pitch, start);
    if (bend !== 1) voice.frequency.exponentialRampToValueAtTime(pitch * bend, start + seconds);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    voice.connect(gain).connect(out);
    voice.start(start);
    voice.stop(start + seconds + 0.05);
  }

  /** A sound that never stops, only swells: returns a function that sets its level and its colour. */
  function drone({ frequency, wide = 0.7, kind = 'bandpass' }) {
    const source = audio.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    const filter = audio.createBiquadFilter();
    filter.type = kind;
    filter.Q.value = wide;
    filter.frequency.value = frequency;
    const gain = audio.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(out);
    source.start();
    return (level, colour = frequency) => {
      gain.gain.setTargetAtTime(level, audio.currentTime, 0.25);
      filter.frequency.setTargetAtTime(colour, audio.currentTime, 0.4);
    };
  }
  return { audio, rustle, note, drone };
}
