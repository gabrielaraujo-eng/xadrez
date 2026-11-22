const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

class Elemento {
  constructor() {
    this.innerHTML = '';
    this.textContent = '';
    this.hidden = false;
    this.disabled = false;
    this.dataset = {};
    this.parentElement = { scrollTop: 0, scrollHeight: 0 };
    this.classList = { add() {}, remove() {}, toggle() {} };
  }
  addEventListener() {}
  appendChild() {}
  setAttribute() {}
  querySelector() { return new Elemento(); }
}

const elementos = new Map();
const documentFalso = {
  getElementById(id) {
    if (!elementos.has(id)) elementos.set(id, new Elemento());
    return elementos.get(id);
  },
  createElement() { return new Elemento(); }
};

const contexto = {
  document: documentFalso,
  setTimeout() { return 0; },
  clearTimeout() {},
  console,
  Math,
  Infinity
};
vm.createContext(contexto);
const source = fs.readFileSync('app.js', 'utf8');
vm.runInContext(`${source}\nthis.__motor = { movimentosPseudo, movimentosLegais, todosMovimentos, emXeque, criarTabuleiro };`, contexto);
const motor = contexto.__motor;

function vazio() {
  return Array.from({ length: 8 }, () => Array(8).fill(null));
}
function colocar(board, pecas) {
  for (const [linha, coluna, peca] of pecas) board[linha][coluna] = peca;
}
function temDestino(movimentos, linha, coluna) {
  return movimentos.some(m => m.linha === linha && m.coluna === coluna);
}

const inicial = motor.criarTabuleiro();
assert.equal(inicial[7][4], 'K', 'o tabuleiro inicial deve conter o rei branco');
assert.equal(inicial[0][4], 'k', 'o tabuleiro inicial deve conter o rei preto');

const damaDianteDoRei = vazio();
colocar(damaDianteDoRei, [[7, 4, 'K'], [0, 4, 'k'], [1, 4, 'Q']]);
assert.equal(temDestino(motor.movimentosPseudo(1, 4, damaDianteDoRei), 0, 4), false, 'a dama não pode capturar o rei');
assert.equal(temDestino(motor.movimentosLegais(1, 4, damaDianteDoRei, true), 0, 4), false, 'movimentos legais não podem capturar o rei');

const peaoDianteDoRei = vazio();
colocar(peaoDianteDoRei, [[7, 4, 'K'], [0, 4, 'k'], [1, 3, 'P']]);
assert.equal(temDestino(motor.movimentosPseudo(1, 3, peaoDianteDoRei), 0, 4), false, 'um peão não pode capturar o rei');

const mate = vazio();
colocar(mate, [[0, 7, 'k'], [1, 6, 'Q'], [2, 5, 'K']]);
assert.equal(motor.emXeque(mate, false), true, 'o rei preto deve estar em xeque');
assert.equal(motor.todosMovimentos(mate, false).length, 0, 'uma posição de mate não deve ter movimentos legais');

const apenasXeque = vazio();
colocar(apenasXeque, [[0, 7, 'k'], [1, 6, 'Q'], [3, 5, 'K']]);
assert.equal(motor.emXeque(apenasXeque, false), true, 'a posição de teste deve estar em xeque');
assert.ok(motor.todosMovimentos(apenasXeque, false).length > 0, 'uma posição que não é mate deve ter uma saída legal');

console.log('Testes do motor: PASS');
