export interface MapTransform {
  scale: number;
  tx: number;
  ty: number;
}

export interface SvgViewportSize {
  width: number;
  height: number;
}

export interface RectBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SvgBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface FitBoundsOptions {
  padding?: number;
  minScale?: number;
  maxScale?: number;
  minBoxSize?: number;
}

export const INITIAL_MAP_TRANSFORM: MapTransform = {
  scale: 1,
  tx: 0,
  ty: 0,
};

export function clampTransform(
  transform: MapTransform,
  size: SvgViewportSize,
  minScale = 1,
  maxScale = 10
): MapTransform {
  const scale = Math.min(maxScale, Math.max(minScale, transform.scale));
  const minTx = Math.min(0, size.width * (1 - scale));
  const minTy = Math.min(0, size.height * (1 - scale));
  const tx = Math.min(0, Math.max(minTx, transform.tx));
  const ty = Math.min(0, Math.max(minTy, transform.ty));

  return {
    scale: Number(scale.toFixed(4)),
    tx: Number(tx.toFixed(3)),
    ty: Number(ty.toFixed(3)),
  };
}

export function zoomAtPoint(
  current: MapTransform,
  nextScale: number,
  anchorSvgX: number,
  anchorSvgY: number,
  size: SvgViewportSize,
  minScale = 1,
  maxScale = 10
): MapTransform {
  const clampedScale = Math.min(maxScale, Math.max(minScale, nextScale));
  const mapX = (anchorSvgX - current.tx) / current.scale;
  const mapY = (anchorSvgY - current.ty) / current.scale;

  const tx = anchorSvgX - mapX * clampedScale;
  const ty = anchorSvgY - mapY * clampedScale;

  return clampTransform({ scale: clampedScale, tx, ty }, size, minScale, maxScale);
}

export function panByDelta(
  current: MapTransform,
  dxSvg: number,
  dySvg: number,
  size: SvgViewportSize,
  minScale = 1,
  maxScale = 10
): MapTransform {
  return clampTransform(
    {
      scale: current.scale,
      tx: current.tx + dxSvg,
      ty: current.ty + dySvg,
    },
    size,
    minScale,
    maxScale
  );
}

/**
 * Normalizes WheelEvent.deltaY across browsers and input devices:
 * - DOM_DELTA_PIXEL (0): pixels as-is
 * - DOM_DELTA_LINE  (1): Firefox / mouse wheel lines (~32px per line)
 * - DOM_DELTA_PAGE  (2): page scroll (~360px per page)
 */
export function normalizeWheelDeltaY(deltaY: number, deltaMode: number): number {
  if (!Number.isFinite(deltaY)) return 0;
  let px = deltaY;
  if (deltaMode === 1) {
    px = deltaY * 32;
  } else if (deltaMode === 2) {
    px = deltaY * 360;
  }
  // Clamp extreme trackpad/wheel spikes so a single gesture never teleports
  return Math.max(-240, Math.min(240, px));
}

/**
 * Computes a clamped MapTransform that centers and zooms cleanly onto a
 * target SVG bounding box with generous padding.
 */
export function computeFitBoundsTransform(
  bounds: SvgBounds,
  size: SvgViewportSize,
  options: FitBoundsOptions = {}
): MapTransform {
  const { padding = 48, minScale = 1, maxScale = 8, minBoxSize = 24 } = options;

  if (
    !Number.isFinite(bounds.minX) ||
    !Number.isFinite(bounds.minY) ||
    !Number.isFinite(bounds.maxX) ||
    !Number.isFinite(bounds.maxY)
  ) {
    return INITIAL_MAP_TRANSFORM;
  }

  const rawWidth = Math.max(0, bounds.maxX - bounds.minX);
  const rawHeight = Math.max(0, bounds.maxY - bounds.minY);
  const boxWidth = Math.max(minBoxSize, rawWidth);
  const boxHeight = Math.max(minBoxSize, rawHeight);

  const availW = Math.max(40, size.width - padding * 2);
  const availH = Math.max(40, size.height - padding * 2);

  const rawScale = Math.min(availW / boxWidth, availH / boxHeight);
  const scale = Math.min(maxScale, Math.max(minScale, rawScale));

  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;

  const tx = size.width / 2 - cx * scale;
  const ty = size.height / 2 - cy * scale;

  return clampTransform({ scale, tx, ty }, size, minScale, maxScale);
}

/**
 * Helper to build SvgBounds from a list of projected [x, y] points.
 */
export function boundsFromPoints(
  points: ReadonlyArray<readonly [number, number] | null | undefined>,
  margin = 0
): SvgBounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const pt of points) {
    if (!pt) continue;
    const [x, y] = pt;
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }

  if (!Number.isFinite(minX)) return null;
  return {
    minX: minX - margin,
    minY: minY - margin,
    maxX: maxX + margin,
    maxY: maxY + margin,
  };
}

/**
 * Converts client pixel coordinates to SVG viewBox coordinates accounting for
 * default SVG preserveAspectRatio="xMidYMid meet" letterboxing.
 */
export function clientToSvgPoint(
  clientX: number,
  clientY: number,
  rect: RectBounds,
  size: SvgViewportSize
): [number, number] {
  if (rect.width <= 0 || rect.height <= 0) {
    return [size.width / 2, size.height / 2];
  }
  const fitScale = Math.min(rect.width / size.width, rect.height / size.height);
  const renderedWidth = size.width * fitScale;
  const renderedHeight = size.height * fitScale;
  const offsetX = (rect.width - renderedWidth) / 2;
  const offsetY = (rect.height - renderedHeight) / 2;

  const svgX = (clientX - rect.left - offsetX) / fitScale;
  const svgY = (clientY - rect.top - offsetY) / fitScale;
  return [svgX, svgY];
}

/**
 * Converts client pixel coordinates into the untransformed base map coordinate
 * space (for accurate d3-geo projection.invert while zoomed/panned).
 */
export function screenToMapPoint(
  clientX: number,
  clientY: number,
  rect: RectBounds,
  size: SvgViewportSize,
  transform: MapTransform
): [number, number] {
  const [svgX, svgY] = clientToSvgPoint(clientX, clientY, rect, size);
  const mapX = (svgX - transform.tx) / transform.scale;
  const mapY = (svgY - transform.ty) / transform.scale;
  return [mapX, mapY];
}

export function clientDeltaToSvgDelta(
  dxPx: number,
  dyPx: number,
  rect: Pick<RectBounds, 'width' | 'height'>,
  size: SvgViewportSize
): [number, number] {
  if (rect.width <= 0 || rect.height <= 0) return [0, 0];
  const fitScale = Math.min(rect.width / size.width, rect.height / size.height);
  return [dxPx / fitScale, dyPx / fitScale];
}

export function isClickWithinDragThreshold(
  dxPx: number,
  dyPx: number,
  thresholdPx = 6
): boolean {
  return Math.hypot(dxPx, dyPx) <= thresholdPx;
}
