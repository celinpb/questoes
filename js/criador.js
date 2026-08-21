// ============================================================
// CRIADOR.JS — Painel do professor criador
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
  if (secao === 'minhas-questoes') carregarMinhasQuestoes();
}

// ============================================================
// PAINEL — resumo e designações
// ============================================================
async function carregarPainel() {
  const uid = window.usuarioLogado?.id;
  if (!uid) return;

  // Carrega designações do criador
  const { data: designacoes } = await db
    .from('designacoes')
    .select('curso_id, cursos(nome, sigla)')
    .eq('usuario_id', uid)
    .eq('papel', 'criador');

  document.getElementById('total-designacoes').textContent = designacoes?.length ?? 0;

  // Exibe lista de cursos designados
  const lista = document.getElementById('lista-designacoes');
  if (!designacoes || designacoes.length === 0) {
    lista.innerHTML = '<p style="color:#94A3B8; font-size:14px">Você ainda não foi designado para nenhum curso.</p>';
  } else {
    lista.innerHTML = designacoes.map(d => `
      <div style="display:flex; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid #E2E8F0">
        <span class="badge badge-criador">${d.cursos.sigla}</span>
        <span style="font-size:14px">${d.cursos.nome}</span>
      </div>
    `).join('');
  }

  // Carrega contadores das questões
  const { data: questoes } = await db
    .from('questoes')
    .select('status')
    .eq('criador_id', uid);

  if (questoes) {
    document.getElementById('total-rascunhos').textContent =
      questoes.filter(q => q.status === 'rascunho').length;
    document.getElementById('total-aguardando').textContent =
      questoes.filter(q => q.status === 'aguardando_avaliacao').length;
    document.getElementById('total-aprovadas').textContent =
      questoes.filter(q => q.status === 'aprovada').length;
  }
}

// ============================================================
// MINHAS QUESTÕES
// ============================================================
async function carregarMinhasQuestoes() {
  const uid = window.usuarioLogado?.id;
  const tbody = document.getElementById('tabela-minhas-questoes');
  tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#94A3B8; padding:24px">Carregando...</td></tr>';

  const { data: questoes, error } = await db
    .from('questoes')
    .select('*, cursos(nome)')
    .eq('criador_id', uid)
    .order('criado_em', { ascending: false });

  if (error || !questoes || questoes.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#94A3B8; padding:24px">Nenhuma questão cadastrada ainda.</td></tr>';
    return;
  }

  tbody.innerHTML = questoes.map(q => `
    <tr>
      <td><code style="font-size:12px; background:#F1F5F9; padding:2px 6px; border-radius:4px">${q.codigo || '—'}</code></td>
      <td>${q.cursos?.nome || '—'}</td>
      <td>${labelTipo(q.tipo)}</td>
      <td>${labelDificuldade(q.dificuldade)}</td>
      <td>${labelStatus(q.status)}</td>
      <td style="font-size:13px; color:#64748B">${q.prazo ? new Date(q.prazo).toLocaleDateString('pt-BR') : '—'}</td>
      <td>
        <button class="btn-icone" title="Ver / Editar" onclick="verQuestao('${q.id}')">👁️</button>
      </td>
    </tr>
  `).join('');
}

function verQuestao(id) {
  // Será implementado na próxima etapa (editor de questões)
  alert('Visualização detalhada será implementada na próxima etapa.');
}

// ============================================================
// HELPERS — Labels formatados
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
    rascunho:             '<span class="badge badge-inativo">Rascunho</span>',
    aguardando_avaliacao: '<span class="badge badge-coord">Aguard. avaliação</span>',
    em_correcao:          '<span class="badge badge-criador">Em correção</span>',
    aprovada:             '<span class="badge badge-ativo">Aprovada</span>',
    descartada:           '<span class="badge badge-inativo">Descartada</span>',
    encerrada:            '<span class="badge badge-inativo">Encerrada</span>'
  };
  return map[s] || s;
}

// ============================================================
// INICIALIZAÇÃO
// ============================================================
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(carregarPainel, 600);
});
