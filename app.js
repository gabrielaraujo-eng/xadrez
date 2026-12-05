/* Xadrez — motor local e interface da partida. */
    /* =========================================================
   XADREZ - MOTOR COMPLETO
========================================================= */

const tabuleiroHTML = document.getElementById("tabuleiro");
const statusHTML = document.getElementById("status");
const movimentosHTML = document.getElementById("movimentos");
const dificuldadeHTML = document.getElementById("dificuldade");
const moveCountHTML = document.getElementById("move-count");
const playerCapturedHTML = document.getElementById("player-captured");
const computerCapturedHTML = document.getElementById("computer-captured");
const promotionModal = document.getElementById("promotion-modal");
const promotionChoices = document.getElementById("promotion-choices");
const undoButton = document.getElementById("undo-move");
const newGameButton = document.getElementById("new-game");
const flipBoardButton = document.getElementById("flip-board");
const resignButton = document.getElementById("resign");
const difficultyButton = document.getElementById("difficulty-button");
const modeButton = document.getElementById("mode-button");
const modeButtonLabelHTML = document.getElementById("mode-button-label");
const modeHTML = document.getElementById("modo-jogo");
const colorButton = document.getElementById("color-button");
const playerColorHTML = document.getElementById("cor-jogador");
const topbarModeHTML = document.getElementById("topbar-mode");
const whitePlayerHTML = document.getElementById("white-player-name");
const blackPlayerHTML = document.getElementById("black-player-name");
const lastMoveHTML = document.getElementById("last-move");


/* =========================================================
   PEÇAS
========================================================= */

const pecas = {
    r: "♜",
    n: "♞",
    b: "♝",
    q: "♛",
    k: "♚",
    p: "♟",

    R: "♖",
    N: "♘",
    B: "♗",
    Q: "♕",
    K: "♔",
    P: "♙"
};


/* =========================================================
   VALORES
========================================================= */

const valores = {
    p: 100,
    n: 320,
    b: 330,
    r: 500,
    q: 900,
    k: 20000
};


/* =========================================================
   VARIÁVEIS
========================================================= */

let tabuleiro;

let selecionada = null;
let movimentosPossiveis = [];

let vez = "brancas";

let jogoAcabou = false;

let historico = [];

let nivel = 3;
let modoJogo = "computador";
let corJogador = "brancas";
let orientacao = "brancas";
let ultimoMovimento = null;
let estadosAnteriores = [];
let computadorTimer = null;
let movimentoEmPromocao = null;
let origemPendente = null;
let cacheIA = new Map();

function ladoComputador() {
    return corJogador === "brancas" ? "pretas" : "brancas";
}

function ehTurnoDoJogador() {
    return modoJogo !== "computador" || vez === corJogador;
}


/* =========================================================
   DIREITOS DE ROQUE
========================================================= */

let roque = {
    brancoRei: true,
    brancoTorreA: true,
    brancoTorreH: true,

    pretoRei: true,
    pretoTorreA: true,
    pretoTorreH: true
};


/* =========================================================
   MOVIMENTO ESPECIAL
   En passant
========================================================= */

let enPassant = null;


/* =========================================================
   TABULEIRO INICIAL
========================================================= */

function criarTabuleiro() {

    return [
        ["r","n","b","q","k","b","n","r"],
        ["p","p","p","p","p","p","p","p"],

        [null,null,null,null,null,null,null,null],
        [null,null,null,null,null,null,null,null],
        [null,null,null,null,null,null,null,null],
        [null,null,null,null,null,null,null,null],

        ["P","P","P","P","P","P","P","P"],
        ["R","N","B","Q","K","B","N","R"]
    ];
}


/* =========================================================
   DESENHAR TABULEIRO
========================================================= */

function desenhar() {
    tabuleiroHTML.setAttribute("aria-rowcount", "8");
    tabuleiroHTML.setAttribute("aria-colcount", "8");
    tabuleiroHTML.innerHTML = "";
    for(let visualLinha = 0; visualLinha < 8; visualLinha++) {
        const linha = orientacao === "brancas" ? visualLinha : 7 - visualLinha;
        for(let visualColuna = 0; visualColuna < 8; visualColuna++) {
            const coluna = orientacao === "brancas" ? visualColuna : 7 - visualColuna;
            const casa = document.createElement("button");
            casa.type = "button";
            casa.className = `casa ${(linha + coluna) % 2 === 0 ? "clara" : "escura"}`;
            casa.dataset.linha = linha;
            casa.dataset.coluna = coluna;
            casa.setAttribute("role", "gridcell");
            casa.setAttribute("aria-rowindex", String(linha + 1));
            casa.setAttribute("aria-colindex", String(coluna + 1));
            casa.setAttribute("aria-selected", String(Boolean(selecionada && selecionada.linha === linha && selecionada.coluna === coluna)));
            casa.setAttribute("aria-label", `Casa ${casaNome(linha, coluna)}${tabuleiro[linha][coluna] ? `, ${nomePeca(tabuleiro[linha][coluna])}` : ", vazia"}`);
            const peca = tabuleiro[linha][coluna];
            if(peca) {
                const span = document.createElement("span");
                // A cor da peça depende do lado, nunca da cor da casa.
                span.className = `piece ${ehBranca(peca) ? "piece--white" : "piece--black"}`;
                span.textContent = pecas[peca];
                span.setAttribute("aria-hidden", "true");
                casa.appendChild(span);
            }
            if((linha === 7 && orientacao === "brancas") || (linha === 0 && orientacao === "pretas")) {
                const file = document.createElement("span");
                file.className = "coord-file";
                file.textContent = "abcdefgh"[coluna];
                casa.appendChild(file);
            }
            if((coluna === 0 && orientacao === "brancas") || (coluna === 7 && orientacao === "pretas")) {
                const rank = document.createElement("span");
                rank.className = "coord-rank";
                rank.textContent = 8 - linha;
                casa.appendChild(rank);
            }
            if(selecionada && selecionada.linha === linha && selecionada.coluna === coluna) casa.classList.add("selecionada");
            if(ultimoMovimento && ((ultimoMovimento.origem.linha === linha && ultimoMovimento.origem.coluna === coluna) || (ultimoMovimento.destino.linha === linha && ultimoMovimento.destino.coluna === coluna))) casa.classList.add("ultimo-lance");
            const movimento = movimentosPossiveis.find(m => m.linha === linha && m.coluna === coluna);
            if(movimento) casa.classList.add(tabuleiro[linha][coluna] ? "captura" : "movimento");
            const reiBranco = tabuleiro[linha][coluna] === "K";
            const reiPreto = tabuleiro[linha][coluna] === "k";
            if((reiBranco && emXeque(tabuleiro, true)) || (reiPreto && emXeque(tabuleiro, false))) casa.classList.add("em-xeque");
            casa.addEventListener("click", () => clicarCasa(linha, coluna));
            tabuleiroHTML.appendChild(casa);
        }
    }
    atualizarCapturas();
    undoButton.disabled = estadosAnteriores.length === 0 || (modoJogo === "computador" && vez !== corJogador);
}

/* =========================================================
   CLIQUE
========================================================= */

function clicarCasa(linha, coluna) {
    if(jogoAcabou || movimentoEmPromocao || !ehTurnoDoJogador()) return;
    const ladoDaVez = vez === "brancas";
    const peca = tabuleiro[linha][coluna];
    if(selecionada) {
        const movimento = movimentosPossiveis.find(m => m.linha === linha && m.coluna === coluna);
        if(movimento) {
            estadosAnteriores.push(capturarEstado());
            origemPendente = {...selecionada};
            const pecaOrigem = tabuleiro[origemPendente.linha][origemPendente.coluna];
            selecionada = null;
            movimentosPossiveis = [];
            if(pecaEhPromovida(pecaOrigem, linha)) {
                abrirPromocao(movimento);
                return;
            }
            concluirJogadaHumana(movimento);
            return;
        }
    }
    if(peca && ehBranca(peca) === ladoDaVez) {
        selecionada = { linha, coluna };
        movimentosPossiveis = movimentosLegais(linha, coluna, tabuleiro, ladoDaVez);
        desenhar();
    }
}

function pecaEhPromovida(peca, linhaDestino) {
    return (peca === "P" && linhaDestino === 0) || (peca === "p" && linhaDestino === 7);
}

function concluirJogadaHumana(movimento) {
    const origem = origemPendente || selecionada || movimento.origem;
    origemPendente = null;
    const pecaMovida = tabuleiro[origem.linha][origem.coluna];
    executarJogada(origem.linha, origem.coluna, movimento.linha, movimento.coluna, movimento);
    vez = vez === "brancas" ? "pretas" : "brancas";
    lastMoveHTML.textContent = `Última jogada: ${nomePeca(pecaMovida)} de ${casaNome(origem.linha, origem.coluna)} para ${casaNome(movimento.linha, movimento.coluna)}.`;
    ultimoMovimento = { origem: {...origem}, destino: {...movimento} };
    desenhar();
    verificarEstado();
    if(!jogoAcabou) {
        atualizarStatus();
        if(modoJogo === "computador" && vez === ladoComputador()) computadorTimer = setTimeout(jogadaComputador, 280);
    }
}

function abrirPromocao(movimento) {
    movimentoEmPromocao = movimento;
    promotionChoices.innerHTML = "";
    const pecaOrigem = tabuleiro[origemPendente.linha][origemPendente.coluna];
    const tipos = ehBranca(pecaOrigem) ? ["Q", "R", "B", "N"] : ["q", "r", "b", "n"];
    for(const tipo of tipos) {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "promotion-choice";
        botao.textContent = pecas[tipo];
        botao.setAttribute("aria-label", nomePeca(tipo));
        botao.addEventListener("click", () => {
            movimento.promocao = tipo;
            movimentoEmPromocao = null;
            promotionModal.hidden = true;
            concluirJogadaHumana(movimento);
        });
        promotionChoices.appendChild(botao);
    }
    promotionModal.hidden = false;
}

/* =========================================================
   COR
========================================================= */

function ehBranca(peca) {

    return (
        peca !== null &&
        peca === peca.toUpperCase()
    );
}


function ehPreta(peca) {

    return (
        peca !== null &&
        peca === peca.toLowerCase()
    );
}


/* =========================================================
   COPIAR TABULEIRO
========================================================= */

function copiarBoard(board) {

    return board.map(
        linha => [...linha]
    );
}


/* =========================================================
   MOVIMENTOS PSEUDO-LEGAIS
========================================================= */

function movimentosPseudo(
    linha,
    coluna,
    board,
    contexto = null
) {

    const direitosRoque = contexto?.roque || roque;
    const alvoEnPassant = contexto?.enPassant || enPassant;

    const peca = board[linha][coluna];

    if(!peca) return [];

    const resultado = [];

    const tipo = peca.toLowerCase();

    const branca = ehBranca(peca);


    function adicionar(l,c) {

        if(
            l < 0 ||
            l > 7 ||
            c < 0 ||
            c > 7
        ) {
            return false;
        }

        const destino = board[l][c];

        if(destino && destino.toLowerCase() === "k") return false;

        if(!destino) {

            resultado.push({
                linha: l,
                coluna: c
            });

            return true;
        }

        if(
            ehBranca(destino) !== branca
        ) {

            resultado.push({
                linha: l,
                coluna: c
            });
        }

        return false;
    }


    /* =====================================================
       PEÃO
    ===================================================== */

    if(tipo === "p") {

        const direcao =
            branca ? -1 : 1;

        const inicial =
            branca ? 6 : 1;

        const proximaLinha =
            linha + direcao;


        if(
            proximaLinha >= 0 &&
            proximaLinha <= 7 &&
            !board[proximaLinha][coluna]
        ) {

            resultado.push({
                linha: proximaLinha,
                coluna
            });


            if(
                linha === inicial &&
                !board[
                    linha + 2 * direcao
                ][coluna]
            ) {

                resultado.push({
                    linha:
                        linha + 2 * direcao,

                    coluna,

                    duploPeao: true
                });
            }
        }


        /* CAPTURAS */

        for(const dc of [-1,1]) {

            const l =
                linha + direcao;

            const c =
                coluna + dc;

            if(
                l < 0 ||
                l > 7 ||
                c < 0 ||
                c > 7
            ) continue;

            const destino =
                board[l][c];


            if(
                destino &&
                destino.toLowerCase() !== "k" &&
                ehBranca(destino) !== branca
            ) {

                resultado.push({
                    linha: l,
                    coluna: c
                });
            }


            /* EN PASSANT */

            if(
                alvoEnPassant &&
                alvoEnPassant.linha === l &&
                alvoEnPassant.coluna === c
            ) {

                resultado.push({
                    linha: l,
                    coluna: c,

                    enPassant: true
                });
            }
        }
    }


    /* =====================================================
       CAVALO
    ===================================================== */

    if(tipo === "n") {

        const saltos = [
            [-2,-1],
            [-2,1],
            [-1,-2],
            [-1,2],
            [1,-2],
            [1,2],
            [2,-1],
            [2,1]
        ];

        for(const [dl,dc] of saltos) {

            adicionar(
                linha + dl,
                coluna + dc
            );
        }
    }


    /* =====================================================
       BISPO
    ===================================================== */

    if(
        tipo === "b" ||
        tipo === "q"
    ) {

        const diagonais = [
            [-1,-1],
            [-1,1],
            [1,-1],
            [1,1]
        ];

        for(const [dl,dc] of diagonais) {

            let l = linha + dl;
            let c = coluna + dc;

            while(
                adicionar(l,c)
            ) {

                l += dl;
                c += dc;
            }
        }
    }


    /* =====================================================
       TORRE
    ===================================================== */

    if(
        tipo === "r" ||
        tipo === "q"
    ) {

        const direcoes = [
            [-1,0],
            [1,0],
            [0,-1],
            [0,1]
        ];

        for(const [dl,dc] of direcoes) {

            let l = linha + dl;
            let c = coluna + dc;

            while(
                adicionar(l,c)
            ) {

                l += dl;
                c += dc;
            }
        }
    }


    /* =====================================================
       REI
    ===================================================== */

    if(tipo === "k") {

        for(let dl = -1; dl <= 1; dl++) {

            for(let dc = -1; dc <= 1; dc++) {

                if(
                    dl !== 0 ||
                    dc !== 0
                ) {

                    adicionar(
                        linha + dl,
                        coluna + dc
                    );
                }
            }
        }


        /* ROQUE BRANCO */

        if(
            branca &&
            linha === 7 &&
            coluna === 4
        ) {

            if(
                direitosRoque.brancoRei &&
                direitosRoque.brancoTorreH &&

                board[7][7] === "R" &&

                !board[7][5] &&
                !board[7][6] &&

                !casaAtacada(
                    7,4,
                    "pretas",
                    board
                ) &&

                !casaAtacada(
                    7,5,
                    "pretas",
                    board
                ) &&

                !casaAtacada(
                    7,6,
                    "pretas",
                    board
                )
            ) {

                resultado.push({
                    linha: 7,
                    coluna: 6,

                    roque: "brancoH"
                });
            }


            if(
                direitosRoque.brancoRei &&
                direitosRoque.brancoTorreA &&

                board[7][0] === "R" &&

                !board[7][1] &&
                !board[7][2] &&
                !board[7][3] &&

                !casaAtacada(
                    7,4,
                    "pretas",
                    board
                ) &&

                !casaAtacada(
                    7,3,
                    "pretas",
                    board
                ) &&

                !casaAtacada(
                    7,2,
                    "pretas",
                    board
                )
            ) {

                resultado.push({
                    linha: 7,
                    coluna: 2,

                    roque: "brancoA"
                });
            }
        }


        /* ROQUE PRETO */

        if(
            !branca &&
            linha === 0 &&
            coluna === 4
        ) {

            if(
                direitosRoque.pretoRei &&
                direitosRoque.pretoTorreH &&

                board[0][7] === "r" &&

                !board[0][5] &&
                !board[0][6] &&

                !casaAtacada(
                    0,4,
                    "brancas",
                    board
                ) &&

                !casaAtacada(
                    0,5,
                    "brancas",
                    board
                ) &&

                !casaAtacada(
                    0,6,
                    "brancas",
                    board
                )
            ) {

                resultado.push({
                    linha: 0,
                    coluna: 6,

                    roque: "pretoH"
                });
            }


            if(
                direitosRoque.pretoRei &&
                direitosRoque.pretoTorreA &&

                board[0][0] === "r" &&

                !board[0][1] &&
                !board[0][2] &&
                !board[0][3] &&

                !casaAtacada(
                    0,4,
                    "brancas",
                    board
                ) &&

                !casaAtacada(
                    0,3,
                    "brancas",
                    board
                ) &&

                !casaAtacada(
                    0,2,
                    "brancas",
                    board
                )
            ) {

                resultado.push({
                    linha: 0,
                    coluna: 2,

                    roque: "pretoA"
                });
            }
        }
    }

    return resultado;
}


/* =========================================================
   CASA ATACADA
========================================================= */

function casaAtacada(
    linha,
    coluna,
    por,
    board
) {

    for(let l = 0; l < 8; l++) {

        for(let c = 0; c < 8; c++) {

            const peca =
                board[l][c];

            if(!peca) continue;


            if(
                por === "brancas" &&
                !ehBranca(peca)
            ) continue;

            if(
                por === "pretas" &&
                !ehPreta(peca)
            ) continue;


            const tipo =
                peca.toLowerCase();


            /* PEÃO */

            if(tipo === "p") {

                const direcao =
                    ehBranca(peca)
                    ? -1
                    : 1;

                if(
                    l + direcao === linha &&
                    (
                        c - 1 === coluna ||
                        c + 1 === coluna
                    )
                ) {

                    return true;
                }
            }


            /* CAVALO */

            if(tipo === "n") {

                const dl =
                    Math.abs(l - linha);

                const dc =
                    Math.abs(c - coluna);

                if(
                    (
                        dl === 2 &&
                        dc === 1
                    ) ||
                    (
                        dl === 1 &&
                        dc === 2
                    )
                ) {

                    return true;
                }
            }


            /* REI */

            if(tipo === "k") {

                if(
                    Math.max(
                        Math.abs(l-linha),
                        Math.abs(c-coluna)
                    ) === 1
                ) {

                    return true;
                }
            }


            /* BISPO / TORRE / DAMA */

            if(
                tipo === "b" ||
                tipo === "r" ||
                tipo === "q"
            ) {

                const dl =
                    linha - l;

                const dc =
                    coluna - c;

                let valido = false;


                if(tipo === "b") {

                    valido =
                        Math.abs(dl) ===
                        Math.abs(dc);
                }


                if(tipo === "r") {

                    valido =
                        dl === 0 ||
                        dc === 0;
                }


                if(tipo === "q") {

                    valido =
                        dl === 0 ||
                        dc === 0 ||
                        Math.abs(dl) ===
                        Math.abs(dc);
                }


                if(!valido) continue;


                const passoL =
                    Math.sign(dl);

                const passoC =
                    Math.sign(dc);


                let nl =
                    l + passoL;

                let nc =
                    c + passoC;

                let bloqueado = false;


                while(
                    nl !== linha ||
                    nc !== coluna
                ) {

                    if(board[nl][nc]) {

                        bloqueado = true;

                        break;
                    }

                    nl += passoL;
                    nc += passoC;
                }


                if(!bloqueado) {

                    return true;
                }
            }
        }
    }

    return false;
}


/* =========================================================
   ENCONTRAR REI
========================================================= */

function encontrarRei(
    board,
    branca
) {

    const rei =
        branca ? "K" : "k";

    for(let l = 0; l < 8; l++) {

        for(let c = 0; c < 8; c++) {

            if(board[l][c] === rei) {

                return {
                    linha: l,
                    coluna: c
                };
            }
        }
    }

    return null;
}


/* =========================================================
   XEQUE
========================================================= */

function emXeque(
    board,
    branca
) {

    const rei =
        encontrarRei(
            board,
            branca
        );

    if(!rei) return true;

    return casaAtacada(
        rei.linha,
        rei.coluna,
        branca
            ? "pretas"
            : "brancas",
        board
    );
}


/* =========================================================
   APLICAR MOVIMENTO
========================================================= */

function aplicarMovimento(
    board,
    origem,
    destino
) {

    const novo =
        copiarBoard(board);

    const peca =
        novo[
            origem.linha
        ][
            origem.coluna
        ];


    novo[
        destino.linha
    ][
        destino.coluna
    ] = peca;


    novo[
        origem.linha
    ][
        origem.coluna
    ] = null;


    /* EN PASSANT */

    if(destino.enPassant) {

        const direcao =
            ehBranca(peca)
            ? 1
            : -1;

        novo[
            destino.linha + direcao
        ][
            destino.coluna
        ] = null;
    }


    /* ROQUE */

    if(destino.roque === "brancoH") {

        novo[7][5] = novo[7][7];

        novo[7][7] = null;
    }


    if(destino.roque === "brancoA") {

        novo[7][3] = novo[7][0];

        novo[7][0] = null;
    }


    if(destino.roque === "pretoH") {

        novo[0][5] = novo[0][7];

        novo[0][7] = null;
    }


    if(destino.roque === "pretoA") {

        novo[0][3] = novo[0][0];

        novo[0][0] = null;
    }


    /* PROMOÇÃO */

    if(
        peca === "P" &&
        destino.linha === 0
    ) {

        novo[
            destino.linha
        ][
            destino.coluna
        ] = destino.promocao || "Q";
    }


    if(
        peca === "p" &&
        destino.linha === 7
    ) {

        novo[
            destino.linha
        ][
            destino.coluna
        ] = destino.promocao ? destino.promocao.toLowerCase() : "q";
    }


    return novo;
}


/* =========================================================
   MOVIMENTOS LEGAIS
========================================================= */

function movimentosLegais(
    linha,
    coluna,
    board,
    branca,
    contexto = null
) {

    const peca =
        board[linha][coluna];

    if(!peca) return [];

    const pseudo =
        movimentosPseudo(
            linha,
            coluna,
            board,
            contexto
        );

    const legais = [];


    for(const movimento of pseudo) {
        if(board[movimento.linha][movimento.coluna]?.toLowerCase() === "k") continue;

        const novo =
            aplicarMovimento(
                board,
                {
                    linha,
                    coluna
                },
                movimento
            );


        if(
            !emXeque(
                novo,
                branca
            )
        ) {

            legais.push(movimento);
        }
    }


    return legais;
}


/* =========================================================
   TODOS OS MOVIMENTOS
========================================================= */

function todosMovimentos(
    board,
    branca,
    contexto = null
) {

    const resultado = [];


    for(let l = 0; l < 8; l++) {

        for(let c = 0; c < 8; c++) {

            const peca =
                board[l][c];

            if(!peca) continue;

            if(
                ehBranca(peca) !== branca
            ) continue;


            const movimentos =
                movimentosLegais(
                    l,
                    c,
                    board,
                    branca,
                    contexto
                );


            for(const destino of movimentos) {

                resultado.push({

                    origem: {
                        linha: l,
                        coluna: c
                    },

                    destino
                });
            }
        }
    }


    return resultado;
}


/* =========================================================
   ATUALIZAR ROQUE
========================================================= */

function atualizarRoque(
    peca,
    l1,
    c1,
    l2,
    c2,
    direitos = roque
) {

    if(peca === "K") {

        direitos.brancoRei = false;
    }


    if(peca === "k") {

        direitos.pretoRei = false;
    }


    if(peca === "R") {

        if(
            l1 === 7 &&
            c1 === 0
        ) {
            direitos.brancoTorreA = false;
        }

        if(
            l1 === 7 &&
            c1 === 7
        ) {
            direitos.brancoTorreH = false;
        }
    }


    if(peca === "r") {

        if(
            l1 === 0 &&
            c1 === 0
        ) {
            direitos.pretoTorreA = false;
        }

        if(
            l1 === 0 &&
            c1 === 7
        ) {
            direitos.pretoTorreH = false;
        }
    }


    /* TORRES CAPTURADAS */

    if(
        l2 === 7 &&
        c2 === 0
    ) {
        direitos.brancoTorreA = false;
    }


    if(
        l2 === 7 &&
        c2 === 7
    ) {
        direitos.brancoTorreH = false;
    }


    if(
        l2 === 0 &&
        c2 === 0
    ) {
        direitos.pretoTorreA = false;
    }


    if(
        l2 === 0 &&
        c2 === 7
    ) {
        direitos.pretoTorreH = false;
    }
}


/* =========================================================
   EN PASSANT
========================================================= */

function atualizarEnPassant(
    peca,
    l1,
    c1,
    l2,
    c2
) {

    enPassant = null;


    if(
        peca &&
        peca.toLowerCase() === "p" &&
        Math.abs(l2 - l1) === 2
    ) {

        enPassant = {

            linha:
                (l1 + l2) / 2,

            coluna: c1
        };
    }
}


/* =========================================================
   EXECUTAR JOGADA HUMANA
========================================================= */

function executarJogada(
    l1,
    c1,
    l2,
    c2,
    movimento
) {

    const peca =
        tabuleiro[l1][c1];

    const capturada =
        tabuleiro[l2][c2];


    atualizarEnPassant(
        peca,
        l1,
        c1,
        l2,
        c2
    );


    tabuleiro =
        aplicarMovimento(
            tabuleiro,
            {
                linha: l1,
                coluna: c1
            },
            movimento
        );


    atualizarRoque(
        peca,
        l1,
        c1,
        l2,
        c2
    );


    lastMoveHTML.textContent = `Última jogada do computador: ${nomePeca(peca)} de ${casaNome(l1, c1)} para ${casaNome(l2, c2)}.`;

    adicionarHistorico(
        peca,
        l1,
        c1,
        l2,
        c2,
        capturada,
        movimento,
        false
    );
}


function capturarEstado() {
    return {
        tabuleiro: copiarBoard(tabuleiro),
        roque: {...roque},
        enPassant: enPassant ? {...enPassant} : null,
        historico: [...historico],
        vez,
        ultimoMovimento: ultimoMovimento ? {origem: {...ultimoMovimento.origem}, destino: {...ultimoMovimento.destino}} : null
    };
}

function restaurarEstado(estado) {
    tabuleiro = copiarBoard(estado.tabuleiro);
    roque = {...estado.roque};
    enPassant = estado.enPassant ? {...estado.enPassant} : null;
    historico = [...estado.historico];
    vez = estado.vez || "brancas";
    ultimoMovimento = estado.ultimoMovimento;
    jogoAcabou = false;
    selecionada = null;
    movimentosPossiveis = [];
    atualizarHistorico();
    atualizarModoInterface();
    atualizarStatus();
    desenhar();
}

function atualizarCapturas() {
    const contagemInicial = {P:8,N:2,B:2,R:2,Q:1,p:8,n:2,b:2,r:2,q:1};
    const noTabuleiro = {};
    for(const linha of tabuleiro) for(const peca of linha) if(peca) noTabuleiro[peca] = (noTabuleiro[peca] || 0) + 1;
    const icones = {P:"♙",N:"♘",B:"♗",R:"♖",Q:"♕",p:"♟",n:"♞",b:"♝",r:"♜",q:"♛"};
    const capturados = (tipos) => tipos.flatMap(tipo => Array(Math.max(0, (contagemInicial[tipo] || 0) - (noTabuleiro[tipo] || 0))).fill(icones[tipo])).join("");
    playerCapturedHTML.textContent = capturados(["p","n","b","r","q"]);
    computerCapturedHTML.textContent = capturados(["P","N","B","R","Q"]);
}

/* =========================================================
   HISTÓRICO
========================================================= */

function adicionarHistorico(
    peca,
    l1,
    c1,
    l2,
    c2,
    capturada,
    movimento,
    computador
) {

    let texto = "";


    if(computador) {

        texto += "Computador: ";
    }


    texto +=
        nomePeca(peca) +
        " " +
        casaNome(l1,c1) +
        "-" +
        casaNome(l2,c2);


    if(capturada) {

        texto +=
            " x " +
            nomePeca(capturada);
    }


    if(movimento.enPassant) {

        texto +=
            " x Peão (en passant)";
    }


    if(movimento.roque) {

        texto +=
            " (roque)";
    }


    if(
        (
            peca === "P" &&
            l2 === 0
        ) ||
        (
            peca === "p" &&
            l2 === 7
        )
    ) {

        texto +=
            " = Dama";
    }


    historico.push(texto);

    atualizarHistorico();
}


/* =========================================================
   HISTÓRICO VISUAL
========================================================= */

function atualizarHistorico() {
    movimentosHTML.innerHTML = "";
    moveCountHTML.textContent = historico.length;
    if(!historico.length) {
        movimentosHTML.innerHTML = '<div class="empty-moves">As jogadas aparecerão aqui.</div>';
        return;
    }
    for(let i = 0; i < historico.length; i += 2) {
        const row = document.createElement("div");
        row.className = "move-row";
        row.innerHTML = `<span class="move-number">${Math.floor(i / 2) + 1}.</span><span class="${i === historico.length - 1 ? "current" : ""}">${historico[i].replace(/^Computador: /, "")}</span><span class="${i + 1 === historico.length ? "current" : ""}">${historico[i + 1] ? historico[i + 1].replace(/^Computador: /, "") : ""}</span>`;
        movimentosHTML.appendChild(row);
    }
    movimentosHTML.parentElement.scrollTop = movimentosHTML.parentElement.scrollHeight;
}

/* =========================================================
   NOME DAS CASAS
========================================================= */

function casaNome(
    linha,
    coluna
) {

    const letras =
        "abcdefgh";

    return (
        letras[coluna] +
        (8 - linha)
    );
}


/* =========================================================
   NOME DAS PEÇAS
========================================================= */

function nomePeca(peca) {

    const nomes = {

        P: "Peão",
        N: "Cavalo",
        B: "Bispo",
        R: "Torre",
        Q: "Dama",
        K: "Rei",

        p: "Peão",
        n: "Cavalo",
        b: "Bispo",
        r: "Torre",
        q: "Dama",
        k: "Rei"
    };

    return nomes[peca];
}


/* =========================================================
   ORDENAÇÃO DE MOVIMENTOS
========================================================= */

function ordenarMovimentos(
    movimentos,
    board
) {

    return movimentos.sort(
        (a,b) => {

            return valorMovimento(
                b,
                board
            ) -
            valorMovimento(
                a,
                board
            );
        }
    );
}


/* =========================================================
   VALOR DO MOVIMENTO
========================================================= */

function valorMovimento(
    movimento,
    board
) {

    let valor = 0;


    const peca =
        board[
            movimento.origem.linha
        ][
            movimento.origem.coluna
        ];


    const capturada =
        board[
            movimento.destino.linha
        ][
            movimento.destino.coluna
        ];


    /* CAPTURA */

    if(capturada) {

        valor +=
            10 * valores[
                capturada.toLowerCase()
            ] -
            valores[
                peca.toLowerCase()
            ];
    }


    /* PROMOÇÃO */

    if(
        peca.toLowerCase() === "p" &&
        (
            movimento.destino.linha === 0 ||
            movimento.destino.linha === 7
        )
    ) {

        valor += 900;
    }


    /* XEQUE */

    const novo =
        aplicarMovimento(
            board,
            movimento.origem,
            movimento.destino
        );


    if(
        emXeque(
            novo,
            !ehBranca(peca)
        )
    ) {

        valor += 500;
    }


    return valor;
}


/* =========================================================
   AVALIAÇÃO DA POSIÇÃO
========================================================= */

// Bônus posicionais vistos do lado das brancas. Para as pretas, as linhas
// são espelhadas, evitando que a IA dependa de sequências pré-programadas.
const tabelasPosicao = {
    p: [
        [0,0,0,0,0,0,0,0], [8,10,10,-4,-4,10,10,8],
        [5,5,8,14,14,8,5,5], [2,2,5,12,12,5,2,2],
        [0,0,0,10,10,0,0,0], [3,-2,-4,0,0,-4,-2,3],
        [3,4,4,-8,-8,4,4,3], [0,0,0,0,0,0,0,0]
    ],
    n: [
        [-50,-35,-25,-25,-25,-25,-35,-50], [-30,-12,0,4,4,0,-12,-30],
        [-15,4,12,16,16,12,4,-15], [-10,6,16,20,20,16,6,-10],
        [-10,2,14,18,18,14,2,-10], [-15,0,8,12,12,8,0,-15],
        [-30,-12,0,2,2,0,-12,-30], [-50,-35,-25,-25,-25,-25,-35,-50]
    ],
    b: [
        [-20,-10,-10,-10,-10,-10,-10,-20], [-8,4,0,8,8,0,4,-8],
        [-6,6,8,10,10,8,6,-6], [-4,2,10,12,12,10,2,-4],
        [-4,2,10,12,12,10,2,-4], [-6,6,8,10,10,8,6,-6],
        [-8,4,0,8,8,0,4,-8], [-20,-10,-10,-10,-10,-10,-10,-20]
    ],
    r: [
        [0,0,4,7,7,4,0,0], [-5,0,0,0,0,0,0,-5],
        [-5,0,0,0,0,0,0,-5], [-5,0,0,0,0,0,0,-5],
        [-5,0,0,0,0,0,0,-5], [-5,0,0,0,0,0,0,-5],
        [5,10,10,10,10,10,10,5], [0,0,4,7,7,4,0,0]
    ],
    q: [
        [-15,-8,-5,-3,-3,-5,-8,-15], [-8,0,4,0,0,4,0,-8],
        [-5,4,6,6,6,6,4,-5], [-3,0,6,8,8,6,0,-3],
        [0,0,6,8,8,6,0,0], [-5,4,6,6,6,6,4,-5],
        [-8,0,4,0,0,4,0,-8], [-15,-8,-5,-3,-3,-5,-8,-15]
    ],
    k: [
        [-30,-40,-40,-50,-50,-40,-40,-30], [-30,-40,-40,-50,-50,-40,-40,-30],
        [-20,-30,-30,-40,-40,-30,-30,-20], [-10,-20,-20,-30,-30,-20,-20,-10],
        [10,8,0,-10,-10,0,8,10], [15,15,5,0,0,5,15,15],
        [25,25,15,5,5,15,25,25], [20,30,15,0,0,15,30,20]
    ]
};

function valorPosicional(peca, linha, coluna) {
    const tipo = peca.toLowerCase();
    const tabela = tabelasPosicao[tipo];
    if(!tabela) return 0;
    const linhaVista = ehBranca(peca) ? linha : 7 - linha;
    const valor = tabela[linhaVista][coluna];
    return ehBranca(peca) ? -valor : valor;
}

function avaliarEstruturaPeoes(board) {
    let valor = 0;
    for(const branca of [true, false]) {
        const arquivos = Array(8).fill(0);
        for(let l = 0; l < 8; l++) for(let c = 0; c < 8; c++) {
            const peca = board[l][c];
            if(peca && peca.toLowerCase() === "p" && ehBranca(peca) === branca) arquivos[c]++;
        }
        for(const quantidade of arquivos) if(quantidade > 1) valor += (branca ? -1 : 1) * (quantidade - 1) * 14;
        for(let c = 0; c < 8; c++) if(arquivos[c] && !arquivos[c - 1] && !arquivos[c + 1]) valor += branca ? -10 : 10;
    }
    return valor;
}

function avaliar(board, avaliacaoRapida = false) {
    let pontuacao = 0;
    let bisposBrancos = 0;
    let bisposPretos = 0;

    for(let l = 0; l < 8; l++) {
        for(let c = 0; c < 8; c++) {
            const peca = board[l][c];
            if(!peca) continue;
            const tipo = peca.toLowerCase();
            const valor = valores[tipo] + valorPosicional(peca, l, c);
            pontuacao += ehPreta(peca) ? valor : -valor;
            if(tipo === "b") ehBranca(peca) ? bisposBrancos++ : bisposPretos++;
        }
    }

    if(bisposPretos >= 2) pontuacao += 28;
    if(bisposBrancos >= 2) pontuacao -= 28;

    if(!avaliacaoRapida) {
        const movimentosPretos = todosMovimentos(board, false).length;
        const movimentosBrancos = todosMovimentos(board, true).length;
        pontuacao += (movimentosPretos - movimentosBrancos) * 4;
    }
    pontuacao += avaliarSegurancaRei(board, false) - avaliarSegurancaRei(board, true);
    pontuacao += avaliarDesenvolvimento(board);
    pontuacao += avaliarEstruturaPeoes(board);
    return -pontuacao;
}


/* =========================================================
   SEGURANÇA DO REI
========================================================= */

function avaliarSegurancaRei(
    board,
    branca
) {

    const rei =
        encontrarRei(
            board,
            branca
        );

    if(!rei) return -10000;


    let valor = 0;


    if(
        casaAtacada(
            rei.linha,
            rei.coluna,
            branca
                ? "pretas"
                : "brancas",
            board
        )
    ) {

        valor -= 250;
    }


    /* PEÕES AO REDOR DO REI */

    const direcoes = [
        [-1,-1],
        [-1,0],
        [-1,1],
        [0,-1],
        [0,1],
        [1,-1],
        [1,0],
        [1,1]
    ];


    for(
        const [dl,dc]
        of direcoes
    ) {

        const l =
            rei.linha + dl;

        const c =
            rei.coluna + dc;


        if(
            l >= 0 &&
            l < 8 &&
            c >= 0 &&
            c < 8
        ) {

            const peca =
                board[l][c];


            if(
                peca &&
                peca.toLowerCase() === "p" &&
                ehBranca(peca) === branca
            ) {

                valor += 12;
            }
        }
    }


    return valor;
}


/* =========================================================
   DESENVOLVIMENTO
========================================================= */

function avaliarDesenvolvimento(
    board
) {

    let valor = 0;


    /* Cavalo e bispo desenvolvidos */

    if(board[0][1] !== "n")
        valor += 15;

    if(board[0][2] !== "b")
        valor += 15;

    if(board[0][5] !== "b")
        valor += 15;

    if(board[0][6] !== "n")
        valor += 15;


    if(board[7][1] !== "N")
        valor -= 15;

    if(board[7][2] !== "B")
        valor -= 15;

    if(board[7][5] !== "B")
        valor -= 15;

    if(board[7][6] !== "N")
        valor -= 15;


    return valor;
}


/* =========================================================
   MINIMAX + ALPHA BETA
========================================================= */

function estadoBuscaInicial() {
    return {
        board: copiarBoard(tabuleiro),
        roque: {...roque},
        enPassant: enPassant ? {...enPassant} : null
    };
}

function atualizarEnPassantBusca(peca, origem, destino) {
    if(peca && peca.toLowerCase() === "p" && Math.abs(destino.linha - origem.linha) === 2) {
        return { linha: (origem.linha + destino.linha) / 2, coluna: origem.coluna };
    }
    return null;
}

function aplicarMovimentoBusca(estado, movimento) {
    const peca = estado.board[movimento.origem.linha][movimento.origem.coluna];
    const board = aplicarMovimento(estado.board, movimento.origem, movimento.destino);
    const direitos = {...estado.roque};
    atualizarRoque(peca, movimento.origem.linha, movimento.origem.coluna, movimento.destino.linha, movimento.destino.coluna, direitos);
    return {
        board,
        roque: direitos,
        enPassant: atualizarEnPassantBusca(peca, movimento.origem, movimento.destino)
    };
}

function chavePosicao(estado, profundidade, maximizando) {
    const boardKey = estado.board.map(linha => linha.map(peca => peca || ".").join("")).join("/");
    const roqueKey = Object.entries(estado.roque).map(([chave, valor]) => `${chave[0]}${valor ? 1 : 0}`).join("");
    const epKey = estado.enPassant ? `${estado.enPassant.linha},${estado.enPassant.coluna}` : "-";
    return `${boardKey}|${roqueKey}|${epKey}|${profundidade}|${maximizando ? "w" : "b"}`;
}

function expandirPromocoes(movimentos, board) {
    const resultado = [];
    for(const movimento of movimentos) {
        const peca = board[movimento.origem.linha][movimento.origem.coluna];
        const chegaAoFim = peca && peca.toLowerCase() === "p" && (movimento.destino.linha === 0 || movimento.destino.linha === 7);
        if(!chegaAoFim) {
            resultado.push(movimento);
            continue;
        }
        const tipos = ehBranca(peca) ? ["Q", "R", "B", "N"] : ["q", "r", "b", "n"];
        for(const promocao of tipos) resultado.push({...movimento, destino: {...movimento.destino, promocao}});
    }
    return resultado;
}

function movimentosBusca(estado, branca) {
    return expandirPromocoes(todosMovimentos(estado.board, branca, estado), estado.board);
}

function movimentoTatico(movimento, board) {
    const destino = board[movimento.destino.linha][movimento.destino.coluna];
    const peca = board[movimento.origem.linha][movimento.origem.coluna];
    const promocao = peca && peca.toLowerCase() === "p" && (movimento.destino.linha === 0 || movimento.destino.linha === 7);
    return Boolean(destino || movimento.destino.enPassant || promocao);
}

function buscaQuiescente(estado, alpha, beta, maximizando, extensao = 2) {
    const estatico = avaliar(estado.board, true);
    if(extensao === 0) return estatico;
    if(maximizando && estatico >= beta) return estatico;
    if(!maximizando && estatico <= alpha) return estatico;
    if(maximizando) alpha = Math.max(alpha, estatico);
    else beta = Math.min(beta, estatico);

    const movimentos = movimentosBusca(estado, maximizando).filter(m => movimentoTatico(m, estado.board));
    ordenarMovimentos(movimentos, estado.board);
    for(const movimento of movimentos) {
        const valor = buscaQuiescente(aplicarMovimentoBusca(estado, movimento), alpha, beta, !maximizando, extensao - 1);
        if(maximizando) { alpha = Math.max(alpha, valor); if(alpha >= beta) break; }
        else { beta = Math.min(beta, valor); if(beta <= alpha) break; }
    }
    return maximizando ? alpha : beta;
}

function minimax(estado, profundidade, alpha, beta, maximizando) {
    const chave = chavePosicao(estado, profundidade, maximizando);
    const salvo = cacheIA.get(chave);
    if(salvo !== undefined) return salvo;

    const movimentos = movimentosBusca(estado, maximizando);
    if(movimentos.length === 0) {
        if(emXeque(estado.board, maximizando)) return maximizando ? -1000000 - profundidade : 1000000 + profundidade;
        return 0;
    }
    if(profundidade === 0) return buscaQuiescente(estado, alpha, beta, maximizando);

    ordenarMovimentos(movimentos, estado.board);
    const alphaInicial = alpha;
    const betaInicial = beta;
    let melhor = maximizando ? -Infinity : Infinity;
    let cortou = false;
    for(const movimento of movimentos) {
        const valor = minimax(aplicarMovimentoBusca(estado, movimento), profundidade - 1, alpha, beta, !maximizando);
        if(maximizando) {
            melhor = Math.max(melhor, valor);
            alpha = Math.max(alpha, valor);
        } else {
            melhor = Math.min(melhor, valor);
            beta = Math.min(beta, valor);
        }
        if(beta <= alpha) { cortou = true; break; }
    }
    // Nós cortados são limites, não valores exatos; não os reutilizamos como exatos.
    if(!cortou && alpha >= alphaInicial && beta <= betaInicial) cacheIA.set(chave, melhor);
    return melhor;
}

function escolherMelhorMovimento() {
    cacheIA = new Map();
    const estado = estadoBuscaInicial();
    const movimentos = movimentosBusca(estado, false);
    if(movimentos.length === 0) return null;
    ordenarMovimentos(movimentos, estado.board);

    let melhorMovimento = null;
    let melhorValor = Infinity; // score positivo favorece as brancas; o computador preto minimiza.
    for(const movimento of movimentos) {
        const valor = minimax(aplicarMovimentoBusca(estado, movimento), nivel - 1, -Infinity, Infinity, true);
        if(valor < melhorValor) {
            melhorValor = valor;
            melhorMovimento = movimento;
        }
    }
    return melhorMovimento;
}

/* =========================================================
   JOGADA DO COMPUTADOR
========================================================= */

function jogadaComputador() {
    computadorTimer = null;
    if(jogoAcabou || modoJogo !== "computador" || vez !== ladoComputador()) return;


    const movimento =
        escolherMelhorMovimento();


    if(!movimento) {

        verificarEstado();

        return;
    }


    const l1 =
        movimento.origem.linha;

    const c1 =
        movimento.origem.coluna;

    const l2 =
        movimento.destino.linha;

    const c2 =
        movimento.destino.coluna;


    const peca =
        tabuleiro[l1][c1];


    const capturada =
        tabuleiro[l2][c2];


    atualizarEnPassant(
        peca,
        l1,
        c1,
        l2,
        c2
    );


    tabuleiro =
        aplicarMovimento(
            tabuleiro,
            movimento.origem,
            movimento.destino
        );


    atualizarRoque(
        peca,
        l1,
        c1,
        l2,
        c2
    );


    adicionarHistorico(
        peca,
        l1,
        c1,
        l2,
        c2,
        capturada,
        movimento.destino,
        true
    );


    ultimoMovimento = { origem: {...movimento.origem}, destino: {...movimento.destino} };
    vez = corJogador;


    desenhar();

    verificarEstado();


    if(!jogoAcabou) {

        atualizarStatus();
    }
}


/* =========================================================
   VERIFICAR ESTADO
========================================================= */

function verificarEstado() {

    statusHTML.classList.remove("is-thinking");
    statusHTML.setAttribute("aria-busy", "false");

    const branca =
        vez === "brancas";


    const movimentos =
        todosMovimentos(
            tabuleiro,
            branca
        );


    if(movimentos.length === 0) {

        jogoAcabou = true;


        if(
            emXeque(
                tabuleiro,
                branca
            )
        ) {

            if(branca) {
                const jogadorVenceu = modoJogo === "computador" ? corJogador === "pretas" : false;

                statusHTML.querySelector(".status-icon").textContent = "♟";
                statusHTML.querySelector(".status-copy strong").textContent = modoJogo === "computador" ? `Xeque-mate! ${jogadorVenceu ? "Você" : "Computador"} venceu.` : "Xeque-mate! Jogador das pretas venceu.";

            } else {
                const jogadorVenceu = modoJogo === "computador" ? corJogador === "brancas" : false;

                statusHTML.querySelector(".status-icon").textContent = "🏆";
                statusHTML.querySelector(".status-copy strong").textContent = modoJogo === "computador" ? `Xeque-mate! ${jogadorVenceu ? "Você" : "Computador"} venceu.` : "Xeque-mate! Jogador das brancas venceu.";
            }

        } else {

            statusHTML.querySelector(".status-icon").textContent = "🤝";
            statusHTML.querySelector(".status-copy strong").textContent = "Empate por afogamento.";
        }


        return;
    }


    if(
        emXeque(
            tabuleiro,
            branca
        )
    ) {

        statusHTML.querySelector(".status-icon").textContent = "⚠";
        statusHTML.querySelector(".status-copy strong").textContent = modoJogo === "computador"
            ? (branca === (corJogador === "brancas") ? "Você está em xeque!" : "Computador está em xeque!")
            : (branca ? "Jogador das brancas está em xeque!" : "Jogador das pretas está em xeque!");

    } else {

        atualizarStatus();
    }
}


/* =========================================================
   STATUS
========================================================= */

function atualizarStatus() {
    if(jogoAcabou) return;
    const icon = statusHTML.querySelector(".status-icon");
    const copy = statusHTML.querySelector(".status-copy strong");
    const pensando = modoJogo === "computador" && vez !== corJogador;
    statusHTML.classList.toggle("is-thinking", pensando);
    statusHTML.setAttribute("aria-busy", pensando ? "true" : "false");
    icon.textContent = vez === "brancas" ? "♙" : "♟";
    copy.textContent = modoJogo === "computador"
        ? (vez === corJogador ? "Sua vez" : "Computador pensando...")
        : (vez === "brancas" ? "Vez das brancas" : "Vez das pretas");
}

/* =========================================================
   DIFICULDADE
========================================================= */

function trocarDificuldade() {
    if(nivel === 2) { nivel = 3; dificuldadeHTML.textContent = "Força 2 — busca média"; }
    else if(nivel === 3) { nivel = 4; dificuldadeHTML.textContent = "Força 3 — busca profunda"; }
    else { nivel = 2; dificuldadeHTML.textContent = "Força 1 — busca curta"; }
}

/* =========================================================
   REINICIAR
========================================================= */

function atualizarModoInterface() {
    const doisJogadores = modoJogo === "dois";
    const jogadorBrancas = doisJogadores || corJogador === "brancas";
    modeHTML.textContent = doisJogadores ? "Dois jogadores" : "Contra o computador";
    modeButtonLabelHTML.textContent = doisJogadores ? "Computador" : "2 jogadores";
    modeButton.setAttribute("aria-label", doisJogadores ? "Voltar para jogar contra o computador" : "Ativar modo para dois jogadores");
    topbarModeHTML.textContent = doisJogadores ? "OFFLINE · 2 JOGADORES" : "OFFLINE · SEU TURNO";
    playerColorHTML.textContent = corJogador === "brancas" ? "Brancas" : "Pretas";
    colorButton.disabled = doisJogadores;
    whitePlayerHTML.textContent = doisJogadores ? "Jogador 1" : (jogadorBrancas ? "Você" : "Computador");
    blackPlayerHTML.textContent = doisJogadores ? "Jogador 2" : (jogadorBrancas ? "Computador" : "Você");
}

function alternarModo() {
    modoJogo = modoJogo === "computador" ? "dois" : "computador";
    atualizarModoInterface();
    reiniciar();
}

function alternarCor() {
    if(modoJogo !== "computador") return;
    corJogador = corJogador === "brancas" ? "pretas" : "brancas";
    atualizarModoInterface();
    reiniciar();
}

function reiniciar() {
    if(computadorTimer) clearTimeout(computadorTimer);
    promotionModal.hidden = true;
    movimentoEmPromocao = null;
    origemPendente = null;
    tabuleiro = criarTabuleiro();
    selecionada = null;
    movimentosPossiveis = [];
    vez = "brancas";
    jogoAcabou = false;
    historico = [];
    estadosAnteriores = [];
    ultimoMovimento = null;
    roque = {brancoRei:true, brancoTorreA:true, brancoTorreH:true, pretoRei:true, pretoTorreA:true, pretoTorreH:true};
    enPassant = null;
    cacheIA = new Map();
    atualizarHistorico();
    atualizarStatus();
    desenhar();
    if(modoJogo === "computador" && vez === ladoComputador()) computadorTimer = setTimeout(jogadaComputador, 280);
}

function desfazerJogada() {
    if(computadorTimer) clearTimeout(computadorTimer);
    const estado = estadosAnteriores.pop();
    if(estado) restaurarEstado(estado);
}

function abandonarPartida() {
    if(jogoAcabou || (modoJogo === "computador" && vez !== corJogador)) return;
    jogoAcabou = true;
    statusHTML.querySelector("strong").textContent = modoJogo === "computador"
        ? "Você abandonou a partida"
        : `Jogador das ${vez === "brancas" ? "brancas" : "pretas"} abandonou a partida`;
    statusHTML.querySelector(".status-icon").textContent = "⚑";
    desenhar();
}

function alternarOrientacao() {
    orientacao = orientacao === "brancas" ? "pretas" : "brancas";
    desenhar();
}

newGameButton.addEventListener("click", reiniciar);
undoButton.addEventListener("click", desfazerJogada);
flipBoardButton.addEventListener("click", alternarOrientacao);
resignButton.addEventListener("click", abandonarPartida);
difficultyButton.addEventListener("click", trocarDificuldade);
modeButton.addEventListener("click", alternarModo);
colorButton.addEventListener("click", alternarCor);
promotionModal.addEventListener("click", event => { if(event.target === promotionModal) { promotionModal.hidden = true; movimentoEmPromocao = null; origemPendente = null; estadosAnteriores.pop(); } });

/* =========================================================
   INICIAR
========================================================= */

reiniciar();
