// ============================================================
// USUARIOS.JS — CRUD de usuários para o coordenador
// ============================================================

let usuarioEmEdicao = null; // ID do usuário sendo editado (null = novo)

// ============================================================
// NAVEGAÇÃO ENTRE SEÇÕES
// ============================================================
function mostrarSecao(secao) {
  document.querySelectorAll('main section').forEach(s => s.classList.add('escondido'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('ativo'));

  document.getElementById('secao-' + secao).classList.remove('escondido');

  document.querySelectorAll('.nav-item').forEach(btn => {
    if (btn.getAttribute('onclick')?.includes(secao)) btn.classList.add('ativo');
  });

  if (secao === 'usuarios') carregarUsuarios();
}

// ============================================================
// CARREGAR E EXIBIR USUÁRIOS
// ============================================================
async function carregarUsuarios() {
  const tbody = document.getElementById('tabela-usuarios');
  tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#94A3B8; padding:24px">Carregando...</td></tr>';

  const { data: usuarios, error } = await db
    .from('usuarios')
    .select('*')
    .order('nome');

  if (error) {
    tbody.innerHTML = '<tr><td colspan="5" style="color:red; padding:16px">Erro ao carregar usuários.</td></tr>';
    return;
  }

  if (!usuarios || usuarios.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center; color:#94A3B8; padding:24px">Nenhum usuário cadastrado ainda.</td></tr>';
    return;
  }

  tbody.innerHTML = usuarios.map(u => `
    <tr>
      <td><strong>${u.nome || '—'}</strong></td>
      <td style="color:#64748B">${u.email}</td>
      <td>${badges(u)}</td>
      <td>${u.ativo
        ? '<span class="badge badge-ativo">Ativo</span>'
        : '<span class="badge badge-inativo">Inativo</span>'
      }</td>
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
  return b || '<span style="color:#94A3B8; font-size:13px">Sem papel</span>';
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
  document.getElementById('campo-email-modal').disabled = true; // E-mail não pode ser alterado
  document.getElementById('campo-senha-modal').value = '';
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
// SALVAR USUÁRIO (criar ou editar)
// ============================================================
async function salvarUsuario() {
  const nome = document.getElementById('campo-nome').value.trim();
  const email = document.getElementById('campo-email-modal').value.trim();
  const senha = document.getElementById('campo-senha-modal').value;
  const coordenador = document.getElementById('papel-coordenador').checked;
  const criador = document.getElementById('papel-criador').checked;
  const avaliador = document.getElementById('papel-avaliador').checked;
  const ativo = document.getElementById('campo-ativo').checked;

  if (!nome) { mostrarMensagemModal('Informe o nome do usuário.', 'erro'); return; }
  if (!usuarioEmEdicao && !email) { mostrarMensagemModal('Informe o e-mail.', 'erro'); return; }
  if (!usuarioEmEdicao && senha.length < 6) { mostrarMensagemModal('A senha deve ter pelo menos 6 caracteres.', 'erro'); return; }

  const btn = document.getElementById('btn-salvar-usuario');
  btn.disabled = true;
  btn.textContent = 'Salvando...';

  try {
    if (usuarioEmEdicao) {
      // ---- EDITAR ----
      const { error } = await db.from('usuarios').update({
        nome,
        papel_coordenador: coordenador,
        papel_criador: criador,
        papel_avaliador: avaliador,
        ativo
      }).eq('id', usuarioEmEdicao);

      if (error) throw error;

    } else {
      // ---- CRIAR ----
      // 1. Cria o usuário no Auth do Supabase
      const { data: authData, error: authError } = await db.auth.admin
        ? await db.auth.admin.createUser({ email, password: senha, email_confirm: true })
        : await criarUsuarioViaFuncao(email, senha);

      if (authError) throw authError;

      const uid = authData?.user?.id;
      if (!uid) throw new Error('Não foi possível obter o ID do usuário criado.');

      // 2. Salva o perfil na tabela usuarios
      const { error: dbError } = await db.from('usuarios').insert({
        id: uid,
        nome,
        email,
        papel_coordenador: coordenador,
        papel_criador: criador,
        papel_avaliador: avaliador,
        ativo
      });

      if (dbError) throw dbError;
    }

    fecharModalUsuario();
    await carregarUsuarios();

  } catch (err) {
    console.error(err);
    mostrarMensagemModal('Erro ao salvar: ' + (err.message || 'Tente novamente.'), 'erro');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Salvar';
  }
}

// ============================================================
// CRIAÇÃO DE USUÁRIO — via signup (sem Admin API)
// O coordenador usa o fluxo padrão de signup quando não há Admin SDK
// ============================================================
async function criarUsuarioViaFuncao(email, senha) {
  // Cria o usuário via signup padrão
  const resultado = await db.auth.signUp({
    email,
    password: senha
  });
  return resultado;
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
  const el = document.getElementById('mensagem-modal');
  el.classList.add('escondido');
}

// ============================================================
// INICIALIZAÇÃO
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
  // Aguarda o guard.js terminar de carregar o perfil
  setTimeout(carregarUsuarios, 500);
});
