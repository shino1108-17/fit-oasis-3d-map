import * as THREE from 'three';
import { HALL, REGISTERS } from '../data/layout.js';
import {
  createMenuBoardTexture,
  createFasciaSignTexture,
  createBadgeSignTexture,
} from '../materials/textures.js';

/**
 * 福岡工業大学 OASIS の超高精細L字型キッチン（写真3忠実再現）・レジ4レーン・食品サンプル・給茶機・返却口
 */
export function buildKitchenAndService(scene, mats) {
  const group = new THREE.Group();
  group.name = 'OASIS_Kitchen_Service';

  const steamParticles = [];
  const serviceDisplayMats = []; // 消灯時に電源OFFになるPOS・冷蔵庫・LED表示マテリアル

  // =========================================================================
  // 1. L字型キッチン提供カウンター（写真3）
  // =========================================================================
  // 1a. 西翼カウンター（NOODLES & PASTA：東向き = -PI/2）
  buildKitchenBay(group, mats, {
    x: -14.3,
    z: 15.5,
    length: 6.6,
    rotY: -Math.PI / 2,
    fasciaText: 'NOODLES & PASTA',
    badgeText: 'うどん・そば',
    badgeColor: '#6b472b',
    menuConfig: {
      title: 'うどん・そばメニュー',
      headerColor: '#5c4938',
      accentColor: '#d7cc59',
      note: ['麺コーナーにて', 'ご注文ください', '天ぷら・小鉢は', 'セルフでどうぞ'],
      items: [
        { name: 'きつねうどん', price: '¥320', fillColor: '#c99345', topColor1: '#b87228', topColor2: '#4d8a34' },
        { name: '肉うどん・そば', price: '¥420', fillColor: '#bd853b', topColor1: '#6e3d22', topColor2: '#4d8a34' },
        { name: '温玉風うどん', price: '¥380', fillColor: '#c99345', topColor1: '#fff4d8', topColor2: '#f29f24' },
        { name: 'カレーうどん', price: '¥400', fillColor: '#8d5119', topColor1: '#d9b56a', topColor2: '#4d8a34' },
        { name: '天ぷらうどん', price: '¥420', fillColor: '#c99345', topColor1: '#e6b85c', topColor2: '#4d8a34' },
      ],
    },
    foodTheme: 'tempura-noodles',
    steamList: steamParticles,
  });

  // 1b. 南主翼・左ベイ: ラーメン・汁麺
  buildKitchenBay(group, mats, {
    x: -10.8,
    z: 18.8,
    length: 7.0,
    rotY: 0,
    fasciaText: 'NOODLES & PASTA',
    badgeText: 'ラーメン・汁麺',
    badgeColor: '#8a2323',
    menuConfig: {
      title: 'ラーメン・汁麺 メニュー',
      headerColor: '#5c3c2e',
      accentColor: '#d7cc59',
      note: ['博多とんこつ', '大好評提供中！', '替玉 +100円', 'ネギ増し無料'],
      items: [
        { name: '博多とんこつ', price: '¥380', fillColor: '#efe4c8', topColor1: '#9c5a3c', topColor2: '#3f8a36' },
        { name: 'チャーシュー麺', price: '¥480', fillColor: '#e8dab8', topColor1: '#7d442a', topColor2: '#3f8a36' },
        { name: '味噌ラーメン', price: '¥420', fillColor: '#c97e38', topColor1: '#f0cc54', topColor2: '#3f8a36' },
        { name: '醤油ラーメン', price: '¥380', fillColor: '#8c4e24', topColor1: '#8e5536', topColor2: '#3f8a36' },
        { name: '担々麺', price: '¥450', fillColor: '#b53f1e', topColor1: '#753418', topColor2: '#458a34' },
      ],
    },
    foodTheme: 'ramen',
    steamList: steamParticles,
  });

  // 1c. 南主翼・中央ベイ: CURRY & DONBURI
  buildKitchenBay(group, mats, {
    x: -3.7,
    z: 18.8,
    length: 7.0,
    rotY: 0,
    fasciaText: 'CURRY & DONBURI',
    badgeText: 'どんぶり・カレー',
    badgeColor: '#1b3d80',
    menuConfig: {
      title: 'オアシス名物 カレー・丼メニュー',
      headerColor: '#2c426e',
      accentColor: '#e3be4b',
      note: ['全国学食1位！', '名物オアシスカレー', 'チキン南蛮風ライス', '中・大サイズ有'],
      items: [
        { name: 'オアシスカレー', price: '¥350', bowlColor: '#f5f4f0', fillColor: '#7d4618', topColor1: '#fcfaf5', topColor2: '#c9342a' },
        { name: 'カツカレー', price: '¥480', bowlColor: '#f5f4f0', fillColor: '#784214', topColor1: '#d9993a', topColor2: '#fcfaf5' },
        { name: 'チキン南蛮ライス', price: '¥450', bowlColor: '#f5f4f0', fillColor: '#fcfaf5', topColor1: '#e2a442', topColor2: '#7fb347' },
        { name: '親子丼', price: '¥420', bowlColor: '#252322', fillColor: '#e8b948', topColor1: '#b87b3e', topColor2: '#4d8a34' },
        { name: '牛丼', price: '¥440', bowlColor: '#252322', fillColor: '#7c4c2a', topColor1: '#c49058', topColor2: '#c9342a' },
      ],
    },
    foodTheme: 'curry-donburi',
    steamList: steamParticles,
  });

  // 1d. 南主翼・東ベイ: TODAY'S TEISHOKU
  buildKitchenBay(group, mats, {
    x: 3.4,
    z: 18.8,
    length: 7.0,
    rotY: 0,
    fasciaText: "TODAY'S TEISHOKU",
    badgeText: '定食・小鉢',
    badgeColor: '#7d1e2b',
    menuConfig: {
      title: '日替わり定食・小鉢・サラダ',
      headerColor: '#66282e',
      accentColor: '#d7cc59',
      note: ['ロイヤルグループ', 'こだわりの洋食＆', '日替わり定食', '小鉢 ¥80〜'],
      items: [
        { name: '日替わりランチ', price: '¥480', bowlColor: '#f5f4f0', fillColor: '#e8c488', topColor1: '#9c5228', topColor2: '#55963e' },
        { name: '唐揚げ定食', price: '¥460', bowlColor: '#f5f4f0', fillColor: '#d4943e', topColor1: '#b87628', topColor2: '#62a346' },
        { name: 'ハンバーグ定食', price: '¥520', bowlColor: '#282524', fillColor: '#61331e', topColor1: '#e08928', topColor2: '#569c3e' },
        { name: 'サバ味噌定食', price: '¥460', bowlColor: '#2a3a52', fillColor: '#9c6230', topColor1: '#d8b478', topColor2: '#4f8c38' },
        { name: '彩りサラダ小鉢', price: '¥100', bowlColor: '#f2f2ef', fillColor: '#68a642', topColor1: '#d9483b', topColor2: '#f2c94c' },
      ],
    },
    foodTheme: 'teishoku',
    steamList: steamParticles,
  });

  // キッチン仕切り木目柱（巾木＆笠木付き）
  const kitchenPillars = [
    [-14.2, 12.2],
    [-14.2, 18.75],
    [-7.25, 18.75],
    [-0.15, 18.75],
    [6.95, 18.75],
  ];
  for (const [px, pz] of kitchenPillars) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.46, HALL.ceilingH, 0.46), mats.oakPanel);
    col.position.set(px, HALL.ceilingH / 2, pz);
    col.castShadow = true;
    col.receiveShadow = true;
    group.add(col);
    const kBase = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.10, 0.50), mats.darkWoodTrim);
    kBase.position.set(px, 0.05, pz);
    group.add(kBase);
  }

  // キッチン奥の厨房内部設備（コバルトブルー光沢タイル・業務用炊飯ジャー・冷蔵庫・丸窓スイングドア）
  buildKitchenInterior(group, mats, serviceDisplayMats);

  // =========================================================================
  // 2. レジカウンター 4レーン（POS・価格表示ポール・バーコードスキャナ・コイントレイ・接地影）
  // =========================================================================
  for (const reg of REGISTERS) {
    buildRegisterLane(group, mats, reg, serviceDisplayMats);
  }

  // =========================================================================
  // 3. 食品サンプル・トレイ置場・給茶機・返却口・青い誘導ポール
  // =========================================================================
  buildFoodSampleShowcase(group, mats, 9.6, 22.7);
  buildTrayStation(group, mats, 8.6, 18.6);
  buildTrayStation(group, mats, -13.4, 11.4);
  buildDrinkStation(group, mats, -14.0, 4.2, Math.PI / 2);
  buildDrinkStation(group, mats, -16.8, 8.15, 0);
  buildDishReturn(group, mats, -14.22, -1.6);

  // 写真3手前の青い誘導ポール＆ベルト
  const stanchionCoords = [
    [-12.8, 13.0],
    [-12.8, 15.2],
    [-12.8, 17.0],
  ];
  const bluePoleMat = new THREE.MeshStandardMaterial({ color: 0x3b4996, roughness: 0.32, metalness: 0.45 });
  for (const [sx, sz] of stanchionCoords) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.04, 20), bluePoleMat);
    base.position.set(sx, 0.02, sz);
    group.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.88, 14), bluePoleMat);
    pole.position.set(sx, 0.46, sz);
    pole.castShadow = true;
    group.add(pole);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.06, 14), mats.darkMetal);
    head.position.set(sx, 0.90, sz);
    group.add(head);
  }
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.048, 4.0), bluePoleMat);
  belt.position.set(-12.8, 0.83, 15.0);
  group.add(belt);

  scene.add(group);
  return { group, steamParticles, serviceDisplayMats };
}

/**
 * 1つのキッチン提供ベイ（細部強化版）
 */
function buildKitchenBay(parent, mats, cfg) {
  const g = new THREE.Group();
  g.position.set(cfg.x, 0, cfg.z);
  g.rotation.y = cfg.rotY;

  const L = cfg.length;
  const counterH = 0.88;
  const counterD = 0.88;

  // カウンター足元の接地影＋足元LEDの床面オレンジ光反射！（写真3下端！）
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(L + 0.4, counterD + 0.7), mats.contactShadowRect);
  ao.rotation.x = -Math.PI / 2;
  ao.position.set(0, 0.007, 0);
  g.add(ao);

  const floorWarmGlow = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.1, 0.65), mats.kitchenFloorWash);
  floorWarmGlow.rotation.x = -Math.PI / 2;
  floorWarmGlow.position.set(0, 0.011, -counterD / 2 - 0.22);
  g.add(floorWarmGlow);

  // 1. オーク縦木目カウンター本体＋水平ダーク目地＋凹み巾木＋足元LED
  const body = new THREE.Mesh(new THREE.BoxGeometry(L, counterH - 0.10, counterD), mats.oakPanel);
  body.position.set(0, 0.10 + (counterH - 0.10) / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const kick = new THREE.Mesh(new THREE.BoxGeometry(L - 0.04, 0.10, counterD - 0.16), mats.darkWoodTrim);
  kick.position.set(0, 0.05, 0.06);
  g.add(kick);

  const toeGlow = new THREE.Mesh(new THREE.BoxGeometry(L - 0.10, 0.032, 0.04), mats.kitchenGlow);
  toeGlow.position.set(0, 0.092, -counterD / 2 + 0.05);
  g.add(toeGlow);

  for (const ry of [0.36, 0.62]) {
    const reveal = new THREE.Mesh(new THREE.BoxGeometry(L + 0.01, 0.018, 0.018), mats.darkWoodTrim);
    reveal.position.set(0, ry, -counterD / 2 - 0.005);
    g.add(reveal);
  }

  // 2. 人造大理石クリーム天板＋エッジ丸みモール
  const top = new THREE.Mesh(new THREE.BoxGeometry(L + 0.06, 0.055, counterD + 0.12), mats.counterTopCream);
  top.position.set(0, counterH + 0.025, -0.02);
  top.receiveShadow = true;
  g.add(top);

  // 3. ステンレストレイスライドレール（3本パイプ＋曲端キャップ＋ブラケット）
  for (let r = 0; r < 3; r++) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, L, 12), mats.stainless);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, counterH + 0.01, -counterD / 2 - 0.12 - r * 0.065);
    g.add(rail);
  }
  for (let bx = -L / 2 + 0.4; bx <= L / 2 - 0.3; bx += 1.35) {
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.028, 0.28), mats.stainless);
    br.position.set(bx, counterH - 0.015, -counterD / 2 - 0.14);
    g.add(br);
  }

  // 4. クリアガラススニーズガード＆ステンレス支柱＋ガラス固定クランプ
  const guardH = 0.44;
  const guardGlass = new THREE.Mesh(new THREE.BoxGeometry(L - 0.3, guardH, 0.016), mats.glass);
  guardGlass.position.set(0, counterH + 0.06 + guardH / 2, -0.26);
  g.add(guardGlass);

  const guardShelf = new THREE.Mesh(new THREE.BoxGeometry(L - 0.3, 0.016, 0.34), mats.glass);
  guardShelf.position.set(0, counterH + 0.06 + guardH, -0.10);
  g.add(guardShelf);

  // 上部の細いステンレス補強バー
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(L - 0.28, 0.022, 0.026), mats.stainless);
  topBar.position.set(0, counterH + 0.06 + guardH + 0.01, -0.26);
  g.add(topBar);

  for (let px = -L / 2 + 0.25; px <= L / 2 - 0.2; px += 1.55) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, guardH + 0.02, 12), mats.stainless);
    post.position.set(px, counterH + 0.06 + guardH / 2, -0.26);
    g.add(post);
    // 上下のステンレス固定フランジ
    const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.018, 12), mats.stainless);
    flange.position.set(px, counterH + 0.065, -0.26);
    g.add(flange);
  }

  // 5. スニーズガード内の超高精細3D料理トレイ＋小鉢＋値札＋湯気
  populateCounterFood(g, mats, L, counterH + 0.055, cfg.foodTheme, cfg.steamList);

  // 6. 上部スレートブルー幕板＆立体メタリックロゴサイン
  const fasciaY = 2.95;
  const fasciaBox = new THREE.Mesh(new THREE.BoxGeometry(L, 0.62, 0.56), mats.fasciaBlue);
  fasciaBox.position.set(0, fasciaY, -0.18);
  g.add(fasciaBox);

  const upperSoffit = new THREE.Mesh(new THREE.BoxGeometry(L, 0.55, 0.62), mats.ceilingWhite);
  upperSoffit.position.set(0, fasciaY + 0.52, -0.16);
  g.add(upperSoffit);

  const signPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(L * 0.84, 0.50),
    new THREE.MeshStandardMaterial({
      map: createFasciaSignTexture(cfg.fasciaText, '#556894'),
      roughness: 0.30,
      metalness: 0.30,
    })
  );
  signPlane.position.set(0, fasciaY, -0.466);
  signPlane.rotation.y = Math.PI;
  g.add(signPlane);

  // 幕板下の暖かい間接照明ストリップ（写真3の上部黄金光！）
  const underLight = new THREE.Mesh(new THREE.BoxGeometry(L - 0.1, 0.038, 0.14), mats.kitchenGlow);
  underLight.position.set(0, fasciaY - 0.32, 0.02);
  g.add(underLight);

  // 7. ワイヤー吊り下げ日本語メニューボード（表裏両面描画）
  const menuW = Math.min(3.55, L * 0.56);
  const menuH = 1.08;
  const menuFaceMat = new THREE.MeshStandardMaterial({
    map: createMenuBoardTexture(cfg.menuConfig),
    roughness: 0.40,
  });
  const menuBoard = new THREE.Mesh(
    new THREE.BoxGeometry(menuW, menuH, 0.045),
    [
      mats.darkWoodTrim,
      mats.darkWoodTrim,
      mats.darkWoodTrim,
      mats.darkWoodTrim,
      menuFaceMat,
      menuFaceMat,
    ]
  );
  menuBoard.position.set(-0.25, 2.28, -0.05);
  g.add(menuBoard);

  for (const wx of [-menuW * 0.36, menuW * 0.36]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.55, 6), mats.stainless);
    wire.position.set(-0.25 + wx, 2.86, -0.05);
    g.add(wire);
  }

  const badge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 0.36),
    new THREE.MeshStandardMaterial({
      map: createBadgeSignTexture(cfg.badgeText, cfg.badgeColor),
      roughness: 0.4,
      side: THREE.DoubleSide,
    })
  );
  badge.position.set(L * 0.34, 2.38, -0.02);
  badge.rotation.y = Math.PI;
  g.add(badge);

  // 麺コーナーの吊り下げテボ（金属ザル＋持ち手、写真3左上）
  if (cfg.foodTheme === 'tempura-noodles' || cfg.foodTheme === 'ramen') {
    const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 2.5, 10), mats.stainless);
    rackBar.rotation.z = Math.PI / 2;
    rackBar.position.set(-0.8, 1.72, 0.55);
    g.add(rackBar);
    for (let k = 0; k < 6; k++) {
      const bx = -1.78 + k * 0.38;
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.050, 0.16, 14), mats.stainless);
      basket.position.set(bx, 1.59, 0.55);
      basket.rotation.z = 0.14;
      g.add(basket);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.14, 8), mats.darkWoodTrim);
      handle.position.set(bx - 0.03, 1.72, 0.55);
      handle.rotation.z = 0.2;
      g.add(handle);
    }
  }

  parent.add(g);
}

/**
 * 写真3の料理ディスプレイ（白い敷紙＋天ぷら・かき揚げ・小鉢・値札クリップ・青縁うどん丼スタック）
 */
function populateCounterFood(parent, mats, L, y, theme, steamList) {
  const trayGeo = new THREE.BoxGeometry(0.48, 0.026, 0.34);
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf7f6f1, roughness: 0.85 });
  const priceTagMat = new THREE.MeshStandardMaterial({ color: 0xfefcf6, roughness: 0.45 });
  const foodMatGold = new THREE.MeshStandardMaterial({ color: 0xdda242, roughness: 0.72 });
  const foodMatCrispy = new THREE.MeshStandardMaterial({ color: 0xc27a28, roughness: 0.78 });
  const foodMatGreen = new THREE.MeshStandardMaterial({ color: 0x56913d, roughness: 0.75 });
  const foodMatRed = new THREE.MeshStandardMaterial({ color: 0xc94232, roughness: 0.65 });
  const foodMatWhite = new THREE.MeshStandardMaterial({ color: 0xf4f1e6, roughness: 0.35 });
  const foodMatBrown = new THREE.MeshStandardMaterial({ color: 0x7a4218, roughness: 0.48 });
  const bowlMatNavy = new THREE.MeshStandardMaterial({ color: 0x1a2c54, roughness: 0.28 });
  const bowlMatDark = new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 0.32 });

  const trayCount = Math.floor((L - 0.8) / 0.62);
  const startX = -((trayCount - 1) * 0.62) / 2;

  for (let i = 0; i < trayCount; i++) {
    const tx = startX + i * 0.62;
    const tray = new THREE.Mesh(trayGeo, mats.stainless);
    tray.position.set(tx, y + 0.013, -0.02);
    parent.add(tray);

    // トレイ前面の小さな値札プレート（写真3手前の価格カード！）
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.008), priceTagMat);
    tag.position.set(tx, y + 0.036, -0.195);
    tag.rotation.x = -0.35;
    parent.add(tag);

    if (theme === 'tempura-noodles' || theme === 'teishoku') {
      if (i === 0 && theme === 'tempura-noodles') {
        // 写真3左端の積み上げられた青い縁のうどん丼スタック！
        for (let s = 0; s < 6; s++) {
          const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.068, 0.052, 18), bowlMatNavy);
          bowl.position.set(tx, y + 0.045 + s * 0.026, -0.02);
          parent.add(bowl);
        }
      } else if (i % 2 === 0) {
        // 白い敷紙＋天ぷら・ちくわ天・かき揚げ盛り合わせ
        const paper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.005, 0.28), paperMat);
        paper.position.set(tx, y + 0.029, -0.02);
        parent.add(paper);

        for (let f = 0; f < 6; f++) {
          const item = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.028, 0.072, 4, 8),
            f % 2 === 0 ? foodMatGold : foodMatCrispy
          );
          item.rotation.z = Math.PI / 2 + (f - 2.5) * 0.1;
          item.rotation.y = 0.28;
          item.position.set(tx - 0.15 + f * 0.06, y + 0.055, -0.05 + (f % 2) * 0.07);
          parent.add(item);
        }
      } else {
        // 彩り小鉢・おひたし・サラダ小皿（2列×3皿）
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < 3; c++) {
            const dx = tx - 0.14 + c * 0.14;
            const dz = -0.09 + r * 0.14;
            const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.038, 0.034, 14), foodMatWhite);
            dish.position.set(dx, y + 0.044, dz);
            parent.add(dish);
            const matPick = (r + c) % 3 === 0 ? foodMatGreen : (r + c) % 3 === 1 ? foodMatBrown : foodMatRed;
            const portion = new THREE.Mesh(new THREE.SphereGeometry(0.040, 10, 8), matPick);
            portion.scale.set(1, 0.5, 1);
            portion.position.set(dx, y + 0.065, dz);
            parent.add(portion);
          }
        }
      }
    } else if (theme === 'curry-donburi') {
      if (i === 1 || i === 3) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.155, 0.20, 20), mats.stainless);
        pot.position.set(tx, y + 0.11, 0.10);
        parent.add(pot);
        const curry = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 18), foodMatBrown);
        curry.position.set(tx, y + 0.20, 0.10);
        parent.add(curry);
        // おたま柄
        const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 8), mats.stainless);
        ladle.position.set(tx + 0.08, y + 0.27, 0.14);
        ladle.rotation.z = -0.45;
        parent.add(ladle);
      } else {
        for (let s = 0; s < 5; s++) {
          const bowl = new THREE.Mesh(
            new THREE.CylinderGeometry(0.112, 0.070, 0.046, 18),
            i % 2 === 0 ? foodMatWhite : bowlMatDark
          );
          bowl.position.set(tx, y + 0.042 + s * 0.026, -0.02);
          parent.add(bowl);
        }
      }
    } else {
      for (let s = 0; s < 5; s++) {
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.065, 0.052, 18), bowlMatDark);
        bowl.position.set(tx, y + 0.044 + s * 0.028, -0.02);
        parent.add(bowl);
      }
    }
  }

  // 調理湯気スプライト
  if (theme === 'tempura-noodles' || theme === 'ramen' || theme === 'curry-donburi') {
    for (let s = 0; s < 5; s++) {
      const spriteMat = new THREE.SpriteMaterial({
        map: mats.steamTexture,
        transparent: true,
        opacity: 0.20,
        depthWrite: false,
      });
      const puff = new THREE.Sprite(spriteMat);
      const baseX = -0.8 + s * 0.45;
      puff.position.set(baseX, y + 0.3 + (s % 3) * 0.22, 0.65);
      puff.scale.set(0.42, 0.50, 1);
      puff.userData = {
        baseY: y + 0.24,
        phase: s * 1.3 + Math.random() * 2,
        speed: 0.30 + Math.random() * 0.16,
      };
      parent.add(puff);
      steamList.push(puff);
    }
  }
}

/**
 * キッチン内部のリアルな厨房（艶あり青タイル・業務用炊飯ジャー・冷蔵庫・丸窓スイングドア）
 */
function buildKitchenInterior(parent, mats, displayMats) {
  const H = HALL.ceilingH;

  const southBlue = new THREE.Mesh(new THREE.PlaneGeometry(26.0, 2.0), mats.blueKitchenTile);
  southBlue.position.set(-5.8, 1.0, 23.72);
  southBlue.rotation.y = Math.PI;
  parent.add(southBlue);

  const southWhite = new THREE.Mesh(new THREE.PlaneGeometry(26.0, H - 2.0), mats.whiteKitchenTile);
  southWhite.position.set(-5.8, 2.0 + (H - 2.0) / 2, 23.72);
  southWhite.rotation.y = Math.PI;
  parent.add(southWhite);

  const westBlue = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 2.0), mats.blueKitchenTile);
  westBlue.position.set(-18.72, 1.0, 17.8);
  westBlue.rotation.y = Math.PI / 2;
  parent.add(westBlue);

  const westWhite = new THREE.Mesh(new THREE.PlaneGeometry(12.2, H - 2.0), mats.whiteKitchenTile);
  westWhite.position.set(-18.72, 2.0 + (H - 2.0) / 2, 17.8);
  westWhite.rotation.y = Math.PI / 2;
  parent.add(westWhite);

  const eastKitWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, H, 5.2), mats.wallCream);
  eastKitWall.position.set(7.0, H / 2, 21.4);
  parent.add(eastKitWall);
  const eastKitTile = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 2.0), mats.blueKitchenTile);
  eastKitTile.position.set(6.84, 1.0, 21.4);
  eastKitTile.rotation.y = -Math.PI / 2;
  parent.add(eastKitTile);

  // 丸窓付き両開き厨房スイングドア（写真3奥）
  const doorGroup = new THREE.Group();
  doorGroup.position.set(-2.5, 0, 23.62);
  const doorMat = new THREE.MeshStandardMaterial({ color: 0xd8cfbd, roughness: 0.45 });
  for (const dir of [-1, 1]) {
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.86, 2.15, 0.06), doorMat);
    leaf.position.set(dir * 0.45, 1.075, 0);
    doorGroup.add(leaf);
    // ステンレス蹴り板（キックプレート）
    const kick = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.32, 0.068), mats.stainless);
    kick.position.set(dir * 0.45, 0.18, 0);
    doorGroup.add(kick);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 10, 24), mats.darkWoodTrim);
    rim.position.set(dir * 0.45, 1.52, -0.04);
    doorGroup.add(rim);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.17, 20), mats.darkVent);
    hole.position.set(dir * 0.45, 1.52, -0.035);
    hole.rotation.y = Math.PI;
    doorGroup.add(hole);
  }
  parent.add(doorGroup);

  // 業務用ステンレス調理作業台＋業務用炊飯ジャー＆大型寸胴
  const prepCoords = [
    [-16.6, 15.2, 1.1, 4.8],
    [-11.2, 21.3, 4.6, 1.1],
    [-4.2,  21.3, 4.6, 1.1],
    [2.8,   21.3, 4.6, 1.1],
  ];
  for (const [px, pz, pw, pd] of prepCoords) {
    const top = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.06, pd), mats.stainless);
    top.position.set(px, 0.86, pz);
    parent.add(top);
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.1, 0.04, pd - 0.1), mats.stainless);
    shelf.position.set(px, 0.24, pz);
    parent.add(shelf);
    for (const sx of [-pw / 2 + 0.08, pw / 2 - 0.08]) {
      for (const sz of [-pd / 2 + 0.08, pd / 2 - 0.08]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.86, 8), mats.stainless);
        leg.position.set(px + sx, 0.43, pz + sz);
        parent.add(leg);
      }
    }
  }

  // 業務用炊飯ジャー×2（カレー・定食奥）
  for (const rx of [-5.2, -3.2, 1.8]) {
    const warmer = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.34, 20), mats.stainless);
    warmer.position.set(rx, 1.06, 21.3);
    parent.add(warmer);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.06, 20), mats.darkMetal);
    lid.position.set(rx, 1.25, 21.3);
    parent.add(lid);
  }

  // ガラス扉付き業務用冷蔵庫・温蔵庫（3連）
  for (let f = 0; f < 3; f++) {
    const fx = -14.8 + f * 1.15;
    const fridge = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 0.82), mats.counterTopCream);
    fridge.position.set(fx, 1.025, 23.15);
    parent.add(fridge);

    const fridgeGlassMat = new THREE.MeshStandardMaterial({
      color: 0xe6f0fa,
      emissive: 0xdce8f5,
      emissiveIntensity: 0.45,
      roughness: 0.18,
    });
    fridgeGlassMat.userData.baseEmissive = 0.45;
    if (displayMats) displayMats.push(fridgeGlassMat);
    const glassDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 1.35), fridgeGlassMat);
    glassDoor.position.set(fx, 1.18, 22.73);
    glassDoor.rotation.y = Math.PI;
    parent.add(glassDoor);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.34, 0.04), mats.stainless);
    handle.position.set(fx + 0.32, 1.18, 22.71);
    parent.add(handle);
  }

  // ステンレス大型排気フード
  const hoodSouth = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.55, 1.5), mats.stainless);
  hoodSouth.position.set(-3.8, 2.85, 20.9);
  parent.add(hoodSouth);

  const hoodWest = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 6.2), mats.stainless);
  hoodWest.position.set(-16.5, 2.85, 15.5);
  parent.add(hoodWest);
}

/**
 * 超高精細レジカウンター（POS・客面金額表示ポール・スキャナ・レシートプリンタ・カルトン・接地AO影）
 */
function buildRegisterLane(parent, mats, reg, displayMats) {
  const g = new THREE.Group();
  g.position.set(reg.x, 0, reg.z);

  const w = reg.width;
  const len = reg.length;
  const h = 0.86;

  // 接地AOシャドウ
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.55, len + 0.55), mats.contactShadowRect);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.007;
  g.add(ao);

  // ダーク巾木＋オーク本体＋クリーム天板
  const kick = new THREE.Mesh(new THREE.BoxGeometry(w - 0.06, 0.09, len - 0.06), mats.darkWoodTrim);
  kick.position.y = 0.045;
  g.add(kick);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.09, len), mats.oakPanel);
  body.position.y = 0.09 + (h - 0.09) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.05, len + 0.08), mats.counterTopCream);
  top.position.y = h + 0.025;
  top.receiveShadow = true;
  g.add(top);

  for (const dir of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, len - 0.2, 10), mats.stainless);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(dir * (w / 2 + 0.14), h + 0.01, 0);
    g.add(rail);
  }

  // POSレジ端末＋客面金額表示ポール（緑LEDディスプレイ）
  const drawer = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.44), mats.darkMetal);
  drawer.position.set(0, h + 0.105, -0.35);
  drawer.castShadow = true;
  g.add(drawer);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.08), mats.darkMetal);
  stand.position.set(0, h + 0.26, -0.35);
  g.add(stand);

  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.04), mats.darkMetal);
  screen.position.set(0, h + 0.42, -0.32);
  screen.rotation.x = -0.25;
  g.add(screen);

  const lcdMat = new THREE.MeshBasicMaterial({ color: 0x2f7bd8 });
  lcdMat.userData.baseColor = 0x2f7bd8;
  if (displayMats) displayMats.push(lcdMat);
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.21), lcdMat);
  lcd.position.set(0, h + 0.42, -0.295);
  lcd.rotation.x = -0.25;
  g.add(lcd);

  // 客面金額表示ポール
  const dispPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 8), mats.darkMetal);
  dispPole.position.set(-0.26, h + 0.26, -0.15);
  g.add(dispPole);
  const dispHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.085, 0.05), mats.darkMetal);
  dispHead.position.set(-0.26, h + 0.48, -0.15);
  g.add(dispHead);
  const dispLedMat = new THREE.MeshBasicMaterial({ color: 0x45e88a });
  dispLedMat.userData.baseColor = 0x45e88a;
  if (displayMats) displayMats.push(dispLedMat);
  const dispLed = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.05), dispLedMat);
  dispLed.position.set(-0.26, h + 0.48, -0.123);
  g.add(dispLed);

  // レシートプリンタ＋白いレシート紙
  const printer = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.18), mats.darkMetal);
  printer.position.set(0.28, h + 0.12, -0.45);
  g.add(printer);
  const receipt = new THREE.Mesh(
    new THREE.PlaneGeometry(0.075, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xfbfaf6, side: THREE.DoubleSide })
  );
  receipt.position.set(0.28, h + 0.22, -0.43);
  receipt.rotation.x = 0.25;
  g.add(receipt);

  // 交通系IC / 学生証リーダー＋青いコイントレイ（カルトン）
  const icReader = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.04, 0.18),
    new THREE.MeshStandardMaterial({ color: 0xf0f2f5, roughness: 0.28 })
  );
  icReader.position.set(0.24, h + 0.07, 0.42);
  g.add(icReader);
  const icPadMat = new THREE.MeshBasicMaterial({ color: 0x3ba8f5 });
  icPadMat.userData.baseColor = 0x3ba8f5;
  if (displayMats) displayMats.push(icPadMat);
  const icPad = new THREE.Mesh(new THREE.PlaneGeometry(0.10, 0.12), icPadMat);
  icPad.rotation.x = -Math.PI / 2;
  icPad.position.set(0.24, h + 0.092, 0.42);
  g.add(icPad);

  const coinTray = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.022, 0.15),
    new THREE.MeshStandardMaterial({ color: 0x1e4c94, roughness: 0.45 })
  );
  coinTray.position.set(-0.18, h + 0.062, 0.48);
  g.add(coinTray);

  // クリアアクリル衝立＋アルミクランプ脚
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.56, 0.95), mats.glass);
  shield.position.set(0.35, h + 0.33, -0.15);
  g.add(shield);

  // 上部吊り下げ「レジ 1〜4」サイン
  const signTex = createBadgeSignTexture(reg.label, '#1d3c7a');
  const signBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.92, 0.30, 0.06),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 })
  );
  signBox.position.set(0, 2.65, 0.2);
  g.add(signBox);

  for (const wx of [-0.32, 0.32]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.9, 6), mats.stainless);
    wire.position.set(wx, 3.25, 0.2);
    g.add(wire);
  }

  parent.add(g);
}

/**
 * 照明付き食品サンプルショーケース（接地影＋価格札付き）
 */
function buildFoodSampleShowcase(parent, mats, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const ao = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.15), mats.contactShadowRect);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.007;
  g.add(ao);

  const base = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.78, 0.72), mats.oakPanel);
  base.position.y = 0.39;
  base.castShadow = true;
  g.add(base);

  const glassCase = new THREE.Mesh(new THREE.BoxGeometry(3.16, 1.05, 0.68), mats.glass);
  glassCase.position.y = 0.78 + 0.525;
  g.add(glassCase);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.24, 0.14, 0.74), mats.darkWoodTrim);
  roof.position.y = 1.90;
  g.add(roof);
  const caseGlow = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.03, 0.45), mats.kitchenGlow);
  caseGlow.position.y = 1.81;
  g.add(caseGlow);

  const plateMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.28 });
  const darkBowlMat = new THREE.MeshStandardMaterial({ color: 0x242220, roughness: 0.32 });
  const tagMat = new THREE.MeshStandardMaterial({ color: 0xfefcf5, roughness: 0.4 });
  const foodColors = [0x82481a, 0xdca442, 0xefe0be, 0x629c44, 0xb8582c, 0xd8963a];

  for (const shelfY of [0.82, 1.32]) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.02, 0.56), mats.glass);
    shelf.position.y = shelfY;
    g.add(shelf);

    for (let i = 0; i < 6; i++) {
      const px = -1.25 + i * 0.50;
      const isBowl = i % 3 === 2;
      const vessel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.09, isBowl ? 0.08 : 0.03, 18),
        isBowl ? darkBowlMat : plateMat
      );
      vessel.position.set(px, shelfY + (isBowl ? 0.05 : 0.025), 0);
      g.add(vessel);

      const food = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 12, 8),
        new THREE.MeshStandardMaterial({ color: foodColors[i % foodColors.length], roughness: 0.52 })
      );
      food.scale.set(1, 0.45, 1);
      food.position.set(px, shelfY + (isBowl ? 0.08 : 0.048), 0);
      g.add(food);

      // ミニ価格カード
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.01), tagMat);
      card.position.set(px, shelfY + 0.035, -0.22);
      card.rotation.x = -0.4;
      g.add(card);
    }
  }

  parent.add(g);
}

function buildTrayStation(parent, mats, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const ao = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), mats.contactShadowRect);
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = 0.007;
  g.add(ao);

  const cart = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.82, 0.62), mats.stainless);
  cart.position.y = 0.41;
  cart.castShadow = true;
  g.add(cart);

  const trayMat = new THREE.MeshStandardMaterial({ color: 0x6e4b34, roughness: 0.48 });
  for (let i = 0; i < 10; i++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.015, 0.30), trayMat);
    t.position.set(-0.24, 0.83 + i * 0.018, 0);
    g.add(t);
  }

  const cutlery = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.14, 0.34), mats.darkWoodTrim);
  cutlery.position.set(0.26, 0.89, 0);
  g.add(cutlery);

  parent.add(g);
}

function buildDrinkStation(parent, mats, x, z, rotY) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.86, 0.65), mats.oakPanel);
  counter.position.y = 0.43;
  counter.castShadow = true;
  g.add(counter);

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.05, 0.70), mats.stainless);
  top.position.y = 0.885;
  g.add(top);

  for (const dx of [-0.58, 0.58]) {
    const machine = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 0.46), mats.stainless);
    machine.position.set(dx, 1.26, -0.04);
    machine.castShadow = true;
    g.add(machine);

    const recess = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.30, 0.10), mats.darkVent);
    recess.position.set(dx, 1.08, 0.16);
    g.add(recess);

    const btnGreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.05, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x45c465 })
    );
    btnGreen.position.set(dx - 0.10, 1.38, 0.20);
    g.add(btnGreen);

    const btnBlue = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.05, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x3ca0f0 })
    );
    btnBlue.position.set(dx + 0.10, 1.38, 0.20);
    g.add(btnBlue);
  }

  const cupRack = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.22, 0.36),
    new THREE.MeshStandardMaterial({ color: 0x446688, roughness: 0.48 })
  );
  cupRack.position.set(0, 1.02, 0.02);
  g.add(cupRack);

  parent.add(g);
}

function buildDishReturn(parent, mats, x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = Math.PI / 2;

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 0.55), mats.stainless);
  counter.position.set(0, 0.425, 0);
  g.add(counter);

  const opening = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.82, 0.12), mats.darkVent);
  opening.position.set(0, 1.26, -0.18);
  g.add(opening);

  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 0.36),
    new THREE.MeshStandardMaterial({
      map: createBadgeSignTexture('食器返却口', '#2e5941'),
      roughness: 0.4,
    })
  );
  sign.position.set(0, 1.92, -0.05);
  g.add(sign);

  parent.add(g);
}
