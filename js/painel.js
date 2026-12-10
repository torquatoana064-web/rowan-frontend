const nomesDeConta = { user: 'Conta de leitor', admin: 'Administrador' };

async function criarClube(evento) {
  evento.preventDefault();
  if (!exigirLogin()) return;
  const nome = (pegar('clube-nome')?.value || '').trim();
  const descricao = (pegar('clube-desc')?.value || '').trim();
  if (!nome || !descricao) return;
  try {
    await api.clubs.create({ nome, descricao });
    evento.target.reset();
    avisar('Clube criado!');
    window.location.href = ROTAS.clubes;
  } catch (erro) {
    avisar(erro.message);
  }
}

async function desenharPainel() {
  const usuario = usuarioAtual();
  if (!usuario) {
    window.location.href = ROTAS.entrar;
    return;
  }
  if (pegar('painel-titulo')) pegar('painel-titulo').textContent = `Olá, ${usuario.nome || usuario.email}`;
  if (pegar('painel-info')) pegar('painel-info').textContent = `${nomesDeConta[usuario.tipo] || 'Conta de leitor'} · ${usuario.email}`;
  if (pegar('area-clube')) pegar('area-clube').hidden = usuario.tipo === 'admin';
  if (pegar('area-sebo')) pegar('area-sebo').hidden = usuario.tipo === 'admin';
  try {
    const [pedidos, anuncios] = await Promise.all([api.orders.list(), api.secondhand.list()]);
    const listaPedidos = listaResposta(pedidos);
    const listaAnuncios = listaResposta(anuncios).filter(a => String(a.usuario_id) === String(usuario.id));
    if (pegar('lista-pedidos')) {
      pegar('lista-pedidos').innerHTML = listaPedidos.map(p => `<div class="linha"><span>${seguro(new Date(p.created_at).toLocaleDateString('pt-BR'))}: ${seguro(p.status)}</span><b>${dinheiro(p.valor_total)}</b></div>`).join('') || '<p class="suave">Nenhum pedido ainda.</p>';
    }
    if (pegar('lista-anuncios')) {
      pegar('lista-anuncios').innerHTML = listaAnuncios.map(a => `<div class="linha"><span>${seguro(a.titulo)} <span class="etiqueta">${seguro(a.condicao)}</span></span><button type="button" class="botao perigo" onclick="removerAnuncio('${a.id}')">Remover</button></div>`).join('') || '<p class="suave">Você ainda não anunciou livros.</p>';
    }
  } catch (erro) {
    avisar(erro.message);
  }
}

async function anunciarLivro(evento) {
  evento.preventDefault();
  if (!exigirLogin()) return;
  const data = {
    titulo: (pegar('sebo-titulo')?.value || '').trim(),
    autor: (pegar('sebo-autor')?.value || '').trim(),
    condicao: pegar('sebo-condicao')?.value || 'usado',
    preco: Number(pegar('sebo-preco')?.value || 0),
    descricao: (pegar('sebo-descricao')?.value || '').trim()
  };
  try {
    await api.secondhand.create(data);
    evento.target.reset();
    avisar('Anúncio publicado.');
    await desenharPainel();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function devolverLivro(id) {
  try {
    await api.secondhand.return(id);
    await desenharPainel();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function removerAnuncio(id) {
  try {
    await api.secondhand.remove(id);
    avisar('Anúncio removido.');
    await desenharPainel();
  } catch (erro) {
    avisar(erro.message);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (pegar('pagina-painel')) {
    await carregarDados();
    await desenharPainel();
  }
});
