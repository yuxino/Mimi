<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Legendas traduzidas ao vivo para vídeos, transmissões e aulas online.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Última versão"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Total de downloads"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Status de CI na branch main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Licença MIT"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Baixar o Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Site</a> · <a href="../usage.pt-BR.md">Guia do usuário</a> · <a href="../provider-setup.md#choose">Configurar serviços</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md"><strong>Português (Brasil)</strong></a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Legendas traduzidas ao vivo sem mais uma assinatura.** O Mimi é uma alternativa gratuita e de código aberto aos aplicativos pagos de legendas ao vivo. Conecte seus próprios serviços de reconhecimento de fala e tradução para adicionar legendas a vídeos, transmissões e aulas online.

<!-- mimi-preview:start -->
![Mimi — diálogo em inglês com legendas em português](../assets/readme-preview-pt-BR.webp)
<!-- mimi-preview:end -->

## Principais recursos

<table>
  <tr>
    <td width="50%">
      <strong>Legendas bilíngues ao vivo</strong><br>
      Legendas em tempo real para vídeos, lives e aulas online. Alterne entre bilíngue, só tradução ou só original, com travamento e clique atravessável.
    </td>
    <td width="50%">
      <strong>Captura de áudio por aplicativo</strong><br>
      No desktop, ouça apenas um aplicativo (macOS / Windows 11) ou um fluxo específico (Linux) — ou traduza seu microfone, ou ambas as fontes ao mesmo tempo.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Sua própria chave, sem assinatura</strong><br>
      Gratuito e código aberto. Use tradução simultânea direta, combine reconhecimento de fala e tradução de texto ou rode localmente em Macs Apple Silicon.
    </td>
    <td width="50%">
      <strong>Privado por padrão, anotações sob demanda</strong><br>
      Nada é salvo sem você ativar. No desktop, ative histórico ou gravação de áudio quando quiser para buscar, exportar TXT / Markdown ou ouvir WAV.
    </td>
  </tr>
</table>

## Provedores compatíveis

Você só precisa configurar o serviço que pretende usar. Clique em qualquer ícone para abrir o [guia de configuração (em inglês)](../provider-setup.md#choose).

### Reconhecimento de fala & tradução simultânea

> A **tradução simultânea** gera original e tradução em um só serviço. Os modos de **reconhecimento de fala** combinam livremente com qualquer tradutor de texto abaixo, ou exibem só o original.

<table>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openai-white.svg"><img src="../../src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>Ao vivo · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#google-gemini"><img src="../../src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>Ao vivo · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#xai-grok"><img src="../../src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>ASR em fluxo · MT</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openrouter-white.svg"><img src="../../src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>ASR · Tempo real · Ao vivo</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#azure-openai"><img src="../../src/assets/providers/azure.svg" height="28" alt="Azure OpenAI"><br><strong>Azure OpenAI</strong></a><br><sub>Ao vivo · ASR</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#alibaba-cloud"><img src="../../src/assets/providers/alibaba-cloud.svg" height="24" alt="Alibaba Cloud"><br><strong>Alibaba Cloud</strong></a><br><sub>Ao vivo · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#volcano-engine"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Engine"><br><strong>Volcano Engine</strong></a><br><sub>Simultânea 2.0</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#tencent-cloud"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="Tencent Cloud"><br><strong>Tencent Cloud</strong></a><br><sub>Voz ao vivo</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#baidu-translate"><img src="../../src/assets/providers/baidu-translate.jpg" height="28" alt="Baidu Translate"><br><strong>Baidu Translate</strong></a><br><sub>Voz ao vivo</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Mac local · Sem chave</sub>
    </td>
  </tr>
</table>

Também suporta **[reconhecimento de fala personalizado](../provider-setup.md#custom-recognition)** (HTTP compatível com OpenAI com predefinições para Groq, SiliconFlow e Faster-Whisper local, além de WebSocket OpenAI Realtime / DashScope) e [endpoints personalizados](../provider-setup.md#custom-endpoint) no desktop.

### Tradução de texto independente

> Combine livremente com os modos de reconhecimento de fala (serviços locais da Apple e algumas rotas personalizadas são exclusivos do desktop).

<table>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/deepl-white.svg"><img src="../../src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>API oficial</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>Predefinição</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/qwen.png" height="28" alt="Qwen"><br><strong>Qwen</strong></a><br><sub>Predefinição</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/kimi-dark.svg"><img src="../../src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>Predefinição</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/siliconflow-white.svg"><img src="../../src/assets/providers/siliconflow.svg" height="20" alt="SiliconFlow"></picture><br><strong>SiliconFlow</strong></a><br><sub>Predefinição</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>Demo pública grátis</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Translate"></picture><br><strong>Apple Translate</strong></a><br><sub>Mac local · Sem chave</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/ollama-dark.svg"><img src="../../src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>Local offline</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/lm-studio-white.svg"><img src="../../src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>Local offline</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>Predefinição</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/baidu-qianfan.png" height="28" alt="Qianfan"><br><strong>Qianfan</strong></a><br><sub>Predefinição</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Ark"><br><strong>Volcano Ark</strong></a><br><sub>Predefinição</sub>
    </td>
  </tr>
</table>

Também suporta tradução de texto com **OpenAI, Gemini, xAI Grok e OpenRouter**, **[DeepLX](../provider-setup.md#deeplx)**, **[ChatMock](../provider-setup.md#chatmock)** e qualquer **[endpoint compatível com OpenAI](../provider-setup.md#openai-compatible)**.

## Comece em 3 passos

1. **Baixe e instale**: pegue o pacote do seu sistema em [Releases](https://github.com/yuxino/mimi/releases/latest) (macOS 13+ DMG, Windows x64 EXE / ZIP portátil, Linux AppImage / DEB), ou veja a [configuração no Android 10+](../../android/README.md#start).
2. **Adicione um serviço**: abra **Configurações → Modelos e serviços**, escolha um provedor e salve sua chave de API — ou ative os [serviços locais da Apple](../provider-setup.md#apple-speech) em Macs Apple Silicon (macOS 26+).
3. **Ative as legendas**: escolha a fonte de áudio e os idiomas, ligue **Legendas ao vivo** e reproduza o conteúdo com fala.

> Serviços em nuvem exigem sua própria chave de API e podem cobrar pelo uso; o áudio capturado ou o texto reconhecido é enviado ao serviço escolhido. Veja permissões e soluções no [guia do usuário](../usage.pt-BR.md) e em [erros de reconhecimento](../usage.pt-BR.md#errors).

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
  <a href="../usage.pt-BR.md">Guia do usuário</a> ·
  <a href="../provider-setup.md#choose">Configurar serviços</a> ·
  <a href="../../.github/CONTRIBUTING.md">Contribuir</a> ·
  <a href="../../.github/SECURITY.md">Segurança</a> ·
  <a href="https://github.com/yuxino/mimi/issues">Relatar problema</a>
</p>

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
