const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Elemento {
  constructor() { this.innerHTML = ''; this.textContent = ''; this.hidden = false; this.disabled = false; this.dataset = {}; this.parentElement = { scrollTop: 0, scrollHeight: 0 }; this.classList = { add() {}, remove() {}, toggle() {} }; }
  addEventListener() {}
  appendChild() {}
  setAttribute() {}
  querySelector() { return new Elemento(); }
}
const elementos = new Map();
const contexto = {
  document: { getElementById(id) { if (!elementos.has(id)) elementos.set(id, new Elemento()); return elementos.get(id); }, createElement() { return new Elemento(); } },
  setTimeout() { return 0; }, clearTimeout() {}, console, Math, Infinity
};
vm.createContext(contexto);
const source = fs.readFileSync('app.js', 'utf8');
vm.runInContext(`${source}
this.__ia = { vazio: () => Array.from({length: 8}, () => Array(8).fill(null)), criarTabuleiro, avaliar, minimax, todosMovimentos, aplicarMovimento, aplicarMovimentoBusca, expandirPromocoes, chavePosicao, estadoBuscaInicial, escolherMelhorMovimento };
this.__configurarIA = (board, direitos, ep, profundidade) => { tabuleiro = board; roque = {...direitos}; enPassant = ep ? {...ep} : null; nivel = profundidade; cacheIA = new Map(); };`, contexto);
const ia = contexto.__ia;
const configurar = contexto.__configurarIA;
const vazio = () => ia.vazio();
const estado = (board, roque = { brancoRei:false, brancoTorreA:false, brancoTorreH:false, pretoRei:false, pretoTorreA:false, pretoTorreH:false }, enPassant = null) => ({ board, roque, enPassant });
const colocar = (board, pecas) => pecas.forEach(([l, c, p]) => { board[l][c] = p; });

// A função pública usa score positivo para vantagem das brancas.
const reiComDamaBranca = vazio();
colocar(reiComDamaBranca, [[7, 4, 'K'], [0, 4, 'k'], [3, 3, 'Q']]);
const reiComDamaPreta = vazio();
colocar(reiComDamaPreta, [[7, 4, 'K'], [0, 4, 'k'], [3, 3, 'q']]);
assert.ok(ia.avaliar(reiComDamaBranca, true) > 0, 'dama branca deve produzir score positivo');
assert.ok(ia.avaliar(reiComDamaPreta, true) < 0, 'dama preta deve produzir score negativo');

// Mate é sempre preferível a perder material, com o sinal coerente.
const mateDasPretas = vazio();
colocar(mateDasPretas, [[0, 7, 'k'], [1, 6, 'Q'], [2, 5, 'K']]);
const estadoMate = estado(mateDasPretas);
assert.ok(ia.minimax(estadoMate, 1, -Infinity, Infinity, false) > 900000, 'mate das pretas deve ter score terminal positivo para as brancas');

// O computador preto deve encontrar a captura de uma dama branca.
const captura = vazio();
colocar(captura, [[7, 4, 'K'], [0, 4, 'k'], [2, 0, 'r'], [2, 5, 'Q']]);
configurar(captura, { brancoRei:false, brancoTorreA:false, brancoTorreH:false, pretoRei:false, pretoTorreA:false, pretoTorreH:false }, null, 3);
const estadoCaptura = ia.estadoBuscaInicial();
const movimentosPretos = ia.todosMovimentos(captura, false);
const comDamaCapturada = movimentosPretos.find(m => m.destino.linha === 2 && m.destino.coluna === 5);
assert.ok(comDamaCapturada, 'a torre preta deve poder capturar a dama');
const valorCaptura = ia.minimax(ia.aplicarMovimentoBusca(estadoCaptura, comDamaCapturada), 2, -Infinity, Infinity, true);
const semCaptura = movimentosPretos.find(m => !(m.destino.linha === 2 && m.destino.coluna === 5));
const valorOutra = ia.minimax(ia.aplicarMovimentoBusca(estadoCaptura, semCaptura), 2, -Infinity, Infinity, true);
assert.ok(valorCaptura < valorOutra, 'a IA preta deve preferir capturar material branco');
const jogadaEscolhida = ia.escolherMelhorMovimento();
assert.deepEqual([jogadaEscolhida.origem.linha, jogadaEscolhida.origem.coluna, jogadaEscolhida.destino.linha, jogadaEscolhida.destino.coluna], [2, 0, 2, 5], 'a raiz deve escolher a captura da dama');

// Direitos de roque e en passant precisam mudar entre nós da árvore.
const roqueBoard = vazio();
colocar(roqueBoard, [[7, 4, 'K'], [0, 4, 'k'], [0, 7, 'r']]);
const direitos = { brancoRei:false, brancoTorreA:false, brancoTorreH:false, pretoRei:true, pretoTorreA:false, pretoTorreH:true };
const estadoRoque = estado(roqueBoard, direitos);
const moverRei = ia.todosMovimentos(roqueBoard, false, estadoRoque).find(m => m.origem.linha === 0 && m.origem.coluna === 4 && m.destino.coluna === 5);
assert.ok(moverRei, 'o rei preto deve ter um movimento simples disponível');
const depoisDoRei = ia.aplicarMovimentoBusca(estadoRoque, moverRei);
assert.equal(depoisDoRei.roque.pretoRei, false, 'mover o rei deve remover o direito de roque');
assert.notEqual(ia.chavePosicao(estadoRoque, 2, false), ia.chavePosicao({...estadoRoque, roque: {...direitos, pretoRei:false}}, 2, false), 'direitos de roque devem participar da chave');

const epBoard = vazio();
colocar(epBoard, [[7, 4, 'K'], [0, 4, 'k'], [3, 4, 'P'], [3, 3, 'p']]);
const epEstado = estado(epBoard, undefined, { linha: 2, coluna: 3 });
const epMoves = ia.todosMovimentos(epBoard, true, epEstado);
assert.ok(epMoves.some(m => m.destino.enPassant), 'en passant do estado pesquisado deve ser gerado');
const depoisDeUmLance = ia.aplicarMovimentoBusca(epEstado, epMoves.find(m => !m.destino.enPassant));
assert.equal(depoisDeUmLance.enPassant, null, 'en passant deve expirar após um lance diferente');

console.log('Testes da IA: PASS');
