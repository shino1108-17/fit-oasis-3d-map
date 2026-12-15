import * as THREE from 'three';
import { HALL, PILLARS } from '../data/layout.js';
import {
  createCampusExteriorTexture,
  createDigitalSignageTexture,
  createFramedArtTexture,
  createFasciaSignTexture,
  createBadgeSignTexture,
} from '../materials/textures.js';

/**
 * 福岡工業大学 OASIS の高精細建築躯体
 * - 45度斜め石目タイル＋2種モジュラーカーペット＋接地影
 * - 滑らかな曲線コーブ間接照明天井（ExtrudeGeometry＋連続光にじみ＋スプリンクラー／点検口／非常口誘導灯）
 * - 多段モールディング木目柱（曲面ブラケット＋上下ウォールウォッシュ光＋柱頭アッパー光＋足元消火器）
 * - 東側大窓からの繊細な太陽光シャフト（ゴッドレイ）＋窓外の3Dキャンパス並木と校舎
 */
export function buildArchitecture(scene, mats) {
  const archGroup = new THREE.Group();
  archGroup.name = 'OASIS_Architecture';

  const ceilingGroup = new THREE.Group();
  ceilingGroup.name = 'OASIS_Ceiling';

  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'OASIS_Exterior';

  const sunShaftGroup = new THREE.Group();
  sunShaftGroup.name = 'OASIS_SunShafts';

  // 照明シミュレーター用の個別回路コレクション
  const archCircuits = {
    accentLights: [],      // 柱ブラケット・紺壁バックライト
    exitLights: [],        // 非常口誘導灯の緑ポイントライト
    exitFaceMats: [],      // 非常口誘導灯の発光面マテリアル
    signageMat: null,      // デジタルサイネージ画面
    concourseLight: null,  // 北出口先コンコースの照明
  };

  const H = HALL.ceilingH;

  const addBox = (parent, w, h, d, x, y, z, mat, cast = false, recv = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    parent.add(m);
    return m;
  };

  // =========================================================================
  // 1. 床（ベース：45度斜め石目タイル + 客席ゾーン：2種のモジュラーカーペット）
  // =========================================================================
  const baseFloorGeo = new THREE.PlaneGeometry(HALL.width, HALL.depth);
  const baseFloorMat = mats.makeTileMat(HALL.width / 2.2, HALL.depth / 2.2);
  const baseFloor = new THREE.Mesh(baseFloorGeo, baseFloorMat);
  baseFloor.rotation.x = -Math.PI / 2;
  baseFloor.receiveShadow = true;
  archGroup.add(baseFloor);

  // カットアウェイ俯瞰用の落ち着いた建築台座（建物のすぐ外周を綺麗に縁取る）
  const plinthOuter = new THREE.Mesh(
    new THREE.BoxGeometry(HALL.width + 1.4, 0.35, HALL.depth + 1.4),
    new THREE.MeshStandardMaterial({ color: 0x3b3f47, roughness: 0.85 })
  );
  plinthOuter.position.set(0, -0.18, 0);
  archGroup.add(plinthOuter);

  const addCarpetPatch = (x1, x2, z1, z2, variant = 'burgundy') => {
    const w = x2 - x1;
    const d = z2 - z1;
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    // 6x6タイル＝3.0m周期で自然な大判パターンに
    const mat =
      variant === 'burgundy'
        ? mats.makeCarpetBurgundyMat(w / 3.0, d / 3.0)
        : mats.makeCarpetTerracottaMat(w / 3.0, d / 3.0);

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, 0.004, cz);
    mesh.receiveShadow = true;
    archGroup.add(mesh);

    // 境界のアルミ見切り条（微細なエッジ光沢）
    const edges = [
      [w, 0.036, cx, z1],
      [w, 0.036, cx, z2],
      [0.036, d, x1, cz],
      [0.036, d, x2, cz],
    ];
    for (const [ew, ed, ex, ez] of edges) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(ew, 0.008, ed), mats.stainless);
      strip.position.set(ex, 0.005, ez);
      archGroup.add(strip);
    }
  };

  // 左エリア・中央通路東縁: ワインレッド × チャコール渦模様カーペット
  addCarpetPatch(-18.6, -3.55, -23.5, -3.0, 'burgundy');
  addCarpetPatch(-14.25, -3.55, -3.0, 7.55, 'burgundy');
  addCarpetPatch(0.85, 5.5, -23.5, 2.8, 'burgundy');
  // 右エリア・南側区画: テラコッタ × スレート細縞ヘザーカーペット
  addCarpetPatch(5.5, 18.6, -23.5, 16.5, 'terracotta');

  // キッチン前の床誘導ライン＆足元ステッカー（写真3）
  const addFloorLine = (x1, z1, x2, z2, color) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(len, 0.052),
      new THREE.MeshStandardMaterial({ color, roughness: 0.42 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = -Math.atan2(dz, dx);
    mesh.position.set((x1 + x2) / 2, 0.008, (z1 + z2) / 2);
    archGroup.add(mesh);
  };
  addFloorLine(-12.6, 12.2, -12.6, 17.2, 0xd8b434);
  addFloorLine(-12.6, 17.2, 6.2, 17.2, 0xd8b434);
  addFloorLine(-11.4, 13.0, -11.4, 16.4, 0x2e6842);
  addFloorLine(-11.4, 16.4, 6.2, 16.4, 0x2e6842);

  const decalPositions = [
    [-12.6, 14.5, 0xd8b434],
    [-12.6, 16.2, 0xd8b434],
    [-9.2, 17.2, 0xd8b434],
    [-3.2, 17.2, 0xd8b434],
    [2.5, 17.2, 0xd8b434],
    [-11.4, 15.2, 0x2e6842],
    [-6.2, 16.4, 0x2e6842],
    [0.5, 16.4, 0x2e6842],
  ];
  for (const [dx, dz, col] of decalPositions) {
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.38 })
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(dx, 0.010, dz);
    archGroup.add(decal);
    const ring = new THREE.Mesh(
      new THREE.PlaneGeometry(0.24, 0.24),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(dx, 0.011, dz);
    archGroup.add(ring);
  }

  // =========================================================================
  // 2. 外壁・フルハイト大窓・カーテンボックス・自動ドア
  // =========================================================================
  const eastWindowStart = -23.6;
  const eastWindowEnd = 17.6;
  const eastBayCount = 9;
  const eastBayStep = (eastWindowEnd - eastWindowStart) / eastBayCount;

  // 東窓・腰壁（ダーク巾木＋オーク腰パネル＋窓台カウンター）＋上部カーテンボックス
  addBox(archGroup, 0.34, 0.42, eastWindowEnd - eastWindowStart, 19.0, 0.21, (eastWindowStart + eastWindowEnd) / 2, mats.oakPanel, false, true);
  addBox(archGroup, 0.42, 0.04, eastWindowEnd - eastWindowStart, 18.96, 0.43, (eastWindowStart + eastWindowEnd) / 2, mats.counterTopCream, false, true);
  addBox(archGroup, 0.36, 0.42, eastWindowEnd - eastWindowStart, 19.0, H - 0.21, (eastWindowStart + eastWindowEnd) / 2, mats.wallCream, false, true);
  // 窓際カーテンボックス（写真4右上の溝）
  addBox(archGroup, 0.28, 0.16, eastWindowEnd - eastWindowStart, 18.55, H - 0.08, (eastWindowStart + eastWindowEnd) / 2, mats.ceilingWhite, false, true);

  for (let i = 0; i <= eastBayCount; i++) {
    const pz = eastWindowStart + i * eastBayStep;
    addBox(archGroup, 0.56, H, 0.62, 18.88, H / 2, pz, mats.wallCream, true, true);
    addBox(archGroup, 0.58, 1.05, 0.64, 18.88, 0.525, pz, mats.oakPanel, false, true);
    addBox(archGroup, 0.60, 0.06, 0.66, 18.88, 1.06, pz, mats.darkWoodTrim, false, true);
    addBox(archGroup, 0.60, 0.09, 0.66, 18.88, 0.045, pz, mats.darkWoodTrim, false, true);

    if (i < eastBayCount) {
      const midZ = pz + eastBayStep / 2;
      const glassW = eastBayStep - 0.62;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(glassW, H - 0.84), mats.glass);
      pane.rotation.y = -Math.PI / 2;
      pane.position.set(19.02, 0.42 + (H - 0.84) / 2, midZ);
      archGroup.add(pane);

      // 細かなアルミ縦・横マリオン
      addBox(archGroup, 0.08, H - 0.84, 0.055, 19.0, 0.42 + (H - 0.84) / 2, midZ, mats.windowMullion);
      addBox(archGroup, 0.08, 0.055, glassW, 19.0, 2.45, midZ, mats.windowMullion);

      // 東窓から客席へ斜めに差し込む極めて繊細な太陽光シャフト（ゴッドレイ）
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(glassW * 0.78, 5.2), mats.sunShaftMat);
      shaft.position.set(16.6, 1.75, midZ);
      shaft.rotation.y = -Math.PI / 2;
      shaft.rotation.x = 0.48;
      sunShaftGroup.add(shaft);
    }
  }

  // 東壁・南東入口（Z = 17.6 〜 24.0）
  addBox(archGroup, 0.32, H, 1.2, 19.0, H / 2, 18.2, mats.wallCream, true, true);
  addBox(archGroup, 0.32, H, 2.0, 19.0, H / 2, 23.0, mats.wallCream, true, true);
  addBox(archGroup, 0.32, H - 2.45, 3.2, 19.0, 2.45 + (H - 2.45) / 2, 20.4, mats.wallCream);
  buildAutomaticDoor(archGroup, mats, 19.0, 20.4, 3.2, Math.PI / 2);

  // 西壁（X = -19.0）: 北西大窓＋バーチカルブラインド + 「壁」ブロック + 南西外壁
  const westWinStart = -23.6;
  const westWinEnd = -3.2;
  const westBays = 5;
  const westStep = (westWinEnd - westWinStart) / westBays;
  addBox(archGroup, 0.32, 0.92, westWinEnd - westWinStart, -19.0, 0.46, (westWinStart + westWinEnd) / 2, mats.wallCream);
  addBox(archGroup, 0.38, 0.04, westWinEnd - westWinStart, -18.96, 0.93, (westWinStart + westWinEnd) / 2, mats.counterTopCream);
  addBox(archGroup, 0.35, 0.42, westWinEnd - westWinStart, -19.0, H - 0.21, (westWinStart + westWinEnd) / 2, mats.wallCream);

  for (let i = 0; i <= westBays; i++) {
    const pz = westWinStart + i * westStep;
    addBox(archGroup, 0.52, H, 0.55, -18.88, H / 2, pz, mats.wallCream, true, true);
    if (i < westBays) {
      const midZ = pz + westStep / 2;
      const gw = westStep - 0.55;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(gw, H - 1.34), mats.glass);
      pane.rotation.y = Math.PI / 2;
      pane.position.set(-19.02, 0.92 + (H - 1.34) / 2, midZ);
      archGroup.add(pane);
      addBox(archGroup, 0.08, H - 1.34, 0.055, -19.0, 0.92 + (H - 1.34) / 2, midZ, mats.windowMullion);
      addBox(archGroup, 0.08, 0.055, gw, -19.0, 2.45, midZ, mats.windowMullion);

      // 白いバーチカルブラインド（写真1左奥）
      if (i === 0 || i === 1) {
        for (let b = 0; b < 9; b++) {
          const bz = pz + 0.35 + b * 0.11;
          const slat = new THREE.Mesh(new THREE.PlaneGeometry(0.10, H - 1.4), mats.blinds);
          slat.rotation.y = Math.PI / 2 + 0.32;
          slat.position.set(-18.82, 0.94 + (H - 1.4) / 2, bz);
          archGroup.add(slat);
        }
      }
    }
  }

  // 西中央「壁」ブロック
  addBox(archGroup, 4.7, H, 10.6, -16.65, H / 2, 2.3, mats.wallCream, true, true);
  addBox(archGroup, 0.06, 1.15, 10.62, -14.28, 0.575, 2.3, mats.oakPanel);
  addBox(archGroup, 0.09, 0.05, 10.64, -14.28, 1.16, 2.3, mats.darkWoodTrim);
  addBox(archGroup, 4.72, 1.15, 0.06, -16.65, 0.575, 7.62, mats.oakPanel);
  addBox(archGroup, 4.72, 1.15, 0.06, -16.65, 0.575, -3.02, mats.oakPanel);
  addBox(archGroup, 0.32, H, 16.4, -19.0, H / 2, 15.8, mats.wallCream);

  // 北壁（Z = -24.0）: 紺色アクセントウォール×2 + 北出口 + サイネージ + 額装アート + 非常口灯
  addBox(archGroup, 6.0, H, 0.34, -16.0, H / 2, -24.0, mats.wallCream);
  addBox(archGroup, 6.0, 0.11, 0.38, -16.0, 0.055, -23.98, mats.darkWoodTrim);

  // デジタルサイネージ（写真1北西壁）
  addBox(archGroup, 1.06, 1.56, 0.09, -16.2, 2.1, -23.78, mats.darkMetal);
  const signageMat = new THREE.MeshBasicMaterial({ map: createDigitalSignageTexture() });
  archCircuits.signageMat = signageMat;
  const signScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.44), signageMat);
  signScreen.position.set(-16.2, 2.1, -23.725);
  archGroup.add(signScreen);

  buildNavyFeatureWall(archGroup, mats, -13.0, -4.6, -24.0, H, archCircuits.accentLights);
  addBox(archGroup, 1.2, H, 0.34, -4.0, H / 2, -24.0, mats.wallCream);
  addBox(archGroup, 4.2, H - 2.55, 0.34, -1.3, 2.55 + (H - 2.55) / 2, -24.0, mats.wallCream);
  buildAutomaticDoor(archGroup, mats, -1.3, -23.95, 4.2, 0);

  // 北出口・南入口・東入口の光る緑の非常口誘導灯（停電・全消灯時に緑の光を落とす！）
  buildExitSign(archGroup, mats, -1.3, 2.74, -23.74, 0, archCircuits);
  buildExitSign(archGroup, mats, 14.4, 2.72, 23.72, Math.PI, archCircuits);
  buildExitSign(archGroup, mats, 18.74, 2.66, 20.4, -Math.PI / 2, archCircuits);

  addBox(archGroup, 4.4, H, 0.34, 3.0, H / 2, -24.0, mats.wallCream);
  buildNavyFeatureWall(archGroup, mats, 5.2, 14.0, -24.0, H, archCircuits.accentLights);
  addBox(archGroup, 5.0, H, 0.34, 16.5, H / 2, -24.0, mats.wallCream);

  // 北東角の額装アート＋下部空調レジスター（写真4右奥の換気グリルまで再現！）
  addBox(archGroup, 0.85, 0.95, 0.05, 16.3, 2.15, -23.8, mats.darkWoodTrim);
  const artNE = new THREE.Mesh(
    new THREE.PlaneGeometry(0.75, 0.85),
    new THREE.MeshStandardMaterial({ map: createFramedArtTexture(2), roughness: 0.45 })
  );
  artNE.position.set(16.3, 2.15, -23.76);
  archGroup.add(artNE);
  // 下部のアルミ給気グリル（写真4奥の額の下にある細長いルーバー）
  addBox(archGroup, 1.35, 0.42, 0.04, 16.3, 1.22, -23.81, mats.chromeSteel);
  addBox(archGroup, 1.22, 0.32, 0.05, 16.3, 1.22, -23.80, mats.darkVent);

  // 北西額装アート2点（写真1左奥）
  for (let a = 0; a < 2; a++) {
    const ax = -14.8 + a * 1.15;
    addBox(archGroup, 0.72, 0.72, 0.04, ax, 2.05, -23.8, mats.darkWoodTrim);
    const artNW = new THREE.Mesh(
      new THREE.PlaneGeometry(0.62, 0.62),
      new THREE.MeshStandardMaterial({ map: createFramedArtTexture(a + 1), roughness: 0.45 })
    );
    artNW.position.set(ax, 2.05, -23.77);
    archGroup.add(artNW);
  }

  // 南壁（Z = +24.0）
  addBox(archGroup, 31.2, H, 0.34, -3.4, H / 2, 24.0, mats.wallCream);
  addBox(archGroup, 2.4, H, 0.34, 17.8, H / 2, 24.0, mats.wallCream);
  addBox(archGroup, 4.4, H - 2.55, 0.34, 14.4, 2.55 + (H - 2.55) / 2, 24.0, mats.wallCream);
  buildAutomaticDoor(archGroup, mats, 14.4, 23.95, 4.4, Math.PI);

  const oasisBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.68),
    new THREE.MeshStandardMaterial({
      map: createFasciaSignTexture('RESTAURANT OASIS', '#183370'),
      roughness: 0.35,
    })
  );
  oasisBanner.position.set(14.4, 3.12, 23.78);
  oasisBanner.rotation.y = Math.PI;
  archGroup.add(oasisBanner);

  // =========================================================================
  // 3. 3本の大型木目柱（多段笠木・曲面ブラケット・上下光にじみ・消火器・接地AO影）＋青い円柱
  // =========================================================================
  PILLARS.forEach((p, idx) => {
    if (p.type === 'wood-square') {
      buildWoodPillar(archGroup, mats, p.x, p.z, p.w, p.d, H, idx === 1, archCircuits.accentLights);
    } else if (p.type === 'blue-round') {
      buildBlueRoundPillar(archGroup, mats, p.x, p.z, p.r, H);
    }
  });

  // =========================================================================
  // 4. 曲線木製パーティション（仕切り）
  // =========================================================================
  buildPartitionStraight(archGroup, mats, -14.3, 7.6, -9.2, 7.6, 1.32);
  buildPartitionCurve(archGroup, mats, [
    new THREE.Vector3(-8.4, 0, 7.5),
    new THREE.Vector3(-6.4, 0, 6.2),
    new THREE.Vector3(-4.2, 0, 5.4),
  ], 1.32);
  buildPartitionStraight(archGroup, mats, -18.8, 10.6, -14.5, 10.6, 1.25);

  buildPartitionCurve(archGroup, mats, [
    new THREE.Vector3(1.15, 0, 3.2),
    new THREE.Vector3(3.0, 0, 4.6),
    new THREE.Vector3(4.3, 0, 6.9),
  ], 1.32);
  buildPartitionStraight(archGroup, mats, 4.35, 6.9, 4.35, 15.6, 1.32);
  buildPartitionCurve(archGroup, mats, [
    new THREE.Vector3(4.35, 0, 15.6),
    new THREE.Vector3(4.65, 0, 16.45),
    new THREE.Vector3(5.6, 0, 16.65),
  ], 1.32);
  buildPartitionStraight(archGroup, mats, 5.6, 16.65, 18.4, 16.65, 1.32);

  // =========================================================================
  // 5. 高精細曲線天井（滑らかコーブ＋光にじみ＋スプリンクラー／火災報知器／点検口）
  // =========================================================================
  buildSignatureCeiling(ceilingGroup, mats, H);

  // =========================================================================
  // 6. 窓の外のリアルな3Dキャンパス風景（3D並木・舗装歩道・校舎群＋遠景空）
  // =========================================================================
  const { skyMat: exteriorSkyMat, concourseGlow } = buildCampus3DExterior(exteriorGroup, mats);
  archCircuits.concourseLight = concourseGlow;

  scene.add(archGroup);
  scene.add(ceilingGroup);
  scene.add(exteriorGroup);
  scene.add(sunShaftGroup);

  return { archGroup, ceilingGroup, exteriorGroup, sunShaftGroup, exteriorSkyMat, archCircuits };
}

/**
 * 光る緑の非常口誘導灯（停電・全消灯時に緑の非常灯光を周囲へ落とす実光源付き！）
 */
function buildExitSign(parent, mats, x, y, z, rotY, circuits) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.20, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xe8eae8, roughness: 0.4 })
  );
  g.add(box);

  const exitTex = createBadgeSignTexture('非常口 EXIT', '#0d8a4b', '#ffffff');
  const faceMat = new THREE.MeshStandardMaterial({
    map: exitTex,
    emissiveMap: exitTex,
    emissive: new THREE.Color(0x52ff9a),
    emissiveIntensity: 1.5,
    roughness: 0.3,
    toneMapped: false,
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.16), faceMat);
  face.position.z = 0.032;
  g.add(face);

  // 非常口灯が周囲のドア・床へ落とすほのかな緑光（全消灯時に劇的にリアル！）
  const greenLight = new THREE.PointLight(0x28e878, 3.2, 9.5, 1.75);
  greenLight.position.set(0, -0.15, 0.45);
  greenLight.userData.baseIntensity = 3.2;
  g.add(greenLight);

  if (circuits) {
    circuits.exitFaceMats.push(faceMat);
    circuits.exitLights.push(greenLight);
  }

  parent.add(g);
}

/**
 * 紺色の背面アクセントウォール + 4枚の縦木目パネル + 黄金バックライト光にじみ
 */
function buildNavyFeatureWall(parent, mats, x1, x2, z, H, accentLights) {
  const w = x2 - x1;
  const cx = (x1 + x2) / 2;

  const bg = new THREE.Mesh(new THREE.BoxGeometry(w, H, 0.34), mats.navyAccentWall);
  bg.position.set(cx, H / 2, z);
  bg.receiveShadow = true;
  parent.add(bg);

  const panelCount = 4;
  const totalPanelW = w * 0.76;
  const gap = 0.14;
  const panelW = (totalPanelW - gap * (panelCount - 1)) / panelCount;
  const startX = cx - totalPanelW / 2 + panelW / 2;
  const panelH = 2.48;

  for (let i = 0; i < panelCount; i++) {
    const px = startX + i * (panelW + gap);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(panelW, panelH, 0.13), mats.oakPanel);
    panel.position.set(px, panelH / 2, z + 0.22);
    panel.castShadow = true;
    panel.receiveShadow = true;
    parent.add(panel);

    if (i < panelCount - 1) {
      const slitX = px + panelW / 2 + gap / 2;
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.065, panelH - 0.12, 0.04), mats.warmGlow);
      slit.position.set(slitX, panelH / 2, z + 0.19);
      parent.add(slit);

      // 紺壁に柔らかく滲む黄金バックライト
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.46, panelH + 0.2), mats.washHourglass);
      halo.position.set(slitX, panelH / 2, z + 0.175);
      parent.add(halo);
    }
  }
  for (const edgeX of [cx - totalPanelW / 2 - 0.05, cx + totalPanelW / 2 + 0.05]) {
    const edgeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.05, panelH - 0.16, 0.04), mats.warmGlow);
    edgeGlow.position.set(edgeX, panelH / 2, z + 0.18);
    parent.add(edgeGlow);
  }

  const light = new THREE.PointLight(0xffc978, 10, 11, 1.6);
  light.position.set(cx, 1.85, z + 1.2);
  light.userData.baseIntensity = 10;
  parent.add(light);
  if (accentLights) accentLights.push(light);
}

/**
 * 写真1・写真4の象徴的な木目柱（多段笠木モールディング・曲面ブラケット・上下ウォールウォッシュ・足元消火器・接地影）
 */
function buildWoodPillar(parent, mats, x, z, w, d, H, withFireExtinguisher = false, accentLights = null) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const woodH = 2.52;

  // 接地AOシャドウ（柱の足元に柔らかな環境遮蔽影）
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.72, d + 0.72), mats.contactShadowRect);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.008;
  g.add(ao);

  // 下部2段ダークウォルナット巾木
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.11, d + 0.08), mats.darkWoodTrim);
  base1.position.y = 0.055;
  g.add(base1);
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.05, d + 0.04), mats.darkWoodTrim);
  base2.position.y = 0.135;
  g.add(base2);

  // 本体オーク木目クラッディング
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(w, woodH - 0.16, d), mats.oakPanel);
  shaft.position.y = 0.16 + (woodH - 0.16) / 2;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  g.add(shaft);

  // 上部3段コーニス笠木モールディング（写真1右上の緻密な段差！）
  const cap1 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.05, d + 0.06), mats.darkWoodTrim);
  cap1.position.y = woodH - 0.02;
  g.add(cap1);
  const cap2 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.07, d + 0.14), mats.darkWoodTrim);
  cap2.position.y = woodH + 0.04;
  cap2.castShadow = true;
  g.add(cap2);
  const cap3 = new THREE.Mesh(new THREE.BoxGeometry(w + 0.10, 0.04, d + 0.10), mats.oakPanel);
  cap3.position.y = woodH + 0.095;
  g.add(cap3);

  // 上部白漆喰柱頭
  const upperH = H - woodH;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(w - 0.08, upperH, d - 0.08), mats.wallCream);
  upper.position.y = woodH + upperH / 2;
  g.add(upper);

  // アッパーライト発光帯＋4面の白い柱頭を暖かく照らし上げる黄金グラデーション（写真1・写真4）
  const upGlow = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.035, d + 0.02), mats.warmGlow);
  upGlow.position.y = woodH + 0.115;
  g.add(upGlow);

  const washH = Math.min(0.95, upperH - 0.1);
  const washY = woodH + 0.12 + washH / 2;
  const faceWashData = [
    [-(w - 0.06) / 2, washY, 0, -Math.PI / 2, d - 0.06],
    [(w - 0.06) / 2,  washY, 0, Math.PI / 2,  d - 0.06],
    [0, washY, (d - 0.06) / 2,  0,            w - 0.06],
    [0, washY, -(d - 0.06) / 2, Math.PI,      w - 0.06],
  ];
  for (const [fx, fy, fz, ry, fw] of faceWashData) {
    const uw = new THREE.Mesh(new THREE.PlaneGeometry(fw, washH), mats.washUplight);
    uw.position.set(fx, fy, fz);
    uw.rotation.y = ry;
    g.add(uw);
  }

  // 通路側（-X面）: シルバー縦プレート＋曲面曇りガラスブラケット照明＋上下砂時計ウォールウォッシュ光（写真1！）
  const trimCorridor = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1.56, 0.14), mats.stainless);
  trimCorridor.position.set(-w / 2 - 0.01, 1.52, 0);
  g.add(trimCorridor);

  // 曲面ブラケットシェード（半円柱で柔らかく立体的に）
  const sconce = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.56, 16, 1, false, Math.PI, Math.PI),
    mats.frostedGlass
  );
  sconce.position.set(-w / 2 - 0.015, 1.52, 0);
  g.add(sconce);

  for (const dy of [-0.27, 0.27]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.24), mats.stainless);
    band.position.set(-w / 2 - 0.06, 1.52 + dy, 0);
    g.add(band);
  }

  // 写真1の柱木目にクッキリ美しく広がる上下砂時計型の暖かい光溜まり！
  const hourglass = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.95), mats.washHourglass);
  hourglass.position.set(-w / 2 - 0.008, 1.52, 0);
  hourglass.rotation.y = -Math.PI / 2;
  g.add(hourglass);

  // 客席側（+X, +Z, -Z面）: 2本の縦スリット間接照明（シルバー溝枠付き）
  const addVerticalSlits = (faceAxis, sign) => {
    for (const offset of [-0.27, 0.27]) {
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(
          faceAxis === 'x' ? 0.028 : 0.062,
          woodH - 0.28,
          faceAxis === 'z' ? 0.028 : 0.062
        ),
        mats.warmGlow
      );
      if (faceAxis === 'x') {
        slit.position.set(sign * (w / 2 + 0.01), woodH / 2 + 0.05, offset);
      } else {
        slit.position.set(offset, woodH / 2 + 0.05, sign * (d / 2 + 0.01));
      }
      g.add(slit);
    }
  };
  addVerticalSlits('x', 1);
  addVerticalSlits('z', 1);
  addVerticalSlits('z', -1);

  // 柱周囲の暖かい実照明
  const pillarLight = new THREE.PointLight(0xffcb7a, 11, 10, 1.65);
  pillarLight.position.set(-w / 2 - 0.42, 1.95, 0);
  pillarLight.userData.baseIntensity = 11;
  g.add(pillarLight);
  if (accentLights) accentLights.push(pillarLight);

  // 写真1の2本目柱の足元にある赤い消火器ディテール！
  if (withFireExtinguisher) {
    const ext = new THREE.Group();
    ext.position.set(-w / 2 - 0.18, 0, -d / 2 + 0.22);
    const redMat = new THREE.MeshPhysicalMaterial({ color: 0xc21e1e, roughness: 0.28, clearcoat: 0.5 });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.42, 16), redMat);
    tank.position.y = 0.21;
    tank.castShadow = true;
    ext.add(tank);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), redMat);
    dome.position.y = 0.42;
    ext.add(dome);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.11, 10), mats.darkMetal);
    nozzle.position.y = 0.51;
    ext.add(nozzle);
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.077, 0.077, 0.14, 16, 1, true, -0.8, 1.6),
      new THREE.MeshStandardMaterial({ color: 0xf2f0e6, roughness: 0.5 })
    );
    label.position.y = 0.24;
    ext.add(label);
    g.add(ext);
  }

  parent.add(g);
}

/**
 * レジ広場の象徴的な青い円柱（接地AO影＋天井リング照明）
 */
function buildBlueRoundPillar(parent, mats, x, z, r, H) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const ao = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.1, r * 3.1), mats.contactShadowCircle);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.008;
  g.add(ao);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, 0.16, 40), mats.stainless);
  base.position.y = 0.08;
  g.add(base);

  const col = new THREE.Mesh(new THREE.CylinderGeometry(r, r, H - 0.16, 44), mats.bluePillar);
  col.position.y = 0.16 + (H - 0.16) / 2;
  col.castShadow = true;
  col.receiveShadow = true;
  g.add(col);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.06, 0.036, 12, 44), mats.warmGlow);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = H - 0.12;
  g.add(ring);

  parent.add(g);
}

function buildAutomaticDoor(parent, mats, x, z, width, rotY) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const doorH = 2.45;
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(width, 0.14, 0.16), mats.stainless);
  frameTop.position.set(0, doorH, 0);
  g.add(frameTop);

  for (const sx of [-width / 2, width / 2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, doorH, 0.16), mats.stainless);
    post.position.set(sx, doorH / 2, 0);
    g.add(post);
  }

  const leafW = (width - 0.24) / 2;
  for (const dir of [-1, 1]) {
    const lx = dir * (leafW / 2 + 0.01);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(leafW - 0.12, doorH - 0.24), mats.glass);
    pane.position.set(lx, doorH / 2, 0);
    g.add(pane);

    const stile = new THREE.Mesh(new THREE.BoxGeometry(0.05, doorH, 0.05), mats.stainless);
    stile.position.set(dir * 0.03, doorH / 2, 0);
    g.add(stile);

    const safetyStripe = new THREE.Mesh(
      new THREE.BoxGeometry(leafW - 0.14, 0.045, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.4 })
    );
    safetyStripe.position.set(lx, 1.15, 0.01);
    g.add(safetyStripe);
  }

  const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.07, 0.10), mats.darkVent);
  sensor.position.set(0, doorH + 0.08, 0.08);
  g.add(sensor);

  // ダーク玄関マット（アルミ縁付き）
  const matFrame = new THREE.Mesh(new THREE.BoxGeometry(width - 0.34, 0.012, 1.46), mats.chromeSteel);
  matFrame.position.set(0, 0.006, 0.85);
  g.add(matFrame);
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.42, 0.015, 1.38),
    new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.96 })
  );
  mat.position.set(0, 0.009, 0.85);
  mat.receiveShadow = true;
  g.add(mat);

  parent.add(g);
}

function buildPartitionStraight(parent, mats, x1, z1, x2, z2, height) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  const angle = Math.atan2(dx, dz);

  const g = new THREE.Group();
  g.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
  g.rotation.y = angle;

  // パーティション足元ダーク巾木
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, len), mats.darkWoodTrim);
  base.position.y = 0.04;
  g.add(base);

  const lowerH = height * 0.72;
  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.14, lowerH - 0.08, len), mats.oakPanel);
  lower.position.y = 0.08 + (lowerH - 0.08) / 2;
  lower.castShadow = true;
  lower.receiveShadow = true;
  g.add(lower);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, len + 0.04), mats.darkWoodTrim);
  cap.position.y = lowerH + 0.03;
  g.add(cap);

  const glassH = height - lowerH - 0.06;
  if (glassH > 0.08) {
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.022, glassH, len - 0.06), mats.glass);
    screen.position.y = lowerH + 0.06 + glassH / 2;
    g.add(screen);
  }

  parent.add(g);
}

function buildPartitionCurve(parent, mats, controlPoints, height) {
  const curve = new THREE.CatmullRomCurve3(controlPoints);
  const pts = curve.getPoints(14);
  for (let i = 0; i < pts.length - 1; i++) {
    buildPartitionStraight(parent, mats, pts[i].x, pts[i].z, pts[i + 1].x, pts[i + 1].z, height);
  }
}

/**
 * 滑らかな曲線コーブ間接照明天井＋ダウンライト（暗バッフル付き）＋点検口・火災報知器・スプリンクラー
 */
function buildSignatureCeiling(ceilingGroup, mats, H) {
  // 1. ベース上天井スラブ
  const mainSlab = new THREE.Mesh(new THREE.PlaneGeometry(HALL.width, HALL.depth), mats.ceilingWhite);
  mainSlab.rotation.x = Math.PI / 2;
  mainSlab.position.y = H;
  ceilingGroup.add(mainSlab);

  // 2. 中央通路上の滑らかな曲線下がり天井
  const corrCurveLeft = [];
  const corrCurveRight = [];
  const cPts = 56;
  for (let i = 0; i <= cPts; i++) {
    const t = i / cPts;
    const z = -24.0 + t * 35.0;
    const bow = Math.sin(t * Math.PI) * 0.58;
    corrCurveLeft.push(new THREE.Vector2(-3.85 - bow * 0.15, z));
    corrCurveRight.push(new THREE.Vector2(1.15 + bow * 0.48, z));
  }
  const corrShape = new THREE.Shape();
  corrShape.moveTo(corrCurveLeft[0].x, corrCurveLeft[0].y);
  for (let i = 1; i <= cPts; i++) corrShape.lineTo(corrCurveLeft[i].x, corrCurveLeft[i].y);
  for (let i = cPts; i >= 0; i--) corrShape.lineTo(corrCurveRight[i].x, corrCurveRight[i].y);
  corrShape.closePath();

  const corrGeo = new THREE.ExtrudeGeometry(corrShape, { depth: 0.42, bevelEnabled: false });
  corrGeo.rotateX(Math.PI / 2);
  const corrMesh = new THREE.Mesh(corrGeo, mats.ceilingWhite);
  corrMesh.position.y = H;
  ceilingGroup.add(corrMesh);

  for (let i = 2; i < cPts - 2; i += 4) {
    const pL = corrCurveLeft[i];
    const pR = corrCurveRight[i];
    const pLNext = corrCurveLeft[Math.min(cPts, i + 2)];
    const yawL = Math.atan2(pLNext.x - pL.x, pLNext.y - pL.y);

    const ventL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 1.55), mats.darkVent);
    ventL.position.set(pL.x + 0.34, H - 0.425, pL.y);
    ventL.rotation.y = yawL;
    ceilingGroup.add(ventL);

    const ventR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 1.35), mats.darkVent);
    ventR.position.set(pR.x - 0.34, H - 0.425, pR.y);
    ceilingGroup.add(ventR);

    if (i % 8 === 2) {
      const spk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.025, 22),
        new THREE.MeshStandardMaterial({ color: 0xc8cbd0, roughness: 0.72 })
      );
      spk.position.set((pL.x + pR.x) / 2 - 0.15, H - 0.425, pL.y);
      ceilingGroup.add(spk);
    }
  }

  // 3. 通路西側の横リブ格子天井（写真1左中：リブ間に奥行き影を作る）
  for (let z = -22.5; z <= 5.5; z += 1.25) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.30, 0.22), mats.ceilingWhite);
    rib.position.set(-6.1, H - 0.15, z);
    ceilingGroup.add(rib);
  }
  const westRibEdge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 29.0), mats.ceilingWhite);
  westRibEdge.position.set(-8.4, H - 0.16, -8.5);
  ceilingGroup.add(westRibEdge);

  // 4. 東側客席上の滑らかな大曲線コーブ天井＋連続黄金チューブ＋天井面への暖かい間接光にじみ！
  const eastArcPts = [];
  const eastArc3D = [];
  const ePts = 72;
  for (let i = 0; i <= ePts; i++) {
    const t = i / ePts;
    const z = -23.5 + t * 39.5;
    const arcX = 10.6 + Math.sin(t * Math.PI) * 2.75;
    eastArcPts.push(new THREE.Vector2(arcX, z));
    eastArc3D.push(new THREE.Vector3(arcX + 0.05, H - 0.24, z));
  }

  const eastShape = new THREE.Shape();
  eastShape.moveTo(2.0, -23.5);
  for (const pt of eastArcPts) eastShape.lineTo(pt.x, pt.y);
  eastShape.lineTo(2.0, 16.0);
  eastShape.closePath();

  const eastSoffitGeo = new THREE.ExtrudeGeometry(eastShape, { depth: 0.36, bevelEnabled: false });
  eastSoffitGeo.rotateX(Math.PI / 2);
  const eastSoffitMesh = new THREE.Mesh(eastSoffitGeo, mats.ceilingWhite);
  eastSoffitMesh.position.y = H;
  ceilingGroup.add(eastSoffitMesh);

  // 連続黄金間接照明チューブ
  const coveCurve = new THREE.CatmullRomCurve3(eastArc3D);
  const coveTube = new THREE.Mesh(
    new THREE.TubeGeometry(coveCurve, 80, 0.05, 8, false),
    mats.warmGlow
  );
  ceilingGroup.add(coveTube);

  // 天井スラブ面へ暖色が滲むコーブライト・ウォッシュ帯（写真4天井の黄金グラデ！）
  const washGeo = new THREE.BufferGeometry();
  const wPositions = [];
  const wUvs = [];
  const wIndices = [];
  for (let i = 0; i <= ePts; i++) {
    const pt = eastArcPts[i];
    wPositions.push(pt.x + 0.02, H - 0.012, pt.y);
    wPositions.push(pt.x + 2.45, H - 0.012, pt.y);
    wUvs.push(0.5, 1.0); // 下端（高輝度）
    wUvs.push(0.5, 0.0); // 外端（透明）
    if (i < ePts) {
      const base = i * 2;
      wIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }
  washGeo.setAttribute('position', new THREE.Float32BufferAttribute(wPositions, 3));
  washGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wUvs, 2));
  washGeo.setIndex(wIndices);
  const coveWashMesh = new THREE.Mesh(washGeo, mats.washUplight);
  ceilingGroup.add(coveWashMesh);

  // 柱ライン沿いのコーブ間接照明
  const innerCove = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 39.4), mats.warmGlow);
  innerCove.position.set(2.06, H - 0.24, -3.75);
  ceilingGroup.add(innerCove);

  // 東窓際の空調ラインスリット
  for (let z = -21.5; z <= 14.5; z += 3.2) {
    const eVent = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 2.2), mats.darkVent);
    eVent.position.set(17.4, H - 0.02, z);
    ceilingGroup.add(eVent);
  }

  // 5. 全域の埋め込みダウンライト（外枠＋暗色バッフル＋高輝度LEDコアの3層構造！）
  const dlPositions = [];
  for (let z = -22.5; z <= 12.0; z += 2.6) dlPositions.push([-1.3, H - 0.425, z]);
  for (let x = -16.8; x <= -5.2; x += 3.6) {
    for (let z = -21.5; z <= 5.0; z += 3.4) dlPositions.push([x, H - 0.02, z]);
  }
  for (let x = 4.2; x <= 10.6; x += 3.1) {
    for (let z = -21.5; z <= 15.0; z += 3.3) dlPositions.push([x, H - 0.365, z]);
  }
  for (let z = -21.5; z <= 15.5; z += 3.0) dlPositions.push([15.2, H - 0.02, z]);
  for (let x = -12.5; x <= 15.5; x += 3.5) {
    for (let z = 11.5; z <= 22.0; z += 3.2) dlPositions.push([x, H - 0.02, z]);
  }

  const dlTrimGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.018, 16);
  const dlBaffleGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.022, 16);
  const dlCoreGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.026, 16);

  const dlTrims = new THREE.InstancedMesh(dlTrimGeo, mats.chromeSteel, dlPositions.length);
  const dlBaffles = new THREE.InstancedMesh(dlBaffleGeo, mats.darkVent, dlPositions.length);
  const dlCores = new THREE.InstancedMesh(dlCoreGeo, mats.downlightGlow, dlPositions.length);
  const dummy = new THREE.Object3D();

  dlPositions.forEach(([x, y, z], idx) => {
    dummy.position.set(x, y, z);
    dummy.updateMatrix();
    dlTrims.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(x, y - 0.003, z);
    dummy.updateMatrix();
    dlBaffles.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(x, y - 0.006, z);
    dummy.updateMatrix();
    dlCores.setMatrixAt(idx, dummy.matrix);
  });
  ceilingGroup.add(dlTrims, dlBaffles, dlCores);

  // 6. 天井埋込4方向カセットエアコン＋点検口（アルミ枠）＋火災報知器・スプリンクラー（写真4天井）
  const acCoords = [
    [-11.5, -14.0], [-11.5, -4.0], [-6.5, -14.0],
    [6.5, -15.0], [6.5, -5.0], [6.5, 5.0],
    [13.5, -10.0], [13.5, 4.0], [-6.0, 14.5],
  ];
  for (const [ax, az] of acCoords) {
    const y = (ax > 2.2 && ax < 11.5) ? H - 0.37 : H - 0.03;
    const ac = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.05, 0.95),
      new THREE.MeshStandardMaterial({ color: 0xdedfe1, roughness: 0.48 })
    );
    ac.position.set(ax, y, az);
    ceilingGroup.add(ac);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.058, 0.55), mats.darkVent);
    grille.position.set(ax, y - 0.005, az);
    ceilingGroup.add(grille);

    // 4方向の吹き出しルーバー
    for (const [lx, lz, lw, ld] of [
      [0, -0.37, 0.65, 0.07],
      [0,  0.37, 0.65, 0.07],
      [-0.37, 0, 0.07, 0.65],
      [ 0.37, 0, 0.07, 0.65],
    ]) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(lw, 0.055, ld), mats.darkVent);
      slot.position.set(ax + lx, y - 0.004, az + lz);
      ceilingGroup.add(slot);
    }

    // 隣に銀枠の天井点検口（写真4の天井パネル）
    const hatchFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.62), mats.chromeSteel);
    hatchFrame.position.set(ax + 1.15, y + 0.006, az - 0.3);
    ceilingGroup.add(hatchFrame);
    const hatchInner = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.024, 0.56), mats.ceilingWhite);
    hatchInner.position.set(ax + 1.15, y + 0.004, az - 0.3);
    ceilingGroup.add(hatchInner);
  }

  // 火災報知器＆スプリンクラーヘッド（InstancedMesh）
  const sensorCoords = [];
  for (let x = -14; x <= 14; x += 7) {
    for (let z = -18; z <= 14; z += 8) {
      const y = (x > 2 && x < 11) ? H - 0.37 : (x > -3.8 && x < 1.2) ? H - 0.43 : H - 0.02;
      sensorCoords.push([x, y, z]);
    }
  }
  const sensorGeo = new THREE.CylinderGeometry(0.055, 0.048, 0.045, 12);
  const sensorMat = new THREE.MeshStandardMaterial({ color: 0xe9ebe8, roughness: 0.4 });
  const sensorMesh = new THREE.InstancedMesh(sensorGeo, sensorMat, sensorCoords.length);
  sensorCoords.forEach(([x, y, z], idx) => {
    dummy.position.set(x, y - 0.02, z);
    dummy.updateMatrix();
    sensorMesh.setMatrixAt(idx, dummy.matrix);
  });
  ceilingGroup.add(sensorMesh);
}

/**
 * 窓の外のリアルな3D福岡工業大学キャンパス風景（視差のある3D並木・遊歩道・校舎群）
 */
function buildCampus3DExterior(exteriorGroup, mats) {
  const skyTex = createCampusExteriorTexture();
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.DoubleSide });

  // 遠景スカイパネル
  const eastSky = new THREE.Mesh(new THREE.PlaneGeometry(76, 22), skyMat);
  eastSky.position.set(40, 7.0, -2.0);
  eastSky.rotation.y = -Math.PI / 2;
  exteriorGroup.add(eastSky);

  const westSky = new THREE.Mesh(new THREE.PlaneGeometry(66, 22), skyMat);
  westSky.position.set(-40, 7.0, -6.0);
  westSky.rotation.y = Math.PI / 2;
  exteriorGroup.add(westSky);

  // 外部キャンパス舗装グラウンド
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xc5bfb4, roughness: 0.92 });
  const eastGround = new THREE.Mesh(new THREE.PlaneGeometry(24, 62), groundMat);
  eastGround.rotation.x = -Math.PI / 2;
  eastGround.position.set(31, -0.05, 0);
  exteriorGroup.add(eastGround);

  const westGround = new THREE.Mesh(new THREE.PlaneGeometry(24, 52), groundMat);
  westGround.rotation.x = -Math.PI / 2;
  westGround.position.set(-31, -0.05, -4);
  exteriorGroup.add(westGround);

  // 3Dキャンパス並木（幹＋緑豊かな多層キャノピー）
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4636, roughness: 0.9 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x4d7e3f, roughness: 0.85 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x62944c, roughness: 0.85 });

  const addTree = (tx, tz, scale = 1.0) => {
    const tg = new THREE.Group();
    tg.position.set(tx, 0, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * scale, 0.22 * scale, 2.2 * scale, 8), trunkMat);
    trunk.position.y = 1.1 * scale;
    tg.add(trunk);
    const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45 * scale, 1), leafMat1);
    c1.position.set(0, 2.9 * scale, 0);
    tg.add(c1);
    const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 * scale, 1), leafMat2);
    c2.position.set(0.65 * scale, 2.5 * scale, 0.55 * scale);
    tg.add(c2);
    exteriorGroup.add(tg);
  };

  for (let z = -22; z <= 18; z += 7.5) {
    addTree(24.5 + (Math.abs(z) % 3) * 0.8, z, 0.95 + (Math.abs(z) % 2) * 0.2);
  }
  for (let z = -22; z <= -4; z += 7.2) {
    addTree(-24.8 - (Math.abs(z) % 2) * 0.7, z, 0.95);
  }

  // 対面の大学校舎（タイル外壁＋ガラス窓帯、写真4左奥に見える隣接校舎！）
  const bldgMat = new THREE.MeshStandardMaterial({ color: 0xd5cfc4, roughness: 0.75 });
  const winBandMat = new THREE.MeshStandardMaterial({ color: 0x6d8aa8, roughness: 0.2, metalness: 0.4 });
  for (const [bx, bz, bw, bh, bd] of [
    [33.5, -12, 6, 12, 22],
    [34.5,  11, 6, 10, 18],
    [-33.5, -14, 6, 11, 24],
  ]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bldgMat);
    b.position.set(bx, bh / 2, bz);
    exteriorGroup.add(b);
    for (let fl = 0; fl < 3; fl++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.08, 1.4, bd - 1.2), winBandMat);
      band.position.set(bx, 2.0 + fl * 3.1, bz);
      exteriorGroup.add(band);
    }
  }

  // 北側出口の先のB棟コンコース廊下（ガラス越しに見える奥行き）
  const concourseFloor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), mats.makeTileMat(5, 4));
  concourseFloor.rotation.x = -Math.PI / 2;
  concourseFloor.position.set(-1.3, 0, -29.0);
  exteriorGroup.add(concourseFloor);

  const concourseBack = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 4.4),
    new THREE.MeshStandardMaterial({ color: 0xcfd4dc, roughness: 0.75 })
  );
  concourseBack.position.set(-1.3, 2.2, -33.5);
  exteriorGroup.add(concourseBack);

  const concourseGlow = new THREE.PointLight(0xdcebff, 16, 18);
  concourseGlow.position.set(-1.3, 3.0, -27.5);
  concourseGlow.userData.baseIntensity = 16;
  exteriorGroup.add(concourseGlow);

  return { skyMat, concourseGlow };
}

/**
 * 4Kソフトシャドウ＋多層ライティングリグ（天井メイン／間接コーブ／キッチン系統を完全分離！）
 */
export function buildLighting(scene) {
  const lights = {};

  // 1. 柔らかな環境半球光
  lights.hemi = new THREE.HemisphereLight(0xf0ede6, 0x4d372e, 0.58);
  lights.hemi.position.set(0, 12, 0);
  scene.add(lights.hemi);

  // 2. 東側キャンパス大窓から差し込むメイン太陽光（4096×4096 超高精細ソフトシャドウ！）
  lights.sun = new THREE.DirectionalLight(0xfff0d6, 1.48);
  lights.sun.position.set(34, 15.5, 9);
  lights.sun.castShadow = true;
  lights.sun.shadow.mapSize.set(4096, 4096);
  lights.sun.shadow.camera.near = 6;
  lights.sun.shadow.camera.far = 76;
  lights.sun.shadow.camera.left = -26;
  lights.sun.shadow.camera.right = 26;
  lights.sun.shadow.camera.top = 26;
  lights.sun.shadow.camera.bottom = -26;
  lights.sun.shadow.bias = -0.00035;
  lights.sun.shadow.normalBias = 0.018;
  lights.sun.shadow.radius = 2.6;
  scene.add(lights.sun);

  // 3. 西窓からの柔らかなクールスカイ・フィル光
  lights.westFill = new THREE.DirectionalLight(0xd4e6ff, 0.45);
  lights.westFill.position.set(-28, 12, -10);
  scene.add(lights.westFill);

  // 4. 館内光源を3系統（ceiling / cove / kitchen）に分離してシミュレーション可能にする
  lights.ceiling = [];
  lights.cove = [];
  lights.kitchen = [];

  const addPts = (arr, defs) => {
    for (const [x, y, z, color, intensity, dist] of defs) {
      const pt = new THREE.PointLight(color, intensity, dist, 1.65);
      pt.position.set(x, y, z);
      pt.userData.baseIntensity = intensity;
      scene.add(pt);
      arr.push(pt);
    }
  };

  // 天井メイン照明（中央通路・左エリア・入口）
  addPts(lights.ceiling, [
    [-1.3, 2.55, -18.0, 0xffe4bc, 9.5, 16],
    [-1.3, 2.55,  -8.0, 0xffe4bc, 9.5, 16],
    [-1.3, 2.55,   2.5, 0xffe4bc, 9.5, 16],
    [-1.3, 2.55,  11.5, 0xffe4bc, 8.5, 15],
    [-11.5, 2.75, -16.0, 0xffe6c4, 11.5, 19],
    [-11.5, 2.75,  -5.0, 0xffe6c4, 10.5, 18],
    [-8.5,  2.75,   3.0, 0xffe6c4,  9.5, 16],
    [11.5,  2.75,  19.8, 0xfff4e0, 10.0, 15],
  ]);

  // 東側曲線コーブ間接照明
  addPts(lights.cove, [
    [10.8, 2.65, -16.0, 0xffd596, 12.0, 18],
    [10.8, 2.65,  -4.0, 0xffd596, 12.0, 18],
    [10.8, 2.65,   8.0, 0xffd596, 11.0, 18],
  ]);

  // キッチン＆レジ照明
  addPts(lights.kitchen, [
    [-11.6, 2.50, 14.8, 0xfff0d8, 10.5, 14],
    [-9.5,  2.50, 16.5, 0xfff0d8,  9.5, 13],
    [-3.6,  2.50, 16.5, 0xfff0d8, 10.5, 14],
    [3.4,   2.50, 16.5, 0xfff0d8, 10.0, 14],
  ]);

  return lights;
}
