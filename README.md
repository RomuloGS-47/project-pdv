# Sistema SAVE

O SAVE é um protótipo de caixa para uma lanchonete fictícia. A pergunta que deu forma ao projeto foi simples: se o caixa vende duas unidades, elas precisam sair do estoque e o mesmo valor precisa aparecer no relatório. O repositório permite testar esse fluxo com dados de exemplo.

## Rodar a demonstração

Com Git e Python 3 instalados:

```sh
git clone https://github.com/RomuloGS-47/project-pdv.git
cd project-pdv
python -m http.server 8000 --bind 127.0.0.1
```

No Windows, se o comando `python` não estiver disponível, tente `py -m http.server 8000 --bind 127.0.0.1`. Abra [127.0.0.1:8000](http://127.0.0.1:8000/) e confira o aviso de demonstração no topo. Para esse teste, deixe o arquivo `firebase-config.js` ausente. A demonstração não grava no Firestore; parte do visual carrega de uma CDN.

## Conferir uma venda

1. Com a página recém-aberta, adicione **2 Hambúrgueres Clássicos**. Cada um custa **R$ 15,50**; o carrinho deve mostrar **R$ 31,00**.
2. Antes de concluir, tente somar mais **19** unidades do mesmo produto. O estoque inicial é **20**; a tentativa deve ser recusada, mantendo as **2** unidades no carrinho.
3. Clique em **Finalizar Venda**. Em **Estoque**, o saldo deve cair de **20** para **18**. Em **Relatório Diário**, o total deve mostrar **R$ 31,00**.
4. Se quiser testar o cadastro, salve um produto em **Estoque**. Ao recarregar a página, a venda e o novo produto somem e a amostra inicial volta.

## Onde mexer no código

- [`js/app.js`](js/app.js): inicialização e ações de venda e cadastro.
- [`js/state.js`](js/state.js): estado e total do carrinho.
- [`js/ui.js`](js/ui.js): atualização das telas.
- [`js/firebaseService.js`](js/firebaseService.js): autenticação e operações do Firestore.

Para repetir o cenário sem abrir o navegador, rode `node --test tests/demo.test.mjs` com Node.js 22 ou superior. O [teste](tests/demo.test.mjs) simula os controles e verifica quantidade inválida, limite acumulado, baixa no estoque e faturamento. Ele não testa o navegador nem um banco conectado.

## Limites

A demonstração perde os registros ao recarregar e não emite nota fiscal. Existe integração com Firebase, mas ela precisa ser validada em um projeto separado, com dados fictícios e regras de acesso revisadas. O [arquivo de exemplo](firebase-config.example.js) mostra os campos da configuração. Não use este protótipo para operar um caixa real.

[Como contribuir](CONTRIBUTING.md) · [Licença MIT](LICENSE)
