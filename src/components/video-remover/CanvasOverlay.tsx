"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Move, Square, Trash2, Undo, Redo } from "lucide-react";

type Tool = "select" | "brush" | "eraser";

interface Selection {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface CanvasOverlayProps {
  selection: Selection | null;
  onSelectionChange: (sel: Selection | null) => void;
  duration: number;
}

export function CanvasOverlay({ selection: propSelection, onSelectionChange }: CanvasOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [isDrawing, setIsDrawing] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isMoving, setIsMoving] = useState(false);
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  const [tempStart, setTempStart] = useState<{ x: number; y: number } | null>(null);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const selectionHistoryRef = useRef<Selection[]>([]);

  const localSelection = propSelection;
  const videoWidth = 640;
  const videoHeight = 360;

  const getCanvasRect = useCallback(() => {
    if (!canvasRef.current) return { left: 0, top: 0, width: videoWidth, height: videoHeight };
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };
  }, []);

  const getRelativePos = useCallback((clientX: number, clientY: number) => {
    const rect = getCanvasRect();
    return {
      x: ((clientX - rect.left) / rect.width) * videoWidth,
      y: ((clientY - rect.top) / rect.height) * videoHeight,
    };
  }, [getCanvasRect]);

  const normalizeToPixel = (normX: number, normY: number) => ({
    x: normX * videoWidth,
    y: normY * videoHeight,
  });

  const handleMouseDown = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!localSelection) return;

      const pos = getRelativePos(e.clientX, e.clientY);
      const pixelPos = { x: pos.x, y: pos.y };
      const sel = localSelection;
      const px = normalizeToPixel(sel.x, sel.y);
      const pw = sel.width * videoWidth;
      const ph = sel.height * videoHeight;

      const handleSize = 10;

      const handles = {
        nw: { x: px.x - handleSize, y: px.y - handleSize, w: handleSize * 2, h: handleSize * 2 },
        ne: { x: px.x + pw - handleSize, y: px.y - handleSize, w: handleSize * 2, h: handleSize * 2 },
        sw: { x: px.x - handleSize, y: px.y + ph - handleSize, w: handleSize * 2, h: handleSize * 2 },
        se: { x: px.x + pw - handleSize, y: px.y + ph - handleSize, w: handleSize * 2, h: handleSize * 2 },
        n: { x: px.x, y: px.y - handleSize, w: pw, h: handleSize * 2 },
        s: { x: px.x, y: px.y + ph - handleSize, w: pw, h: handleSize * 2 },
        w: { x: px.x - handleSize, y: px.y, w: handleSize * 2, h: ph },
        e: { x: px.x + pw - handleSize, y: px.y, w: handleSize * 2, h: ph },
      };

      for (const [handle, rect] of Object.entries(handles)) {
        if (
          pixelPos.x >= rect.x && pixelPos.x <= rect.x + rect.w &&
          pixelPos.y >= rect.y && pixelPos.y <= rect.y + rect.h
        ) {
          setIsResizing(true);
          setResizeHandle(handle);
          return;
        }
      }

      if (pixelPos.x >= px.x && pixelPos.x <= px.x + pw && pixelPos.y >= px.y && pixelPos.y <= px.y + ph) {
        setIsMoving(true);
        dragOffsetRef.current = { x: pixelPos.x - px.x, y: pixelPos.y - px.y };
        return;
      }

      setTempStart(pos);
      setIsDrawing(true);
    },
    [localSelection, getRelativePos]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const pos = getRelativePos(e.clientX, e.clientY);

      if (isDrawing && tempStart) {
        const newSel: Selection = {
          x: Math.min(tempStart.x, pos.x) / videoWidth,
          y: Math.min(tempStart.y, pos.y) / videoHeight,
          width: Math.abs(pos.x - tempStart.x) / videoWidth,
          height: Math.abs(pos.y - tempStart.y) / videoHeight,
        };
        onSelectionChange(newSel);
      } else if (isResizing && localSelection && resizeHandle) {
        const sel = localSelection;
        const px = normalizeToPixel(sel.x, sel.y);
        const pw = sel.width * videoWidth;
        const ph = sel.height * videoHeight;

        let newX = sel.x;
        let newY = sel.y;
        let newWidth = sel.width;
        let newHeight = sel.height;

        const minDim = 20;
        const minDimNormW = minDim / videoWidth;
        const minDimNormH = minDim / videoHeight;

        switch (resizeHandle) {
          case "se":
            newWidth = Math.max((pos.x - px.x) / videoWidth, minDimNormW);
            newHeight = Math.max((pos.y - px.y) / videoHeight, minDimNormH);
            break;
          case "sw":
            newWidth = Math.max((px.x + pw - pos.x) / videoWidth, minDimNormW);
            newHeight = Math.max((pos.y - px.y) / videoHeight, minDimNormH);
            if (pos.x < px.x + pw) {
              newX = pos.x / videoWidth;
            }
            break;
          case "ne":
            newWidth = Math.max((pos.x - px.x) / videoWidth, minDimNormW);
            newHeight = Math.max((px.y + ph - pos.y) / videoHeight, minDimNormH);
            if (pos.y < px.y + ph) {
              newY = pos.y / videoHeight;
            }
            break;
          case "nw":
            newWidth = Math.max((px.x + pw - pos.x) / videoWidth, minDimNormW);
            newHeight = Math.max((px.y + ph - pos.y) / videoHeight, minDimNormH);
            if (pos.x < px.x + pw) newX = pos.x / videoWidth;
            if (pos.y < px.y + ph) newY = pos.y / videoHeight;
            break;
          case "e":
            newWidth = Math.max((pos.x - px.x) / videoWidth, minDimNormW);
            break;
          case "w":
            newWidth = Math.max((px.x + pw - pos.x) / videoWidth, minDimNormW);
            if (pos.x < px.x + pw) newX = pos.x / videoWidth;
            break;
          case "s":
            newHeight = Math.max((pos.y - px.y) / videoHeight, minDimNormH);
            break;
          case "n":
            newHeight = Math.max((px.y + ph - pos.y) / videoHeight, minDimNormH);
            if (pos.y < px.y + ph) newY = pos.y / videoHeight;
            break;
        }

        if (newX < 0) { newWidth += newX; newX = 0; }
        if (newY < 0) { newHeight += newY; newY = 0; }
        if (newX + newWidth > 1) newWidth = 1 - newX;
        if (newY + newHeight > 1) newHeight = 1 - newY;

        onSelectionChange({ x: newX, y: newY, width: newWidth, height: newHeight });
      } else if (isMoving && localSelection) {
        const sel = localSelection;
        const newX = pos.x / videoWidth - dragOffsetRef.current.x;
        const newY = pos.y / videoHeight - dragOffsetRef.current.y;

        let finalX = Math.max(0, newX);
        let finalY = Math.max(0, newY);
        if (finalX + sel.width > 1) finalX = 1 - sel.width;
        if (finalY + sel.height > 1) finalY = 1 - sel.height;

        onSelectionChange({ x: finalX, y: finalY, width: sel.width, height: sel.height });
      }
    },
    [isDrawing, isResizing, isMoving, tempStart, localSelection, resizeHandle, onSelectionChange, getRelativePos]
  );

  const handleMouseUp = useCallback(() => {
    if (isDrawing && localSelection) {
      const newIndex = historyIndex + 1;
      const newHistory = [...selectionHistoryRef.current.slice(0, newIndex), localSelection];
      selectionHistoryRef.current = newHistory;
      setHistoryIndex(newIndex);
    }
    setIsDrawing(false);
    setIsResizing(false);
    setIsMoving(false);
    setResizeHandle(null);
    setTempStart(null);
  }, [isDrawing, localSelection, historyIndex]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (localSelection) {
      const px = normalizeToPixel(localSelection.x, localSelection.y);
      const pw = localSelection.width * videoWidth;
      const ph = localSelection.height * videoHeight;

      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(px.x, px.y, pw, ph);

      ctx.fillStyle = "rgba(59, 130, 246, 0.15)";
      ctx.fillRect(px.x, px.y, pw, ph);

      ctx.setLineDash([]);
      const handleSize = 8;
      const handles = [
        { x: px.x - handleSize / 2, y: px.y - handleSize / 2 },
        { x: px.x + pw - handleSize / 2, y: px.y - handleSize / 2 },
        { x: px.x + pw - handleSize / 2, y: px.y + ph - handleSize / 2 },
        { x: px.x - handleSize / 2, y: px.y + ph - handleSize / 2 },
        { x: px.x + pw / 2 - handleSize / 2, y: px.y - handleSize / 2 },
        { x: px.x + pw / 2 - handleSize / 2, y: px.y + ph - handleSize / 2 },
        { x: px.x - handleSize / 2, y: px.y + ph / 2 - handleSize / 2 },
        { x: px.x + pw - handleSize / 2, y: px.y + ph / 2 - handleSize / 2 },
      ];

      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 1;
      for (const h of handles) {
        ctx.beginPath();
        ctx.roundRect(h.x, h.y, handleSize, handleSize, 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }, [localSelection]);

  useEffect(() => {
    const animate = () => {
      draw();
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [draw]);

  const handleClear = () => {
    if (localSelection) {
      const newIndex = historyIndex + 1;
      selectionHistoryRef.current = [...selectionHistoryRef.current.slice(0, newIndex), localSelection];
      setHistoryIndex(newIndex);
    }
    onSelectionChange(null);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      onSelectionChange(selectionHistoryRef.current[historyIndex - 1]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < selectionHistoryRef.current.length - 1) {
      setHistoryIndex(historyIndex + 1);
      onSelectionChange(selectionHistoryRef.current[historyIndex + 1]);
    }
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        width={videoWidth}
        height={videoHeight}
        className="absolute top-0 left-0 w-full h-full cursor-crosshair"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div style={{ position: "absolute", top: "-40px", left: 0 }} className="z-10">
        <div className="flex gap-1 bg-card border border-border rounded-lg p-1 shadow-lg">
          <Button variant={tool === "select" ? "default" : "ghost"} size="sm" onClick={() => setTool("select")}>
            <Move className="w-4 h-4" />
          </Button>
          <Button variant={tool === "brush" ? "default" : "ghost"} size="sm" onClick={() => setTool("brush")}>
            <Square className="w-4 h-4" />
          </Button>
          <Button variant={tool === "eraser" ? "default" : "ghost"} size="sm" disabled>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex gap-1 bg-card border border-border rounded-lg p-1 shadow-lg mt-1">
          <Button variant="ghost" size="sm" onClick={handleUndo} disabled={historyIndex <= 0}>
            <Undo className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleRedo}>
            <Redo className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={handleClear} disabled={!localSelection}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </>
  );
}
