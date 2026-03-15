export function base64ToPcm16(base64: string): Int16Array {
  const binaryString = window.atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

export function pcm16ToBase64(pcm16: Int16Array): string {
  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

export class AudioPlayer {
  context: AudioContext;
  nextTime: number;

  constructor() {
    this.context = new window.AudioContext({ sampleRate: 24000 });
    this.nextTime = this.context.currentTime;
  }

  playBase64(base64: string) {
    if (this.context.state === 'suspended') {
      this.context.resume();
    }
    const pcm16 = base64ToPcm16(base64);
    const buffer = this.context.createBuffer(1, pcm16.length, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < pcm16.length; i++) {
      channelData[i] = pcm16[i] / 32768.0;
    }
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.connect(this.context.destination);

    const startTime = Math.max(this.nextTime, this.context.currentTime);
    source.start(startTime);
    this.nextTime = startTime + buffer.duration;
  }

  clearQueue() {
    this.context.close();
    this.context = new window.AudioContext({ sampleRate: 24000 });
    this.nextTime = this.context.currentTime;
  }

  stop() {
    this.context.close();
  }
}

export class AudioRecorder {
  context: AudioContext | null = null;
  stream: MediaStream | null = null;
  processor: ScriptProcessorNode | null = null;
  onData: (base64: string) => void;

  constructor(onData: (base64: string) => void) {
    this.onData = onData;
  }

  async start() {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: {
        channelCount: 1,
        sampleRate: 16000,
    } });
    
    // Use default sample rate to avoid cross-sample-rate connection errors in some browsers
    this.context = new window.AudioContext();
    if (this.context.state === 'suspended') {
      await this.context.resume();
    }
    const source = this.context.createMediaStreamSource(this.stream);
    this.processor = this.context.createScriptProcessor(4096, 1, 1);

    const inputSampleRate = this.context.sampleRate;
    const outputSampleRate = 16000;

    this.processor.onaudioprocess = (e) => {
      const inputData = e.inputBuffer.getChannelData(0);
      
      // Resample to 16000Hz using linear interpolation
      const ratio = inputSampleRate / outputSampleRate;
      const outputLength = Math.round(inputData.length / ratio);
      const pcm16 = new Int16Array(outputLength);
      
      for (let i = 0; i < outputLength; i++) {
        const inputIndex = i * ratio;
        const index1 = Math.floor(inputIndex);
        const index2 = Math.min(index1 + 1, inputData.length - 1);
        const fraction = inputIndex - index1;
        
        let s = inputData[index1] * (1 - fraction) + inputData[index2] * fraction;
        s = Math.max(-1, Math.min(1, s));
        pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
      }
      
      this.onData(pcm16ToBase64(pcm16));
    };

    source.connect(this.processor);
    this.processor.connect(this.context.destination);
  }

  stop() {
    this.processor?.disconnect();
    this.stream?.getTracks().forEach(t => t.stop());
    this.context?.close();
  }

  setMuted(muted: boolean) {
    if (this.stream) {
      this.stream.getAudioTracks().forEach(track => {
        track.enabled = !muted;
      });
    }
  }
}
