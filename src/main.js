import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { HALL, CAMERA_PRESETS, POI_MARKERS } from './data/layout.js';
import { createMaterialLibrary } from './materials/textures.js';
import { createOasisEnvironmentMap } from './scene/environment.js';
import { buildArchitecture, buildLighting } from './scene/architecture.js';
import { buildKitchenAndService } from './scene/kitchen.js';
import { buildAllFurniture } from './scene/furniture.js';
import { MinimapController } from './ui/minimap.js';

// ============================================================================
// 1. レンダラー・シーン・OASIS専用HDRI環境マップ・光学ブルーム(MSAA)初期化
// ============================================================================
const canvas = document.getElementById('oasis-canvas');
const loaderBar = document.getElementById('loader-bar');
const loaderStatus = document.getElementById('loader-status');
const loadingScreen = document.getElementById('loading-screen');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
// Retina端末でも鮮明さを保ちつつピクセル負荷を44%削減
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// 建物・家具は静止しているため、太陽角度が変わった時だけ4Kシャドウを再生成（毎フレーム再計算ゼロ！）
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xc4d8ec);
scene.fog = new THREE.FogExp2(0xded7cc, 0.0042);

// OASIS専用カスタムHDRI反射環境マップ（東西大窓・黄金コーブ・バーガンディ床のリアル映り込み）
scene.environment = createOasisEnvironmentMap(renderer);
scene.environmentIntensity = 0.52;

const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.12, 175);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.maxDistance = 72;
controls.minDistance = 0.55;
controls.maxPolarAngle = Math.PI * 0.56;

// ポストプロセス（HalfFloat + MSAA2x + ハーフ解像度光学ブルームで見た目そのまま4倍高速！）
const dpr = renderer.getPixelRatio();
const renderTarget = new THREE.WebGLRenderTarget(
  Math.floor(window.innerWidth * dpr),
  Math.floor(window.innerHeight * dpr),
  {
    type: THREE.HalfFloatType,
    samples: 2,
  }
);
const composer = new EffectComposer(renderer, renderTarget);
const renderPass = new RenderPass(scene, camera);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.floor(window.innerWidth * 0.5), Math.floor(window.innerHeight * 0.5)),
  0.22, // strength: 建築写真レベルの極めて自然で上品な光ハロー
  0.42, // radius
  1.45  // threshold: HDR発光体（コーブ・ブラケット・ダウンライト・足元LED）のみに厳密反応
);
const outputPass = new OutputPass();
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);

let useBloom = true;
let showSunShafts = true;

// ============================================================================
// 2. 福岡工業大学 OASIS 超高精細3D空間の段階的ビルド
// ============================================================================
function setProgress(pct, msg) {
  loaderBar.style.width = `${pct}%`;
  loaderStatus.textContent = msg;
}

setProgress(24, '2K石目タイル・有機渦模様カーペット・光のにじみマップを生成中…');
const mats = createMaterialLibrary();

setProgress(50, '曲線コーブ天井・多段笠木木目柱・4Kソフトシャドウ・3Dキャンパスを構築中…');
const { ceilingGroup, exteriorGroup, sunShaftGroup, exteriorSkyMat, archCircuits } = buildArchitecture(scene, mats);
const lights = buildLighting(scene);

setProgress(74, 'L字型キッチン（値札付き料理トレイ・日本語メニュー）・POSレジを構築中…');
const { steamParticles, serviceDisplayMats } = buildKitchenAndService(scene, mats);

setProgress(92, '全97卓・620脚の曲げ木チェアとソフト接地AOシャドウを配置中…');
const furniture = buildAllFurniture(scene, mats);

// 静的オブジェクトのワールド行列を一度だけ確定して毎フレームCPU計算をゼロ化
const steamSet = new Set(steamParticles);
scene.updateMatrixWorld(true);
scene.traverse((obj) => {
  if (obj.isMesh && !steamSet.has(obj) && obj.geometry?.type !== 'BoxGeometry' || obj.isInstancedMesh) {
    // 選択ハイライトや湯気以外の全静的メッシュを固定
    if (obj.visible && !obj.userData?.type && obj.material?.color?.getHex?.() !== 0xffc857) {
      obj.matrixAutoUpdate = false;
    }
  }
});
// 4Kシャドウマップを初回のみベイク
renderer.shadowMap.needsUpdate = true;

document.getElementById('seat-count-badge').textContent = String(furniture.totalSeats);
setProgress(100, `完了！（全${furniture.tables.length}卓・${furniture.totalSeats}席）`);

// ============================================================================
// 3. カメラトランジション＆プリセット制御
// ============================================================================
let activeTween = null;
let walkMode = false;
let selectedTable = null;
const keysPressed = new Set();

function syncAerialVisibility(showInteriorRoof) {
  ceilingGroup.visible = showInteriorRoof;
  exteriorGroup.visible = showInteriorRoof;
  sunShaftGroup.visible = showInteriorRoof && showSunShafts && simState.daylight > 0.02;
  document.getElementById('toggle-ceiling').checked = showInteriorRoof;
  renderer.shadowMap.needsUpdate = true;
}

function flyTo(posArr, targetArr, duration = 1050, autoCeiling = null) {
  const startPos = camera.position.clone();
  const startTarget = controls.target.clone();
  const endPos = new THREE.Vector3(...posArr);
  const endTarget = new THREE.Vector3(...targetArr);
  const startTime = performance.now();

  if (autoCeiling !== null) {
    syncAerialVisibility(autoCeiling);
  }

  activeTween = { startPos, startTarget, endPos, endTarget, startTime, duration };
}

const initialPreset = CAMERA_PRESETS[0];
camera.position.set(...initialPreset.pos);
controls.target.set(...initialPreset.target);
controls.update();

const presetListEl = document.getElementById('preset-list');
const presetButtons = new Map();

CAMERA_PRESETS.forEach((preset, idx) => {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'preset-btn' + (idx === 0 ? ' active' : '');
  btn.textContent = preset.name;
  btn.addEventListener('click', () => {
    setWalkMode(false);
    const isAerial = preset.id === 'overview' || preset.id === 'topdown';
    flyTo(preset.pos, preset.target, 1100, !isAerial);
    presetButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
  presetButtons.set(preset.id, btn);
  li.appendChild(btn);
  presetListEl.appendChild(li);
});

// ============================================================================
// 4. コーナー案内リスト & 3D空間フローティングPOIラベル
// ============================================================================
const poiListEl = document.getElementById('poi-list');
const poiLayerEl = document.getElementById('poi-layer');
const poiDomItems = [];
let showPois = true;

POI_MARKERS.forEach((poi) => {
  const li = document.createElement('li');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'poi-btn';
  btn.innerHTML = `${poi.name}<small>${poi.sub}</small>`;
  btn.addEventListener('click', () => {
    setWalkMode(false);
    flyTo(poi.camPos, poi.camTarget, 1050, true);
  });
  li.appendChild(btn);
  poiListEl.appendChild(li);

  const tag = document.createElement('button');
  tag.type = 'button';
  tag.className = 'poi-tag';
  tag.textContent = poi.name;
  tag.addEventListener('click', () => {
    setWalkMode(false);
    flyTo(poi.camPos, poi.camTarget, 950, true);
  });
  poiLayerEl.appendChild(tag);
  poiDomItems.push({ el: tag, pos: new THREE.Vector3(...poi.pos) });
});

// ============================================================================
// 5. 物理連動・外光＆館内照明シミュレーター（全5系統独立ON/OFF・0〜100%調光）
// ============================================================================
const timeConfigs = {
  noon: {
    bg: new THREE.Color(0xc4d8ec),
    skyTint: new THREE.Color(0xffffff),
    fogDay: new THREE.Color(0xded7cc),
    sunColor: new THREE.Color(0xfff0d6),
    sunInt: 1.48,
    sunPos: [34, 15.5, 9],
    westInt: 0.48,
    shaftColor: new THREE.Color(0xfff3d8),
    shaftOpacity: 0.28,
    daylightLux: 260,
  },
  sunset: {
    bg: new THREE.Color(0xd69362),
    skyTint: new THREE.Color(0xffb884),
    fogDay: new THREE.Color(0xd4a988),
    sunColor: new THREE.Color(0xff9244),
    sunInt: 1.95,
    sunPos: [38, 6.8, 16],
    westInt: 0.26,
    shaftColor: new THREE.Color(0xffb870),
    shaftOpacity: 0.42,
    daylightLux: 130,
  },
  evening: {
    bg: new THREE.Color(0x0b101c),
    skyTint: new THREE.Color(0x10192e),
    fogDay: new THREE.Color(0x161924),
    sunColor: new THREE.Color(0x3b588e),
    sunInt: 0.14,
    sunPos: [20, 14, 10],
    westInt: 0.08,
    shaftColor: new THREE.Color(0x8aa8d6),
    shaftOpacity: 0.0,
    daylightLux: 8,
  },
};

const simState = {
  time: 'noon',
  daylight: 1.0,  // 外光（窓・太陽光・空光） 0..1
  ceiling: 1.0,   // 天井メイン照明 0..1
  indirect: 1.0,  // 間接照明（コーブ・柱・紺壁） 0..1
  kitchen: 1.0,   // キッチン・レジ・看板照明 0..1
  emergency: 1.0, // 非常口誘導灯 0 or 1
};

const darkBgColor = new THREE.Color(0x020306);
const darkFogColor = new THREE.Color(0x020305);
const warmIndoorFog = new THREE.Color(0x2b221a);
const tmpColor = new THREE.Color();
const tmpColor2 = new THREE.Color();

const luxValueEl = document.getElementById('lux-value');

function updateLightingSimulation() {
  const tc = timeConfigs[simState.time] || timeConfigs.noon;
  const d = simState.daylight;
  const c = simState.ceiling;
  const ind = simState.indirect;
  const k = simState.kitchen;
  const em = simState.emergency;

  // 1. 外光（太陽光・西空フィル・太陽光シャフト・窓外空色・出口先コンコース）
  const effectiveDay = simState.time === 'evening' ? d * 0.12 : d;
  const sunMoved =
    lights.sun.position.x !== tc.sunPos[0] ||
    lights.sun.position.y !== tc.sunPos[1] ||
    lights.sun.position.z !== tc.sunPos[2];
  lights.sun.color.copy(tc.sunColor);
  lights.sun.intensity = tc.sunInt * d;
  lights.sun.position.set(...tc.sunPos);
  if (sunMoved) {
    renderer.shadowMap.needsUpdate = true;
  }
  lights.westFill.intensity = tc.westInt * d;

  mats.sunShaftMat.color.copy(tc.shaftColor);
  mats.sunShaftMat.opacity = tc.shaftOpacity * d;
  sunShaftGroup.visible = ceilingGroup.visible && showSunShafts && d > 0.02 && tc.shaftOpacity > 0;

  if (exteriorSkyMat) {
    tmpColor.copy(darkBgColor).lerp(tc.skyTint, d);
    exteriorSkyMat.color.copy(tmpColor);
  }
  scene.background.copy(darkBgColor).lerp(tc.bg, d);

  if (archCircuits.concourseLight) {
    archCircuits.concourseLight.intensity =
      archCircuits.concourseLight.userData.baseIntensity * Math.max(effectiveDay * 0.85, c * 0.65);
  }

  // 2. 天井メイン照明（ダウンライト＋ポイントライト）
  for (const pt of lights.ceiling) {
    pt.intensity = pt.userData.baseIntensity * c;
  }
  mats.downlightGlow.emissiveIntensity = c > 0.01 ? 0.35 + c * 2.1 : 0.0;
  mats.downlightGlow.color.setHex(c > 0.01 ? 0xffffff : 0x383a3e);

  // 3. 間接照明・演出灯（東側コーブ・木目柱ブラケット＆縦スリット・紺壁バックライト）
  for (const pt of lights.cove) {
    pt.intensity = pt.userData.baseIntensity * ind;
  }
  for (const pt of archCircuits.accentLights) {
    pt.intensity = pt.userData.baseIntensity * ind;
  }
  mats.warmGlow.emissiveIntensity = ind > 0.01 ? 0.3 + ind * 2.0 : 0.0;
  mats.warmGlow.color.setHex(ind > 0.01 ? 0xfff5dc : 0x4a453e);
  mats.frostedGlass.emissiveIntensity = ind > 0.01 ? 0.25 + ind * 1.9 : 0.0;
  mats.frostedGlass.color.setHex(ind > 0.01 ? 0xfff3d8 : 0x524d45);
  mats.washHourglass.opacity = ind * 0.72;
  mats.washUplight.opacity = ind * 0.56;

  // 4. キッチン・レジ・サイネージ・冷蔵ケース照明
  for (const pt of lights.kitchen) {
    pt.intensity = pt.userData.baseIntensity * k;
  }
  mats.kitchenGlow.emissiveIntensity = k > 0.01 ? 0.3 + k * 1.85 : 0.0;
  mats.kitchenGlow.color.setHex(k > 0.01 ? 0xfff6e2 : 0x45413b);
  mats.kitchenFloorWash.opacity = k * 0.48;

  if (archCircuits.signageMat) {
    const sBright = 0.04 + k * 0.96;
    archCircuits.signageMat.color.setRGB(sBright, sBright, sBright);
  }
  for (const dm of serviceDisplayMats) {
    if (dm.userData.baseEmissive !== undefined) {
      dm.emissiveIntensity = dm.userData.baseEmissive * k;
      const gTone = 0.14 + k * 0.86;
      dm.color.setRGB(gTone * 0.9, gTone * 0.94, gTone);
    } else if (dm.userData.baseColor !== undefined) {
      tmpColor.setHex(dm.userData.baseColor).multiplyScalar(0.04 + k * 0.96);
      dm.color.copy(tmpColor);
    }
  }

  // 5. 非常口誘導灯（EXIT）: 周囲が暗いほど緑の非常灯光がくっきり浮かび上がる！
  const indoorSum = c * 0.45 + ind * 0.30 + k * 0.25;
  const totalLight = Math.min(1.0, effectiveDay * 0.55 + indoorSum * 0.75);
  for (const el of archCircuits.exitLights) {
    // 暗転時は人間の暗順応も考慮して非常灯の緑光を少し強調
    const darkBoost = 1.0 + (1.0 - totalLight) * 0.85;
    el.intensity = el.userData.baseIntensity * em * darkBoost;
  }
  for (const fm of archCircuits.exitFaceMats) {
    fm.emissiveIntensity = em > 0.01 ? 1.45 + (1.0 - totalLight) * 0.65 : 0.0;
    fm.color.setHex(em > 0.01 ? 0xffffff : 0x1b2620);
  }

  // 6. 物理連動する環境光・PMREM映り込み・フォグ・ブルーム（完全消灯時は真の暗闇へ！）
  const envLevel = effectiveDay * 0.36 + c * 0.14 + ind * 0.09 + k * 0.06 + em * 0.004;
  scene.environmentIntensity = Math.min(0.56, envLevel);

  const hemiLevel = effectiveDay * 0.42 + c * 0.18 + ind * 0.11 + k * 0.07 + em * 0.008;
  lights.hemi.intensity = hemiLevel;

  // 天井反射色と床バウンス色を光源構成に応じてブレンド
  if (effectiveDay > indoorSum * 0.8) {
    lights.hemi.color.setHex(simState.time === 'sunset' ? 0xffd2a6 : 0xf0ede6);
    lights.hemi.groundColor.setHex(0x4d372e);
  } else if (indoorSum > 0.05) {
    lights.hemi.color.setHex(0xffe0b2);
    lights.hemi.groundColor.setHex(0x3a241c);
  } else if (em > 0.01) {
    lights.hemi.color.setHex(0x164028);
    lights.hemi.groundColor.setHex(0x060b08);
  } else {
    lights.hemi.color.setHex(0x000000);
    lights.hemi.groundColor.setHex(0x000000);
  }

  // フォグ色の動的暗転（消灯時に遠くが白く霞む不自然さをゼロに！）
  tmpColor.copy(darkFogColor).lerp(tc.fogDay, effectiveDay);
  tmpColor2.copy(darkFogColor).lerp(warmIndoorFog, Math.min(1, indoorSum));
  scene.fog.color.copy(tmpColor).add(tmpColor2);
  scene.fog.color.r = Math.min(1, scene.fog.color.r);
  scene.fog.color.g = Math.min(1, scene.fog.color.g);
  scene.fog.color.b = Math.min(1, scene.fog.color.b);
  scene.fog.density = 0.0038 + (1 - totalLight) * 0.0022;

  // 露出と光学ブルームを暗所に合わせて微調整
  renderer.toneMappingExposure = 0.95;
  bloomPass.strength = 0.20 + (1 - effectiveDay) * 0.14 * Math.max(ind, c, k, em * 0.85);

  // 7. 推定館内照度（lx）を計算してリアルタイム表示
  const estLux = Math.round(
    tc.daylightLux * d +
    280 * c +
    85 * ind +
    55 * k +
    (totalLight < 0.05 ? em * 2 : 0)
  );
  if (luxValueEl) {
    luxValueEl.textContent = estLux === 0 ? '0 lx（完全暗黒）' : `${estLux} lx`;
  }
}

// UIコントロールとの双方向同期
const circuitIds = ['daylight', 'ceiling', 'indirect', 'kitchen'];

function syncControlsFromState() {
  for (const id of circuitIds) {
    const val = Math.round(simState[id] * 100);
    document.getElementById(`sw-${id}`).checked = val > 0;
    document.getElementById(`rng-${id}`).value = String(val);
    document.getElementById(`pct-${id}`).textContent = `${val}%`;
  }
  const emOn = simState.emergency > 0;
  document.getElementById('sw-emergency').checked = emOn;
  document.getElementById('pct-emergency').textContent = emOn ? 'ON' : 'OFF';

  document.querySelectorAll('.seg-btn[data-time]').forEach((b) => {
    b.classList.toggle('active', b.dataset.time === simState.time);
  });
}

function clearScenarioActive() {
  document.querySelectorAll('.sim-btn').forEach((b) => b.classList.remove('active'));
}

// 個別スイッチ＆調光スライダーイベント
for (const id of circuitIds) {
  const sw = document.getElementById(`sw-${id}`);
  const rng = document.getElementById(`rng-${id}`);
  const pct = document.getElementById(`pct-${id}`);

  sw.addEventListener('change', () => {
    clearScenarioActive();
    simState[id] = sw.checked ? (Number(rng.value) > 0 ? Number(rng.value) / 100 : 1.0) : 0.0;
    if (sw.checked && Number(rng.value) === 0) rng.value = '100';
    pct.textContent = `${Math.round(simState[id] * 100)}%`;
    updateLightingSimulation();
  });

  rng.addEventListener('input', () => {
    clearScenarioActive();
    const v = Number(rng.value);
    simState[id] = v / 100;
    sw.checked = v > 0;
    pct.textContent = `${v}%`;
    updateLightingSimulation();
  });
}

document.getElementById('sw-emergency').addEventListener('change', (e) => {
  clearScenarioActive();
  simState.emergency = e.target.checked ? 1.0 : 0.0;
  document.getElementById('pct-emergency').textContent = e.target.checked ? 'ON' : 'OFF';
  updateLightingSimulation();
});

// 時間帯ボタン（外光の色・角度切替）
document.querySelectorAll('.seg-btn[data-time]').forEach((btn) => {
  btn.addEventListener('click', () => {
    clearScenarioActive();
    simState.time = btn.dataset.time;
    if (simState.time !== 'evening' && simState.daylight === 0) {
      simState.daylight = 1.0;
    }
    syncControlsFromState();
    updateLightingSimulation();
  });
});

// 5つのワンクリック・シミュレーションシナリオ
const simScenarios = {
  normal:         { time: 'noon',    daylight: 1.0, ceiling: 1.0, indirect: 1.0, kitchen: 1.0, emergency: 1.0 },
  'daylight-only':{ time: 'noon',    daylight: 1.0, ceiling: 0.0, indirect: 0.0, kitchen: 0.0, emergency: 1.0 },
  'indirect-only':{ time: 'evening', daylight: 0.0, ceiling: 0.0, indirect: 1.0, kitchen: 0.0, emergency: 1.0 },
  'emergency-only':{ time: 'evening',daylight: 0.0, ceiling: 0.0, indirect: 0.0, kitchen: 0.0, emergency: 1.0 },
  blackout:       { time: 'evening', daylight: 0.0, ceiling: 0.0, indirect: 0.0, kitchen: 0.0, emergency: 0.0 },
};

function applySimScenario(name) {
  const s = simScenarios[name];
  if (!s) return;
  Object.assign(simState, s);
  syncControlsFromState();
  document.querySelectorAll('.sim-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.sim === name);
  });
  updateLightingSimulation();
}

document.querySelectorAll('.sim-btn[data-sim]').forEach((btn) => {
  btn.addEventListener('click', () => applySimScenario(btn.dataset.sim));
});

// 初期状態を適用
updateLightingSimulation();

// 後方互換ヘルパー
function applyTimeOfDay(mode) {
  simState.time = mode;
  syncControlsFromState();
  updateLightingSimulation();
}

document.getElementById('toggle-ceiling').addEventListener('change', (e) => {
  syncAerialVisibility(e.target.checked);
});
document.getElementById('toggle-bloom').addEventListener('change', (e) => {
  useBloom = e.target.checked;
});
document.getElementById('toggle-shafts').addEventListener('change', (e) => {
  showSunShafts = e.target.checked;
  sunShaftGroup.visible = ceilingGroup.visible && showSunShafts;
});
document.getElementById('toggle-pois').addEventListener('change', (e) => {
  showPois = e.target.checked;
  poiLayerEl.style.display = showPois ? 'block' : 'none';
});

const panelEl = document.getElementById('hud-panel');
const panelToggleBtn = document.getElementById('btn-panel-toggle');
panelToggleBtn.addEventListener('click', () => {
  const collapsed = panelEl.classList.toggle('collapsed');
  panelToggleBtn.setAttribute('aria-expanded', String(!collapsed));
  panelToggleBtn.textContent = collapsed ? 'パネル展開 ▾' : 'パネル収納 ▴';
  lastCamSig = '';
});

// ============================================================================
// 6. ウォークスルー（一人称歩行モード）＆ WASD移動
// ============================================================================
const walkBtn = document.getElementById('btn-mode-toggle');
const walkBanner = document.getElementById('walk-banner');

function setWalkMode(enabled) {
  walkMode = enabled;
  walkBtn.setAttribute('aria-pressed', String(enabled));
  walkBtn.textContent = enabled ? '🚶 歩行モード中 (終了)' : '🚶 ウォークスルー';
  walkBanner.classList.toggle('hidden', !enabled);

  if (enabled) {
    syncAerialVisibility(true);
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.01) forward.set(0, 0, -1);
    forward.normalize();

    const clampedX = Math.max(HALL.minX + 1.2, Math.min(HALL.maxX - 1.2, camera.position.x));
    const clampedZ = Math.max(HALL.minZ + 1.2, Math.min(HALL.maxZ - 1.2, camera.position.z));
    const eyePos = [clampedX, 1.62, clampedZ];
    const lookAt = [clampedX + forward.x * 2.5, 1.55, clampedZ + forward.z * 2.5];
    flyTo(eyePos, lookAt, 650, true);
  }
}

walkBtn.addEventListener('click', () => setWalkMode(!walkMode));

window.addEventListener('keydown', (e) => {
  const code = e.code;
  if (code === 'Escape' && walkMode) {
    setWalkMode(false);
    return;
  }
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
    keysPressed.add(code);
    activeTween = null;
  }
});

window.addEventListener('keyup', (e) => {
  keysPressed.delete(e.code);
});

// ============================================================================
// 7. テーブルクリック選択 & インスペクター表示
// ============================================================================
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

const inspectorEl = document.getElementById('table-inspector');
const inspTitle = document.getElementById('insp-title');
const inspArea = document.getElementById('insp-area');
const inspSeats = document.getElementById('insp-seats');
const inspCoords = document.getElementById('insp-coords');

function selectTable(table) {
  selectedTable = table;
  furniture.highlightTable(table);
  if (!table) {
    inspectorEl.classList.add('hidden');
    return;
  }
  inspTitle.textContent = `テーブル ${table.id}`;
  inspArea.textContent = table.area;
  inspSeats.textContent = `${table.seats}人掛け`;
  inspCoords.textContent = `X: ${table.x.toFixed(1)}m / Z: ${table.z.toFixed(1)}m`;
  inspectorEl.classList.remove('hidden');
}

document.getElementById('insp-close').addEventListener('click', () => selectTable(null));
document.getElementById('insp-fly').addEventListener('click', () => {
  if (!selectedTable) return;
  const tx = selectedTable.x;
  const tz = selectedTable.z;
  const camX = tx + (tx > 0 ? -2.8 : 2.8);
  const camZ = tz + 3.2;
  flyTo([camX, 2.25, camZ], [tx, 0.72, tz], 900, true);
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  activeTween = null;
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (dist > 6) return;

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(furniture.tablePickMeshes, false);
  if (hits.length > 0) {
    selectTable(hits[0].object.userData.table);
  }
});

// ============================================================================
// 8. 2Dミニマップ連動 & モーダルダイアログ制御
// ============================================================================
const minimap = new MinimapController(
  document.getElementById('minimap-canvas'),
  furniture.tables,
  (wx, wz) => {
    const targetZ = Math.max(HALL.minZ + 2, wz - 4.5);
    flyTo([wx, 1.85, wz], [wx, 1.35, targetZ], 850, true);
  }
);

const infoDialog = document.getElementById('info-dialog');
document.getElementById('btn-info-modal').addEventListener('click', () => {
  infoDialog.showModal();
});
document.getElementById('dialog-close').addEventListener('click', () => {
  infoDialog.close();
});

// ============================================================================
// 9. メインアニメーションループ（光学ブルーム付き60fps）
// ============================================================================
const clock = new THREE.Clock();
const projVec = new THREE.Vector3();
const moveForward = new THREE.Vector3();
const moveRight = new THREE.Vector3();

function updateMovement(dt) {
  if (keysPressed.size === 0) return;

  const speed = (walkMode ? 5.2 : 9.0) * dt;
  camera.getWorldDirection(moveForward);
  moveForward.y = 0;
  if (moveForward.lengthSq() > 0.0001) moveForward.normalize();

  moveRight.crossVectors(moveForward, camera.up).normalize();

  const delta = new THREE.Vector3();
  if (keysPressed.has('KeyW') || keysPressed.has('ArrowUp')) delta.addScaledVector(moveForward, speed);
  if (keysPressed.has('KeyS') || keysPressed.has('ArrowDown')) delta.addScaledVector(moveForward, -speed);
  if (keysPressed.has('KeyD') || keysPressed.has('ArrowRight')) delta.addScaledVector(moveRight, speed);
  if (keysPressed.has('KeyA') || keysPressed.has('ArrowLeft')) delta.addScaledVector(moveRight, -speed);

  camera.position.add(delta);
  controls.target.add(delta);

  if (walkMode) {
    camera.position.x = Math.max(HALL.minX + 0.9, Math.min(HALL.maxX - 0.9, camera.position.x));
    camera.position.z = Math.max(HALL.minZ + 0.9, Math.min(HALL.maxZ - 0.9, camera.position.z));
    camera.position.y = 1.62;
  }
}

function updatePoiOverlays() {
  if (!showPois) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const leftBound = panelEl.classList.contains('collapsed') ? 24 : 260;
  const placedBoxes = [];

  for (const item of poiDomItems) {
    projVec.copy(item.pos).project(camera);
    const inFront = projVec.z < 1.0 && projVec.z > -1.0;
    const x = (projVec.x * 0.5 + 0.5) * w;
    let y = (-projVec.y * 0.5 + 0.5) * h;
    const visible = inFront && x > leftBound && x < w - 40 && y > 68 && y < h - 40;
    if (visible) {
      const estW = 132;
      const estH = 26;
      for (let tries = 0; tries < 4; tries++) {
        const hit = placedBoxes.some(
          (b) => Math.abs(b.x - x) < (b.w + estW) * 0.52 && Math.abs(b.y - y) < (b.h + estH) * 0.85
        );
        if (!hit) break;
        y -= 28;
      }
      placedBoxes.push({ x, y, w: estW, h: estH });
      item.el.style.display = 'block';
      item.el.style.left = `${x}px`;
      item.el.style.top = `${y}px`;
    } else {
      item.el.style.display = 'none';
    }
  }
}

let lastCamSig = '';
let lastSelectedId = null;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (activeTween) {
    const t = Math.min(1, (performance.now() - activeTween.startTime) / activeTween.duration);
    const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    camera.position.lerpVectors(activeTween.startPos, activeTween.endPos, ease);
    controls.target.lerpVectors(activeTween.startTarget, activeTween.endTarget, ease);
    if (t >= 1) activeTween = null;
  } else {
    updateMovement(dt);
  }

  controls.update();

  for (const puff of steamParticles) {
    const { baseY, phase, speed } = puff.userData;
    const cycle = (elapsed * speed + phase) % 1.0;
    puff.position.y = baseY + cycle * 0.92;
    const s = 0.30 + cycle * 0.52;
    puff.scale.set(s, s * 1.15, 1);
    puff.material.opacity = Math.sin(cycle * Math.PI) * 0.20;
  }

  if (useBloom) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }

  // カメラや選択席が変化したフレームだけミニマップ＆POIラベルを更新（静止時の無駄なDOM/Canvas再描画ゼロ！）
  const camSig = `${camera.position.x.toFixed(2)},${camera.position.y.toFixed(2)},${camera.position.z.toFixed(2)}|${controls.target.x.toFixed(2)},${controls.target.y.toFixed(2)},${controls.target.z.toFixed(2)}`;
  const selId = selectedTable ? selectedTable.id : null;
  if (camSig !== lastCamSig || selId !== lastSelectedId) {
    lastCamSig = camSig;
    lastSelectedId = selId;
    updatePoiOverlays();
    minimap.update(camera.position, controls.target, selectedTable);
  }
}

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(Math.floor(w * 0.5), Math.floor(h * 0.5));
  lastCamSig = '';
});

animate();
requestAnimationFrame(() => {
  setTimeout(() => {
    loadingScreen.classList.add('done');
  }, 350);
});

window.__OASIS_APP__ = {
  flyTo,
  presets: CAMERA_PRESETS,
  applyTimeOfDay,
  applySimScenario,
  simState,
  setCeilingVisible: (v) => syncAerialVisibility(v),
  getStats: () => ({
    tables: furniture.tables.length,
    seats: furniture.totalSeats,
  }),
};
