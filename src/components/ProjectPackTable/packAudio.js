import buildup from "./sounds/explosion_buildup1.ogg";
import release from "./sounds/explosion_release1.ogg";
import slide from "./sounds/cardSlide1.ogg";
import foil from "./sounds/foil1.ogg";
import holo from "./sounds/holo1.ogg";
import polychrome from "./sounds/polychrome1.ogg";

// Card:explode uses the buildup and release together; card placement uses cardSlide1.
const clips = {
  buildup: { url: buildup, volume: 0.58 },
  release: { url: release, volume: 0.62 },
  slide: { url: slide, volume: 0.38 },
  foil: { url: foil, volume: 0.4, pitch: 1.2 },
  holo: { url: holo, volume: 0.4, pitch: 1.2 * 1.58 },
  polychrome: { url: polychrome, volume: 0.7, pitch: 1.2 },
};
const maxCueDelay = 320;

export function createPackAudio() {
  let context;
  let buffers;
  let resuming;
  const loading = new AbortController();
  const samples = Object.fromEntries(Object.entries(clips).map(([name, { url }]) => [
    name,
    fetch(url, { signal: loading.signal })
      .then(response => response.ok ? response.arrayBuffer() : null)
      .catch(() => null),
  ]));

  function unlock() {
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      try {
        context = new Audio();
      } catch {
        return;
      }
      const decoder = context;
      buffers = Object.fromEntries(Object.entries(samples).map(([name, sample]) => [
        name,
        sample.then(bytes => bytes ? decoder.decodeAudioData(bytes) : null).catch(() => null),
      ]));
    }
    if (context.state !== "running") resuming = context.resume().catch(() => {});
  }

  async function play(name) {
    const audio = context;
    if (!audio || document.hidden) return false;
    const requestedAt = performance.now();
    let timeout;
    const sample = await Promise.race([
      Promise.all([buffers[name], audio.state === "running" ? undefined : resuming]).then(([buffer]) => buffer),
      new Promise(resolve => { timeout = window.setTimeout(() => resolve(null), maxCueDelay); }),
    ]);
    window.clearTimeout(timeout);
    if (!sample || audio.state !== "running" || document.hidden || performance.now() - requestedAt > maxCueDelay) return false;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = sample;
    source.playbackRate.value = clips[name].pitch ?? 1;
    gain.gain.value = clips[name].volume;
    source.connect(gain).connect(audio.destination);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start();
    return true;
  }

  function dispose() {
    loading.abort();
    context?.close().catch(() => {});
  }

  return { unlock, play, dispose };
}
