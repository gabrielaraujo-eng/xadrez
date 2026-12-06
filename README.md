# Xadrez

> partida de xadrez no navegador contra o computador ou em modo local para dois jogadores, criada por [Gabriel Lúcio de Araújo](https://github.com/gabrielaraujo-eng).
![Repository Size](https://img.shields.io/github/repo-size/gabrielaraujo-eng/xadrez)

<p align="center">
  <a href="https://gabrielaraujo-eng.github.io/xadrez/">
    <img src="./assets/xadrez-banner.png" alt="Banner de Xadrez" width="100%" />
  </a>
</p>

<p align="center"><strong><a href="https://gabrielaraujo-eng.github.io/xadrez/">▶ Jogar Xadrez</a></strong></p>

**Xadrez** é uma partida completa no navegador contra o computador ou para duas pessoas no mesmo dispositivo. Clique em uma peça, escolha uma casa válida e tente alcançar o xeque-mate em um tabuleiro clássico.

## Jogar

- **[Abrir a versão publicada](<https://gabrielaraujo-eng.github.io/xadrez/>)**
- **[Ver o código no GitHub](https://github.com/gabrielaraujo-eng/xadrez)**
- **[Abrir o Arcade Gabriel](https://gabriel-lucio-arcade-c27ec.web.app/)**

A versão atual deste repositório é **2.8.3** e permanece na raiz do projeto. Esta versão inclui a IA corrigida e fortalecida, layout móvel estável, escolha de jogar com brancas ou pretas e indicador visual de pensamento. As versões anteriores foram preservadas como [`xadrez2.8.2`](./versoes-antigas/xadrez2.8.2/) e [`xadrez2.8.1`](./versoes-antigas/xadrez2.8.1/).

## O que foi melhorado nesta separação

Esta versão foi organizada como um projeto independente a partir do jogo publicado, mantendo a versão atual na raiz e o histórico em pastas próprias. Além da documentação própria, foram ajustados:

- título, descrição, autoria e URL canônica para o novo repositório;
- metadados de tema e compartilhamento para navegadores e redes sociais;
- documentação de controles, compatibilidade e arquitetura;
- workflow preparado para publicação no GitHub Pages;
- banner e favicon próprios do jogo;
- identidade visual renovada com nova hierarquia, paleta, espaçamento e estados responsivos;
- remoção dos arquivos de coleta de dados e dos backups técnicos.
- correção da perspectiva do minimax, do cache alpha-beta e dos estados de roque/en passant;
- busca de promoções e testes automatizados de regressão da IA.

**Xadrez** preserva as funcionalidades centrais do jogo: O jogo preserva o tabuleiro interativo, seleção de peças, validação de movimentos, xeque, xeque-mate, empate, o adversário controlado pelo computador e agora também permite uma partida local entre duas pessoas. A interface foi aprimorada com coordenadas, histórico em formato de partida, peças capturadas, promoção escolhida pelo jogador, desfazer da última rodada, virar tabuleiro e abandono de partida.

## Controles

> **Versão atual para jogadores: 2.8.3** — IA fortalecida, escolha de cor e modo local para dois jogadores.

| Ação | Teclado e mouse | Touch |
| --- | --- | --- |
| Selecionar peça | clicar na peça | tocar na peça |
| Mover peça | clicar na casa de destino | tocar na casa de destino |
| Reiniciar partida | botão **Nova partida** | botão na interface |
| Alternar modo | botão **Modo de jogo** | botão na interface |
| Consultar estado | painel do tabuleiro | painel da interface |
| Acessibilidade | Tab percorre casas e o estado é anunciado | instruções e estado textual disponíveis |

No modo **Contra o computador**, você joga com as brancas e a IA controla as pretas. No modo **Dois jogadores**, as pessoas alternam os turnos no mesmo dispositivo: Jogador 1 fica com as brancas e Jogador 2 com as pretas.

As jogadas válidas, xeque, xeque-mate, empate e movimentos especiais são tratados pelo motor separado em `app.js`.

## Fonte de verdade e arquivos legados

A versão publicada e mantida do jogo está na raiz: `index.html` carrega o motor de `app.js`, com estilos em `style.css`. O arquivo `xadrez.html` é mantido apenas como redirecionamento de compatibilidade para `index.html` e não é uma segunda versão do jogo. As pastas em `versoes-antigas/` são snapshots históricos e não devem receber correções diretamente.

## Rodar localmente

O projeto não precisa de build nem de dependências instaladas. Os testes do motor e da IA podem ser executados com `node testes/motor.test.js` e `node testes/ia.test.js`. Sirva a pasta por HTTP para que os recursos do navegador funcionem normalmente:

```bash
python3 -m http.server 8000
```

Depois abra <http://localhost:8000>. Também é possível usar qualquer servidor estático, como o Live Server do VS Code. Abrir o arquivo diretamente com `file://` pode limitar alguns recursos do navegador.

## Stack

- HTML, CSS e JavaScript client-side; motor de regras de xadrez separado em `app.js`; sem dependências de servidor.
- Interface, regras e fluxo principal executados no cliente;
- workflow do GitHub Actions preparado para o GitHub Pages.

Não há backend próprio neste repositório.

## Estrutura

```text
.
├── index.html                 # versão atual do jogo
├── app.js                     # motor, IA e controles da partida
├── style.css                  # interface responsiva do tabuleiro
├── testes/                    # testes automatizados do motor
├── assets/                    # banner e favicon do projeto
├── versoes-antigas/           # versões históricas preservadas
│   └── xadrez2.6.3/           # snapshot anterior ao modo para dois jogadores
├── README.md                  # documentação do projeto
└── .github/workflows/pages.yml # publicação no GitHub Pages
```

## Privacidade e dados locais

A partida roda localmente no navegador. O jogo não envia movimentos, nomes ou dados pessoais para serviços externos. O repositório não contém o bloco de coleta de atividade, ranking ou envio de estatísticas que existia em versões anteriores.

## Roadmap

- adicionar testes de fumaça para a abertura, os dois modos e o fluxo principal;
- revisar o carregamento das dependências CDN e oferecer uma estratégia offline;
- melhorar acessibilidade de menus, diálogos e indicadores da interface;
- adicionar uma página de changelog para as próximas versões.

## Jogos relacionados

- [Aethra Online](https://github.com/gabrielaraujo-eng/aethra-online)
- [Bastião 3D](https://github.com/gabrielaraujo-eng/bastiao-3d)
- [SuperMauricio](https://github.com/gabrielaraujo-eng/super-mauricio)
- [Clicker](https://github.com/gabrielaraujo-eng/clicker)
- [Cassino Pixel](https://github.com/gabrielaraujo-eng/cassino-pixel)
- [5h no Banheiro](https://github.com/gabrielaraujo-eng/5h-no-banheiro)

## Créditos

Criado por **Gabriel Lúcio de Araújo**. A versão publicada neste repositório é a referência atual desta separação. Os créditos e links do autor também estão disponíveis dentro do jogo quando aplicável.

## Histórico de versões

As versões antigas preservadas foram organizadas em [`versoes-antigas/`](./versoes-antigas/), cada uma em sua própria pasta. A versão atual permanece na raiz e continua sendo a referência publicada.

- `xadrez1.0` — versão anterior, preservada antes da reformulação da interface e do motor separado
- `xadrez2.0` — versão preservada antes das melhorias de acessibilidade
- `xadrez2.1` — versão preservada antes da melhoria dedicada de foco visível
- `xadrez2.2` — versão preservada antes da correção do xeque-mate
- `xadrez2.3` — versão preservada antes da documentação da fonte de verdade
- `xadrez2.4` — versão preservada antes da melhoria completa da identidade visual
- `xadrez2.6.3` — versão preservada antes do modo local para dois jogadores
- `xadrez2.7` — versão preservada antes da correção e do fortalecimento da IA
- `xadrez2.8.1` — versão preservada antes da escolha de cor do jogador
- `xadrez2.8.2` — versão preservada antes do indicador visual de pensamento da IA

A versão 2.8.3 permanece na raiz e é a versão publicada. A versão 2.8.3 adiciona o indicador visual de pensamento da IA.
