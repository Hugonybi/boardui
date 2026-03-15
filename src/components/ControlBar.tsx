import React, { useState } from 'react';
import { Mic, MicOff, Square, Wand2, Loader2, LayoutGrid } from 'lucide-react';

interface ControlBarProps {
  onStartLive: (topic: string) => void;
  onStopLive: () => void;
  onEditSelected: (prompt: string) => void;
  onToggleMic: () => void;
  onAutoArrange: () => void;
  hasSelection: boolean;
  isProcessing: boolean;
  isLive: boolean;
  isMicMuted: boolean;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  onStartLive,
  onStopLive,
  onEditSelected,
  onToggleMic,
  onAutoArrange,
  hasSelection,
  isProcessing,
  isLive,
  isMicMuted
}) => {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (action: 'live' | 'edit') => {
    if (!prompt.trim() || isProcessing) return;
    
    if (action === 'live') {
      onStartLive(prompt);
    } else if (action === 'edit') {
      onEditSelected(prompt);
      setPrompt('');
    }
  };

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-md shadow-2xl rounded-2xl border border-gray-200 p-4 w-[90%] max-w-3xl z-50 flex flex-col gap-3">
      <input
        type="text"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder={hasSelection ? "Prompt to edit selected block..." : "Enter a topic to discuss..."}
        className="w-full bg-gray-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-xl px-4 py-3 outline-none transition-all"
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            if (hasSelection) handleSubmit('edit');
            else if (!isLive) handleSubmit('live');
          }
        }}
      />
      
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={onAutoArrange}
            className="flex items-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg font-medium transition-colors"
            title="Auto Arrange Blocks"
          >
            <LayoutGrid size={18} />
          </button>
          {!hasSelection ? (
            isLive ? (
              <>
                <button
                  onClick={onToggleMic}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                    isMicMuted 
                      ? 'bg-amber-50 text-amber-600 hover:bg-amber-100' 
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {isMicMuted ? <MicOff size={18} /> : <Mic size={18} />}
                  {isMicMuted ? 'Unmute' : 'Mute'}
                </button>
                <button
                  onClick={onStopLive}
                  className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg font-medium transition-colors"
                >
                  <Square size={18} />
                  End Session
                </button>
              </>
            ) : (
              <button
                onClick={() => handleSubmit('live')}
                disabled={isProcessing || !prompt.trim()}
                className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                <Mic size={18} />
                Start Voice Session
              </button>
            )
          ) : (
            <button
              onClick={() => handleSubmit('edit')}
              disabled={isProcessing || !prompt.trim()}
              className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 hover:bg-amber-100 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              <Wand2 size={18} />
              Edit Selected
            </button>
          )}
        </div>
        
        {isProcessing && (
          <div className="flex items-center gap-2 text-gray-500 text-sm font-medium">
            <Loader2 size={16} className="animate-spin" />
            AI is thinking...
          </div>
        )}
        {isLive && !isProcessing && (
          <div className="flex items-center gap-2 text-blue-500 text-sm font-medium">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
            </span>
            Live Session Active
          </div>
        )}
      </div>
    </div>
  );
};
