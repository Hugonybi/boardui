/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useCallback, useRef } from 'react';
import { BlockData } from './types';
import { Block } from './components/Block';
import { ControlBar } from './components/ControlBar';
import { streamText, editContent } from './services/ai';
import { LiveSession } from './services/live';

export default function App() {
  const [blocks, setBlocks] = useState<BlockData[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isLive, setIsLive] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const liveSessionRef = useRef<LiveSession | null>(null);

  const handleBlockAdd = useCallback((block: BlockData) => {
    setBlocks(prev => {
      const startX = 50;
      const startY = 50;
      const blockW = 400;
      const blockH = 300;
      const gap = 20;
      const stepX = blockW + gap;
      const stepY = blockH + gap;
      
      const maxCols = Math.max(1, Math.floor((window.innerWidth - startX * 2) / stepX));
      
      let row = 0;
      let col = 0;
      let x = startX;
      let y = startY;
      
      while (true) {
        x = startX + col * stepX;
        y = startY + row * stepY;
        
        const hasOverlap = prev.some(b => {
          return !(
            b.x + blockW <= x ||
            b.x >= x + blockW ||
            b.y + blockH <= y ||
            b.y >= y + blockH
          );
        });
        
        if (!hasOverlap) {
          break;
        }
        
        col++;
        if (col >= maxCols) {
          col = 0;
          row++;
        }
      }
      
      return [...prev, { ...block, x, y }];
    });
  }, []);

  const handleStartLive = async (topic: string) => {
    if (liveSessionRef.current) {
      liveSessionRef.current.stop();
    }
    
    setIsLive(true);
    setIsMicMuted(false);
    const session = new LiveSession(handleBlockAdd);
    liveSessionRef.current = session;
    
    try {
      await session.start(topic);
    } catch (error) {
      console.error("Failed to start live session:", error);
      setIsLive(false);
    }
  };

  const handleStopLive = () => {
    if (liveSessionRef.current) {
      liveSessionRef.current.stop();
      liveSessionRef.current = null;
    }
    setIsLive(false);
    setIsMicMuted(false);
  };

  const handleToggleMic = () => {
    const newMutedState = !isMicMuted;
    setIsMicMuted(newMutedState);
    if (liveSessionRef.current) {
      liveSessionRef.current.setMicMuted(newMutedState);
    }
  };

  const handleEditSelected = async (prompt: string) => {
    if (!selectedId) return;
    
    const blockToEdit = blocks.find(b => b.id === selectedId);
    if (!blockToEdit) return;

    setIsProcessing(true);
    setBlocks(prev => prev.map(b => b.id === selectedId ? { ...b, isStreaming: true } : b));

    try {
      if (blockToEdit.type === 'text') {
        const stream = streamText(`Edit this text based on the request: "${prompt}". Original text: "${blockToEdit.content}"`);
        let fullText = '';
        for await (const chunk of stream) {
          fullText += chunk;
          setBlocks(prev => prev.map(b => b.id === selectedId ? { ...b, content: fullText } : b));
        }
      } else {
        const newContent = await editContent('svg', blockToEdit.content, prompt);
        setBlocks(prev => prev.map(b => b.id === selectedId ? { ...b, content: newContent } : b));
      }
    } catch (error) {
      console.error("Error editing block:", error);
    } finally {
      setBlocks(prev => prev.map(b => b.id === selectedId ? { ...b, isStreaming: false } : b));
      setIsProcessing(false);
    }
  };

  const updatePosition = useCallback((id: string, x: number, y: number) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, x, y } : b));
  }, []);

  const deleteBlock = useCallback((id: string) => {
    setBlocks(prev => prev.filter(b => b.id !== id));
    if (selectedId === id) setSelectedId(null);
  }, [selectedId]);

  return (
    <div 
      className="w-screen h-screen overflow-hidden bg-[#f8f9fa] relative"
      onClick={() => setSelectedId(null)}
      style={{
        backgroundImage: 'radial-gradient(#e5e7eb 1px, transparent 1px)',
        backgroundSize: '24px 24px'
      }}
    >
      {/* Canvas Area */}
      <div className="absolute inset-0 w-full h-full">
        {blocks.map(block => (
          <Block
            key={block.id}
            block={block}
            isSelected={block.id === selectedId}
            onSelect={setSelectedId}
            onUpdatePosition={updatePosition}
            onDelete={deleteBlock}
          />
        ))}
      </div>

      {/* ControlBar */}
      <ControlBar
        onStartLive={handleStartLive}
        onStopLive={handleStopLive}
        onEditSelected={handleEditSelected}
        onToggleMic={handleToggleMic}
        hasSelection={!!selectedId}
        isProcessing={isProcessing}
        isLive={isLive}
        isMicMuted={isMicMuted}
      />
    </div>
  );
}
