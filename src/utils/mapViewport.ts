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
