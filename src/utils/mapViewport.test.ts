import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_MAP_TRANSFORM,
  boundsFromPoints,
  clampTransform,
  clientDeltaToSvgDelta,
  clientToSvgPoint,
  computeFitBoundsTransform,
  isClickWithinDragThreshold,
  normalizeWheelDeltaY,
  panByDelta,
  screenToMapPoint,
  zoomAtPoint,
} from './mapViewport';

const SIZE = { width: 860, height: 440 };

test('clampTransform keeps scale in bounds and prevents panning past map edges', () => {
  const base = clampTransform({ scale: 0.5, tx: 100, ty: -50 }, SIZE);
  assert.deepEqual(base, { scale: 1, tx: 0, ty: 0 });

  const zoomed = clampTransform({ scale: 4, tx: 200, ty: -9999 }, SIZE, 1, 8);
  assert.equal(zoomed.scale, 4);
  assert.equal(zoomed.tx, 0);
  assert.equal(zoomed.ty, 440 * (1 - 4));

  const capped = clampTransform({ scale: 20, tx: 0, ty: 0 }, SIZE, 1, 8);
  assert.equal(capped.scale, 8);
});

test('zoomAtPoint keeps the map point under the cursor fixed during zoom', () => {
  const anchorX = 320;
  const anchorY = 180;
  const after = zoomAtPoint(INITIAL_MAP_TRANSFORM, 2.5, anchorX, anchorY, SIZE);

  // Map point under anchor before zoom was (320, 180)
  // After zoom, that same map point should project back to (320, 180)
  const projectedX = anchorX * after.scale + after.tx;
  const projectedY = anchorY * after.scale + after.ty;
  assert.ok(Math.abs(projectedX - anchorX) < 0.05);
  assert.ok(Math.abs(projectedY - anchorY) < 0.05);
});

test('panByDelta shifts translation and clamps cleanly', () => {
  const zoomed = zoomAtPoint(INITIAL_MAP_TRANSFORM, 2, 430, 220, SIZE);
  const panned = panByDelta(zoomed, -120, 80, SIZE);
  assert.equal(panned.tx, zoomed.tx - 120);
  assert.equal(panned.ty, zoomed.ty + 80);

  const overPanned = panByDelta(zoomed, 5000, 5000, SIZE);
  assert.equal(overPanned.tx, 0);
  assert.equal(overPanned.ty, 0);
});

test('normalizeWheelDeltaY normalizes line and page scroll modes consistently', () => {
  assert.equal(normalizeWheelDeltaY(-100, 0), -100);
  assert.equal(normalizeWheelDeltaY(-3, 1), -96);
  assert.equal(normalizeWheelDeltaY(1, 2), 240);
  assert.equal(normalizeWheelDeltaY(9999, 0), 240);
  assert.equal(normalizeWheelDeltaY(Number.NaN, 0), 0);
});

test('computeFitBoundsTransform centers and zooms cleanly onto a target bounding box', () => {
  const bounds = { minX: 400, minY: 180, maxX: 460, maxY: 220 };
  const fitted = computeFitBoundsTransform(bounds, SIZE, { padding: 40, maxScale: 6 });

  assert.ok(fitted.scale > 4 && fitted.scale <= 6);
  const centerX = 430 * fitted.scale + fitted.tx;
  const centerY = 200 * fitted.scale + fitted.ty;
  assert.ok(Math.abs(centerX - SIZE.width / 2) < 1);
  assert.ok(Math.abs(centerY - SIZE.height / 2) < 1);
});

test('computeFitBoundsTransform respects maxScale for point-sized microstates', () => {
  const tiny = { minX: 510, minY: 240, maxX: 510, maxY: 240 };
  const fitted = computeFitBoundsTransform(tiny, SIZE, {
    padding: 50,
    maxScale: 5.5,
    minBoxSize: 20,
  });
  assert.equal(fitted.scale, 5.5);
});

test('boundsFromPoints computes inclusive bounding box with optional margin', () => {
  assert.equal(boundsFromPoints([null, undefined]), null);
  const b = boundsFromPoints(
    [
      [100, 200],
      [300, 120],
      null,
    ],
    10
  );
  assert.deepEqual(b, { minX: 90, minY: 110, maxX: 310, maxY: 210 });
});

test('screenToMapPoint accounts for letterboxing and zoom/pan transform', () => {
  // Container is wider than 860:440 aspect ratio (1000 x 440 => fitScale=1, offsetX=70)
  const rect = { left: 100, top: 50, width: 1000, height: 440 };
  const [svgX, svgY] = clientToSvgPoint(100 + 70 + 430, 50 + 220, rect, SIZE);
  assert.ok(Math.abs(svgX - 430) < 0.01);
  assert.ok(Math.abs(svgY - 220) < 0.01);

  const transform = zoomAtPoint(INITIAL_MAP_TRANSFORM, 4, 200, 100, SIZE);
  // Clicking the same anchor screen position should recover base map point (200, 100)
  const [mapX, mapY] = screenToMapPoint(
    100 + 70 + 200,
    50 + 100,
    rect,
    SIZE,
    transform
  );
  assert.ok(Math.abs(mapX - 200) < 0.05);
  assert.ok(Math.abs(mapY - 100) < 0.05);
});

test('clientDeltaToSvgDelta scales drag delta accurately', () => {
  const [dx, dy] = clientDeltaToSvgDelta(43, 22, { width: 430, height: 220 }, SIZE);
  assert.equal(dx, 86);
  assert.equal(dy, 44);
});

test('isClickWithinDragThreshold distinguishes taps from pan drags', () => {
  assert.equal(isClickWithinDragThreshold(2, 3), true);
  assert.equal(isClickWithinDragThreshold(10, 0), false);
});
