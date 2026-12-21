<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>재생 중인 영상에 실시간 번역 자막을 더합니다.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="최신 릴리스"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="전체 다운로드"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="main 브랜치 CI 상태"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="MIT 라이선스"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Mimi 다운로드</strong></a> · <a href="https://mimi.yuxino.cn/ko/">웹사이트</a> · <a href="../usage.ko.md">사용 안내</a> · <a href="../provider-setup.md#choose">서비스 설정</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md"><strong>한국어</strong></a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**자막 앱에 따로 구독료를 낼 필요가 없습니다.** Mimi는 유료 실시간 자막 앱을 대신할 수 있는 무료 오픈 소스 앱입니다. 본인의 API 키로 음성 인식·번역 서비스를 연결하면 영상, 방송, 온라인 수업에 실시간 번역 자막을 띄울 수 있습니다.

<!-- mimi-preview:start -->
![Mimi — 영어 대화에 한국어 자막 표시](../assets/readme-preview-ko.webp)
<!-- mimi-preview:end -->

## 핵심 기능

<table>
  <tr>
    <td width="50%">
      <strong>실시간 이중 언어 자막</strong><br>
      영상, 방송, 온라인 수업에 실시간 자막을 띄웁니다. 이중 언어·번역문·원문 모드를 언제든 전환하고, 창 잠금과 클릭 통과로 몰입 시청할 수 있습니다.
    </td>
    <td width="50%">
      <strong>앱별 독립 오디오 캡처</strong><br>
      데스크톱에서 특정 앱(macOS / Windows 11)이나 개별 재생 스트림(Linux)만 선택할 수 있으며, 마이크 또는 두 소스를 동시에 번역할 수도 있습니다.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>BYOK, 구독 없는 오픈 소스</strong><br>
      본인의 API 키로 원하는 음성·LLM 서비스를 직접 연결합니다. 동시통역과 인식+번역 조합을 모두 지원하며, Mac은 키 없이 로컬 실행도 가능합니다.
    </td>
    <td width="50%">
      <strong>기본 미저장, 필요할 때만 기록</strong><br>
      자막과 녹음은 기본적으로 저장되지 않습니다. 데스크톱에서 필요 시 저장을 켜고 검색, TXT / Markdown 내보내기, WAV 재생을 이용할 수 있습니다.
    </td>
  </tr>
</table>

## 지원 서비스

사용할 서비스 하나만 준비하면 됩니다. 아이콘을 눌러 [설정 가이드(영문)](../provider-setup.md#choose)로 바로 이동하세요.

### 음성 인식 & 동시통역

> **동시통역**은 단일 서비스가 원문과 번역문을 함께 출력합니다. **음성 인식** 모드는 아래 텍스트 번역 서비스와 자유롭게 조합하거나 원문만 표시할 수 있습니다.

<table>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openai-white.svg"><img src="../../src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>동시통역 · 인식</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#google-gemini"><img src="../../src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>동시통역 · 인식</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#xai-grok"><img src="../../src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>스트리밍 인식 · 번역</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openrouter-white.svg"><img src="../../src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>인식 · 실시간 · 통역</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#azure-openai"><img src="../../src/assets/providers/azure.svg" height="28" alt="Azure OpenAI"><br><strong>Azure OpenAI</strong></a><br><sub>동시통역 · 인식</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#alibaba-cloud"><img src="../../src/assets/providers/alibaba-cloud.svg" height="24" alt="Alibaba Cloud"><br><strong>Alibaba Cloud</strong></a><br><sub>동시통역 · 인식</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#volcano-engine"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Engine"><br><strong>Volcano Engine</strong></a><br><sub>동시통역 2.0</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#tencent-cloud"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="Tencent Cloud"><br><strong>Tencent Cloud</strong></a><br><sub>실시간 음성 번역</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#baidu-translate"><img src="../../src/assets/providers/baidu-translate.jpg" height="28" alt="Baidu Translate"><br><strong>Baidu Translate</strong></a><br><sub>실시간 음성 번역</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Mac 로컬 · 키 불필요</sub>
    </td>
  </tr>
</table>

**[사용자 지정 음성 인식](../provider-setup.md#custom-recognition)**(Groq / SiliconFlow / 로컬 Faster-Whisper 프리셋 포함 OpenAI 호환 HTTP 및 OpenAI Realtime / DashScope WebSocket)과 데스크톱 내장 클라우드 서비스의 [사용자 지정 엔드포인트](../provider-setup.md#custom-endpoint)도 지원합니다.

### 독립 텍스트 번역

> 음성 인식 모드와 자유롭게 조합하세요 (Apple 로컬 기능 및 일부 사용자 지정 경로는 데스크톱 전용).

<table>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/deepl-white.svg"><img src="../../src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>공식 API</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>빠른 프리셋</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/qwen.png" height="28" alt="Qwen"><br><strong>Qwen</strong></a><br><sub>빠른 프리셋</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/kimi-dark.svg"><img src="../../src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>빠른 프리셋</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/siliconflow-white.svg"><img src="../../src/assets/providers/siliconflow.svg" height="20" alt="SiliconFlow"></picture><br><strong>SiliconFlow</strong></a><br><sub>빠른 프리셋</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>무료 공개 데모</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple 번역"></picture><br><strong>Apple 번역</strong></a><br><sub>Mac 로컬 · 키 불필요</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/ollama-dark.svg"><img src="../../src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>로컬 오프라인</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/lm-studio-white.svg"><img src="../../src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>로컬 오프라인</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>빠른 프리셋</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/baidu-qianfan.png" height="28" alt="Qianfan"><br><strong>Qianfan</strong></a><br><sub>빠른 프리셋</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Ark"><br><strong>Volcano Ark</strong></a><br><sub>빠른 프리셋</sub>
    </td>
  </tr>
</table>

**OpenAI / Gemini / xAI Grok / OpenRouter** 텍스트 번역, **[DeepLX](../provider-setup.md#deeplx)**, **[ChatMock](../provider-setup.md#chatmock)** 및 모든 **[OpenAI 호환 API](../provider-setup.md#openai-compatible)**도 지원합니다.

## 3단계 시작하기

1. **다운로드 및 설치**: [Releases](https://github.com/yuxino/mimi/releases/latest)에서 OS에 맞는 설치 파일 선택 (macOS 13+ DMG, Windows x64 EXE / 포터블 ZIP, Linux AppImage / DEB). Android 10+는 [설치 안내](../../android/README.md#start)를 참고하세요.
2. **서비스 추가**: **설정 → 모델 및 서비스**에서 원하는 서비스를 골라 API 키를 저장하세요. 지원 Apple Silicon Mac(macOS 26+)에서는 [Apple 로컬 서비스](../provider-setup.md#apple-speech)도 바로 쓸 수 있습니다.
3. **자막 시작**: 오디오 소스와 언어를 고른 뒤 **자막** 페이지에서 실시간 자막을 켜고 음성이 나오는 콘텐츠를 재생하세요.

> 클라우드 서비스는 개인 API 키가 필요하며 사용 요금이 발생할 수 있습니다. 선택한 오디오나 인식된 텍스트는 지정한 서비스로 전송됩니다. 권한·표시·문제 해결은 [사용 안내](../usage.ko.md)와 [인식 오류](../usage.ko.md#errors)를 참고하세요.

## Star History

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date&amp;theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
  </picture>
</a>

---

<p align="center">
  <a href="../usage.ko.md">사용 안내</a> ·
  <a href="../provider-setup.md#choose">서비스 설정</a> ·
  <a href="../../.github/CONTRIBUTING.md">기여하기</a> ·
  <a href="../../.github/SECURITY.md">보안</a> ·
  <a href="https://github.com/yuxino/mimi/issues">문제 제보</a>
</p>

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
