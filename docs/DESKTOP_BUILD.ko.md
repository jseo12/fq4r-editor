# 데스크톱 배포판 빌드

## 현재 PC에서 한 번에 만들기

저장소 루트에서 Node.js 24와 npm을 사용한다. 먼저 아래 운영체제별 준비 사항을 확인한다.

```sh
npm ci
npm run build
```

`npm run build`와 `npm run package:desktop`은 실행 중인 Node.js의 OS와 CPU 아키텍처를 선택한다. Windows에서는 Electron, Tauri WebView2 포함본, Tauri 기본판 순으로 만든다. macOS와 Linux에서는 Electron과 Tauri 기본판을 만든다. 중간 단계가 실패하면 오류를 반환하므로 이전에 생성된 파일과 이번 빌드 결과를 구분한다.

| 배포판 | 파일 위치와 이름 예시 | 실행 조건 |
|---|---|---|
| Tauri 기본 | `release/tauri/fq4r-editor-v1.4.0-alpha.6-windows-x64.zip` | Windows에 WebView2 설치 |
| Tauri WebView2 포함 | `release/tauri/fq4r-editor-v1.4.0-alpha.6-windows-x64-webview2.zip` | 압축을 풀고 EXE와 런타임 폴더를 함께 유지 |
| Electron | `release/fq4r-editor-v1.4.0-alpha.6-windows-x64-electron.zip` | 압축을 풀고 DLL과 리소스를 포함한 전체 폴더 유지 |

개발용 웹과 Electron 코드만 필요하면 `npm run build:app`을 실행한다. 정적 웹만 필요하면 `npm run build:web`을 사용한다. 두 명령은 Rust를 요구하지 않는다.

## 운영체제별 준비

- **Windows**에서 Tauri를 빌드하려면 Rust stable MSVC, Visual Studio C++ Build Tools, 대상별 MSVC 라이브러리와 Windows SDK가 필요하다. Windows용 Rust 타깃은 `rustup target add x86_64-pc-windows-msvc i686-pc-windows-msvc aarch64-pc-windows-msvc`로 준비한다. 패키징은 Windows의 `tar.exe`와 `expand.exe`를 사용한다.
- **macOS**에서는 Xcode Command Line Tools와 Rust stable을 설치하고 `rustup target add x86_64-apple-darwin aarch64-apple-darwin`을 실행한다. ZIP 안의 .app을 Applications 폴더로 옮긴다. 시스템 WebKit을 사용한다. 배포용 인증서와 공증은 별도로 준비한다.
- **Linux**에서는 대상 아키텍처와 일치하는 머신에 Rust stable을 설치한다. Ubuntu에서 `sudo apt-get install build-essential pkg-config libssl-dev libwebkit2gtk-4.1-dev libgtk-3-dev librsvg2-dev libayatana-appindicator3-dev`로 의존성을 준비한다. `tar -xzf 파일명.tar.gz`로 압축을 푼다. Tauri 실행에는 GTK 3과 WebKitGTK 4.1이 필요하다.
- **Electron만** 빌드할 때는 Rust와 WebView2가 필요 없다. Windows x86에는 Electron 43.8.4, 나머지 대상에는 45.1.0을 사용한다. 첫 빌드에는 런타임과 패키징 도구 다운로드가 필요할 수 있다.

## 원하는 배포판만 만들기

각 셀에 적힌 스크립트 이름 앞에 `npm run`을 붙인다. 예를 들어 `npm run package:tauri:x64:webview2`는 Windows x64 포함본만 만든다.

| 플랫폼 | 해당 대상 전체 | Tauri 기본 | WebView2 포함 | Electron |
|---|---|---|---|---|
| Windows x64 | `package:desktop:x64` | `package:tauri:x64` | `package:tauri:x64:webview2` | `package:electron:x64` |
| Windows x86 | `package:desktop:x86` | `package:tauri:x86` | `package:tauri:x86:webview2` | `package:electron:x86` |
| Windows ARM64 | `package:desktop:arm64` | `package:tauri:arm64` | `package:tauri:arm64:webview2` | `package:electron:arm64` |
| macOS Intel | `package:desktop:mac:x64` | `package:tauri:mac:x64` | — | `package:electron:mac:x64` |
| macOS Apple Silicon | `package:desktop:mac:arm64` | `package:tauri:mac:arm64` | — | `package:electron:mac:arm64` |
| Linux x64 | `package:desktop:linux:x64` | `package:tauri:linux:x64` | — | `package:electron:linux:x64` |
| Linux ARM64 | `package:desktop:linux:arm64` | `package:tauri:linux:arm64` | — | `package:electron:linux:arm64` |

- Windows 전체 9개는 `npm run package:desktop:all`로 만든다.
- macOS 전체 4개는 `npm run package:desktop:mac:all`로 만든다. 배포 파일의 OS 표기는 `mac`이며 확장자는 `.zip`이다.
- Linux 전체 4개는 CI의 네이티브 러너 두 대에서 만든다. 교차 컴파일 도구와 대상별 GTK 및 WebKitGTK 라이브러리를 갖춘 환경에서는 `npm run package:desktop:linux:all`도 가능하다. 파일은 `linux-x64.tar.gz`, `linux-arm64.tar.gz` 형식이며 Electron은 확장자 앞에 `-electron`을 붙인다.

## WebView2 포함본

[Microsoft WebView2 Fixed Version](https://developer.microsoft.com/microsoft-edge/webview2/) 159.0.4402.78을 사용한다. [다운로드 스크립트](../tools/webview2.mjs)에 버전, 아키텍처별 URL과 SHA-256을 고정했다. 최초 실행 시 CAB을 `.cache/webview2/`에 내려받아 해시를 검증하고 `apps/desktop/src-tauri/WebView2-<arch>-<version>/`에 푼다. 이후에는 추출된 파일을 재사용한다. 미리 받은 CAB을 캐시에 원래 파일명 그대로 넣어도 된다.

포함본은 설치 프로그램 없이 앱 옆의 런타임을 사용한다. x64 포함 ZIP은 약 422 MiB다. [Windows 10의 Fixed Version 권한 요건](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/distribution)을 확인한다. 런타임 업데이트 시 스크립트의 버전, 세 URL과 해시를 함께 갱신하고 다시 배포한다.

## CI와 확인 절차

[Build](../.github/workflows/build.yml)에서 웹과 Electron을 빌드하고 [Tauri desktop](../.github/workflows/tauri.yml)을 호출한다. 전체 실행의 목표는 웹 1개와 데스크톱 17개다. Artifacts에서 배포 파일을 직접 받는다. GitHub Release를 자동으로 게시하지 않는다.

`npm test`와 `npm run typecheck`로 공통 코드와 배포 파일명 규칙을 확인한다. `npm run test:tauri:rust`는 Rust 파일 처리 테스트를 실행한다. Windows x64에서 Tauri 빌드 직후 `npm run test:tauri`를 실행하면 해당 빌드를 임시 프로필과 합성 세이브로 검사한다. 배포 전에는 압축을 푼 폴더에서도 실행 여부를 확인한다.
