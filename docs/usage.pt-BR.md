# Como usar o Mimi

[Voltar ao README](readme/pt-BR.md)

[English](usage.md) · [简体中文](usage.zh-CN.md) · [繁體中文](usage.zh-TW.md) · [日本語](usage.ja.md) · [ภาษาไทย](usage.th.md) · [한국어](usage.ko.md) · [Français](usage.fr.md) · [Deutsch](usage.de.md) · [Русский](usage.ru.md) · [Español](usage.es.md) · [Português (Brasil)](usage.pt-BR.md) · [Italiano](usage.it.md) · [Tiếng Việt](usage.vi.md) · [Bahasa Indonesia](usage.id.md) · [Türkçe](usage.tr.md) · [Polski](usage.pl.md) · [Nederlands](usage.nl.md) · [Українська](usage.uk.md) · [Bahasa Melayu](usage.ms.md)

Links de ativação, campos de credenciais e modelos atuais estão no [guia de configuração de serviços (inglês)](provider-setup.md#services).

O que você precisa:

- [Instalar e atualizar](#start)
- [Exibição das legendas](#subtitles)
- [Áudio e sessões salvas](#saving)
- [Erros de reconhecimento](#errors)

Versões antigas chamam Modelos e serviços de «Fala e tradução».

<a id="start"></a>

## Instalar e atualizar

**Android 10+** · Em **Serviços**, escolha um serviço de voz e salve a configuração. Em **Legendas**, escolha a entrada de áudio e os idiomas. [Guia do Android (inglês)](../android/README.md#start)

**macOS · Windows · Linux**

1. Baixe o DMG Apple silicon ou Intel para macOS, um EXE, MSI ou ZIP portátil do Windows x64, ou um .deb / AppImage do Linux x86_64 na [versão mais recente](https://github.com/yuxino/mimi/releases/latest), ou compile a partir do código.
2. <a id="desktop-service"></a>Abra Configurações → Modelos e serviços, adicione uma configuração, informe as credenciais pedidas pelo serviço e salve. Escolha os idiomas de reconhecimento e de tradução.
3. Reproduza algo e ative Legendas ao vivo em Legendas. Também dá para começar pelo menu nativo do ícone mimi na barra de menus ou na bandeja. No macOS 14.2+, capturar Todos os aplicativos ou um aplicativo específico aceita Somente gravação de áudio do sistema. Permissões de tela já concedidas são reutilizadas sem um pedido separado só de áudio. O macOS 13–14.1 exige Gravação de tela e áudio do sistema.

O ícone da bandeja usa o menu do sistema para iniciar ou parar legendas, o modo de exibição, Configurações e Sair; no macOS também oferece Mostrar no Dock. Configure serviços, idiomas, bloqueio e modo imersivo em Configurações. Macs compatíveis podem usar o reconhecimento de fala local e gratuito da Apple sem chave de API; prepare os recursos de idioma e escolha a tradução de texto à parte.

Serviços na nuvem precisam das suas próprias credenciais de API; o uso pode ser cobrado. As credenciais da área de trabalho ficam em um arquivo de texto privado protegido pelas permissões do arquivo local.

No macOS, nas cópias com instalador do Windows e no AppImage do Linux, abra Configurações → Geral → Atualização de software. O Mimi baixa a atualização com progresso e depois deixa você instalá-la. O Windows reabre o Mimi ao terminar; macOS e AppImage do Linux oferecem uma ação separada para reiniciar e concluir a atualização. Versões anteriores à v1.3.8 precisam de uma instalação manual para ativar as atualizações dentro do app.

Veja [configuração do serviço de fala e parâmetros de idioma (inglês)](speech-language-setup.md#english) para exemplos de WebSocket personalizados, detecção automática versus dicas, e a faixa de idiomas de cada integração.

### Plataformas

- macOS 13+ (Apple silicon e Intel): escolha `_aarch64.dmg` para Apple silicon ou `_x64.dmg` para Intel. Pacotes Intel existem desde a v1.4.4; a compilação e a assinatura foram verificadas, mas a captura e as permissões em hardware Intel continuam sem verificação. Os DMG não são notarizados pela Apple. Se a primeira abertura for bloqueada, escolha Abrir mesmo assim em Ajustes do Sistema → Privacidade e Segurança. Ao atualizar de uma versão antiga, leia as notas de permissão abaixo.
- Windows x64: há instaladores EXE / MSI de prévia sem assinatura e, desde a v1.4.3, um ZIP portátil; o SmartScreen pode avisar. Extraia `mimi_<version>_x64-portable.zip` e abra `mimi.exe` sem instalar. O WebView2 precisa estar instalado (em geral já está no Windows 11). O ZIP não move configurações, credenciais nem arquivos exportados para a pasta dele; configurações e credenciais privadas continuam no diretório de usuário do app, e as exportações onde você as salvou. Atualize esta cópia fechando o Mimi e substituindo-a por um ZIP novo de Releases. A versão portátil não executa o atualizador do instalador dentro do app.

- Linux x86_64 em prévia (base Ubuntu 22.04+): use o pacote `.deb` ou AppImage. Precisa de PulseAudio ou PipeWire com `pipewire-pulse`, um dispositivo de saída padrão que funcione e acesso ao arquivo privado de credenciais. Por padrão, o áudio do sistema usa o monitor da saída atual; também é possível escolher um fluxo de reprodução. Reinicie a sessão depois de mudar o dispositivo de saída padrão. X11 é recomendado; compositores Wayland podem limitar posição, sempre no topo e clique transparente. Para atalhos no Wayland, use os comandos mostrados em Configurações para criar atalhos do sistema. Use Configurações se a área de trabalho não mostrar um ícone de bandeja. Minimize-o para as legendas continuarem; fechá-lo encerra o Mimi no Linux. Não há pacotes Linux ARM64. Consulte [configuração e verificação do Linux (inglês)](development/linux.md).

### Permissões de áudio do sistema no macOS

Em Todos os aplicativos e em um aplicativo específico, no macOS 14.2+, instalações novas pedem Somente gravação de áudio do sistema. Para mudar uma instalação existente, feche o Mimi, remova ou desative a entrada de Gravação de tela e áudio do sistema em Ajustes do Sistema → Privacidade e Segurança, reabra o Mimi e inicie as legendas. Permita Somente gravação de áudio do sistema quando for pedido, ou ative o Mimi nessa seção. Reinicie o Mimi se o macOS pedir. A troca é opcional; uma autorização de tela existente continua funcionando. Se faltar a permissão de áudio, abra a página de privacidade do sistema a partir da mensagem de erro, permita o Mimi, siga as instruções de reinício do sistema e tente de novo.

### Permissões do macOS depois de uma atualização

A publicação exige um certificado autoassinado fixo em todas as compilações do macOS. Versões até a v1.4.1 usavam assinaturas ad hoc que mudavam a cada compilação; instalar a primeira versão com a identidade fixa pode pedir uma nova permissão de gravação. Esta mudança do código não altera um app já instalado. A assinatura fixa evita que a identidade mude a cada compilação; não promete que o macOS nunca volte a pedir consentimento. Apagar um certificado de assinatura local não muda a identidade do app instalado nem corrige isso. Mantenha o app de publicação em `/Applications/mimi.app` e use `/Applications/mimi-dev.app` para desenvolvimento. Cada app conserva o próprio pin de assinatura e a própria autorização de gravação; uma compilação de desenvolvimento não deve herdar a identidade alterada do app de publicação.

A gravação está ativada, mas o Mimi ainda informa que a permissão foi negada: primeiro feche e reabra o Mimi e siga o aviso normal. Se a captura continuar negada:

1. Feche o app afetado. Em Ajustes do Sistema → Privacidade e Segurança → Gravação de tela e áudio do sistema (o nome varia conforme a versão do macOS), selecione e remova só a entrada antiga: **mimi** para o app de publicação ou **mimi-dev** para desenvolvimento.
2. Use + para adicionar o `/Applications/mimi.app` ou `/Applications/mimi-dev.app` correspondente, ative a permissão e conclua você mesmo a autenticação do sistema. Deixe o outro app do Mimi e as entradas sem relação como estão.
3. Reabra esse mesmo app, inicie as legendas com o atalho ou o controle Iniciar, e reproduza áudio com fala para confirmar que as legendas realmente aparecem. Um interruptor ativado sozinho não confirma a recuperação.

Isso remove uma autorização de gravação antiga, não um certificado nem uma chave de API. Se uma tentativa não bastar, pare de repetir a redefinição e [informe o erro](https://github.com/yuxino/mimi/issues), com as versões do macOS e do Mimi e a origem da instalação. Não inclua chaves de API nem o texto das legendas.

As credenciais da área de trabalho ficam em um arquivo de texto privado protegido por permissões de arquivo. Credenciais antigas do sistema são importadas uma vez e apagadas depois que a cópia salva é verificada. Essa importação pode pedir autorização do armazenamento antigo; depois, trocar, salvar e atualizar usam só o arquivo. Credenciais locais ausentes ou danificadas não voltam ao Keychain. Um pedido de `codesign` de uma chave privada de assinatura é um aviso separado da compilação.

## Configurações de serviço

Cada configuração de serviço da área de trabalho pode lembrar um par de idiomas de reconhecimento e tradução. Ative a configuração e escolha os idiomas, abra os detalhes em Configurações → Modelos e serviços e use **Lembrar idiomas atuais**. Para mudar ou remover o par salvo, use de forma explícita **Atualizar para os idiomas atuais** ou **Remover par salvo**.

Mudar para uma configuração ou reaplicá-la restaura o par salvo. Mudanças temporárias de idioma não o substituem. Os controles flutuantes mostram o par salvo abaixo do nome da configuração. Clique nas informações do serviço no cabeçalho das legendas para abrir os detalhes da configuração atual.

<a id="saving"></a>

## Áudio e sessões salvas

A área de trabalho usa o áudio do sistema por padrão. Em Configurações ou nos controles flutuantes, escolha áudio do sistema, microfone ou ambos. O microfone usa o microfone padrão do sistema e pede permissão ao iniciar a captura, se necessário. Com ambos, cada entrada tem a própria conexão de reconhecimento, as próprias legendas e o próprio uso do serviço. Mudar as entradas desliga a gravação de áudio; ative-a de novo em Salvar e exportar se precisar.

<a id="desktop-audio"></a>No macOS e no Windows build 20348+, use o seletor de aplicativos para traduzir o áudio de um app. No Linux, o mesmo seletor escolhe um fluxo de reprodução, mostrado como nome do aplicativo · nome do fluxo. Comece a reprodução e atualize se ele não aparecer; fluxos do mesmo app são escolhas separadas.

Em Configurações → Salvar e exportar, escolha se quer salvar legendas ou gravar as entradas de áudio selecionadas. Os dois interruptores ficam desligados por padrão. Quando ligados, o conteúdo é escrito de forma incremental em arquivos de sessão locais e privados; o áudio do sistema e o do microfone continuam separados. Desligar uma opção apaga o conteúdo da sessão atual; sessões já salvas precisam ser excluídas de forma explícita.

Encontre sessões salvas pelo nome ou filtre as que têm texto ou áudio. Selecione uma sessão para abrir a leitura; Voltar restaura a posição da lista. Pesquise o texto original e a tradução, leia um idioma ou os dois, e copie trechos individuais. A leitura tem Exportar e Mais; Mais contém Renomear e Excluir para sessões salvas.

Use Exportar para escolher TXT, Markdown ou WAV entre os formatos disponíveis. Exportações de texto incluem a sessão selecionada inteira, independentemente da pesquisa: escolha texto original, tradução ou ambos, com horários de confirmação opcionais. Para WAV, escolha a fonte de áudio quando as duas foram gravadas. Sessões salvas podem ser exportadas com as legendas ao vivo em execução; pare as legendas ao vivo antes de exportar a sessão atual.

Pare as legendas ao vivo antes de reproduzir uma gravação. Pressione Reproduzir na leitura para carregar e tocar o áudio, depois pause, confira o tempo decorrido e o total, ou arraste o controle de progresso para buscar. Tente de novo se o carregamento ou a reprodução falhar. Uma sessão atual parada também pode reproduzir áudio que ainda esteja disponível; Parar em geral a move para a lista de sessões salvas.

Iniciar outra sessão da área de trabalho mantém na tela as legendas confirmadas já limitadas. Limpar as remove. Isso não ativa o salvamento da transcrição, não copia linhas antigas para a transcrição salva da sessão nova, nem restaura legendas não salvas depois de sair do app.

Cada sessão salva até 10.000 pares de legendas confirmados ou 2 MiB de texto, o que ocorrer primeiro. O áudio do sistema e o do microfone são gravados separadamente e compartilham o limite de 1 GiB. Só o conteúdo que atingiu o limite deixa de ser salvo. As legendas ao vivo continuam.

Ao gravar as duas fontes ao mesmo tempo sem interrupções, a duração é de cerca de 3 horas e 6 minutos a 24 kHz ou 4 horas e 39 minutos a 16 kHz. Com uma só fonte, a duração é aproximadamente o dobro. Ao fim da sessão, a conversão para WAV pode exigir temporariamente tanto espaço livre em disco quanto o ocupado pela gravação. A falta de espaço pode interromper a gravação antes do previsto ou impedir que ela seja salva.

Os horários das legendas indicam o momento da confirmação. O arquivo WAV omite pausas e intervalos de reconexão, por isso o tempo de reprodução não corresponde diretamente a esses horários.

<a id="subtitles"></a>

## Exibição das legendas

Escolha o idioma da interface da área de trabalho em Configurações → Geral: chinês simplificado, chinês tradicional, inglês, japonês, alemão, coreano, francês, tailandês, russo, espanhol, português do Brasil, italiano, vietnamita, indonésio, turco, polonês, neerlandês, ucraniano, árabe ou malaio. A opção do sistema segue o idioma do sistema; mudar o idioma da interface conserva as edições atuais e o estado das legendas. Os idiomas de reconhecimento e de tradução são escolhas separadas.

Em Configurações, escolha uma das cinco amostras de cor de legenda (branco por padrão), ou use a amostra personalizada seguinte para abrir o seletor de cor da área de trabalho. O áudio do sistema e o microfone têm cores separadas. A prévia e as legendas flutuantes atualizam na hora, inclusive no modo imersivo. No modo bilíngue, o original fica visualmente mais suave que a tradução.

Mostrar horário está nas configurações de legendas e nos controles flutuantes, e fica desligado por padrão. Ligado, mostra a hora local de confirmação (HH:mm:ss) ao lado das legendas confirmadas do áudio do sistema e do microfone, inclusive no modo imersivo. Marca quando a legenda foi confirmada, não quando a fala começou. Linhas de microfone que permanecem mantêm um ícone pequeno de origem ao voltar para o áudio do sistema. Os controles flutuantes também pausam e retomam.

Escolha Somente tradução, Original + tradução ou Somente original em Configurações, no painel de controle flutuante ou na bandeja. Troque na hora com ⌘⇧B no macOS ou Ctrl+Shift+B no Windows/Linux X11. No Wayland, associe `mimi --cycle-subtitle-display` nas configurações da área de trabalho. Isso muda o que você vê sem reiniciar a tradução. O modo bilíngue emparelha frases confirmadas e mostra antes o original reconhecido enquanto a tradução está pendente.

Bloqueie ou desbloqueie a posição da janela flutuante de legendas com ⌘⇧L no macOS ou Ctrl+Shift+L no Windows/Linux X11. No Wayland, associe `mimi --toggle-lock` nas configurações da área de trabalho.

Com Mostrar legendas mais cedo ativado, a janela mostra rascunhos que ainda podem mudar. Desative para esperar resultados confirmados; fala contínua pode demorar mais para aparecer. Essa escolha de exibição não transforma um rascunho em histórico salvo.

<a id="errors"></a>

## Erros de reconhecimento

Erros de reconhecimento continuam visíveis na janela de legendas junto das legendas já existentes. Abra o painel de controle flutuante para a explicação completa e as ações de recuperação. Um erro de configuração reconhecido oferece as configurações de Modelos e serviços; erros temporários de conexão ou de serviço oferecem Tentar de novo. Corrigir ou trocar a configuração afetada devolve a sessão com falha para inativa sem iniciar o áudio. Ative Legendas ao vivo de novo quando estiver pronto.

Configurações → Diagnóstico mostra um instantâneo da entrada de som, do estado da tradução, de medições recentes e de eventos, com atalhos para as configurações relacionadas. Atualize ou copie o relatório para o feedback no GitHub; revise antes de enviar. Os relatórios excluem credenciais e o texto das legendas. Essas observações não estabelecem uma causa: contagens de eventos não são contagens de frases, e as medições não são o atraso total das legendas.

## Mais documentação

[Contribuir](../.github/CONTRIBUTING.md) · [Segurança e privacidade](../.github/SECURITY.md)
