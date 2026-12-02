// 순서 카드의 초상 표와 그 편집 화면 (측면 전투 시험 · 사용자 1201).
//   카드 상태마다 · 직업마다 [어느 표정 그림을 쓸지 · 카드 안에서의 크기 · 위치]를 정한다.
//   · 값: datajs/cardface.js 의 window.NSF_CARDFACE = {v:1, d:{직업:{상태:{f,x,y,s}}}} — 적지 않은 칸은 아래 기본값.
//   · 편집: 시험 막대의 「카드 초상 편집」. 고치는 즉시 이 브라우저에 임시 저장되고(새로 고쳐도 남는다) 전투의 카드에도 바로 보인다.
//     「파일로 저장」으로 받은 cardface.js 를 datajs/ 에 덮어쓰면 그 값이 기본이 된다.
//   · 그림: 표정은 trialStudentScenes[직업].art (mockups/<직업>-v2/original-art), 'portrait' 는 게임의 기본 초상(FACE_IMG).
//   · 크기 s = 초상 칸 높이에 대한 그림 높이 % (100 = 칸 높이에 꼭 맞음) · 위치 x, y = background-position %.
const NsfCardFace = (() => {
  "use strict";
  // 상태: 위에 있을수록 먼저 고른다 (필살기 카드 > 앙코르 > 영웅의 기상 > 체력 30% 아래 > TURN > 평소)
  const STATES = [["idle", "평소 (10 ~ NEXT)"], ["turn", "TURN"], ["low", "체력 30% 아래"], ["hero", "영웅의 기상"], ["ult", "필살기 카드"], ["enc", "앙코르"]];
  const DEF = { idle: "portrait", turn: "smile", low: "flustered", hero: "motivated", ult: "heroic-confidence", enc: "joy" };
  const BASE = { x: 50, y: 10, s: 100 };
  const NAMES = { portrait: "기본 초상", smile: "미소", joy: "기쁨", motivated: "의욕", flustered: "당황", pout: "삐침", sad: "슬픔", surprised: "놀람", "heroic-confidence": "자신감 (필살기)", thinking: "생각", tired: "지침", glasses: "안경", "sleepy-cat": "졸린 고양이" };
  const SKIP = new Set(["aura", "hero", "before-fan", "fan-hit", "success", "success-back", "success-front", "victory"]);   // 얼굴 그림이 아닌 것
  const STORE = "nsf-cardface-v1";
  let data = null, rev = 0;

  // 게임 사본은 localStorage 를 메모리 전용으로 바꿔 끼운다 → 같은 출처의 빈 iframe 에서 실제 저장소를 빌린다 (editor.js 와 같은 방법)
  let real;
  function storage() {
    if (real !== undefined) return real;
    try { const fr = document.createElement("iframe"); fr.hidden = true; document.documentElement.append(fr); real = fr.contentWindow.localStorage; }
    catch { try { real = window.localStorage; } catch { real = null; } }
    return real;
  }
  function load() {
    data = JSON.parse(JSON.stringify((window.NSF_CARDFACE && window.NSF_CARDFACE.d) || {}));
    try { const t = storage()?.getItem(STORE); if (t) { const o = JSON.parse(t); for (const j in o) data[j] = Object.assign(data[j] || {}, o[j]); } } catch {}
  }
  function keep() { rev++; try { storage()?.setItem(STORE, JSON.stringify(data)); } catch {} }
  const art = job => (window.trialStudentScenes && window.trialStudentScenes[job] && window.trialStudentScenes[job].art) || {};
  function src(job, key) {
    const A = art(job);
    if (key === "portrait") return (typeof FACE_IMG !== "undefined" && FACE_IMG[job]) || A.portrait || "";
    return A[key] || "";
  }
  function get(job, state) {
    if (!data) load();
    const e = (data[job] || {})[state] || {}, f = e.f || DEF[state] || "portrait";
    return { f, x: e.x ?? BASE.x, y: e.y ?? BASE.y, s: e.s ?? BASE.s, src: src(job, f) || src(job, "portrait") };
  }
  function set(job, state, patch) {
    if (!data) load();
    const cur = get(job, state); (data[job] || (data[job] = {}))[state] = { f: cur.f, x: cur.x, y: cur.y, s: cur.s, ...patch }; keep();
  }
  // 초상 칸(el)에 그 직업 · 상태의 그림을 입힌다. 그림을 아직 못 받았으면 받는 대로 바꾼다 — 그동안은 앞의 그림(없으면 기본 초상)을 둔다.
  //   (표정마다 파일이 달라, 처음 쓰는 표정은 받는 동안 카드 얼굴이 비어 보였다 · 사용자 1202 화면)
  const READY = new Map();   // 그림 주소 → true(받음) | 받는 중인 Image
  function ready(u, cb) {
    if (READY.get(u) === true) return true;
    let im = READY.get(u);
    if (!im) { im = new Image(); im._cb = []; im.onload = im.onerror = () => { const cbs = im._cb; READY.set(u, true); cbs.forEach(f => { try { f(); } catch {} }); }; READY.set(u, im); im.src = u; }
    if (cb) im._cb.push(cb);
    return false;
  }
  function put(el, g, u) { el.style.backgroundImage = u ? 'url("' + u + '")' : ""; el.style.backgroundSize = "auto " + g.s + "%"; el.style.backgroundPosition = g.x + "% " + g.y + "%"; }
  function apply(el, job, state) {
    const g = get(job, state); el._want = g.src;
    if (!g.src || ready(g.src, () => { if (el._want === g.src) put(el, g, g.src); })) put(el, g, g.src);
    else if (!el.style.backgroundImage) { const p = get(job, "idle"); if (p.src && READY.get(p.src) === true) put(el, p, p.src); }
    return g;
  }
  // 전투에 나온 직업들의 상태별 그림을 미리 받는다
  function preload(list) { if (!data) load(); new Set(list).forEach(j => STATES.forEach(([st]) => { const u = get(j, st).src; if (u) ready(u); })); }
  // 카드의 상태 고르기
  const stateOf = (c, unit) => c.ult ? "ult" : c.enc ? "enc" : (unit.fx || []).some(x => x.hero) ? "hero" : unit.maxHp && unit.hp / unit.maxHp < .3 ? "low" : c.now ? "turn" : "idle";

  /* ── 편집 화면 ── */
  let root = null, job = null, sel = "idle";
  const jobs = () => (typeof NSF_JOBS !== "undefined" ? [...NSF_JOBS] : Object.keys(window.trialStudentScenes || {}));
  const jobName = j => (typeof JOBS !== "undefined" && JOBS[j] && JOBS[j].name) || j;
  const faces = j => ["portrait", ...Object.keys(art(j)).filter(k => k !== "portrait" && !SKIP.has(k)).sort()];
  const skin = state => state === "ult" ? "u" : state === "enc" ? "e" : "a";
  const CSS = `
.ncf{position:fixed;inset:0;z-index:2147483647;background:#1a0d10f2;color:#fff4e6;font:13px/1.4 sans-serif;overflow:auto;padding:16px 20px;box-sizing:border-box}
.ncf *{box-sizing:border-box}.ncf h2{margin:0;font-size:17px}.ncf small{color:#ecd2c6}
.ncf button,.ncf select{font:inherit;color:#fff4e6;background:#5b2a30;border:2px solid #e9cdbf;padding:3px 9px;cursor:pointer}
.ncf button:hover{background:#74363e}.ncf button.on{background:#8a5a1e;border-color:#ffd36a;color:#fff3cf}
.ncf .ncftop{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px}.ncf .ncftop .sp{flex:1}
.ncf .ncfjobs{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:14px}
.ncf .ncfrow{display:grid;grid-template-columns:repeat(6,minmax(200px,1fr));gap:12px}
.ncf .ncfcell{background:#2a1418;border:2px solid #8a5a4a;padding:10px;display:flex;flex-direction:column;gap:7px;align-items:center}
.ncf .ncfcell.sel{border-color:#ffd36a}.ncf .ncfcell h3{margin:0;font-size:14px;align-self:flex-start}
.ncf .ncfpair{display:flex;gap:12px;align-items:flex-end}
.ncf .ncfc{position:relative;image-rendering:pixelated;flex:none;padding:0;margin:0;border:0;background:none;box-shadow:none}.ncf .ncfc.big{width:170px;height:240px;cursor:grab;touch-action:none}.ncf .ncfc.big:active{cursor:grabbing}
.ncf .ncfc.real{width:68px;height:96px}.ncf .ncfc.real.now{width:102px;height:144px}
.ncf .ncfc i{position:absolute;display:block}.ncf .ncfc .cb,.ncf .ncfc .cf{left:0;top:0;width:100%;height:100%;background-size:1200% 100%;background-repeat:no-repeat;image-rendering:pixelated;pointer-events:none}
.ncf .ncfc .face{left:5.9%;top:16.7%;width:88.2%;height:79.2%;clip-path:polygon(22% 2%,98% 2%,78% 98%,2% 98%);background-repeat:no-repeat;image-rendering:auto;pointer-events:none}
.ncf .ncfctl{display:grid;grid-template-columns:38px 1fr 56px;gap:4px 6px;align-items:center;width:100%}.ncf .ncfctl select{grid-column:2 / 4;width:100%}
.ncf .ncfctl input[type=range]{width:100%}.ncf .ncfctl input[type=number]{width:56px;font:inherit;background:#1a0d10;color:#fff4e6;border:1px solid #8a5a4a;padding:1px 2px}
.ncf .ncfstrip{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.ncf .ncfstrip figure{margin:0;text-align:center;cursor:pointer;padding:3px;border:2px solid transparent}
.ncf .ncfstrip figure.on{border-color:#ffd36a}.ncf .ncfstrip figcaption{font-size:11px;color:#ecd2c6}
.ncf .ncfmsg{color:#ffd36a;min-height:1.4em}
@media(max-width:1500px){.ncf .ncfrow{grid-template-columns:repeat(3,minmax(200px,1fr))}}`;
  function cardHTML(cls, state) {
    const C = window.NSF_CARD ? window.NSF_CARD.s : {}, k = skin(state);
    return `<div class="ncfc ${cls}" data-state="${state}"><i class="cb" style="background-image:url(${C["b" + k] || ""})"></i><i class="face"></i><i class="cf" style="background-image:url(${C["f" + k] || ""})"></i></div>`;
  }
  function open() {
    if (!data) load();
    if (root) root.remove();
    if (!document.getElementById("ncfCss")) { const st = document.createElement("style"); st.id = "ncfCss"; st.textContent = CSS; document.head.append(st); }
    const J = jobs(); if (!job || !J.includes(job)) job = (document.getElementById("nsfJob") || {}).value || J[0];
    root = document.createElement("div"); root.className = "ncf";
    root.innerHTML = `<div class="ncftop"><h2>순서 카드 초상 편집</h2><small>큰 카드를 끌면 위치, 휠을 굴리면 크기가 바뀌어요. 고치는 즉시 이 브라우저에 임시 저장되고 전투 카드에도 반영돼요.</small><span class="sp"></span>
      <button data-a="reset">이 직업 처음 값으로</button><button data-a="save">파일로 저장 (cardface.js)</button><button data-a="close">닫기</button></div>
      <div class="ncfjobs"></div><div class="ncfrow"></div><div class="ncfmsg"></div>
      <h3 style="margin:14px 0 0;font-size:14px">모든 직업 · <span data-sel></span> (실제 크기 · 눌러서 그 직업으로)</h3><div class="ncfstrip"></div>`;
    document.body.append(root);
    root.querySelector(".ncftop").onclick = e => { const a = e.target.dataset.a;
      if (a === "close") { root.remove(); root = null; }
      else if (a === "reset") { delete data[job]; keep(); draw(); say(jobName(job) + " — 처음 값으로 되돌렸어요."); }
      else if (a === "save") save(); };
    draw();
  }
  function say(t) { if (root) root.querySelector(".ncfmsg").textContent = t; }
  function draw() {
    const J = jobs();
    root.querySelector(".ncfjobs").innerHTML = J.map(j => `<button data-job="${j}" class="${j === job ? "on" : ""}">${jobName(j)}</button>`).join("");
    root.querySelector(".ncfjobs").onclick = e => { if (e.target.dataset.job) { job = e.target.dataset.job; draw(); } };
    const row = root.querySelector(".ncfrow");
    row.innerHTML = STATES.map(([st, label]) => `<div class="ncfcell ${st === sel ? "sel" : ""}" data-state="${st}"><h3>${label}</h3>
      <div class="ncfpair">${cardHTML("big", st)}${cardHTML("real" + (st === "idle" || st === "low" || st === "hero" ? "" : " now"), st)}</div>
      <div class="ncfctl"><span>표정</span><select data-k="f">${faces(job).map(k => `<option value="${k}">${NAMES[k] || k}</option>`).join("")}</select>
        <span>크기</span><input type="range" data-k="s" min="50" max="300" step="1"><input type="number" data-k="s" min="50" max="300">
        <span>가로</span><input type="range" data-k="x" min="-50" max="150" step="1"><input type="number" data-k="x" min="-50" max="150">
        <span>세로</span><input type="range" data-k="y" min="-50" max="150" step="1"><input type="number" data-k="y" min="-50" max="150"></div>
      <button data-a="spread">이 크기 · 위치를 이 직업의 다른 상태에도</button></div>`).join("");
    row.querySelectorAll(".ncfcell").forEach(cell => { const st = cell.dataset.state;
      cell.addEventListener("pointerdown", () => { if (sel !== st) { sel = st; row.querySelectorAll(".ncfcell").forEach(c => c.classList.toggle("sel", c === cell)); strip(); } }, true);
      cell.querySelectorAll("[data-k]").forEach(inp => { inp.oninput = () => { const k = inp.dataset.k; set(job, st, { [k]: k === "f" ? inp.value : +inp.value }); fill(cell); strip(); }; });
      cell.querySelector("[data-a=spread]").onclick = () => { const g = get(job, st); STATES.forEach(([o]) => { if (o !== st) set(job, o, { x: g.x, y: g.y, s: g.s }); }); draw(); say("크기 · 위치를 " + jobName(job) + "의 모든 상태에 적용했어요."); };
      const big = cell.querySelector(".ncfc.big"), face = big.querySelector(".face");
      big.onpointerdown = e => { e.preventDefault(); big.setPointerCapture(e.pointerId); const g0 = get(job, st), x0 = e.clientX, y0 = e.clientY, bw = face.offsetWidth, bh = face.offsetHeight, im = bh * g0.s / 100;
        big.onpointermove = m => { const p = {};   // 그림을 끄는 쪽으로 움직이게 (background-position % 는 칸과 그림의 남는 폭에 대한 비율)
          if (Math.abs(bw - im) > 1) p.x = Math.round((g0.x + (m.clientX - x0) / (bw - im) * 100) * 10) / 10;
          if (Math.abs(bh - im) > 1) p.y = Math.round((g0.y + (m.clientY - y0) / (bh - im) * 100) * 10) / 10;
          set(job, st, p); fill(cell); };
        big.onpointerup = () => { big.onpointermove = big.onpointerup = null; strip(); }; };
      big.onwheel = e => { e.preventDefault(); const g = get(job, st); set(job, st, { s: Math.max(50, Math.min(300, g.s + (e.deltaY < 0 ? 4 : -4))) }); fill(cell); strip(); };
      fill(cell); });
    strip();
  }
  function fill(cell) {
    const st = cell.dataset.state, g = get(job, st);
    cell.querySelectorAll(".ncfc .face").forEach(f => apply(f, job, st));
    cell.querySelectorAll("[data-k]").forEach(inp => { if (document.activeElement !== inp || inp.type === "range") inp.value = g[inp.dataset.k]; });
  }
  function strip() {
    root.querySelector("[data-sel]").textContent = (STATES.find(s => s[0] === sel) || [])[1] || sel;
    const box = root.querySelector(".ncfstrip");
    box.innerHTML = jobs().map(j => `<figure data-job="${j}" class="${j === job ? "on" : ""}">${cardHTML("real", sel)}<figcaption>${jobName(j)}</figcaption></figure>`).join("");
    box.querySelectorAll("figure").forEach(f => { apply(f.querySelector(".face"), f.dataset.job, sel); f.onclick = () => { job = f.dataset.job; draw(); }; });
  }
  async function save() {
    const text = "/* 순서 카드 초상 표 — 시험 막대의 「카드 초상 편집」에서 저장한다 (cardface.js). 직업: 상태: {f 표정, x · y 위치 %, s 크기 %} */\nwindow.NSF_CARDFACE=" + JSON.stringify({ v: 1, d: data }) + ";\n";
    try {
      const top = window.top || window;
      if (top.showSaveFilePicker) { const h = await top.showSaveFilePicker({ suggestedName: "cardface.js", types: [{ description: "JavaScript", accept: { "text/javascript": [".js"] } }] });
        const w = await h.createWritable(); await w.write(text); await w.close(); say("저장했어요. mockups/newspriteandfield/datajs/cardface.js 에 덮어쓴 것이면 이 값이 기본이 돼요."); return; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/javascript" })); a.download = "cardface.js"; a.click();
    say("cardface.js 를 내려받았어요. mockups/newspriteandfield/datajs/ 에 덮어쓰면 이 값이 기본이 돼요.");
  }
  return { get, apply, stateOf, preload, open, get rev() { return rev; } };
})();
