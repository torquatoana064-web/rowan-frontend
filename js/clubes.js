async function desenharClubes() {
  const listaEl = pegar('lista-clubes');
  if (!listaEl) return;
  try {
    dados.clubes = listaResposta(await api.clubs.list());
  } catch (erro) {
    listaEl.innerHTML = `<p class="suave">${seguro(erro.message)}</p>`;
    return;
  }
  const usuario = usuarioAtual();
  listaEl.innerHTML = dados.clubes.map(c => {
    const membros = c.membros || c.clube_membros || [];
    const participa = membros.some(m => String(m.usuario_id || m.user_id || m) === String(usuario?.id));
    const botao = usuario && c.criador_id !== usuario.id
      ? `<button type="button" class="botao ${participa ? 'vazio' : ''}" onclick="entrarOuSairDoClube('${c.id}',${participa})">${participa ? 'Sair do clube' : 'Participar'}</button>`
      : '';
    return `<div class="caixa"><h3>${seguro(c.nome)}</h3><p>${seguro(c.descricao)}</p><p class="suave">${membros.length} membro(s)</p>${botao}</div>`;
  }).join('') || '<p class="suave">Nenhum clube cadastrado.</p>';
}

async function entrarOuSairDoClube(id, participa) {
  if (!exigirLogin()) return;
  try {
    if (participa) await api.clubs.leave(id);
    else await api.clubs.join(id);
    await desenharClubes();
    avisar(participa ? 'Você saiu do clube.' : 'Você entrou no clube.');
  } catch (erro) {
    avisar(erro.message);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  if (pegar('lista-clubes')) {
    await carregarDados();
    await desenharClubes();
  }
});
