// ============================================================
// NOTIFICACOES.JS — Painel de notificações (todos os perfis)
// ============================================================

// ============================================================
// CARREGAR NOTIFICAÇÕES
// ============================================================
async function carregarNotificacoes() {
  const uid = window.usuarioLogado?.id;
  const container = document.getElementById('lista-notificacoes');
  if (!container) return;

  container.innerHTML = '<p style="color:#94A3B8;font-size:14px">Carregando...</p>';

  const { data, error } = await db
    .from('notificacoes')
    .select('*')
    .eq('destinatario_id', uid)
    .order('criada_em', { ascending: false })
    .limit(50);

  if (error || !data || data.length === 0) {
    container.innerHTML = '<p style="color:#94A3B8;font-size:14px">Nenhuma notificação por enquanto.</p>';
    atualizarBadge(0);
    return;
  }

  const naoLidas = data.filter(n => !n.lida).length;
  atualizarBadge(naoLidas);

  container.innerHTML = data.map(n => `
    <div class="item-notificacao ${n.lida ? '' : 'nao-lida'}" id="notif-${n.id}">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px">
        <div style="flex:1">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
            <span style="font-size:16px">${iconeTipo(n.tipo)}</span>
            <span style="font-size:14px;font-weight:${n.lida ? '400' : '600'};color:var(--cor-texto)">${n.mensagem}</span>
          </div>
          <div style="font-size:12px;color:#94A3B8">${new Date(n.criada_em).toLocaleString('pt-BR')}</div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0">
          ${n.questao_id ? `<button class="btn-icone" title="Ver questão" onclick="irParaQuestao('${n.questao_id}', '${n.tipo}')">🔗</button>` : ''}
          ${!n.lida ? `<button class="btn-icone" title="Marcar como lida" onclick="marcarLida('${n.id}')">✓</button>` : ''}
        </div>
      </div>
    </div>
  `).join('');
}

// ============================================================
// BADGE DE NOTIFICAÇÕES NÃO LIDAS
// ============================================================
async function atualizarBadgeNotificacoes() {
  const uid = window.usuarioLogado?.id;
  if (!uid) return;

  const { count } = await db
    .from('notificacoes')
    .select('id', { count: 'exact', head: true })
    .eq('destinatario_id', uid)
    .eq('lida', false);

  atualizarBadge(count || 0);
}

function atualizarBadge(count) {
  const badge = document.getElementById('badge-notif');
  if (!badge) return;
  if (count > 0) {
    badge.textContent = count > 99 ? '99+' : count;
    badge.classList.remove('escondido');
  } else {
    badge.classList.add('escondido');
  }
}

// ============================================================
// MARCAR COMO LIDA
// ============================================================
async function marcarLida(id) {
  await db.from('notificacoes').update({ lida: true }).eq('id', id);
  const el = document.getElementById('notif-' + id);
  if (el) el.classList.remove('nao-lida');
  await atualizarBadgeNotificacoes();

  // Remove o botão de marcar como lida
  const btn = el?.querySelector('button[title="Marcar como lida"]');
  if (btn) btn.remove();
}

async function marcarTodasLidas() {
  const uid = window.usuarioLogado?.id;
  await db.from('notificacoes').update({ lida: true })
    .eq('destinatario_id', uid).eq('lida', false);
  await carregarNotificacoes();
}

// ============================================================
// NAVEGAR PARA A QUESTÃO RELACIONADA
// ============================================================
function irParaQuestao(questaoId, tipo) {
  // Redireciona conforme o tipo de notificação e o perfil atual
  const pagina = window.location.pathname;

  if (pagina.includes('coordenador')) {
    mostrarSecao('questoes');
    if (typeof abrirQuestaoCoord === 'function') abrirQuestaoCoord(questaoId);
  } else if (pagina.includes('criador')) {
    if (typeof iniciarEditor === 'function') iniciarEditor(questaoId);
  } else if (pagina.includes('avaliador')) {
    if (typeof avaliarQuestao === 'function') avaliarQuestao(questaoId);
  }
}

// ============================================================
// HELPERS
// ============================================================
function iconeTipo(tipo) {
  const map = {
    nova_designacao:         '📋',
    questao_submetida:       '📤',
    questao_devolvida:       '↩️',
    questao_aprovada:        '✅',
    questao_descartada:      '🗑️',
    prazo_proximo:           '⏰',
    palavra_final_solicitada:'⚖️',
  };
  return map[tipo] || '🔔';
}

// ============================================================
// POLLING — verifica novas notificações a cada 60 segundos
// ============================================================
let pollingInterval = null;

function iniciarPollingNotificacoes() {
  atualizarBadgeNotificacoes();
  pollingInterval = setInterval(atualizarBadgeNotificacoes, 60000);
}

function pararPollingNotificacoes() {
  if (pollingInterval) clearInterval(pollingInterval);
}
