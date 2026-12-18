/**
 * Audio Utility for Gemini TTS (gemini-3.1-flash-tts-preview)
 * Decodes 24kHz 16-bit mono PCM base64 data and provides Web Audio playback & WAV generation
 */

export class PcmAudioPlayer {
  private audioCtx: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private isPlaying = false;
  private currentPlayingId: string | null = null;

  public stop() {
    if (this.currentSource) {
      try {
        this.currentSource.stop();
      } catch {
        // ignore
      }
      this.currentSource = null;
    }
    this.isPlaying = false;
    this.currentPlayingId = null;
  }

  public getCurrentPlayingId(): string | null {
    return this.currentPlayingId;
  }

  public async playBase64Pcm(
    id: string,
    base64Data: string,
    sampleRate = 24000,
    playbackRate = 1.0,
    onEnded?: () => void
  ): Promise<void> {
    // If clicking the currently playing audio, stop it
    if (this.isPlaying && this.currentPlayingId === id) {
      this.stop();
      if (onEnded) onEnded();
      return;
    }

    this.stop();
    this.currentPlayingId = id;

    const AudioContextClass =
      window.AudioContext || (window as any).webkitAudioContext;

    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new AudioContextClass({ sampleRate });
    }

    if (this.audioCtx.state === 'suspended') {
      await this.audioCtx.resume();
    }

    try {
      const binaryString = atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      // Check if data is standard WAV format (starts with RIFF)
      if (
        bytes.length >= 12 &&
        bytes[0] === 0x52 && // 'R'
        bytes[1] === 0x49 && // 'I'
        bytes[2] === 0x46 && // 'F'
        bytes[3] === 0x46 // 'F'
      ) {
        const decodedBuffer = await this.audioCtx.decodeAudioData(bytes.buffer.slice(0));
        const source = this.audioCtx.createBufferSource();
        source.buffer = decodedBuffer;
        source.playbackRate.value = playbackRate;
        source.connect(this.audioCtx.destination);
        source.onended = () => {
          this.isPlaying = false;
          this.currentPlayingId = null;
          if (onEnded) onEnded();
        };
        this.currentSource = source;
        this.isPlaying = true;
        source.start(0);
        return;
      }

      // Raw 16-bit signed PCM little-endian
      const dataView = new DataView(bytes.buffer);
      const numSamples = Math.floor(bytes.length / 2);
      const float32Array = new Float32Array(numSamples);

      for (let i = 0; i < numSamples; i++) {
        const int16 = dataView.getInt16(i * 2, true);
        float32Array[i] = int16 / 32768.0;
      }

      const audioBuffer = this.audioCtx.createBuffer(1, float32Array.length, sampleRate);
      audioBuffer.getChannelData(0).set(float32Array);

      const source = this.audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.playbackRate.value = playbackRate;
      source.connect(this.audioCtx.destination);

      source.onended = () => {
        this.isPlaying = false;
        this.currentPlayingId = null;
        if (onEnded) onEnded();
      };

      this.currentSource = source;
      this.isPlaying = true;
      source.start(0);
    } catch (err) {
      console.error('Audio playback error:', err);
      this.stop();
      if (onEnded) onEnded();
    }
  }

  public setPlaybackRate(rate: number) {
    if (this.currentSource) {
      this.currentSource.playbackRate.value = rate;
    }
  }
}

export const globalAudioPlayer = new PcmAudioPlayer();

/**
 * Creates a downloadable WAV Blob from 16-bit PCM base64 string
 */
export function pcmBase64ToWavBlob(base64Data: string, sampleRate = 24000): Blob {
  const binaryString = atob(base64Data);
  const pcmBytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    pcmBytes[i] = binaryString.charCodeAt(i);
  }

  // If already WAV
  if (
    pcmBytes.length >= 12 &&
    pcmBytes[0] === 0x52 &&
    pcmBytes[1] === 0x49 &&
    pcmBytes[2] === 0x46 &&
    pcmBytes[3] === 0x46
  ) {
    return new Blob([pcmBytes], { type: 'audio/wav' });
  }

  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.length;
  const chunkSize = 36 + dataSize;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  /* RIFF chunk descriptor */
  writeString(view, 0, 'RIFF');
  view.setUint32(4, chunkSize, true);
  writeString(view, 8, 'WAVE');

  /* fmt sub-chunk */
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size for PCM
  view.setUint16(20, 1, true); // AudioFormat 1 = PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);

  /* data sub-chunk */
  writeString(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Copy PCM bytes
  const uint8View = new Uint8Array(buffer, 44, dataSize);
  uint8View.set(pcmBytes);

  return new Blob([buffer], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
