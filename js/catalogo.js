function mostrarPagina(nome) {
  document.querySelectorAll('.pagina').forEach(pagina => pagina.classList.remove('ativa'));
  const alvo = pegar('pagina-' + nome);
  if (alvo) alvo.classList.add('ativa');
  if (nome === 'catalogo') desenharCatalogo();
  if (nome === 'detalhe') desenharDetalhe();
  atualizarMenu();
  window.scrollTo(0, 0);
}

function desenharCatalogo() {
  const seletor = pegar('filtro-categoria');
  const lista = pegar('lista-livros');
  const buscaEl = pegar('busca');
  if (!seletor || !lista) return;
  const escolhida = seletor.value;
  const categorias = [...new Set(dados.livros.map(l => l.categoria).filter(Boolean))];
  seletor.innerHTML = '<option value="">Todas as categorias</option>' + categorias.map(c => `<option value="${seguro(c)}">${seguro(c)}</option>`).join('');
  if (categorias.includes(escolhida)) seletor.value = escolhida;
  const busca = buscaEl?.value.trim().toLowerCase() || '';
  const ordenacao = pegar('ordenacao-catalogo')?.value || 'padrao';
  const cores = [8, 18, 28, 40, 350];
  let livros = dados.livros.filter(l => (`${l.titulo} ${l.autor}`).toLowerCase().includes(busca) && (!seletor.value || l.categoria === seletor.value));
  if (ordenacao === 'titulo') livros.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
  if (ordenacao === 'preco-menor') livros.sort((a, b) => Number(a.preco) - Number(b.preco));
  if (ordenacao === 'preco-maior') livros.sort((a, b) => Number(b.preco) - Number(a.preco));
  if (ordenacao === 'avaliacao') livros.sort((a, b) => mediaDoLivro(b.id) - mediaDoLivro(a.id));
  lista.innerHTML = livros.map(l => {
    const media = mediaDoLivro(l.id);
    return `<div class="cartao" onclick="abrirLivro('${l.id}')"><div class="capa" style="background:hsl(${cores[Number(l.id) % 5]},70%,32%)">${seguro(l.titulo)}</div><div class="cartao-corpo"><span class="suave">${seguro(l.autor)}</span><span class="estrelas">${desenharEstrelas(media)}</span><span class="etiqueta">${seguro(l.categoria)}</span><span class="preco">${dinheiro(precoDoLivro(l))}</span><button type="button" class="botao" onclick="event.stopPropagation(); adicionarAoCarrinho('livro','${l.id}')">Adicionar</button></div></div>`;
  }).join('') || '<p>Nenhum livro encontrado.</p>';
  const resultado = pegar('resultado-busca');
  if (resultado) resultado.textContent = `${livros.length} ${livros.length === 1 ? 'livro encontrado.' : 'livros encontrados.'}`;
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!pegar('lista-livros')) return;
  await carregarDados();
  desenharCatalogo();
});
