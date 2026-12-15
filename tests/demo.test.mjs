import assert from 'node:assert/strict';
import { test } from 'node:test';
class Element {
    constructor() {
        this.classes = new Set(['hidden']);
        this.classList = {
            add: (...classes) => classes.forEach(name => this.classes.add(name)),
            remove: (...classes) => classes.forEach(name => this.classes.delete(name)),
            contains: name => this.classes.has(name),
            toggle: name => this.classes.has(name) ? this.classes.delete(name) : this.classes.add(name)
        };
        this.listeners = {};
        this.value = '';
    }
    addEventListener(name, fn) { this.listeners[name] = fn; }
    async click() { await this.listeners.click?.({ target: this }); }
}

test('demo: botão de venda atualiza estoque e relatório, sem Firebase', async () => {
    const elements = new Map();
    const el = id => {
        if (!elements.has(id)) elements.set(id, new Element());
        return elements.get(id);
    };
    let ready;
    globalThis.document = {
        getElementById: el, querySelectorAll: () => [],
        documentElement: new Element(), addEventListener: (_name, fn) => { ready = fn; }
    };
    globalThis.window = {};
    globalThis.localStorage = new Map();
    globalThis.localStorage.getItem = key => localStorage.get(key);
    globalThis.localStorage.setItem = (key, val) => localStorage.set(key, val);
    const warn = console.warn;
    console.warn = () => {}; // Expected missing demo configuration, not a network request.
    try {
        await import('../js/app.js');
        const { getState } = await import('../js/state.js');
        ready();
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(getState().isLocalTestMode, true);
        assert.equal(getState().estoque.length, 5);
        el('produto-select').value = 'hamburguer';
        el('quantidade-input').value = '1.5';
        await el('btn-add-carrinho').click();
        assert.equal(getState().carrinho.length, 0);
        el('quantidade-input').value = '12';
        await el('btn-add-carrinho').click();
        await el('btn-add-carrinho').click();
        assert.equal(getState().carrinho[0].quantidade, 12);
        assert.equal(el('modal-title').textContent, 'Estoque Insuficiente');
        await el('carrinho-lista').listeners.click({target: {closest: () => ({dataset: {cartIndex:'0'}})}});
        assert.equal(el('btn-finalizar-venda').disabled, true);
        el('quantidade-input').value = '2';
        await el('btn-add-carrinho').click();
        await el('btn-finalizar-venda').click();
        assert.equal(getState().estoque.find(i => i.id === 'hamburguer').quantidade, 18);
        assert.equal(getState().vendas[0].total, 31);
        assert.match(el('faturamento-total').textContent, /31,00/);
        assert.equal(el('btn-finalizar-venda').disabled, true);
        el('estoque-nome').value = '<b>Produto de teste';
        el('estoque-valor').value = '0.10';
        el('estoque-quantidade').value = '3';
        await el('btn-salvar-produto').click();
        assert.match(el('estoque-lista').innerHTML, /&lt;b&gt;Produto de teste/);
        assert.ok(!el('estoque-lista').innerHTML.includes('<b>'));
        await el('btn-dark-mode').click();
        assert.equal(document.documentElement.classList.contains('dark'), true);
    } finally {
        console.warn = warn;
    }
});
