// 새 맵(map-art-v2) 경과 보고 12곳 — 배경과 곁들이는 그림(가구 · NPC · 손님)을 게임 경과 보고 무대에 올린다.
// 값은 mockups/map-art-v2/viewer.js 의 reportRooms · *Props · *Furnishings 를 옮긴 것이다 (960 x 320 무대 좌표).
// 학생 크기는 모든 장소가 같은 기준(NSF_SPRITE_UNIT)이라 목업의 bodyScale 배율은 1 이다.
const NsfReportMaps = (() => {
  "use strict";
  const T = (NSF_REL+"assets/v2/tools/map-art-v2/"), REF = 320 * 0.28;   // 89.6 = 기준 학생 키 (960 무대)
  const BG = {
    gym: "gym/draft-03.webp", arena: "arena/draft-01.webp", hall: "hall/draft-01.webp", library: "library/draft-01.webp",
    chapel: "chapel/draft-01.webp", infirm: "infirm/draft-02.webp",
    farm: "farm/draft-01.webp", church: "church/draft-01.webp", hunt: "hunt/draft-01.webp", salon: "salon/draft-01.webp",
    inn: "inn/room-base.webp", tavern: "tavern/draft-01.webp",
    // 계절 일과 — 해변(정지 시안) · 겨울 학원 마당 · 난롯가 · 설산(이동 배경의 원경이 밑그림)
    beach: "summer-beach-concept.webp", snowyard: "snowyard/draft-01.webp", fireside: "fireside/draft-01.webp", snowclimb: "snowclimb/climb-far.webp"
  };
  // 수련관 새 원화: 앞 두 자리는 매트 위 접지점(무대 높이의 72.4% · 65%)에 맞춘다 (viewer.js lessonFloor).
  const SLOT_FIX = { hall: { 0: 0.724, 1: 0.65 } };
  const SEASON = { summer: "summer", fall: "autumn", autumn: "autumn", winter: "winter" };
  const unit = () => (typeof NSF_SPRITE_UNIT === "number" ? NSF_SPRITE_UNIT : 1105);
  // 학생 발 높이: 12cqw 버튼을 65% 올린 가운데에서 42 게임 단위 아래 (viewer.js reportFloorY).
  const floorY = top => 320 * top / 100 + 960 * (42 / unit() - 0.12 * 0.15);
  const topOf = y => (y - 960 * (42 / unit() - 0.12 * 0.15)) / 320 * 100;

  // 먼지 털기 — 깃털이 닿는 자리 (89 단위 서 있는 기준 · 오른쪽 보기)
  const dusterContact = {
    puppeteer: [26, -50], rogue: [37, -72], wizard: [26, -62], paladin: [40, -62], spellsword: [25, -55],
    darkpriest: [26, -55], archer: [43, -55], bard: [29, -71], druid: [26, -63], enchanter: [30, -63],
    forcemage: [42, -53], gunner: [44, -58], monk: [30, -63], ninja: [41, -59], priest: [29, -54],
    sword: [34, -54], timemage: [32, -68]
  };
  const infirmHeadLeft = new Set(["rogue", "spellsword", "bard", "monk", "ninja", "priest", "sword"]);
  // 눈 뜸 → 내리깔기 → 깜빡 → 다시 뜸 (viewer.js keeperFrameEnds)
  const keeper = t => { const w = t % 2210; return w < 1600 ? 0 : w < 1800 ? 1 : w < 1910 ? 2 : 3; };

  function dusterStands(c, furniture, only) {
    const out = [];
    c.members.forEach((job, i) => {
      if (c.actions[i] !== "dust" || (only && !only(i))) return;
      const piece = Array.isArray(furniture) ? furniture[out.length] : furniture;
      if (!piece) return;
      const seat = c.seats[i], [sx, top] = c.layout.slots[seat], y = floorY(top), flip = c.layout.face[seat] === "L";
      const [x, yy] = dusterContact[job] || [30, -60];
      out.push({ ...piece, x: sx * 9.6, y, offX: (flip ? -x : x) * 89.6 / 89, offY: yy * 89.6 / 89, flip, seat, behind: true });
    });
    return out;
  }
  function seatedPatron(name, x, y, flip) {
    const tavern = name === "brewer" || name === "minstrel";
    const reg = tavern ? { height: 86, ground: 944 / 960 } : (name === "adventurer" || name === "merchant")
      ? { height: 80, ground: 496 / 504 } : { height: 86, ground: 568 / 576 };
    return { src: (tavern ? "tavern/" : "inn/") + "patron-" + name + ".webp", x, y, depth: y, flip, ...reg };
  }
  function dining(t, height) {
    const parts = [
      { src: "inn/table-top.webp", x: t.x, y: t.y, height, depth: t.y - 14 },
      { src: "inn/table-front.webp", x: t.x, y: t.y, height, depth: t.y }
    ];
    if (t.meal) parts.push({ src: "inn/table-meal-" + t.meal + ".webp", x: t.x, y: t.y, width: height * 424 / 381, depth: t.y - 13 });
    return parts;
  }
  function windows(folder, prefix, season) {
    const s = SEASON[season];
    return s ? [{ src: folder + "/" + prefix + s + ".webp", x: 0, top: 0, width: 960, anchor: 0, depth: -1 }] : [];
  }

  const PROPS = {
    gym: () => [],
    arena(c) {
      // 짝이 없는 학생 맞은편 빈자리에 연습 인형
      const free = c.layout.slots.findIndex((_, j) => !c.seats.includes(j));
      const [x, top] = free >= 0 ? c.layout.slots[free] : [91.6, c.layout.slots[4][1]];
      const y = floorY(top);
      return [{ src: "arena/dummy.webp", x: x * 9.6, y, depth: y - 0.1, height: REF * 0.9 * 1391 / 1383, ground: 1387 / 1391, anchor: 413 / 772 }];
    },
    hall() {
      // 칠판 앞 마스터 (viewer.js drawHallMaster · 발 [336,584] · 분필 [66,160] · 키 1.15배)
      const scale = 1.15 * REF / 544, foot = 320 * 0.3867 + (584 - 160) * scale, shift = Math.max(0, 320 * 0.603 - foot);
      const x = 960 * 0.8516 + (336 - 66) * scale + 3.5 * shift, y = foot + shift;
      return [{ src: "hall/teacher.webp", cells: 4, x, y, height: 640 * scale, anchor: 336 / 680, ground: 584 / 640, depth: 0.5,
        frame: t => { const p = (t + 125) % 1440; return p < 270 ? 0 : p < 720 ? 1 : p < 1170 ? 2 : 3; } }];
    },
    library: c => windows("library", "window-", c.season),
    chapel(c) {
      return c.layout.slots.map(([x, top], seat) => { const y = floorY(top);
        return { src: "chapel/cushion.webp", x: x * 9.6, y: y - REF * 0.02, width: REF * 0.92 * 1995 / 1982, anchor: 997 / 1995, ground: 204 / 655, seat, behind: true }; });
    },
    infirm(c) {
      const beds = c.layout.slots.flatMap(([x, top], seat) => { const y = floorY(top);
        const bed = { x: x * 9.6, y, width: 213, anchor: 433 / 1028, ground: 615 / 1063, flip: c.layout.face[seat] === "R", seat };
        return [{ ...bed, src: "infirm/bed-02-back.webp", behind: true }, { ...bed, src: "infirm/bed-02-front.webp", behind: false }]; });
      return [...windows("infirm", "window-02-", c.season), ...beds];
    },
    farm: () => [{ src: "farm/owner-bench.webp", x: 165, y: 117, height: 64 * 1249 / 1239, ground: 1245 / 1249, anchor: 505 / 879, depth: 117 }],
    church(c) {
      return [...dusterStands(c, { src: "church/hymnal.webp", height: 67, anchor: 379 / 748, ground: 191 / 1391 }),
        { src: "church/nun-idle.webp", cells: 4, x: 307, y: 119, depth: 119, height: 84 * 561 / 549, anchor: 146 / 264, ground: 554 / 561 }];
    },
    hunt: () => [{ src: "hunt/hunter-idle.webp", cells: 4, x: 260, y: 120, depth: 120, height: 80 * 596 / 586, anchor: 146 / 319, ground: 590 / 596 }],
    salon(c) {
      return [...dusterStands(c, { src: "salon/work-tray.webp", height: 76, anchor: 330 / 953, ground: 380 / 1374 }),
        { src: "salon/guest-station.webp", x: 634, y: 149, height: 140, depth: 126 },
        { src: "salon/owner-snip-v2.webp", cells: 4, period: 200, x: 567, y: 127, height: 89.6 * 611 / 574, anchor: 159 / 399, ground: 604 / 611, depth: 127 }];
    },
    tavern(c) {
      const tables = [
        { x: 325, y: 222, meal: "drinking", left: "brewer", right: "merchant" },
        { x: 673, y: 206, meal: "half", left: "minstrel", right: "fox" }
      ];
      const seating = tables.flatMap(t => [...dining(t, 49), seatedPatron(t.left, t.x - 59, t.y - 6, false), seatedPatron(t.right, t.x + 59, t.y - 6, true)]);
      const work = dusterStands(c, [
        { src: "tavern/tap-stand.webp", height: 68, anchor: 180 / 538, ground: 77 / 826 },
        { src: "tavern/service-stand.webp", height: 65, anchor: 133 / 547, ground: 62 / 740 }
      ]);
      return [
        { src: "tavern/keeper-idle.webp", cells: 4, x: 624, y: 74.5, depth: 1, height: 89.6 * 616 / 558, anchor: 144 / 288, ground: 375 / 616 },
        { src: "tavern/counter-front.webp", x: 0, top: 0, width: 960, anchor: 0, depth: 2 },
        ...seating, ...work
      ];
    },
    inn() {
      const tables = [
        { x: 417, y: 213, flip: false, meal: "served" }, { x: 668, y: 183, flip: true, meal: "drinking" },
        { x: 148, y: 274, flip: false, meal: "half" }, { x: 853, y: 249, flip: true, meal: "finished" }
      ], patrons = ["adventurer", "fox", "merchant", "cat"];
      const props = tables.flatMap((t, i) => [seatedPatron(patrons[i], t.x + (t.flip ? 59 : -59), t.y - 6, t.flip), ...dining(t, 49)]);
      props.push({ src: "inn/innkeeper-idle.webp", cells: 4, x: 434, y: 126, height: 89, depth: 126 },
        { src: "inn/reception-counter.webp", x: 480, top: 0, width: 960, depth: 139 });
      return props;
    },
    beach: () => [],
    snowclimb: () => [],
    snowyard(c) {
      // 눈사람: 먼저 만들어 둔 두 개가 뒤에 선다. 눈싸움: 양쪽 눈벽이 학생 앞을 가린다.
      return c.kind === "snowroll" ? [
        // 시안 자리(85,148 · 888,153)는 돌담 위 · 깃대 밑동에 걸쳐 떠 보여서 눈밭 위로 옮겼다 (돌담 오른쪽 · 벤치 앞).
        { src: "snowyard/snowman-scarf.webp", x: 114, y: 170, height: 69, depth: 150 },
        { src: "snowyard/snowman-small.webp", x: 903, y: 170, height: 48, depth: 150 }
      ] : [
        // 학생 뒤에 한 벌 깔고, 학생 몸을 가리는 앞면은 학생 버튼 안에 따로 넣는다 (season · 이름표가 벽에 묻히지 않게).
        { src: "snowyard/snow-wall.webp", x: 240, y: 293, width: 320, depth: 150 },
        { src: "snowyard/snow-wall-right.webp", x: 720, y: 293, width: 320, depth: 150 }
      ];
    },
    fireside: () => [{ src: "fireside/flame-strip.webp", cells: 4, period: 180, x: 480, top: 125, width: 80, depth: 0 }]
  };

  // 음식 운반 — 손님 식탁 옆(빈 쪽)까지 걸어가 내려놓고 제자리로 돌아온다. 좌표는 960 x 320 무대의 발 위치.
  // 여관은 손님이 앉지 않은 쪽 옆, 주점은 양옆에 손님이 있어 식탁 앞.
  const SERVE = {
    inn: [[417 + 46, 213 + 6], [668 - 46, 183 + 6], [148 + 46, 274 + 6], [853 - 46, 249 + 6]],
    tavern: [[325, 222 + 14], [673, 206 + 14]]
  };
  // 운반 길을 막는 것 (960 x 320 무대의 발 위치 · 반지름 px). 깊이 방향은 납작하게 보이므로 세로 거리는 2배로 센다.
  // 식탁 · 앉은 손님은 PROPS 의 자리와 같다. 제자리에서 일하는 다른 학생도 피한다.
  const BLOCK = {
    inn: [[417, 213, -1], [668, 183, 1], [148, 274, -1], [853, 249, 1]].flatMap(([x, y, side]) => [[x, y, 30], [x + side * 59, y - 6, 24]]),
    tavern: [[325, 222], [673, 206]].flatMap(([x, y]) => [[x, y, 30], [x - 59, y - 6, 24], [x + 59, y - 6, 24]])
  };
  const hitAt = (p, blocks) => blocks.reduce((worst, [x, y, r]) => Math.max(worst, r - Math.hypot(p[0] - x, (p[1] - y) * 2)), 0);
  const lengthOf = path => path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
  /** 꺾은선 위에서 처음부터 dist 만큼 간 자리와 그 구간의 가로 방향. */
  function along(path, dist) {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i], seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (dist <= seg || i === path.length - 1) { const k = seg ? Math.min(1, dist / seg) : 1; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] - a[0]]; }
      dist -= seg;
    }
    return [path[0][0], path[0][1], 0];
  }
  /** 길이 막힌 정도: 6px 마다 재서 가장 깊이 파고든 값 (0 이면 아무것도 안 뚫는다). 도착 20px 앞은 식탁 바로 옆이라 빼고 잰다. */
  function blocked(path, blocks) {
    const total = lengthOf(path); let worst = 0;
    for (let d = 14; d < total - 20; d += 6) worst = Math.max(worst, hitAt(along(path, d), blocks));
    return worst;
  }
  /** 제자리 → 식탁 옆. 곧은 길이 손님 · 식탁을 뚫으면 앞쪽(화면 아래쪽) 통로로 돌아간다. */
  function route(home, target, blocks) {
    const front = Math.max(home[1], target[1]) + 30, lane = Math.min(300, front);
    const options = [
      [home, target],
      [home, [home[0], target[1] + 8], target],                      // 먼저 세로로, 그다음 식탁 줄을 따라
      [home, [target[0], home[1]], target],                          // 먼저 가로로
      [home, [home[0], lane], [target[0], lane], target],            // 앞 통로로 돌아서
      [home, [home[0], lane], [target[0] + (home[0] < target[0] ? -36 : 36), lane], target]
    ];
    // 바로 아래가 막힌 자리(손님 뒤쪽)는 옆으로 비켜서 내려간다
    for (const side of [-60, 60, -110, 110]) options.push([home, [home[0] + side, home[1]], [home[0] + side, lane], [target[0], lane], target]);
    let best = options[0], score = Infinity;
    for (const path of options) {
      const s = blocked(path, blocks) * 400 + lengthOf(path);      // 조금이라도 뚫는 길은 돌아가는 길보다 나쁘다
      if (s < score) { score = s; best = path; }
    }
    return best;
  }
  const CARRY_SPEED = 60, CARRY_SERVE = 900, CARRY_REST = 700, CARRY_STILL = 3;   // px/초(960 무대) · 내려놓는 ms · 돌아와 쉬는 ms · 멈춘 컷
  const movers = [];
  let moveRaf = 0;
  function carriers(key, host, c) {
    const points = SERVE[key]; if (!points) return;
    const buttons = [...host.querySelectorAll("[data-dr-student]")], taken = new Set();
    let reduced = false; try { reduced = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    const homes = c.seats.map(seat => { const [sx, top] = c.layout.slots[seat]; return [sx * 9.6, floorY(top)]; });
    c.actions.forEach((action, i) => {
      const btn = buttons[i], cv = btn && btn.querySelector("canvas.spr");
      if (action !== "carry" || !cv) return;
      const home = homes[i];
      // 가장 가까운 식탁부터, 다른 운반 학생이 맡지 않은 곳으로
      const order = points.map((pt, j) => [Math.hypot(pt[0] - home[0], pt[1] - home[1]), j]).sort((a, b) => a[0] - b[0]);
      const pick = (order.find(([, j]) => !taken.has(j)) || order[0])[1]; taken.add(pick);
      const target = points[pick];
      if (reduced || Math.hypot(target[0] - home[0], target[1] - home[1]) < 4) { cv.dataset.f = CARRY_STILL; return; }
      const others = homes.filter((_, j) => j !== i && c.actions[j] !== "carry").map(p => [p[0], p[1], 22]);
      const path = route(home, target, (BLOCK[key] || []).concat(others)), len = lengthOf(path);
      movers.push({ btn, cv, path, back: path.slice().reverse(), len, go: len / CARRY_SPEED * 1000, homeFlip: cv.classList.contains("flip"),
        offset: movers.length * 800, state: "", left: null });
    });
    if (movers.length && !moveRaf) moveRaf = requestAnimationFrame(moveTick);
  }
  function moveTick(now) {
    moveRaf = 0;
    for (let i = movers.length - 1; i >= 0; i--) {
      const m = movers[i];
      if (!m.btn.isConnected) { movers.splice(i, 1); continue; }
      const cycle = 2 * m.go + CARRY_SERVE + CARRY_REST, t = (now + m.offset) % cycle;
      let p, state;   // p: [x, y, 가는 방향 dx]
      if (t < m.go) { p = along(m.path, t / m.go * m.len); state = "go"; }
      else if (t < m.go + CARRY_SERVE) { p = along(m.path, m.len); state = "serve"; }
      else if (t < 2 * m.go + CARRY_SERVE) { p = along(m.back, (t - m.go - CARRY_SERVE) / m.go * m.len); state = "back"; }
      else { p = [m.path[0][0], m.path[0][1], 0]; state = "rest"; }
      const top = topOf(p[1]);
      m.btn.style.left = (p[0] / 9.6).toFixed(3) + "%"; m.btn.style.top = top.toFixed(3) + "%"; m.btn.style.zIndex = Math.round(top);
      // 걷는 동안은 가는 쪽을 본다 (세로로만 움직일 때는 보던 쪽 그대로). 쉴 때는 원래 방향.
      const left = state === "rest" ? m.homeFlip : Math.abs(p[2]) > 0.5 ? p[2] < 0 : m.left;
      if (left !== m.left && left != null) { m.left = left; m.cv.classList.toggle("flip", left); }
      if (state !== m.state) {
        m.state = state;
        if (state === "go" || state === "back") { delete m.cv.dataset.f; m.cv.dataset.t0 = "0"; } else m.cv.dataset.f = CARRY_STILL;
      }
    }
    if (movers.length) moveRaf = requestAnimationFrame(moveTick);
  }

  const sizes = new Map();   // src → Promise<[w, h]>
  function sizeOf(src) {
    if (!sizes.has(src)) sizes.set(src, new Promise((resolve, reject) => {
      const img = new Image(); img.onload = () => resolve([img.naturalWidth, img.naturalHeight]); img.onerror = reject; img.src = src;
    }));
    return sizes.get(src);
  }
  let run = 0, timer = 0;
  const animated = [];

  // inside: 그 자리 학생 버튼 [버튼, 자리 x%, 자리 top%]. 학생 몸은 덮되 이름표 · 컨디션 바보다는 아래에 둔다.
  function place(host, prop, z, before, token, inside) {
    const src = T + prop.src;
    sizeOf(src).then(([nw, nh]) => {
      if (token !== run || !host.isConnected) return;
      const cells = prop.cells || 1, sw = nw / cells, sh = nh;
      const w = prop.width ?? prop.height * sw / sh, h = w * sh / sw, a = prop.anchor ?? 0.5;
      const top = prop.top === undefined ? prop.y - h * (prop.ground ?? 1) : prop.top;
      const x = prop.x + (prop.offX || 0), left = prop.flip ? x - w * (1 - a) : x - w * a;
      const el = document.createElement("div");
      el.className = "nsf-prop"; el.setAttribute("aria-hidden", "true");
      const art = `background-image:url("${src}");background-size:${cells * 100}% 100%;` + (prop.flip ? "transform:scaleX(-1);" : "");
      const avatar = inside && inside[0].isConnected && inside[0].querySelector(".dr-avatar");
      if (avatar) {
        // 학생 버튼은 12cqw 정사각형을 (-50%, -65%) 옮긴 상자다 → 무대 좌표를 버튼 안 % 로 바꾼다.
        const side = 960 * 0.12, bx = inside[1] * 9.6 - side / 2, by = inside[2] * 3.2 - side * 0.65, pc = v => (v / side * 100).toFixed(3) + "%";
        el.style.cssText = `left:${pc(left - bx)};top:${pc(top + (prop.offY || 0) - by)};width:${pc(w)};height:${pc(h)};` + art;
        avatar.after(el);
      } else {
        el.style.cssText = `left:${(left / 9.6).toFixed(3)}%;top:${((top + (prop.offY || 0)) / 3.2).toFixed(3)}%;width:${(w / 9.6).toFixed(3)}%;height:${(h / 3.2).toFixed(3)}%;z-index:${z};` + art;
        if (before) host.prepend(el); else host.append(el);
      }
      if (cells > 1) animated.push({ el, cells, at: prop.frame || (prop.period ? t => Math.floor(t / prop.period) % cells : keeper) });
    }).catch(() => {});
  }
  function tick() {
    const t = performance.now();
    for (let i = animated.length - 1; i >= 0; i--) {
      const p = animated[i];
      if (!p.el.isConnected) { animated.splice(i, 1); continue; }
      const f = p.at(t);
      if (p.f !== f) { p.f = f; p.el.style.backgroundPositionX = (p.cells > 1 ? f * 100 / (p.cells - 1) : 0) + "%"; }
    }
    if (!animated.length) { clearInterval(timer); timer = 0; }
  }

  /** 장면을 그린 뒤 부른다. s: 장면, layout: 자리표, visible: 보이는 학생, seats: 학생 i 가 선 자리 번호. */
  function dress(stage, s, layout, visible, seats) {
    const key = s.job || s.facility, host = stage.querySelector("#drStudents");
    const token = ++run;
    animated.length = 0; movers.length = 0;
    stage.querySelectorAll(".nsf-prop").forEach(el => el.remove());
    stage.toggleAttribute("data-nsf-map", !!BG[key]);
    if (!host || !BG[key] || !PROPS[key]) return;
    const motionOf = Object.fromEntries(Object.entries(SPR_M).map(([k, v]) => [v, k]));
    const canvases = [...host.querySelectorAll("[data-dr-student]")].map(b => b.querySelector("canvas.spr"));
    const c = { members: visible.map(x => x.job), seats: visible.map((_, i) => seats[i]), layout, season: s.season, kind: kind(s),
      actions: canvases.map(cv => cv ? motionOf[+cv.dataset.m] : null) };
    if (key === "infirm") canvases.forEach((cv, i) => {   // 원화의 머리 방향이 왼쪽인 직업은 베개 쪽으로 뒤집는다
      if (cv) cv.classList.toggle("flip", (layout.face[c.seats[i]] === "L") !== infirmHeadLeft.has(c.members[i])); });
    const list = PROPS[key](c).map((p, i) => ({ p, i,
      z: p.seat != null ? Math.round(layout.slots[p.seat][1]) : Math.max(0, Math.round(topOf(p.depth ?? p.y ?? 0))),
      before: p.seat != null ? !!p.behind : false, order: p.depth ?? 0 }));
    // 같은 z 는 문서 순서가 앞뒤를 정한다: 깊이가 얕은 것부터 붙이고, 학생 뒤에 둘 것은 학생들 앞에 끼운다.
    list.sort((a, b) => a.order - b.order || a.i - b.i);
    list.filter(e => e.before).reverse().forEach(e => place(host, e.p, e.z, true, token));
    const buttons = [...host.querySelectorAll("[data-dr-student]")];
    list.filter(e => !e.before).forEach(e => {
      // 학생이 있는 자리의 '학생 앞' 그림(침대 앞면)은 그 학생 버튼 안, 이름표 아래에 넣는다.
      const i = e.p.seat != null ? c.seats.indexOf(e.p.seat) : -1;
      place(host, e.p, e.z, false, token, i >= 0 && buttons[i] ? [buttons[i], layout.slots[e.p.seat][0], layout.slots[e.p.seat][1]] : null);
    });
    if (!timer) timer = setInterval(tick, 50);
    carriers(key, host, c);
  }

  // ── 계절 일과 (여름 해변 · 겨울 학원 마당 · 설산 등반 · 난롯가) ─────────────────────────────
  // 값은 mockups/map-art-v2/viewer.js 의 melonSpots · snowFightPositions · snowRoll* · fireside · panoramas 를 옮긴 것이다.
  // 컷은 장면 시간(elapsed)으로 고른다 → 일시정지 · 배속 · 장면 넘기기를 그대로 따른다.
  const MELON = [[480, 229], [350, 192], [610, 192], [235, 263], [725, 263]];      // 타격자 · 뒤 좌우 · 앞 좌우 (발 위치)
  const SNOWFIGHT = [[243, 220], [726, 220], [340, 199], [624, 199], [144, 240]];   // 번갈아 좌 · 우 편
  const CLIMB_Y = [242, 222, 252, 229, 246], CLIMB_GAP = 136;
  // 난롯가 앞 가운데 자리는 시안(89.62%)보다 올렸다: 이름표 · 컨디션 바가 무대 아래로 잘리지 않게.
  const FIRE_SLOTS = [[37.5, 65.87], [62.5, 65.87], [23.23, 74.93], [73.33, 77.12], [47.4, 81]], FIRE_FACE = "RLRLR";
  const ROLL_FACE = "LRLRR", ROLL_TRAVEL = 28, ROLL_FRAMES = 8;
  const MS = { strike: 220 / 0.7, win: 180, snowthrow: 180 / 0.7, snowroll: 220 / 0.7, climb: 220 / 0.7, beachrun: 150, gymrun: 120 };
  // 이동 배경: [원경, 지면, 근경] · 지면 속도 px/초 (960 무대). 층 속도 비율은 0.25 · 1 · 1.3.
  const PAN = {
    beachrun: { files: ["beach/run-far", "beach/run-sand", "beach/run-front"], pace: 85 },   // 시안은 125 · 컷 120ms — 느긋하게 낮췄다
    snowclimb: { files: ["snowclimb/climb-far", "snowclimb/climb-ground", "snowclimb/climb-front"], pace: 37.5 }
  };
  const strikers = new WeakMap();
  let cur = null, blizzardImg = null;

  // 기초 체력 달리기: 제자리가 아니라 단련장을 좌우로 오간다. 속도 px/초, 줄(뒤 · 앞)마다 달리는 폭 (무대 폭 비율).
  const GYM_RUN = { speed: 120, back: [0.22, 0.78], front: [0.10, 0.90] };
  function kind(s) {
    if (s.job) return null;
    const am = s.phase === "am";
    if (s.facility === "gym") return am && s.trainingId === "basic" ? "gymrun" : null;
    if (s.facility === "beach") return am && s.trainingId === "smelon" ? "melon" : am && s.trainingId === "sbeach" ? "beachrun" : "beach";
    if (s.facility === "snowyard") return s.trainingId === "sman" ? "snowroll" : "snowfight";
    return s.facility === "snowclimb" || s.facility === "fireside" ? s.facility : null;
  }
  function paintCel(a) {   // seasonal-report.js 의 paint 와 같다
    if (!a.drawing || !a.layer.isConnected) return;
    const on = a.frame >= 0;
    a.layer.hidden = !on; a.base.style.visibility = on ? "hidden" : "";
    if (on) { displayOriginalCel(a.layer, a.drawing, a.frame); a.layer.dataset.frame = a.frame; }
  }
  function panLayers(stage, host, k) {
    const out = [], room = stage.querySelector("#drRoom");
    PAN[k].files.forEach((file, i) => {
      const el = document.createElement("div");
      el.className = "nsf-prop nsf-pan"; el.setAttribute("aria-hidden", "true");
      el.style.cssText = `left:0;top:0;width:200%;height:100%;background:url("${T + file}.webp") repeat-x;background-size:50% 100%;will-change:transform;` + (i === 2 ? "z-index:1" : "");
      if (i < 2 && room) (out.length ? out[out.length - 1].el : room).after(el); else host.append(el);
      out.push({ el, k: [0.25, 1, 1.3][i] });
    });
    // 설산: 눈보라 (pixelfx weather/blizzard · make_fx.mjs). 학생이 오른쪽으로 걸으니 좌우를 뒤집어 맞바람으로 분다.
    const B = k === "snowclimb" && window.NSF_BLIZZARD;
    if (B) {
      // 두 겹: 학생 뒤는 짙게, 학생 앞은 옅게 (반 바퀴 어긋난 컷) → 학생 · 이름표 · 성장 말풍선이 묻히지 않는다.
      // 한 컷(320 x 107)만 작은 캔버스에 옮겨 그리고 확대는 CSS 에 맡긴다. (큰 시트를 배경으로 깔고 위치를 바꾸면
      // 컷마다 무대 10배 크기의 그림을 다시 칠해서 심하게 끊긴다.)
      if (!blizzardImg) { blizzardImg = new Image(); blizzardImg.src = B.src; }
      out.blizzard = [[1, 0.85, 0], [250, 0.38, B.frames >> 1]].map(([z, opacity, shift]) => {
        const el = document.createElement("canvas");
        el.width = B.w; el.height = B.h;
        el.className = "nsf-prop nsf-blizzard"; el.setAttribute("aria-hidden", "true");
        el.style.cssText = `left:0;top:0;width:100%;height:100%;z-index:${z};transform:scaleX(-1);opacity:${opacity};image-rendering:pixelated;will-change:transform`;
        host.append(el);
        return { el, B, shift, cx: el.getContext("2d"), f: -1 };
      });
    }
    return out;
  }

  /** StudentSeasonReport.mount 뒤에 부른다. 자리 · 방향을 새 원화 배치로 옮기고 장면 길이를 정한다. 돌려준 값이 seasonalScene 이 된다. */
  function season(root, s, students, duration, scene) {
    cur = null;
    const k = kind(s), stage = root.querySelector("#drStage"), host = stage && stage.querySelector("#drStudents");
    if (!k || k === "beach" || !host) return scene;
    const buttons = [...host.querySelectorAll("[data-dr-student]")], cvs = buttons.map(b => b.querySelector("canvas.spr"));
    const trained = i => students[i] && students[i].state === "trained" && !!cvs[i];
    const celOf = i => buttons[i].querySelector(".dr-season-cel");
    const put = (i, x, y, flip) => {
      const b = buttons[i], top = topOf(y);
      b.style.left = (x / 9.6).toFixed(3) + "%"; b.style.top = top.toFixed(3) + "%"; b.style.zIndex = Math.round(top);
      b.classList.toggle("low-bubble", top < 48);
      if (cvs[i]) cvs[i].classList.toggle("flip", !!flip);
      const cel = celOf(i); if (cel) cel.style.transform = flip ? "scaleX(-1)" : "";
    };
    const own = need => ({ actors: [], fireside: false, normalDuration: duration, duration: Math.max(duration, need) });
    const n = buttons.length;
    cur = { k, buttons, cvs, trained, base: buttons.map(b => [parseFloat(b.style.left) * 9.6, floorY(parseFloat(b.style.top))]) };

    if (k === "gymrun") {
      cur.lanes = buttons.map((b, i) => {
        const [lo, hi] = (parseFloat(b.style.top) < 55 ? GYM_RUN.back : GYM_RUN.front).map(v => v * 960);
        const x = Math.min(hi, Math.max(lo, cur.base[i][0])), left = !!cvs[i] && cvs[i].classList.contains("flip");
        return { lo, span: hi - lo, u0: left ? 2 * (hi - lo) - (x - lo) : x - lo };   // u: 왕복 한 바퀴 위의 위치
      });
      return scene || own(0);
    }
    if (k === "melon") {
      const able = buttons.map((_, i) => i).filter(trained);
      if (!strikers.has(s)) strikers.set(s, able.length ? able[Math.floor(Math.random() * able.length)] : 0);
      const striker = strikers.get(s); let spot = 1;
      buttons.forEach((_, i) => {
        const [x, y] = MELON[i === striker ? 0 : Math.min(spot++, MELON.length - 1)];
        put(i, x, y, x > 480);
        if (i !== striker && trained(i) && SPR_M.swimidle != null) { cvs[i].dataset.m = SPR_M.swimidle; delete cvs[i].dataset.f; }
      });
      cur.striker = striker; cur.actors = scene ? scene.actors : []; cur.strikeEnd = 4 * MS.strike;
      cur.actors.forEach(a => { a.frame = -1; paintCel(a); });
      return own(cur.strikeEnd + (n > 1 ? 8 * MS.win + 300 : 600));   // 원래의 '끝에 한 번 승리'는 여기서 맡는다
    }
    if (k === "beachrun" || k === "snowclimb") {
      const lead = k === "beachrun" ? (178 + (n - 1) * 18) * 2.5 : 480 + (n - 1) * CLIMB_GAP / 2;
      buttons.forEach((_, i) => put(i, lead - i * (k === "beachrun" ? 90 : CLIMB_GAP), k === "beachrun" ? 270 : CLIMB_Y[i % 5], false));
      if (k === "beachrun") buttons.forEach((b, i) => { b.style.zIndex = 90 - i; });   // 선두가 앞
      cur.layers = panLayers(stage, host, k); cur.pace = PAN[k].pace;
      cur.stop = scene ? scene.normalDuration : Infinity;   // 해변: 끝의 여름 승리 동안은 멈춘다
      return scene || own(0);
    }
    if (k === "snowfight") {
      const mine = cur;
      buttons.forEach((b, i) => {
        const [x, y] = SNOWFIGHT[i % 5], right = x > 480, src = T + "snowyard/snow-wall" + (right ? "-right" : "") + ".webp";
        put(i, x, y, right);
        // 자기 편 눈벽의 앞면: 몸 너비(±45px)만 잘라 아바타 위 · 이름표 아래에 둔다
        sizeOf(src).then(([nw, nh]) => {
          const avatar = b.isConnected && b.querySelector(".dr-avatar"); if (cur !== mine || !avatar) return;
          const w = 320, h = w * nh / nw, left = (right ? 720 : 240) - w / 2, top = 293 - h;
          const side = 960 * 0.12, bx = x - side / 2, by = topOf(y) * 3.2 - side * 0.65, pc = v => (v / side * 100).toFixed(3) + "%";
          const cut = v => Math.max(0, v / w * 100).toFixed(2) + "%";
          const el = document.createElement("div"); el.className = "nsf-prop"; el.setAttribute("aria-hidden", "true");
          el.style.cssText = `left:${pc(left - bx)};top:${pc(top - by)};width:${pc(w)};height:${pc(h)};background-image:url("${src}");background-size:100% 100%;` +
            `clip-path:inset(0 ${cut(left + w - (x + 45))} 0 ${cut(x - 45 - left)})`;
          avatar.after(el);
        }).catch(() => {});
      });
      return own(0);
    }
    if (k === "snowroll") {
      cur.end = ROLL_FRAMES * MS.snowroll;
      cur.lane = buttons.map((_, i) => (i === 2 || i === 3 ? -20 : 0));   // 가운데 두 명은 뒤 줄 (공이 앞줄과 겹치지 않게)
      buttons.forEach((_, i) => put(i, cur.base[i][0], cur.base[i][1] + cur.lane[i], ROLL_FACE[i % 5] === "L"));
      return own(cur.end + 500);
    }
    if (k === "fireside") {
      const img = host.querySelector('img[src*="season/fire"]'); if (img) img.remove();   // 임시 불 아이콘 대신 불꽃 그림
      if (scene) {
        const slots = scene.actors.length === 3 ? [0, 1, 4] : scene.actors.map((_, i) => i % 5);
        scene.actors.forEach((a, i) => {
          const [left, top] = FIRE_SLOTS[slots[i]], flip = FIRE_FACE[slots[i]] === "L";
          a.seat.style.left = left + "%"; a.seat.style.top = top + "%"; a.seat.style.zIndex = Math.round(top);
          a.layer.style.transform = flip ? "scaleX(-1)" : "";
          const cv = a.seat.querySelector("canvas.spr"); if (cv) cv.classList.toggle("flip", flip);
        });
        // 발언 차례마다 말풍선 그림을 무작위로 (바로 앞 차례와는 다르게). 보여 주기용 난수다.
        const K = window.NSF_TALK ? NSF_TALK.icons : 0; let last = -1;
        cur.actors = scene.actors;
        cur.icons = scene.actors.map(() => { let v; do v = Math.floor(Math.random() * K); while (K > 1 && v === last); return (last = v); });
      }
      return scene;
    }
    return scene;
  }

  /** 장면 시간마다 (StudentSeasonReport.tick 다음). */
  function seasonTick(elapsed, reduced) {
    const c = cur; if (!c || !c.buttons[0] || !c.buttons[0].isConnected) return;
    const at = ms => Math.floor(elapsed / ms + 1e-9);
    if (c.k === "melon") {
      const done = elapsed >= c.strikeEnd;
      if (c.cvs[c.striker]) c.cvs[c.striker].dataset.f = reduced ? 3 : Math.min(3, at(MS.strike));
      c.actors.forEach(a => {
        const f = c.buttons.indexOf(a.seat) === c.striker || !done ? -1 : reduced ? 3 : Math.floor((elapsed - c.strikeEnd) / MS.win) % 4;
        if (a.frame !== f) { a.frame = f; paintCel(a); }
      });
    } else if (c.layers) {
      const ms = c.k === "beachrun" ? MS.beachrun : MS.climb, moving = !reduced && elapsed < c.stop;
      const dist = (reduced ? 0 : Math.min(elapsed, c.stop)) * c.pace / 1000;
      c.layers.forEach(L => { L.el.style.transform = `translate3d(${(-((dist * L.k) % 960) / 960 * 50).toFixed(4)}%,0,0)`; });
      (c.layers.blizzard || []).forEach(L => {
        const B = L.B, f = ((reduced ? 0 : Math.floor(elapsed / 1000 * B.fps)) + L.shift) % B.frames;
        if (L.f === f || !blizzardImg.complete || !blizzardImg.naturalWidth) return;
        L.f = f; L.el.dataset.f = f;
        L.cx.clearRect(0, 0, B.w, B.h);
        L.cx.drawImage(blizzardImg, (f % B.cols) * B.w, Math.floor(f / B.cols) * B.h, B.w, B.h, 0, 0, B.w, B.h);
      });
      c.cvs.forEach((cv, i) => { if (cv && c.trained(i)) cv.dataset.f = moving ? Math.floor(elapsed / ms + (c.k === "snowclimb" ? i * 0.16 : 0)) % 4 : 0; });
    } else if (c.k === "fireside" && c.actors && window.NSF_TALK) {
      const D = NSF_TALK, turn = Math.floor(elapsed / 300), who = reduced ? -1 : Math.floor(turn / 4), beat = Math.floor(elapsed / 600) % 2;
      c.actors.forEach((a, i) => {
        let el = a.seat.querySelector(".nsf-talk");
        if (i !== who) { if (el) el.hidden = true; return; }
        if (!el) {
          el = document.createElement("span"); el.className = "nsf-talk"; el.setAttribute("aria-hidden", "true");
          // 버튼(12cqw) 안: 앉은 머리 위. 도트 1칸 = 무대 2px.
          el.style.cssText = `position:absolute;left:50%;bottom:76%;width:${(D.w * 2 / 115.2 * 100).toFixed(2)}%;aspect-ratio:${D.w}/${D.h};transform:translateX(-50%);` +
            `pointer-events:none;image-rendering:pixelated;background-image:url(${D.src});background-size:${D.icons * 100}% 200%;z-index:3`;
          a.seat.append(el);
        }
        el.hidden = false;
        el.style.backgroundPosition = `${c.icons[i] / (D.icons - 1) * 100}% ${beat * 100}%`;
      });
    } else if (c.k === "gymrun") {
      c.cvs.forEach((cv, i) => {
        if (!cv || !c.trained(i) || reduced) return;
        const L = c.lanes[i], u = (L.u0 + GYM_RUN.speed * elapsed / 1000) % (2 * L.span), back = u > L.span;
        c.buttons[i].style.left = ((L.lo + (back ? 2 * L.span - u : u)) / 9.6).toFixed(3) + "%";
        cv.classList.toggle("flip", back);
        cv.dataset.f = Math.floor(elapsed / MS.gymrun + i * 0.5) % 4;
      });
    } else if (c.k === "snowfight") {
      // 오른쪽 편은 두 컷 늦게 던진다
      c.cvs.forEach((cv, i) => { if (cv && c.trained(i)) cv.dataset.f = reduced ? 0 : (at(MS.snowthrow) + (SNOWFIGHT[i % 5][0] > 480 ? 2 : 0)) % 4; });
    } else if (c.k === "snowroll") {
      // 네 컷 걸음을 두 번 밟으며 28px 밀고, 여덟째 컷에서 멈춘다
      const p = reduced ? 1 : Math.min(elapsed / c.end, 1), travel = ROLL_TRAVEL * p * p * (3 - 2 * p), f = reduced ? 3 : Math.min(ROLL_FRAMES - 1, at(MS.snowroll)) % 4;
      c.cvs.forEach((cv, i) => {
        if (!cv || !c.trained(i)) return;
        cv.dataset.f = f;
        c.buttons[i].style.left = ((c.base[i][0] + (ROLL_FACE[i % 5] === "L" ? -travel : travel)) / 9.6).toFixed(3) + "%";
      });
    }
  }

  /** 게임 표에 새 배경과 자리 보정을 넣는다 (게임 스크립트가 표를 만든 뒤 한 번). */
  function install() {
    for (const [key, file] of Object.entries(BG)) REPORT_PX[key] = T + file;
    for (const [key, fix] of Object.entries(SLOT_FIX)) {
      const L = REPORT_LAYOUTS[key] || REPORT_JOB_LAYOUTS[key];
      for (const [seat, fraction] of Object.entries(fix)) L.slots[seat] = [L.slots[seat][0], +topOf(320 * fraction).toFixed(1)];
    }
    // 계절 일과의 자리표. 해변은 새 원화의 다섯 자리(조개 위 · 꽃바위 옆을 피한다), 마당은 대련장 자리 그대로.
    const U = unit();
    REPORT_LAYOUTS.beach = { crop: 0, scale: U, capacity: 5, face: "RLLRR", slots: [[51, 80], [35, 54], [67, 55], [19, 68.5], [81, 78]] };
    REPORT_LAYOUTS.snowyard = { ...REPORT_LAYOUTS.arena, slots: REPORT_LAYOUTS.arena.slots.map(p => p.slice()) };
    REPORT_LAYOUTS.fireside = { crop: 0, scale: U, capacity: 5, face: FIRE_FACE, slots: FIRE_SLOTS.map(p => p.slice()) };
    REPORT_LAYOUTS.snowclimb = { crop: 0, scale: U, capacity: 5, face: "RRRRR",
      slots: CLIMB_Y.map((y, i) => [+((752 - i * CLIMB_GAP) / 9.6).toFixed(1), +topOf(y).toFixed(1)]) };
  }
  return { dress, install, season, seasonTick, kind, backgrounds: BG, floorY, topOf };
})();
