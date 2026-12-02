// Starlight Salvage — all sound is synthesised with WebAudio. No audio
// files are loaded, so the game plays fully offline.
export function createSoundBank() {
  let context = null;
  let muted = false;

  function ensureContext() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freqStart, freqEnd, duration, type, volume) {
    if (muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    playCollect(combo) {
      const base = 520 + Math.min(combo, 5) * 70;
      tone(base, base * 1.6, 0.12, 'sine', 0.18);
    },
    playGolden() { tone(660, 1320, 0.25, 'triangle', 0.2); },
    playDash() { tone(300, 90, 0.18, 'sawtooth', 0.08); },
    playHit() { tone(180, 55, 0.3, 'square', 0.22); },
    playWave() { tone(440, 660, 0.2, 'triangle', 0.15); tone(660, 880, 0.2, 'triangle', 0.12); },
    playLife() { tone(520, 780, 0.22, 'sine', 0.16); },
    playGameOver() {
      tone(392, 392, 0.25, 'triangle', 0.18);
      setTimeout(() => tone(311, 311, 0.25, 'triangle', 0.18), 220);
      setTimeout(() => tone(233, 180, 0.5, 'triangle', 0.18), 440);
    },
  };
}
