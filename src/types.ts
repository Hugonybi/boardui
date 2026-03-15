export type BlockType = 'text' | 'svg';

export interface BlockData {
  id: string;
  type: BlockType;
  content: string;
  x: number;
  y: number;
  isStreaming?: boolean;
}
