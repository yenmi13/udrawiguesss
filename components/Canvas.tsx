import React, { useRef, useEffect, useState, forwardRef, useImperativeHandle } from 'react';
import { ToolType } from '../types';

interface CanvasProps {
  color: string;
  tool: ToolType;
  lineWidth: number;
  disabled: boolean;
  onInteract?: (type: 'START' | 'MOVE' | 'END', x: number, y: number) => void;
}

export interface CanvasHandle {
  clear: () => void;
  getDataUrl: () => string;
  undo: () => void;
  remoteDrawStart: (x: number, y: number, color: string, tool: ToolType, width: number) => void;
  remoteDrawMove: (x: number, y: number) => void;
  remoteDrawEnd: () => void;
}

const Canvas = forwardRef<CanvasHandle, CanvasProps>(({ color, tool, lineWidth, disabled, onInteract }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [ctx, setCtx] = useState<CanvasRenderingContext2D | null>(null);
  const lastPos = useRef<{ x: number; y: number } | null>(null);

  // Remote drawing state
  const remoteLastPos = useRef<{ x: number; y: number } | null>(null);
  const [remoteCtx, setRemoteCtx] = useState<CanvasRenderingContext2D | null>(null);

  // Undo history
  const historyRef = useRef<string[]>([]);
  const historyStep = useRef<number>(-1);

  const saveToHistory = () => {
    if (canvasRef.current) {
      const dataUrl = canvasRef.current.toDataURL();
      historyStep.current++;
      historyRef.current = historyRef.current.slice(0, historyStep.current);
      historyRef.current.push(dataUrl);
      // Limit history to 20 steps
      if (historyRef.current.length > 20) {
        historyRef.current.shift();
        historyStep.current--;
      }
    }
  };

  useImperativeHandle(ref, () => ({
    clear: () => {
      if (canvasRef.current && ctx) {
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
        historyRef.current = [];
        historyStep.current = -1;
        saveToHistory();
      }
    },
    getDataUrl: () => {
      return canvasRef.current ? canvasRef.current.toDataURL('image/png') : '';
    },
    undo: () => {
      if (historyStep.current > 0 && canvasRef.current && ctx) {
        historyStep.current--;
        const img = new Image();
        img.src = historyRef.current[historyStep.current];
        img.onload = () => {
          ctx.clearRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
          ctx.drawImage(img, 0, 0);
        };
      }
    },
    // Methods for remote peers to drive this canvas
    remoteDrawStart: (x, y, rColor, rTool, rWidth) => {
        if (!ctx) return;
        ctx.lineWidth = rWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (rTool === ToolType.ERASER) {
            ctx.globalCompositeOperation = 'destination-out';
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = rColor;
            ctx.fillStyle = rColor;
        }
        
        ctx.beginPath();
        ctx.arc(x, y, rWidth / 2, 0, Math.PI * 2);
        if(rTool !== ToolType.ERASER) ctx.fill();
        
        remoteLastPos.current = { x, y };
    },
    remoteDrawMove: (x, y) => {
        if (!ctx || !remoteLastPos.current) return;
        ctx.beginPath();
        ctx.moveTo(remoteLastPos.current.x, remoteLastPos.current.y);
        ctx.lineTo(x, y);
        ctx.stroke();
        remoteLastPos.current = { x, y };
    },
    remoteDrawEnd: () => {
        remoteLastPos.current = null;
    }
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    
    // Set actual size in memory (scaled to account for extra pixel density)
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    
    const context = canvas.getContext('2d');
    if (context) {
      context.scale(dpr, dpr);
      context.lineCap = 'round';
      context.lineJoin = 'round';
      setCtx(context);
    }
  }, []);

  // Sync local props to context
  useEffect(() => {
    if (!ctx) return;
    ctx.lineWidth = lineWidth;
    if (tool === ToolType.ERASER) {
      ctx.globalCompositeOperation = 'destination-out';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color;
    }
  }, [ctx, color, tool, lineWidth]);

  const getPos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (disabled || !ctx) return;
    setIsDrawing(true);
    const pos = getPos(e);
    lastPos.current = pos;
    
    // Draw dot
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, lineWidth / 2, 0, Math.PI * 2);
    ctx.fillStyle = tool === ToolType.ERASER ? 'rgba(0,0,0,1)' : color;
    if(tool === ToolType.ERASER) {
        ctx.fill();
    } else {
        ctx.fillStyle = color;
        ctx.fill();
    }
    
    if (onInteract) onInteract('START', pos.x, pos.y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || disabled || !ctx || !lastPos.current) return;
    const currentPos = getPos(e);

    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(currentPos.x, currentPos.y);
    ctx.stroke();

    if (onInteract) onInteract('MOVE', currentPos.x, currentPos.y);
    lastPos.current = currentPos;
  };

  const stopDrawing = () => {
    if (isDrawing) {
      if (onInteract) onInteract('END', 0, 0);
      saveToHistory();
    }
    setIsDrawing(false);
    lastPos.current = null;
  };

  return (
    <div className="w-full h-full p-2 clay-inset overflow-hidden bg-white touch-none">
      <canvas
        ref={canvasRef}
        className="w-full h-full cursor-crosshair touch-none"
        style={{ touchAction: 'none' }}
        onMouseDown={startDrawing}
        onMouseMove={draw}
        onMouseUp={stopDrawing}
        onMouseLeave={stopDrawing}
        onTouchStart={startDrawing}
        onTouchMove={draw}
        onTouchEnd={stopDrawing}
      />
    </div>
  );
});

Canvas.displayName = 'Canvas';

export default Canvas;