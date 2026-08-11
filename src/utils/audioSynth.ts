// Web Audio API Synthesizer for ambient music previews

class AudioSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private isPlaying: boolean = false;
  private intervalId: number | null = null;
  private currentFreqs: number[] = [261.63, 329.63, 392.00, 523.25]; // C major default
  private noteIndex: number = 0;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.15; // Safe default volume

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public play(freqs: number[] = [261.63, 329.63, 392.00, 523.25]) {
    this.initContext();
    this.currentFreqs = freqs.length > 0 ? freqs : [261.63, 329.63, 392.00, 523.25];
    this.isPlaying = true;

    if (this.intervalId) {
      window.clearInterval(this.intervalId);
    }

    // Play initial note
    this.triggerNote();

    // Loop notes softly
    this.intervalId = window.setInterval(() => {
      if (this.isPlaying) {
        this.triggerNote();
      }
    }, 600);
  }

  private triggerNote() {
    if (!this.ctx || !this.masterGain || !this.isPlaying) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      const freq = this.currentFreqs[this.noteIndex % this.currentFreqs.length];
      this.noteIndex++;

      osc.type = this.noteIndex % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

      const now = this.ctx.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 1.3);
    } catch {
      // AudioContext error safeguard
    }
  }

  public pause() {
    this.isPlaying = false;
    if (this.intervalId) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  public setVolume(vol: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, vol * 0.3)), this.ctx.currentTime);
    }
  }

  public getAnalyserData(): Uint8Array {
    if (!this.analyser) return new Uint8Array(32);
    const bufferLength = this.analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    this.analyser.getByteFrequencyData(dataArray);
    return dataArray;
  }
}

export const audioSynth = new AudioSynthEngine();
