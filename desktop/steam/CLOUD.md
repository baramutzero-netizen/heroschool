# 스팀 클라우드 설정 (1210)

게임 저장은 PC 판 안의 localStorage(%APPDATA%\HeroSchool 의 LevelDB)에 있다. 스팀 자동 클라우드가 이 폴더를 바로 옮기면 깨질 수 있어서,
게임(블록 STCLOUD · `tools/gen/patch/stcloud_block.js`)이 저장할 때마다 저장 열쇠들을 파일 하나로 적는다.

- 파일: `%APPDATA%\HeroSchool\saves\cloud.json`
- 켤 때 이 파일이 이 PC 의 것보다 새것이면(다른 PC 에서 스팀이 받아 온 것) 되살린다
- 되살리기 전 이 PC 의 세이브는 `saves\backup-<시각>.json` 으로 남긴다 (클라우드 밖 · 최근 5개)
- 옮기는 것: 세이브 · 설정 · 소리 설정 · 리그 표지 · 스텝롤 본 것 · 언어

스팀웍스 SDK 는 쓰지 않는다 — 스팀 자동 클라우드(Steam Auto-Cloud)만.

## 본편 (App 5658660)

스팀웍스 → 앱 관리 → **Application → Steam Cloud**

1. **Byte quota per user**: `104857600` (100MB) · **Number of files allowed per user**: `10`
2. **Root paths** → Add New Path
   - Root: `WinAppDataRoaming`
   - Subdirectory: `HeroSchool/saves`
   - Pattern: `cloud.json`
   - OS: `Windows` · Recursive: 끔
3. 저장 → **Publish** (게시 탭에서 변경 사항 게시)

## 데모 (App 5670460)

같은 화면에서 본편과 똑같이 1 · 2 를 넣고, 추가로

- **Shared cloud App ID**(공유 클라우드 앱 ID): `5658660` (본편)

→ 데모에서 하던 세이브가 본편으로 이어진다. 같은 PC 에서는 데모 · 본편이 같은 폴더(%APPDATA%\HeroSchool)를 써서 원래부터 이어진다.

## 확인

1. 스팀으로 본편(또는 데모)을 켜 한 주 진행 → 끄기 → 스팀 라이브러리에서 게임 → 속성 → 일반에 'Steam 클라우드' 가 켜져 있는지
2. 다른 PC(또는 `%APPDATA%\HeroSchool` 을 지운 뒤) 스팀으로 켜면 같은 학원이 이어지는지
3. https://store.steampowered.com/account/remotestorage 에서 게임 이름 아래 `cloud.json` 이 보이는지
