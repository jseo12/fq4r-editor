# Tauri 데스크톱 빌드

2026-12-25 기준으로 Windows x64와 x86에서 실행을 확인했다. ARM64는 빌드와 실행 파일 형식을 확인했다. macOS와 Linux는 CI와 실기기 검증이 남아 있다. Electron은 호환성 대안으로 함께 제공한다.

## Windows ZIP 실측 크기

v1.2.2-alpha.5의 배포 파일을 비교했다. 기본판은 단일 EXE이며 WebView2 포함판과 Electron은 실행에 필요한 폴더를 함께 압축했다.

| 아키텍처 | Tauri 기본 | Tauri WebView2 포함 | Electron |
|---|---:|---:|---:|
| x64 | 4.19 MiB | 421.79 MiB | 142.06 MiB |
| x86 | 3.95 MiB | 353.02 MiB | 116.43 MiB |
| ARM64 | 4.09 MiB | 380.47 MiB | 139.92 MiB |

Windows 기본 배포본은 WebView2가 설치된 PC에서 실행한다. 기본 빌드는 설치 프로그램을 만들지 않는다. NSIS를 별도로 빌드하는 경우 [downloadBootstrapper](https://v2.tauri.app/reference/config/#webviewinstallmode)를 사용하므로 WebView2가 없는 PC에서는 설치 중 인터넷 연결이 필요하다.

## 환경과 명령

Node.js 24와 Rust stable을 설치하고 루트에서 `npm ci`를 실행한다. Windows에서는 MSVC C++ Build Tools와 Windows SDK를 준비한다. 교차 빌드에는 각 대상의 MSVC 라이브러리와 Rust 표준 라이브러리가 필요하다. 예를 들어 `rustup target add i686-pc-windows-msvc aarch64-pc-windows-msvc`로 Windows용 Rust 대상을 추가한다.

[공식 릴리스](https://v2.tauri.app/release/) 기준으로 tauri와 @tauri-apps/cli 2.13.1, @tauri-apps/api 2.13.0, tauri-build 2.8.1, dialog 2.9.0, opener 2.7.3을 사용한다. 루트 package.json과 Cargo.toml의 앱 버전을 함께 관리한다.

| 명령 | 결과 |
|---|---|
| `npm run dev:tauri` | Vite 5174 포트와 개발 창 |
| `npm run package:tauri:x64` | Windows x64 EXE |
| `npm run package:tauri:x86` | Windows x86 EXE |
| `npm run package:tauri:arm64` | Windows ARM64 EXE |
| `npm run package:tauri:mac:x64` / `npm run package:tauri:mac:arm64` | macOS에서 앱 번들 생성 |
| `npm run package:tauri:linux:x64` / `npm run package:tauri:linux:arm64` | 각 Linux 환경에서 실행 파일 생성 |
| `npm run test:tauri:rust` | Rust 파일 처리 테스트 |
| `npm run test:tauri` | Windows x64 릴리스 빌드 후 WebView2 테스트 |

빌드 원본은 `apps/desktop/src-tauri/target/<target>/release/`에, 배포용 압축 파일은 `release/tauri/`에 생성된다. [.github/workflows/tauri.yml](../.github/workflows/tauri.yml)은 기본 빌드와 Windows WebView2 포함본의 압축 파일을 그대로 업로드한다.

## 배포 파일명

[데스크톱 빌드 안내](DESKTOP_BUILD.ko.md)에서 운영체제별 명령과 파일명을 확인할 수 있다. Windows 포함본은 `npm run package:tauri:x64:webview2`처럼 실행한다. 빌드 도구가 Microsoft Fixed Version CAB을 내려받아 SHA-256을 검사하고 버전별로 압축을 푼다. macOS는 시스템 WebKit을 사용하고 Linux는 GTK 3과 WebKitGTK 4.1이 필요하다.

## 구현 범위

- Vite tauri 모드만 `apps/web/dist-tauri`에 출력한다. 웹과 Electron은 기존 `dist`를 사용한다. React 렌더링 전에 DesktopBridge를 연결하며 기존 save-core가 요약과 체크섬 보정을 맡는다.
- Rust가 파일 대화상자와 드롭 경로를 관리한다. 읽기와 덮어쓰기는 네이티브에서 발급한 ID를 사용한다. 로컬 창만 허용하며 외부 링크는 GitHub 저장소와 리디바탕 주소로 제한한다.
- Tauri 설정이 없으면 기존 FQ4R Save Editor 설정의 gameFolder를 읽는다. 복원에 성공하면 Tauri 설정에 저장한다. Electron의 설정 파일은 변경하지 않는다.
- 32,768바이트와 win4 또는 Win4 헤더를 확인한다. 원본과 백업을 교체하기 전에 임시 파일을 동기화하고 원본을 재검사한다. 열린 파일을 1초마다 비교하고 자체 저장에 따른 알림을 제외한다.
- Windows에서 [네이티브 드롭과 HTML5 드래그](https://v2.tauri.app/reference/config/#dragdropenabled)가 충돌하므로 파일과 폴더는 네이티브 드롭을 사용하고 내부 아이템 및 부대원 이동은 Pointer Events로 기존 React 드래그 처리기에 연결한다.

## 검증과 전환 조건

- Rust 테스트는 임시 폴더에서 잘못된 파일, 재읽기, 잘못된 ID, 백업, 다른 이름으로 저장, 저장 충돌, 변경 감지를 검사한다.
- WebView2 테스트는 임시 프로필과 합성 세이브로 폴더 복원, 아이템과 부대원 드래그, 저장, 백업, 체크섬, 외부 변경 알림과 재읽기를 검사한다.
- Windows x64 CI에서는 두 ZIP을 업로드한 뒤 기본판 ZIP을 임시 폴더에 풀어 테스트한다. 테스트가 실패하면 작업은 실패로 표시되며 업로드한 파일은 진단용으로 받을 수 있다. 테스트 단계에서만 `FQ4R_TEST_FIXED_RUNTIME=x64`와 `FQ4R_TEST_SOFTWARE_RENDERING=1`을 설정한다. 포함판과 같은 고정 버전의 WebView2를 준비하고 로컬에서 사용 가능한 포트를 지정해 디버깅 서버의 `/json/version` 응답을 최대 60초 기다린다. 기본판 ZIP에는 런타임을 추가하지 않는다. 시스템 WebView2와 일반 GPU 환경을 확인하려면 두 변수를 설정하지 않고 기본판 빌드 직후 `npm run test:tauri`를 실행한다.
- 기존 Electron 네이티브 테스트는 이 환경의 Windows 폴더 접근 권한으로 실행이 중단됐다. 권한 설정은 변경하지 않았다.
- 외부 파일과 폴더 드롭, 네이티브 대화상자 및 취소, 기존 설정 이전, 일반 GPU 환경, ARM64 및 macOS·Linux 실행 검증이 남아 있다.
