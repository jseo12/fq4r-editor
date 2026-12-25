# FQ4R Save Editor

FQ4R Save Editor **v1.3.0-alpha.5** — 퍼스트 퀸 4 Windows 리메이크판의 세이브 파일 에디터입니다.

웹 브라우저에서 사용하거나 Windows·macOS·Linux용 Tauri 또는 Electron 앱으로 실행할 수 있습니다. 세이브 파일은 기기 안에서만 처리하며 서버로 전송하지 않습니다. DOS판 FQ4의 세이브 형식은 지원하지 않습니다.

## 데스크톱 배포판 선택

Windows에 WebView2가 설치되어 있다면 **Tauri 기본판**을 권장합니다. 운영체제와 CPU에 맞는 파일을 고른 뒤 압축을 풀어 실행하세요. 세 배포판은 같은 편집 화면과 세이브 편집 기능을 제공합니다.

| 배포판 | Windows x64 파일명 끝부분 | ZIP 크기 | 선택 기준 |
|---|---|---:|---|
| Tauri 기본 | `-windows-x64.zip` | 4.19 MiB | PC에 설치된 WebView2를 사용합니다. |
| Tauri WebView2 포함 | `-windows-x64-webview2.zip` | 421.79 MiB | WebView2를 따로 설치하기 어려울 때 선택하세요. |
| Electron | `-windows-x64-electron.zip` | 142.06 MiB | Tauri 실행에 문제가 있거나 기존 Electron 앱을 계속 사용할 때 선택하세요. |

크기는 [v1.2.2-alpha.5 개발 빌드 실측값](docs/TAURI_DESKTOP.ko.md)입니다. WebView2 포함판과 Electron은 실행 파일과 함께 압축을 푼 폴더 전체를 유지하세요.

macOS와 Linux에서는 Tauri 기본판과 Electron 중에서 선택합니다. Tauri는 macOS에서 시스템 WebKit을 사용하며 Linux에서는 GTK 3과 WebKitGTK 4.1이 필요합니다. [플랫폼별 실행 조건과 빌드 방법](docs/DESKTOP_BUILD.ko.md)을 참고하세요.

## 주요 기능

| 탭 | 기능 |
|---|---|
| 개요 | 위치·요약 확인, 플레이 시간·골드·난이도 편집, 8개 영역 체크섬 확인·수정 |
| 캐릭터 | 직업 이미지·능력치 표시, NPC·수정한 캐릭터 필터, 상세 편집과 레벨·능력치 매크로 |
| 부대 | 국가·소속·현재 위치·POWER 표시, 부대 정보 편집, 최대 5단 부대 편성과 부대원 교환·이동 |
| 아이템 | 슬롯 추가·삭제·드래그 정렬, 수량·감정 여부 편집, 수량 매크로와 AI추천정렬 |
| 마법 | 직업별 마법 5개 슬롯 편집·삭제·리셋 |
| [파워랭킹](docs/TROOP_POWER.ko.md#파워랭킹의-lv-99-power) | 현재 직업으로 LV 99까지 성장했을 때의 예상 최대 POWER 순위와 능력치 범위 확인 |
| [처치랭킹](docs/SAVE_FORMAT_NOTES.ko.md#처치랭킹) | 적을 1명 이상 처치한 아군의 누적 처치 수 순위와 현재 능력치 확인 |

처치랭킹은 캐릭터의 `히트(처치수)`를 기준으로 하며 사망하거나 포로가 된 아군도 포함합니다. 두 랭킹 모두 동점자는 공동 순위로 표시합니다. 예를 들어 공동 1위가 두 명이면 다음은 3위입니다.

원래 데이터와 달라진 값은 노란색으로 강조합니다. 부대 편성 목록의 캐릭터를 더블 클릭하면 캐릭터 편집창을 열고, 해당 목록 순서로 이전·다음 캐릭터를 편집할 수 있습니다.

## 화면 언어

로딩 화면 또는 편집 화면 상단에서 **한국어·일본어·영어**를 선택합니다. 저장된 설정이 없으면 브라우저·시스템 언어를 감지하며, 지원하지 않는 언어는 한국어를 사용합니다. 선택한 언어는 기기에 저장됩니다. 언어를 바꿔도 편집 중인 데이터와 선택 상태는 유지됩니다.

메뉴·편집 항목·툴팁·확인창·오류 문구는 번역 사전으로 관리합니다. 데스크톱 파일 대화상자의 앱 지정 제목·필터 이름도 선택한 언어를 사용합니다. OS가 제공하는 기본 버튼 문구는 운영체제 언어를 따를 수 있습니다. 캐릭터·직업·아이템·마법·지역 이름과 아이템 설명은 한국어·일본어 데이터를 사용합니다. 영어 선택 시 이 게임 데이터는 한국어로 표시합니다. 일본어 내부 맵은 원문의 소속 지역명으로 표시하며, 한국어의 참고용 상세 방 이름과 구체성이 다를 수 있습니다.

번역 구조와 기여 방법은 [다국어 지원 문서](docs/I18N.ko.md)를 참고하세요.

## 색상 테마

로딩 화면 우측 상단 또는 편집 헤더의 테마 선택에서 `FQ4Remake`·`Light`·`Dark`·`Dracula`를 고릅니다. 기본값은 기존 FQ4Remake 스타일입니다. 글꼴과 레이아웃은 공통이며 색상만 바뀝니다. 선택값은 기기에 저장되어 새로고침·앱 재실행 후에도 유지됩니다.

테마는 CSS 변수와 등록용 JSON으로 추가할 수 있습니다. [테마 제작 방법](docs/THEME_AUTHORING.ko.md)에 파일 구성·변수 목록·검증 절차를 정리했습니다.

## 세이브 열기

- **웹:** `.dat` 파일 하나를 클릭하거나 드래그하여 엽니다. 폴더 열기는 지원하지 않습니다.
- **데스크톱:** 세이브 파일 또는 게임 폴더를 드래그하거나 파일 선택 창을 사용합니다. 게임 폴더는 드래그 또는 목록의 `다른 게임 폴더 선택`으로 지정합니다.
- 폴더에서는 `save00.dat`~`save99.dat`를 대소문자 구분 없이 검색합니다. 하위 폴더는 검색하지 않습니다.
- 파일을 직접 지정할 때는 이름 규칙을 적용하지 않으며, 크기와 signature를 검사합니다.
- 폴더 목록에는 위치·플레이 시간(분)·난이도·파일명을 표시합니다. 잘못된 파일은 오류 목록에 표시하고 나머지를 계속 읽습니다.
- 데스크톱은 마지막 게임 폴더 경로를 기억해 다음 실행 시 목록을 표시합니다. 파일을 자동으로 편집 모드에 열지는 않습니다.

`세이브 선택으로`를 누르면 선택 화면으로 돌아갑니다. 데스크톱의 폴더 목록은 이때 다시 읽습니다. 이전 요약 정보와 달라진 파일이나 새 파일은 노란색으로 표시하며, 에디터에서 `저장`한 정보는 비교 기준에 반영합니다.

## 편집과 저장

편집 내용은 메모리에 반영하며, 저장·다운로드 버튼을 눌렀을 때 파일로 출력합니다. 출력 직전에는 8개 영역의 체크섬을 자동으로 맞춥니다.

| 환경 | 버튼 | 동작 |
|---|---|---|
| 웹 | 세이브 파일 다운로드 | 편집한 `.dat` 파일을 다운로드합니다. 불러온 원본 파일에는 직접 쓰지 않습니다. |
| 데스크톱 | 저장 | 현재 파일을 `.bak`으로 백업한 뒤 같은 경로에 저장합니다. |
| 데스크톱 | 다른 이름으로 저장 | 저장 대화상자에서 경로를 선택합니다. 이후 저장은 새 파일을 대상으로 합니다. |
| 데스크톱 | 세이브 다시읽기 | 외부 변경을 감지했을 때 표시합니다. 현재 편집 내용을 버리고 디스크의 최신 파일을 읽습니다. |

- 일반 저장의 백업은 `save00.dat → save00.bak` 형식입니다. 기존 `.bak`은 직전 저장 전 내용으로 교체합니다. 백업에 실패하면 원본을 교체하지 않습니다.
- 다른 이름으로 저장에서 새 경로를 선택하면 원본 파일은 유지합니다. 기존 파일을 선택하면 덮어쓰기 확인을 거칩니다. 현재 파일과 같은 경로를 선택하면 일반 저장과 같이 백업합니다.
- 외부 변경은 약 1초 간격으로 파일 내용을 비교해 감지합니다. 에디터 자체 저장은 외부 변경 알림에서 제외합니다.
- 저장 실패 시 오류를 표시하고 메모리의 편집 내용은 유지합니다.
- RESET과 변경 강조의 기준은 처음 불러온 데이터입니다. 저장만으로 초기화하지 않으며, 파일을 다시 읽으면 기준도 갱신됩니다.

개요의 플레이 시간 범위는 0~4,294,967,295분입니다. 골드는 게임 표시 금액인 0~9,999,990G를 사용하며 10G 단위로 입력합니다. 10G 미만의 나머지는 입력 완료 시 내림 처리합니다. 난이도는 처음·초보·보통·능숙·고투 중 선택합니다.

체크섬 표는 로딩 시 검사 결과를 표시하며 일반 편집마다 다시 계산하지 않습니다. 개별 `체크섬 수정` 버튼은 해당 영역의 체크섬을 메모리에서 수정합니다. 저장·다운로드가 성공하면 표를 출력 데이터 기준으로 갱신합니다.

## 지원 형식과 제한

- 파일 크기: **32,768바이트**.
- signature: `win4` 또는 `Win4` (`WIN4`는 지원하지 않음).
- 체크섬: `0x7DA6~0x7DAD`의 8바이트를 제외하고 4,096바이트씩 8영역의 XOR을 계산합니다.
- 체크섬 불일치만으로 열기를 차단하지 않습니다. 크기·signature가 잘못된 파일은 거부합니다.
- 부대·마법 목록은 경계와 참조를 검사하며, 읽을 수 없는 구조는 경고하고 추가 해석을 중단합니다.
- 캐릭터 슬롯 0~528은 고정 영역입니다. 529~639는 32바이트 전체가 0인 슬롯만 숨깁니다. NPC 0~219는 기본적으로 숨기며 캐릭터 표시 범위 드롭다운으로 포함할 수 있습니다.
- 이름 ID 0은 `(이름없음)`으로 표시합니다. 미등록 이름·직업 등은 ID가 포함된 미확인 표시를 사용합니다.

체크섬이 정상이어도 게임 내 모든 상태 조합의 유효성을 보장하지는 않습니다. 부대 복제·편입·삭제와 일부 플래그 수정은 관련 이벤트에 영향을 줄 수 있습니다. 중요한 세이브는 별도로 보관해주세요.

## 소스에서 실행

Node.js 24와 npm이 필요합니다. 저장소 루트에서 실행합니다. nvm을 사용한다면 먼저 `nvm use 24`로 활성화합니다.

```powershell
npm ci

# 웹 개발 서버: http://127.0.0.1:5174
npm run dev:web

# Electron 런타임 준비 → 빌드 → 데스크톱 실행
npm run dev:desktop
```

```powershell
npm run build:app         # 타입 검사, 웹과 Electron 코드 빌드
npm run start:desktop     # 빌드한 Electron 앱 실행
npm run dev:tauri         # Rust 개발 환경에서 Tauri 실행
```

## 데스크톱 배포판 만들기

[빌드 환경과 플랫폼별 명령](docs/DESKTOP_BUILD.ko.md)을 참고해 필요한 도구를 설치한 뒤 저장소 루트에서 실행합니다.

```sh
npm ci
npm run build
```

`npm run build`는 현재 OS와 Node.js 아키텍처에 맞는 배포판을 모두 만듭니다. Windows에서는 Tauri 기본 ZIP, WebView2 포함 ZIP, Electron ZIP을 만듭니다. macOS와 Linux에서는 Tauri와 Electron을 각각 빌드합니다.

| 배포판 | Windows x64 파일명 | 저장 위치 |
|---|---|---|
| Tauri 기본 | `fq4r-editor-v1.3.0-alpha.5-windows-x64.zip` | `release/tauri/` |
| Tauri WebView2 포함 | `fq4r-editor-v1.3.0-alpha.5-windows-x64-webview2.zip` | `release/tauri/` |
| Electron | `fq4r-editor-v1.3.0-alpha.5-windows-x64-electron.zip` | `release/` |

[Tauri 구현 및 검증 결과](docs/TAURI_DESKTOP.ko.md)에서 플랫폼별 검증 범위를 확인할 수 있습니다.

## Production 빌드와 배포

모든 명령은 저장소 루트에서 Node.js 24로 실행합니다. 처음 준비할 때는 개발용 의존성까지 포함하여 `npm ci`를 실행합니다. 빌드 도구가 devDependencies에 있으므로 빌드 전에 `--omit=dev`를 사용하지 않습니다.

### 웹 배포용 빌드

```powershell
npm ci
npm run typecheck
npm run build:web
```

결과는 **`apps/web/dist/`**입니다. 이 폴더 안의 `index.html`, `assets/`, `fonts/` 등 전체 내용을 정적 웹 호스팅에 업로드합니다. 서버에서 Node.js나 Electron을 실행할 필요는 없습니다. 상대 경로(`base: './'`)를 사용하므로 하위 경로에도 배포할 수 있습니다.

배포 전 로컬에서 결과물을 확인하려면 다음 명령을 실행하고 출력된 주소로 접속합니다.

```powershell
npm run preview -w @fq4r-editor/web
```

이 명령은 빌드 결과 확인용이며 실제 운영 서버는 호스팅 서비스나 별도 정적 웹 서버를 사용합니다. `index.html`을 파일 탐색기에서 직접 여는 대신 HTTP 서버로 확인해주세요.

## GitHub Actions 자동 빌드

[Build](.github/workflows/build.yml)는 `v*` 태그 푸시, `main` 대상 PR, 수동 실행에서 웹과 데스크톱을 빌드합니다. 브랜치 푸시 자체로는 빌드하지 않습니다. 다만 `main` 대상 PR이 열려 있는 브랜치에 커밋을 추가하면 PR 업데이트로 빌드가 실행됩니다. [Tauri 워크플로](.github/workflows/tauri.yml)는 Build에서 호출하며 별도로 수동 실행할 수도 있습니다.

모든 작업이 성공하면 **Actions → Build → 해당 실행 → Artifacts**에서 웹 1개와 데스크톱 17개를 받습니다. 데스크톱은 Windows 9개, macOS 4개, Linux 4개입니다. 압축 파일은 14일간 보관하며 GitHub Release 게시와 웹 배포는 별도입니다.

## 테스트

```powershell
npm test                 # 공통 편집 로직·검증·로컬 파일 서비스
npm run typecheck        # TypeScript 타입 검사
npm run test:e2e          # Microsoft Edge 기반 UI 테스트
npm run test:desktop      # 실제 Electron 창 통합 테스트
npm run test:tauri:rust   # Rust 파일 처리 테스트
npm run test:tauri        # Windows x64 Tauri 앱 통합 테스트
```

UI 테스트는 Windows의 Microsoft Edge를 사용합니다. 일반 UI 테스트에서 데스크톱 파일 선택·저장 연결은 테스트용 대역으로 검증합니다. 실제 Electron 테스트는 `npm run setup:desktop`과 `npm run build:app`을 먼저 실행한 후 별도로 수행합니다. 테스트는 임시 폴더와 합성 세이브를 사용합니다.

Tauri 테스트에는 [Rust 및 플랫폼별 빌드 환경](docs/DESKTOP_BUILD.ko.md)이 필요합니다. Windows x64에서는 `npm run package:tauri:x64`로 기본판을 빌드한 뒤 `npm run test:tauri`로 폴더 복원, 드래그, 저장·백업과 외부 변경 감지를 확인합니다.

단위 테스트와 브라우저 UI 테스트·빌드를 확인했습니다. 현재 자동화 환경에서는 Windows 폴더 권한으로 Electron 실행이 차단되어, 일반 Windows 사용자 세션에서 추가 확인이 필요합니다.

## 프로젝트 구조

```text
apps/web/                 React + Vite 편집 화면과 정적 에셋
apps/desktop/             Electron main/preload와 로컬 파일 서비스
apps/desktop/src-tauri/   Tauri 설정과 Rust 파일 서비스
packages/save-core/       공통 검증·편집 로직과 데이터 테이블
docs/                     세이브 형식과 기능 설명
tests/                    단위 테스트와 Playwright UI 테스트
tools/                    빌드·실행·테스트 도구
```

버전을 올릴 때는 루트와 각 워크스페이스의 `package.json`, `apps/desktop/src-tauri/Cargo.toml`의 앱 버전을 맞추고 `package-lock.json`과 `apps/desktop/src-tauri/Cargo.lock`도 갱신합니다. 화면과 배포 파일명에는 루트 `package.json`의 버전을 사용합니다.

## 관련 문서와 글꼴

- [세이브 형식](docs/SAVE_FORMAT_NOTES.ko.md)
- [캐릭터 이름](docs/CHARACTER_NAMES.ko.md) · [플래그](docs/CHARACTER_FLAGS.ko.md) · [레벨 성장](docs/CHARACTER_LEVEL.ko.md)
- [골드 단위](docs/GOLD.ko.md) · [아이템 설명](docs/ITEM_DETAILS.ko.md) · [추천 정렬](docs/ITEM_RANKING.ko.md)
- [부대 편집](docs/TROOP_EDITOR.ko.md) · [헤더 형식](docs/TROOP_HEADER.ko.md) · [POWER 계산](docs/TROOP_POWER.ko.md)
- [직업 이미지](docs/CLASS_IMAGES.ko.md) · [내부 맵 이름](docs/INTERNAL_LOCATIONS.ko.md)

화면에는 리디주식회사의 리디바탕(RIDIBatang) 글꼴을 사용합니다. 저작권 고지와 SIL Open Font License 1.1 본문은 [OFL.txt](apps/web/public/fonts/OFL.txt)에 포함합니다.

저장소: [jseo12/fq4r-editor](https://github.com/jseo12/fq4r-editor)
