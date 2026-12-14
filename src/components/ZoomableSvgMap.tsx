import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { Lang } from '../data/i18n';
import {
  INITIAL_MAP_TRANSFORM,
  MapTransform,
  SvgBounds,
  clientDeltaToSvgDelta,
  clientToSvgPoint,
  computeFitBoundsTransform,
  isClickWithinDragThreshold,
  normalizeWheelDeltaY,
  panByDelta,
  screenToMapPoint,
  zoomAtPoint,
} from '../utils/mapViewport';

export interface ZoomableMapRenderContext {
  scale: number;
  isZoomed: boolean;
  shouldSuppressClick: () => boolean;
}

interface ZoomableSvgMapProps {
  width: number;
  height: number;
  svgClassName?: string;
  ariaLabel: string;
  lang: Lang;
  minScale?: number;
  maxScale?: number;
  resetKey?: string | number;
  /** Optional SVG bounding box to auto-zoom onto (e.g. revealed result or selected country) */
  focusBounds?: SvgBounds | null;
  /** Change this key whenever focusBounds should trigger an automatic smooth zoom */
  focusKey?: string | number | null;
  focusPadding?: number;
  focusMaxScale?: number;
  focusMinBoxSize?: number;
  focusLabel?: string;
  enableDoubleClickZoom?: boolean;
  cursorClass?: string;
  testId?: string;
  onMapClick?: (mapX: number, mapY: number) => void;
  children: (ctx: ZoomableMapRenderContext) => React.ReactNode;
}

const ANIM_DURATION_MS = 260;

export const ZoomableSvgMap: React.FC<ZoomableSvgMapProps> = ({
  width,
  height,
  svgClassName = 'h-[300px] w-full sm:h-[410px]',
  ariaLabel,
  lang,
  minScale = 1,
  maxScale = 12,
  resetKey,
  focusBounds = null,
  focusKey = null,
  focusPadding = 52,
  focusMaxScale = 6.5,
  focusMinBoxSize = 28,
  focusLabel,
  enableDoubleClickZoom = true,
  cursorClass,
  testId,
  onMapClick,
  children,
}) => {
  const [transform, setTransform] = useState<MapTransform>(INITIAL_MAP_TRANSFORM);
  const [isDragging, setIsDragging] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const transformRef = useRef<MapTransform>(INITIAL_MAP_TRANSFORM);
  transformRef.current = transform;

  const focusBoundsRef = useRef<SvgBounds | null>(focusBounds);
  focusBoundsRef.current = focusBounds;

  const animRafRef = useRef<number | null>(null);
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOriginRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const suppressClickUntilRef = useRef<number>(0);
  const pinchStateRef = useRef<{ dist: number; midX: number; midY: number } | null>(null);

  const size = { width, height };

  const stopAnimation = useCallback(() => {
    if (animRafRef.current !== null) {
      window.cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  }, []);

  const animateToTransform = useCallback(
    (target: MapTransform) => {
      stopAnimation();
      const start = transformRef.current;

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      const delta =
        Math.abs(target.scale - start.scale) +
        Math.abs(target.tx - start.tx) +
        Math.abs(target.ty - start.ty);

      if (prefersReducedMotion || delta < 0.01) {
        setTransform(target);
        return;
      }

      const startTime = performance.now();
      const step = (now: number) => {
        const rawT = Math.min(1, (now - startTime) / ANIM_DURATION_MS);
        const eased = 1 - Math.pow(1 - rawT, 3);
        const next: MapTransform = {
          scale: Number((start.scale + (target.scale - start.scale) * eased).toFixed(4)),
          tx: Number((start.tx + (target.tx - start.tx) * eased).toFixed(3)),
          ty: Number((start.ty + (target.ty - start.ty) * eased).toFixed(3)),
        };
        setTransform(next);
        if (rawT < 1) {
          animRafRef.current = window.requestAnimationFrame(step);
        } else {
          animRafRef.current = null;
          setTransform(target);
        }
      };

      animRafRef.current = window.requestAnimationFrame(step);
    },
    [stopAnimation]
  );

  useEffect(() => stopAnimation, [stopAnimation]);

  // Reset viewport when switching rounds, seeds, or regions
  useEffect(() => {
    stopAnimation();
    transformRef.current = INITIAL_MAP_TRANSFORM;
    setTransform(INITIAL_MAP_TRANSFORM);
    setIsDragging(false);
    pointersRef.current.clear();
    dragOriginRef.current = null;
    pinchStateRef.current = null;
  }, [resetKey, stopAnimation]);

  // Smoothly zoom onto focusBounds whenever focusKey changes (e.g. result revealed)
  useEffect(() => {
    if (focusKey === null || focusKey === undefined || !focusBoundsRef.current) return;
    const target = computeFitBoundsTransform(focusBoundsRef.current, { width, height }, {
      padding: focusPadding,
      minScale,
      maxScale: Math.min(maxScale, focusMaxScale),
      minBoxSize: focusMinBoxSize,
    });
    animateToTransform(target);
  }, [
    focusKey,
    width,
    height,
    focusPadding,
    focusMaxScale,
    focusMinBoxSize,
    minScale,
    maxScale,
    animateToTransform,
  ]);

  // Ensure pointers released outside the SVG never stay orphaned in pointersRef
  useEffect(() => {
    const cleanupPointer = (e: PointerEvent) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) {
        pinchStateRef.current = null;
      }
      if (pointersRef.current.size === 0) {
        dragOriginRef.current = null;
        setIsDragging(false);
      }
    };
    window.addEventListener('pointerup', cleanupPointer);
    window.addEventListener('pointercancel', cleanupPointer);
    return () => {
      window.removeEventListener('pointerup', cleanupPointer);
      window.removeEventListener('pointercancel', cleanupPointer);
    };
  }, []);

  // Attach non-passive wheel listener so scrolling zooms the map instead of scrolling the page
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAnimation();
      const rect = svgEl.getBoundingClientRect();
      const [anchorX, anchorY] = clientToSvgPoint(e.clientX, e.clientY, rect, {
        width,
        height,
      });
      const normalizedDeltaY = normalizeWheelDeltaY(e.deltaY, e.deltaMode);
      const zoomFactor = Math.exp(-normalizedDeltaY * 0.0024);
      setTransform((curr) =>
        zoomAtPoint(
          curr,
          curr.scale * zoomFactor,
          anchorX,
          anchorY,
          { width, height },
          minScale,
          maxScale
        )
      );
    };

    svgEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => svgEl.removeEventListener('wheel', handleWheel);
  }, [width, height, minScale, maxScale, stopAnimation]);

  const handleZoomStep = useCallback(
    (factor: number) => {
      const next = zoomAtPoint(
        transformRef.current,
        transformRef.current.scale * factor,
        width / 2,
        height / 2,
        { width, height },
        minScale,
        maxScale
      );
      animateToTransform(next);
    },
    [width, height, minScale, maxScale, animateToTransform]
  );

  const handleReset = useCallback(() => {
    animateToTransform(INITIAL_MAP_TRANSFORM);
  }, [animateToTransform]);

  const handleFocusResult = useCallback(() => {
    if (!focusBoundsRef.current) return;
    const target = computeFitBoundsTransform(focusBoundsRef.current, { width, height }, {
      padding: focusPadding,
      minScale,
      maxScale: Math.min(maxScale, focusMaxScale),
      minBoxSize: focusMinBoxSize,
    });
    animateToTransform(target);
  }, [
    width,
    height,
    focusPadding,
    focusMaxScale,
    focusMinBoxSize,
    minScale,
    maxScale,
    animateToTransform,
  ]);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const svgEl = svgRef.current;
    if (!svgEl) return;

    stopAnimation();

    if (e.pointerType === 'mouse') {
      pointersRef.current.clear();
      pinchStateRef.current = null;
    }

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      dragOriginRef.current = { x: e.clientX, y: e.clientY, moved: false };
      pinchStateRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStateRef.current = {
        dist: Math.max(1, dist),
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
      };
      suppressClickUntilRef.current = Date.now() + 250;
      setIsDragging(true);
      try {
        svgEl.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic events without active pointer capture support
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svgEl = svgRef.current;
    if (!svgEl || !pointersRef.current.has(e.pointerId)) return;

    const prev = pointersRef.current.get(e.pointerId)!;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const rect = svgEl.getBoundingClientRect();

    // Two-finger pinch-to-zoom & pan
    if (pointersRef.current.size === 2 && pinchStateRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.max(1, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const factor = dist / pinchStateRef.current.dist;
      const [anchorX, anchorY] = clientToSvgPoint(midX, midY, rect, size);
      const [panDx, panDy] = clientDeltaToSvgDelta(
        midX - pinchStateRef.current.midX,
        midY - pinchStateRef.current.midY,
        rect,
        size
      );

      setTransform((curr) => {
        const zoomed = zoomAtPoint(
          curr,
          curr.scale * factor,
          anchorX,
          anchorY,
          size,
          minScale,
          maxScale
        );
        return panByDelta(zoomed, panDx, panDy, size, minScale, maxScale);
      });

      pinchStateRef.current = { dist, midX, midY };
      suppressClickUntilRef.current = Date.now() + 250;
      return;
    }

    // Single-pointer drag pan (when zoomed in)
    if (pointersRef.current.size === 1 && dragOriginRef.current) {
      const totalDx = e.clientX - dragOriginRef.current.x;
      const totalDy = e.clientY - dragOriginRef.current.y;

      if (
        !dragOriginRef.current.moved &&
        !isClickWithinDragThreshold(totalDx, totalDy, 6)
      ) {
        dragOriginRef.current.moved = true;
        if (transformRef.current.scale > 1.001) {
          setIsDragging(true);
          suppressClickUntilRef.current = Date.now() + 250;
          try {
            svgEl.setPointerCapture(e.pointerId);
          } catch {
            // Ignore synthetic events without active pointer capture support
          }
        }
      }

      if (dragOriginRef.current.moved && transformRef.current.scale > 1.001) {
        const [dxSvg, dySvg] = clientDeltaToSvgDelta(
          e.clientX - prev.x,
          e.clientY - prev.y,
          rect,
          size
        );
        setTransform((curr) => panByDelta(curr, dxSvg, dySvg, size, minScale, maxScale));
        suppressClickUntilRef.current = Date.now() + 250;
      }
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<SVGSVGElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStateRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      if (dragOriginRef.current?.moved && transformRef.current.scale > 1.001) {
        suppressClickUntilRef.current = Date.now() + 200;
      }
      dragOriginRef.current = null;
      setIsDragging(false);
    }
    try {
      svgRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer was not captured
    }
  };

  const shouldSuppressClick = useCallback(() => {
    return Date.now() < suppressClickUntilRef.current;
  }, []);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onMapClick || shouldSuppressClick() || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const [mapX, mapY] = screenToMapPoint(
      e.clientX,
      e.clientY,
      rect,
      size,
      transformRef.current
    );
    onMapClick(mapX, mapY);
  };

  const handleDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!enableDoubleClickZoom || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const [anchorX, anchorY] = clientToSvgPoint(e.clientX, e.clientY, rect, size);
    const next = zoomAtPoint(
      transformRef.current,
      transformRef.current.scale * 1.85,
      anchorX,
      anchorY,
      size,
      minScale,
      maxScale
    );
    animateToTransform(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      handleZoomStep(1.55);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      handleZoomStep(1 / 1.55);
    } else if (e.key === '0') {
      e.preventDefault();
      handleReset();
    }
  };

  const isZoomed = transform.scale > 1.01;
  const resolvedCursor = isDragging
    ? 'cursor-grabbing'
    : cursorClass
      ? cursorClass
      : isZoomed
        ? 'cursor-grab'
        : 'cursor-default';

  return (
    <div
      className="relative select-none outline-none"
      data-testid={testId}
      data-zoom={transform.scale.toFixed(2)}
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onClick={handleSvgClick}
        onDoubleClick={handleDoubleClick}
        className={`${svgClassName} block touch-none ${resolvedCursor}`}
        role="img"
        aria-label={ariaLabel}
      >
        <g transform={`translate(${transform.tx} ${transform.ty}) scale(${transform.scale})`}>
          {children({
            scale: transform.scale,
            isZoomed,
            shouldSuppressClick,
          })}
        </g>
      </svg>

      {/* Floating Zoom Controls */}
      <div
        className="absolute right-3 top-3 z-10 flex flex-col items-end gap-1.5"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col overflow-hidden rounded-lg border border-[#CBD5E1] bg-white/95 shadow-sm backdrop-blur-xs dark:border-[#334155] dark:bg-[#111B2E]/95">
          <button
            type="button"
            onClick={() => handleZoomStep(1.6)}
            disabled={transform.scale >= maxScale - 0.01}
            aria-label={lang === 'nl' ? 'Inzoomen' : 'Zoom in'}
            title={lang === 'nl' ? 'Inzoomen (+)' : 'Zoom in (+)'}
            className="flex h-11 w-11 items-center justify-center border-b border-[#E2E8F0] text-[#0F1B2D] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9 dark:border-[#243247] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomStep(1 / 1.6)}
            disabled={!isZoomed}
            aria-label={lang === 'nl' ? 'Uitzoomen' : 'Zoom out'}
            title={lang === 'nl' ? 'Uitzoomen (-)' : 'Zoom out (-)'}
            className="flex h-11 w-11 items-center justify-center border-b border-[#E2E8F0] text-[#0F1B2D] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9 dark:border-[#243247] dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          {focusBounds && (
            <button
              type="button"
              onClick={handleFocusResult}
              aria-label={
                focusLabel ??
                (lang === 'nl' ? 'Zoom in op resultaat' : 'Zoom to result')
              }
              title={
                focusLabel ??
                (lang === 'nl' ? 'Zoom in op resultaat' : 'Zoom to result')
              }
              className="flex h-11 w-11 items-center justify-center border-b border-[#E2E8F0] text-[#003082] transition-colors hover:bg-[#EEF3FA] sm:h-9 sm:w-9 dark:border-[#243247] dark:text-[#93C5FD] dark:hover:bg-[#1E293B]"
            >
              <Crosshair className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            disabled={!isZoomed}
            aria-label={lang === 'nl' ? 'Hele kaart tonen' : 'Reset zoom'}
            title={lang === 'nl' ? 'Hele kaart tonen (0)' : 'Reset zoom (0)'}
            className="flex h-11 w-11 items-center justify-center text-[#0F1B2D] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9 dark:text-[#E2E8F0] dark:hover:bg-[#1E293B]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {isZoomed && (
          <span className="rounded-md border border-[#CBD5E1] bg-white/95 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#003082] shadow-xs tabular-nums dark:border-[#334155] dark:bg-[#111B2E]/95 dark:text-[#93C5FD]">
            {transform.scale.toFixed(1)}×
          </span>
        )}
      </div>
    </div>
  );
};
