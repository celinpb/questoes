// ============================================================
// QUESTOES.JS — Editor de questões para o professor criador
// ============================================================

let questaoEmEdicao = null; // null = nova questão

// ============================================================
// INICIALIZAÇÃO DO EDITOR
// ============================================================
async function iniciarEditor(questaoId = null) {
  questaoEmEdicao = questaoId;
  mostrarSecao('nova-questao');

  document.getElementById('editor-titulo').textContent =
    questaoId ? 'Editar questão' : 'Nova questão';
  document.getElementById('btn-salvar-rascunho').classList.remove('escondido');
  document.getElementById('btn-submeter').classList.remove('escondido');
  esconderMsg('msg-editor');

  await carregarCursosDoEditor();

  if (questaoId) {
    await preencherEditorComQuestao(questaoId);
  } else {
    limparEditor();
  }
}

// ============================================================
// CARREGA CURSOS DISPONÍVEIS PARA O CRIADOR
// ============================================================
async function carregarCursosDoEditor() {
  const uid = window.usuarioLogado?.id;
  const select = document.getElementById('editor-curso');
  select.innerHTML = '<option value="">Carregando...</option>';

  const { data: designacoes } = await db
    .from('designacoes')
    .select('curso_id, cursos(id, nome, sigla)')
    .eq('usuario_id', uid)
    .eq('papel', 'criador');

  if (!designacoes || designacoes.length === 0) {
    select.innerHTML = '<option value="">Nenhum curso designado</option>';
    return;
  }

  select.innerHTML = '<option value="">Selecione o curso...</option>' +
    designacoes.map(d => `<option value="${d.cursos.id}">${d.cursos.nome} (${d.cursos.sigla})</option>`).join('');
}

// ============================================================
// CASCATA: Curso → Unidade → Lição → Componente → Habilidade
// ============================================================
async function aoSelecionarCurso() {
  const cursoId = document.getElementById('editor-curso').value;
  limparSelect('editor-unidade');
  limparSelect('editor-licao');
  limparSelect('editor-componente');
  limparSelect('editor-habilidade');
  if (!cursoId) return;

  const { data } = await db.from('unidades').select('id, nome, sigla').eq('curso_id', cursoId).order('ordem');
  preencherSelect('editor-unidade', data, u => `${u.sigla} — ${u.nome}`);
}

async function aoSelecionarUnidade() {
  const unidadeId = document.getElementById('editor-unidade').value;
  limparSelect('editor-licao');
  limparSelect('editor-componente');
  limparSelect('editor-habilidade');
  if (!unidadeId) return;

  const { data } = await db.from('licoes').select('id, nome').eq('unidade_id', unidadeId).order('ordem');
  preencherSelect('editor-licao', data, l => l.nome);
}

async function aoSelecionarLicao() {
  const licaoId = document.getElementById('editor-licao').value;
  limparSelect('editor-componente');
  limparSelect('editor-habilidade');
  if (!licaoId) return;

  const { data } = await db.from('componentes').select('id, nome').eq('licao_id', licaoId).order('nome');
  preencherSelect('editor-componente', data, c => c.nome);
}

async function aoSelecionarComponente() {
  const componenteId = document.getElementById('editor-componente').value;
  limparSelect('editor-habilidade');
  if (!componenteId) return;

  const { data } = await db.from('habilidades').select('id, descricao').eq('componente_id', componenteId).order('descricao');
  preencherSelect('editor-habilidade', data, h => h.descricao);
}

function limparSelect(id) {
  const el = document.getElementById(id);
  el.innerHTML = '<option value="">Selecione...</option>';
  el.disabled = true;
}

function preencherSelect(id, data, labelFn) {
  const el = document.getElementById(id);
  if (!data || data.length === 0) {
    el.innerHTML = '<option value="">Nenhum item encontrado</option>';
    el.disabled = true;
    return;
  }
  el.innerHTML = '<option value="">Selecione...</option>' +
    data.map(item => `<option value="${item.id}">${labelFn(item)}</option>`).join('');
  el.disabled = false;
}

// ============================================================
// TROCA DE TIPO — mostra campos específicos
// ============================================================
function aoTrocarTipo() {
  const tipo = document.getElementById('editor-tipo').value;
  const secoes = ['secao-multipla', 'secao-vf', 'secao-dissertativa', 'secao-lacunas'];
  secoes.forEach(s => document.getElementById(s).classList.add('escondido'));

  if (tipo === 'multipla_escolha') document.getElementById('secao-multipla').classList.remove('escondido');
  if (tipo === 'verdadeiro_falso') document.getElementById('secao-vf').classList.remove('escondido');
  if (tipo === 'dissertativa')     document.getElementById('secao-dissertativa').classList.remove('escondido');
  if (tipo === 'preenchimento_lacunas') document.getElementById('secao-lacunas').classList.remove('escondido');
}

// ============================================================
// MÚLTIPLA ESCOLHA — gerenciar alternativas
// ============================================================
let alternativas = [
  { id: 'a', texto: '', correta: false },
  { id: 'b', texto: '', correta: false },
  { id: 'c', texto: '', correta: false },
  { id: 'd', texto: '', correta: false },
];

function renderizarAlternativas() {
  const container = document.getElementById('lista-alternativas');
  container.innerHTML = alternativas.map((alt, idx) => `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
      <input type="radio" name="correta" value="${alt.id}"
        ${alt.correta ? 'checked' : ''}
        onchange="marcarCorreta('${alt.id}')"
        title="Marcar como correta" />
      <span style="font-weight:600;min-width:16px;color:#64748B">${alt.id.toUpperCase()})</span>
      <input type="text" value="${alt.texto}"
        oninput="alternativas[${idx}].texto = this.value"
        placeholder="Texto da alternativa ${alt.id.toUpperCase()}"
        style="flex:1;padding:8px 12px;border:1.5px solid #E2E8F0;border-radius:8px;font-size:14px;font-family:inherit" />
      ${alternativas.length > 2 ? `<button class="btn-icone" onclick="removerAlternativa('${alt.id}')">🗑️</button>` : ''}
    </div>
  `).join('');
}

function marcarCorreta(id) {
  alternativas = alternativas.map(a => ({ ...a, correta: a.id === id }));
}

function adicionarAlternativa() {
  if (alternativas.length >= 6) { alert('Máximo de 6 alternativas.'); return; }
  const letras = 'abcdefghij';
  const id = letras[alternativas.length];
  alternativas.push({ id, texto: '', correta: false });
  renderizarAlternativas();
}

function removerAlternativa(id) {
  if (alternativas.length <= 2) { alert('Mínimo de 2 alternativas.'); return; }
  alternativas = alternativas.filter(a => a.id !== id);
  renderizarAlternativas();
}

// ============================================================
// PREENCHIMENTO DE LACUNAS — preview
// ============================================================
function atualizarPreviewLacunas() {
  const texto = document.getElementById('editor-lacunas-texto').value;
  const preview = document.getElementById('preview-lacunas');
  // Substitui ___ por campos visuais
  preview.innerHTML = texto.replace(/___/g,
    '<span style="display:inline-block;min-width:80px;border-bottom:2px solid #2563EB;margin:0 4px">&nbsp;</span>'
  );
}

// ============================================================
// SALVAR RASCUNHO / SUBMETER
// ============================================================
async function salvarRascunho() {
  await salvarQuestao('rascunho');
}

async function submeterQuestao() {
  const confirmado = confirm('Deseja submeter esta questão para avaliação? Após submeter, ela não poderá ser editada até que o avaliador a devolva.');
  if (!confirmado) return;
  await salvarQuestao('aguardando_avaliacao');
}

async function salvarQuestao(status) {
  const uid = window.usuarioLogado?.id;

  // Coleta campos comuns
  const cursoId      = document.getElementById('editor-curso').value;
  const unidadeId    = document.getElementById('editor-unidade').value;
  const licaoId      = document.getElementById('editor-licao').value;
  const componenteId = document.getElementById('editor-componente').value;
  const habilidadeId = document.getElementById('editor-habilidade').value;
  const tipo         = document.getElementById('editor-tipo').value;
  const enunciado    = document.getElementById('editor-enunciado').value.trim();
  const dificuldade  = document.getElementById('editor-dificuldade').value;
  const tempo        = parseInt(document.getElementById('editor-tempo').value) || null;

  // Validações básicas
  if (!cursoId || !unidadeId || !licaoId || !componenteId || !habilidadeId) {
    mostrarMsg('msg-editor', 'Preencha toda a estrutura curricular (Curso → Habilidade).', 'erro'); return;
  }
  if (!tipo) { mostrarMsg('msg-editor', 'Selecione o tipo da questão.', 'erro'); return; }
  if (!enunciado) { mostrarMsg('msg-editor', 'Digite o enunciado da questão.', 'erro'); return; }
  if (!dificuldade) { mostrarMsg('msg-editor', 'Selecione o nível de dificuldade.', 'erro'); return; }

  // Monta conteúdo conforme tipo
  let conteudo = {};
  if (tipo === 'multipla_escolha') {
    if (alternativas.some(a => !a.texto.trim())) {
      mostrarMsg('msg-editor', 'Preencha o texto de todas as alternativas.', 'erro'); return;
    }
    if (!alternativas.some(a => a.correta)) {
      mostrarMsg('msg-editor', 'Marque a alternativa correta.', 'erro'); return;
    }
    conteudo = { alternativas };
  }
  if (tipo === 'verdadeiro_falso') {
    const resposta = document.querySelector('input[name="vf-resposta"]:checked')?.value;
    if (resposta === undefined) { mostrarMsg('msg-editor', 'Selecione Verdadeiro ou Falso.', 'erro'); return; }
    conteudo = { resposta: resposta === 'true' };
  }
  if (tipo === 'dissertativa') {
    const gabarito = document.getElementById('editor-gabarito').value.trim();
    if (!gabarito) { mostrarMsg('msg-editor', 'Preencha o gabarito esperado.', 'erro'); return; }
    conteudo = { gabarito };
  }
  if (tipo === 'preenchimento_lacunas') {
    const textoLacunas = document.getElementById('editor-lacunas-texto').value.trim();
    const respostas = document.getElementById('editor-lacunas-respostas').value
      .split(';').map(r => r.trim()).filter(Boolean);
    if (!textoLacunas.includes('___')) {
      mostrarMsg('msg-editor', 'O texto deve conter pelo menos uma lacuna marcada com ___.', 'erro'); return;
    }
    if (respostas.length === 0) {
      mostrarMsg('msg-editor', 'Informe as respostas esperadas separadas por ponto e vírgula.', 'erro'); return;
    }
    conteudo = { texto_com_lacunas: textoLacunas, respostas };
  }

  const payload = {
    curso_id: cursoId,
    unidade_id: unidadeId,
    licao_id: licaoId,
    componente_id: componenteId,
    habilidade_id: habilidadeId,
    tipo,
    enunciado,
    conteudo,
    dificuldade,
    tempo_estimado_segundos: tempo,
    status,
    criador_id: uid,
  };

  let error;
  if (questaoEmEdicao) {
    ({ error } = await db.from('questoes').update(payload).eq('id', questaoEmEdicao));
  } else {
    ({ error } = await db.from('questoes').insert(payload));
  }

  if (error) {
    mostrarMsg('msg-editor', 'Erro ao salvar: ' + error.message, 'erro'); return;
  }

  // Registra no histórico
  if (questaoEmEdicao) {
    await registrarHistorico(questaoEmEdicao, uid, status === 'rascunho' ? 'editou' : 'submeteu');
  }

  const msg = status === 'rascunho' ? 'Rascunho salvo com sucesso!' : 'Questão submetida para avaliação!';
  mostrarMsg('msg-editor', msg, 'sucesso');

  setTimeout(() => {
    mostrarSecao('minhas-questoes');
    carregarMinhasQuestoes();
  }, 1500);
}

async function registrarHistorico(questaoId, autorId, acao, comentario = null) {
  await db.from('historico_questoes').insert({ questao_id: questaoId, autor_id: autorId, acao, comentario });
}

// ============================================================
// PREENCHER EDITOR AO EDITAR QUESTÃO EXISTENTE
// ============================================================
async function preencherEditorComQuestao(id) {
  const { data: q, error } = await db.from('questoes').select('*').eq('id', id).single();
  if (error || !q) { mostrarMsg('msg-editor', 'Erro ao carregar questão.', 'erro'); return; }

  // Verifica se ainda pode editar
  if (!['rascunho', 'em_correcao'].includes(q.status)) {
    mostrarMsg('msg-editor', 'Esta questão não pode ser editada no status atual.', 'erro');
    document.getElementById('btn-salvar-rascunho').classList.add('escondido');
    document.getElementById('btn-submeter').classList.add('escondido');
    return;
  }

  // Preenche estrutura curricular
  await carregarCursosDoEditor();
  document.getElementById('editor-curso').value = q.curso_id;
  await aoSelecionarCurso();
  document.getElementById('editor-unidade').value = q.unidade_id;
  await aoSelecionarUnidade();
  document.getElementById('editor-licao').value = q.licao_id;
  await aoSelecionarLicao();
  document.getElementById('editor-componente').value = q.componente_id;
  await aoSelecionarComponente();
  document.getElementById('editor-habilidade').value = q.habilidade_id;

  // Campos comuns
  document.getElementById('editor-tipo').value = q.tipo;
  document.getElementById('editor-enunciado').value = q.enunciado;
  document.getElementById('editor-dificuldade').value = q.dificuldade;
  document.getElementById('editor-tempo').value = q.tempo_estimado_segundos || '';
  aoTrocarTipo();

  // Conteúdo por tipo
  if (q.tipo === 'multipla_escolha' && q.conteudo?.alternativas) {
    alternativas = q.conteudo.alternativas;
    renderizarAlternativas();
  }
  if (q.tipo === 'verdadeiro_falso') {
    const val = q.conteudo?.resposta;
    const radio = document.querySelector(`input[name="vf-resposta"][value="${val}"]`);
    if (radio) radio.checked = true;
  }
  if (q.tipo === 'dissertativa') {
    document.getElementById('editor-gabarito').value = q.conteudo?.gabarito || '';
  }
  if (q.tipo === 'preenchimento_lacunas') {
    document.getElementById('editor-lacunas-texto').value = q.conteudo?.texto_com_lacunas || '';
    document.getElementById('editor-lacunas-respostas').value = (q.conteudo?.respostas || []).join('; ');
    atualizarPreviewLacunas();
  }

  // Exibe comentário do avaliador se houver devolução
  if (q.status === 'em_correcao') {
    const { data: hist } = await db
      .from('historico_questoes')
      .select('comentario, criado_em')
      .eq('questao_id', id)
      .eq('acao', 'devolveu')
      .order('criado_em', { ascending: false })
      .limit(1);

    if (hist?.[0]?.comentario) {
      mostrarMsg('msg-editor',
        '💬 Comentário do avaliador: ' + hist[0].comentario,
        'alerta'
      );
    }
  }
}

// ============================================================
// LIMPAR EDITOR
// ============================================================
function limparEditor() {
  document.getElementById('editor-curso').value = '';
  ['editor-unidade','editor-licao','editor-componente','editor-habilidade'].forEach(id => {
    const el = document.getElementById(id);
    el.innerHTML = '<option value="">Selecione...</option>';
    el.disabled = true;
  });
  document.getElementById('editor-tipo').value = '';
  document.getElementById('editor-enunciado').value = '';
  document.getElementById('editor-dificuldade').value = '';
  document.getElementById('editor-tempo').value = '';
  ['secao-multipla','secao-vf','secao-dissertativa','secao-lacunas'].forEach(id =>
    document.getElementById(id).classList.add('escondido')
  );
  alternativas = [
    { id: 'a', texto: '', correta: false },
    { id: 'b', texto: '', correta: false },
    { id: 'c', texto: '', correta: false },
    { id: 'd', texto: '', correta: false },
  ];
  renderizarAlternativas();
  esconderMsg('msg-editor');
}

// ============================================================
// HELPERS
// ============================================================
function mostrarMsg(id, msg, tipo) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.className = tipo === 'erro' ? 'mensagem-erro' : tipo === 'sucesso' ? 'mensagem-sucesso' : 'mensagem-erro';
  if (tipo === 'alerta') {
    el.style.cssText = 'background:#FFFBEB;border:1px solid #FCD34D;color:#92400E;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:18px';
  }
  el.classList.remove('escondido');
}

function esconderMsg(id) {
  document.getElementById(id)?.classList.add('escondido');
}
