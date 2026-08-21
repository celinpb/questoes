// ============================================================
// AUTH.JS — Login, logout e redirecionamento por papel
// ============================================================

const btnEntrar = document.getElementById('btn-entrar');
const campoEmail = document.getElementById('email');
const campoSenha = document.getElementById('senha');
const divErro = document.getElementById('mensagem-erro');

// Ao carregar a página, verifica se o usuário já está logado
window.addEventListener('DOMContentLoaded', async () => {
  const { data: { session } } = await db.auth.getSession();
  if (session) {
    await redirecionarPorPapel(session.user.id);
  }
});

// Login ao clicar no botão
btnEntrar.addEventListener('click', async () => {
  const email = campoEmail.value.trim();
  const senha = campoSenha.value;

  if (!email || !senha) {
    mostrarErro('Preencha o e-mail e a senha.');
    return;
  }

  btnEntrar.disabled = true;
  btnEntrar.textContent = 'Entrando...';

  const { data, error } = await db.auth.signInWithPassword({ email, password: senha });

  if (error) {
    mostrarErro('E-mail ou senha incorretos. Tente novamente.');
    btnEntrar.disabled = false;
    btnEntrar.textContent = 'Entrar';
    return;
  }

  await redirecionarPorPapel(data.user.id);
});

// Permite login ao pressionar Enter
campoSenha.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') btnEntrar.click();
});

// Redireciona o usuário para o painel correto com base no papel
async function redirecionarPorPapel(uid) {
  const { data: usuario, error } = await db
    .from('usuarios')
    .select('papel_coordenador, papel_criador, papel_avaliador, ativo')
    .eq('id', uid)
    .single();

  if (error || !usuario) {
    mostrarErro('Não foi possível carregar seu perfil. Contate o coordenador.');
    await db.auth.signOut();
    return;
  }

  if (!usuario.ativo) {
    mostrarErro('Sua conta está desativada. Contate o coordenador.');
    await db.auth.signOut();
    return;
  }

  // Prioridade: coordenador > avaliador > criador
  if (usuario.papel_coordenador) {
    window.location.href = 'paginas/coordenador.html';
  } else if (usuario.papel_avaliador) {
    window.location.href = 'paginas/avaliador.html';
  } else if (usuario.papel_criador) {
    window.location.href = 'paginas/criador.html';
  } else {
    mostrarErro('Seu usuário não possui papel atribuído. Contate o coordenador.');
    await db.auth.signOut();
  }
}

function mostrarErro(msg) {
  divErro.textContent = msg;
  divErro.classList.remove('escondido');
}
