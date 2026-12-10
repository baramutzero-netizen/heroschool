// PC 판 — 게임에 window.hsDesk 를 연다 (모든 프레임 — 게임은 화면 맞춤 iframe 안에서 돈다 · main.js 의 nodeIntegrationInSubFrames)
//   hsDesk.get()            → {mode, size:{w,h}, sizes:[{k,w,h,fits,on}], display:{w,h,scale}, max, version}
//   hsDesk.set({mode|size}) → 바뀐 상태   mode: "window" | "fullscreen" | "borderless" · size: "1600x900"
//   hsDesk.quit()           → 게임 끝 (저장은 게임이 먼저)
//   hsDesk.shot(k) · memo(k) → 화면 찍기 · 다시 읽기 (진엔딩 스텝롤 추억 카드 — 게임 블록 SROLL)
//   hsDesk.on(fn)           → 상태가 바뀌면 fn(state) (Alt+Enter · F11 · 창 끌기 · 모니터 바뀜)
//   hsDesk.ach([API 이름]) → 스팀 업적 (1211 · 게임 블록 STACH · 본편 스팀판만 — 아니면 {on:false})
//   hsDesk.cloudGet() · cloudPut(글) · cloudBak(글) → 스팀 클라우드 파일 (1210 · 게임 블록 STCLOUD · cloudGet 은 동기 — 게임이 세이브를 읽기 전에)
const {contextBridge, ipcRenderer} = require("electron");

contextBridge.exposeInMainWorld("hsDesk", {
  platform: "electron",
  get: () => ipcRenderer.invoke("desk:get"),
  set: o => ipcRenderer.invoke("desk:set", o),
  quit: () => ipcRenderer.invoke("desk:quit"),
  shot: k => ipcRenderer.invoke("desk:shot", k),                              // 1210 — 진엔딩 스텝롤 추억 카드: 지금 화면을 찍어 둔다 → {ok}
  memo: k => ipcRenderer.invoke("desk:memo", k),                              //   찍어 둔 화면 → data: 주소 (없으면 null)
  cloudGet: () => ipcRenderer.sendSync("desk:cloudGet"),
  cloudPut: t => ipcRenderer.invoke("desk:cloudPut", t),
  cloudBak: t => ipcRenderer.invoke("desk:cloudBak", t),
  ach: list => ipcRenderer.invoke("desk:ach", list),                          // 1211 — 스팀 업적 켜기 (API 이름 배열) → {on, set}
  on: fn => { if(typeof fn === "function") ipcRenderer.on("desk:changed", (e, st) => fn(st)); }
});
