import { HALL, PILLARS, REGISTERS, COUNTER_SEATS } from '../data/layout.js';

/**
 * 座席配置図とリアルタイム連動する2Dミニマップコントローラー
 * - 全97卓・柱・青い円柱・レジ4レーン・キッチン・出入口を描画
 * - 現在のカメラ位置と視界コーンをリアルタイム表示
 * - ミニマップ上をクリックすると3Dカメラをその地点へスムーズ移動
 */
export class MinimapController {
  constructor(canvas, tables, onTeleport) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tables = tables;
    this.onTeleport = onTeleport;
    this.selectedTableId = null;

    this.pad = 12;
    this.w = canvas.width;
    this.h = canvas.height;
    this.innerW = this.w - this.pad * 2;
    this.innerH = this.h - this.pad * 2;

    // ベース背景（静的レイアウト）をオフスクリーンに焼き込んで高速化
    this.staticCanvas = document.createElement('canvas');
    this.staticCanvas.width = this.w;
    this.staticCanvas.height = this.h;
    this.renderStaticMap();

    this.canvas.addEventListener('click', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * this.w;
      const py = ((e.clientY - rect.top) / rect.height) * this.h;
      const world = this.toWorld(px, py);
      if (this.onTeleport) {
        this.onTeleport(world.x, world.z);
      }
    });
  }

  toCanvas(wx, wz) {
    const nx = (wx - HALL.minX) / HALL.width;
    const nz = (wz - HALL.minZ) / HALL.depth;
    return {
      x: this.pad + nx * this.innerW,
      y: this.pad + nz * this.innerH,
    };
  }

  toWorld(px, py) {
    const nx = Math.max(0.05, Math.min(0.95, (px - this.pad) / this.innerW));
    const nz = Math.max(0.05, Math.min(0.95, (py - this.pad) / this.innerH));
    return {
      x: HALL.minX + nx * HALL.width,
      z: HALL.minZ + nz * HALL.depth,
    };
  }

  renderStaticMap() {
    const ctx = this.staticCanvas.getContext('2d');
    const sx = this.innerW / HALL.width;
    const sy = this.innerH / HALL.depth;

    ctx.fillStyle = '#faf8f3';
    ctx.fillRect(0, 0, this.w, this.h);

    // 外壁枠
    ctx.strokeStyle = '#2d333d';
    ctx.lineWidth = 2.2;
    ctx.strokeRect(this.pad, this.pad, this.innerW, this.innerH);

    // 中央通路ハイライト
    const cTop = this.toCanvas(HALL.corridorMinX, HALL.minZ);
    ctx.fillStyle = '#f0e9db';
    ctx.fillRect(cTop.x, cTop.y, (HALL.corridorMaxX - HALL.corridorMinX) * sx, 34 * sy);

    // 西側「壁」ブロック
    const wallTop = this.toCanvas(-19.0, -3.0);
    ctx.fillStyle = '#d8dce2';
    ctx.fillRect(wallTop.x, wallTop.y, 4.7 * sx, 10.6 * sy);
    ctx.strokeStyle = '#7c8594';
    ctx.lineWidth = 1;
    ctx.strokeRect(wallTop.x, wallTop.y, 4.7 * sx, 10.6 * sy);

    // L字型キッチン
    ctx.fillStyle = '#d3d8df';
    const kSouth = this.toCanvas(-19.0, 18.8);
    ctx.fillRect(kSouth.x, kSouth.y, 26.0 * sx, 5.2 * sy);
    const kWest = this.toCanvas(-19.0, 12.2);
    ctx.fillRect(kWest.x, kWest.y, 4.7 * sx, 6.6 * sy);

    ctx.fillStyle = '#535c6b';
    ctx.font = '700 10px sans-serif';
    ctx.textAlign = 'center';
    const kLabel = this.toCanvas(-6.0, 21.6);
    ctx.fillText('キッチン', kLabel.x, kLabel.y);

    // カウンター6席
    const cnt = this.toCanvas(COUNTER_SEATS.x - 0.3, COUNTER_SEATS.zStart);
    ctx.fillStyle = '#c9a678';
    ctx.fillRect(cnt.x, cnt.y, 0.7 * sx, (COUNTER_SEATS.zEnd - COUNTER_SEATS.zStart) * sy);

    // レジ4レーン
    for (const r of REGISTERS) {
      const p = this.toCanvas(r.x - r.width / 2, r.z - r.length / 2);
      ctx.fillStyle = '#9aa8be';
      ctx.fillRect(p.x, p.y, r.width * sx, r.length * sy);
    }

    // テーブル97卓（席数別カラー・配置図準拠）
    for (const t of this.tables) {
      const p = this.toCanvas(t.x, t.z);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-(t.rotY || 0));

      let fill = '#ecd4ad'; // 6〜8席
      if (t.seats <= 4) fill = '#bdd2e8';
      else if (t.seats >= 10) fill = '#efc0b5';

      const tw = t.w * sx;
      const td = t.d * sy;
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#6c5a49';
      ctx.lineWidth = 0.7;
      ctx.fillRect(-tw / 2, -td / 2, tw, td);
      ctx.strokeRect(-tw / 2, -td / 2, tw, td);
      ctx.restore();
    }

    // 柱（木目角柱×3 ＋ 青い円柱）
    for (const pl of PILLARS) {
      const p = this.toCanvas(pl.x, pl.z);
      if (pl.type === 'wood-square') {
        ctx.fillStyle = '#364152';
        ctx.fillRect(p.x - (pl.w * sx) / 2, p.y - (pl.d * sy) / 2, pl.w * sx, pl.d * sy);
      } else {
        ctx.fillStyle = '#1f53ab';
        ctx.beginPath();
        ctx.arc(p.x, p.y, pl.r * sx, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 出入口マーカー
    ctx.fillStyle = '#c83e32';
    ctx.font = '700 9px sans-serif';
    ctx.textAlign = 'center';
    const ex = this.toCanvas(-1.3, -23.0);
    ctx.fillText('↑出口', ex.x, ex.y + 4);
    const en1 = this.toCanvas(14.4, 23.0);
    ctx.fillText('↑入口', en1.x, en1.y);
    const en2 = this.toCanvas(17.4, 20.4);
    ctx.fillText('←入口', en2.x, en2.y + 3);
  }

  update(cameraPos, cameraTarget, selectedTable = null) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.drawImage(this.staticCanvas, 0, 0);

    // 選択テーブルのハイライト
    if (selectedTable) {
      const sx = this.innerW / HALL.width;
      const sy = this.innerH / HALL.depth;
      const p = this.toCanvas(selectedTable.x, selectedTable.z);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-(selectedTable.rotY || 0));
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(-(selectedTable.w * sx) / 2 - 2, -(selectedTable.d * sy) / 2 - 2, selectedTable.w * sx + 4, selectedTable.d * sy + 4);
      ctx.restore();
    }

    // カメラ位置＋視界コーン
    const cp = this.toCanvas(cameraPos.x, cameraPos.z);
    const tp = this.toCanvas(cameraTarget.x, cameraTarget.z);
    const angle = Math.atan2(tp.y - cp.y, tp.x - cp.x);

    ctx.save();
    ctx.translate(cp.x, cp.y);
    ctx.rotate(angle);
    ctx.fillStyle = 'rgba(37, 99, 235, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 26, -0.45, 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cp.x, cp.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
