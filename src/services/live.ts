import { GoogleGenAI, Type, Modality, LiveServerMessage } from '@google/genai';
import { AudioPlayer, AudioRecorder } from '../lib/audio';
import { BlockData } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });

export class LiveSession {
  private sessionPromise: any;
  private player: AudioPlayer | null = null;
  private recorder: AudioRecorder | null = null;
  private onBlockAdd: (block: BlockData) => void;

  constructor(onBlockAdd: (block: BlockData) => void) {
    this.onBlockAdd = onBlockAdd;
  }

  async start(topic: string) {
    this.player = new AudioPlayer();
    this.recorder = new AudioRecorder((base64) => {
      if (this.sessionPromise) {
        this.sessionPromise.then((session: any) => {
          session.sendRealtimeInput({
            media: {
              mimeType: 'audio/pcm;rate=16000',
              data: base64
            }
          });
        });
      }
    });

    const displayOnBoardTool = {
      functionDeclarations: [
        {
          name: "displayOnBoard",
          description: "Displays text or an SVG diagram on the user's visual canvas board. Use this to illustrate your points while speaking.",
          parameters: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING, description: "The type of content to display: 'text' or 'svg'" },
              content: { type: Type.STRING, description: "The actual text or raw SVG code to display. For SVGs, ensure it has a viewBox and width/height 100%." }
            },
            required: ["type", "content"]
          }
        }
      ]
    };

    this.sessionPromise = ai.live.connect({
      model: "gemini-2.5-flash-native-audio-preview-09-2025",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: "Zephyr" } },
        },
        systemInstruction: `You are an interactive AI assistant. The user wants to discuss the following topic: "${topic}". Discuss this topic with the user. You have access to a visual canvas board. Use the \`displayOnBoard\` tool to add text summaries, key points, or SVG diagrams to the board to illustrate your explanations. Be concise, engaging, and use the board frequently.`,
        tools: [displayOnBoardTool]
      },
      callbacks: {
        onopen: () => {
          this.recorder?.start();
          this.sessionPromise.then((session: any) => {
            session.sendClientContent({
              turns: [{ text: `Hi! Let's discuss: ${topic}. Please start by introducing the topic.` }],
              turnComplete: true
            });
          });
        },
        onmessage: (message: LiveServerMessage) => {
          // Handle Audio
          const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (base64Audio && this.player) {
            this.player.playBase64(base64Audio);
          }

          // Handle Interruption
          if (message.serverContent?.interrupted) {
            this.player?.clearQueue();
          }

          // Handle Tool Calls
          if (message.toolCall?.functionCalls) {
            for (const call of message.toolCall.functionCalls) {
              if (call.name === 'displayOnBoard') {
                const args = call.args as any;
                let content = args.content;
                if (args.type === 'svg') {
                  const svgMatch = content.match(/<svg[\s\S]*<\/svg>/i);
                  if (svgMatch) {
                    content = svgMatch[0];
                  } else {
                    content = content.replace(/```[a-z]*\n?/gi, '').replace(/```\n?/g, '').trim();
                  }
                }
                
                this.onBlockAdd({
                  id: Math.random().toString(36).substring(2, 11),
                  type: args.type,
                  content: content,
                  x: 0, // Will be overridden by handleBlockAdd
                  y: 0,
                  isStreaming: false,
                });

                this.sessionPromise.then((session: any) => {
                  session.sendToolResponse({
                    functionResponses: [{
                      id: call.id,
                      name: call.name,
                      response: { result: "success" }
                    }]
                  });
                });
              }
            }
          }
        },
        onerror: (error) => console.error("Live API Error:", error),
        onclose: () => this.stop()
      }
    });
  }

  stop() {
    this.recorder?.stop();
    this.player?.stop();
    if (this.sessionPromise) {
       this.sessionPromise.then((session: any) => session.close());
       this.sessionPromise = null;
    }
  }

  setMicMuted(muted: boolean) {
    this.recorder?.setMuted(muted);
  }
}
