import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildSeatLayout, COUNTER_SEATS, getTableDims } from '../data/layout.js';

function seededRand(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * mergeGeometries 用ヘルパー（属性・インデックスを正規化して安全に統合）
 */
function safeMerge(geoms) {
  const normalized = geoms.map((g) => {
    const ng = g.index ? g.toNonIndexed() : g.clone();
    if (!ng.attributes.normal) ng.computeVertexNormals();
    // UVがない場合はダミーUVを付与して属性一致を保証
    if (!ng.attributes.uv) {
      const count = ng.attributes.position.count;
      ng.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    // 余分な属性があれば削除
    for (const key of Object.keys(ng.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') {
        ng.deleteAttribute(key);
      }
    }
    return ng;
  });
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((g) => g.dispose());
  return merged;
}

// ============================================================================
// 1. オアシス実物チェア：プロダクトデザイン品質のカスタムジオメトリ群
//    写真4の拡大解析に基づく正確な寸法・曲げパイプ・湾曲逆台形背もたれ・薄型クッション
// ============================================================================

// 共通の背もたれ湾曲カーブ計算（u ∈ [-1, 1], v ∈ [0, 1]）
function evalBackrestPoint(u, v, thicknessOffset = 0) {
  // 下端幅 0.405m → 上端幅 0.448m（写真4の優雅な逆台形フレア）
  const halfW = 0.202 + v * 0.022;
  const x = u * halfW;
  // 横方向の心地よい背中包み込みカーブ（中央が後ろへ約 3.8cm 湾曲）
  const arcDepth = (1 - u * u) * 0.038;
  // わずかな後傾（約11度）＋下端の高さ 0.618m → 上端 0.812m
  const y = 0.618 + v * 0.194;
  const reclineZ = -0.178 - v * 0.042;
  const z = reclineZ - arcDepth + thicknessOffset;
  return new THREE.Vector3(x, y, z);
}

/**
 * 1a. 実物どおりの湾曲・逆台形・後傾メープル曲げ木背もたれ（滑らかな面取りエッジ付き）
 */
function createSculptedBackrestGeometry() {
  const segU = 20;
  const segV = 10;
  const halfT = 0.0062; // 板厚 12.4mm

  const positions = [];
  const uvs = [];
  const indices = [];

  // 前面グリッド (0 .. (segU+1)*(segV+1)-1)
  const stride = segU + 1;
  const ringCount = (segU + 1) * (segV + 1);

  for (let side = 0; side < 2; side++) {
    const tSign = side === 0 ? 1 : -1;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV;
      for (let iu = 0; iu <= segU; iu++) {
        const u = -1 + (iu / segU) * 2;
        // 四隅と縁をごくわずかに丸める
        const edgeFade = Math.min(1, (1 - Math.abs(u)) * 12, Math.min(v, 1 - v) * 12);
        const localT = halfT * (0.55 + 0.45 * edgeFade);
        const pt = evalBackrestPoint(u, v, tSign * localT);
        // 上下端コーナーの微細な丸み
        const cornerRound = Math.pow(Math.abs(u), 8) * 0.006;
        if (v > 0.5) pt.y -= cornerRound;
        else pt.y += cornerRound * 0.4;

        positions.push(pt.x, pt.y, pt.z);
        uvs.push(iu / segU, v);
      }
    }
  }

  // 前面三角形（+Z法線）
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }
  // 背面三角形（-Z法線）
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = ringCount + iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
    }
  }

  // 外周4辺（木口・プライウッド側面）を閉じる
  const stitchEdge = (idxA, idxB, flip) => {
    for (let i = 0; i < idxA.length - 1; i++) {
      const f0 = idxA[i];
      const f1 = idxA[i + 1];
      const b0 = idxB[i];
      const b1 = idxB[i + 1];
      if (!flip) indices.push(f0, b0, b1, f0, b1, f1);
      else indices.push(f0, b1, b0, f0, f1, b1);
    }
  };

  // 上辺 (iv = segV)
  const topF = [], topB = [];
  for (let iu = 0; iu <= segU; iu++) {
    topF.push(segV * stride + iu);
    topB.push(ringCount + segV * stride + iu);
  }
  stitchEdge(topF, topB, false);

  // 下辺 (iv = 0)
  const botF = [], botB = [];
  for (let iu = 0; iu <= segU; iu++) {
    botF.push(iu);
    botB.push(ringCount + iu);
  }
  stitchEdge(botF, botB, true);

  // 左辺 (iu = 0)
  const leftF = [], leftB = [];
  for (let iv = 0; iv <= segV; iv++) {
    leftF.push(iv * stride);
    leftB.push(ringCount + iv * stride);
  }
  stitchEdge(leftF, leftB, false);

  // 右辺 (iu = segU)
  const rightF = [], rightB = [];
  for (let iv = 0; iv <= segV; iv++) {
    rightF.push(iv * stride + segU);
    rightB.push(ringCount + iv * stride + segU);
  }
  stitchEdge(rightF, rightB, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 1b. 実物どおりの薄型・張り感・前端ウォーターフォール付き合皮パッド座面クッション
 */
function createSculptedCushionGeometry() {
  const segX = 16;
  const segZ = 16;
  const halfW = 0.194;
  const halfD = 0.188;

  const positions = [];
  const uvs = [];
  const indices = [];
  const stride = segX + 1;
  const ringCount = (segX + 1) * (segZ + 1);

  for (let side = 0; side < 2; side++) {
    const isTop = side === 0;
    for (let iz = 0; iz <= segZ; iz++) {
      const tz = iz / segZ; // 0(後) .. 1(前)
      const nz = -1 + tz * 2;
      // 後ろ側をわずかに絞る（座面の実物テーパー）
      const widthTaper = 0.94 + 0.06 * tz;
      for (let ix = 0; ix <= segX; ix++) {
        const tx = ix / segX;
        const nx = -1 + tx * 2;

        // 四隅を丸く内側に寄せる（スクワークル補間）
        const rCorner = Math.max(Math.abs(nx), Math.abs(nz));
        const cornerPull = rCorner > 0.78 ? 1 - Math.pow((rCorner - 0.78) / 0.22, 2) * 0.075 : 1;

        const x = nx * halfW * widthTaper * cornerPull;
        const z = nz * halfD * cornerPull + 0.008;

        // 縁の丸みプロファイル（ふっくら薄型：最大厚 26mm）
        const edgeDist = Math.min(1 - Math.abs(nx), 1 - Math.abs(nz));
        const pillow = Math.pow(Math.min(1, edgeDist * 4.5), 0.42);
        // 穏やかなエルゴノミック着座凹み + 前端のウォーターフォール垂れ下がり
        const scoop = -0.005 * (1 - nx * nx) * (1 - nz * nz);
        const waterfall = nz > 0.65 ? -Math.pow((nz - 0.65) / 0.35, 2) * 0.015 : 0;
        // わずかな後ろ下がり（座り心地の良い2度傾斜）
        const tilt = -nz * 0.006;

        const baseY = 0.424 + tilt + waterfall;
        const y = isTop
          ? baseY + 0.012 + pillow * 0.016 + scoop
          : baseY - 0.004 - pillow * 0.005;

        positions.push(x, y, z);
        uvs.push(tx, tz);
      }
    }
  }

  // 上面（+Y法線）
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, d, a, d, b);
    }
  }
  // 下面（-Y法線）
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = ringCount + iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, d, c, a, b, d);
    }
  }

  // 外周エッジを滑らかに縫合
  const stitch = (topIdx, botIdx, flip) => {
    for (let i = 0; i < topIdx.length - 1; i++) {
      const t0 = topIdx[i], t1 = topIdx[i + 1];
      const b0 = botIdx[i], b1 = botIdx[i + 1];
      if (!flip) indices.push(t0, t1, b1, t0, b1, b0);
      else indices.push(t0, b1, t1, t0, b0, b1);
    }
  };
  const frontT = [], frontB = [], backT = [], backB = [], leftT = [], leftB = [], rightT = [], rightB = [];
  for (let ix = 0; ix <= segX; ix++) {
    backT.push(ix); backB.push(ringCount + ix);
    frontT.push(segZ * stride + ix); frontB.push(ringCount + segZ * stride + ix);
  }
  for (let iz = 0; iz <= segZ; iz++) {
    leftT.push(iz * stride); leftB.push(ringCount + iz * stride);
    rightT.push(iz * stride + segX); rightB.push(ringCount + iz * stride + segX);
  }
  stitch(frontT, frontB, false);
  stitch(backT, backB, true);
  stitch(leftT, leftB, false);
  stitch(rightT, rightB, true);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * 1c. 写真4実物どおりの連続曲げスチールパイプフレーム！
 *     - 左後脚 → 滑らかアール曲げ → 背もたれ下端の湾曲水平パイプ → 滑らかアール曲げ → 右後脚
 *     - 左右座面サイドレール → 滑らかアール曲げ → 左右前脚
 *     - 座面下の前後スチールクロス補強パイプ
 */
function createDesignerChairFrameGeometry() {
  const rPipe = 0.0092; // 直径 18.4mm のスリムな丸パイプ
  const parts = [];

  // (1) 後脚〜背もたれ下端湾曲クレードル〜反対側後脚（1本の連続曲げパイプ！）
  const rearArchPts = [
    new THREE.Vector3(-0.214, 0.014, -0.228), // 左後脚・床端（わずかに後ろ＆外開き）
    new THREE.Vector3(-0.205, 0.28,  -0.198),
    new THREE.Vector3(-0.202, 0.43,  -0.185), // 座面付け根
    new THREE.Vector3(-0.202, 0.575, -0.179), // 曲げ手前
    new THREE.Vector3(-0.194, 0.610, -0.180), // 滑らかコーナーアール左
    new THREE.Vector3(-0.145, 0.616, -0.196), // 背もたれ下端湾曲パイプ左
    new THREE.Vector3( 0.000, 0.617, -0.216), // 背もたれ下端湾曲パイプ中央（背中カーブに完全追従！）
    new THREE.Vector3( 0.145, 0.616, -0.196), // 背もたれ下端湾曲パイプ右
    new THREE.Vector3( 0.194, 0.610, -0.180), // 滑らかコーナーアール右
    new THREE.Vector3( 0.202, 0.575, -0.179),
    new THREE.Vector3( 0.202, 0.43,  -0.185),
    new THREE.Vector3( 0.205, 0.28,  -0.198),
    new THREE.Vector3( 0.214, 0.014, -0.228), // 右後脚・床端
  ];
  const rearCurve = new THREE.CatmullRomCurve3(rearArchPts, false, 'centripetal', 0.35);
  parts.push(new THREE.TubeGeometry(rearCurve, 56, rPipe, 10, false));

  // (2) 左右の座面サイドレール → 滑らかアール曲げ → 前脚（各1本の連続パイプ！）
  for (const sign of [-1, 1]) {
    const sidePts = [
      new THREE.Vector3(sign * 0.202, 0.422, -0.184), // 後脚への溶接点
      new THREE.Vector3(sign * 0.201, 0.420,  0.000), // 座面サイド水平レール中央
      new THREE.Vector3(sign * 0.200, 0.418,  0.148), // 前曲げ手前
      new THREE.Vector3(sign * 0.200, 0.398,  0.180), // 滑らか90度コーナーアール
      new THREE.Vector3(sign * 0.204, 0.250,  0.190), // 前脚中部
      new THREE.Vector3(sign * 0.212, 0.014,  0.206), // 前脚床端（わずかに前開き）
    ];
    const sideCurve = new THREE.CatmullRomCurve3(sidePts, false, 'centripetal', 0.35);
    parts.push(new THREE.TubeGeometry(sideCurve, 26, rPipe, 10, false));
  }

  // (3) 座面下の前後クロス補強パイプ（左右レールを剛結）
  for (const cz of [-0.11, 0.11]) {
    const bar = new THREE.CylinderGeometry(0.0072, 0.0072, 0.398, 8);
    bar.rotateZ(Math.PI / 2);
    bar.translate(0, 0.412, cz);
    parts.push(bar);
  }

  return safeMerge(parts);
}

/**
 * 1d. 椅子4脚の黒ナイロン製グライド脚キャップ（1ジオメトリに統合）
 */
function createChairGlidesGeometry() {
  const parts = [];
  const positions = [
    [-0.214, 0.010, -0.228],
    [ 0.214, 0.010, -0.228],
    [-0.212, 0.010,  0.206],
    [ 0.212, 0.010,  0.206],
  ];
  for (const [x, y, z] of positions) {
    const cap = new THREE.CylinderGeometry(0.0105, 0.0125, 0.020, 10);
    cap.translate(x, y, z);
    parts.push(cap);
  }
  return safeMerge(parts);
}

// ============================================================================
// 2. オアシス実物テーブル：アルミダイカストX脚（4人席）＆T字脚（6〜12人席）
//    写真4の拡大画像から忠実に造形！
// ============================================================================

/**
 * 2a. 4人席・2人席用のアルミダイカストXベース（中央丸支柱＋斜め4本テーパー脚＋天板スパイダー）
 *     chair_closeup1.png の中央下に写っている実物テーブル脚そのまま！
 */
function createTableXBaseGeometry(tableH) {
  const parts = [];
  const colH = tableH - 0.055;

  // 中央サテンシルバー円柱支柱（直径 72mm）
  const col = new THREE.CylinderGeometry(0.036, 0.038, colH, 16);
  col.translate(0, 0.055 + colH / 2, 0);
  parts.push(col);

  // 中央下部ハブ（ダイカスト接合部）
  const hub = new THREE.CylinderGeometry(0.058, 0.068, 0.068, 16);
  hub.translate(0, 0.052, 0);
  parts.push(hub);

  // 斜め4方向へテーパー状に伸びるアルミダイカストX脚（45度配置）
  const angles = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
  for (const ang of angles) {
    const armLen = 0.42;
    const arm = new THREE.BoxGeometry(0.046, 0.032, armLen);
    // 中心から先端へ向かってわずかに低く斜めに流す（実物ダイカスト脚の美しいアーチ）
    arm.translate(0, 0, armLen / 2);
    arm.rotateX(0.085);
    arm.translate(0, 0.052, 0);
    arm.rotateY(ang);
    parts.push(arm);
  }

  // 天板裏のX型取り付けスパイダープレート
  const spider = new THREE.BoxGeometry(0.36, 0.018, 0.36);
  spider.translate(0, tableH - 0.037, 0);
  parts.push(spider);

  return safeMerge(parts);
}

/**
 * 2b. 6〜12人席用のアルミダイカストT字脚1組（円柱支柱＋上部テーパーYブラケット＋下部ダイカストT足）
 *     chair_closeup2.png の左側に写っている実物テーブル脚そのまま！
 */
function createTableTLegGeometry(tableH, spanDepth = 0.64) {
  const parts = [];
  const colH = tableH - 0.075;

  // 垂直円柱支柱（直径 64mm）
  const col = new THREE.CylinderGeometry(0.032, 0.034, colH, 14);
  col.translate(0, 0.055 + colH / 2, 0);
  parts.push(col);

  // 下部ダイカストハブ＋前後へテーパー状に広がるT字ベース脚
  const hub = new THREE.CylinderGeometry(0.048, 0.056, 0.058, 14);
  hub.translate(0, 0.048, 0);
  parts.push(hub);

  for (const dir of [-1, 1]) {
    const halfSpan = spanDepth / 2;
    const foot = new THREE.BoxGeometry(0.046, 0.030, halfSpan);
    foot.translate(0, 0, dir * (halfSpan / 2));
    foot.rotateX(dir * 0.065);
    foot.translate(0, 0.044, 0);
    parts.push(foot);
  }

  // 上部の天板受けテーパー・アルミブラケット（chair_closeup2.pngの天板直下の美しい銀色ブラケット！）
  const topCollar = new THREE.CylinderGeometry(0.044, 0.038, 0.055, 14);
  topCollar.translate(0, tableH - 0.058, 0);
  parts.push(topCollar);

  for (const dir of [-1, 1]) {
    const bLen = spanDepth * 0.44;
    const bracket = new THREE.BoxGeometry(0.042, 0.034, bLen);
    bracket.translate(0, 0, dir * (bLen / 2));
    bracket.rotateX(-dir * 0.09);
    bracket.translate(0, tableH - 0.056, 0);
    parts.push(bracket);
  }

  return safeMerge(parts);
}

/**
 * 2c. 丸角ベベル付きの薄型テーブル天板ユニット（1×1ユニットをスケールしても自然）
 */
function createBeveledUnitTopGeometry() {
  const s = 1.0;
  const r = 0.015;
  const shape = new THREE.Shape();
  shape.moveTo(-s / 2 + r, -s / 2);
  shape.lineTo(s / 2 - r, -s / 2);
  shape.quadraticCurveTo(s / 2, -s / 2, s / 2, -s / 2 + r);
  shape.lineTo(s / 2, s / 2 - r);
  shape.quadraticCurveTo(s / 2, s / 2, s / 2 - r, s / 2);
  shape.lineTo(-s / 2 + r, s / 2);
  shape.quadraticCurveTo(-s / 2, s / 2, -s / 2, s / 2 - r);
  shape.lineTo(-s / 2, -s / 2 + r);
  shape.quadraticCurveTo(-s / 2, -s / 2, -s / 2 + r, -s / 2);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.011, 0);
  return geo;
}

// ============================================================================
// 3. 全97卓・620席＋西窓カウンター＋接地AOシャドウ＋卓上POPを一括生成
// ============================================================================
export function buildAllFurniture(scene, mats) {
  const furnitureGroup = new THREE.Group();
  furnitureGroup.name = 'OASIS_Furniture_620Seats';

  const tables = buildSeatLayout();
  const rand = seededRand(2026);

  const chairs = [];
  const tablePickMeshes = [];
  const tableTentMatrices = [];
  const napkinMatrices = [];

  const topMatrices = [];
  const tableAoMatrices = [];
  const xBaseMatrices = [];
  const tLegMatrices = [];
  const tableGlideMatrices = [];
  const stretcherMatrices = [];
  const seamMatrices = [];

  const dummy = new THREE.Object3D();
  const tableH = 0.72;

  for (const t of tables) {
    const { w, d } = getTableDims(t.seats, t.orientation);
    t.w = w;
    t.d = d;

    const rotY = t.rotY || 0;
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const toWorld = (lx, lz) => ({
      x: t.x + lx * cosR + lz * sinR,
      z: t.z - lx * sinR + lz * cosR,
    });

    // 天板（24mm厚のシャープなメープル天板）
    dummy.position.set(t.x, tableH - 0.012, t.z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(w, 1, d);
    dummy.updateMatrix();
    topMatrices.push(dummy.matrix.clone());

    // テーブル直下のソフト接地AOシャドウ
    dummy.position.set(t.x, 0.008, t.z);
    dummy.rotation.set(-Math.PI / 2, 0, rotY);
    dummy.scale.set(w + 0.38, d + 0.38, 1);
    dummy.updateMatrix();
    tableAoMatrices.push(dummy.matrix.clone());

    // クリック選択用の当たり判定ボックス
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, tableH, d),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.set(t.x, tableH / 2, t.z);
    hitMesh.rotation.y = rotY;
    hitMesh.userData = { type: 'table', table: t };
    furnitureGroup.add(hitMesh);
    tablePickMeshes.push(hitMesh);

    const isVert = t.orientation === 'V';
    const majorLen = isVert ? d : w;
    const minorLen = isVert ? w : d;

    // 連結テーブルの繊細なヘアライン継ぎ目（写真4の隣接天板スリット！）
    if (majorLen > 1.5) {
      const seams = majorLen >= 2.8 ? [-majorLen / 6, majorLen / 6] : [0];
      for (const sOff of seams) {
        const pt = isVert ? toWorld(0, sOff) : toWorld(sOff, 0);
        dummy.position.set(pt.x, tableH + 0.001, pt.z);
        dummy.rotation.set(0, rotY + (isVert ? Math.PI / 2 : 0), 0);
        dummy.scale.set(0.004, 0.002, minorLen - 0.01);
        dummy.updateMatrix();
        seamMatrices.push(dummy.matrix.clone());
      }
    }

    // テーブル脚：2〜4人席は中央アルミダイカストXベース、5人席以上はアルミダイカストT字脚×2〜3
    if (t.seats <= 4) {
      dummy.position.set(t.x, 0, t.z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      xBaseMatrices.push(dummy.matrix.clone());

      // Xベース4先端の黒ゴムアジャスター
      const tipDist = 0.405;
      for (const ang of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]) {
        const tp = toWorld(Math.sin(ang) * tipDist, Math.cos(ang) * tipDist);
        dummy.position.set(tp.x, 0.011, tp.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.036, 0.022, 0.036);
        dummy.updateMatrix();
        tableGlideMatrices.push(dummy.matrix.clone());
      }
    } else {
      const legSets = majorLen >= 2.6 ? 3 : 2;
      const legSpan = majorLen - 0.42;

      // 天板下のスチール横梁レール
      dummy.position.set(t.x, tableH - 0.052, t.z);
      dummy.rotation.set(0, rotY + (isVert ? Math.PI / 2 : 0), 0);
      dummy.scale.set(Math.max(0.4, legSpan), 0.034, 0.038);
      dummy.updateMatrix();
      stretcherMatrices.push(dummy.matrix.clone());

      for (let i = 0; i < legSets; i++) {
        const frac = -0.5 + i / (legSets - 1);
        const offsetMajor = frac * legSpan;
        const localX = isVert ? 0 : offsetMajor;
        const localZ = isVert ? offsetMajor : 0;
        const wp = toWorld(localX, localZ);

        dummy.position.set(wp.x, 0, wp.z);
        dummy.rotation.set(0, rotY + (isVert ? Math.PI / 2 : 0), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tLegMatrices.push(dummy.matrix.clone());

        // T字脚両端の黒ゴムアジャスター
        for (const side of [-1, 1]) {
          const gOff = side * 0.305;
          const gp = isVert ? toWorld(gOff, offsetMajor) : toWorld(offsetMajor, gOff);
          dummy.position.set(gp.x, 0.011, gp.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.038, 0.022, 0.038);
          dummy.updateMatrix();
          tableGlideMatrices.push(dummy.matrix.clone());
        }
      }
    }

    // 印刷済み「OASIS ご利用案内」卓上POP
    if (rand() < 0.30) {
      const pOff = (rand() - 0.5) * (majorLen * 0.44);
      const tp = isVert ? toWorld(0, pOff) : toWorld(pOff, 0);
      dummy.position.set(tp.x, tableH + 0.072, tp.z);
      dummy.rotation.set(0, rotY + (rand() - 0.5) * 0.5, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      tableTentMatrices.push(dummy.matrix.clone());
    }

    // ステンレス製ナプキンディスペンサー
    if (rand() < 0.22) {
      const nOff = (rand() - 0.5) * (majorLen * 0.55);
      const np = isVert ? toWorld(0.14, nOff) : toWorld(nOff, 0.14);
      dummy.position.set(np.x, tableH + 0.055, np.z);
      dummy.rotation.set(0, rotY + (rand() - 0.5) * 0.3, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      napkinMatrices.push(dummy.matrix.clone());
    }

    // 椅子配置（全614脚＋カウンター6脚＝620脚）
    const seatVariant = t.x > 12.2 ? 'olive' : 'burgundy';
    const topCount = Math.ceil(t.seats / 2);
    const botCount = Math.floor(t.seats / 2);
    const chairDist = minorLen / 2 + 0.21;

    const placeRow = (count, sideSign) => {
      if (count <= 0) return;
      const step = majorLen / count;
      for (let i = 0; i < count; i++) {
        const along = -majorLen / 2 + step * (i + 0.5);
        const jitterOut = (rand() - 0.42) * 0.075;
        const jitterSlide = (rand() - 0.5) * 0.036;
        const jitterYaw = (rand() - 0.5) * 0.14;

        let lx, lz, baseRot;
        if (!isVert) {
          lx = along + jitterSlide;
          lz = sideSign * (chairDist + jitterOut);
          baseRot = sideSign === -1 ? 0 : Math.PI;
        } else {
          lx = sideSign * (chairDist + jitterOut);
          lz = along + jitterSlide;
          baseRot = sideSign === -1 ? Math.PI / 2 : -Math.PI / 2;
        }

        const wp = toWorld(lx, lz);
        chairs.push({
          x: wp.x,
          z: wp.z,
          rotY: rotY + baseRot + jitterYaw,
          seatVariant,
          tableId: t.id,
        });
      }
    };

    placeRow(topCount, -1);
    placeRow(botCount, 1);
  }

  // 西窓カウンター（6席）
  const counterLen = COUNTER_SEATS.zEnd - COUNTER_SEATS.zStart + 0.8;
  const counterMidZ = (COUNTER_SEATS.zStart + COUNTER_SEATS.zEnd) / 2;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.036, counterLen), mats.tableTop);
  counterTop.position.set(COUNTER_SEATS.x, 0.74, counterMidZ);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  furnitureGroup.add(counterTop);

  for (let i = 0; i < 5; i++) {
    const bz = COUNTER_SEATS.zStart + (i / 4) * (COUNTER_SEATS.zEnd - COUNTER_SEATS.zStart);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.045, 0.045), mats.chromeSteel);
    br.position.set(COUNTER_SEATS.x - 0.04, 0.70, bz);
    furnitureGroup.add(br);
  }

  const cStep = (COUNTER_SEATS.zEnd - COUNTER_SEATS.zStart) / (COUNTER_SEATS.count - 1);
  for (let i = 0; i < COUNTER_SEATS.count; i++) {
    const cz = COUNTER_SEATS.zStart + i * cStep;
    chairs.push({
      x: COUNTER_SEATS.x + 0.43 + (rand() - 0.5) * 0.05,
      z: cz,
      rotY: -Math.PI / 2 + (rand() - 0.5) * 0.12,
      seatVariant: 'burgundy',
      tableId: 'COUNTER',
    });
  }

  // =========================================================================
  // テーブル InstancedMesh 群
  // =========================================================================
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitPlane = new THREE.PlaneGeometry(1, 1);
  const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const beveledTopGeo = createBeveledUnitTopGeometry();
  const xBaseGeo = createTableXBaseGeometry(tableH);
  const tLegGeo = createTableTLegGeometry(tableH, 0.64);

  const makeInstanced = (geo, mat, matrices, castShadow = true, receiveShadow = true) => {
    const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    furnitureGroup.add(mesh);
    return mesh;
  };

  makeInstanced(beveledTopGeo, mats.tableTop, topMatrices, true, true);
  makeInstanced(unitPlane, mats.contactShadowRect, tableAoMatrices, false, false);
  if (xBaseMatrices.length > 0) {
    makeInstanced(xBaseGeo, mats.chromeSteel, xBaseMatrices, true, true);
  }
  if (tLegMatrices.length > 0) {
    makeInstanced(tLegGeo, mats.chromeSteel, tLegMatrices, true, true);
  }
  if (stretcherMatrices.length > 0) {
    makeInstanced(unitBox, mats.chromeSteel, stretcherMatrices, false, false);
  }
  if (tableGlideMatrices.length > 0) {
    makeInstanced(unitCyl, mats.darkMetal, tableGlideMatrices, false, false);
  }
  if (seamMatrices.length > 0) {
    makeInstanced(unitBox, mats.darkWoodTrim, seamMatrices, false, false);
  }
  if (tableTentMatrices.length > 0) {
    const tentGeo = new THREE.BoxGeometry(0.10, 0.145, 0.042);
    makeInstanced(tentGeo, mats.tableTentMat, tableTentMatrices, true, false);
  }
  if (napkinMatrices.length > 0) {
    const napGeo = new THREE.BoxGeometry(0.095, 0.11, 0.065);
    makeInstanced(napGeo, mats.stainless, napkinMatrices, true, false);
  }

  // =========================================================================
  // 全620脚のプロダクトデザイン品質チェア InstancedMesh 群
  // =========================================================================
  const backrestGeo = createSculptedBackrestGeometry();
  const cushionGeo = createSculptedCushionGeometry();
  const frameGeo = createDesignerChairFrameGeometry();
  const glidesGeo = createChairGlidesGeometry();

  const totalChairs = chairs.length;
  const burgundyChairs = chairs.filter((c) => c.seatVariant === 'burgundy');
  const oliveChairs = chairs.filter((c) => c.seatVariant === 'olive');

  const backrestMesh = new THREE.InstancedMesh(backrestGeo, mats.tableTop, totalChairs);
  backrestMesh.castShadow = true;
  backrestMesh.receiveShadow = true;

  const seatBurgundyMesh = new THREE.InstancedMesh(cushionGeo, mats.chairSeatBurgundy, burgundyChairs.length);
  seatBurgundyMesh.castShadow = true;
  seatBurgundyMesh.receiveShadow = true;

  const seatOliveMesh = new THREE.InstancedMesh(cushionGeo, mats.chairSeatOlive, oliveChairs.length);
  seatOliveMesh.castShadow = true;
  seatOliveMesh.receiveShadow = true;

  const frameMesh = new THREE.InstancedMesh(frameGeo, mats.chromeSteel, totalChairs);
  frameMesh.castShadow = true;
  frameMesh.receiveShadow = true;

  const glidesMesh = new THREE.InstancedMesh(glidesGeo, mats.darkMetal, totalChairs);
  const chairAoMesh = new THREE.InstancedMesh(unitPlane, mats.contactShadowCircle, totalChairs);

  const chairMat = new THREE.Matrix4();
  const qRot = new THREE.Quaternion();
  const vPos = new THREE.Vector3();
  const vScale = new THREE.Vector3(1, 1, 1);
  const yAxis = new THREE.Vector3(0, 1, 0);

  let bIdx = 0;
  let oIdx = 0;

  chairs.forEach((c, idx) => {
    vPos.set(c.x, 0, c.z);
    qRot.setFromAxisAngle(yAxis, c.rotY);
    chairMat.compose(vPos, qRot, vScale);

    backrestMesh.setMatrixAt(idx, chairMat);
    frameMesh.setMatrixAt(idx, chairMat);
    glidesMesh.setMatrixAt(idx, chairMat);

    if (c.seatVariant === 'burgundy') {
      seatBurgundyMesh.setMatrixAt(bIdx++, chairMat);
    } else {
      seatOliveMesh.setMatrixAt(oIdx++, chairMat);
    }

    // 椅子直下のソフト接地AOシャドウ
    dummy.position.set(c.x, 0.009, c.z);
    dummy.rotation.set(-Math.PI / 2, 0, 0);
    dummy.scale.set(0.62, 0.62, 1);
    dummy.updateMatrix();
    chairAoMesh.setMatrixAt(idx, dummy.matrix);
  });

  backrestMesh.instanceMatrix.needsUpdate = true;
  seatBurgundyMesh.instanceMatrix.needsUpdate = true;
  seatOliveMesh.instanceMatrix.needsUpdate = true;
  frameMesh.instanceMatrix.needsUpdate = true;
  glidesMesh.instanceMatrix.needsUpdate = true;
  chairAoMesh.instanceMatrix.needsUpdate = true;

  furnitureGroup.add(
    backrestMesh,
    seatBurgundyMesh,
    seatOliveMesh,
    frameMesh,
    glidesMesh,
    chairAoMesh
  );

  // 選択ハイライトリング
  const highlightMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1, 0.06, 1),
    new THREE.MeshBasicMaterial({
      color: 0xffc857,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  highlightMesh.visible = false;
  furnitureGroup.add(highlightMesh);

  scene.add(furnitureGroup);

  return {
    furnitureGroup,
    tables,
    totalSeats: chairs.length,
    tablePickMeshes,
    highlightTable(table) {
      if (!table) {
        highlightMesh.visible = false;
        return;
      }
      highlightMesh.visible = true;
      highlightMesh.position.set(table.x, tableH + 0.02, table.z);
      highlightMesh.rotation.y = table.rotY || 0;
      highlightMesh.scale.set(table.w + 0.12, 1, table.d + 0.12);
    },
  };
}
