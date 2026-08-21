// ============================================================
// GUARD.JS — Protege páginas internas contra acesso sem login
// Inclua este script em todas as páginas internas (após supabase-config.js)
// ============================================================

(async () => {
  const { data: { session } } = await db.auth.getSession();

  if (!session) {
    window.location.href = '../index.html';
    return;
  }

  // Disponibiliza o usuário logado globalmente
  window.usuarioLogado = session.user;

  // Carrega dados do perfil
  const { data: perfil } = await db
    .from('usuarios')
    .select('*')
    .eq('id', session.user.id)
    .single();

  window.perfilUsuario = perfil;

  // Mostra o nome na sidebar
  const infoEl = document.getElementById('info-usuario');
  if (infoEl && perfil) {
    infoEl.textContent = perfil.nome || perfil.email;
  }

  // Verifica se o usuário tem permissão para estar nesta página
  const pagina = window.location.pathname;
  if (pagina.includes('coordenador') && !perfil?.papel_coordenador) {
    window.location.href = '../index.html';
  } else if (pagina.includes('criador') && !perfil?.papel_criador) {
    window.location.href = '../index.html';
  } else if (pagina.includes('avaliador') && !perfil?.papel_avaliador) {
    window.location.href = '../index.html';
  }
})();

// Função de logout usada em todos os painéis
async function sair() {
  await db.auth.signOut();
  window.location.href = '../index.html';
}
