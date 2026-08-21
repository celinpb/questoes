// ============================================================
// CURSOS.JS — Gestão da estrutura curricular pelo coordenador
// Curso → Unidade → Lição → Componente → Habilidade
// ============================================================

// Estado da navegação na árvore curricular
let cursoSelecionado = null;
let unidadeSelecionada = null;
let licaoSelecionada = null;
let componenteSelecionado = null;

// ============================================================
// INICIALIZAÇÃO
// ============================================================
async function iniciarModuloCursos() {
  await carregarCursos();
  renderizarBreadcrumb();
}

// ============================================================
// CURSOS
// ============================================================
async function carregarCursos() {
  const container = document.getElementById('lista-cursos');
  container.innerHTML = '<p style="color:#94A3B8; font-size:14px">Carregando...</p>';

  const { data: cursos, error } = await db
    .from('cursos')
    .select('*')
    .order('nome');

  if (error) {
    container.innerHTML = '<p style="color:red; font-size:14px">Erro ao carregar cursos.</p>';
    return;
  }

  if (!cursos || cursos.length === 0) {
    container.innerHTML = '<p style="color:#94A3B8; font-size:14px">Nenhum curso cadastrado ainda.</p>';
    return;
  }

  container.innerHTML = cursos.map(c => `
    <div class="item-arvore ${cursoSelecionado?.id === c.id ? 'ativo' : ''}" onclick="selecionarCurso(${JSON.stringify(c).replace(/"/g, '&quot;')})">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px">
        <div>
          <span class="badge badge-coord" style="margin-right:8px">${c.sigla}</span>
          <strong style="font-size:14px">${c.nome}</strong>
          ${!c.ativo ? '<span class="badge badge-inativo" style="margin-left:6px">Inativo</span>' : ''}
        </div>
        <div style="display:flex; gap:4px">
          <button class="btn-icone" title="Editar" onclick="event.stopPropagation(); abrirModalCurso(${JSON.stringify(c).replace(/"/g, '&quot;')})">✏️</button>
        </div>
      </div>
    </div>
  `).join('');
}

function selecionarCurso(curso) {
  cursoSelecionado = curso;
  unidadeSelecionada = null;
  licaoSelecionada = null;
  componenteSelecionado = null;
  renderizarBreadcrumb();
  carregarCursos();
  carregarUnidades();
  mostrarPainel('unidades');
}

// ============================================================
// UNIDADES
// ============================================================
async function carregarUnidades() {
  const container = document.getElementById('lista-unidades');
  if (!cursoSelecionado) { container.innerHTML = ''; return; }
  container.innerHTML = '<p style="color:#94A3B8; font-size:14px">Carregando...</p>';

  const { data, error } = await db
    .from('unidades')
    .select('*')
    .eq('curso_id', cursoSelecionado.id)
    .order('ordem');

  if (error || !data || data.length === 0) {
    container.innerHTML = '<p style="color:#94A3B8; font-size:14px">Nenhuma unidade cadastrada.</p>';
    return;
  }

  container.innerHTML = data.map(u => `
    <div class="item-arvore ${unidadeSelecionada?.id === u.id ? 'ativo' : ''}" onclick="selecionarUnidade(${JSON.stringify(u).replace(/"/g, '&quot;')})">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px">
        <div>
          <span class="badge badge-criador" style="margin-right:8px">${u.sigla}</span>
          <span style="font-size:14px">${u.nome}</span>
        </div>
        <button class="btn-icone" title="Editar" onclick="event.stopPropagation(); abrirModalUnidade(${JSON.stringify(u).replace(/"/g, '&quot;')})">✏️</button>
      </div>
    </div>
  `).join('');
}

function selecionarUnidade(unidade) {
  unidadeSelecionada = unidade;
  licaoSelecionada = null;
  componenteSelecionado = null;
  renderizarBreadcrumb();
  carregarUnidades();
  carregarLicoes();
  mostrarPainel('licoes');
}

// ============================================================
// LIÇÕES
// ============================================================
async function carregarLicoes() {
  const container = document.getElementById('lista-licoes');
  if (!unidadeSelecionada) { container.innerHTML = ''; return; }
  container.innerHTML = '<p style="color:#94A3B8; font-size:14px">Carregando...</p>';

  const { data, error } = await db
    .from('licoes')
    .select('*')
    .eq('unidade_id', unidadeSelecionada.id)
    .order('ordem');

  if (error || !data || data.length === 0) {
    container.innerHTML = '<p style="color:#94A3B8; font-size:14px">Nenhuma lição cadastrada.</p>';
    return;
  }

  container.innerHTML = data.map(l => `
    <div class="item-arvore ${licaoSelecionada?.id === l.id ? 'ativo' : ''}" onclick="selecionarLicao(${JSON.stringify(l).replace(/"/g, '&quot;')})">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px">
        <span style="font-size:14px">${l.nome}</span>
        <button class="btn-icone" title="Editar" onclick="event.stopPropagation(); abrirModalLicao(${JSON.stringify(l).replace(/"/g, '&quot;')})">✏️</button>
      </div>
    </div>
  `).join('');
}

function selecionarLicao(licao) {
  licaoSelecionada = licao;
  componenteSelecionado = null;
  renderizarBreadcrumb();
  carregarLicoes();
  carregarComponentes();
  mostrarPainel('componentes');
}

// ============================================================
// COMPONENTES
// ============================================================
async function carregarComponentes() {
  const container = document.getElementById('lista-componentes');
  if (!licaoSelecionada) { container.innerHTML = ''; return; }
  container.innerHTML = '<p style="color:#94A3B8; font-size:14px">Carregando...</p>';

  const { data, error } = await db
    .from('componentes')
    .select('*')
    .eq('licao_id', licaoSelecionada.id)
    .order('nome');

  if (error || !data || data.length === 0) {
    container.innerHTML = '<p style="color:#94A3B8; font-size:14px">Nenhum componente cadastrado.</p>';
    return;
  }

  container.innerHTML = data.map(c => `
    <div class="item-arvore ${componenteSelecionado?.id === c.id ? 'ativo' : ''}" onclick="selecionarComponente(${JSON.stringify(c).replace(/"/g, '&quot;')})">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px">
        <span style="font-size:14px">${c.nome}</span>
        <button class="btn-icone" title="Editar" onclick="event.stopPropagation(); abrirModalComponente(${JSON.stringify(c).replace(/"/g, '&quot;')})">✏️</button>
      </div>
    </div>
  `).join('');
}

function selecionarComponente(componente) {
  componenteSelecionado = componente;
  renderizarBreadcrumb();
  carregarComponentes();
  carregarHabilidades();
  mostrarPainel('habilidades');
}

// ============================================================
// HABILIDADES + METAS
// ============================================================
async function carregarHabilidades() {
  const container = document.getElementById('lista-habilidades');
  if (!componenteSelecionado) { container.innerHTML = ''; return; }
  container.innerHTML = '<p style="color:#94A3B8; font-size:14px">Carregando...</p>';

  const { data, error } = await db
    .from('habilidades')
    .select('*, metas_questoes(*)')
    .eq('componente_id', componenteSelecionado.id)
    .order('descricao');

  if (error || !data || data.length === 0) {
    container.innerHTML = '<p style="color:#94A3B8; font-size:14px">Nenhuma habilidade cadastrada.</p>';
    return;
  }

  container.innerHTML = data.map(h => {
    const metas = h.metas_questoes || [];
    const totalMeta = metas.reduce((s, m) => s + m.quantidade, 0);
    return `
      <div class="item-arvore" style="cursor:default">
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px">
          <div style="flex:1">
            <p style="font-size:14px; margin-bottom:6px">${h.descricao}</p>
            <div style="font-size:12px; color:#64748B">
              Meta: <strong>${totalMeta} questão(ões)</strong>
              ${metas.map(m => `<span style="margin-left:8px">${labelTipoCurto(m.tipo)}: ${m.quantidade}</span>`).join('')}
              ${metas[0]?.prazo ? `· Prazo: ${new Date(metas[0].prazo).toLocaleDateString('pt-BR')}` : ''}
            </div>
          </div>
          <div style="display:flex; gap:4px; flex-shrink:0">
            <button class="btn-icone" title="Editar habilidade" onclick="abrirModalHabilidade(${JSON.stringify(h).replace(/"/g, '&quot;')})">✏️</button>
            <button class="btn-icone" title="Definir metas" onclick="abrirModalMetas(${JSON.stringify(h).replace(/"/g, '&quot;')})">🎯</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ============================================================
// BREADCRUMB E PAINÉIS
// ============================================================
function renderizarBreadcrumb() {
  const el = document.getElementById('breadcrumb-curricular');
  const partes = ['Cursos'];
  if (cursoSelecionado) partes.push(cursoSelecionado.nome);
  if (unidadeSelecionada) partes.push(unidadeSelecionada.nome);
  if (licaoSelecionada) partes.push(licaoSelecionada.nome);
  if (componenteSelecionado) partes.push(componenteSelecionado.nome);
  el.innerHTML = partes.map((p, i) =>
    i < partes.length - 1
      ? `<span style="color:#94A3B8">${p}</span> <span style="color:#CBD5E1">›</span> `
      : `<strong>${p}</strong>`
  ).join('');
}

function mostrarPainel(nivel) {
  const paineis = ['unidades', 'licoes', 'componentes', 'habilidades'];
  paineis.forEach(p => {
    const el = document.getElementById('painel-' + p);
    if (el) el.classList.add('escondido');
  });
  const idx = paineis.indexOf(nivel);
  paineis.slice(0, idx + 1).forEach(p => {
    const el = document.getElementById('painel-' + p);
    if (el) el.classList.remove('escondido');
  });
}

// ============================================================
// MODAIS — CURSO
// ============================================================
function abrirModalCurso(curso = null) {
  document.getElementById('modal-curso-titulo').textContent = curso ? 'Editar curso' : 'Novo curso';
  document.getElementById('campo-curso-nome').value = curso?.nome || '';
  document.getElementById('campo-curso-sigla').value = curso?.sigla || '';
  document.getElementById('campo-curso-descricao').value = curso?.descricao || '';
  document.getElementById('campo-curso-ativo').checked = curso ? curso.ativo : true;
  document.getElementById('modal-curso').dataset.id = curso?.id || '';
  esconderMsg('msg-modal-curso');
  document.getElementById('modal-curso').classList.remove('escondido');
}

async function salvarCurso() {
  const id = document.getElementById('modal-curso').dataset.id;
  const nome = document.getElementById('campo-curso-nome').value.trim();
  const sigla = document.getElementById('campo-curso-sigla').value.trim().toUpperCase();
  const descricao = document.getElementById('campo-curso-descricao').value.trim();
  const ativo = document.getElementById('campo-curso-ativo').checked;

  if (!nome || !sigla) { mostrarMsg('msg-modal-curso', 'Nome e sigla são obrigatórios.', 'erro'); return; }

  const payload = { nome, sigla, descricao, ativo };
  const { error } = id
    ? await db.from('cursos').update(payload).eq('id', id)
    : await db.from('cursos').insert({ ...payload, criado_por: window.usuarioLogado.id });

  if (error) { mostrarMsg('msg-modal-curso', 'Erro ao salvar: ' + error.message, 'erro'); return; }

  fecharModal('modal-curso');
  await carregarCursos();
}

// ============================================================
// MODAIS — UNIDADE
// ============================================================
function abrirModalUnidade(unidade = null) {
  document.getElementById('modal-unidade-titulo').textContent = unidade ? 'Editar unidade' : 'Nova unidade';
  document.getElementById('campo-unidade-nome').value = unidade?.nome || '';
  document.getElementById('campo-unidade-sigla').value = unidade?.sigla || '';
  document.getElementById('campo-unidade-ordem').value = unidade?.ordem || 1;
  document.getElementById('modal-unidade').dataset.id = unidade?.id || '';
  esconderMsg('msg-modal-unidade');
  document.getElementById('modal-unidade').classList.remove('escondido');
}

async function salvarUnidade() {
  const id = document.getElementById('modal-unidade').dataset.id;
  const nome = document.getElementById('campo-unidade-nome').value.trim();
  const sigla = document.getElementById('campo-unidade-sigla').value.trim().toUpperCase();
  const ordem = parseInt(document.getElementById('campo-unidade-ordem').value) || 1;

  if (!nome || !sigla) { mostrarMsg('msg-modal-unidade', 'Nome e sigla são obrigatórios.', 'erro'); return; }

  const payload = { nome, sigla, ordem };
  const { error } = id
    ? await db.from('unidades').update(payload).eq('id', id)
    : await db.from('unidades').insert({ ...payload, curso_id: cursoSelecionado.id });

  if (error) { mostrarMsg('msg-modal-unidade', 'Erro ao salvar: ' + error.message, 'erro'); return; }

  fecharModal('modal-unidade');
  await carregarUnidades();
}

// ============================================================
// MODAIS — LIÇÃO
// ============================================================
function abrirModalLicao(licao = null) {
  document.getElementById('modal-licao-titulo').textContent = licao ? 'Editar lição' : 'Nova lição';
  document.getElementById('campo-licao-nome').value = licao?.nome || '';
  document.getElementById('campo-licao-ordem').value = licao?.ordem || 1;
  document.getElementById('modal-licao').dataset.id = licao?.id || '';
  esconderMsg('msg-modal-licao');
  document.getElementById('modal-licao').classList.remove('escondido');
}

async function salvarLicao() {
  const id = document.getElementById('modal-licao').dataset.id;
  const nome = document.getElementById('campo-licao-nome').value.trim();
  const ordem = parseInt(document.getElementById('campo-licao-ordem').value) || 1;

  if (!nome) { mostrarMsg('msg-modal-licao', 'Informe o nome da lição.', 'erro'); return; }

  const payload = { nome, ordem };
  const { error } = id
    ? await db.from('licoes').update(payload).eq('id', id)
    : await db.from('licoes').insert({ ...payload, unidade_id: unidadeSelecionada.id });

  if (error) { mostrarMsg('msg-modal-licao', 'Erro ao salvar: ' + error.message, 'erro'); return; }

  fecharModal('modal-licao');
  await carregarLicoes();
}

// ============================================================
// MODAIS — COMPONENTE
// ============================================================
function abrirModalComponente(componente = null) {
  document.getElementById('modal-componente-titulo').textContent = componente ? 'Editar componente' : 'Novo componente';
  document.getElementById('campo-componente-nome').value = componente?.nome || '';
  document.getElementById('modal-componente').dataset.id = componente?.id || '';
  esconderMsg('msg-modal-componente');
  document.getElementById('modal-componente').classList.remove('escondido');
}

async function salvarComponente() {
  const id = document.getElementById('modal-componente').dataset.id;
  const nome = document.getElementById('campo-componente-nome').value.trim();

  if (!nome) { mostrarMsg('msg-modal-componente', 'Informe o nome do componente.', 'erro'); return; }

  const { error } = id
    ? await db.from('componentes').update({ nome }).eq('id', id)
    : await db.from('componentes').insert({ nome, licao_id: licaoSelecionada.id });

  if (error) { mostrarMsg('msg-modal-componente', 'Erro ao salvar: ' + error.message, 'erro'); return; }

  fecharModal('modal-componente');
  await carregarComponentes();
}

// ============================================================
// MODAIS — HABILIDADE
// ============================================================
function abrirModalHabilidade(habilidade = null) {
  document.getElementById('modal-habilidade-titulo').textContent = habilidade ? 'Editar habilidade' : 'Nova habilidade';
  document.getElementById('campo-habilidade-descricao').value = habilidade?.descricao || '';
  document.getElementById('modal-habilidade').dataset.id = habilidade?.id || '';
  esconderMsg('msg-modal-habilidade');
  document.getElementById('modal-habilidade').classList.remove('escondido');
}

async function salvarHabilidade() {
  const id = document.getElementById('modal-habilidade').dataset.id;
  const descricao = document.getElementById('campo-habilidade-descricao').value.trim();

  if (!descricao) { mostrarMsg('msg-modal-habilidade', 'Informe a descrição da habilidade.', 'erro'); return; }

  const { error } = id
    ? await db.from('habilidades').update({ descricao }).eq('id', id)
    : await db.from('habilidades').insert({ descricao, componente_id: componenteSelecionado.id });

  if (error) { mostrarMsg('msg-modal-habilidade', 'Erro ao salvar: ' + error.message, 'erro'); return; }

  fecharModal('modal-habilidade');
  await carregarHabilidades();
}

// ============================================================
// MODAIS — METAS DE QUESTÕES
// ============================================================
let habilidadeMetaAtual = null;

function abrirModalMetas(habilidade) {
  habilidadeMetaAtual = habilidade;
  document.getElementById('modal-metas-titulo').textContent = 'Metas: ' + habilidade.descricao.substring(0, 50) + (habilidade.descricao.length > 50 ? '...' : '');

  const metas = habilidade.metas_questoes || [];
  const tipos = ['multipla_escolha', 'verdadeiro_falso', 'dissertativa', 'preenchimento_lacunas'];

  tipos.forEach(tipo => {
    const meta = metas.find(m => m.tipo === tipo);
    document.getElementById('meta-qtd-' + tipo).value = meta?.quantidade || 0;
    document.getElementById('meta-prazo-' + tipo).value = meta?.prazo || '';
  });

  esconderMsg('msg-modal-metas');
  document.getElementById('modal-metas').classList.remove('escondido');
}

async function salvarMetas() {
  const tipos = ['multipla_escolha', 'verdadeiro_falso', 'dissertativa', 'preenchimento_lacunas'];
  const habilidadeId = habilidadeMetaAtual.id;

  for (const tipo of tipos) {
    const quantidade = parseInt(document.getElementById('meta-qtd-' + tipo).value) || 0;
    const prazo = document.getElementById('meta-prazo-' + tipo).value || null;

    if (quantidade === 0) {
      // Remove a meta se existir
      await db.from('metas_questoes').delete()
        .eq('habilidade_id', habilidadeId).eq('tipo', tipo);
      continue;
    }

    // Upsert (insere ou atualiza)
    const { error } = await db.from('metas_questoes').upsert({
      habilidade_id: habilidadeId,
      tipo,
      quantidade,
      prazo
    }, { onConflict: 'habilidade_id,tipo' });

    if (error) {
      mostrarMsg('msg-modal-metas', 'Erro ao salvar metas: ' + error.message, 'erro');
      return;
    }
  }

  fecharModal('modal-metas');
  await carregarHabilidades();
}

// ============================================================
// HELPERS
// ============================================================
function labelTipoCurto(tipo) {
  const map = {
    multipla_escolha: 'ME',
    verdadeiro_falso: 'VF',
    dissertativa: 'Dis',
    preenchimento_lacunas: 'PL'
  };
  return map[tipo] || tipo;
}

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
