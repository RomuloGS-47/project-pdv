import { getState, setState, cartTotal, addToCarrinho, removeFromCarrinho, clearCarrinho } from './state.js';
import { dom, showModal, hideModal, showSection, renderCarrinho, renderAll } from './ui.js';
import { initFirebase, listenToEstoque, listenToVendasDiarias, saveProductToFirebase, finalizeSaleInFirebase, getFirebaseTimestamp } from './firebaseService.js';

// --- LÓGICA DE INICIALIZAÇÃO ---
async function initApp() {
    dom.loadingScreen.classList.remove('hidden');
    dom.userIdDisplay.textContent = getState().userId;

    await initFirebase();

    if (getState().isLocalTestMode) {
        dom.testModeBanner.classList.remove('hidden');
        dom.userIdDisplay.textContent = "Usuário Local";
        loadLocalMockData();
    } else {
        dom.userIdDisplay.textContent = getState().userId.substring(0, 8) + "...";
        listenToEstoque();
        listenToVendasDiarias();
    }
    dom.loadingScreen.classList.add('hidden');
}

function loadLocalMockData() {
    const mockEstoque = [
        { id: "hamburguer", nome: "Hambúrguer Clássico", valor: 15.50, quantidade: 20 },
        { id: "x-bacon", nome: "X-Bacon Especial", valor: 18.00, quantidade: 15 },
        { id: "batata-frita", nome: "Batata Frita (Porção)", valor: 12.00, quantidade: 30 },
        { id: "refrigerante", nome: "Refrigerante Lata", valor: 5.00, quantidade: 50 },
        { id: "suco-natural", nome: "Suco Natural 500ml", valor: 8.00, quantidade: 25 }
    ];
    setState({ estoque: mockEstoque, vendas: [] });
    renderAll();
}

const actions = {
    adicionarAoCarrinho: () => {
        const { estoque, finalizando } = getState();
        if (finalizando) return;
        const itemEstoque = estoque.find(i => i.id === dom.produtoSelect.value);
        const quantidade = Number(dom.quantidadeInput.value);
        if (!itemEstoque || !Number.isSafeInteger(quantidade) || quantidade <= 0) {
            showModal("Quantidade inválida", "Selecione um produto e informe uma quantidade inteira maior que zero.");
            return;
        }

        // VALIDAÇÃO: Verifica se a quantidade desejada está disponível no estoque
        const noCarrinho = getState().carrinho.find(item => item.id === itemEstoque.id)?.quantidade ?? 0;
        if (itemEstoque.quantidade - noCarrinho < quantidade) {
            showModal("Estoque Insuficiente", `Não há quantidade suficiente de "${itemEstoque.nome}" em estoque. Disponível: ${Math.max(0, itemEstoque.quantidade - noCarrinho)}`);
            return;
        }

        addToCarrinho(itemEstoque, quantidade);
        renderCarrinho();
    },
    removerDoCarrinho: (index) => {
        if (getState().finalizando) return;
        removeFromCarrinho(index);
        renderCarrinho();
    },
    salvarProduto: async () => {
        const nome = dom.estoqueNomeInput.value.trim();
        const preco = dom.estoqueValorInput.value.trim();
        const qtd = dom.estoqueQuantidadeInput.value.trim();
        const valor = Number(preco);
        const quantidade = Number(qtd);
        if (!nome || nome.length > 100 || nome.includes('/') || nome === '.' || nome === '..' ||
            /^__.*__$/.test(nome) || !/^\d+(\.\d{1,2})?$/.test(preco) ||
            !Number.isSafeInteger(Math.round(valor * 100)) || valor <= 0 ||
            !/^\d+$/.test(qtd) || !Number.isSafeInteger(quantidade)) {
            showModal("Dados inválidos", "Informe nome válido, preço positivo com até dois decimais e quantidade inteira.");
            return;
        }
        if (getState().isLocalTestMode) {
            const { estoque } = getState();
            const existing = estoque.find(item => item.nome === nome);
            const produto = { id: existing?.id ?? crypto.randomUUID(), nome, valor, quantidade };
            setState({ estoque: [...estoque.filter(item => item.id !== produto.id), produto] });
            renderAll();
            showModal("Produto salvo", "O estoque da demonstração foi atualizado.");
            return;
        }
        await saveProductToFirebase(nome, valor, quantidade);
    },
    finalizarVenda: async () => {
        const { carrinho, userId, isLocalTestMode, estoque, vendas, finalizando } = getState();
        if (!carrinho.length || finalizando) return;
        const semEstoque = carrinho.find(item => {
            const atual = estoque.find(produto => produto.id === item.id);
            return !atual || atual.quantidade < item.quantidade || atual.valor !== item.valor;
        });
        if (semEstoque) {
            showModal("Carrinho desatualizado", "Remova e adicione novamente o item para conferir o preço e o estoque.");
            return;
        }
        setState({ finalizando: true });
        renderCarrinho();
        const venda = {
            total: cartTotal(carrinho),
            itens: carrinho.map(i => ({ nome: i.nome, quantidade: i.quantidade, valorUnitario: i.valor })),
            timestamp: isLocalTestMode ? new Date().toISOString() : getFirebaseTimestamp(),
            caixaId: userId
        };
        try {
            if (isLocalTestMode) {
                const quantidades = new Map(carrinho.map(item => [item.id, item.quantidade]));
                setState({
                    vendas: [{...venda, id: crypto.randomUUID()}, ...vendas],
                    estoque: estoque.map(item => ({ ...item, quantidade: item.quantidade - (quantidades.get(item.id) ?? 0) }))
                });
            } else {
                await finalizeSaleInFirebase(venda, carrinho);
            }
            clearCarrinho();
            showModal("Venda registrada", "Estoque atualizado.");
        } catch (error) {
            showModal("Venda não registrada", error.code === 'estoque-alterado'
                ? "Preço ou estoque mudou. Atualize o carrinho antes de tentar novamente."
                : "Não foi possível gravar a venda. O carrinho foi mantido.");
        } finally {
            setState({ finalizando: false });
            renderAll();
        }
    },
    hideModal,
    showSection,
    toggleDarkMode: () => {
        const html = document.documentElement;
        const btn = document.getElementById('btn-dark-mode');
        html.classList.toggle('dark');
        localStorage.setItem('darkMode', html.classList.contains('dark') ? 'true' : 'false');
        btn.textContent = html.classList.contains('dark') ? '☀️ Modo Claro' : '🌙 Modo Escuro';
    }
};
window.app = actions;

// --- INICIALIZAÇÃO ---
document.addEventListener('DOMContentLoaded', () => {
    initApp().catch(() => {
        dom.loadingScreen.classList.add('hidden');
        showModal('Falha ao abrir', 'Recarregue a página para tentar novamente.');
    });
    showSection('vendas');
    renderCarrinho();

    // Carrega preferência de modo escuro
    if (localStorage.getItem('darkMode') === 'true') {
        document.documentElement.classList.add('dark');
        const btn = document.getElementById('btn-dark-mode');
        if (btn) btn.textContent = '☀️ Modo Claro';
    }

    // Adiciona event listener para botão de fechar modal
    const btnModalClose = document.getElementById('btn-modal-close');
    if (btnModalClose) {
        btnModalClose.addEventListener('click', () => window.app.hideModal());
    }

    document.getElementById('btn-dark-mode').addEventListener('click', actions.toggleDarkMode);
    document.getElementById('btn-add-carrinho').addEventListener('click', actions.adicionarAoCarrinho);
    document.getElementById('btn-salvar-produto').addEventListener('click', actions.salvarProduto);
    dom.btnFinalizarVenda.addEventListener('click', actions.finalizarVenda);
    dom.carrinhoLista.addEventListener('click', event => {
        const button = event.target.closest('button[data-cart-index]');
        if (button) actions.removerDoCarrinho(Number(button.dataset.cartIndex));
    });

    // --- Event Listeners para Abas ---
    document.getElementById('tab-vendas').addEventListener('click', () => showSection('vendas'));
    document.getElementById('tab-estoque').addEventListener('click', () => showSection('estoque'));
    document.getElementById('tab-relatorio').addEventListener('click', () => showSection('relatorio'));
});