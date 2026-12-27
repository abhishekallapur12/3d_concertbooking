"use client";

export type ConcertTrackId = "punjabi-anthem" | "desi-groove" | "custom";

export interface ConcertTrackMeta {
  id: ConcertTrackId;
  label: string;
  bpm: number;
}

export const CONCERT_TRACKS: ConcertTrackMeta[] = [
  { id: "punjabi-anthem", label: "Punjabi Dhol & 808", bpm: 104 },
  { id: "desi-groove", label: "Desi Chill Bounce", bpm: 98 },
];

// C#m -> B -> A -> G#m progression (Hz) for Punjabi Hip-Hop / Pop arena anthems
const PUNJABI_CHORDS: {
  bass: number;
  pad: number[];
  tumbiRiff: number[];
}[] = [
  {
    bass: 69.3, // C#2
    pad: [277.18, 329.63, 415.3],
    tumbiRiff: [554.37, 659.25, 739.99, 659.25, 554.37, 493.88, 554.37, 659.25],
  },
  {
    bass: 61.74, // B1
    pad: [246.94, 311.13, 369.99],
    tumbiRiff: [493.88, 554.37, 659.25, 554.37, 493.88, 415.3, 493.88, 554.37],
  },
  {
    bass: 55.0, // A1
    pad: [220.0, 277.18, 329.63],
    tumbiRiff: [440.0, 554.37, 659.25, 554.37, 440.0, 415.3, 440.0, 554.37],
  },
  {
    bass: 51.91, // G#1
    pad: [207.65, 246.94, 311.13],
    tumbiRiff: [415.3, 493.88, 554.37, 659.25, 554.37, 493.88, 415.3, 493.88],
  },
];

// Syncopated 16-step Punjabi Dhol Chaal hits (dagga low boom + tilli crisp slap)
const DHOL_DAGGA_STEPS = new Set([0, 3, 6, 8, 11, 14]);
const DHOL_TILLI_STEPS = new Set([2, 4, 7, 10, 12, 15]);
const TUMBI_STEPS = new Set([0, 2, 3, 6, 8, 10, 12, 14]);

class ConcertAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timerId: number | null = null;
  private step = 0;
  private isPlaying = false;
  private isMuted = false;
  private startedAt = 0;
  private trackId: ConcertTrackId = "punjabi-anthem";
  private bpm = 104;

  // Optional user-loaded MP3 / audio element routed into master stadium bus
  private customAudioEl: HTMLAudioElement | null = null;
  private customSourceNode: MediaElementAudioSourceNode | null = null;
  private customObjectUrl: string | null = null;

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.46;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.ratio.value = 4.5;
      this.masterGain.connect(comp);
      comp.connect(this.ctx.destination);

      // Stereo stadium arena reverb
      const convolver = this.ctx.createConvolver();
      const len = Math.floor(this.ctx.sampleRate * 1.6);
      const ir = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          data[i] =
            (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8) * 0.42;
        }
      }
      convolver.buffer = ir;

      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.26;
      this.reverbSend.connect(convolver);
      convolver.connect(this.masterGain);

      const nLen = Math.floor(this.ctx.sampleRate * 0.5);
      this.noiseBuffer = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const nData = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        nData[i] = Math.random() * 2 - 1;
      }
    }
  }

  private trigger808Kick(time: number, bassFreq: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(46, bassFreq), time + 0.085);

    gain.gain.setValueAtTime(0.95, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.44);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.46);
  }

  private triggerDholDagga(time: number) {
    if (!this.ctx || !this.masterGain || !this.reverbSend) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(128, time);
    osc.frequency.exponentialRampToValueAtTime(76, time + 0.14);

    gain.gain.setValueAtTime(0.46, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.reverbSend);
    osc.start(time);
    osc.stop(time + 0.22);
  }

  private triggerDholTilli(time: number) {
    if (!this.ctx || !this.masterGain || !this.reverbSend) return;
    const osc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(420, time);
    osc.frequency.exponentialRampToValueAtTime(240, time + 0.06);

    bp.type = "bandpass";
    bp.frequency.value = 1100;
    bp.Q.value = 2.2;

    gain.gain.setValueAtTime(0.24, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.reverbSend);
    osc.start(time);
    osc.stop(time + 0.1);
  }

  private triggerClapSnare(time: number) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || !this.reverbSend)
      return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1950;
    filter.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.42, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.reverbSend);
    src.start(time);
    src.stop(time + 0.22);
  }

  private triggerTrapHat(time: number, accent = false) {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 7800;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(accent ? 0.16 : 0.08, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (accent ? 0.1 : 0.04));

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);
    src.start(time);
    src.stop(time + 0.12);
  }

  private triggerTumbiPluck(time: number, freq: number) {
    if (!this.ctx || !this.masterGain || !this.reverbSend) return;
    const osc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.006, time + 0.05);

    bp.type = "bandpass";
    bp.frequency.setValueAtTime(freq * 2.4, time);
    bp.Q.value = 1.8;

    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    gain.connect(this.reverbSend);
    osc.start(time);
    osc.stop(time + 0.24);
  }

  private triggerWarmPad(time: number, notes: number[]) {
    if (!this.ctx || !this.masterGain || !this.reverbSend) return;
    notes.forEach((freq) => {
      if (!this.ctx || !this.masterGain || !this.reverbSend) return;
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, time);

      lp.type = "lowpass";
      lp.frequency.value = 1350;

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(0.075, time + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 2.1);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.reverbSend);
      osc.start(time);
      osc.stop(time + 2.15);
    });
  }

  private tick = () => {
    if (!this.ctx || !this.isPlaying || this.trackId === "custom") return;
    const t = this.ctx.currentTime + 0.03;
    const stepInBar = this.step % 16;
    const chordIdx = Math.floor(this.step / 16) % PUNJABI_CHORDS.length;
    const chord = PUNJABI_CHORDS[chordIdx];

    if (this.trackId === "punjabi-anthem") {
      // Punjabi Hip-Hop / Dhol-808 stadium groove (Karan Aujla vibe)
      if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
        this.trigger808Kick(t, chord.bass);
      }
      if (DHOL_DAGGA_STEPS.has(stepInBar)) {
        this.triggerDholDagga(t);
      }
      if (DHOL_TILLI_STEPS.has(stepInBar)) {
        this.triggerDholTilli(t);
      }
      if (stepInBar === 4 || stepInBar === 12) {
        this.triggerClapSnare(t);
      }
      if (stepInBar % 2 === 0 || stepInBar === 13 || stepInBar === 15) {
        this.triggerTrapHat(t, stepInBar % 4 === 2);
      }
      if (stepInBar === 0) {
        this.triggerWarmPad(t, chord.pad);
      }
      if (TUMBI_STEPS.has(stepInBar)) {
        const note = chord.tumbiRiff[stepInBar % chord.tumbiRiff.length];
        this.triggerTumbiPluck(t, note);
      }
    } else {
      // Laid-back modern Desi Chill Bounce
      if (stepInBar === 0 || stepInBar === 3 || stepInBar === 8 || stepInBar === 11) {
        this.trigger808Kick(t, chord.bass);
      }
      if (stepInBar === 4 || stepInBar === 12) {
        this.triggerClapSnare(t);
      }
      if (stepInBar % 2 === 0) {
        this.triggerTrapHat(t, stepInBar === 6 || stepInBar === 14);
      }
      if (stepInBar === 0) {
        this.triggerWarmPad(t, chord.pad);
      }
      if (stepInBar === 2 || stepInBar === 7 || stepInBar === 10 || stepInBar === 14) {
        const note = chord.tumbiRiff[(stepInBar >> 1) % chord.tumbiRiff.length] * 0.5;
        this.triggerTumbiPluck(t, note);
      }
    }

    this.step++;
  };

  private restartLoop() {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (!this.isPlaying || this.trackId === "custom") return;
    const stepMs = (60 / this.bpm / 4) * 1000;
    this.tick();
    this.timerId = window.setInterval(this.tick, stepMs);
  }

  setTrack(trackId: ConcertTrackId) {
    this.trackId = trackId;
    if (trackId !== "custom") {
      if (this.customAudioEl) this.customAudioEl.pause();
      const meta = CONCERT_TRACKS.find((t) => t.id === trackId);
      this.bpm = meta?.bpm ?? 104;
      this.step = 0;
      if (this.isPlaying) this.restartLoop();
    } else if (this.customAudioEl && this.isPlaying) {
      this.restartLoop();
      this.customAudioEl.play().catch(() => {});
    }
  }

  getTrack(): ConcertTrackId {
    return this.trackId;
  }

  playCustomFile(file: File) {
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }

    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    this.customObjectUrl = URL.createObjectURL(file);

    if (!this.customAudioEl) {
      this.customAudioEl = new Audio();
      this.customAudioEl.loop = true;
      this.customAudioEl.crossOrigin = "anonymous";
      this.customSourceNode = this.ctx.createMediaElementSource(this.customAudioEl);
      this.customSourceNode.connect(this.masterGain);
    }

    this.customAudioEl.src = this.customObjectUrl;
    this.trackId = "custom";
    this.isPlaying = true;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.customAudioEl.play().catch(() => {});
  }

  start() {
    this.ensureContext();
    if (!this.ctx) return;
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.step = 0;
    this.startedAt = performance.now();

    if (this.trackId === "custom" && this.customAudioEl) {
      this.customAudioEl.play().catch(() => {});
    } else {
      this.restartLoop();
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.customAudioEl) {
      this.customAudioEl.pause();
    }
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : 0.46,
        this.ctx.currentTime,
        0.04
      );
    }
  }

  getBeatPulse(): number {
    if (!this.isPlaying) return 0;
    const elapsedSec = (performance.now() - this.startedAt) / 1000;
    const beatPhase = (elapsedSec * (this.bpm / 60)) % 1;
    return Math.pow(1 - beatPhase, 2.2);
  }
}

export const concertAudio = new ConcertAudioEngine();
