// 용사 학원 키우기 — PC 판 (Electron · STOVE) 메인 프로세스
//
// · 게임 파일은 app/ (tools/prepare.mjs 가 모은다) 를 app://heroschool/ 로 연다 — file:// 대신 정해진 주소라 저장(localStorage)이 이 주소에 남고
//   fetch · 오디오 버퍼 읽기가 웹판과 같이 된다. 저장 위치: %APPDATA%\HeroSchool (게임 저장 · display.json)
// · 화면 — display.js (창 · 전체 화면 · 테두리 없는 전체 화면 · 창 크기 · 자리 기억). Alt+Enter · F11 — 창 ↔ 전체 화면
// · 게임 쪽은 preload.js 의 window.hsDesk 로 설정을 읽고 바꾼다 (게임 블록 PCAPP — tools/gen/patch/pcapp_block.js)
// · 리그(Firebase) 등 https 는 그대로 · 새 창으로 여는 링크는 기본 브라우저로
const path = require("node:path");
const fs = require("node:fs");
const {Readable} = require("node:stream");
const {app, BrowserWindow, Menu, ipcMain, net, protocol, shell, screen} = require("electron");
const {pathToFileURL} = require("node:url");
const D = require("./display");

const ROOT = path.join(__dirname, "app");
const START = "app://heroschool/heroschool.html";
const TITLE = "용사 학원 키우기";

app.setPath("userData", path.join(app.getPath("appData"), "HeroSchool"));     // 저장 폴더 — 영문 이름으로 고정 (%APPDATA%\HeroSchool)
protocol.registerSchemesAsPrivileged([{scheme: "app", privileges: {standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true}}]);
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");   // 시작 화면 음악 — 웹판은 첫 클릭을 기다린다

let win = null, S = null, saveT = 0, quitting = false, resume = null;   // resume — 창을 새로 열 때 새 창의 게임이 이어서 열 화면 (설정 창 · 설정 화면 — 한 번만)

/* 1102 — 실행 기록 (사용자 1102: 'STOVE 클라이언트에서 플레이를 누르면 잠시 게임 창이 켜졌다가 순식간에 바로 창이 닫히면서 꺼져') —
   %APPDATA%\HeroSchool\launch.log 에 한 줄씩: 켜진 곳 · 인자 · 한 번만 실행 · 창 · 게임 읽기 · 하위 프로세스(GPU · 화면 · 네트워크)가 죽은 까닭 · 끝난 까닭.
   200KB 를 넘으면 launch.old.log 로 넘기고 새로. 긴 인자(로그인 표 같은 것)는 앞만 적는다 · 환경 변수는 STOVE 이름만(값 없이) */
const LOG = path.join(app.getPath("userData"), "launch.log");
function log(what, o){
  try{
    fs.mkdirSync(path.dirname(LOG), {recursive: true});
    try{ if(fs.statSync(LOG).size > 200 * 1024) fs.renameSync(LOG, LOG.replace(/\.log$/, ".old.log")); }catch(e){}
    fs.appendFileSync(LOG, `${new Date().toISOString()} [${process.pid}] ${what}${o === undefined ? "" : " " + JSON.stringify(o)}\r\n`);
  }catch(e){}
}
const short = a => String(a).length > 48 ? String(a).slice(0, 24) + `…(${String(a).length})` : String(a);
log("start", {exe: process.execPath, argv: process.argv.slice(1).map(short), cwd: process.cwd(), ppid: process.ppid, packaged: app.isPackaged,
  electron: process.versions.electron, launcher: !!process.env.HS_LAUNCHER, env: Object.keys(process.env).filter(k => /stove|smilegate|sgup/i.test(k))});
process.on("uncaughtExceptionMonitor", e => log("uncaught", String(e && e.stack || e).slice(0, 2000)));

/* 1102 — STOVE DRM Maker 는 실행기 HeroSchool.exe(desktop/launcher)에 입힌다. 본체에 입히면 DrmCheckerV3.dll 이 import 로 들어가 Electron 하위 프로세스(GPU · 화면 · 네트워크 —
   이 exe 를 --type= 로 다시 띄운다)마다 돌아 게임이 켜지자마자 꺼졌다 (사용자 1102 — STOVE 빌드 52448). 본체 HeroSchoolGame.exe 를 실행기 없이 바로 켜면 실행기로 다시 켜고 끝낸다
   (DRM 확인 · STOVE 플레이 시간이 실행기 프로세스에 · 실행기는 HS_LAUNCHER=1 을 준다 · 다시 켤 때 --hs-relaunch — 한 번만). 실행기가 없는 빌드(예전 · 웹 시험)는 그대로 */
const LAUNCHER = path.join(path.dirname(process.execPath), "HeroSchool.exe");
let RELAUNCH = false;
if(process.platform === "win32" && app.isPackaged && !process.env.HS_LAUNCHER && !process.argv.includes("--hs-relaunch")
  && path.basename(process.execPath).toLowerCase() !== "heroschool.exe" && fs.existsSync(LAUNCHER)){
  try{
    require("node:child_process").spawn(LAUNCHER, process.argv.slice(1).concat("--hs-relaunch"), {detached: true, stdio: "ignore", cwd: path.dirname(LAUNCHER)}).unref();
    RELAUNCH = true;
    log("relaunch-via-launcher", {launcher: LAUNCHER});
    app.exit(0);
  }catch(e){ log("relaunch-failed — 본체로 그대로 켠다", String(e && e.message || e)); }
}

/* 한 번만 실행 — 이미 켜진 용사 학원(같은 저장 폴더 — 정식판 · 체험판 · npm start 모두)이 있으면 그 창을 앞으로 가져오고 이쪽은 창을 열지 않고 끝낸다
   (1102 — 예전에는 app.quit() 뒤에도 whenReady 가 창을 열어서 '잠깐 켜졌다 바로 닫히는' 창이 보였다) */
const LOCK = !RELAUNCH && app.requestSingleInstanceLock();
if(!LOCK && !RELAUNCH){ log("lock-failed — 이미 실행 중인 용사 학원이 있다 · 창을 열지 않고 끝낸다"); app.quit(); }
app.on("second-instance", (e, argv) => {
  log("second-instance", {argv: (argv || []).slice(1).map(short), win: !!(win && !win.isDestroyed())});
  if(!app.isReady() || !S) return;
  if(win && !win.isDestroyed()){ if(win.isMinimized()) win.restore(); win.show(); win.focus(); }
  else win = open();                                                          // 창 없이 남아 있던 경우 — 새 창
});
app.on("child-process-gone", (e, d) => log("child-process-gone", d));         // GPU · 네트워크 · 유틸리티 (type · reason · exitCode)
app.on("render-process-gone", (e, wc, d) => log("render-process-gone", d));   // 게임 화면 (reason · exitCode)
app.on("window-all-closed", () => log("window-all-closed", {quitting}));
app.on("before-quit", () => log("before-quit", {quitting}));
app.on("quit", (e, code) => log("quit", {code}));

function serve(){
  protocol.handle("app", req => {
    const u = new URL(req.url);
    if(u.pathname.startsWith("/__desk/")) return deskHttp(u, req);
    const p = path.normalize(path.join(ROOT, decodeURIComponent(u.pathname)));
    if(!p.startsWith(ROOT + path.sep)) return new Response("not found", {status: 404});
    const mime = MEDIA[path.extname(p).toLowerCase()];
    if(mime) return media(p, mime, req.headers.get("range"));
    return net.fetch(pathToFileURL(p).toString()).catch(() => new Response("not found", {status: 404}));
  });
}
/* 1029 — 소리 · 영상은 Range(바이트 구간) 요청에 206 으로 답한다. 사용자 1029: '메인 화면 · 왕국력 236년 · 여신 · 도움이 안되서 미안하다 · 계절 bgm 이
   잠시 재생되다가 몇 초 뒤 페이드 아웃되면서 안 들린다' (PC 빌드). net.fetch(file://) 는 Range 를 무시하고 파일을 통째로 준다 — 빌드한 exe(게임 파일이
   app.asar 안)에서는 <audio> 가 곡 길이를 읽은 데까지만 보고 ~8초로 잡는다(재생하면서 조금씩 늘어난다) → 게임의 곡 끝 처리(끝나기 3초 전부터 줄인다 ·
   BGM_END)가 5초쯤에 곡을 꺼 버렸다. npm start(asar 아님)에서는 길이를 '끝 모름'(Infinity)으로 잡아 곡 끝 처리를 건너뛰어서 드러나지 않았다.
   fs 는 Electron 이 asar 안도 읽게 해 준다 (1029 시험 — asar 로 묶은 게임: 예전 아버지 곡 8초 → 7초에 꺼짐 · 고친 뒤 178.8초 · 효과음 fetch 그대로) */
const MEDIA = {".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".m4a": "audio/mp4", ".mp4": "video/mp4", ".webm": "video/webm"};
function media(p, mime, range){
  let size;
  try{ size = fs.statSync(p).size; }catch(e){ return new Response("not found", {status: 404}); }
  const head = {"Content-Type": mime, "Accept-Ranges": "bytes"};
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if(!m || (m[1] === "" && m[2] === "")) return new Response(Readable.toWeb(fs.createReadStream(p)), {status: 200, headers: {...head, "Content-Length": String(size)}});
  let s, e;
  if(m[1] === ""){ s = Math.max(0, size - +m[2]); e = size - 1; }            // bytes=-N — 끝에서 N 바이트
  else { s = +m[1]; e = m[2] === "" ? size - 1 : Math.min(+m[2], size - 1); }
  if(!(s <= e) || s >= size) return new Response(null, {status: 416, headers: {...head, "Content-Range": `bytes */${size}`}});
  return new Response(Readable.toWeb(fs.createReadStream(p, {start: s, end: e})), {status: 206, headers: {...head, "Content-Range": `bytes ${s}-${e}/${size}`, "Content-Length": String(e - s + 1)}});
}

function remember(){                                                          // 창 모드에서 크기 · 자리 (끌어서 바꾼 것도)
  if(!win || win.isDestroyed() || S.mode !== "window" || win.isFullScreen()) return;
  S.max = win.isMaximized();
  if(!S.max && !win.isMinimized()){ const [w, h] = win.getContentSize(), [x, y] = win.getPosition(); Object.assign(S, {w, h, x, y}); }
  clearTimeout(saveT); saveT = setTimeout(() => D.save(S), 400);
}
function tell(){                                                              // 게임(모든 프레임 — 게임은 화면 맞춤 iframe 안에서 돈다)에 바뀐 상태
  if(!win || win.isDestroyed()) return;
  const st = D.state(win, S);
  try{ win.webContents.mainFrame.framesInSubtree.forEach(f => { try{ f.send("desk:changed", st); }catch(e){} }); }catch(e){}
}

/* 1210 — 바깥 링크. 스팀이 띄운 판(스팀이 SteamAppId · SteamGameId 를 넣어 준다)이면 스팀 상점 링크를 스팀 클라이언트로 (steam://store/<AppID> — 로그인된 채로 바로 찜하기)
   게임은 늘 https 상점 링크(UTM 포함 — HS_LINKS.steam · comm_block.js)를 연다 — 스토브 · 웹판은 그대로 브라우저 */
function openExt(url){
  const m = /^https:\/\/store\.steampowered\.com\/app\/(\d+)/i.exec(url);
  if(m && (process.env.SteamAppId || process.env.SteamGameId)) return shell.openExternal("steam://store/" + m[1]).catch(() => shell.openExternal(url));
  return shell.openExternal(url);
}
function open(){
  const base = {title: TITLE, backgroundColor: "#F6F3E9", show: false, autoHideMenuBar: true, icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: {preload: process.env.HS_NO_PRELOAD ? undefined : path.join(__dirname, "preload.js"),   // HS_NO_PRELOAD — 시험용 (preload 없이 __desk 다리만)
      contextIsolation: true, sandbox: true, nodeIntegrationInSubFrames: true, backgroundThrottling: false, spellcheck: false}};
  const w = new BrowserWindow(D.windowOptions(S, base));
  w.webContents.setWindowOpenHandler(({url}) => { if(/^https?:/i.test(url)) openExt(url); return {action: "deny"}; });
  w.webContents.on("will-navigate", (e, url) => { if(!url.startsWith("app://")){ e.preventDefault(); if(/^https?:/i.test(url)) openExt(url); } });
  w.webContents.on("before-input-event", (e, input) => {
    if(input.type !== "keyDown") return;
    if(input.key === "F11" || (input.alt && input.key === "Enter")){ e.preventDefault(); setMode(S.mode === "window" ? "fullscreen" : "window"); }
    else if(!app.isPackaged && input.control && input.shift && input.key.toLowerCase() === "i") w.webContents.toggleDevTools();
  });
  w.on("resize", remember); w.on("move", remember); w.on("maximize", remember); w.on("unmaximize", remember);
  w.on("enter-full-screen", () => { if(S.mode === "window"){ S.mode = "fullscreen"; D.save(S); } tell(); });
  w.on("leave-full-screen", () => { if(S.mode === "fullscreen"){ S.mode = "window"; D.save(S); } tell(); });
  w.once("ready-to-show", () => {
    log("shown", {mode: S.mode});
    if(S.mode === "fullscreen") w.setFullScreen(true);
    else if(S.mode === "window" && S.max) w.maximize();
    w.show(); w.focus();
    setTimeout(() => { try{ log("processes", app.getAppMetrics().map(m => m.type + ":" + m.pid)); }catch(e){} }, 4000);   // 4초 뒤 살아 있는 프로세스
  });
  w.webContents.on("did-finish-load", () => log("loaded"));
  w.webContents.on("did-fail-load", (e, code, desc, url, main) => { if(code !== -3) log("did-fail-load", {code, desc, url: short(url), main}); });   // -3 = 게임이 스스로 다시 연 것 (화면 맞춤 틀)
  w.on("unresponsive", () => log("unresponsive"));
  w.on("closed", () => { log("window-closed"); if(win === w) win = null; });
  w.loadURL(START);
  return w;
}

/* 모드 — 창 ↔ 전체 화면은 그 창에서 · 테두리 없는 전체 화면이 끼면 창을 새로 연다 (테두리는 실행 중에 바꿀 수 없다) */
function setMode(m){
  if(!D.MODES.includes(m) || !win) return;
  const prev = S.mode;
  if(prev === m) return;
  if(prev === "borderless" || m === "borderless"){
    S.mode = m; D.save(S);
    const old = win; win = open();
    win.once("ready-to-show", () => { if(!old.isDestroyed()) old.destroy(); });
    return;
  }
  S.mode = m; D.save(S);
  if(m === "fullscreen") win.setFullScreen(true);
  else { win.setFullScreen(false); setTimeout(() => { if(win && !win.isFullScreen()) { win.setContentSize(S.w, S.h); tell(); } }, 120); }
}
function setSize(k){
  if(!win) return;
  const p = D.SIZES.find(x => x.join("x") === k); if(!p) return;
  const d = screen.getDisplayMatching(win.getBounds()), q = D.dip(p, d);
  if(!D.fits(q, d)) return;
  if(S.mode !== "window") setMode("window");
  if(win.isMaximized()) win.unmaximize();
  Object.assign(S, {w: q.w, h: q.h, max: false});
  win.setContentSize(q.w, q.h); win.center(); remember(); tell();
}

/* 게임 ↔ 창 — preload 의 hsDesk(IPC) 와 같은 일을 app://heroschool/__desk/ 주소로도 (1026 — preload 가 게임 프레임에 닿지 않는 PC 에서도 화면 설정이 보이게 · 게임 PCAPP 의 대신 다리) */
function deskGet(fromNew){
  const st = D.state(win, S);
  if(resume && fromNew){ st.resume = resume; resume = null; }   // 1026 — 테두리 없는 전체 화면으로 · 에서 바꾸면 창을 새로 연다: 새 창이 보던 설정을 다시 연다
  return st;
}
function deskSet(o){
  o = o || {};
  if(o.mode){ const m = String(o.mode); if(m !== S.mode && (m === "borderless" || S.mode === "borderless")) resume = (o.resume === "opt" || o.resume === "title") ? o.resume : null; setMode(m); }
  if(o.size) setSize(String(o.size));
  setTimeout(tell, 200);
  return D.state(win, S);
}
function deskHttp(u, req){
  const op = u.pathname.slice("/__desk/".length), J = o => new Response(JSON.stringify(o), {headers: {"content-type": "application/json", "cache-control": "no-store"}});
  try{
    if(op === "get") return J(deskGet(u.searchParams.get("first") === "1"));
    if(op === "set"){ let o = {}; try{ o = JSON.parse(u.searchParams.get("o") || "{}"); }catch(e){} return J(deskSet(o)); }
    if(op === "shot") return memoShot(u.searchParams.get("k")).then(J);
    if(op === "memo"){ const b = memoBytes(u.searchParams.get("k")); return b ? new Response(b, {headers: {"content-type": "image/jpeg", "cache-control": "no-store"}}) : new Response("not found", {status: 404}); }
    if(op === "ach"){ let l = []; try{ l = JSON.parse(u.searchParams.get("l") || "[]"); }catch(e){} return J(achSet(l)); }   // 1211 스팀 업적 (STACH)
    if(op === "cloud") return J(cloudRead() || {});                                                     // 스팀 클라우드 파일 읽기 (게임 블록 STCLOUD — 동기 XHR)
    if(op === "cloudput" && req) return req.text().then(t => J(cloudWrite(t)));
    if(op === "cloudbak" && req) return req.text().then(t => J(cloudBackup(t)));
    if(op === "quit"){ log("quit-by-game"); quitting = true; setTimeout(() => app.quit(), 50); return J({ok: true}); }
  }catch(e){ return J({error: String(e && e.message || e)}); }
  return new Response("not found", {status: 404});
}
/* 1210 — 진엔딩 스텝롤의 추억 카드 B (게임 블록 SROLL): 그날의 화면을 찍어 %APPDATA%\HeroSchool\memories\<이름>.jpg 로 (가로 960 · JPEG) ·
   이름은 게임이 준다(판 id-장면) · 같은 이름은 덮어쓴다. 스텝롤이 memo 로 다시 읽는다 (IPC 는 data: 주소 · __desk/memo 는 그림 그대로) */
const MEMO = () => path.join(app.getPath("userData"), "memories");
const memoKey = k => String(k || "").replace(/[^a-z0-9_-]/gi, "").slice(0, 64);
async function memoShot(k){
  k = memoKey(k);
  if(!k || !win || win.isDestroyed()) return {ok: false};
  try{
    let img = await win.webContents.capturePage();
    if(img.isEmpty()) return {ok: false};
    if(img.getSize().width > 960) img = img.resize({width: 960, quality: "good"});
    fs.mkdirSync(MEMO(), {recursive: true});
    fs.writeFileSync(path.join(MEMO(), k + ".jpg"), img.toJPEG(82));
    return {ok: true};
  }catch(e){ log("memo-shot-failed", String(e && e.message || e)); return {ok: false}; }
}
function memoBytes(k){ k = memoKey(k); if(!k) return null; try{ return fs.readFileSync(path.join(MEMO(), k + ".jpg")); }catch(e){ return null; } }
/* 1210 — 스팀 클라우드 (사용자 '스팀 클라우드 기능 차근차근'). 게임 저장은 localStorage(%APPDATA%\HeroSchool 의 LevelDB)라 스팀 자동 클라우드가 바로 못 옮긴다 →
   게임 블록 STCLOUD 가 저장할 때마다 저장 열쇠들을 파일 하나로 %APPDATA%\HeroSchool\saves\cloud.json 에 적고, 켤 때 이 파일이 더 새것이면(다른 PC 에서 스팀이 받아 온 것) 되살린다.
   스팀웍스 자동 클라우드: 루트 WinAppDataRoaming · 하위 폴더 HeroSchool/saves · 패턴 cloud.json (desktop/steam/CLOUD.md). 데모는 같은 폴더 + 공유 클라우드 App ID = 본편.
   파일: {v:1, ts, build, keys:{열쇠: 글}} · 쓸 때는 .tmp 에 적고 바꿔 끼운다(쓰다 꺼져도 앞 파일이 남게) · 되살리기 전 이 PC 의 것은 backup-<시각>.json (클라우드 밖 · 최근 5개) */
const SAVES = () => path.join(app.getPath("userData"), "saves");
const CLOUD = () => path.join(SAVES(), "cloud.json");
function cloudRead(){ try{ const o = JSON.parse(fs.readFileSync(CLOUD(), "utf8")); return o && o.v === 1 && o.keys ? o : null; }catch(e){ return null; } }
function cloudWrite(t){
  try{
    const o = JSON.parse(t); if(!o || o.v !== 1 || !o.keys || !(o.ts > 0)) return {ok: false};
    const cur = cloudRead(); if(cur && cur.ts > o.ts) return {ok: false, older: true};      // 더 새 파일을 덮지 않는다 (창이 둘이거나 늦게 온 쓰기)
    fs.mkdirSync(SAVES(), {recursive: true});
    const tmp = CLOUD() + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(o)); fs.renameSync(tmp, CLOUD());
    return {ok: true};
  }catch(e){ log("cloud-write-failed", String(e && e.message || e)); return {ok: false}; }
}
function cloudBackup(t){
  try{
    fs.mkdirSync(SAVES(), {recursive: true});
    fs.writeFileSync(path.join(SAVES(), "backup-" + new Date().toISOString().replace(/[:.]/g, "-") + ".json"), t);
    const old = fs.readdirSync(SAVES()).filter(f => /^backup-.*\.json$/.test(f)).sort(); old.slice(0, Math.max(0, old.length - 5)).forEach(f => { try{ fs.unlinkSync(path.join(SAVES(), f)); }catch(e){} });
    log("cloud-backup", {n: old.length}); return {ok: true};
  }catch(e){ log("cloud-backup-failed", String(e && e.message || e)); return {ok: false}; }
}
/* 1211 — 스팀 업적 (steamworks.js · 게임 블록 STACH). 본편(5658660)을 스팀이 띄웠을 때만 켠다 — 데모(5670460) · 스토브 · 직접 실행은 아무것도 하지 않는다
   (Valve 권장: 데모에는 업적을 넣지 않는다). 시험은 환경 변수 HS_STEAM_DEV=1 (steam_appid 없이 5658660 으로 · 스팀 클라이언트가 켜져 있어야 한다).
   업적 이름 · 아이콘은 Steamworks 에 등록해 두었다 (mockups/steam-achievements/steam_bulk) — 게임은 API 이름(ACH_…)만 보낸다 */
const STEAM_MAIN = 5658660;
let steam = null, steamTried = false;
function steamClient(){
  if(steamTried) return steam;
  steamTried = true;
  const id = +(process.env.SteamAppId || process.env.SteamGameId || 0) || (process.env.HS_STEAM_DEV === "1" ? STEAM_MAIN : 0);
  if(id !== STEAM_MAIN){ log("steam-off", {id}); return null; }
  try{ steam = require("steamworks.js").init(STEAM_MAIN); log("steam-on", {user: (() => { try{ return steam.localplayer.getName() ? 1 : 0; }catch(e){ return 0; } })()}); }
  catch(e){ steam = null; log("steam-fail", {e: String(e && e.message || e)}); }
  return steam;
}
const achDone = new Set();
function achSet(list){                                                       // 게임이 준 API 이름들 — 이미 켠 것은 건너뛴다 · 켠 이름만 돌려준다
  const c = steamClient(); if(!c) return {on: false, set: []};
  const set = [];
  for(const k of [].concat(list || [])){
    const n = String(k || ""); if(!/^ACH_[A-Z0-9_]{1,40}$/.test(n) || achDone.has(n)) continue;
    try{ if(c.achievement.isActivated(n) || c.achievement.activate(n)){ achDone.add(n); set.push(n); } }catch(e){ log("ach-fail", {n, e: String(e && e.message || e)}); }
  }
  if(set.length) log("ach", {set});
  return {on: true, set};
}
ipcMain.handle("desk:ach", (e, list) => achSet(list));
ipcMain.on("desk:cloudGet", e => { e.returnValue = cloudRead(); });
ipcMain.handle("desk:cloudPut", (e, t) => cloudWrite(t));
ipcMain.handle("desk:cloudBak", (e, t) => cloudBackup(t));
ipcMain.handle("desk:shot", (e, k) => memoShot(k));
ipcMain.handle("desk:memo", (e, k) => { const b = memoBytes(k); return b ? "data:image/jpeg;base64," + b.toString("base64") : null; });
ipcMain.handle("desk:get", e => deskGet(!!(win && e.sender === win.webContents)));
ipcMain.handle("desk:set", (e, o) => deskSet(o));
ipcMain.handle("desk:quit", () => { log("quit-by-game"); quitting = true; app.quit(); });

app.whenReady().then(() => {
  if(!LOCK) return;                                                           // 한 번만 실행 — 창을 열지 않는다 (위 app.quit 이 끝낸다)
  try{ log("ready", {gpu: app.getGPUFeatureStatus()}); }catch(e){ log("ready"); }
  Menu.setApplicationMenu(null);
  serve();
  steamClient();                                                              // 1211 — 스팀 오버레이 · 업적 (본편을 스팀이 띄웠을 때만)
  try{ if(steam) require("steamworks.js").electronEnableSteamOverlay(); }catch(e){}
  S = D.load();
  win = open();
  screen.on("display-metrics-changed", tell);
});
app.on("window-all-closed", () => app.quit());
