async function carregarCarrinho() {
  const resposta = objetoResposta(await api.cart.get()) || {};
  dados.carrinho = listaResposta(resposta.itens || resposta);
  return dados.carrinho;
}

async function removerDoCarrinho(id) {
  try {
    await api.cart.remove(id);
    await carregarCarrinho();
    desenharCarrinho();
    atualizarMenu();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function alterarQuantidadeCarrinho(id, quantidade) {
  try {
    await api.cart.update(id, Math.max(1, Math.min(99, Number(quantidade) || 1)));
    await carregarCarrinho();
    desenharCarrinho();
    atualizarMenu();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function desenharCarrinho() {
  const listaEl = pegar('lista-carrinho');
  const totalEl = pegar('total-carrinho');
  const btnComprar = pegar('botao-comprar');
  if (!listaEl) return;
  try {
    await carregarCarrinho();
    const linhas = dados.carrinho.map((c, index) => {
      const item = acharItem(c);
      if (!item) return '';
      const quantidade = Math.max(1, Number(c.quantidade) || 1);
      const preco = Number(c.preco_unitario ?? item.preco) || 0;
      const subtotal = preco * quantidade;
      return `<div class="linha"><span>${seguro(item.titulo)}<br><span class="suave">${seguro(item.autor)}</span></span><span><label class="suave">Qtd.</label> <input class="quantidade-carrinho" type="number" min="1" max="99" value="${quantidade}" onchange="alterarQuantidadeCarrinho('${c.id}',this.value)"> ${dinheiro(subtotal)} <button type="button" class="botao vazio" onclick="removerDoCarrinho('${c.id}')">remover</button></span></div>`;
    }).join('');
    const total = dados.carrinho.reduce((sum, c) => sum + Number(c.preco_unitario ?? acharItem(c)?.preco ?? 0) * Number(c.quantidade || 1), 0);
    listaEl.innerHTML = linhas || '<p class="suave">Seu carrinho está vazio.</p>';
    if (totalEl) totalEl.textContent = linhas ? `Total: ${dinheiro(total)}` : '';
    if (btnComprar) btnComprar.hidden = !linhas;
  } catch (erro) {
    listaEl.innerHTML = `<p class="suave">${seguro(erro.message)}</p>`;
  }
}

async function finalizarCompra() {
  if (!exigirLogin()) return;
  try {
    if (!dados.carrinho.length) await carregarCarrinho();
    if (!dados.carrinho.length) {
      avisar('Seu carrinho está vazio.');
      return;
    }
    const campos = ['nome-destinatario', 'email-contato', 'telefone', 'cep', 'endereco', 'numero', 'complemento', 'bairro', 'cidade', 'estado'];
    const entrega = {};
    for (const id of campos) {
      const el = pegar(id);
      if (el) {
        entrega[id.replaceAll('-', '_')] = el.value.trim();
        if (el.required && !el.value.trim()) {
          el.focus();
          avisar('Preencha os dados obrigatórios de entrega.');
          return;
        }
      }
    }
    await api.orders.create(entrega);
    await carregarCarrinho();
    desenharCarrinho();
    atualizarMenu();
    avisar('Pedido realizado com sucesso!');
    window.location.href = ROTAS.painel;
  } catch (erro) {
    avisar(erro.message);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (pegar('lista-carrinho')) {
    await carregarDados();
    await desenharCarrinho();
  }
});
