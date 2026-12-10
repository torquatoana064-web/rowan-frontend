let livroAberto = null;

function abrirLivro(id) {
  livroAberto = id;
  if (pegar('pagina-detalhe')) mostrarPagina('detalhe');
  else window.location.href = `${ROTAS.detalhes}?id=${encodeURIComponent(id)}`;
}

async function desenharDetalhe() {
  const detalheEl = pegar('detalhe-livro');
  if (!detalheEl) return;
  const idUrl = new URLSearchParams(window.location.search).get('id');
  if (idUrl) livroAberto = idUrl;
  const livro = acharLivro(livroAberto) || dados.livros[0];
  if (!livro) {
    detalheEl.innerHTML = '<p>Livro não encontrado.</p>';
    return;
  }
  livroAberto = livro.id;
  const estanteEncontrada = dados.estantes.find(e => (e.estante_livros || e.livros || []).some(item => String(item.livro_id || item.livro?.id || item.id) === String(livro.id)));
  const nomesEstantes = { 'Lendo': 'lendo', 'Quero ler': 'quero', 'Lido': 'lido', 'Abandonei': 'abandonei' };
  const estanteAtual = nomesEstantes[estanteEncontrada?.nome] || '';
  const nomes = { lendo: 'Lendo', quero: 'Quero ler', lido: 'Lido', abandonei: 'Abandonei' };
  const opcoes = '<option value="">Fora das estantes</option>' + Object.entries(nomes).map(([key, nome]) => `<option value="${key}"${key === estanteAtual ? ' selected' : ''}>${nome}</option>`).join('');
  const media = mediaDoLivro(livro.id);
  detalheEl.innerHTML = `<h2>${seguro(livro.titulo)}</h2><p class="suave">${seguro(livro.autor)} · ${Number(livro.paginas || 0)} páginas</p><span class="etiqueta">${seguro(livro.categoria)}</span> <span class="estrelas">${desenharEstrelas(media)}</span> <span class="suave">${media ? media.toFixed(1) : 'sem avaliações'}</span><p>${seguro(livro.descricao || livro.sinopse)}</p><p class="preco">${dinheiro(precoDoLivro(livro))}</p><button type="button" class="botao" onclick="adicionarAoCarrinho('livro','${livro.id}')">Adicionar ao carrinho</button><label style="display:block;margin-top:12px;">Minha estante</label><select onchange="mudarEstante('${livro.id}',this.value)">${opcoes}</select>`;
  const listaAv = pegar('lista-avaliacoes');
  if (listaAv) {
    const avaliacoes = dados.avaliacoes.filter(a => String(a.livro_id ?? a.livro) === String(livro.id));
    listaAv.innerHTML = avaliacoes.map(a => `<div class="linha"><span><b>${seguro(a.nome || a.usuario?.nome || 'Leitor')}</b> <span class="estrelas">${desenharEstrelas(a.nota)}</span><br>${seguro(a.comentario || a.texto)}</span></div>`).join('') || '<p class="suave">Seja o primeiro a avaliar.</p>';
  }
}

async function enviarAvaliacao(evento) {
  evento.preventDefault();
  if (!exigirLogin()) return;
  const comentario = (pegar('texto-avaliacao')?.value || '').trim();
  const nota = Number(pegar('nota')?.value || 5);
  if (!comentario || !livroAberto) return;
  try {
    await api.reviews.create({ livro_id: livroAberto, nota, comentario });
    if (pegar('texto-avaliacao')) pegar('texto-avaliacao').value = '';
    dados.avaliacoes = listaResposta(await api.reviews.list({ livro_id: livroAberto }));
    avisar('Avaliação publicada.');
    await desenharDetalhe();
  } catch (erro) {
    avisar(erro.message);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (pegar('detalhe-livro')) {
    await carregarDados();
    await desenharDetalhe();
  }
});
