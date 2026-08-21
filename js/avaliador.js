// ============================================================
// AVALIADOR.JS — Painel do professor avaliador
// ============================================================

// ============================================================
// NAVEGAÇÃO
// ============================================================
function mostrarSecao(secao) {
  document.querySelectorAll('main section').forEach(s => s.classList.add('escondido'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('ativo'));
  document.getElementById('secao-' + secao).classList.remove('escondido');
  document.querySelectorAll('.nav-item').forEach(btn => {
    if (btn.getAttribute('onclick')?.includes(secao)) btn.classList.add('ativo');
  });

  if (secao === 'painel') carregarPainel();
  if (secao === 'fila') carregarFila();
}

// ============================================================
// PAINEL — resumo
// ============================================================
async function carregarPainel() {
  const uid = window.usuarioLogado?.id;
  if (!uid) return;

  // Busca os cursos em que o usuário é avaliador
  const { data: designacoes } = await db
    .from('designacoes')
    .select('curso_id')
    .eq('usuario_id', uid)
    .eq('papel', 'avaliador');

  const cursoIds = (designacoes || []).map(d => d.curso_id);

  if (cursoIds.length === 0) {
    document.getElementById('total-pendentes').textContent = 0;
    document.getElementById('total-avaliadas').textContent = 0;
    document.getElementById('total-devolvidas').textContent = 0;
    document.getElementById('lista-pendentes').innerHTML =
      '<p style="color:#94A3B8; font-size:14px">Você ainda não foi designado como avaliador em nenhum curso.</p>';
    return;
  }

  // Questões aguardando avaliação nos cursos designados
  const { data: pendentes } = await db
    .from('questoes')
    .select('*, cursos(nome, sigla), usuarios!criador_id(nome)')
    .in('curso_id', cursoIds)
    .eq('status', 'aguardando_avaliacao')
    .order('criado_em', { ascending: true });

  document.getElementById('total-pendentes').textContent = pendentes?.length ?? 0;

  // Aprovadas por este avaliador
  const { data: avaliadas } = await db
    .from('questoes')
    .select('id')
    .in('curso_id', cursoIds)
    .eq('avaliador_id', uid)
    .eq('status', 'aprovada');

  document.getElementById('total-avaliadas').textContent = avaliadas?.length ?? 0;

  // Devolvidas por este avaliador
  const { data: devolvidas } = await db
    .from('questoes')
    .select('id')
    .in('curso_id', cursoIds)
    .eq('avaliador_id', uid)
    .eq('status', 'em_correcao');

  document.getElementById('total-devolvidas').textContent = devolvidas?.length ?? 0;

  // Lista de pendentes no painel
  const lista = document.getElementById('lista-pendentes');
  if (!pendentes || pendentes.length === 0) {
    lista.innerHTML = '<p style="color:#94A3B8; font-size:14px">Nenhuma questão aguardando avaliação no momento. ✅</p>';
    return;
  }

  lista.innerHTML = pendentes.slice(0, 5).map(q => `
    <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px 0; border-bottom:1px solid #E2E8F0; flex-wrap:wrap">
      <div>
        <code style="font-size:12px; background:#F1F5F9; padding:2px 6px; border-radius:4px">${q.codigo || '—'}</code>
        <span style="font-size:13px; color:#64748B; margin-left:8px">${q.cursos?.nome}</span>
        <div style="font-size:12px; color:#94A3B8; margin-top:2px">Criador: ${q.usuarios?.nome || '—'}</div>
      </div>
      <button class="btn-secundario" style="font-size:13px; padding:6px 14px" onclick="avaliarQuestao('${q.id}')">
        Avaliar
      </button>
    </div>
  `).join('') + (pendentes.length > 5 ? `
    <p style="text-align:center; margin-top:12px; font-size:13px; color:#64748B">
      E mais ${pendentes.length - 5} questão(ões). 
      <button onclick="mostrarSecao('fila')" style="background:none; border:none; color:#2563EB; cursor:pointer; font-size:13px; font-weight:600">Ver todas →</button>
    </p>
  ` : '');
}

// ============================================================
// FILA DE AVALIAÇÃO
// ============================================================
async function carregarFila() {
  const uid = window.usuarioLogado?.id;
  const tbody = document.getElementById('tabela-fila');
  tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#94A3B8; padding:24px">Carregando...</td></tr>';

  const { data: designacoes } = await db
    .from('designacoes')
    .select('curso_id')
    .eq('usuario_id', uid)
    .eq('papel', 'avaliador');

  const cursoIds = (designacoes || []).map(d => d.curso_id);

  if (cursoIds.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#94A3B8; padding:24px">Você não está designado como avaliador em nenhum curso.</td></tr>';
    return;
  }

  const { data: questoes, error } = await db
    .from('questoes')
    .select('*, cursos(nome), usuarios!criador_id(nome)')
    .in('curso_id', cursoIds)
    .in('status', ['aguardando_avaliacao', 'em_correcao'])
    .order('criado_em', { ascending: true });

  if (error || !questoes || questoes.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#94A3B8; padding:24px">Nenhuma questão na fila no momento.</td></tr>';
    return;
  }

  tbody.innerHTML = questoes.map(q => `
    <tr>
      <td><code style="font-size:12px; background:#F1F5F9; padding:2px 6px; border-radius:4px">${q.codigo || '—'}</code></td>
      <td>${q.cursos?.nome || '—'}</td>
      <td style="font-size:13px; color:#64748B">${q.usuarios?.nome || '—'}</td>
      <td>${labelTipo(q.tipo)}</td>
      <td>${labelDificuldade(q.dificuldade)}</td>
      <td>${labelStatus(q.status)}</td>
      <td>
        <button class="btn-secundario" style="font-size:13px; padding:6px 12px" onclick="avaliarQuestao('${q.id}')">
          Avaliar
        </button>
      </td>
    </tr>
  `).join('');
}

function avaliarQuestao(id) {
  // Será implementado na próxima etapa (fluxo de avaliação)
  alert('O fluxo de avaliação será implementado na próxima etapa.');
}

// ============================================================
// HELPERS
// ============================================================
function labelTipo(tipo) {
  const map = {
    multipla_escolha: 'Múltipla escolha',
    verdadeiro_falso: 'Verdadeiro/Falso',
    dissertativa: 'Dissertativa',
    preenchimento_lacunas: 'Preench. lacunas'
  };
  return map[tipo] || tipo;
}

function labelDificuldade(d) {
  const map = {
    facil:  '<span class="badge badge-ativo">Fácil</span>',
    medio:  '<span class="badge badge-coord">Médio</span>',
    dificil:'<span class="badge badge-criador">Difícil</span>'
  };
  return map[d] || d;
}

function labelStatus(s) {
  const map = {
    aguardando_avaliacao: '<span class="badge badge-coord">Aguard. avaliação</span>',
    em_correcao:          '<span class="badge badge-criador">Em correção</span>'
  };
  return map[s] || s;
}

// ============================================================
// INICIALIZAÇÃO
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(carregarPainel, 600);
});
