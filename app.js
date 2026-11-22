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
let orientacao = "brancas";
let ultimoMovimento = null;
let estadosAnteriores = [];
let computadorTimer = null;
let movimentoEmPromocao = null;
let origemPendente = null;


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
                span.className = "piece";
                span.textContent = pecas[peca];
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
    undoButton.disabled = estadosAnteriores.length === 0 || vez === "pretas";
}

/* =========================================================
   CLIQUE
========================================================= */

function clicarCasa(linha, coluna) {
    if(jogoAcabou || vez !== "brancas" || movimentoEmPromocao) return;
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
    if(peca && ehBranca(peca)) {
        selecionada = { linha, coluna };
        movimentosPossiveis = movimentosLegais(linha, coluna, tabuleiro, true);
        desenhar();
    }
}

function pecaEhPromovida(peca, linhaDestino) {
    return peca === "P" && linhaDestino === 0;
}

function concluirJogadaHumana(movimento) {
    const origem = origemPendente || selecionada || movimento.origem;
    origemPendente = null;
    const pecaMovida = tabuleiro[origem.linha][origem.coluna];
    executarJogada(origem.linha, origem.coluna, movimento.linha, movimento.coluna, movimento);
    vez = "pretas";
    lastMoveHTML.textContent = `Última jogada: ${nomePeca(pecaMovida)} de ${casaNome(origem.linha, origem.coluna)} para ${casaNome(movimento.linha, movimento.coluna)}.`;
    ultimoMovimento = { origem: {...origem}, destino: {...movimento} };
    desenhar();
    verificarEstado();
    if(!jogoAcabou) {
        atualizarStatus();
        computadorTimer = setTimeout(jogadaComputador, 280);
    }
}

function abrirPromocao(movimento) {
    movimentoEmPromocao = movimento;
    promotionChoices.innerHTML = "";
    for(const tipo of ["Q", "R", "B", "N"]) {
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
    board
) {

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
                enPassant &&
                enPassant.linha === l &&
                enPassant.coluna === c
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
                roque.brancoRei &&
                roque.brancoTorreH &&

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
                roque.brancoRei &&
                roque.brancoTorreA &&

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
                roque.pretoRei &&
                roque.pretoTorreH &&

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
                roque.pretoRei &&
                roque.pretoTorreA &&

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
    branca
) {

    const peca =
        board[linha][coluna];

    if(!peca) return [];

    const pseudo =
        movimentosPseudo(
            linha,
            coluna,
            board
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
    branca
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
                    branca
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
    c2
) {

    if(peca === "K") {

        roque.brancoRei = false;
    }


    if(peca === "k") {

        roque.pretoRei = false;
    }


    if(peca === "R") {

        if(
            l1 === 7 &&
            c1 === 0
        ) {
            roque.brancoTorreA = false;
        }

        if(
            l1 === 7 &&
            c1 === 7
        ) {
            roque.brancoTorreH = false;
        }
    }


    if(peca === "r") {

        if(
            l1 === 0 &&
            c1 === 0
        ) {
            roque.pretoTorreA = false;
        }

        if(
            l1 === 0 &&
            c1 === 7
        ) {
            roque.pretoTorreH = false;
        }
    }


    /* TORRES CAPTURADAS */

    if(
        l2 === 7 &&
        c2 === 0
    ) {
        roque.brancoTorreA = false;
    }


    if(
        l2 === 7 &&
        c2 === 7
    ) {
        roque.brancoTorreH = false;
    }


    if(
        l2 === 0 &&
        c2 === 0
    ) {
        roque.pretoTorreA = false;
    }


    if(
        l2 === 0 &&
        c2 === 7
    ) {
        roque.pretoTorreH = false;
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
        ultimoMovimento: ultimoMovimento ? {origem: {...ultimoMovimento.origem}, destino: {...ultimoMovimento.destino}} : null
    };
}

function restaurarEstado(estado) {
    tabuleiro = copiarBoard(estado.tabuleiro);
    roque = {...estado.roque};
    enPassant = estado.enPassant ? {...estado.enPassant} : null;
    historico = [...estado.historico];
    ultimoMovimento = estado.ultimoMovimento;
    vez = "brancas";
    jogoAcabou = false;
    selecionada = null;
    movimentosPossiveis = [];
    atualizarHistorico();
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

function avaliar(board) {

    let pontuacao = 0;


    /* MATERIAL */

    for(let l = 0; l < 8; l++) {

        for(let c = 0; c < 8; c++) {

            const peca =
                board[l][c];

            if(!peca) continue;


            const tipo =
                peca.toLowerCase();


            let valor =
                valores[tipo];


            /* PEÕES MAIS AVANÇADOS */

            if(tipo === "p") {

                const progresso =
                    ehPreta(peca)
                    ? l
                    : 7 - l;

                valor +=
                    progresso * 8;
            }


            /* CENTRO */

            if(
                (
                    l === 3 ||
                    l === 4
                ) &&
                (
                    c === 3 ||
                    c === 4
                )
            ) {

                valor += 35;
            }


            /* CENTRO PRÓXIMO */

            if(
                l >= 2 &&
                l <= 5 &&
                c >= 2 &&
                c <= 5
            ) {

                valor += 8;
            }


            if(ehPreta(peca)) {

                pontuacao += valor;

            } else {

                pontuacao -= valor;
            }
        }
    }


    /* MOBILIDADE */

    const movimentosPretos =
        todosMovimentos(
            board,
            false
        ).length;


    const movimentosBrancos =
        todosMovimentos(
            board,
            true
        ).length;


    pontuacao +=
        (movimentosPretos -
        movimentosBrancos) * 3;


    /* SEGURANÇA DOS REIS */

    pontuacao +=
        avaliarSegurancaRei(
            board,
            false
        );


    pontuacao -=
        avaliarSegurancaRei(
            board,
            true
        );


    /* DESENVOLVIMENTO */

    pontuacao +=
        avaliarDesenvolvimento(
            board
        );


    return pontuacao;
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

function minimax(
    board,
    profundidade,
    alpha,
    beta,
    maximizando
) {

    const movimentos =
        todosMovimentos(
            board,
            maximizando
        );


    /* XEQUE-MATE / EMPATE */

    if(movimentos.length === 0) {

        if(
            emXeque(
                board,
                maximizando
            )
        ) {

            if(maximizando) {

                return -1000000 -
                    profundidade;

            } else {

                return 1000000 +
                    profundidade;
            }
        }


        return 0;
    }


    if(profundidade === 0) {

        return avaliar(board);
    }


    ordenarMovimentos(
        movimentos,
        board
    );


    if(maximizando) {

        let melhor =
            -Infinity;


        for(
            const movimento
            of movimentos
        ) {

            const novo =
                aplicarMovimento(
                    board,
                    movimento.origem,
                    movimento.destino
                );


            const valor =
                minimax(
                    novo,
                    profundidade - 1,
                    alpha,
                    beta,
                    false
                );


            melhor =
                Math.max(
                    melhor,
                    valor
                );


            alpha =
                Math.max(
                    alpha,
                    valor
                );


            if(beta <= alpha) {
                break;
            }
        }


        return melhor;

    } else {

        let melhor =
            Infinity;


        for(
            const movimento
            of movimentos
        ) {

            const novo =
                aplicarMovimento(
                    board,
                    movimento.origem,
                    movimento.destino
                );


            const valor =
                minimax(
                    novo,
                    profundidade - 1,
                    alpha,
                    beta,
                    true
                );


            melhor =
                Math.min(
                    melhor,
                    valor
                );


            beta =
                Math.min(
                    beta,
                    valor
                );


            if(beta <= alpha) {
                break;
            }
        }


        return melhor;
    }
}


/* =========================================================
   ESCOLHER JOGADA DO COMPUTADOR
========================================================= */

function escolherMelhorMovimento() {

    const movimentos =
        todosMovimentos(
            tabuleiro,
            false
        );


    if(movimentos.length === 0) {
        return null;
    }


    ordenarMovimentos(
        movimentos,
        tabuleiro
    );


    let melhorMovimento = null;

    let melhorValor =
        Infinity;


    for(
        const movimento
        of movimentos
    ) {

        const novo =
            aplicarMovimento(
                tabuleiro,
                movimento.origem,
                movimento.destino
            );


        const valor =
            minimax(
                novo,
                nivel - 1,
                -Infinity,
                Infinity,
                true
            );


        if(
            valor < melhorValor
        ) {

            melhorValor = valor;

            melhorMovimento =
                movimento;
        }
    }


    return melhorMovimento;
}


/* =========================================================
   JOGADA DO COMPUTADOR
========================================================= */

function jogadaComputador() {
    computadorTimer = null;
    if(jogoAcabou) return;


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
    vez = "brancas";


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

                statusHTML.querySelector(".status-icon").textContent = "♟";
                statusHTML.querySelector(".status-copy strong").textContent = "Xeque-mate! Computador venceu.";

            } else {

                statusHTML.querySelector(".status-icon").textContent = "🏆";
                statusHTML.querySelector(".status-copy strong").textContent = "Xeque-mate! Você venceu.";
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
        statusHTML.querySelector(".status-copy strong").textContent = branca ? "Você está em xeque!" : "Computador está em xeque!";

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
    icon.textContent = vez === "brancas" ? "♙" : "♟";
    copy.textContent = vez === "brancas" ? "Sua vez" : "Computador pensando...";
}

/* =========================================================
   DIFICULDADE
========================================================= */

function trocarDificuldade() {
    if(nivel === 2) { nivel = 3; dificuldadeHTML.textContent = "Difícil"; }
    else if(nivel === 3) { nivel = 4; dificuldadeHTML.textContent = "Muito difícil"; }
    else { nivel = 2; dificuldadeHTML.textContent = "Média"; }
}

/* =========================================================
   REINICIAR
========================================================= */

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
    atualizarHistorico();
    atualizarStatus();
    desenhar();
}

function desfazerJogada() {
    if(computadorTimer) clearTimeout(computadorTimer);
    const estado = estadosAnteriores.pop();
    if(estado) restaurarEstado(estado);
}

function abandonarPartida() {
    if(jogoAcabou || vez !== "brancas") return;
    jogoAcabou = true;
    statusHTML.querySelector("strong").textContent = "Você abandonou a partida";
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
promotionModal.addEventListener("click", event => { if(event.target === promotionModal) { promotionModal.hidden = true; movimentoEmPromocao = null; origemPendente = null; estadosAnteriores.pop(); } });

/* =========================================================
   INICIAR
========================================================= */

reiniciar();
