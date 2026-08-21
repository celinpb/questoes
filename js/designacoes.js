// ============================================================
// DESIGNACOES.JS — Gestão de designações pelo coordenador
// Quais professores são criadores/avaliadores em cada curso
// ============================================================

let cursoDesignacaoSelecionado = null;

// ============================================================
// INICIALIZAÇÃO
// ============================================================
async function iniciarModuloDesignacoes() {
  await carregarCursosDesignacao();
  document.getElementById('painel-designacoes-detalhe').classList.add('escondido');
}

// ============================================================
// LISTA DE CURSOS (painel esquerdo)
// ============================================================
async function carregarCursosDesignacao() {
  const container = document.getElementById('lista-cursos-designacao');
  container.innerHTML = '<p style="color:#94A3B8;font-size:13px;padding:8px">Carregando...</p>';

  const { data: cursos, error } = await db
    .from('cursos')
    .select('id, nome, sigla, ativo')
    .eq('ativo', true)
    .order('nome');

  if (error || !cursos || cursos.length === 0) {
    container.innerHTML = '<p style="color:#94A3B8;font-size:13px;padding:8px">Nenhum curso ativo encontrado.</p>';
    return;
  }

  container.innerHTML = cursos.map(c => `
    <div class="item-arvore ${cursoDesignacaoSelecionado?.id === c.id ? 'ativo' : ''}"
         onclick="selecionarCursoDesignacao(${JSON.stringify(c).replace(/"/g, '&quot;')})">
      <span class="badge badge-coord" style="margin-right:8px">${c.sigla}</span>
      <span style="font-size:14px">${c.nome}</span>
    </div>
  `).join('');
}

async function selecionarCursoDesignacao(curso) {
  cursoDesignacaoSelecionado = curso;
  await carregarCursosDesignacao(); // atualiza seleção visual
  await carregarDesignacoesDoCurso(curso.id);
  document.getElementById('titulo-curso-designacao').textContent = curso.nome;
  document.getElementById('painel-designacoes-detalhe').classList.remove('escondido');
}

// ============================================================
// DESIGNAÇÕES DO CURSO SELECIONADO
// ============================================================
async function carregarDesignacoesDoCurso(cursoId) {
  await carregarDesignacoesPorPapel(cursoId, 'criador', 'tabela-criadores');
  await carregarDesignacoesPorPapel(cursoId, 'avaliador', 'tabela-avaliadores');
}

async function carregarDesignacoesPorPapel(cursoId, papel, tbodyId) {
  const tbody = document.getElementById(tbodyId);
  tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;color:#94A3B8;padding:16px">Carregando...</td></tr>';

  const { data, error } = await db
    .from('designacoes')
    .select('*, usuarios(nome, email)')
    .eq('curso_id', cursoId)
    .eq('papel', papel)
    .order('criado_em');

  if (error) {
    tbody.innerHTML = '<tr><td colspan="3" style="color:red;padding:12px">Erro ao carregar.</td></tr>';
    return;
  }

  if (!data || data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;color:#94A3B8;padding:16px">Nenhum ${papel} designado.</td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(d => `
    <tr>
      <td><strong>${d.usuarios?.nome || '—'}</strong></td>
      <td style="color:#64748B;font-size:13px">${d.usuarios?.email || '—'}</td>
      <td>
        ${papel === 'criador' ? `
          <label style="display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer">
            <input type="checkbox" ${d.pode_ver_questoes_alheias ? 'checked' : ''}
              onchange="alterarVisibilidade('${d.id}', this.checked)" />
            Ver questões alheias
          </label>
        ` : ''}
      </td>
      <td>
        <button class="btn-icone" title="Remover designação" onclick="removerDesignacao('${d.id}', '${papel}')">🗑️</button>
      </td>
    </tr>
  `).join('');
}

// ============================================================
// ADICIONAR DESIGNAÇÃO
// ============================================================
async function abrirModalDesignacao(papel) {
  document.getElementById('modal-designacao-papel').value = papel;
  document.getElementById('modal-designacao-titulo').textContent =
    papel === 'criador' ? 'Designar professor criador' : 'Designar professor avaliador';

  // Carrega professores com o papel correto que ainda não estão designados neste curso no papel oposto
  const { data: usuarios } = await db
    .from('usuarios')
    .select('id, nome, email, papel_criador, papel_avaliador')
    .eq(papel === 'criador' ? 'papel_criador' : 'papel_avaliador', true)
    .eq('ativo', true)
    .order('nome');

  // Filtra quem já está designado no papel oposto neste curso
  const papelOposto = papel === 'criador' ? 'avaliador' : 'criador';
  const { data: jaDesignados } = await db
    .from('designacoes')
    .select('usuario_id')
    .eq('curso_id', cursoDesignacaoSelecionado.id);

  const idsJaDesignados = (jaDesignados || []).map(d => d.usuario_id);

  const select = document.getElementById('campo-usuario-designacao');
  const disponiveis = (usuarios || []).filter(u => !idsJaDesignados.includes(u.id));

  if (disponiveis.length === 0) {
    select.innerHTML = '<option value="">Nenhum professor disponível</option>';
  } else {
    select.innerHTML = '<option value="">Selecione um professor...</option>' +
      disponiveis.map(u => `<option value="${u.id}">${u.nome} (${u.email})</option>`).join('');
  }

  esconderMsg('msg-modal-designacao');
  document.getElementById('campo-visibilidade-criador').classList.toggle('escondido', papel !== 'criador');
  document.getElementById('modal-designacao').classList.remove('escondido');
}

async function salvarDesignacao() {
  const usuarioId = document.getElementById('campo-usuario-designacao').value;
  const papel = document.getElementById('modal-designacao-papel').value;
  const podeVer = document.getElementById('campo-pode-ver-alheias').checked;

  if (!usuarioId) { mostrarMsg('msg-modal-designacao', 'Selecione um professor.', 'erro'); return; }

  const { error } = await db.from('designacoes').insert({
    curso_id: cursoDesignacaoSelecionado.id,
    usuario_id: usuarioId,
    papel,
    pode_ver_questoes_alheias: papel === 'criador' ? podeVer : false,
    criado_por: window.usuarioLogado.id
  });

  if (error) {
    const msg = error.message.includes('exclusividade')
      ? 'Este professor já está designado no papel oposto neste curso.'
      : 'Erro ao salvar: ' + error.message;
    mostrarMsg('msg-modal-designacao', msg, 'erro');
    return;
  }

  fecharModal('modal-designacao');
  await carregarDesignacoesDoCurso(cursoDesignacaoSelecionado.id);
}

// ============================================================
// REMOVER DESIGNAÇÃO
// ============================================================
async function removerDesignacao(id, papel) {
  if (!confirm(`Deseja remover esta designação de ${papel}?`)) return;

  const { error } = await db.from('designacoes').delete().eq('id', id);

  if (error) { alert('Erro ao remover: ' + error.message); return; }

  await carregarDesignacoesDoCurso(cursoDesignacaoSelecionado.id);
}

// ============================================================
// ALTERAR VISIBILIDADE CRUZADA
// ============================================================
async function alterarVisibilidade(id, valor) {
  await db.from('designacoes').update({ pode_ver_questoes_alheias: valor }).eq('id', id);
}

// ============================================================
// HELPERS
// ============================================================
function fecharModal(id) {
  document.getElementById(id).classList.add('escondido');
}

function mostrarMsg(id, msg, tipo) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = tipo === 'erro' ? 'mensagem-erro' : 'mensagem-sucesso';
  el.classList.remove('escondido');
}

function esconderMsg(id) {
  document.getElementById(id)?.classList.add('escondido');
}
