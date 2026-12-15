import * as THREE from 'three';

/**
 * 福岡工業大学 OASIS 空間専用のカスタム建築HDRI環境マップを生成（PMREM）
 * 東西の明るいキャンパス窓・暖かい天井コーブ照明帯・落ち着いたバーガンディ床の反射を再現し、
 * ステンレス・艶あり青タイル・クリアコート天板・斜めタイル床に本物の空間映り込みを与える。
 */
export function createOasisEnvironmentMap(renderer) {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x282422);

  // 1. 暖かい天井面＋黄金色の間接照明コーブ帯
  const ceilMat = new THREE.MeshBasicMaterial({ color: 0x9c968e, side: THREE.BackSide });
  const roomBox = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 36), ceilMat);
  envScene.add(roomBox);

  // 濃いバーガンディ〜ウォームトーンの床バウンス
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 36),
    new THREE.MeshBasicMaterial({ color: 0x3b2226 })
  );
  floorBounce.rotation.x = -Math.PI / 2;
  floorBounce.position.y = -4.9;
  envScene.add(floorBounce);

  // 東側・西側の明るい昼光大窓パネル（高輝度HDR色で美しいハイライト反射を作る）
  const eastWindowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 3.8, 4.2) });
  const eastWin = new THREE.Mesh(new THREE.PlaneGeometry(30, 6.2), eastWindowMat);
  eastWin.position.set(14.8, 0.4, 0);
  eastWin.rotation.y = -Math.PI / 2;
  envScene.add(eastWin);

  const westWindowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.5, 3.0) });
  const westWin = new THREE.Mesh(new THREE.PlaneGeometry(24, 5.4), westWindowMat);
  westWin.position.set(-14.8, 0.5, -4);
  westWin.rotation.y = Math.PI / 2;
  envScene.add(westWin);

  // 天井の暖かいコーブ間接照明ライン＆ダウンライト列（タイル・天板に柔らかな光の筋を映す）
  const warmStripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.5, 1.5) });
  for (const sx of [-7, -1, 5, 10]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 30), warmStripMat);
    strip.rotation.x = Math.PI / 2;
    strip.position.set(sx, 4.85, 0);
    envScene.add(strip);
  }

  // 南側キッチン照明帯
  const kitchenMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.5, 2.2) });
  const kitStrip = new THREE.Mesh(new THREE.PlaneGeometry(22, 2.6), kitchenMat);
  kitStrip.position.set(-2, 1.8, 17.8);
  kitStrip.rotation.y = Math.PI;
  envScene.add(kitStrip);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTex = pmrem.fromScene(envScene, 0.045).texture;
  pmrem.dispose();

  return envTex;
}
