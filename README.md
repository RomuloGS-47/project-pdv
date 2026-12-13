# Sistema SAVE

Protótipo de ponto de venda para lanchonetes, feito com HTML, JavaScript e Firebase. Foi pensado para experimentar a lógica de carrinho, estoque e registro de vendas. Não é um sistema fiscal nem está pronto para uso em produção.

## Abra a demonstração

Com Python 3 instalado:

```bash
git clone https://github.com/RomuloGS-47/project-pdv.git
cd project-pdv
python -m http.server 8000 --bind 127.0.0.1
```

Abra [http://127.0.0.1:8000/](http://127.0.0.1:8000/). Não crie o arquivo `firebase-config.js` para este teste: sem ele, o aplicativo carrega produtos de exemplo. Não é preciso ter uma conta Firebase, mas alguns recursos visuais são carregados via CDN.

## O que testar em dois minutos

1. Escolha um produto e coloque uma unidade no carrinho. Confira se o total muda.
2. Tente adicionar uma quantidade maior que o estoque. O sistema deve recusar.
3. Tente finalizar a venda ou salvar um produto. No modo de demonstração, essas gravações ficam desativadas.

## Integração com Firebase

O código inclui autenticação anônima e integração com Firestore. Se for estudar essa parte, use um projeto Firebase de teste, configure `firebase-config.js` a partir de [`firebase-config.example.js`](firebase-config.example.js) e revise as regras do Firestore antes de conectar. Não use dados reais nem trate o modo de teste como autorização para gravações abertas.

[Como contribuir](CONTRIBUTING.md) · [Licença MIT](LICENSE)
