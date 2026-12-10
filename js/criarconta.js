function alternarModo() {
  const campos = pegar('campos-cadastro');
  const titulo = pegar('titulo-login');
  const botao = pegar('botao-login');
  const alternar = pegar('trocar-modo');
  if (!campos) return;
  campos.hidden = !campos.hidden;
  const cadastro = !campos.hidden;
  if (titulo) titulo.textContent = cadastro ? 'Criar conta' : 'Entrar';
  if (botao) botao.textContent = cadastro ? 'Criar conta' : 'Entrar';
  if (alternar) alternar.textContent = cadastro ? 'Já tem conta? Entrar' : 'Não tem conta? Criar conta';
  const senha = pegar('senha');
  if (senha) {
    senha.minLength = 8;
    senha.maxLength = 128;
  }
}

async function enviarLogin(evento) {
  evento.preventDefault();

  const email = (pegar('email')?.value || '').trim().toLowerCase();
  const senha = pegar('senha')?.value || '';
  const nome = (pegar('nome-conta')?.value || '').trim();
  const cadastro = Boolean(pegar('campos-cadastro') && !pegar('campos-cadastro').hidden);

  if (!email || !senha) {
    avisar('Informe e-mail e senha.');
    return;
  }

  if (senha.length < 8 || senha.length > 128) {
    avisar('A senha deve possuir entre 8 e 128 caracteres.');
    pegar('senha')?.focus();
    return;
  }

  try {
    if (cadastro) {
      if (!nome) {
        avisar('Informe seu nome.');
        pegar('nome-conta')?.focus();
        return;
      }

      const resultado = await api.auth.register({ nome, email, senha });

      if (resultado?.requires_email_confirmation || !api.getToken()) {
        avisar('Conta criada. Verifique seu e-mail para confirmar o cadastro e depois entre na sua conta.');
        return;
      }
    } else {
      await api.auth.login(email, senha);
    }

    await carregarDados();
    avisar('Bem-vindo(a)!');

    setTimeout(() => {
      window.location.href = usuarioAtual()?.tipo === 'admin' ? ROTAS.admin : ROTAS.catalogo;
    }, 350);
  } catch (erro) {
    avisar(erro.message || 'Não foi possível concluir a autenticação.');
  }
}
