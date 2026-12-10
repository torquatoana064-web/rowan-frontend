async function desenharSebo() {
  const listaEl = pegar('lista-sebo');
  if (!listaEl) return;
  try {
    dados.sebo = listaResposta(await api.secondhand.list());
    const usuario = usuarioAtual();
    listaEl.innerHTML = dados.sebo.map(s => {
      const status = s.disponivel === false ? 'Indisponível' : 'Disponível';
      return `<div class="caixa"><h3>${seguro(s.titulo)}</h3><p class="suave">${seguro(s.autor)} · ${seguro(s.condicao || '')}</p><p class="preco">${dinheiro(s.preco)}</p><span class="etiqueta">${seguro(status)}</span></div>`;
    }).join('') || '<p class="suave">Nenhum livro no sebo ainda.</p>';
  } catch (erro) {
    listaEl.innerHTML = `<p class="suave">${seguro(erro.message)}</p>`;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (pegar('lista-sebo')) {
    await carregarDados();
    await desenharSebo();
  }
});
