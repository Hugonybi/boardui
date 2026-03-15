import React from 'react';
import { motion } from 'motion/react';
import { BlockData } from '../types';
import { Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface BlockProps {
  block: BlockData;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onUpdatePosition: (id: string, x: number, y: number) => void;
  onDelete: (id: string) => void;
}

export const Block: React.FC<BlockProps> = ({ block, isSelected, onSelect, onUpdatePosition, onDelete }) => {
  const renderContent = () => {
    if (block.type === 'svg') {
      return (
        <div 
          className="w-full h-full min-w-[200px] min-h-[200px] flex items-center justify-center p-2 [&>svg]:w-full [&>svg]:h-full"
          dangerouslySetInnerHTML={{ __html: block.content }} 
        />
      );
    }
    
    return (
      <div className="p-5 prose prose-sm max-w-none text-gray-800">
        <ReactMarkdown>{block.content || (block.isStreaming ? 'Generating...' : 'Empty text block')}</ReactMarkdown>
        {block.isStreaming && <span className="inline-block w-2 h-4 ml-1 bg-blue-500 animate-pulse" />}
      </div>
    );
  };

  return (
    <motion.div
      drag
      dragMomentum={false}
      onDragEnd={(e, info) => {
        onUpdatePosition(block.id, block.x + info.offset.x, block.y + info.offset.y);
      }}
      initial={{ x: block.x, y: block.y, opacity: 0, scale: 0.9 }}
      animate={{ x: block.x, y: block.y, opacity: 1, scale: 1 }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(block.id);
      }}
      className={`absolute top-0 left-0 bg-white rounded-xl shadow-lg border-2 overflow-hidden group cursor-grab active:cursor-grabbing min-w-[200px] max-w-[400px] ${
        isSelected ? 'border-blue-500 ring-4 ring-blue-500/20 z-50' : 'border-transparent hover:border-gray-300 z-10'
      } ${block.isStreaming ? 'animate-pulse border-blue-300' : ''}`}
      style={{ touchAction: 'none' }}
    >
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 z-10">
        <button 
          onClick={(e) => { e.stopPropagation(); onDelete(block.id); }}
          className="p-1.5 bg-red-100 text-red-600 rounded-md hover:bg-red-200"
        >
          <Trash2 size={14} />
        </button>
      </div>
      
      <div className="w-full h-full bg-white relative z-0">
        {renderContent()}
      </div>
    </motion.div>
  );
};
