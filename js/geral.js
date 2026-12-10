const ROTAS = {
  catalogo: 'catalogo.html',
  detalhes: 'detalhes.html',
  clubes: 'clubes.html',
  entrar: 'criarconta.html',
  painel: 'painel.html',
  admin: 'admin.html'
};

let dados = {
  livros: [],
  clubes: [],
  sebo: [],
  carrinho: [],
  estantes: [],
  avaliacoes: [],
  pedidos: [],
  usuarios: [],
  usuario: null,
  logado: null
};

let dadosCarregados = false;
let carregamentoDados = null;

const pegar = id => document.getElementById(id);

function seguro(texto) {
  return String(texto ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function dinheiro(valor) {
  return (Number(valor) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function avisar(mensagem) {
  const aviso = pegar('aviso');
  if (!aviso) return;
  aviso.textContent = mensagem;
  aviso.classList.add('visivel');
  clearTimeout(avisar._timer);
  avisar._timer = setTimeout(() => aviso.classList.remove('visivel'), 2600);
}

function listaResposta(resposta) {
  if (Array.isArray(resposta)) return resposta;
  if (Array.isArray(resposta?.data)) return resposta.data;
  if (Array.isArray(resposta?.items)) return resposta.items;
  if (Array.isArray(resposta?.result)) return resposta.result;
  return [];
}

function objetoResposta(resposta) {
  return resposta?.data && !Array.isArray(resposta.data) ? resposta.data : resposta;
}

async function carregarDados() {
  if (carregamentoDados) return carregamentoDados;

  carregamentoDados = (async () => {
    const resultadosPublicos = await Promise.allSettled([
      api.books.list(),
      api.clubs.list(),
      api.secondhand.list(),
      api.reviews.list()
    ]);

    const obter = (resultados, indice, padrao = []) =>
      resultados[indice]?.status === 'fulfilled' ? resultados[indice].value : padrao;

    dados.livros = listaResposta(obter(resultadosPublicos, 0));
    dados.clubes = listaResposta(obter(resultadosPublicos, 1));
    dados.sebo = listaResposta(obter(resultadosPublicos, 2));
    dados.avaliacoes = listaResposta(obter(resultadosPublicos, 3));

    if (api.getToken()) {
      const resultadosPrivados = await Promise.allSettled([
        api.shelves.list(),
        api.orders.list(),
        api.cart.get(),
        api.auth.me()
      ]);

      dados.estantes = listaResposta(obter(resultadosPrivados, 0));
      dados.pedidos = listaResposta(obter(resultadosPrivados, 1));

      const carrinhoResposta = objetoResposta(obter(resultadosPrivados, 2, {})) || {};
      dados.carrinho = listaResposta(carrinhoResposta.itens || carrinhoResposta);

      const usuarioResultado = resultadosPrivados[3];

      if (usuarioResultado.status === 'fulfilled') {
        const usuarioResposta = objetoResposta(usuarioResultado.value);
        dados.usuario = usuarioResposta?.user || usuarioResposta?.usuario || usuarioResposta;
      } else {
        if (usuarioResultado.reason?.status === 401) api.setToken(null);
        dados.usuario = null;
      }

      if (dados.usuario?.id) {
        dados.logado = dados.usuario.id;
        dados.usuario.nome = dados.usuario.nome || dados.usuario.user_metadata?.nome || dados.usuario.user_metadata?.name || dados.usuario.email;
        dados.usuario.tipo = dados.usuario.app_metadata?.role || dados.usuario.tipo || dados.usuario.role || 'user';
      } else {
        dados.usuario = null;
        dados.logado = null;
        dados.estantes = [];
        dados.pedidos = [];
        dados.carrinho = [];
      }
    } else {
      dados.estantes = [];
      dados.pedidos = [];
      dados.carrinho = [];
      dados.usuario = null;
      dados.logado = null;
    }

    dadosCarregados = true;
    atualizarMenu();
    return dados;
  })().finally(() => {
    carregamentoDados = null;
  });

  return carregamentoDados;
}

function usuarioAtual() {
  return dados.usuario;
}

function exigirLogin(destino = ROTAS.entrar) {
  if (usuarioAtual()) return true;
  avisar('Entre na sua conta primeiro');
  setTimeout(() => window.location.href = destino, 500);
  return false;
}

function acharLivro(id) {
  return dados.livros.find(l => String(l.id) === String(id)) || null;
}

function precoDoLivro(livro) {
  return Number(livro?.preco) || 0;
}

function mediaDoLivro(id) {
  const avaliacoes = dados.avaliacoes.filter(a => String(a.livro_id ?? a.livro) === String(id));
  if (!avaliacoes.length) return 0;
  return avaliacoes.reduce((soma, a) => soma + Number(a.nota || 0), 0) / avaliacoes.length;
}

function desenharEstrelas(nota) {
  const cheias = Math.max(0, Math.min(5, Math.round(Number(nota) || 0)));
  return '★'.repeat(cheias) + '☆'.repeat(5 - cheias);
}

function itemId(item) {
  return item?.livro_id || item?.livro?.id || item?.livro?.id || item?.id_livro || item?.id;
}

function acharItem(carrinhoItem) {
  if (!carrinhoItem) return null;
  const id = itemId(carrinhoItem);
  const tipo = carrinhoItem.tipo || carrinhoItem.origem;
  if (tipo === 'sebo') return dados.sebo.find(s => String(s.id) === String(id)) || null;
  return acharLivro(id);
}

function atualizarMenu() {
  const logado = usuarioAtual();
  const qtd = dados.carrinho.reduce((total, item) => total + Math.max(1, Number(item.quantidade) || 1), 0);
  const qtdEl = pegar('qtd-carrinho');
  if (qtdEl) qtdEl.textContent = qtd;
  const btnEntrar = pegar('botao-entrar');
  const btnSair = pegar('botao-sair');
  const btnConta = pegar('botao-conta');
  const btnTema = pegar('botao-tema');
  if (btnEntrar) btnEntrar.hidden = !!logado;
  if (btnSair) btnSair.hidden = !logado;
  if (btnConta) {
    btnConta.hidden = !logado;
    if (logado) {
      const admin = logado.tipo === 'admin';
      btnConta.textContent = admin ? 'Painel admin' : 'Minha conta';
      btnConta.href = admin ? ROTAS.admin : ROTAS.painel;
    }
  }
  if (btnTema) btnTema.textContent = document.body.classList.contains('escuro') ? '☀ Modo claro' : '☾ Modo escuro';
}

async function adicionarAoCarrinho(origem, id) {
  if (!exigirLogin()) return;
  try {
    await api.cart.add({ livro_id: id, origem, quantidade: 1 });
    const resposta = await api.cart.get();
    const carrinho = objetoResposta(resposta) || {};
    dados.carrinho = listaResposta(carrinho.itens || carrinho);
    atualizarMenu();
    avisar('Adicionado ao carrinho');
    if (pegar('lista-carrinho')) desenharCarrinho();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function mudarEstante(idLivro, estante) {
  if (!exigirLogin()) return;
  try {
    let estantes = listaResposta(await api.shelves.list());
    const contemLivro = shelf => {
      const itens = shelf.estante_livros || shelf.livros || [];
      return itens.some(item => String(item.livro_id || item.livro?.id || item.id) === String(idLivro));
    };
    for (const shelf of estantes.filter(contemLivro)) {
      await api.shelves.removeBook(shelf.id, idLivro);
    }
    if (estante) {
      const nomes = { lendo: 'Lendo', quero: 'Quero ler', lido: 'Lido', abandonei: 'Abandonei' };
      let shelf = estantes.find(item => String(item.nome).toLowerCase() === nomes[estante].toLowerCase());
      if (!shelf) {
        shelf = objetoResposta(await api.shelves.create({ nome: nomes[estante], publica: false }));
      }
      await api.shelves.addBook(shelf.id, idLivro);
    }
    dados.estantes = listaResposta(await api.shelves.list());
    avisar(estante ? 'Estante atualizada' : 'Removido da estante');
    if (pegar('lista-estante')) desenharEstantes();
    if (pegar('detalhe-livro')) desenharDetalhe();
  } catch (erro) {
    avisar(erro.message);
  }
}

async function sair() {
  try {
    await api.auth.logout();
  } catch (erro) {
    avisar(erro.message);
  }
  dados.usuario = null;
  dados.logado = null;
  dados.carrinho = [];
  atualizarMenu();
  window.location.href = ROTAS.catalogo;
}

function trocarTema() {
  document.body.classList.toggle('escuro');
  sessionStorage.setItem('rowan_tema', document.body.classList.contains('escuro') ? 'escuro' : 'claro');
  atualizarMenu();
}

function alternarMenuMobile() {
  const nav = document.querySelector('nav');
  if (!nav) return;
  nav.classList.toggle('menu-aberto');
  const botao = nav.querySelector('.menu-toggle');
  if (botao) botao.setAttribute('aria-expanded', nav.classList.contains('menu-aberto') ? 'true' : 'false');
}

document.addEventListener('DOMContentLoaded', async () => {
  if (sessionStorage.getItem('rowan_tema') === 'escuro') document.body.classList.add('escuro');
  const nav = document.querySelector('nav');
  if (nav && !nav.querySelector('.menu-toggle')) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'menu-toggle';
    botao.setAttribute('aria-label', 'Abrir menu');
    botao.setAttribute('aria-expanded', 'false');
    botao.textContent = '☰';
    botao.onclick = alternarMenuMobile;
    nav.prepend(botao);
  }
  try {
    await carregarDados();
  } catch (erro) {
    avisar(erro.message);
  }
});
