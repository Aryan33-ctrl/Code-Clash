import { describe, expect, it } from 'vitest';
import { CROP_VIEW_SIZE, computeCropGeometry } from './AvatarCropModal';

describe('AvatarCropModal geometry', () => {
  it('scales landscape images to cover the square crop frame and clamps pan offsets', () => {
    const geo = computeCropGeometry(1000, 500, 1, 999, -999);

    expect(geo.renderedH).toBe(CROP_VIEW_SIZE);
    expect(geo.renderedW).toBe(CROP_VIEW_SIZE * 2);
    expect(geo.maxOffsetX).toBe(CROP_VIEW_SIZE / 2);
    expect(geo.maxOffsetY).toBe(0);
    expect(geo.clampedX).toBe(CROP_VIEW_SIZE / 2);
    expect(geo.clampedY).toBe(0);
  });

  it('expands pan range proportionally when zoomed in', () => {
    const geo = computeCropGeometry(800, 800, 2, -200, 200);

    expect(geo.renderedW).toBe(CROP_VIEW_SIZE * 2);
    expect(geo.renderedH).toBe(CROP_VIEW_SIZE * 2);
    expect(geo.maxOffsetX).toBe(CROP_VIEW_SIZE / 2);
    expect(geo.clampedX).toBe(-CROP_VIEW_SIZE / 2);
    expect(geo.clampedY).toBe(CROP_VIEW_SIZE / 2);
  });
});
