// ============================================================
// AVALIACAO.JS — Fluxo de avaliação de questões
// ============================================================

let questaoAvaliando = null;

// ============================================================
// ABRIR QUESTÃO PARA AVALIAÇÃO
// ============================================================
async function avaliarQuestao(id) {
  const { data: q, error } = await db
    .from('questoes')
    .select('*, cursos(nome,sigla), unidades(nome,sigla), licoes(nome), componentes(nome), habilidades(descricao), usuarios!criador_id(nome,email)')
    .eq('id', id)
    .single();

  if (error || !q) { alert('Erro ao carregar questão.'); return; }

  questaoAvaliando = q;
  renderizarQuestaoAvaliacao(q);

  // Carrega histórico
  await carregarHistoricoAvaliacao(id);

  document.getElementById('secao-avaliacao-questao').classList.remove('escondido');
  document.getElementById('secao-fila').classList.add('escondido');
  document.getElementById('secao-painel').classList.add('escondido');
  window.scrollTo(0, 0);
}

function renderizarQuestaoAvaliacao(q) {
  // Cabeçalho
  document.getElementById('aval-codigo').textContent = q.codigo || '—';
  document.getElementById('aval-criador').textContent = q.usuarios?.nome || '—';
  document.getElementById('aval-curso').textContent = `${q.cursos?.nome} › ${q.unidades?.nome} › ${q.licoes?.nome} › ${q.componentes?.nome}`;
  document.getElementById('aval-habilidade').textContent = q.habilidades?.descricao || '—';

  const difLabel = { facil: '🟢 Fácil', medio: '🟡 Médio', dificil: '🔴 Difícil' };
  const tipoLabel = { multipla_escolha: 'Múltipla escolha', verdadeiro_falso: 'Verdadeiro/Falso', dissertativa: 'Dissertativa', preenchimento_lacunas: 'Preenchimento de lacunas' };
  document.getElementById('aval-tipo').textContent = tipoLabel[q.tipo] || q.tipo;
  document.getElementById('aval-dificuldade').textContent = difLabel[q.dificuldade] || q.dificuldade;

  // Enunciado
  document.getElementById('aval-enunciado').textContent = q.enunciado;

  // Conteúdo por tipo
  const conteudoEl = document.getElementById('aval-conteudo');
  conteudoEl.innerHTML = renderizarConteudo(q);
}

function renderizarConteudo(q) {
  const c = q.conteudo || {};

  if (q.tipo === 'multipla_escolha') {
    return (c.alternativas || []).map(a => `
      <div style="display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:8px;margin-bottom:6px;
        background:${a.correta ? 'var(--cor-sucesso-leve)' : 'var(--cor-fundo)'};
        border:1.5px solid ${a.correta ? '#86EFAC' : 'var(--cor-borda)'}">
        <span style="font-weight:700;color:${a.correta ? 'var(--cor-sucesso)' : 'var(--cor-texto-suave)'}">${a.id.toUpperCase()})</span>
        <span style="font-size:14px">${a.texto}</span>
        ${a.correta ? '<span style="margin-left:auto;font-size:12px;color:var(--cor-sucesso);font-weight:600">✓ Correta</span>' : ''}
      </div>`).join('');
  }

  if (q.tipo === 'verdadeiro_falso') {
    const r = c.resposta;
    return `
      <div style="display:flex;gap:16px">
        <div style="padding:10px 20px;border-radius:8px;border:1.5px solid ${r === true ? '#86EFAC' : 'var(--cor-borda)'};background:${r === true ? 'var(--cor-sucesso-leve)' : 'var(--cor-fundo)'}">
          <strong style="color:${r === true ? 'var(--cor-sucesso)' : 'var(--cor-texto-suave)'}">Verdadeiro ${r === true ? '✓' : ''}</strong>
        </div>
        <div style="padding:10px 20px;border-radius:8px;border:1.5px solid ${r === false ? '#86EFAC' : 'var(--cor-borda)'};background:${r === false ? 'var(--cor-sucesso-leve)' : 'var(--cor-fundo)'}">
          <strong style="color:${r === false ? 'var(--cor-sucesso)' : 'var(--cor-texto-suave)'}">Falso ${r === false ? '✓' : ''}</strong>
        </div>
      </div>`;
  }

  if (q.tipo === 'dissertativa') {
    return `
      <div style="background:var(--cor-fundo);border:1px solid var(--cor-borda);border-radius:8px;padding:14px">
        <div style="font-size:12px;font-weight:600;color:var(--cor-texto-suave);text-transform:uppercase;letter-spacing:.04em;margin-bottom:8px">Gabarito esperado</div>
        <p style="font-size:14px;line-height:1.7;margin:0">${c.gabarito || '—'}</p>
      </div>`;
  }

  if (q.tipo === 'preenchimento_lacunas') {
    const textoComCampos = (c.texto_com_lacunas || '').replace(/___/g,
      '<span style="display:inline-block;min-width:80px;border-bottom:2px solid var(--cor-primaria);margin:0 4px">&nbsp;</span>'
    );
    const respostas = (c.respostas || []).join(', ');
    return `
      <div style="background:var(--cor-fundo);border:1px solid var(--cor-borda);border-radius:8px;padding:14px;margin-bottom:12px;font-size:14px;line-height:2">
        ${textoComCampos}
      </div>
      <div style="font-size:13px;color:var(--cor-texto-suave)">
        <strong>Respostas esperadas:</strong> ${respostas}
      </div>`;
  }

  return '<p style="color:#94A3B8">Conteúdo não disponível.</p>';
}

// ============================================================
// HISTÓRICO DA QUESTÃO
// ============================================================
async function carregarHistoricoAvaliacao(questaoId) {
  const { data: hist } = await db
    .from('historico_questoes')
    .select('*, usuarios!autor_id(nome)')
    .eq('questao_id', questaoId)
    .order('criado_em', { ascending: false });

  const container = document.getElementById('aval-historico');
  if (!hist || hist.length === 0) {
    container.innerHTML = '<p style="color:#94A3B8;font-size:13px">Sem histórico ainda.</p>';
    return;
  }

  const acaoLabel = {
    criou: 'Criou a questão', editou: 'Editou', submeteu: 'Submeteu para avaliação',
    aprovou: 'Aprovou', editou_e_aprovou: 'Editou e aprovou', devolveu: 'Devolveu para correção',
    descartou: 'Descartou', resubmeteu: 'Resubmeteu após correção', encerrou: 'Encerrou',
    palavra_final_aprovou: 'Coordenador aprovou',
  };

  container.innerHTML = hist.map(h => `
    <div style="display:flex;gap:12px;padding:10px 0;border-bottom:1px solid var(--cor-borda)">
      <div style="width:8px;height:8px;border-radius:50%;background:var(--cor-primaria);margin-top:5px;flex-shrink:0"></div>
      <div>
        <div style="font-size:13px;font-weight:600">${acaoLabel[h.acao] || h.acao}</div>
        <div style="font-size:12px;color:#64748B">${h.usuarios?.nome || '—'} · ${new Date(h.criado_em).toLocaleString('pt-BR')}</div>
        ${h.comentario ? `<div style="font-size:13px;color:#475569;margin-top:4px;padding:6px 10px;background:var(--cor-fundo);border-radius:6px">"${h.comentario}"</div>` : ''}
      </div>
    </div>`).join('');
}

// ============================================================
// AÇÕES DO AVALIADOR
// ============================================================
function abrirAcaoAvaliador(acao) {
  // acao: 'aprovar' | 'editar' | 'devolver' | 'descartar'
  document.getElementById('painel-acao-avaliador').classList.remove('escondido');
  document.getElementById('acao-avaliador-tipo').value = acao;

  const tituloMap = {
    aprovar:   '✅ Aprovar questão',
    editar:    '✏️ Editar e aprovar',
    devolver:  '↩️ Devolver para correção',
    descartar: '🗑️ Descartar questão',
  };
  document.getElementById('acao-avaliador-titulo').textContent = tituloMap[acao];

  // Mostra/esconde campos conforme ação
  document.getElementById('campo-comentario-avaliador').classList.toggle('escondido', acao === 'aprovar');
  document.getElementById('label-comentario-avaliador').textContent =
    acao === 'devolver'  ? 'Comentário para o criador (obrigatório)' :
    acao === 'descartar' ? 'Motivo do descarte (obrigatório)' :
                           'Comentário (opcional)';

  document.getElementById('secao-edicao-avaliador').classList.toggle('escondido', acao !== 'editar');
  if (acao === 'editar') preencherEdicaoAvaliador();

  document.getElementById('comentario-avaliador').value = '';
  document.getElementById('painel-acao-avaliador').scrollIntoView({ behavior: 'smooth' });
}

function fecharAcaoAvaliador() {
  document.getElementById('painel-acao-avaliador').classList.add('escondido');
}

async function confirmarAcaoAvaliador() {
  const acao = document.getElementById('acao-avaliador-tipo').value;
  const comentario = document.getElementById('comentario-avaliador').value.trim();
  const uid = window.usuarioLogado?.id;
  const q = questaoAvaliando;

  if ((acao === 'devolver' || acao === 'descartar') && !comentario) {
    alert('O comentário é obrigatório para esta ação.'); return;
  }

  const btn = document.getElementById('btn-confirmar-acao');
  btn.disabled = true; btn.textContent = 'Salvando...';

  try {
    let novoStatus, acaoHistorico, conteudoNovo = null;

    if (acao === 'aprovar') {
      novoStatus = 'aprovada'; acaoHistorico = 'aprovou';
    } else if (acao === 'devolver') {
      novoStatus = 'em_correcao'; acaoHistorico = 'devolveu';
    } else if (acao === 'descartar') {
      novoStatus = 'descartada'; acaoHistorico = 'descartou';
    } else if (acao === 'editar') {
      novoStatus = 'aprovada'; acaoHistorico = 'editou_e_aprovou';
      conteudoNovo = coletarEdicaoAvaliador();
      if (!conteudoNovo) { btn.disabled = false; btn.textContent = 'Confirmar'; return; }
    }

    // Atualiza a questão
    const payload = { status: novoStatus, avaliador_id: uid };
    if (conteudoNovo) Object.assign(payload, conteudoNovo);

    const { error } = await db.from('questoes').update(payload).eq('id', q.id);
    if (error) throw error;

    // Registra no histórico
    await db.from('historico_questoes').insert({
      questao_id: q.id, autor_id: uid, acao: acaoHistorico, comentario: comentario || null,
    });

    // Envia notificação para o criador
    const tipoNotif = {
      aprovada:    'questao_aprovada',
      em_correcao: 'questao_devolvida',
      descartada:  'questao_descartada',
    };
    const msgNotif = {
      aprovada:    `Sua questão ${q.codigo} foi aprovada!`,
      em_correcao: `Sua questão ${q.codigo} foi devolvida para correção.`,
      descartada:  `Sua questão ${q.codigo} foi descartada e aguarda revisão da coordenação.`,
    };
    await db.from('notificacoes').insert({
      destinatario_id: q.criador_id,
      tipo: tipoNotif[novoStatus],
      mensagem: msgNotif[novoStatus],
      questao_id: q.id,
    });

    // Se descartada, notifica coordenadores
    if (novoStatus === 'descartada') {
      const { data: coords } = await db.from('usuarios').select('id').eq('papel_coordenador', true).eq('ativo', true);
      if (coords) {
        await db.from('notificacoes').insert(coords.map(c => ({
          destinatario_id: c.id,
          tipo: 'palavra_final_solicitada',
          mensagem: `A questão ${q.codigo} foi descartada pelo avaliador e aguarda sua palavra final.`,
          questao_id: q.id,
        })));
      }
    }

    alert(`Ação "${acaoHistorico}" realizada com sucesso!`);
    voltarParaFila();

  } catch (err) {
    alert('Erro: ' + err.message);
  } finally {
    btn.disabled = false; btn.textContent = 'Confirmar';
  }
}

// ============================================================
// EDIÇÃO PELO AVALIADOR
// ============================================================
function preencherEdicaoAvaliador() {
  const q = questaoAvaliando;
  document.getElementById('aval-edit-enunciado').value = q.enunciado || '';

  // Conteúdo por tipo
  const c = q.conteudo || {};
  document.getElementById('aval-edit-conteudo-label').textContent =
    q.tipo === 'multipla_escolha'     ? 'Alternativas (JSON — avançado)' :
    q.tipo === 'verdadeiro_falso'      ? 'Resposta (true ou false)' :
    q.tipo === 'dissertativa'          ? 'Gabarito esperado' :
    q.tipo === 'preenchimento_lacunas' ? 'Texto com lacunas (use ___ para cada lacuna)' : 'Conteúdo';

  document.getElementById('aval-edit-conteudo').value =
    q.tipo === 'multipla_escolha'      ? JSON.stringify(c.alternativas, null, 2) :
    q.tipo === 'verdadeiro_falso'       ? String(c.resposta) :
    q.tipo === 'dissertativa'           ? (c.gabarito || '') :
    q.tipo === 'preenchimento_lacunas'  ? (c.texto_com_lacunas || '') : '';

  document.getElementById('aval-edit-dificuldade').value = q.dificuldade || '';
}

function coletarEdicaoAvaliador() {
  const q = questaoAvaliando;
  const enunciado = document.getElementById('aval-edit-enunciado').value.trim();
  const dificuldade = document.getElementById('aval-edit-dificuldade').value;
  const raw = document.getElementById('aval-edit-conteudo').value.trim();

  if (!enunciado) { alert('O enunciado não pode ficar vazio.'); return null; }

  let conteudo = {};
  try {
    if (q.tipo === 'multipla_escolha')     conteudo = { alternativas: JSON.parse(raw) };
    if (q.tipo === 'verdadeiro_falso')      conteudo = { resposta: raw === 'true' };
    if (q.tipo === 'dissertativa')          conteudo = { gabarito: raw };
    if (q.tipo === 'preenchimento_lacunas') conteudo = { ...q.conteudo, texto_com_lacunas: raw };
  } catch {
    alert('Erro no formato do conteúdo. Verifique o JSON das alternativas.'); return null;
  }

  return { enunciado, dificuldade, conteudo };
}

// ============================================================
// VOLTAR PARA A FILA
// ============================================================
function voltarParaFila() {
  questaoAvaliando = null;
  document.getElementById('secao-avaliacao-questao').classList.add('escondido');
  document.getElementById('secao-fila').classList.remove('escondido');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('ativo'));
  document.querySelectorAll('.nav-item').forEach(btn => {
    if (btn.getAttribute('onclick')?.includes('fila')) btn.classList.add('ativo');
  });
  carregarFila();
}
