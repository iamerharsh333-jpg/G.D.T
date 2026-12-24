/**
 * Lightweight procedural HTML5 Canvas architectural facade textures for CesiumJS.
 * Cached once per category (~130 KB total) for 60 FPS performance on 8 GB RAM.
 */
import * as Cesium from 'cesium';

export type FacadeStyle = 'office' | 'residential' | 'industrial' | 'retail' | 'institutional';

const textureCache = new Map<string, HTMLCanvasElement>();

function buildFacadeCanvas(style: FacadeStyle, litMode: boolean): HTMLCanvasElement {
  const key = `${style}-${litMode ? 'lit' : 'day'}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const palettes: Record<
    FacadeStyle,
    { wall: string; spandrel: string; glass: string; litA: string; litB: string }
  > = {
    office: {
      wall: '#152033',
      spandrel: '#0c1422',
      glass: '#1e324d',
      litA: '#38bdf8',
      litB: '#fde68a',
    },
    residential: {
      wall: '#3d4554',
      spandrel: '#272d38',
      glass: '#202b3c',
      litA: '#fbbf24',
      litB: '#fed7aa',
    },
    industrial: {
      wall: '#2b3544',
      spandrel: '#1b222d',
      glass: '#334155',
      litA: '#94a3b8',
      litB: '#38bdf8',
    },
    retail: {
      wall: '#332f38',
      spandrel: '#1e1b24',
      glass: '#2e3a4d',
      litA: '#f59e0b',
      litB: '#7dd3fc',
    },
    institutional: {
      wall: '#2c3648',
      spandrel: '#1b2331',
      glass: '#24344d',
      litA: '#93c5fd',
      litB: '#fde68a',
    },
  };

  const p = palettes[style];
  ctx.fillStyle = p.wall;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const floors = 12;
  const cols = 8;
  const floorH = canvas.height / floors;
  const colW = canvas.width / cols;

  // Deterministic pseudo-random for consistent window lighting
  let seed = style.charCodeAt(0) * 137 + (litMode ? 53 : 11);
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  for (let f = 0; f < floors; f++) {
    const y = f * floorH;
    // Horizontal floor slab / spandrel
    ctx.fillStyle = p.spandrel;
    ctx.fillRect(0, y, canvas.width, 3);

    for (let c = 0; c < cols; c++) {
      const x = c * colW + 2;
      const w = colW - 4;
      const h = floorH - 7;
      const r = rand();

      if (litMode && r > 0.66) {
        ctx.fillStyle = r > 0.84 ? p.litB : p.litA;
        ctx.globalAlpha = 0.72 + (r - 0.66) * 0.6;
      } else if (!litMode && r > 0.78) {
        ctx.fillStyle = '#475569';
        ctx.globalAlpha = 0.55;
      } else {
        ctx.fillStyle = p.glass;
        ctx.globalAlpha = 0.9;
      }
      ctx.fillRect(x, y + 4, w, h);
    }
  }
  ctx.globalAlpha = 1.0;

  textureCache.set(key, canvas);
  return canvas;
}

export function getFacadeStyle(bldType: string): FacadeStyle {
  const t = bldType.toLowerCase();
  if (t.includes('office') || t.includes('commercial') || t.includes('tower')) return 'office';
  if (t.includes('industrial') || t.includes('warehouse')) return 'industrial';
  if (t.includes('retail') || t.includes('mall') || t.includes('shop')) return 'retail';
  if (t.includes('hospital') || t.includes('school') || t.includes('college') || t.includes('education')) {
    return 'institutional';
  }
  return 'residential';
}

export function createBuildingFacadeMaterial(
  bldType: string,
  heightMeters: number,
  litMode: boolean
): Cesium.ImageMaterialProperty {
  const style = getFacadeStyle(bldType);
  const canvas = buildFacadeCanvas(style, litMode);
  const repeatY = Math.max(1, Math.min(6, Math.round(heightMeters / 16)));
  return new Cesium.ImageMaterialProperty({
    image: canvas,
    repeat: new Cesium.Cartesian2(2, repeatY),
    transparent: false,
  });
}
