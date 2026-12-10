async function iniciarPaginaAdmin() {
  await carregarDados();
  const usuario = usuarioAtual();
  if (!usuario || usuario.tipo !== 'admin') {
    avisar('Acesso restrito aos administradores.');
    setTimeout(() => window.location.href = ROTAS.entrar, 500);
    return;
  }
  if (pegar('admin-boas-vindas')) pegar('admin-boas-vindas').textContent = `Logado como ${usuario.nome} (${usuario.email})`;
  await desenharAdminCompleto();
  mostrarAbaAdmin('livros');
}

async function desenharAdminCompleto() {
  if (!pegar('admin-resumo')) return;
  try {
    const [livros, usuarios, clubes, sebo, avaliacoes, pedidos] = await Promise.all([
      api.books.list(), api.admin.users(), api.clubs.list(), api.secondhand.list(), api.reviews.list(), api.orders.list()
    ]);
    dados.livros = listaResposta(livros);
    dados.usuarios = listaResposta(usuarios);
    dados.clubes = listaResposta(clubes);
    dados.sebo = listaResposta(sebo);
    dados.avaliacoes = listaResposta(avaliacoes);
    dados.pedidos = listaResposta(pedidos);
    const faturamento = dados.pedidos.reduce((soma, p) => soma + Number(p.valor_total || 0), 0);
    pegar('admin-resumo').innerHTML = `<div class="caixa" style="margin:0"><b>Livros no catálogo:</b> ${dados.livros.length}</div><div class="caixa" style="margin:0"><b>Usuários:</b> ${dados.usuarios.length}</div><div class="caixa" style="margin:0"><b>Clubes ativos:</b> ${dados.clubes.length}</div><div class="caixa" style="margin:0"><b>Faturamento total:</b> ${dinheiro(faturamento)}</div>`;
    if (pegar('admin-livros')) pegar('admin-livros').innerHTML = dados.livros.map(l => `<div class="linha"><span><b>${seguro(l.titulo)}</b> — ${seguro(l.autor)} <span class="etiqueta">${seguro(l.categoria)}</span></span><span><button type="button" class="botao vazio" onclick="alterarPrecoLivro('${l.id}')">${dinheiro(l.preco)} (editar)</button> <button type="button" class="botao perigo" onclick="excluirLivroAdmin('${l.id}')">Excluir</button></span></div>`).join('') || '<p class="suave">Nenhum livro cadastrado.</p>';
    if (pegar('admin-usuarios')) pegar('admin-usuarios').innerHTML = dados.usuarios.map(u => `<div class="linha"><span><b>${seguro(u.nome || u.user_metadata?.nome || 'Usuário')}</b> (${seguro(u.email)}) <span class="etiqueta">${seguro(u.app_metadata?.role || u.role || 'user')}</span></span><span><button type="button" class="botao vazio" onclick="alternarTipoUsuario('${u.id}','${(u.app_metadata?.role || 'user')}')">Mudar cargo</button> <button type="button" class="botao perigo" onclick="excluirUsuarioAdmin('${u.id}')">Excluir</button></span></div>`).join('') || '<p class="suave">Nenhum usuário encontrado.</p>';
    if (pegar('admin-clubes')) pegar('admin-clubes').innerHTML = dados.clubes.map(c => `<div class="linha"><span><b>${seguro(c.nome)}</b></span><button type="button" class="botao perigo" onclick="excluirClubeAdmin('${c.id}')">Excluir</button></div>`).join('') || '<p class="suave">Nenhum clube ativo.</p>';
    if (pegar('admin-sebo')) pegar('admin-sebo').innerHTML = dados.sebo.map(s => `<div class="linha"><span><b>${seguro(s.titulo)}</b> · ${seguro(s.condicao)}</span><button type="button" class="botao perigo" onclick="excluirSeboAdmin('${s.id}')">Remover anúncio</button></div>`).join('') || '<p class="suave">Nenhum anúncio no sebo.</p>';
    if (pegar('admin-avaliacoes')) pegar('admin-avaliacoes').innerHTML = dados.avaliacoes.map(a => `<div class="linha"><span><b>${seguro(a.nome || a.usuario?.email || 'Leitor')}</b> (${desenharEstrelas(a.nota)})<br><span class="suave">${seguro(a.comentario || '')}</span></span><button type="button" class="botao perigo" onclick="excluirAvaliacaoAdmin('${a.id}')">Apagar</button></div>`).join('') || '<p class="suave">Nenhuma avaliação publicada.</p>';
    if (pegar('admin-pedidos')) pegar('admin-pedidos').innerHTML = dados.pedidos.map(p => `<div class="linha"><span><b>${seguro(new Date(p.created_at).toLocaleDateString('pt-BR'))}</b> · ${seguro(p.email_contato || p.usuario_id)}<br><span class="suave">${seguro(p.status)}</span></span><b>${dinheiro(p.valor_total)}</b></div>`).join('') || '<p class="suave">Nenhum pedido registrado.</p>';
  } catch (erro) {
    avisar(erro.message);
  }
}

async function adicionarLivroAdmin(evento) {
  evento.preventDefault();
  const livro = {
    titulo: pegar('livro-titulo')?.value.trim(),
    autor: pegar('livro-autor')?.value.trim(),
    preco: Number(pegar('livro-preco')?.value || 0),
    categoria: pegar('livro-categoria')?.value.trim(),
    paginas: Number(pegar('livro-paginas')?.value || 0),
    descricao: pegar('livro-sinopse')?.value.trim()
  };
  try {
    await api.books.create(livro);
    evento.target.reset();
    avisar('Livro adicionado ao catálogo!');
    await desenharAdminCompleto();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function alterarPrecoLivro(id) {
  const livro = acharLivro(id);
  if (!livro) return;
  const valor = prompt(`Novo preço para "${livro.titulo}" (R$):`, livro.preco);
  if (valor === null || valor.trim() === '' || !Number.isFinite(Number(valor)) || Number(valor) < 0) return;
  try {
    await api.books.update(id, { preco: Number(valor) });
    avisar('Preço atualizado!');
    await desenharAdminCompleto();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function alternarTipoUsuario(id, role) {
  const novoRole = role === 'admin' ? 'user' : 'admin';
  try {
    await api.admin.updateUserRole(id, novoRole);
    avisar(`Permissão atualizada para ${novoRole}.`);
    await desenharAdminCompleto();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function excluirUsuarioAdmin(id) {
  if (!confirm('Tem certeza que deseja excluir este usuário?')) return;
  try {
    await api.admin.deleteUser(id);
    avisar('Usuário removido.');
    await desenharAdminCompleto();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function excluirClubeAdmin(id) {
  try {
    await api.clubs.remove(id);
    avisar('Clube removido.');
    await desenharAdminCompleto();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function excluirSeboAdmin(id) {
  try {
    await api.secondhand.remove(id);
    avisar('Anúncio removido.');
    await desenharAdminCompleto();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function excluirLivroAdmin(id) {
  if (!confirm('Excluir este livro?')) return;
  try {
    await api.books.remove(id);
    avisar('Livro excluído.');
    await desenharAdminCompleto();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function excluirAvaliacaoAdmin(id) {
  try {
    await api.reviews.remove(id);
    avisar('Avaliação apagada.');
    await desenharAdminCompleto();
  } catch (erro) {
    avisar(erro.message);
  }
}

function resetarSistema() {
  avisar('A restauração do sistema não está disponível nesta versão.');
}

function mostrarAbaAdmin(nome) {
  const palavras = {
    livros: ['Novo Livro', 'Catálogo de Livros'],
    usuarios: ['Usuários Cadastrados'],
    clubes: ['Clubes de Leitura'],
    sebo: ['Anúncios do Sebo'],
    avaliacoes: ['Avaliações e Resenhas'],
    pedidos: ['Todos os Pedidos']
  };
  document.querySelectorAll('#pagina-admin-completa .caixa').forEach(caixa => {
    const titulo = caixa.querySelector('h3')?.textContent || '';
    caixa.hidden = !(palavras[nome] || []).some(texto => titulo.includes(texto));
  });
  document.querySelectorAll('.admin-abas button').forEach(botao => {
    botao.classList.toggle('vazio', botao.textContent.toLowerCase() !== nome);
  });
}

document.addEventListener('DOMContentLoaded', iniciarPaginaAdmin);
