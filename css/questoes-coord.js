// ============================================================
// QUESTOES-COORD.JS — Visão geral de questões + palavra final
// ============================================================

let questaoDetalheCoordenador = null;

// ============================================================
// INICIALIZAÇÃO
// ============================================================
async function iniciarModuloQuestoesCoord() {
  await preencherFiltroCursos();
  await carregarQuestoesCoord();
  await verificarPalavraFinal();
}

// ============================================================
// FILTRO DE CURSOS
// ============================================================
async function preencherFiltroCursos() {
  const select = document.getElementById('filtro-coord-curso');
  if (select.options.length > 1) return; // já preenchido

  const { data } = await db.from('cursos').select('id, nome, sigla').order('nome');
  if (data) {
    data.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.id;
      opt.textContent = `${c.sigla} — ${c.nome}`;
      select.appendChild(opt);
    });
  }
}

// ============================================================
// TABELA DE QUESTÕES
// ============================================================
async function carregarQuestoesCoord() {
  const tbody = document.getElementById('tabela-questoes-coord');
  tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#94A3B8;padding:24px">Carregando...</td></tr>';

  const cursoId = document.getElementById('filtro-coord-curso').value;
  const status  = document.getElementById('filtro-coord-status').value;

  let query = db.from('questoes')
    .select('*, cursos(nome,sigla), usuarios!criador_id(nome)')
    .order('criado_em', { ascending: false });

  if (cursoId) query = query.eq('curso_id', cursoId);
  if (status)  query = query.eq('status', status);

  const { data: questoes, error } = await query;

  if (error || !questoes || questoes.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#94A3B8;padding:24px">Nenhuma questão encontrada.</td></tr>';
    return;
  }

  const tipoLabel   = { multipla_escolha:'Múlt. escolha', verdadeiro_falso:'V/F', dissertativa:'Dissertativa', preenchimento_lacunas:'Lacunas' };
  const difLabel    = { facil:'<span class="badge badge-ativo">Fácil</span>', medio:'<span class="badge badge-coord">Médio</span>', dificil:'<span class="badge badge-criador">Difícil</span>' };
  const statusLabel = {
    rascunho:             '<span class="badge badge-inativo">Rascunho</span>',
    aguardando_avaliacao: '<span class="badge badge-coord">Aguard. avaliação</span>',
    em_correcao:          '<span class="badge badge-criador">Em correção</span>',
    aprovada:             '<span class="badge badge-ativo">Aprovada</span>',
    descartada:           '<span style="background:#FEF2F2;color:#DC2626;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600">Descartada</span>',
    encerrada:            '<span class="badge badge-inativo">Encerrada</span>',
  };

  tbody.innerHTML = questoes.map(q => `
    <tr>
      <td><code style="font-size:12px;background:#F1F5F9;padding:2px 6px;border-radius:4px">${q.codigo || '—'}</code></td>
      <td>${q.cursos?.nome || '—'}</td>
      <td style="font-size:13px;color:#64748B">${q.usuarios?.nome || '—'}</td>
      <td style="font-size:13px">${tipoLabel[q.tipo] || q.tipo}</td>
      <td>${difLabel[q.dificuldade] || '—'}</td>
      <td>${statusLabel[q.status] || q.status}</td>
      <td>
        <button class="btn-icone" title="${q.status === 'descartada' ? 'Palavra final' : 'Ver detalhes'}"
          onclick="abrirQuestaoCoord('${q.id}')">
          ${q.status === 'descartada' ? '⚖️' : '👁️'}
        </button>
      </td>
    </tr>`).join('');
}

// ============================================================
// VERIFICAR QUESTÕES DESCARTADAS (palavra final)
// ============================================================
async function verificarPalavraFinal() {
  const { data } = await db.from('questoes')
    .select('id, codigo, enunciado, criado_em, usuarios!criador_id(nome)')
    .eq('status', 'descartada')
    .order('criado_em', { ascending: true });

  const card = document.getElementById('card-palavra-final');
  const lista = document.getElementById('lista-palavra-final');

  if (!data || data.length === 0) {
    card.classList.add('escondido');
    return;
  }

  card.classList.remove('escondido');
  lista.innerHTML = data.map(q => `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid #FCA5A5;flex-wrap:wrap">
      <div>
        <code style="font-size:12px;background:#FEF2F2;padding:2px 6px;border-radius:4px;color:#DC2626">${q.codigo || '—'}</code>
        <span style="font-size:13px;color:#64748B;margin-left:8px">${q.enunciado?.substring(0,80)}${q.enunciado?.length > 80 ? '…' : ''}</span>
        <div style="font-size:12px;color:#94A3B8;margin-top:2px">Criador: ${q.usuarios?.nome || '—'}</div>
      </div>
      <button class="btn-perigo" style="font-size:13px;padding:6px 14px" onclick="abrirQuestaoCoord('${q.id}')">
        Dar palavra final →
      </button>
    </div>`).join('');
}

// ============================================================
// ABRIR DETALHE DE UMA QUESTÃO
// ============================================================
async function abrirQuestaoCoord(id) {
  const { data: q, error } = await db.from('questoes')
    .select('*, cursos(nome,sigla), unidades(nome), licoes(nome), componentes(nome), habilidades(descricao), usuarios!criador_id(nome)')
    .eq('id', id).single();

  if (error || !q) { alert('Erro ao carregar questão.'); return; }
  questaoDetalheCoordenador = q;

  document.getElementById('detalhe-codigo').textContent = q.codigo || '—';
  document.getElementById('detalhe-criador').textContent = q.usuarios?.nome || '—';
  document.getElementById('detalhe-estrutura').textContent =
    `${q.cursos?.nome} › ${q.unidades?.nome} › ${q.licoes?.nome} › ${q.componentes?.nome}`;
  document.getElementById('detalhe-enunciado').textContent = q.enunciado;

  // Histórico
  const { data: hist } = await db.from('historico_questoes')
    .select('*, usuarios!autor_id(nome)')
    .eq('questao_id', id)
    .order('criado_em', { ascending: false });

  const acaoLabel = {
    criou:'Criou', editou:'Editou', submeteu:'Submeteu', aprovou:'Aprovou',
    editou_e_aprovou:'Editou e aprovou', devolveu:'Devolveu', descartou:'Descartou',
    resubmeteu:'Resubmeteu', encerrou:'Encerrou', palavra_final_aprovou:'Coordenador aprovou',
  };

  document.getElementById('detalhe-historico').innerHTML = (hist || []).map(h => `
    <div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--cor-borda)">
      <div style="width:8px;height:8px;border-radius:50%;background:var(--cor-primaria);margin-top:5px;flex-shrink:0"></div>
      <div>
        <div style="font-size:13px;font-weight:600">${acaoLabel[h.acao] || h.acao}</div>
        <div style="font-size:12px;color:#64748B">${h.usuarios?.nome || '—'} · ${new Date(h.criado_em).toLocaleString('pt-BR')}</div>
        ${h.comentario ? `<div style="font-size:13px;color:#475569;margin-top:4px;padding:6px 10px;background:var(--cor-fundo);border-radius:6px">"${h.comentario}"</div>` : ''}
      </div>
    </div>`).join('') || '<p style="color:#94A3B8;font-size:13px">Sem histórico.</p>';

  // Mostra/esconde ações de palavra final
  document.getElementById('acoes-palavra-final').classList.toggle('escondido', q.status !== 'descartada');
  document.getElementById('coord-comentario').value = '';

  document.getElementById('painel-detalhe-questao').classList.remove('escondido');
  document.getElementById('painel-detalhe-questao').scrollIntoView({ behavior: 'smooth' });
}

function fecharDetalheQuestao() {
  document.getElementById('painel-detalhe-questao').classList.add('escondido');
  questaoDetalheCoordenador = null;
}

// ============================================================
// PALAVRA FINAL DO COORDENADOR
// ============================================================
async function palavraFinal(decisao) {
  const q = questaoDetalheCoordenador;
  const uid = window.usuarioLogado?.id;
  const comentario = document.getElementById('coord-comentario').value.trim();

  const confirmar = {
    aprovar:  'Aprovar esta questão assim mesmo?',
    nova:     'Encerrar esta questão e solicitar que o criador faça uma nova?',
    encerrar: 'Encerrar esta questão sem substituição?',
  };
  if (!confirm(confirmar[decisao])) return;

  const novoStatus   = decisao === 'aprovar' ? 'aprovada' : 'encerrada';
  const acaoHistorico = decisao === 'aprovar' ? 'palavra_final_aprovou' : 'encerrou';

  const { error } = await db.from('questoes')
    .update({ status: novoStatus, avaliador_id: uid })
    .eq('id', q.id);

  if (error) { alert('Erro: ' + error.message); return; }

  await db.from('historico_questoes').insert({
    questao_id: q.id, autor_id: uid, acao: acaoHistorico,
    comentario: comentario || null,
  });

  // Notifica o criador
  const msgMap = {
    aprovar:  `Sua questão ${q.codigo} foi aprovada pela coordenação.`,
    nova:     `Sua questão ${q.codigo} foi encerrada. A coordenação solicita uma nova questão para esta habilidade.`,
    encerrar: `Sua questão ${q.codigo} foi encerrada pela coordenação.`,
  };
  await db.from('notificacoes').insert({
    destinatario_id: q.criador_id,
    tipo: decisao === 'aprovar' ? 'questao_aprovada' : 'questao_descartada',
    mensagem: msgMap[decisao],
    questao_id: q.id,
  });

  alert('Decisão registrada com sucesso!');
  fecharDetalheQuestao();
  await carregarQuestoesCoord();
  await verificarPalavraFinal();
}
