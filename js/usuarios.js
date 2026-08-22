// ============================================================
// USUARIOS.JS — CRUD de usuários para o coordenador
// ============================================================

let usuarioEmEdicao = null;

// ============================================================
// CARREGAR E EXIBIR USUÁRIOS
// ============================================================
async function carregarUsuarios() {
  const tbody = document.getElementById('tabela-usuarios');
  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#94A3B8;padding:24px">Carregando...</td></tr>';

  const { data: usuarios, error } = await db
    .from('usuarios')
    .select('*')
    .order('nome');

  if (error) {
    tbody.innerHTML = '<tr><td colspan="5" style="color:red;padding:16px">Erro ao carregar usuários.</td></tr>';
    return;
  }

  if (!usuarios || usuarios.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#94A3B8;padding:24px">Nenhum usuário cadastrado ainda.</td></tr>';
    return;
  }

  tbody.innerHTML = usuarios.map(u => `
    <tr>
      <td><strong>${u.nome || '—'}</strong></td>
      <td style="color:#64748B">${u.email}</td>
      <td>${badges(u)}</td>
      <td>${u.ativo
        ? '<span class="badge badge-ativo">Ativo</span>'
        : '<span class="badge badge-inativo">Inativo</span>'}</td>
      <td>
        <button class="btn-icone" title="Editar" onclick="abrirModalEditarUsuario('${u.id}')">✏️</button>
      </td>
    </tr>
  `).join('');
}

function badges(u) {
  let b = '';
  if (u.papel_coordenador) b += '<span class="badge badge-coord" style="margin-right:4px">Coord.</span>';
  if (u.papel_criador)     b += '<span class="badge badge-criador" style="margin-right:4px">Criador</span>';
  if (u.papel_avaliador)   b += '<span class="badge badge-avaliador">Avaliador</span>';
  return b || '<span style="color:#94A3B8;font-size:13px">Sem papel</span>';
}

// ============================================================
// MODAL — ABRIR / FECHAR
// ============================================================
function abrirModalNovoUsuario() {
  usuarioEmEdicao = null;
  document.getElementById('modal-usuario-titulo').textContent = 'Novo usuário';
  document.getElementById('campo-nome').value = '';
  document.getElementById('campo-email-modal').value = '';
  document.getElementById('campo-email-modal').disabled = false;
  document.getElementById('campo-senha-modal').value = '';
  document.getElementById('campo-senha-modal').closest('.campo').style.display = '';
  document.getElementById('papel-coordenador').checked = false;
  document.getElementById('papel-criador').checked = false;
  document.getElementById('papel-avaliador').checked = false;
  document.getElementById('campo-ativo').checked = true;
  esconderMensagemModal();
  document.getElementById('modal-usuario').classList.remove('escondido');
}

async function abrirModalEditarUsuario(id) {
  const { data: u, error } = await db.from('usuarios').select('*').eq('id', id).single();
  if (error || !u) { alert('Erro ao carregar usuário.'); return; }

  usuarioEmEdicao = id;
  document.getElementById('modal-usuario-titulo').textContent = 'Editar usuário';
  document.getElementById('campo-nome').value = u.nome || '';
  document.getElementById('campo-email-modal').value = u.email;
  document.getElementById('campo-email-modal').disabled = true;
  document.getElementById('campo-senha-modal').closest('.campo').style.display = 'none'; // senha não editável por aqui
  document.getElementById('papel-coordenador').checked = u.papel_coordenador;
  document.getElementById('papel-criador').checked = u.papel_criador;
  document.getElementById('papel-avaliador').checked = u.papel_avaliador;
  document.getElementById('campo-ativo').checked = u.ativo;
  esconderMensagemModal();
  document.getElementById('modal-usuario').classList.remove('escondido');
}

function fecharModalUsuario() {
  document.getElementById('modal-usuario').classList.add('escondido');
  usuarioEmEdicao = null;
}

// ============================================================
// SALVAR USUÁRIO
// ============================================================
async function salvarUsuario() {
  const nome            = document.getElementById('campo-nome').value.trim();
  const email           = document.getElementById('campo-email-modal').value.trim();
  const senha           = document.getElementById('campo-senha-modal').value;
  const coordenador     = document.getElementById('papel-coordenador').checked;
  const criador         = document.getElementById('papel-criador').checked;
  const avaliador       = document.getElementById('papel-avaliador').checked;
  const ativo           = document.getElementById('campo-ativo').checked;

  if (!nome) { mostrarMensagemModal('Informe o nome do usuário.', 'erro'); return; }

  const btn = document.getElementById('btn-salvar-usuario');
  btn.disabled = true;
  btn.textContent = 'Salvando...';

  try {
    if (usuarioEmEdicao) {
      // ── EDITAR: atualiza apenas o perfil (sem mexer na senha/auth) ──
      const { error } = await db.from('usuarios').update({
        nome,
        papel_coordenador: coordenador,
        papel_criador: criador,
        papel_avaliador: avaliador,
        ativo,
      }).eq('id', usuarioEmEdicao);

      if (error) throw error;

    } else {
      // ── CRIAR: chama a Edge Function com segurança ──
      if (!email) { mostrarMensagemModal('Informe o e-mail.', 'erro'); btn.disabled = false; btn.textContent = 'Salvar'; return; }
      if (senha.length < 6) { mostrarMensagemModal('A senha deve ter pelo menos 6 caracteres.', 'erro'); btn.disabled = false; btn.textContent = 'Salvar'; return; }

      const { data: { session } } = await db.auth.getSession();

      const resp = await fetch(`${SUPABASE_URL}/functions/v1/criar-usuario`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ email, senha, nome, papel_coordenador: coordenador, papel_criador: criador, papel_avaliador: avaliador, ativo }),
      });

      const resultado = await resp.json();
      if (!resp.ok || resultado.error) throw new Error(resultado.error || 'Erro desconhecido.');
    }

    fecharModalUsuario();
    await carregarUsuarios();

  } catch (err) {
    mostrarMensagemModal('Erro ao salvar: ' + (err.message || 'Tente novamente.'), 'erro');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Salvar';
  }
}

// ============================================================
// MENSAGENS
// ============================================================
function mostrarMensagemModal(msg, tipo) {
  const el = document.getElementById('mensagem-modal');
  el.textContent = msg;
  el.className = tipo === 'erro' ? 'mensagem-erro' : 'mensagem-sucesso';
  el.classList.remove('escondido');
}

function esconderMensagemModal() {
  document.getElementById('mensagem-modal')?.classList.add('escondido');
}

// ============================================================
// INICIALIZAÇÃO
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(carregarUsuarios, 500);
});
