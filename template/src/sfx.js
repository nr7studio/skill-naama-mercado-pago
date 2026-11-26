// Trilha final (locução + efeitos sonoros) pré-mixada em assets/mix.mp3: sincronia perfeita, inclusive no iPhone.
export const SFX = {
  enabled: true, audio: null, urls: null,
  init(url, _events, voice) { this.urls = { mix: url, voice }; this.audio = new Audio(url); this.audio.preload = 'auto'; this.audio.setAttribute('playsinline', ''); },
  resume() {}, seek() {}, tick() {},
  setEnabled(on) {
    const a = this.audio, t = a.currentTime, playing = !a.paused;
    this.enabled = on; a.src = on ? this.urls.mix : this.urls.voice;
    const go = () => { a.currentTime = t; if (playing) a.play().catch(() => {}); a.removeEventListener('loadedmetadata', go); };
    a.addEventListener('loadedmetadata', go); a.load();
  },
};
