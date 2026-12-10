async function desenharEstantes() {
  const filtroEl = pegar('filtro-estante');
  const listaEl = pegar('lista-estante');
  if (!filtroEl || !listaEl) return;
  if (!usuarioAtual()) {
    listaEl.innerHTML = `<p>Entre na sua conta para usar as estantes. <a href="${ROTAS.entrar}">Entrar</a></p>`;
    return;
  }
  try {
    dados.estantes = listaResposta(await api.shelves.list());
    const nomes = { lendo: 'Lendo', quero: 'Quero ler', lido: 'Lido', abandonei: 'Abandonei' };
    const nomeFiltro = nomes[filtroEl.value] || filtroEl.value;
    const shelf = dados.estantes.find(item => item.nome === nomeFiltro);
    const itens = shelf?.estante_livros || shelf?.livros || [];
    listaEl.innerHTML = itens.map(item => {
      const livro = item.livro || acharLivro(item.livro_id || item.id);
      if (!livro) return '';
      return `<div class="linha"><span><b>${seguro(livro.titulo)}</b><br><span class="suave">${seguro(livro.autor)}</span></span><button type="button" class="botao vazio" onclick="removerLivroEstante('${shelf.id}','${livro.id}')">Remover</button></div>`;
    }).join('') || '<p class="suave">Nenhum livro nesta estante.</p>';
  } catch (erro) {
    listaEl.innerHTML = `<p class="suave">${seguro(erro.message)}</p>`;
  }
}

async function removerLivroEstante(estanteId, livroId) {
  try {
    await api.shelves.removeBook(estanteId, livroId);
    await desenharEstantes();
  } catch (erro) {
    avisar(erro.message);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (pegar('lista-estante')) {
    await carregarDados();
    await desenharEstantes();
  }
});
