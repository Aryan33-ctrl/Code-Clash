import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Move, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

export const CROP_VIEW_SIZE = 260;
export const OUTPUT_AVATAR_SIZE = 256;

/**
 * Compute clamped pan offsets and draw dimensions so the image always covers the square frame.
 */
export function computeCropGeometry(naturalWidth, naturalHeight, zoom = 1, offsetX = 0, offsetY = 0) {
  if (!naturalWidth || !naturalHeight) {
    return {
      renderedW: CROP_VIEW_SIZE,
      renderedH: CROP_VIEW_SIZE,
      clampedX: 0,
      clampedY: 0,
      maxOffsetX: 0,
      maxOffsetY: 0,
    };
  }
  const baseScale = Math.max(CROP_VIEW_SIZE / naturalWidth, CROP_VIEW_SIZE / naturalHeight);
  const scale = baseScale * Math.max(1, zoom);
  const renderedW = naturalWidth * scale;
  const renderedH = naturalHeight * scale;
  const maxOffsetX = Math.max(0, (renderedW - CROP_VIEW_SIZE) / 2);
  const maxOffsetY = Math.max(0, (renderedH - CROP_VIEW_SIZE) / 2);

  return {
    renderedW,
    renderedH,
    clampedX: Math.min(maxOffsetX, Math.max(-maxOffsetX, offsetX)) || 0,
    clampedY: Math.min(maxOffsetY, Math.max(-maxOffsetY, offsetY)) || 0,
    maxOffsetX,
    maxOffsetY,
  };
}

export default function AvatarCropModal({ imageUrl, onCancel, onSave, busy = false }) {
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);

  const imgRef = useRef(null);
  const dragStartRef = useRef(null);

  useEffect(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setNaturalSize({ width: 0, height: 0 });
  }, [imageUrl]);

  useEffect(() => {
    if (!imageUrl) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape' && !busy) onCancel();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [imageUrl, busy, onCancel]);

  if (!imageUrl || typeof document === 'undefined') return null;

  const geo = computeCropGeometry(
    naturalSize.width,
    naturalSize.height,
    zoom,
    offset.x,
    offset.y
  );

  function handleImageLoad(e) {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    setNaturalSize({ width: naturalWidth, height: naturalHeight });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }

  function handlePointerDown(e) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startX: geo.clampedX,
      startY: geo.clampedY,
    };
  }

  function handlePointerMove(e) {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    const next = computeCropGeometry(
      naturalSize.width,
      naturalSize.height,
      zoom,
      dragStartRef.current.startX + dx,
      dragStartRef.current.startY + dy
    );
    setOffset({ x: next.clampedX, y: next.clampedY });
  }

  function handlePointerUp(e) {
    if (dragging) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
    }
    setDragging(false);
    dragStartRef.current = null;
  }

  function handleZoomChange(nextZoom) {
    const clampedZoom = Math.min(3, Math.max(1, Number(nextZoom.toFixed(2))));
    const next = computeCropGeometry(
      naturalSize.width,
      naturalSize.height,
      clampedZoom,
      geo.clampedX,
      geo.clampedY
    );
    setZoom(clampedZoom);
    setOffset({ x: next.clampedX, y: next.clampedY });
  }

  function handleResetFrame() {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }

  function handleConfirm() {
    const img = imgRef.current;
    if (!img || !naturalSize.width || !naturalSize.height) return;

    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_AVATAR_SIZE;
    canvas.height = OUTPUT_AVATAR_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const ratio = OUTPUT_AVATAR_SIZE / CROP_VIEW_SIZE;
    const drawW = geo.renderedW * ratio;
    const drawH = geo.renderedH * ratio;
    const dx = (OUTPUT_AVATAR_SIZE - drawW) / 2 + geo.clampedX * ratio;
    const dy = (OUTPUT_AVATAR_SIZE - drawH) / 2 + geo.clampedY * ratio;

    ctx.drawImage(img, dx, dy, drawW, drawH);

    const webp = canvas.toDataURL('image/webp', 0.85);
    const dataUrl = webp.startsWith('data:image/webp')
      ? webp
      : canvas.toDataURL('image/jpeg', 0.85);
    onSave(dataUrl);
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Frame your profile picture"
      onClick={() => !busy && onCancel()}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-cyan/35 bg-surface-50 p-5 shadow-[0_0_48px_rgba(0,240,255,0.18)]"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-hud text-sm font-bold uppercase tracking-widest text-white">
              Frame Profile Picture
            </h3>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-dim">
              <Move className="h-3 w-3 text-cyan" /> Drag image to position · Zoom to crop
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Cancel crop"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-surface-300 bg-surface-100 text-ink-muted transition hover:border-cyan/60 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Square Crop Viewport */}
        <div className="mt-4 flex justify-center">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: `${CROP_VIEW_SIZE}px`, height: `${CROP_VIEW_SIZE}px` }}
            className={`relative overflow-hidden rounded-xl border-2 border-cyan/75 bg-surface shadow-cyan-glow select-none touch-none ${
              dragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <img
              ref={imgRef}
              src={imageUrl}
              alt="Crop preview"
              draggable={false}
              onLoad={handleImageLoad}
              style={{
                width: `${geo.renderedW}px`,
                height: `${geo.renderedH}px`,
                maxWidth: 'none',
                transform: `translate(calc(-50% + ${geo.clampedX}px), calc(-50% + ${geo.clampedY}px))`,
              }}
              className="pointer-events-none absolute left-1/2 top-1/2 select-none"
            />

            {/* Subtle rule-of-thirds framing grid */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              <div className="border-b border-r border-white/15" />
              <div className="border-b border-r border-white/15" />
              <div className="border-b border-white/15" />
              <div className="border-b border-r border-white/15" />
              <div className="border-b border-r border-white/15" />
              <div className="border-b border-white/15" />
              <div className="border-r border-white/15" />
              <div className="border-r border-white/15" />
              <div />
            </div>
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            disabled={busy || zoom <= 1}
            onClick={() => handleZoomChange(zoom - 0.2)}
            aria-label="Zoom out"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-surface-300 bg-surface-100 text-ink-muted transition hover:border-cyan/50 hover:text-white disabled:opacity-40"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <input
            type="range"
            min="1"
            max="3"
            step="0.05"
            value={zoom}
            aria-label="Zoom level"
            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer accent-cyan"
          />
          <button
            type="button"
            disabled={busy || zoom >= 3}
            onClick={() => handleZoomChange(zoom + 0.2)}
            aria-label="Zoom in"
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-surface-300 bg-surface-100 text-ink-muted transition hover:border-cyan/50 hover:text-white disabled:opacity-40"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-right font-mono text-[11px] text-cyan">
            {zoom.toFixed(1)}x
          </span>
        </div>

        {/* Footer Actions */}
        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleResetFrame}
            className="inline-flex items-center gap-1 rounded-lg border border-surface-300 px-2.5 py-2 text-xs text-ink-muted transition hover:border-cyan/40 hover:text-white disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="btn-secondary py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy || !naturalSize.width}
              onClick={handleConfirm}
              className="btn-primary py-2 text-xs"
            >
              <Check className="h-3.5 w-3.5" />
              {busy ? 'Saving…' : 'Save DP'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
