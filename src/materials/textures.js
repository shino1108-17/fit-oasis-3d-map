import * as THREE from 'three';

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function finalizeTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 16;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function mulberry32(seed) {
  let a = seed | 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 1. 2K 45度斜め貼りトラバーチン石目磁器タイル（写真1・写真3）
 *    1枚ごとに微細な色味・石脈・艶ムラ（roughness）を持たせ、通路の照明反射を実写再現
 */
export function createDiagonalTileMaps() {
  const size = 1536;
  const diffCanvas = makeCanvas(size, size);
  const roughCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);

  const dCtx = diffCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rand = mulberry32(101);

  // 目地ベース
  dCtx.fillStyle = '#8d7f6d';
  dCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e5e5e5';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#181818';
  bCtx.fillRect(0, 0, size, size);

  const diag = size / 4; // 384px
  const tileSide = diag / Math.SQRT2;
  const grout = 5;

  const drawTile = (cx, cy, seedOffset) => {
    const tRand = mulberry32(seedOffset);
    const v = (tRand() - 0.5) * 16;
    const baseR = Math.round(188 + v);
    const baseG = Math.round(173 + v * 0.92);
    const baseB = Math.round(151 + v * 0.82);

    const drawInDiamond = (ctx, fn) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      const half = tileSide / 2 - grout / 2;
      ctx.beginPath();
      ctx.rect(-half, -half, half * 2, half * 2);
      ctx.clip();
      fn(ctx, half);
      ctx.restore();
    };

    drawInDiamond(dCtx, (ctx, half) => {
      // タイルの微妙な方向性グラデーション
      const g = ctx.createLinearGradient(-half, -half, half, half);
      g.addColorStop(0, `rgb(${baseR + 5},${baseG + 4},${baseB + 3})`);
      g.addColorStop(1, `rgb(${baseR - 5},${baseG - 5},${baseB - 4})`);
      ctx.fillStyle = g;
      ctx.fillRect(-half, -half, half * 2, half * 2);

      // 天然石トラバーチンの雲状模様
      for (let i = 0; i < 24; i++) {
        const px = (tRand() - 0.5) * half * 2;
        const py = (tRand() - 0.5) * half * 2;
        const rad = 24 + tRand() * 75;
        const shade = tRand() > 0.48 ? 'rgba(232,222,206,0.13)' : 'rgba(134,118,98,0.11)';
        const rg = ctx.createRadialGradient(px, py, 2, px, py, rad);
        rg.addColorStop(0, shade);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(-half, -half, half * 2, half * 2);
      }

      // 繊細な鉱物ベイン（石脈）
      ctx.strokeStyle = 'rgba(136,120,100,0.15)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        const sy = (tRand() - 0.5) * half * 2;
        ctx.moveTo(-half, sy);
        ctx.bezierCurveTo(
          -half * 0.35, sy + (tRand() - 0.5) * 40,
          half * 0.35, sy + (tRand() - 0.5) * 40,
          half, sy + (tRand() - 0.5) * 24
        );
        ctx.stroke();
      }

      // タイル縁の極薄ベベル陰影
      ctx.strokeStyle = 'rgba(255,250,242,0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-half + 1, -half + 1, half * 2 - 2, half * 2 - 2);
    });

    drawInDiamond(rCtx, (ctx, half) => {
      // サテン磨き磁器タイル：中心がやや滑らか、ランダムな微細ムラあり (roughness 0.24〜0.38)
      const rv = Math.round(62 + tRand() * 28);
      ctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      ctx.fillRect(-half, -half, half * 2, half * 2);
      for (let i = 0; i < 10; i++) {
        const px = (tRand() - 0.5) * half * 2;
        const py = (tRand() - 0.5) * half * 2;
        const dr = 30 + tRand() * 60;
        const rg = ctx.createRadialGradient(px, py, 4, px, py, dr);
        const shade = tRand() > 0.5 ? 'rgba(42,42,42,0.22)' : 'rgba(128,128,128,0.18)';
        rg.addColorStop(0, shade);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(-half, -half, half * 2, half * 2);
      }
    });

    drawInDiamond(bCtx, (ctx, half) => {
      ctx.fillStyle = '#ececec';
      ctx.fillRect(-half, -half, half * 2, half * 2);
      // タイル端のわずかな面取り
      ctx.strokeStyle = '#9a9a9a';
      ctx.lineWidth = 3;
      ctx.strokeRect(-half + 1.5, -half + 1.5, half * 2 - 3, half * 2 - 3);
    });
  };

  for (let gy = -1; gy <= 8; gy++) {
    for (let gx = -1; gx <= 4; gx++) {
      const cx = gx * diag + (gy % 2 === 0 ? 0 : diag / 2);
      const cy = gy * (diag / 2);
      const mX = ((gx % 4) + 4) % 4;
      const mY = ((gy % 8) + 8) % 8;
      drawTile(cx, cy, 500 + mX * 31 + mY * 131);
    }
  }

  // 微細グレイン
  dCtx.fillStyle = 'rgba(0,0,0,0.014)';
  for (let i = 0; i < 6000; i++) {
    dCtx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  return {
    map: finalizeTexture(diffCanvas, 1, 1, true),
    roughnessMap: finalizeTexture(roughCanvas, 1, 1, false),
    bumpMap: finalizeTexture(bumpCanvas, 1, 1, false),
  };
}

/**
 * 2. 写真4の実写カーペットを徹底再現した高精細モジュラーカーペット（1536×1536）
 *    - burgundy（左・中央客席）: 深いワインレッド帯 × 繊細な有機植物渦模様チャコール＆トープ帯
 *    - terracotta（東側客席）: 写真4手前右そのままの細かい織目テラコッタ＆スレート杢調ストライプ
 */
export function createCarpetMaps(variant = 'burgundy') {
  const size = 1536;
  const diffCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);
  const roughCanvas = makeCanvas(size, size);
  const ctx = diffCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const rand = mulberry32(variant === 'burgundy' ? 211 : 317);

  const cells = 6; // 6x6 タイルで単調な市松模様を完全に解消
  const step = size / cells;

  // 写真4左〜中央：横帯状にワインレッドの帯とチャコール渦模様帯が流れるモダンレイアウト
  const burgundyGrid = [
    ['wine',  'wine',  'wine',  'swirl', 'wine',  'wine'],
    ['swirl', 'swirl', 'taupe', 'swirl', 'swirl', 'taupe'],
    ['wine',  'wine',  'wine',  'wine',  'swirl', 'wine'],
    ['wine',  'swirl', 'wine',  'wine',  'wine',  'wine'],
    ['taupe', 'swirl', 'swirl', 'taupe', 'swirl', 'swirl'],
    ['wine',  'wine',  'swirl', 'wine',  'wine',  'wine'],
  ];

  // 写真4手前右：落ち着いたテラコッタ・温灰・ダークスレートが繊細に溶け合う杢調ストライプ織
  const terracottaGrid = [
    ['heather-terra', 'heather-slate', 'heather-warm',  'heather-terra', 'heather-slate', 'heather-wine'],
    ['heather-slate', 'heather-warm',  'heather-terra', 'heather-slate', 'heather-warm',  'heather-slate'],
    ['heather-warm',  'heather-terra', 'heather-slate', 'heather-wine',  'heather-terra', 'heather-warm'],
    ['heather-terra', 'heather-slate', 'heather-warm',  'heather-terra', 'heather-slate', 'heather-terra'],
    ['heather-slate', 'heather-wine',  'heather-terra', 'heather-warm',  'heather-slate', 'heather-warm'],
    ['heather-warm',  'heather-terra', 'heather-slate', 'heather-slate', 'heather-terra', 'heather-slate'],
  ];

  const grid = variant === 'burgundy' ? burgundyGrid : terracottaGrid;

  rCtx.fillStyle = '#eaeaea';
  rCtx.fillRect(0, 0, size, size);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const x = c * step;
      const y = r * step;
      const type = grid[r][c];
      const cellRand = mulberry32(800 + r * 37 + c * 101 + (variant === 'burgundy' ? 0 : 999));

      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, step, step);
      ctx.clip();

      if (type === 'wine') {
        ctx.fillStyle = '#471020';
        ctx.fillRect(x, y, step, step);
        // 細かいループパイル織り筋
        for (let i = 0; i < step; i += 3) {
          const shade = i % 6 === 0 ? 'rgba(98,26,46,0.34)' : 'rgba(32,5,14,0.36)';
          ctx.fillStyle = shade;
          ctx.fillRect(x, y + i, step, 1.6);
        }
        // 繊細な杢（もく）糸の点描
        for (let k = 0; k < 240; k++) {
          ctx.fillStyle = cellRand() > 0.5 ? 'rgba(130,40,64,0.22)' : 'rgba(22,4,10,0.28)';
          ctx.fillRect(x + cellRand() * step, y + cellRand() * step, 4 + cellRand() * 14, 2);
        }
      } else if (type === 'swirl') {
        // 写真4の床にある抽象的なダークチャコール×ライトベージュ渦巻き植物モチーフ
        ctx.fillStyle = '#282524';
        ctx.fillRect(x, y, step, step);
        for (let i = 0; i < step; i += 4) {
          ctx.fillStyle = i % 8 === 0 ? 'rgba(58,53,50,0.35)' : 'rgba(20,18,17,0.35)';
          ctx.fillRect(x, y + i, step, 2);
        }
        for (let k = 0; k < 42; k++) {
          const sx = x + cellRand() * step;
          const sy = y + cellRand() * step;
          const rad = 10 + cellRand() * 32;
          ctx.strokeStyle = cellRand() > 0.42 ? 'rgba(148,139,125,0.44)' : 'rgba(84,78,72,0.52)';
          ctx.lineWidth = 2.5 + cellRand() * 5.5;
          ctx.beginPath();
          const a0 = cellRand() * Math.PI * 2;
          ctx.arc(sx, sy, rad, a0, a0 + 1.4 + cellRand() * 2.2);
          ctx.stroke();
        }
      } else if (type === 'taupe') {
        ctx.fillStyle = '#6b645c';
        ctx.fillRect(x, y, step, step);
        for (let i = 0; i < step; i += 3) {
          ctx.fillStyle = i % 6 === 0 ? 'rgba(148,140,128,0.32)' : 'rgba(52,47,43,0.32)';
          ctx.fillRect(x + i, y, 1.5, step);
        }
        for (let k = 0; k < 160; k++) {
          ctx.fillStyle = cellRand() > 0.5 ? 'rgba(175,168,156,0.22)' : 'rgba(42,38,35,0.26)';
          ctx.fillRect(x + cellRand() * step, y + cellRand() * step, 2, 6 + cellRand() * 14);
        }
      } else {
        // 東側カーペット：繊細な細縞ヘザー織（写真4手前右の質感！角張った印象を抑え自然にブレンド）
        const baseMap = {
          'heather-terra': ['#6a453b', 'rgba(150,95,76,0.34)', 'rgba(54,34,30,0.36)'],
          'heather-slate': ['#423f42', 'rgba(104,100,104,0.34)', 'rgba(36,33,36,0.38)'],
          'heather-warm':  ['#5d4e47', 'rgba(130,112,102,0.32)', 'rgba(50,42,38,0.34)'],
          'heather-wine':  ['#54212e', 'rgba(116,46,64,0.32)', 'rgba(40,12,20,0.36)'],
        };
        const [bg, hi, lo] = baseMap[type] || baseMap['heather-warm'];
        ctx.fillStyle = bg;
        ctx.fillRect(x, y, step, step);

        // 縦・横の繊細な細縞織り（隣接タイルで方向をわずかに変えるのが実物タイルカーペットの特徴）
        const horiz = (r + c) % 2 === 0;
        for (let i = 0; i < step; i += 3) {
          ctx.fillStyle = i % 6 === 0 ? hi : lo;
          if (horiz) ctx.fillRect(x, y + i, step, 1.6);
          else ctx.fillRect(x + i, y, 1.6, step);
        }

        // 柔らかな杢グラデーション（写真4の微妙な明暗ニュアンス）
        const gx = x + cellRand() * step;
        const gy = y + cellRand() * step;
        const grad = ctx.createRadialGradient(gx, gy, 10, gx, gy, step * 0.85);
        grad.addColorStop(0, 'rgba(165,112,92,0.16)');
        grad.addColorStop(1, 'rgba(28,24,26,0.12)');
        ctx.fillStyle = grad;
        ctx.fillRect(x, y, step, step);
      }

      // タイルカーペットの極めて自然な微細継ぎ目
      ctx.strokeStyle = 'rgba(15,12,12,0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.75, y + 0.75, step - 1.5, step - 1.5);
      ctx.restore();

      // タイルごとの微細な起毛方向差をroughnessマップに反映（実物の市松的な光沢差）
      const rVal = (r + c) % 2 === 0 ? 236 : 222;
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(x, y, step, step);
    }
  }

  // 微細繊維バンプマップ
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 42000; i++) {
    const v = 86 + Math.floor(rand() * 96);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(rand() * size, rand() * size, 2.5, 2.5);
  }
  bCtx.strokeStyle = '#383838';
  bCtx.lineWidth = 1.5;
  for (let i = 0; i <= cells; i++) {
    bCtx.beginPath();
    bCtx.moveTo(i * step, 0);
    bCtx.lineTo(i * step, size);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, i * step);
    bCtx.lineTo(size, i * step);
    bCtx.stroke();
  }

  return {
    map: finalizeTexture(diffCanvas, 1, 1, true),
    bumpMap: finalizeTexture(bumpCanvas, 1, 1, false),
    roughnessMap: finalizeTexture(roughCanvas, 1, 1, false),
  };
}

/**
 * 3. 高精細木目テクスチャ（天板・曲げ木メープル / 柱・カウンター用オーク / 笠木ダークウォルナット）
 */
export function createWoodMaps(tone = 'maple') {
  const size = 1024;
  const diffCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);
  const ctx = diffCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rand = mulberry32(tone === 'maple' ? 404 : tone === 'oak' ? 505 : 606);

  const palettes = {
    maple: { bg: '#cca372', grain1: 'rgba(154,108,58,0.22)', grain2: 'rgba(224,194,154,0.18)', seam: null },
    oak:   { bg: '#805328', grain1: 'rgba(66,36,12,0.32)',   grain2: 'rgba(174,120,66,0.20)',  seam: 'rgba(36,18,8,0.45)' },
    walnut:{ bg: '#3a2415', grain1: 'rgba(24,12,6,0.40)',    grain2: 'rgba(92,60,36,0.22)',    seam: null },
  };
  const p = palettes[tone] || palettes.maple;

  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // 繊細な縦木目ファイバー
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const w = 1 + rand() * 3.8;
    ctx.fillStyle = rand() > 0.42 ? p.grain1 : p.grain2;
    ctx.fillRect(x, 0, w, size);

    const bv = rand() > 0.5 ? 148 : 108;
    bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bCtx.fillRect(x, 0, w, size);
  }

  // 自然な杢目（カセドラルアーチ・年輪波）
  ctx.strokeStyle = p.grain1;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 52; i++) {
    const x = rand() * size;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(
      x + (rand() - 0.5) * 28, size * 0.33,
      x + (rand() - 0.5) * 28, size * 0.66,
      x, size
    );
    ctx.stroke();
  }

  // オーク化粧板の目地＆微妙なパネルごとの明度差（実物の突き板パネル感）
  if (p.seam) {
    const panels = 4;
    const pw = size / panels;
    for (let i = 0; i < panels; i++) {
      const shade = i % 2 === 0 ? 'rgba(255,235,205,0.04)' : 'rgba(25,12,4,0.06)';
      ctx.fillStyle = shade;
      ctx.fillRect(i * pw, 0, pw, size);
    }
    ctx.strokeStyle = p.seam;
    ctx.lineWidth = 4;
    for (let i = 1; i < panels; i++) {
      const px = pw * i;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, size);
      ctx.stroke();

      bCtx.strokeStyle = '#242424';
      bCtx.lineWidth = 4;
      bCtx.beginPath();
      bCtx.moveTo(px, 0);
      bCtx.lineTo(px, size);
      bCtx.stroke();
    }
  }

  return {
    map: finalizeTexture(diffCanvas, 1, 1, true),
    bumpMap: finalizeTexture(bumpCanvas, 1, 1, false),
  };
}

/**
 * 4. キッチン壁面の艶ありコバルトブルー正方タイル（写真3）
 */
export function createBlueKitchenTileMaps() {
  const size = 1024;
  const diffCanvas = makeCanvas(size, size);
  const bumpCanvas = makeCanvas(size, size);
  const ctx = diffCanvas.getContext('2d');
  const bCtx = bumpCanvas.getContext('2d');
  const rand = mulberry32(707);

  ctx.fillStyle = '#091124';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#1d1d1d';
  bCtx.fillRect(0, 0, size, size);

  const grid = 8;
  const step = size / grid;
  const gap = 5;

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const x = c * step + gap / 2;
      const y = r * step + gap / 2;
      const w = step - gap;
      const v = (rand() - 0.5) * 20;
      const cr = Math.max(6, Math.min(42, Math.round(14 + v * 0.4)));
      const cg = Math.max(20, Math.min(76, Math.round(38 + v * 0.7)));
      const cb = Math.max(82, Math.min(160, Math.round(114 + v)));

      const grad = ctx.createLinearGradient(x, y, x + w, y + w);
      grad.addColorStop(0, `rgb(${cr + 12},${cg + 16},${cb + 22})`);
      grad.addColorStop(0.5, `rgb(${cr + 3},${cg + 5},${cb + 6})`);
      grad.addColorStop(1, `rgb(${cr - 4},${cg - 4},${cb - 6})`);
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, w);

      ctx.strokeStyle = 'rgba(155,195,255,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1.5, y + 1.5, w - 3, w - 3);

      bCtx.fillStyle = '#f2f2f2';
      bCtx.fillRect(x, y, w, w);
      bCtx.strokeStyle = '#999999';
      bCtx.lineWidth = 4;
      bCtx.strokeRect(x + 2, y + 2, w - 4, w - 4);
    }
  }

  return {
    map: finalizeTexture(diffCanvas, 1, 1, true),
    bumpMap: finalizeTexture(bumpCanvas, 1, 1, false),
  };
}

/**
 * 5. キッチン上部・白タイル（写真3）
 */
export function createWhiteKitchenTileMap() {
  const size = 512;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#bfc3c9';
  ctx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 8;
  const cw = size / cols;
  const rh = size / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#f0f1f3' : '#eceef0';
      ctx.fillRect(c * cw + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * 6. 高精細 日本語吊り下げメニューボード（写真3忠実再現）
 */
export function createMenuBoardTexture(config) {
  const w = 1280;
  const h = 400;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // 温かみのあるマット紙地
  ctx.fillStyle = '#f3ece0';
  ctx.fillRect(0, 0, w, h);

  // 上部ダークブラウン帯ヘッダー
  ctx.fillStyle = config.headerColor || '#584534';
  ctx.fillRect(0, 0, w, 74);

  // 右側アクセントメモ欄（写真3の黄緑メモ欄）
  ctx.fillStyle = config.accentColor || '#d5c956';
  ctx.fillRect(w - 210, 74, 210, h - 74);

  // ヘッダータイトル
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px "Hiragino Sans", "Yu Gothic", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(config.title, (w - 210) / 2, 38);

  // 右側メモ
  ctx.fillStyle = '#332b1c';
  ctx.font = '700 22px "Hiragino Sans", "Yu Gothic", sans-serif';
  ctx.textAlign = 'left';
  const noteLines = config.note || ['お好みのメニューを', 'カウンターにて', 'ご注文ください', '大盛 +80円'];
  noteLines.forEach((line, idx) => {
    ctx.fillText(line, w - 190, 128 + idx * 42);
  });

  // 料理フォト枠＋料理イラスト＋メニュー名＋価格
  const items = config.items || [];
  const slotW = (w - 236) / items.length;
  items.forEach((item, idx) => {
    const sx = 16 + slotW * idx;
    const cx = sx + slotW / 2;
    const cy = 188;
    const r = 78;

    // 濃い木目ランチョンマット写真背景
    const bgGrad = ctx.createLinearGradient(sx, 92, sx, 282);
    bgGrad.addColorStop(0, '#c8b89e');
    bgGrad.addColorStop(1, '#dfd2be');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(sx + 8, 92, slotW - 16, 190);

    // 器のドロップシャドウ
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.arc(cx + 5, cy + 6, r, 0, Math.PI * 2);
    ctx.fill();

    // 器（外縁）
    ctx.fillStyle = item.bowlColor || '#22201e';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // 器の内側リム光沢
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 4, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();

    // スープ・ルー・白米
    const soupGrad = ctx.createRadialGradient(cx - 12, cy - 12, 8, cx, cy, r - 8);
    soupGrad.addColorStop(0, item.fillColor || '#d49a45');
    soupGrad.addColorStop(1, '#5c3a16');
    ctx.fillStyle = soupGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 9, 0, Math.PI * 2);
    ctx.fill();

    // 麺線またはライスのディテール
    ctx.strokeStyle = 'rgba(255,244,214,0.45)';
    ctx.lineWidth = 3;
    for (let m = -2; m <= 2; m++) {
      ctx.beginPath();
      ctx.arc(cx + m * 6, cy + 4, 34 + m * 3, 0.3, 2.4);
      ctx.stroke();
    }

    // メイントッピング（きつね揚げ・肉・カツ・唐揚げ等）
    ctx.fillStyle = item.topColor1 || '#e6b85c';
    ctx.beginPath();
    ctx.ellipse(cx - 14, cy - 6, 30, 18, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // 刻みネギ・野菜・福神漬け
    ctx.fillStyle = item.topColor2 || '#4a8e36';
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      ctx.arc(cx + 12 + (g % 3) * 9, cy + 8 + Math.floor(g / 3) * 9, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // 玉子・タルタル・かまぼこアクセント
    ctx.fillStyle = '#fff6df';
    ctx.beginPath();
    ctx.arc(cx + 16, cy - 22, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a92c';
    ctx.beginPath();
    ctx.arc(cx + 16, cy - 22, 6, 0, Math.PI * 2);
    ctx.fill();

    // メニュー名
    ctx.fillStyle = '#251e18';
    ctx.font = '700 25px "Hiragino Sans", "Yu Gothic", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.name, cx, 316);

    // 価格
    ctx.fillStyle = '#8e2219';
    ctx.font = '800 24px "Hiragino Sans", "Yu Gothic", sans-serif';
    ctx.fillText(item.price, cx, 358);
  });

  ctx.strokeStyle = '#625040';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * 7. キッチン上部立体サイン（立体ドロップシャドウ＋金属ハイライト）
 */
export function createFasciaSignTexture(text, bgColor = '#556894') {
  const w = 1280;
  const h = 220;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255,255,255,0.18)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(12,20,46,0.38)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.font = '800 96px "Helvetica Neue", "Arial", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 立体文字の厚み＋壁への落ち影（写真3の浮き出し感）
  ctx.fillStyle = 'rgba(12, 22, 46, 0.58)';
  ctx.fillText(text, w / 2 + 8, h / 2 + 10);
  ctx.fillStyle = '#8b96a8';
  ctx.fillText(text, w / 2 + 3, h / 2 + 4);

  const textGrad = ctx.createLinearGradient(0, 44, 0, 170);
  textGrad.addColorStop(0, '#ffffff');
  textGrad.addColorStop(0.45, '#edf1f7');
  textGrad.addColorStop(1, '#bcc6d6');
  ctx.fillStyle = textGrad;
  ctx.fillText(text, w / 2, h / 2);

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * 8. コーナー小吊り看板・非常口サイン・値札用
 */
export function createBadgeSignTexture(text, bgColor = '#7d1e2b', textColor = '#ffffff') {
  const w = 512;
  const h = 160;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.38)';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  ctx.fillStyle = textColor;
  ctx.font = '700 58px "Hiragino Sans", "Yu Gothic", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 2);

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * 9. 卓上「予約 / OASIS案内」POPテクスチャ（写真4中央の白い卓上ポップ）
 */
export function createTableTentTexture() {
  const w = 256;
  const h = 320;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f7f6f2';
  ctx.fillRect(0, 0, w, h);

  // 上部青い帯（写真4中央の青いヘッダー帯付きPOP！）
  ctx.fillStyle = '#2458a8';
  ctx.fillRect(0, 0, w, 74);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px "Hiragino Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('OASIS', w / 2, 50);

  ctx.fillStyle = '#222730';
  ctx.font = '700 32px "Hiragino Sans", sans-serif';
  ctx.fillText('ご利用案内', w / 2, 134);

  ctx.fillStyle = '#6c7684';
  ctx.fillRect(36, 168, w - 72, 12);
  ctx.fillRect(36, 198, w - 96, 12);
  ctx.fillRect(36, 228, w - 82, 12);

  // 下部ロゴドット
  ctx.fillStyle = '#d49a3a';
  ctx.beginPath();
  ctx.arc(w / 2, 282, 18, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * 10. デジタルサイネージ（写真1北西壁）
 */
export function createDigitalSignageTexture() {
  const w = 512;
  const h = 768;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0a266b');
  grad.addColorStop(1, '#1850b0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px "Helvetica Neue", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FIT RESTAURANT', w / 2, 74);

  ctx.fillStyle = '#ffe082';
  ctx.font = '900 68px "Helvetica Neue", sans-serif';
  ctx.fillText('OASIS', w / 2, 148);

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(36, 195, w - 72, 420);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px "Hiragino Sans", sans-serif';
  ctx.fillText('本日の人気メニュー', w / 2, 248);

  const lines = [
    ['名物オアシスカレー', '¥350'],
    ['チキン南蛮風ライス', '¥450'],
    ['博多とんこつラーメン', '¥380'],
    ['日替わり定食', '¥480'],
    ['肉うどん・そば', '¥420'],
  ];
  ctx.textAlign = 'left';
  lines.forEach(([name, price], i) => {
    const y = 320 + i * 56;
    ctx.fillStyle = '#eef4ff';
    ctx.font = '600 26px "Hiragino Sans", sans-serif';
    ctx.fillText(name, 58, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd54f';
    ctx.font = '700 28px "Hiragino Sans", sans-serif';
    ctx.fillText(price, w - 58, y);
    ctx.textAlign = 'left';
  });

  ctx.fillStyle = '#9ec5ff';
  ctx.font = '500 22px "Hiragino Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('営業時間 10:30 〜 15:00（B棟 1F）', w / 2, 685);

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * 11. 額装アート（写真4北東壁・写真1北西壁）
 */
export function createFramedArtTexture(seed = 1) {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f4f0e8';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = seed % 2 === 0 ? '#a43e2a' : '#264678';
  ctx.fillRect(38, 38, size - 76, size - 76);

  ctx.fillStyle = seed % 2 === 0 ? '#e3b05d' : '#d4c2a0';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 42, 0, Math.PI * 2);
  ctx.fill();

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * 12. 接地AOシャドウ用ソフトグラデーション（全97卓・620脚・柱・レジの足元にリアルな環境遮蔽影を落とす）
 */
export function createContactShadowTexture(shape = 'rect') {
  const size = 256;
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);

  if (shape === 'circle') {
    const g = ctx.createRadialGradient(128, 128, 14, 128, 128, 122);
    g.addColorStop(0, 'rgba(12, 8, 6, 0.56)');
    g.addColorStop(0.55, 'rgba(14, 10, 8, 0.28)');
    g.addColorStop(1, 'rgba(14, 10, 8, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  } else {
    // 角丸矩形のソフトAO影（テーブル・レジ・柱に最適）
    const steps = 18;
    for (let i = 0; i < steps; i++) {
      const inset = 8 + i * 3.4;
      const alpha = 0.032;
      ctx.fillStyle = `rgba(10, 7, 5, ${alpha})`;
      ctx.beginPath();
      ctx.roundRect(inset, inset, size - inset * 2, size - inset * 2, 26);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 13. ウォールウォッシュ / ブラケット照明上下光・コーブ間接照明のにじみグラデーション
 *     （写真1の柱ブラケット上下の光溜まり＆写真4天井の暖かい間接光グラデを実写再現！）
 */
export function createLightWashTexture(mode = 'hourglass') {
  const w = 256;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  if (mode === 'hourglass') {
    // 上下に広がる砂時計型の温かい壁面ブラケット光（写真1の柱！）
    const topCone = ctx.createRadialGradient(128, 210, 6, 128, 120, 145);
    topCone.addColorStop(0, 'rgba(255, 224, 165, 0.85)');
    topCone.addColorStop(0.45, 'rgba(255, 198, 120, 0.35)');
    topCone.addColorStop(1, 'rgba(255, 180, 90, 0)');
    ctx.fillStyle = topCone;
    ctx.fillRect(0, 0, w, 256);

    const botCone = ctx.createRadialGradient(128, 302, 6, 128, 392, 145);
    botCone.addColorStop(0, 'rgba(255, 224, 165, 0.85)');
    botCone.addColorStop(0.45, 'rgba(255, 198, 120, 0.35)');
    botCone.addColorStop(1, 'rgba(255, 180, 90, 0)');
    ctx.fillStyle = botCone;
    ctx.fillRect(0, 256, w, 256);
  } else if (mode === 'uplight') {
    // 柱頭・コーブ上向きの柔らかい黄金グラデーション
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, 'rgba(255, 214, 140, 0.72)');
    grad.addColorStop(0.35, 'rgba(255, 198, 118, 0.32)');
    grad.addColorStop(0.75, 'rgba(255, 188, 108, 0.08)');
    grad.addColorStop(1, 'rgba(255, 188, 108, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else {
    // 窓から差し込む柔らかい太陽光の斜めシャフト
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(255, 246, 224, 0.24)');
    grad.addColorStop(0.6, 'rgba(255, 240, 206, 0.09)');
    grad.addColorStop(1, 'rgba(255, 236, 196, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 14. キャンパス風景パノラマ（3D並木・校舎のさらに遠景スカイドーム補助用）
 */
export function createCampusExteriorTexture() {
  const w = 1024;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
  sky.addColorStop(0, '#72aee4');
  sky.addColorStop(0.55, '#c2e0f6');
  sky.addColorStop(1, '#eef5fc');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#cbc5b9';
  ctx.fillRect(0, h * 0.65, w, h * 0.35);

  return finalizeTexture(canvas, 1, 1, true);
}

/**
 * 15. 全PBRマテリアルセットを構築
 */
export function createMaterialLibrary() {
  const diagTile = createDiagonalTileMaps();
  const carpetBurgundy = createCarpetMaps('burgundy');
  const carpetTerracotta = createCarpetMaps('terracotta');
  const maple = createWoodMaps('maple');
  const oak = createWoodMaps('oak');
  const walnut = createWoodMaps('walnut');
  const blueTile = createBlueKitchenTileMaps();
  const whiteTile = createWhiteKitchenTileMap();

  return {
    makeTileMat(repeatX, repeatY) {
      const m = diagTile.map.clone();
      const rm = diagTile.roughnessMap.clone();
      const bm = diagTile.bumpMap.clone();
      m.needsUpdate = rm.needsUpdate = bm.needsUpdate = true;
      m.repeat.set(repeatX, repeatY);
      rm.repeat.set(repeatX, repeatY);
      bm.repeat.set(repeatX, repeatY);
      return new THREE.MeshPhysicalMaterial({
        map: m,
        roughnessMap: rm,
        bumpMap: bm,
        bumpScale: 0.008,
        roughness: 0.62,
        metalness: 0.04,
        clearcoat: 0.24,
        clearcoatRoughness: 0.32,
      });
    },

    makeCarpetBurgundyMat(repeatX, repeatY) {
      const m = carpetBurgundy.map.clone();
      const bm = carpetBurgundy.bumpMap.clone();
      const rm = carpetBurgundy.roughnessMap.clone();
      m.needsUpdate = bm.needsUpdate = rm.needsUpdate = true;
      m.repeat.set(repeatX, repeatY);
      bm.repeat.set(repeatX, repeatY);
      rm.repeat.set(repeatX, repeatY);
      return new THREE.MeshStandardMaterial({
        map: m,
        bumpMap: bm,
        bumpScale: 0.018,
        roughnessMap: rm,
        roughness: 0.96,
        metalness: 0.0,
      });
    },

    makeCarpetTerracottaMat(repeatX, repeatY) {
      const m = carpetTerracotta.map.clone();
      const bm = carpetTerracotta.bumpMap.clone();
      const rm = carpetTerracotta.roughnessMap.clone();
      m.needsUpdate = bm.needsUpdate = rm.needsUpdate = true;
      m.repeat.set(repeatX, repeatY);
      bm.repeat.set(repeatX, repeatY);
      rm.repeat.set(repeatX, repeatY);
      return new THREE.MeshStandardMaterial({
        map: m,
        bumpMap: bm,
        bumpScale: 0.018,
        roughnessMap: rm,
        roughness: 0.96,
        metalness: 0.0,
      });
    },

    tableTop: new THREE.MeshPhysicalMaterial({
      map: maple.map,
      bumpMap: maple.bumpMap,
      bumpScale: 0.003,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.32,
      clearcoatRoughness: 0.28,
    }),

    chromeSteel: new THREE.MeshStandardMaterial({
      color: 0xb6bcc4,
      roughness: 0.30,
      metalness: 0.82,
    }),

    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x252930,
      roughness: 0.52,
      metalness: 0.55,
    }),

    stainless: new THREE.MeshStandardMaterial({
      color: 0xd6dce2,
      roughness: 0.20,
      metalness: 0.90,
    }),

    chairSeatBurgundy: new THREE.MeshPhysicalMaterial({
      color: 0x541d26,
      roughness: 0.62,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.55,
    }),

    chairSeatOlive: new THREE.MeshPhysicalMaterial({
      color: 0x3e392f,
      roughness: 0.64,
      metalness: 0.02,
      clearcoat: 0.10,
      clearcoatRoughness: 0.58,
    }),

    oakPanel: new THREE.MeshPhysicalMaterial({
      map: oak.map,
      bumpMap: oak.bumpMap,
      bumpScale: 0.007,
      roughness: 0.44,
      metalness: 0.03,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42,
    }),

    darkWoodTrim: new THREE.MeshStandardMaterial({
      map: walnut.map,
      roughness: 0.42,
      metalness: 0.06,
    }),

    wallCream: new THREE.MeshStandardMaterial({
      color: 0xdcd5c5,
      roughness: 0.88,
      metalness: 0.0,
    }),

    ceilingWhite: new THREE.MeshStandardMaterial({
      color: 0xd6d7d3,
      roughness: 0.90,
      metalness: 0.0,
    }),

    navyAccentWall: new THREE.MeshStandardMaterial({
      color: 0x101e5e,
      roughness: 0.74,
      metalness: 0.05,
    }),

    bluePillar: new THREE.MeshPhysicalMaterial({
      color: 0x1a4896,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    }),

    fasciaBlue: new THREE.MeshStandardMaterial({
      color: 0x556894,
      roughness: 0.42,
      metalness: 0.12,
    }),

    blueKitchenTile: (() => {
      const m = blueTile.map.clone();
      const bm = blueTile.bumpMap.clone();
      m.needsUpdate = bm.needsUpdate = true;
      m.repeat.set(10, 2.2);
      bm.repeat.set(10, 2.2);
      return new THREE.MeshPhysicalMaterial({
        map: m,
        bumpMap: bm,
        bumpScale: 0.010,
        roughness: 0.11,
        metalness: 0.06,
        clearcoat: 0.92,
        clearcoatRoughness: 0.10,
      });
    })(),

    whiteKitchenTile: (() => {
      const m = whiteTile.clone();
      m.needsUpdate = true;
      m.repeat.set(10, 2);
      return new THREE.MeshStandardMaterial({
        map: m,
        roughness: 0.20,
        metalness: 0.02,
      });
    })(),

    counterTopCream: new THREE.MeshPhysicalMaterial({
      color: 0xe8e1d3,
      roughness: 0.22,
      metalness: 0.02,
      clearcoat: 0.45,
    }),

    glass: new THREE.MeshPhysicalMaterial({
      color: 0xdcf0ec,
      roughness: 0.05,
      metalness: 0.02,
      transmission: 0.84,
      transparent: true,
      opacity: 0.34,
      ior: 1.5,
      depthWrite: false,
    }),

    // ブルームと相性抜群のHDR発光マテリアル（toneMapped: false で美しい光学ハローを生む）
    frostedGlass: new THREE.MeshStandardMaterial({
      color: 0xfff3d8,
      emissive: 0xffc878,
      emissiveIntensity: 1.75,
      roughness: 0.30,
      toneMapped: false,
    }),

    warmGlow: new THREE.MeshStandardMaterial({
      color: 0xfff5dc,
      emissive: 0xffc978,
      emissiveIntensity: 2.1,
      roughness: 0.2,
      toneMapped: false,
    }),

    // キッチン専用LED発光体（幕板下・足元LED・食品サンプルケース）
    kitchenGlow: new THREE.MeshStandardMaterial({
      color: 0xfff6e2,
      emissive: 0xffcf82,
      emissiveIntensity: 2.0,
      roughness: 0.2,
      toneMapped: false,
    }),

    downlightGlow: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff1d6,
      emissiveIntensity: 2.3,
      roughness: 0.1,
      toneMapped: false,
    }),

    windowMullion: new THREE.MeshStandardMaterial({
      color: 0xc8c6c0,
      roughness: 0.36,
      metalness: 0.50,
    }),

    darkVent: new THREE.MeshStandardMaterial({
      color: 0x262a30,
      roughness: 0.72,
      metalness: 0.35,
    }),

    blinds: new THREE.MeshStandardMaterial({
      color: 0xeaece8,
      roughness: 0.75,
      side: THREE.DoubleSide,
    }),

    // ソフト接地AOシャドウ用マテリアル（テーブル・柱・レジ・椅子）
    contactShadowRect: new THREE.MeshBasicMaterial({
      map: createContactShadowTexture('rect'),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),

    contactShadowCircle: new THREE.MeshBasicMaterial({
      map: createContactShadowTexture('circle'),
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
    }),

    // 光のにじみ（柱ブラケット上下・柱頭アッパー・コーブ天井）
    washHourglass: new THREE.MeshBasicMaterial({
      map: createLightWashTexture('hourglass'),
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),

    washUplight: new THREE.MeshBasicMaterial({
      map: createLightWashTexture('uplight'),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),

    kitchenFloorWash: new THREE.MeshBasicMaterial({
      map: createLightWashTexture('uplight'),
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),

    sunShaftMat: new THREE.MeshBasicMaterial({
      map: createLightWashTexture('sunshaft'),
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),

    tableTentMat: new THREE.MeshStandardMaterial({
      map: createTableTentTexture(),
      roughness: 0.42,
    }),

    steamTexture: (() => {
      const c = makeCanvas(128, 128);
      const sctx = c.getContext('2d');
      const g = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
      g.addColorStop(0, 'rgba(255,255,255,0.40)');
      g.addColorStop(0.45, 'rgba(245,248,255,0.16)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      sctx.fillStyle = g;
      sctx.fillRect(0, 0, 128, 128);
      return finalizeTexture(c, 1, 1, true);
    })(),
  };
}
