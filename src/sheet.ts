// Sprite-sheet loading and animation data, adapted from the grem app's
// renderer. The sheet is a 4x4 grid on a magenta background that gets
// chroma-keyed to transparency at load time.

export interface Anim {
  row: number;
  start: number;
  frames: number;
  fps: number;
}

export const ANIMS: Record<string, Anim> = {
  idle: { row: 0, start: 0, frames: 4, fps: 4 },
  walk: { row: 1, start: 0, frames: 4, fps: 8 },
  run: { row: 2, start: 0, frames: 4, fps: 14 },
  sit: { row: 3, start: 0, frames: 1, fps: 1 },
  sleep: { row: 3, start: 1, frames: 1, fps: 1 },
  held: { row: 3, start: 2, frames: 1, fps: 1 },
  surprised: { row: 3, start: 3, frames: 1, fps: 1 },
};

interface CellAlign {
  cx: number; // horizontal offset of the body's center from the cell center
  bottomGap: number; // transparent px between the feet and the cell bottom
  scale: number; // per-cell size correction so the body stays a constant size
}

export interface Sheet {
  canvas: HTMLCanvasElement;
  cell: number;
  cols: number;
  align: CellAlign[];
}

export function loadSheet(src: string, cols: number, rows: number): Promise<Sheet> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error(`failed to load ${src}`));
    img.onload = () => {
      const off = document.createElement('canvas');
      off.width = img.width;
      off.height = img.height;
      const octx = off.getContext('2d')!;
      octx.drawImage(img, 0, 0);

      // Key out the background color (sampled from the top-left corner), plus
      // the darker magenta shades used for baked-in drop shadows.
      const data = octx.getImageData(0, 0, off.width, off.height);
      const px = data.data;
      if (px[3] > 0) {
        const br = px[0], bg = px[1], bb = px[2];
        const keyIsMagenta = br > 150 && bb > 150 && bg < 80;
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i], g = px[i + 1], b = px[i + 2];
          const dr = r - br, dg = g - bg, db = b - bb;
          if (dr * dr + dg * dg + db * db < 90 * 90) {
            px[i + 3] = 0;
          } else if (keyIsMagenta && r > 90 && b > 90 && g < Math.min(r, b) * 0.45) {
            px[i + 3] = 0;
          }
        }
        octx.putImageData(data, 0, 0);
      }

      const cell = Math.floor(off.width / cols);

      // Measure each cell's opaque bounding box so frames can be drawn with
      // feet anchored to the ground and the body horizontally centered.
      const align: CellAlign[] = [];
      const areas: number[] = [];
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          let minX = cell, maxX = -1, maxY = -1, area = 0;
          for (let y = 0; y < cell; y++) {
            for (let x = 0; x < cell; x++) {
              const gx = col * cell + x;
              const gy = row * cell + y;
              if (px[(gy * off.width + gx) * 4 + 3] > 40) {
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (y > maxY) maxY = y;
                area++;
              }
            }
          }
          areas[row * cols + col] = area;
          align[row * cols + col] =
            maxX < 0
              ? { cx: 0, bottomGap: 0, scale: 1 }
              : {
                  cx: (minX + maxX + 1) / 2 - cell / 2,
                  bottomGap: cell - (maxY + 1),
                  scale: 1,
                };
        }
      }

      // Cells are framed inconsistently (the walk row is drawn far more
      // zoomed-in than idle), which makes the gremlin change size between
      // poses. Opaque pixel area is a stable proxy for body size regardless
      // of limb position, so scale each cell toward the sheet's median area.
      const filled = areas.filter((a) => a > 0).sort((a, b) => a - b);
      if (filled.length) {
        const median = filled[Math.floor(filled.length / 2)];
        for (let i = 0; i < align.length; i++) {
          if (areas[i] > 0) {
            align[i].scale = Math.min(1.25, Math.max(0.6, Math.sqrt(median / areas[i])));
          }
        }
      }

      resolve({ canvas: off, cell, cols, align });
    };
    img.src = src;
  });
}

// Draws one animation frame into a square canvas, feet on the bottom edge.
export function drawPose(
  target: HTMLCanvasElement,
  sheet: Sheet,
  pose: string,
  t: number,
  facing: 1 | -1 = 1
): void {
  const anim = ANIMS[pose] ?? ANIMS.idle;
  const cellIdx =
    anim.row * sheet.cols + anim.start + (Math.floor(t * anim.fps) % anim.frames);
  const sx = (cellIdx % sheet.cols) * sheet.cell;
  const sy = Math.floor(cellIdx / sheet.cols) * sheet.cell;
  const align = sheet.align[cellIdx] ?? { cx: 0, bottomGap: 0, scale: 1 };

  const size = target.width;
  const drawSize = size * align.scale;
  const scale = drawSize / sheet.cell;
  const ctx = target.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size);
  if (facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(
    sheet.canvas,
    sx,
    sy,
    sheet.cell,
    sheet.cell,
    -drawSize / 2 - align.cx * scale,
    -drawSize + align.bottomGap * scale,
    drawSize,
    drawSize
  );
  ctx.restore();
}
