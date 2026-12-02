// 새 맵(map-art-v2) 원정 5곳 — 벨트(행군) 화면의 이동 배경과 학생.
// 벨트는 384 x 128 좌표로 그린다 (게임 그대로). 캔버스 해상도만 R 배로 올려 새 원화를 선명하게 그린다.
// 층 속도는 본편과 같다: 원경 0.25 · 지면 1 · 근경 1.3, 용사의 무덤만 학생 뒤 묘비층 0.88 (viewer.js panoramas).
const NsfBelt = (() => {
  "use strict";
  const R = 4, T = (NSF_REL+"assets/v2/tools/map-art-v2/");
  // 학생 한 칸: 80 x 80 (좌표), 발 기준점 (40, 72). 256 단위 칸의 1 단위 = 서 있는 키 89 단위가 35.84 가 되는 배율.
  const CELL = 80, AX = 40, AY = 72, U = (384 / 960) * 89.6 / 89;
  const BG = {
    d1: ["expedition-yard", "yard-far", "yard-ground", "yard-front"],
    d2: ["expedition-ruins", "ruins-far", "ruins-ground", "ruins-front"],
    d3: ["expedition-belltower", "tower-far", "tower-ground", "tower-front"],
    d4: ["expedition-salt-rift", "salt-far", "salt-ground", "salt-front"],
    d5: ["expedition-hero-tomb", "tomb-far", "tomb-ground", "tomb-front", "tomb-memorials"]
  };
  // 전투로 넘어갈 때의 쿼터뷰 지도(종탑 · 균열 · 무덤)는 본편 assets/battle-fields/quarter/aa/ 가 이미 같은 원화다.
  // 벨트 SD 장 이름 → 전신 모션
  const MOTION = { walk: "run", idle: "idle", hit: "hit", win: "win", med: "meditate", down: "down", stand: "idle" };

  function installBelt() {
    for (const [dg, [folder, far, ground, fg, mem]] of Object.entries(BG)) {
      const at = name => T + folder + "/" + name + ".webp";
      BELT_ART.bg[dg] = Object.assign({ far: at(far), ground: at(ground), fg: at(fg) }, mem ? { mem: at(mem) } : {});
    }
  }

  /** 새 원화 배경 한 층 (3:1 전체 화면 그림)을 좌우로 이어 그린다. 처리했으면 true. */
  function tile(im, off) {
    if (!im || im.naturalHeight < 300) return false;
    const cx = BELT.cx, SW = BELT_ART.strip[0], SH = BELT_ART.strip[1];
    let x = ((off % SW) + SW) % SW - SW;
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = "high";
    for (; x < SW; x += SW) cx.drawImage(im, x, 0, SW + 0.5, SH);   // 0.5: 이음매 틈 방지
    cx.imageSmoothingEnabled = false;
    return true;
  }

  /** 직업의 벨트 장 줄 (SD 장 23개 순서 그대로). 새 원화 직업이 아니면 undefined, 그림이 아직 안 왔으면 null. */
  function strip(job) {
    if (!NSF_JOBS.has(job) || !NSF_ROWS[job]) return undefined;
    const names = BELT_ART.sd.frames, rows = {};
    for (const key of new Set(Object.values(MOTION))) {
      const url = NSF_ROWS[job][SPR_M[key]]; if (!url) return undefined;
      const img = nsfRowImage(url);
      if (!(img.complete && img.naturalWidth)) return null;
      rows[key] = img;
    }
    const cv = document.createElement("canvas"); cv.width = names.length * CELL * R; cv.height = CELL * R;
    const cx = cv.getContext("2d"); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = "high";
    names.forEach((name, i) => {
      const m = /^([a-z]+)(\d)?$/.exec(name), img = rows[MOTION[m[1]] || "idle"], frame = +(m[2] || 0);
      const side = img.naturalHeight, size = 256 * U * R;   // 아틀라스 한 칸(256 단위) → 벨트 크기
      cx.save();
      cx.beginPath(); cx.rect(i * CELL * R, 0, CELL * R, CELL * R); cx.clip();
      cx.drawImage(img, Math.min(frame, 3) * side, 0, side, side, i * CELL * R + (AX - 128 * U) * R, (AY - 170 * U) * R, size, size);
      cx.restore();
    });
    cv.__nsf = { sw: CELL * R, sh: CELL * R, dw: CELL, dh: CELL, ax: AX, ay: AY };
    return cv;
  }
  /** 그릴 때 쓰는 칸 크기 · 기준점 (새 원화 줄이면 그 값, 아니면 본편 SD 값). */
  const geo = (im, cw, ch, ax, ay) => (im && im.__nsf) || { sw: cw, sh: ch, dw: cw, dh: ch, ax, ay };
  return { R, installBelt, tile, strip, geo };
})();
