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
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Baixar o Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Site</a> · <a href="../usage.pt-BR.md">Guia do usuário</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md"><strong>Português (Brasil)</strong></a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Legendas traduzidas ao vivo sem mais uma assinatura.** O Mimi é uma alternativa gratuita e de código aberto aos aplicativos pagos de legendas ao vivo. Conecte seus próprios serviços de reconhecimento de fala e tradução para adicionar legendas a vídeos, transmissões e aulas online.

<!-- mimi-preview:start -->
![Mimi — diálogo em inglês com legendas em português](../assets/readme-preview-pt-BR.webp)
<!-- mimi-preview:end -->

## O que você pode fazer

- **Leia nos dois idiomas.** Acompanhe vídeos, transmissões e aulas online com legendas bilíngues ou exiba apenas a tradução ou o texto original.
- **Mantenha a tela livre.** Mova as legendas e ajuste o tamanho e a cor do texto. O Modo imersivo oculta os controles e o modo de clique transparente permite usar o aplicativo por baixo.
- **Escolha o que ouvir.** No computador, capture o áudio de um único aplicativo no macOS / Windows 11 ou de um fluxo de reprodução individual no Linux.
- **Salve para depois.** No computador, ative o salvamento de legendas ou a gravação de áudio para exportar legendas em TXT / Markdown ou áudio em WAV. Ambos vêm desativados por padrão.

## Primeiros passos

Os serviços em nuvem exigem sua própria chave de API e o provedor pode cobrar pelo uso. O áudio capturado ou o texto reconhecido é enviado ao serviço que você escolher.

Macs compatíveis com Apple silicon no macOS 26+ também podem usar os [serviços locais da Apple (em inglês)](../provider-setup.md#apple-speech) sem chaves de API após baixar os recursos de idioma necessários.

**Reconhecimento de fala OpenRouter:** O OpenRouter é uma opção de provedor separada no grupo Serviços na nuvem, com ícone de marca próprio ao lado de OpenAI, Gemini, xAI, Azure e outros. No computador e no Android, ele aparece nesse grupo. Informe sua chave de API do OpenRouter; o modelo padrão é `openai/whisper-1`. O endpoint é fixo em `https://openrouter.ai/api/v1`, e o áudio é enviado como JSON em base64 para `/api/v1/audio/transcriptions`. O texto reconhecido é traduzido por um serviço de tradução de texto separado (a predefinição de texto OpenRouter existente continua funcionando para tradução).

1. **Baixe e instale.** Escolha o pacote para o seu sistema na [página de downloads](https://github.com/yuxino/mimi/releases/latest): DMG para macOS 13+ (Apple silicon ou Intel), EXE para Windows x64 ou AppImage / DEB para Linux x86_64. Para Android 10+, siga o [guia de configuração (em inglês)](../../android/README.md#start).
2. **Configure um serviço.** Abra Configurações → Modelos e serviços, adicione OpenAI, Gemini, xAI ou outro serviço compatível, insira suas credenciais e salve. O [guia de configuração (em inglês)](../provider-setup.md#choose) explica onde obtê-las e o que preencher.
3. **Escolha áudio e idiomas.** Abra Áudio e idiomas e escolha o idioma falado e o idioma de tradução. O áudio do computador vem selecionado por padrão. Escolha Microfone para traduzir sua própria fala ou selecione ambas as fontes.
4. **Inicie as legendas.** Ative Legendas ao vivo na página Legendas, conceda as permissões solicitadas e reproduza um vídeo, transmissão ou outro conteúdo com fala.

## Precisa de ajuda?

O [guia do usuário](../usage.pt-BR.md) aborda instalação, permissões, exibição e salvamento. Se as legendas não aparecerem, comece por [erros de reconhecimento](../usage.pt-BR.md#errors). Você também pode [relatar um problema](https://github.com/yuxino/mimi/issues).

## Contribuindo

Pull requests e contribuições assistidas por IA são bem-vindos. Consulte o [guia de contribuição (em inglês e chinês)](../../.github/CONTRIBUTING.md) para começar.

<details>
<summary>Colaboradores e comunidade</summary>

## Colaboradores

Obrigado a todos que escrevem código, relatam problemas, experimentam o Mimi ou o recomendam (๑•̀ㅂ•́)و✧

Agradecimento especial a [@yebuwudong](https://github.com/yebuwudong) pelo [aplicativo Android](https://github.com/yuxino/mimi/pull/37), e a [@LLLin000](https://github.com/LLLin000) pela [animação de legendas](https://github.com/yuxino/mimi/pull/67) e pelas [melhorias de áudio no Windows](https://github.com/yuxino/mimi/pull/89).

Obrigado também a [@Chtholly000](https://github.com/Chtholly000) por melhorar as [legendas contínuas do Gemini e a rotação planejada de conexões](https://github.com/yuxino/Mimi/pull/176).

Obrigado a [@EmmetZ](https://github.com/EmmetZ) por corrigir os [controles de sobreposição do Wayland](https://github.com/yuxino/Mimi/pull/242) e adicionar a [captura de fluxos de reprodução individuais no Linux](https://github.com/yuxino/Mimi/pull/275) e os [ícones de aplicativo para fluxos de reprodução](https://github.com/yuxino/Mimi/pull/304).

Obrigado a [@wangmian0](https://github.com/wangmian0) por [desativar o modo de raciocínio na tradução de legendas ao vivo do DeepSeek](https://github.com/yuxino/Mimi/pull/270).

Obrigado a [@hubumulity](https://github.com/hubumulity) pela [configuração de quantidade de legendas visíveis](https://github.com/yuxino/Mimi/pull/303).

Obrigado a [@ryannyui](https://github.com/ryannyui) pelas [correções de compatibilidade gráfica do Linux AppImage e pela atualização do toolchain](https://github.com/yuxino/Mimi/pull/312).

Obrigado a [@djdjfjfkeocj](https://github.com/djdjfjfkeocj) por pedir o reconhecimento de fala do OpenRouter e compartilhar a documentação da API.

<p>
  <a href="https://github.com/yuxino"><img src="../assets/contributors/yuxino.svg" width="40" height="40" alt="@yuxino"></a>
  <a href="https://github.com/LLLin000"><img src="../assets/contributors/LLLin000.svg" width="40" height="40" alt="@LLLin000"></a>
  <a href="https://github.com/yebuwudong"><img src="../assets/contributors/yebuwudong.svg" width="40" height="40" alt="@yebuwudong"></a>
  <a href="https://github.com/Chtholly000"><img src="../assets/contributors/Chtholly000.svg" width="40" height="40" alt="@Chtholly000"></a>
  <a href="https://github.com/inhome"><img src="../assets/contributors/inhome.svg" width="40" height="40" alt="@inhome"></a>
  <a href="https://github.com/EmmetZ"><img src="../assets/contributors/EmmetZ.svg" width="40" height="40" alt="@EmmetZ"></a>
  <a href="https://github.com/wangmian0"><img src="../assets/contributors/wangmian0.svg" width="40" height="40" alt="@wangmian0"></a>
  <a href="https://github.com/hubumulity"><img src="../assets/contributors/hubumulity.svg" width="40" height="40" alt="@hubumulity"></a>
  <a href="https://github.com/ryannyui"><img src="../assets/contributors/ryannyui.svg" width="40" height="40" alt="@ryannyui"></a>
  <a href="https://github.com/djdjfjfkeocj"><img src="../assets/contributors/djdjfjfkeocj.svg" width="40" height="40" alt="@djdjfjfkeocj"></a>
</p>

[Todos os colaboradores](https://github.com/yuxino/mimi/graphs/contributors)

## Comunidade

Obrigado ao pessoal do [V2EX](https://www.v2ex.com/), [LINUX DO](https://linux.do/), [Appinn](https://meta.appinn.net/), [NodeLoc](https://www.nodeloc.com/), [Solo](https://solo.xin/), [Xinquji](https://xinquji.com/posts/859305) e [Eleduck](https://eleduck.com/) por experimentar o Mimi, compartilhar feedback e espalhar a novidade.

</details>

[MIT](../../LICENSE) © 2026 yuxino
