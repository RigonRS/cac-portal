// ============================================================
// CAC PORTAL — Lógica do Dashboard (menu de botões + seções)
// ============================================================

// ---- CONFIGURAÇÃO ----
const WORKER_URL = 'https://cac-portal.silvarigon.workers.dev';

// ---- SESSÃO ----
const token = sessionStorage.getItem('cac_token');
const nome  = sessionStorage.getItem('cac_nome');

if (!token) {
  window.location.href = 'index.html';
}

document.getElementById('nome-cliente').textContent = nome || '';

function sair() {
  sessionStorage.removeItem('cac_token');
  sessionStorage.removeItem('cac_nome');
  window.location.href = 'index.html';
}

// ---- ESTADO ----
let PORTAL_DADOS = null;   // { validades, processos, armas, categorias, informacoes }
let PORTAL_FILES = null;   // [ {name,size,modified,downloadUrl}, ... ]
let PORTAL_ERRO_FILES = null;

// ---- UTILITÁRIOS ----
function esc(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function fmtDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
function fmtSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}
function fileIcon(name) {
  const ext = (name || '').split('.').pop().toLowerCase();
  // Cor de acento por tipo de arquivo
  const cores = { pdf:'#dc2626', doc:'#2563eb', docx:'#2563eb', xls:'#16a34a', xlsx:'#16a34a', jpg:'#7c3aed', jpeg:'#7c3aed', png:'#7c3aed', zip:'#a16207', rar:'#a16207' };
  const cor = cores[ext] || '#64748b';
  const rotulo = (ext || '').slice(0, 4).toUpperCase();
  return `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true">
    <path d="M13.5 2.5H7A2.5 2.5 0 0 0 4.5 5v14A2.5 2.5 0 0 0 7 21.5h10A2.5 2.5 0 0 0 19.5 19V8.5z" fill="#fff" stroke="${cor}" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M13.5 2.5V8.5H19.5" fill="none" stroke="${cor}" stroke-width="1.5" stroke-linejoin="round"/>
    <rect x="6.5" y="13" width="11" height="6" rx="1.4" fill="${cor}"/>
    <text x="12" y="17.4" text-anchor="middle" font-size="4.2" font-weight="700" fill="#fff" font-family="Arial, sans-serif">${esc(rotulo)}</text>
  </svg>`;
}
function statusBadge(s) {
  const m = {
    'Aguardando Pagamento Cliente': 'badge-orange',
    'Aguardando Documentos':        'badge-yellow',
    'Aguardando Pagamento GRU':     'badge-yellow',
    'Pronto para Análise':          'badge-blue',
    'Em Análise':                   'badge-blue',
    'Em análise':                   'badge-blue',
    'Aguardando Assinatura':        'badge-orange',
    'Aguardando Protocolo (email)': 'badge-purple',
    'A Protocolar':                 'badge-blue',
    'Em Análise (Email)':           'badge-blue',
    'Em Deferimento':               'badge-green',
    'Parado':                       'badge-gray',
    'Processo Futuro':              'badge-purple',
    'Deferido':                     'badge-green',
    'Indeferido':                   'badge-red',
    'Arquivado':                    'badge-gray',
  };
  return m[s] || 'badge-gray';
}
function validadeBadge(dias) {
  if (dias === null || dias === undefined) return '';
  if (dias < 0)   return `<span class="badge badge-red">Vencido há ${Math.abs(dias)}d</span>`;
  if (dias <= 30)  return `<span class="badge badge-red">${dias}d</span>`;
  if (dias <= 60)  return `<span class="badge badge-yellow">${dias}d</span>`;
  return `<span class="badge badge-green">${dias}d</span>`;
}

// Remove acentos e deixa minúsculo (para comparar espécie/atividade)
function semAcento(s) {
  return String(s || '').normalize('NFD').replace(new RegExp('[\\u0300-\\u036f]', 'g'), '').toLowerCase();
}

// Pasta com os ícones (imagens fornecidas)
const IMG = 'icones/';

// ---- MINIATURA POR TIPO DE ARMA (imagens) ----
function armaSvg(especie) {
  const e = semAcento(especie);
  let f = 'pistola';
  if (e.includes('revolver')) f = 'revolver';
  else if (e.includes('espingarda')) f = 'espingarda';
  else if (e.includes('carabina') || e.includes('fuzil')) f = 'carabina';
  return `<img src="${IMG}${f}.png?v=137" alt="${esc(especie || 'Arma')}" class="ico-arma" onerror="this.style.display='none'">`;
}

// ---- ÍCONES DAS SEÇÕES (imagens) ----
const ICONS = {
  documentos:  `<img src="${IMG}documentos.png?v=137" alt="" class="ico-img" onerror="this.style.display='none'">`,
  processos:   `<img src="${IMG}processos.png?v=137" alt="" class="ico-img" onerror="this.style.display='none'">`,
  validades:   `<img src="${IMG}validades.png?v=137" alt="" class="ico-img" onerror="this.style.display='none'">`,
  armas:       `<img src="${IMG}acervo.png?v=137" alt="" class="ico-img" onerror="this.style.display='none'">`,
  informacoes: `<img src="${IMG}informacoes.png?v=137" alt="" class="ico-img" onerror="this.style.display='none'">`,
  dados:       `<img src="${IMG}dados.png?v=140" alt="" class="ico-img" onerror="this.style.display='none'">`,
};

// ---- ÍCONES DOS TIPOS DE ACERVO (imagens) ----
const ACERVO_ICONS = {
  atirador: `<img src="${IMG}atirador.png?v=137" alt="" class="ico-ac" onerror="this.style.display='none'">`,
  cacador:  `<img src="${IMG}cacador.png?v=137" alt="" class="ico-ac" onerror="this.style.display='none'">`,
  defesa:   `<img src="${IMG}defesa.png?v=137" alt="" class="ico-ac" onerror="this.style.display='none'">`,
  outro:    `<img src="${IMG}pistola.png?v=137" alt="" class="ico-ac" onerror="this.style.display='none'">`,
};

// ---- NAVEGAÇÃO ENTRE MENU E SEÇÕES ----
const SECOES = {
  documentos: { titulo: 'Documentos',              icone: ICONS.documentos,  render: renderDocumentos },
  processos:  { titulo: 'Processos',               icone: ICONS.processos,   render: renderProcessos },
  validades:  { titulo: 'Validades de Documentos', icone: ICONS.validades,   render: renderValidades },
  dados:      { titulo: 'Dados Cadastrais',        icone: ICONS.dados,       render: renderDadosCadastrais },
  armas:      { titulo: 'Acervo de Armas',         icone: ICONS.armas,       render: renderArmas },
  habitualidades: { titulo: 'Habitualidades',     icone: `<img src="${IMG}atirador.png?v=137" alt="" class="ico-img" onerror="this.style.display='none'">`, render: renderHabitualidades },
  informacoes:{ titulo: 'Informações importantes', icone: ICONS.informacoes, render: renderInformacoes },
};

// ---- AVISOS (banner no topo, configurável no Gestão) ----
function corSeguraAviso(v, fallback) {
  return /^#[0-9a-fA-F]{3,8}$/.test(String(v || '')) ? v : fallback;
}
function renderAvisosPortal() {
  const box = document.getElementById('portal-avisos');
  if (!box) return;
  const avisos = (PORTAL_DADOS && Array.isArray(PORTAL_DADOS.avisos)) ? PORTAL_DADOS.avisos : [];
  if (!avisos.length) { box.innerHTML = ''; return; }
  box.innerHTML = avisos.map(a => {
    const cor   = corSeguraAviso(a.cor, '#7c2d12');
    const fundo = corSeguraAviso(a.fundo, '#fef3c7');
    const peso  = a.negrito ? '700' : '400';
    const est   = a.italico ? 'italic' : 'normal';
    const tam   = Math.min(28, Math.max(10, Number(a.tamanho) || 14));
    const alin  = ['left', 'center', 'right'].includes(a.alinhamento) ? a.alinhamento : 'center';
    return `<div style="background:${fundo};color:${cor};font-weight:${peso};font-style:${est};font-size:${tam}px;text-align:${alin};padding:12px 16px;border-radius:10px;margin-bottom:10px;line-height:1.4">${esc(a.texto || '')}</div>`;
  }).join('');
}

function renderMenu() {
  const el = document.getElementById('portal-menu');
  const d = PORTAL_DADOS || {};
  const contagem = {
    documentos:  PORTAL_FILES ? PORTAL_FILES.length : null,
    processos:   (d.processos || []).length,
    validades:   (d.validades || []).length,
    armas:       (d.armas || []).length,
    informacoes: (d.informacoes || []).length,
    habitualidades: d.habitualidades ? d.habitualidades.registros.length : null,
  };
  const legenda = {
    documentos:  'Documentos disponíveis para baixar',
    processos:   'Acompanhe seus processos em andamento',
    validades:   'Datas de validade dos seus documentos',
    dados:       'CR, categorias, nível e endereços',
    armas:       'Consulte o seu acervo de armas',
    informacoes: 'Avisos e informações importantes',
    habitualidades: 'Seus treinos e competições de tiro',
  };
  el.style.display = '';
  el.innerHTML = Object.entries(SECOES).filter(([chave]) => chave !== 'habitualidades' || d.habitualidades).map(([chave, s]) => {
    const n = contagem[chave];
    const badge = (n === null || n === undefined) ? '' : `<span class="menu-card-count">${n}</span>`;
    return `<div class="menu-card" onclick="abrirSecao('${chave}')">
      <div class="menu-card-icon">${s.icone}</div>
      <h2>${esc(s.titulo)}${badge}</h2>
      <p>${esc(legenda[chave])}</p>
    </div>`;
  }).join('');
}

function abrirSecao(chave) {
  const s = SECOES[chave];
  if (!s) return;
  const menu = document.getElementById('portal-menu');
  const view = document.getElementById('portal-view');
  menu.style.display = 'none';
  view.style.display = '';
  view.innerHTML = `
    <button class="btn-voltar" onclick="voltarMenu()">← Voltar</button>
    <div class="section">
      <div class="section-header">
        <div class="icon sec-icon">${s.icone}</div>
        <h2>${esc(s.titulo)}</h2>
      </div>
      <div class="section-body" id="secao-conteudo"></div>
    </div>`;
  window.scrollTo(0, 0);
  s.render(document.getElementById('secao-conteudo'));
}

function voltarMenu() {
  document.getElementById('portal-view').style.display = 'none';
  document.getElementById('portal-view').innerHTML = '';
  document.getElementById('portal-menu').style.display = '';
  window.scrollTo(0, 0);
}

// ---- DOCUMENTOS ----
async function baixarArquivo(nome) {
  const url = `${WORKER_URL}/download?token=${encodeURIComponent(token)}&name=${encodeURIComponent(nome)}`;
  window.open(url, '_blank');
  try {
    await fetch(`${WORKER_URL}/log-download`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, arquivo: nome }),
    });
  } catch(e) {}
}

function renderDocumentos(el) {
  if (PORTAL_ERRO_FILES) {
    el.innerHTML = `<div class="empty-state" style="color:var(--red)">Erro ao carregar documentos: ${esc(PORTAL_ERRO_FILES)}</div>`;
    return;
  }
  const files = PORTAL_FILES;
  if (!files || files.length === 0) {
    el.innerHTML = '<div class="empty-state">Nenhum documento disponível no momento.</div>';
    return;
  }
  el.innerHTML = files.map(f => `
    <div class="file-item">
      <div class="file-icon">${fileIcon(f.name)}</div>
      <div class="file-info">
        <div class="file-name" title="${esc(f.name)}">${esc(f.name)}</div>
        <div class="file-meta">${fmtSize(f.size)}${f.modified ? ' · ' + fmtDate(f.modified) : ''}</div>
      </div>
      ${f.downloadUrl
        ? `<button class="btn-baixar" data-nome="${esc(f.name)}" onclick="baixarArquivo(this.dataset.nome)">⬇ Baixar</button>`
        : `<span style="font-size:12px;color:var(--muted)">Indisponível</span>`
      }
    </div>
  `).join('');
}

// ---- PROCESSOS ----
function infoProcesso(p) {
  const d = p.dados || {};
  const tipo = p.tipo || '';
  const linhas = [];
  if (tipo === 'Guia de Tráfego') {
    if (d.tipoGuia) linhas.push(esc(d.tipoGuia));
    if (d.cidadeGuia) linhas.push(esc(d.cidadeGuia) + (d.ufGuia ? '/' + esc(d.ufGuia) : ''));
    if (d.nomeClube)  linhas.push(esc(d.nomeClube));
    if (d.arma)       linhas.push(esc(d.arma));
  } else if (tipo === 'Alteração de Endereço') {
    const end = [d.endLogradouro, d.endNumero, d.endCidade, d.endUF].filter(Boolean);
    if (end.length) linhas.push('Novo Endereço: ' + end.map(esc).join(', '));
  } else if (tipo === 'Inclusão de Atividade' || tipo === 'Exclusão de Atividade') {
    if (d.atividade) linhas.push(esc(d.atividade));
  } else {
    if (d.arma) linhas.push(esc(d.arma));
  }
  return linhas.join(' · ');
}

function renderProcessos(el) {
  const processos = (PORTAL_DADOS || {}).processos;
  if (!processos || processos.length === 0) {
    el.innerHTML = '<div class="empty-state">Nenhum processo em andamento no momento.</div>';
    return;
  }
  el.innerHTML = processos.map(p => {
    const info = infoProcesso(p);
    return `
    <div class="processo-item">
      <div class="processo-info">
        <div class="tipo">${esc(p.tipo)}</div>
        ${info ? `<div class="meta">${info}</div>` : ''}
      </div>
      <span class="badge ${statusBadge(p.status)}">${esc(p.status || '—')}</span>
    </div>`;
  }).join('');
}

// ---- VALIDADES ----
function renderValidades(el) {
  const validades = (PORTAL_DADOS || {}).validades;
  const aviso = `<div class="aviso-validades">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.6 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
    <span>ATENÇÃO: É dever e obrigação do CAC de manter em dia a validade de seus documentos.</span>
  </div>`;
  if (!validades || validades.length === 0) {
    el.innerHTML = aviso + '<div class="empty-state">Nenhuma validade cadastrada.</div>';
    return;
  }
  el.innerHTML = aviso + validades.map(v => `
    <div class="validade-item">
      <span class="validade-label">
        ${esc(v.label)}
        ${v.arma     ? `<span class="validade-detalhe">${esc(v.arma)}</span>`     : ''}
        ${v.tipoGuia ? `<span class="validade-detalhe">${esc(v.tipoGuia)}</span>` : ''}
        ${v.local    ? `<span class="validade-detalhe">${esc(v.local)}</span>`    : ''}
      </span>
      <div class="validade-right">
        <span class="validade-data">${fmtDate(v.data)}</span>
        ${validadeBadge(v.dias)}
      </div>
    </div>
  `).join('');
}

// ---- DADOS CADASTRAIS ----
function renderDadosCadastrais(el) {
  const d = (PORTAL_DADOS || {}).dadosCadastrais || {};
  const cats = Array.isArray(d.categorias) ? d.categorias : [];
  const linha = (label, valorHtml) => `<div class="dado-linha"><span class="dado-label">${esc(label)}</span><span class="dado-valor">${valorHtml}</span></div>`;

  const catsHtml = cats.length ? cats.map(c => `<span class="dado-tag">${esc(c)}</span>`).join(' ') : '—';

  let html = `<div class="dado-grupo">`;
  html += linha('Número do CR', esc(d.numeroCR || '—'));
  html += linha('Validade do CR', d.validadeCR ? fmtDate(d.validadeCR) : '—');
  html += linha('Categorias', catsHtml);
  if (cats.includes('Atirador')) html += linha('Nível de Atirador', esc(d.nivelAtirador || '—'));
  html += `</div>`;

  html += `<div class="dado-grupo"><div class="dado-subtitulo">Endereços</div>`;
  html += linha('1º Endereço', esc(d.endereco1 || '—'));
  html += linha('2º Endereço', esc(d.endereco2 || '—'));
  html += `</div>`;

  el.innerHTML = html;
}

// ---- ACERVO DE ARMAS ----
function armaItem(a) {
  return `
    <div class="arma-item">
      <div class="arma-icon" title="${esc(a.especie || 'Arma')}">${armaSvg(a.especie)}</div>
      <div class="arma-info">
        <div class="arma-nome">${esc(a.marca || '')} ${esc(a.modelo || '')}</div>
        <div class="arma-meta">
          ${a.especie ? esc(a.especie) + ' · ' : ''}${esc(a.calibre || '—')}
          ${a.serie ? ' · Série: ' + esc(a.serie) : ''}
        </div>
        ${(a.sigma || a.sinarm) ? `<div class="arma-meta">
          ${a.sigma  ? 'SIGMA: '  + esc(a.sigma)  + (a.sinarm ? ' · ' : '') : ''}
          ${a.sinarm ? 'SINARM: ' + esc(a.sinarm) : ''}
        </div>` : ''}
      </div>
      <div class="arma-badges">
        ${a.grupo === 'Restrito'  ? `<span class="badge badge-red">Restrito</span>`    : ''}
        ${a.grupo === 'Permitido' ? `<span class="badge badge-green">Permitido</span>` : ''}
      </div>
    </div>`;
}

function barra(label, atual, max) {
  const pct = Math.min(100, Math.round(atual / max * 100));
  const cor = atual >= max ? '#dc2626' : atual >= max - 1 ? '#d97706' : '#16a34a';
  return `<div class="acervo-barra">
    <div class="acervo-barra-label">
      <span>${esc(label)}</span>
      <span style="color:${atual >= max ? '#dc2626' : 'var(--muted)'}"><strong>${atual}</strong> / ${max}${atual >= max ? ' — LIMITE ATINGIDO' : ''}</span>
    </div>
    <div class="acervo-barra-track"><div class="acervo-barra-fill" style="width:${pct}%;background:${cor}"></div></div>
  </div>`;
}

// Cabeçalho de um tipo de acervo, com símbolo grande (estande de tiro / javali / escudo)
function acervoHeader(simbolo, titulo, cor) {
  return `<div class="acervo-tipo-header" style="--acervo-cor:${cor}">
    <span class="acervo-tipo-simbolo">${simbolo}</span>
    <span class="acervo-tipo-titulo">${esc(titulo)}</span>
  </div>`;
}

function renderArmas(el) {
  const armas = (PORTAL_DADOS || {}).armas;
  const categorias = (PORTAL_DADOS || {}).categorias;
  if (!armas || armas.length === 0) {
    el.innerHTML = '<div class="empty-state">Nenhuma arma cadastrada.</div>';
    return;
  }

  const cats = categorias || [];
  const temAtirador = cats.includes('Atirador');
  const temCacador  = cats.includes('Caçador');

  const armAti = armas.filter(a => a.atividade === 'Atirador');
  const permAti = armAti.filter(a => a.grupo === 'Permitido');

  const armCac  = armas.filter(a => a.atividade === 'Caçador');
  const resCac  = armCac.filter(a => a.grupo === 'Restrito');

  const armPF   = armas.filter(a => a.orgao === 'PF - Defesa Pessoal');
  const permPF  = armPF.filter(a => a.grupo === 'Permitido');

  const outrasAtividades = [...new Set(armas.map(a => a.atividade).filter(v => v && v !== 'Atirador' && v !== 'Caçador'))];
  const armOutras = outrasAtividades
    .map(atv => ({ label: atv, lista: armas.filter(a => a.atividade === atv && a.orgao !== 'PF - Defesa Pessoal') }))
    .filter(g => g.lista.length);

  let html = '';

  if (temAtirador || armAti.length) {
    html += `<div class="acervo-bloco acervo-atirador">
      ${acervoHeader(ACERVO_ICONS.atirador, 'Acervo Atirador', '#2563eb')}
      <div class="acervo-limites">${barra('Calibre Permitido', permAti.length, 4)}</div>
      <div class="acervo-lista">
        ${armAti.length ? armAti.map(armaItem).join('') : '<div class="empty-state">Nenhuma arma neste acervo.</div>'}
      </div>
    </div>`;
  }

  if (temCacador || armCac.length) {
    html += `<div class="acervo-bloco acervo-cacador">
      ${acervoHeader(ACERVO_ICONS.cacador, 'Acervo Caçador', '#a16207')}
      <div class="acervo-limites">
        ${barra('Total de armas', armCac.length, 6)}
        ${barra('Calibre Restrito', resCac.length, 2)}
      </div>
      <div class="acervo-lista">
        ${armCac.length ? armCac.map(armaItem).join('') : '<div class="empty-state">Nenhuma arma neste acervo.</div>'}
      </div>
    </div>`;
  }

  if (armPF.length) {
    html += `<div class="acervo-bloco acervo-defesa">
      ${acervoHeader(ACERVO_ICONS.defesa, 'Defesa Pessoal (PF)', '#16a34a')}
      <div class="acervo-limites">${barra('Calibre Permitido', permPF.length, 2)}</div>
      <div class="acervo-lista">${armPF.map(armaItem).join('')}</div>
    </div>`;
  }

  armOutras.forEach(g => {
    html += `<div class="acervo-bloco">
      ${acervoHeader(ACERVO_ICONS.outro, g.label, '#64748b')}
      <div class="acervo-lista">${g.lista.map(armaItem).join('')}</div>
    </div>`;
  });

  el.innerHTML = html || '<div class="empty-state">Nenhuma arma cadastrada.</div>';
}

// ---- HABITUALIDADES (atirador desportivo) ----
// Mesmas regras do Gestão: janela de 12 meses; conta 1 habitualidade por dia em cada grupo de armas.
const HAB_GRUPOS = [
  { key: 'curta-permitido',  label: 'Armas curtas (revólver ou pistola) de calibre permitido' },
  { key: 'curta-restrito',   label: 'Armas curtas (revólver ou pistola) de calibre restrito' },
  { key: 'raiada-permitido', label: 'Arma longa de alma raiada (carabina/fuzil) de calibre permitido' },
  { key: 'raiada-restrito',  label: 'Arma longa de alma raiada (carabina/fuzil) de calibre restrito' },
  { key: 'lisa-permitido',   label: 'Arma longa de alma lisa (espingarda) de calibre permitido' },
  { key: 'lisa-restrito',    label: 'Arma longa de alma lisa (espingarda) de calibre restrito' },
];
const HAB_METAS = {
  I:   { treinos: 8,  comps: 0, est: 0, nac: 0, texto: '8 habitualidades' },
  II:  { treinos: 12, comps: 4, est: 2, nac: 0, texto: '12 habitualidades, sendo 4 competições (2 estaduais ou acima)' },
  III: { treinos: 20, comps: 6, est: 0, nac: 2, texto: '20 habitualidades, sendo 6 competições (2 nacionais ou internacionais)' },
};
const HAB_PESO = { treino: 0, clube: 1, estadual: 2, nacional: 3, internacional: 4 };
const HAB_DATA_INICIO = '2023-12-22';
function habIso(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
// Grupo da arma do acervo (curta / longa raiada / longa lisa x permitido / restrito)
function habGrupoArma(a) {
  const e = semAcento(a.especie || '');
  const tipo = /revolver|pistola/.test(e) ? 'curta' : /espingarda/.test(e) ? 'lisa' : /carabina|fuzil|rifle/.test(e) ? 'raiada' : '';
  const g = a.grupo === 'Restrito' ? 'restrito' : (a.grupo === 'Permitido' ? 'permitido' : '');
  return tipo && g ? `${tipo}-${g}` : '';
}
function habInicioGrupo(armas) {
  const datas = armas.map(a => a.aquisicao || '');
  if (!datas.length || datas.some(d => !d || d < HAB_DATA_INICIO)) return HAB_DATA_INICIO;
  return datas.sort()[0];
}
function habPeriodos(inicio) {
  const hoje = habIso(new Date());
  const out = [];
  let ini = new Date(inicio + 'T00:00:00');
  for (let i = 0; i < 30; i++) {
    const fim = new Date(ini); fim.setFullYear(fim.getFullYear() + 1);
    out.push({ ini: habIso(ini), fim: habIso(fim), atual: habIso(ini) <= hoje && hoje < habIso(fim) });
    if (habIso(fim) > hoje) break;
    ini = fim;
  }
  return out;
}
function habResumo(regs, per) {
  const dias = {};
  regs.forEach(r => {
    if (!r.data || r.data < per.ini || r.data >= per.fim) return;
    const d = dias[r.data] || (dias[r.data] = { comp: false, peso: 0 });
    if (r.tipo === 'competicao') { d.comp = true; d.peso = Math.max(d.peso, HAB_PESO[r.ambito] || 1); }
  });
  const l = Object.values(dias);
  return { dias: l.length, comps: l.filter(d => d.comp).length,
           est: l.filter(d => d.comp && d.peso >= 2).length, nac: l.filter(d => d.comp && d.peso >= 3).length };
}
// O que falta para cumprir a meta no período (ex.: "3 habitualidades · 1 competição")
function habFaltas(res, meta) {
  const f = [];
  const hab = Math.max(0, meta.treinos - res.dias);
  const comp = Math.max(0, meta.comps - res.comps);
  const est = Math.max(0, meta.est - res.est);
  const nac = Math.max(0, meta.nac - res.nac);
  if (hab) f.push(`${hab} habitualidade${hab > 1 ? 's' : ''}`);
  if (comp) f.push(`${comp} competiç${comp > 1 ? 'ões' : 'ão'}`);
  if (est) f.push(`${est} competiç${est > 1 ? 'ões' : 'ão'} estadua${est > 1 ? 'is' : 'l'} ou acima`);
  if (nac) f.push(`${nac} competiç${nac > 1 ? 'ões' : 'ão'} naciona${nac > 1 ? 'is' : 'l'} ou internaciona${nac > 1 ? 'is' : 'l'}`);
  return f;
}
function toggleHabArmas(i) {
  const el = document.getElementById('hab-armas-' + i);
  if (el) el.style.display = el.style.display === 'none' ? '' : 'none';
}
function toggleHabLista(i) {
  const el = document.getElementById('hab-lista-' + i);
  if (el) el.style.display = el.style.display === 'none' ? '' : 'none';
}
function renderHabitualidades(el) {
  const h = (PORTAL_DADOS || {}).habitualidades;
  if (!h) { el.innerHTML = '<div class="empty-state">Disponível apenas para atiradores desportivos.</div>'; return; }
  const regs = h.registros || [];
  const nivel = h.nivel || 'I';
  const meta = HAB_METAS[nivel] || HAB_METAS.I;
  const armasAti = ((PORTAL_DADOS || {}).armas || []).filter(a => a.atividade === 'Atirador');
  // Só os grupos de armas que existem no acervo de Atirador
  const grupos = HAB_GRUPOS.filter(g => armasAti.some(a => habGrupoArma(a) === g.key));
  if (!grupos.length) { el.innerHTML = '<div class="empty-state">Nenhuma arma no acervo de Atirador.</div>'; return; }
  let html = `<div class="hab-intro">Nível <strong>${esc(nivel)}</strong>: em cada período de 12 meses é preciso ter <strong>${esc(meta.texto)}</strong> com arma de cada grupo do seu acervo. Treinos e competições contam; vários registros no mesmo dia e no mesmo grupo contam como 1.</div>`;
  grupos.forEach((g, gi) => {
    const armasGrupo = armasAti.filter(a => habGrupoArma(a) === g.key);
    const inicio = habInicioGrupo(armasGrupo);
    const doGrupo = regs.filter(r => r.grupo === g.key).sort((a, b) => ((b.data || '') + (b.hora || '')).localeCompare((a.data || '') + (a.hora || '')));
    const linhas = habPeriodos(inicio).map(per => {
      const res = habResumo(doGrupo, per);
      const ok = res.dias >= meta.treinos && res.comps >= meta.comps && res.est >= meta.est && res.nac >= meta.nac;
      const faltas = ok ? [] : habFaltas(res, meta);
      const passou = !per.atual && per.fim <= habIso(new Date());
      return `<tr${per.atual ? ' class="hab-atual"' : ''}>
        <td><span class="hab-per">${fmtDate(per.ini)} a ${fmtDate(per.fim)}</span>${per.atual ? '<br><strong>Período atual</strong>' : ''}</td>
        <td class="hab-num">${res.dias}</td>
        <td class="hab-num">${res.comps}</td>
        <td>${ok ? '<span class="hab-ok">✔ Cumpre</span>' : `<span class="hab-falta">Não</span>${faltas.length ? `<div class="hab-faltam">${passou ? 'Faltaram' : 'Faltam'}: ${esc(faltas.join(' · '))}</div>` : ''}`}</td>
      </tr>`;
    }).join('');
    html += `<div class="hab-card">
      <div class="hab-card-titulo">${esc('Atirador — ' + g.label)}</div>
      <div class="hab-tabela-wrap"><table class="hab-tabela">
        <thead><tr><th>Período</th><th title="Habitualidades (1 por dia)">Total</th><th title="Competições">Comp.</th><th>Nível ${esc(nivel)}</th></tr></thead>
        <tbody>${linhas}</tbody>
      </table></div>
      <button class="hab-btn" onclick="toggleHabArmas(${gi})">Ver armas deste grupo (${armasGrupo.length})</button>
      <button class="hab-btn" onclick="toggleHabLista(${gi})">Ver registros (${doGrupo.length})</button>
      <div id="hab-armas-${gi}" style="display:none">
        <div class="hab-armas-txt">Faça as habitualidades com qualquer uma destas armas para cumprir este grupo:</div>
        <div class="hab-tabela-wrap"><table class="hab-tabela">
          <thead><tr><th>Arma</th><th>Calibre</th><th>Nº Série</th><th>SIGMA</th></tr></thead>
          <tbody>${armasGrupo.map(a => `<tr><td><strong>${esc([a.especie, a.marca, a.modelo].filter(Boolean).join(' ') || 'Arma')}</strong>${a.aquisicao ? `<div class="hab-per">Aquisição: ${fmtDate(a.aquisicao)}</div>` : ''}</td><td>${esc(a.calibre || '—')}</td><td>${esc(a.serie || '—')}</td><td>${esc(a.sigma || '—')}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>
      <div id="hab-lista-${gi}" style="display:none">
        <div class="hab-tabela-wrap"><table class="hab-tabela">
          <thead><tr><th>Data e hora</th><th>SIGMA</th><th>Calibre</th><th>Evento</th></tr></thead>
          <tbody>${doGrupo.map(r => `<tr><td>${fmtDate(r.data)} ${esc(r.hora || '')}</td><td>${esc(r.sigma || '—')}</td><td>${esc(r.calibre || '—')}</td><td class="hab-ev">${esc(r.evento || '')}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>
    </div>`;
  });
  el.innerHTML = html;
}

// ---- INFORMAÇÕES IMPORTANTES ----
function renderInformacoes(el) {
  const infos = (PORTAL_DADOS || {}).informacoes || [];
  if (!infos.length) {
    el.innerHTML = '<div class="empty-state">Nenhuma informação disponível no momento.</div>';
    return;
  }
  el.innerHTML = infos.map((c, i) => `
    <div class="info-card">
      <button class="info-card-head" onclick="toggleInfoCard(${i})" aria-expanded="false">
        <span>${esc(c.titulo || 'Informação')}</span>
        <span class="info-card-seta" id="info-seta-${i}">▾</span>
      </button>
      <div class="info-card-body" id="info-body-${i}" style="display:none">${esc(c.conteudo || '')}</div>
    </div>
  `).join('');
}

function toggleInfoCard(i) {
  const body = document.getElementById(`info-body-${i}`);
  const seta = document.getElementById(`info-seta-${i}`);
  if (!body) return;
  const aberto = body.style.display !== 'none';
  body.style.display = aberto ? 'none' : 'block';
  if (seta) seta.textContent = aberto ? '▾' : '▴';
}

// ---- CARREGAR DADOS ----
function renderMenuSkeleton() {
  const el = document.getElementById('portal-menu');
  el.innerHTML = Array.from({ length: 5 }).map(() => `
    <div class="menu-card menu-card-skeleton">
      <div class="menu-card-icon" style="background:#e2e8f0"></div>
      <div class="skeleton" style="width:60%;margin:14px auto 6px"></div>
      <div class="skeleton" style="width:80%;margin:0 auto"></div>
    </div>`).join('');
}

async function carregarPortal() {
  renderMenuSkeleton();
  try {
    const [resDados, resFiles] = await Promise.all([
      fetch(`${WORKER_URL}/dados?token=${encodeURIComponent(token)}`),
      fetch(`${WORKER_URL}/files?token=${encodeURIComponent(token)}`),
    ]);

    if (resDados.status === 401 || resFiles.status === 401) {
      const err = await resDados.json().catch(() => ({}));
      alert(err.error || 'Sua sessão expirou. Faça login novamente.');
      sair();
      return;
    }

    PORTAL_DADOS = resDados.ok ? await resDados.json() : { validades: [], processos: [], armas: [], categorias: [], informacoes: [] };

    if (resFiles.ok) {
      const fData = await resFiles.json();
      PORTAL_FILES = fData.files || [];
    } else {
      const errBody = await resFiles.json().catch(() => ({}));
      PORTAL_ERRO_FILES = errBody.error || ('HTTP ' + resFiles.status);
      PORTAL_FILES = [];
    }

    renderAvisosPortal();
    renderMenu();
  } catch (err) {
    document.getElementById('portal-menu').innerHTML =
      '<div class="empty-state">Erro ao carregar dados. Verifique sua conexão e tente novamente.</div>';
  }
}

carregarPortal();
