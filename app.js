
// ============ BADGE DE VERSAO (discreto) ============
function showVersionBadge() {
  let badge = document.getElementById('versionBadge');
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'versionBadge';
    badge.style.cssText = 'position:fixed;bottom:4px;right:6px;font-size:10px;color:rgba(0,0,0,0.5);z-index:9999;pointer-events:none;font-family:monospace;background:rgba(255,255,255,0.7);padding:2px 6px;border-radius:4px;';
    document.body.appendChild(badge);
  }
  badge.textContent = 'v' + APP_VERSION + ' | commit ' + APP_BUILD;
}

// ============ VERSAO DO SISTEMA ============
const APP_VERSION = '2026-11-27-v32';
const APP_BUILD = 'isolamento-instancias';

// ============ DATA MOCK ============
const SECTORS = Array.from({length: 20}, (_, i) => ({
  id: i + 1,
  name: `Setor ${String(i + 1).padStart(2, '0')}`,
  congregations: Array.from({length: 6}, (_, j) => ({
    id: (i * 6) + j + 1,
    code: String((i * 6) + j + 1).padStart(3, '0'),
    name: `Congregação ${String((i * 6) + j + 1).padStart(3, '0')}`,
    address: `Rua ${String.fromCharCode(65 + j)} ${100 + i * 10}, Bairro ${i + 1}`
  }))
}));

const MOCK_PEOPLE = [
  { id: 1, name: "João da Silva", congregationId: 1, phone: "(11) 99999-1111", type: "Membro", memberCode: "ADM100001" },
  { id: 2, name: "Maria Santos", congregationId: 1, phone: "(11) 99999-2222", type: "Membro", memberCode: "ADM100002" },
  { id: 3, name: "Pedro Oliveira", congregationId: 1, phone: "(11) 99999-3333", type: "Visitante", memberCode: null },
  { id: 4, name: "Ana Costa", congregationId: 2, phone: "(11) 99999-4444", type: "Membro", memberCode: "ADM100004" },
  { id: 5, name: "Carlos Ferreira", congregationId: 2, phone: "(11) 99999-5555", type: "Membro", memberCode: "ADM100005" },
  { id: 6, name: "Lucia Almeida", congregationId: 3, phone: "(11) 99999-6666", type: "Membro", memberCode: "ADM100006" },
];

// ============ PERFIS / HIERARQUIA ============
// Hierarquia (maior = mais poder):
//   sede (Tesouraria ADM Sede)            ÔåÆ tudo, todos os cadastros
//   tesoureiro_setor (Tesoureiro de Setor)ÔåÆ vis├úo do seu setor, cadastra tesoureiro de congrega├º├úo
//   tesoureiro_congregacao                ÔåÆ vis├úo da sua congrega├º├úo, cadastra coletores locais
//   coletor                               ÔåÆ coleta na sua congrega├º├úo (travado)
//   membro                                ÔåÆ v├¬ seus pr├│prios d├¡zimos/ofertas + QR
const ROLE_HIERARCHY = { sede: 5, tesoureiro_setor: 4, tesoureiro_congregacao: 3, coletor: 2, membro: 1 };
const ROLE_LABELS = {
  sede: 'Tesouraria ADM Sede',
  tesoureiro_setor: 'Tesoureiro de Setor',
  tesoureiro_congregacao: 'Tesoureiro de Congregação',
  coletor: 'Coletor',
  membro: 'Membro'
};
const ROLE_DESC = {
  sede: 'Recebe os setores, confere valores e comprovantes e acompanha o financeiro geral.',
  tesoureiro_setor: 'Aprova despesas e valida os fechamentos das congregações do seu setor.',
  tesoureiro_congregacao: 'Registra recebimentos, lança despesas e fecha a semana da congregação.',
  coletor: 'Somente registra os recebimentos do culto e consulta o movimento do dia.',
  membro: 'Vê seus dízimos e ofertas e possui QR code único.'
};
const ROLE_CREATES = {
  sede: ['sede', 'tesoureiro_setor', 'tesoureiro_congregacao', 'coletor', 'membro'],
  tesoureiro_setor: ['tesoureiro_congregacao', 'coletor', 'membro'],
  tesoureiro_congregacao: ['coletor', 'membro'],
  coletor: [],
  membro: []
};

// ============ M├ôDULO SIMPLIFICADO POR PERFIL ============
// Cada perfil vê uma tela inicial com o propósito do seu módulo e apenas os
// botões necessários para a sua função. A linguagem é a mais direta possível.
const ROLE_MODULE = {
  coletor: {
    label: 'Coletor',
    title: 'Registrar o culto de hoje',
    purpose: 'Você registra os dízimos e ofertas do culto. O fechamento do movimento é feito pela tesouraria da congregação.',
    color: '#2E7D32',
    actions: [
      { icon: 'Ô×ò', label: 'Novo recebimento', desc: 'Registrar um d├¡zimo ou oferta', screen: 'screenNewReceipt', handler: 'startCollection', primary: true },
      { icon: '­ƒôï', label: 'Movimento do dia', desc: 'Ver o que voc├¬ registrou hoje', screen: 'screenDay' },
    ],
    steps: [
      'Toque em "Novo recebimento".',
      'Dite os dados ou preencha manualmente.',
      'Confirme a pessoa e o valor.',
      'No fim do culto, a congregação fecha o movimento.',
    ],
  },
  tesoureiro_congregacao: {
    label: 'Tesouraria da Congregação',
    title: 'Cuidar do movimento da congregação',
    purpose: 'Registre recebimentos, acompanhe o dia, feche o culto e, ao fim da semana, envie o movimento ao setor. As despesas precisam da aprovação do setor.',
    color: '#1B3A5C',
    actions: [
      { icon: 'Ô×ò', label: 'Novo recebimento', desc: 'Registrar um d├¡zimo ou oferta', screen: 'screenNewReceipt', handler: 'startCollection', primary: true },
      { icon: '­ƒôï', label: 'Movimento do dia', desc: 'Ver todos os lan├ºamentos de hoje', screen: 'screenDay' },
      { icon: 'Ô£à', label: 'Confirmar PIX recebido', desc: 'Conferir d├¡zimos/ofertas PIX e confirmar quando cair na conta', screen: 'screenEntries', handler: 'openPendingPixConfirmations', primary: false },
      { icon: '­ƒôà', label: 'Fechar a semana', desc: 'Fechar o movimento e enviar ao setor', screen: 'screenWeeklyClose' },
      { icon: '­ƒÆ©', label: 'Despesas e contas', desc: 'Lan├ºar despesas e ver o que est├í a pagar', screen: 'screenFinanceControl' },
      { icon: '­ƒæÑ', label: 'Cadastros da congrega├º├úo', desc: 'Cadastrar coletores e membros', screen: 'screenAdmin' },
    ],
    steps: [
      'Registre os recebimentos do culto.',
      'Acompanhe o dia e feche o culto ao terminar.',
      'Lance as despesas da semana com comprovante.',
      'Aguarde o setor aprovar as despesas pendentes.',
      'Feche a semana e envie ao setor.',
    ],
  },
  tesoureiro_setor: {
    label: 'Tesouraria do Setor',
    title: 'Acompanhar e validar as congregações',
    purpose: 'Veja o que cada congregação do seu setor registrou, aprove despesas e valide os fechamentos da semana.',
    color: '#B8923A',
    actions: [
      { icon: '­ƒôà', label: 'Pend├¬ncias da semana', desc: 'Congrega├º├Áes em aberto, fechadas e validadas', screen: 'screenWeeklyClose', primary: true },
      { icon: 'Ô£à', label: 'Aprovar despesas', desc: 'Revisar despesas aguardando aprova├º├úo', screen: 'screenFinanceControl' },
      { icon: '­ƒôè', label: 'Painel do setor', desc: 'Ver totais, gr├íficos e movimentos', screen: 'screenDashboard' },
      { icon: '­ƒæÑ', label: 'Congrega├º├Áes e cadastros', desc: 'Cadastrar congrega├º├Áes, coletores e membros', screen: 'screenAdmin' },
    ],
    steps: [
      'Aprove as despesas pendentes das congregações.',
      'Acompanhe quem ainda não fechou a semana.',
      'Valide os fechamentos enviados.',
      'Feche a semana do setor quando todas estiverem validadas.',
    ],
  },
  sede: {
    label: 'Tesouraria Sede',
    title: 'Receber e conferir os setores',
    purpose: 'Receba os setores da semana, confira valores e comprovantes, aprove prestações e acompanhe o financeiro geral.',
    color: '#1B3A5C',
    actions: [
            { icon: '⚙️', label: 'Percentual de alerta', desc: 'Definir limite de despesas (semana/mês) para alerta', screen: 'screenModule', handler: 'openExpenseAlertConfig' },
      { icon: '­ƒÅª', label: 'Receber setores', desc: 'Conferir e receber o fechamento de cada setor', screen: 'screenSede', primary: true },
      { icon: '­ƒÆ¼', label: 'Agradecimentos', desc: 'Revisar e enviar o agradecimento aos dizimistas', screen: 'screenThanks' },
      { icon: '­ƒôà', label: 'Vis├úo geral da semana', desc: 'Acompanhar congrega├º├Áes e setores', screen: 'screenWeeklyClose' },
      { icon: '­ƒÆ░', label: 'Controle financeiro', desc: 'Entradas, sa├¡das, saldo e contas a pagar', screen: 'screenFinanceControl' },
      { icon: '­ƒæÑ', label: 'Membros & Contatos', desc: 'Base de membros, cadastros e agradecimentos manuais', screen: 'screenMembers' },
      { icon: 'ÔÜÖ´©Å', label: 'Gest├úo e cadastros', desc: 'Setores, congrega├º├Áes, usu├írios e membros', screen: 'screenAdmin' },
      { icon: '­ƒôè', label: 'Painel geral', desc: 'Indicadores e movimentos consolidados', screen: 'screenDashboard' },
    ],
    steps: [
      'Abra "Receber setores" e escolha o setor.',
      'Confira os valores e os comprovantes.',
      'Aprove a prestação e confirme o recebimento.',
      'Devolva ao setor quando houver divergência.',
    ],
  },
};
// Perfis que precisam de setor/congregação vinculados
const ROLE_NEEDS_SECTOR = ['tesoureiro_setor', 'tesoureiro_congregacao', 'coletor', 'membro'];
const ROLE_NEEDS_CONG = ['tesoureiro_congregacao', 'coletor', 'membro'];

// ============ USUÁRIOS ============
const DEFAULT_USERS = [
  { email: 'admin@adm.org.br',       password: '123456', name: 'Administrador Sede',  role: 'sede',                 sectorId: null, congregationId: null, memberCode: null },
  { email: 'sede@admin.org.br',      password: '123456', name: 'Tesouraria Sede',     role: 'sede',                 sectorId: null, congregationId: null, memberCode: null },
  { email: 'setor@adm.org.br',       password: '123456', name: 'José Tes. Setor',     role: 'tesoureiro_setor',     sectorId: 8,    congregationId: null, memberCode: null },
  { email: 'cong@adm.org.br',        password: '123456', name: 'Ana Tes. Congregação',role: 'tesoureiro_congregacao', sectorId: 8,  congregationId: 45,   memberCode: null },
  { email: 'coletor@adm.org.br',     password: '123456', name: 'Maria Coletora',      role: 'coletor',              sectorId: 8,    congregationId: 45,   memberCode: null },
  { email: 'coletor2@adm.org.br',    password: '123456', name: 'Pedro Coletor',       role: 'coletor',              sectorId: 3,    congregationId: 14,   memberCode: null },
  { email: 'membro@adm.org.br',      password: '123456', name: 'João da Silva',       role: 'membro',               sectorId: 8,    congregationId: 45,   memberCode: 'ADM100001' },
];

// Gera código único de membro
function generateMemberCode() {
  let code;
  const existing = new Set([
    ...MOCK_PEOPLE.map(p => p.memberCode).filter(Boolean),
    ...Storage.getLocalPeople().map(p => p.memberCode).filter(Boolean),
    ...USERS.map(u => u.memberCode).filter(Boolean)
  ]);
  do {
    code = 'ADM' + String(Math.floor(100000 + Math.random() * 899999));
  } while (existing.has(code));
  return code;
}

// Pessoas rec├®m-cadastradas no balc├úo (banco) ÔÇö mantidas em cache para busca
// imediata antes do próximo refresh da lista de membros.
let membersExtra = [];

// Todas as pessoas (mock + membros cadastrados como usuário + balcão no banco)
function getAllPeople() {
  const members = USERS.filter(u => u.role === 'membro').map(u => {
    const prof = Storage.getMemberProfile(u.memberCode ? String(u.memberCode) : ('email:' + u.email));
    return {
      id: u.id != null ? u.id : (u.memberCode || ('M' + u.email)),
      name: (prof && prof.name) || u.name,
      congregationId: u.congregationId,
      phone: (prof && prof.phone) || u.phone || '',
      cpf: (prof && prof.cpf) || u.cpf || null,
      cep: (prof && prof.cep) || u.cep || null,
      addressNumber: (prof && prof.addressNumber) || u.addressNumber || '',
      profileComplete: (prof && prof.name && prof.cpf && prof.cep && prof.addressNumber && prof.phone) ? true : !!u.profileComplete,
      type: 'Membro',
      memberCode: u.memberCode
    };
  });
  const memberCodes = new Set(members.map(m => m.memberCode).filter(Boolean));
  const extras = membersExtra.filter(p => p.memberCode && !memberCodes.has(p.memberCode));
  const mocks = MOCK_PEOPLE.filter(p => !memberCodes.has(p.memberCode));
  const locals = Storage.getLocalPeople().filter(p => !memberCodes.has(p.memberCode));
  return [...extras, ...mocks, ...locals, ...members];
}

let currentUser = null;
let selectedSector = null;
let selectedCongregation = null;
let currentReceipt = { person: null, type: '', value: 0 };
let lastReceipt = null;
let serviceReceipts = [];
let serviceCloseReturnScreen = 'screenDay';
let recognition = null;

// ============ UTILS ============
const $ = (id) => document.getElementById(id);
const fmtMoney = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;
const fmtDate = (d = new Date()) => d.toLocaleDateString('pt-BR');
const fmtTime = (d = new Date()) => d.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
const generateReceiptNumber = () => String(Date.now()).slice(-8);

function showToast(msg, type = '') {
  const t = $('toast');
  t.textContent = msg;
  t.className = 'toast show ' + type;
  setTimeout(() => t.classList.remove('show'), 3000);
}

function showModal(title, text, onConfirm) {
  $('modalTitle').textContent = title;
  $('modalText').textContent = text;
  $('modalOverlay').classList.add('show');
  const ok = $('modalConfirm');
  ok.textContent = 'Confirmar';
  ok.className = 'btn btn-primary';
  ok.onclick = () => { $('modalOverlay').classList.remove('show'); return onConfirm?.(); };
  $('modalCancel').onclick = () => $('modalOverlay').classList.remove('show');
}

function showModalHtml(title, html, onConfirm, opts) {
  $('modalTitle').textContent = title;
  $('modalText').innerHTML = html;
  $('modalOverlay').classList.add('show');
  const ok = $('modalConfirm');
  ok.textContent = (opts && opts.confirmLabel) || 'Confirmar';
  ok.className = 'btn ' + ((opts && opts.confirmClass) || 'btn-primary');
  ok.disabled = false;
  ok.onclick = () => { $('modalOverlay').classList.remove('show'); return onConfirm?.(); };
  $('modalCancel').onclick = () => { $('modalOverlay').classList.remove('show'); if (opts && opts.onCancel) opts.onCancel(); };
}

function confirmModalHtml(title, html, opts) {
  return new Promise((resolve) => {
    showModalHtml(title, html, () => resolve(true), {
      confirmLabel: (opts && opts.confirmLabel) || 'Confirmar',
      confirmClass: (opts && opts.confirmClass) || 'btn-primary',
      onCancel: () => resolve(false),
    });
  });
}

function updateNav(activeScreen) {
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.screen === activeScreen);
  });
  document.querySelectorAll('.qnav-btn').forEach(b => {
    const m = (b.getAttribute('onclick')||'').match(/navigate\('(screen[^']+)'\)/);
    b.classList.toggle('active', !!(m && m[1] === activeScreen));
  });
  // Show receipt nav only after first receipt (elementos podem não existir em layouts novos)
  const navReceipt = $('navReceipt');
  if (navReceipt) navReceipt.style.display = serviceReceipts.length > 0 ? 'flex' : 'none';
}

// ============ STORAGE (localStorage) ============
const Storage = {
  get(key, def) { try { return JSON.parse(localStorage.getItem(key)) ?? def } catch { return def } },
  set(key, val) { localStorage.setItem(key, JSON.stringify(val)) },
  getReceipts() { return this.get('adm_receipts', []) },
  saveReceipt(r) { const arr = this.getReceipts(); arr.push(r); this.set('adm_receipts', arr) },
  getServiceReceipts() { return this.get('adm_service_receipts', []) },
  saveServiceReceipt(r) { const arr = this.getServiceReceipts(); arr.push(r); this.set('adm_service_receipts', arr) },
  clearService() { this.set('adm_service_receipts', []) },
  getClosures() { return this.get('adm_closures', []) },
  saveClosure(c) { const arr = this.getClosures(); arr.push(c); this.set('adm_closures', arr) },
  getExpenses() { return this.get('adm_expenses', []) },
  saveExpense(e) { const arr = this.getExpenses(); arr.push(e); this.set('adm_expenses', arr) },
  // Cancelamento lógico: o lançamento permanece como CANCELADO para auditoria.
  cancelExpense(id, note) {
    const reason = (note || '').trim() || 'Cancelada pelo tesoureiro';
    this.set('adm_expenses', this.getExpenses().map(e => String(e.id) === String(id)
      ? {
          ...e,
          status: 'voided',
          reviewStatus: 'voided',
          reviewNote: e.reviewNote ? e.reviewNote + ' ⬢ ' + reason : reason,
          canceledAt: new Date().toISOString(),
          canceledBy: (typeof currentUser !== 'undefined' && currentUser?.name) || '',
        }
      : e));
  },
  // Fechamentos semanais (congregação/setor) e alertas de extrapolo
  getWeekClosures() { return this.get('adm_week_closures', []) },
  saveWeekClosure(c) {
    const arr = this.getWeekClosures().filter(x => x.id !== c.id);
    arr.push(c); this.set('adm_week_closures', arr);
  },
  deleteWeekClosure(id) { this.set('adm_week_closures', this.getWeekClosures().filter(c => String(c.id) !== String(id))) },
  getAlerts() { return this.get('adm_alerts', []) },
  saveAlert(a) {
    const arr = this.getAlerts().filter(x => x.id !== a.id);
    arr.push(a); this.set('adm_alerts', arr);
  },
  deleteAlert(id) { this.set('adm_alerts', this.getAlerts().filter(a => String(a.id) !== String(id))) },
  // Pessoas criadas no balcão (cadastro parcial, aguardando o membro completar no app)
  getLocalPeople() { return this.get('adm_local_people', []) },
  saveLocalPeople(arr) { this.set('adm_local_people', arr) },
  // Prestações de contas semanais do setor (dinheiro x PIX/POS)
  getPrestacoes() { return this.get('adm_prestacoes', []) },
  savePrestacao(p) {
    const arr = this.getPrestacoes().filter(x => x.id !== p.id);
    arr.push(p); this.set('adm_prestacoes', arr);
  },
  deletePrestacao(id) { this.set('adm_prestacoes', this.getPrestacoes().filter(x => String(x.id) !== String(id))) },
  // Cadastro obrigatório do membro (base para os demais módulos / WhatsApp)
  getMemberProfiles() { return this.get('adm_member_profiles', {}) },
  getMemberProfile(key) { return this.getMemberProfiles()[key] || null },
  saveMemberProfile(key, data) { const m = this.getMemberProfiles(); m[key] = data; this.set('adm_member_profiles', m) },
  getUser() { return this.get('adm_user', null) },
  setUser(u) { this.set('adm_user', u) },
  clearUser() { this.remove('adm_user') },
  getUsers() { return this.get('adm_users_v2', null) || DEFAULT_USERS.slice() },
  saveUsers(arr) { this.set('adm_users_v2', arr) },
  getSectors() { return this.get('adm_sectors', null) || SECTORS.slice() },
  saveSectors(arr) { this.set('adm_sectors', arr) },
  remove(key) { localStorage.removeItem(key) }
};

// Variáveis mutáveis carregadas do Storage
let USERS = Storage.getUsers();
let sectorsData = Storage.getSectors();

// ============ API (servidor = fonte de verdade) ============
// O localStorage permanece como cache de renderização; o servidor é a fonte autoritativa.
// Em produ├º├úo o front ├® servido pelo pr├│prio backend ÔåÆ mesma origem (window.ADM_API_BASE='').
// Em desenvolvimento com servidor estático (porta 8080) aponta para a API em 4000.
function resolveApiBase() {
  if (typeof window !== 'undefined' && typeof window.ADM_API_BASE === 'string') return window.ADM_API_BASE;
  try {
    if (typeof location !== 'undefined' && location && location.protocol && location.protocol.indexOf('http') === 0) {
      const p = location.port || (location.protocol === 'https:' ? '443' : '80');
      if (p === '8080' || p === '8081') return `${location.protocol}//${location.hostname}:4000`;
      return '';
    }
  } catch (e) { /* sem location (ambiente de teste) */ }
  return 'http://localhost:4000';
}
const API_BASE = resolveApiBase();

const Api = {
  async request(method, path, body) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(API_BASE + path, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let data = null;
    if (text) { try { data = JSON.parse(text) } catch { data = text } }
    if (!res.ok) {
      const err = new Error((data && data.error) || `Falha na requisição (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  },
  get(p) { return this.request('GET', p) },
  post(p, b) { return this.request('POST', p, b) },
  put(p, b) { return this.request('PUT', p, b) },
  del(p) { return this.request('DELETE', p) },
};

function apiErrorToast(e) {
  const msg = (e && e.message) ? e.message : 'Falha de comunicação com o servidor';
  const isClosed = /movimento fechado|semana fechada|dia fechado/i.test(msg);
  if (isClosed) {
    showModalHtml('Lançamento não permitido', `<div style="text-align:left; font-size:13px; line-height:1.55;"><div style="padding:10px 12px; background:#FDECEA; border:1px solid #F5C6C6; border-radius:8px; color:#8a1f1f; margin-bottom:10px;"><strong>Movimento fechado.</strong></div><p style="margin:0;">${esc(msg)}</p></div>`, () => {}, { confirmLabel: 'Entendi', confirmClass: 'btn-primary' });
    return;
  }
  showToast(msg, 'error');
}

// ============ OFFLINE: fila de sincronização ============
// Guarda recibos e despesas lançados sem internet e reenvia ao servidor
// automaticamente quando a conexão voltar. Usa localStorage (mesmo Storage).
const SyncQueue = {
  KEY: 'adm_sync_queue',
  get() { try { return JSON.parse(localStorage.getItem(this.KEY) || '[]') } catch { return [] } },
  save(arr) { localStorage.setItem(this.KEY, JSON.stringify(arr)) },
  count() { return this.get().length },
  add(item) {
    const arr = this.get();
    item.localId = 'q' + Date.now() + Math.random().toString(36).slice(2, 6);
    item.queuedAt = new Date().toISOString();
    item.attempts = 0;
    arr.push(item);
    this.save(arr);
    updateSyncBadge();
    return item.localId;
  },
  remove(localId) {
    this.save(this.get().filter(x => x.localId !== localId));
    updateSyncBadge();
  },
  clear() { this.save([]); updateSyncBadge(); },
};

// Chamado após gravar um item com sucesso no servidor, para trocar o id local
// pelo id real em todos os caches de renderização.
function syncReplaceLocalId(localId, realId) {
  try {
    ['adm_receipts', 'adm_expenses', 'adm_service_receipts'].forEach(k => {
      const arr = Storage.get(k, []);
      let changed = false;
      arr.forEach(x => { if (x && x.id === localId) { x.id = realId; changed = true; } });
      if (changed) Storage.set(k, arr);
    });
  } catch (e) { /* ignore */ }
}

let syncInProgress = false;
async function syncQueue() {
  if (syncInProgress) return;
  const queue = SyncQueue.get();
  if (!queue.length) return;
  if (!HAS_FETCH_MODE()) return;
  if (!isOnline()) return;
  syncInProgress = true;
  updateSyncBadge(true);
  let ok = 0, fail = 0;
  const remaining = [];
  for (const item of queue) {
    try {
      if (item.kind === 'receipt') {
        const out = await Api.post('/api/receipts', item.payload);
        const real = out && out.receipt ? out.receipt : out;
        if (real && real.id) syncReplaceLocalId(item.localId, real.id);
        ok++;
      } else if (item.kind === 'expense') {
        const out = await Api.post('/api/expenses', item.payload);
        const real = out && out.expense ? out.expense : out;
        if (real && real.id) syncReplaceLocalId(item.localId, real.id);
        ok++;
      } else {
        ok++;
      }
    } catch (e) {
      // 4xx = dado inv├ílido/duplicado ÔåÆ descarta para n├úo travar a fila.
      // 5xx/rede ÔåÆ mant├®m para tentar de novo.
      const status = e && e.status;
      if (status && status >= 400 && status < 500) {
        console.warn('[SyncQueue] Item rejeitado pelo servidor (descartado):', status, e.message);
      } else {
        item.attempts = (item.attempts || 0) + 1;
        remaining.push(item);
        fail++;
      }
    }
  }
  SyncQueue.save(remaining);
  syncInProgress = false;
  updateSyncBadge();
  if (ok > 0) {
    showToast(ok + (ok === 1 ? ' lançamento sincronizado' : ' lançamentos sincronizados') + (fail ? ` (${fail} pendente(s))` : ''), 'success');
    try { await syncFinancialData(); } catch (e) { /* ignore */ }
  }
  return { ok, fail };
}

function isOnline() { return typeof navigator === 'undefined' || navigator.onLine !== false; }

function updateSyncBadge(forceBusy) {
  const el = document.getElementById('syncBadge');
  if (!el) return;
  const n = SyncQueue.count();
  const busy = forceBusy === true || syncInProgress;
  el.classList.remove('offline', 'pending', 'busy');
  if (!isOnline()) {
    el.classList.add('offline');
    el.textContent = '­ƒô┤ Offline' + (n ? ` (${n})` : '');
    el.title = 'Sem internet. Os lançamentos serão enviados automaticamente quando a conexão voltar.';
  } else if (busy) {
    el.classList.add('busy');
    el.textContent = '­ƒöä Sincronizando...';
    el.title = 'Enviando lançamentos pendentes ao servidor.';
  } else if (n > 0) {
    el.classList.add('pending');
    el.textContent = `⏳ ${n} pendente` + (n === 1 ? '' : 's');
    el.title = 'Toque para enviar os lançamentos pendentes agora.';
  } else {
    el.textContent = '­ƒƒó Online';
    el.title = 'Conectado. Todos os lançamentos estão sincronizados.';
  }
}

function initOfflineSync() {
  const badge = document.getElementById('syncBadge');
  if (badge) badge.onclick = () => { if (isOnline()) syncQueue(); else showToast('Sem internet no momento', 'warning'); };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('online', () => { updateSyncBadge(); syncQueue(); });
    window.addEventListener('offline', () => { updateSyncBadge(); showToast('Sem internet ÔÇö modo offline ativo', 'warning'); });
  }
  updateSyncBadge();
  // Tenta sincronizar pendências que ficaram de sessões anteriores.
  if (isOnline() && SyncQueue.count() > 0) setTimeout(syncQueue, 1500);
}

// Registra o service worker (PWA): permite abrir o app sem internet.
function registerServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (typeof location !== 'undefined' && location.protocol === 'file:') return;
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => { /* nova versão em cache */ });
    }).catch((e) => { console.warn('[SW] falha ao registrar:', e && e.message); });
  });
}

function mapReceipt(r) {
  return {
    id: r.id,
    number: r.number,
    person: {
      name: r.person?.name || '',
      memberCode: r.person?.memberCode ?? null,
      congregationId: r.person?.congregationId ?? r.congregationId,
    },
    type: r.type,
    value: r.value,
    payment: r.payment,
    sectorId: r.sectorId,
    congregationId: r.congregationId,
    createdById: r.createdById ?? null,
    createdByName: r.createdByName ?? '',
    createdByEmail: r.createdByEmail ?? '',
    date: r.date,
    status: r.status,
    source: r.source ?? null,
    confirmedAt: r.confirmedAt ?? null,
    confirmedByEmail: r.confirmedByEmail ?? null,
    comprovante: r.comprovante || null,
  };
}

function mapExpense(e) {
  return {
    id: e.id,
    date: e.date,
    category: e.category,
    description: e.description || '',
    value: e.value,
    payment: e.payment,
    status: e.status || 'approved',
    reviewStatus: e.reviewStatus || 'approved',
    reviewNote: e.reviewNote || '',
    reviewedByName: e.reviewedByName || '',
    reviewedAt: e.reviewedAt || null,
    sectorId: e.sectorId,
    congregationId: e.congregationId,
    comprovante: e.comprovante || null,
    createdBy: e.createdBy || '',
    createdAt: e.createdAt,
  };
}

// Estado de aprovação da despesa: aprovada somente depois do setor/sede revisar.
function expenseReviewState(e) {
  const st = (e && e.status) || 'approved';
  const rs = (e && e.reviewStatus) || 'approved';
  if (['voided', 'canceled'].includes(st) || ['voided', 'canceled'].includes(rs)) return 'voided';
  if (st === 'rejected' || rs === 'rejected') return 'rejected';
  if (rs === 'flagged') return 'flagged';
  if (st === 'pending' || rs === 'pending') return 'pending';
  if (st === 'paid') return 'paid';
  return 'approved';
}

function isExpenseApproved(e) {
  const s = expenseReviewState(e);
  return s === 'approved' || s === 'paid';
}

function expenseReviewBadge(e) {
  const s = expenseReviewState(e);
  if (s === 'pending') return '<span style="background:var(--gold,#D4A843); color:#1A1A1A; padding:2px 8px; border-radius:10px; font-size:11px; font-weight:600;">Aguardando aprovação do setor</span>';
  if (s === 'flagged') return '<span style="background:#fff3cd; color:#8a6d3b; padding:2px 8px; border-radius:10px; font-size:11px; font-weight:600;">Sinalizada pelo setor</span>';
  if (s === 'rejected') return '<span style="background:var(--error); color:white; padding:2px 8px; border-radius:10px; font-size:11px; font-weight:600;">Rejeitada pelo setor</span>';
  if (s === 'voided') return '<span style="background:#6b7280; color:#fff; padding:2px 8px; border-radius:10px; font-size:11px; font-weight:600;">Cancelada</span>';
  if (s === 'paid') return '<span style="background:var(--success); color:white; padding:2px 8px; border-radius:10px; font-size:11px;">Paga</span>';
  return '<span style="background:var(--success); color:white; padding:2px 8px; border-radius:10px; font-size:11px;">Aprovada</span>';
}

function canReviewExpenses(user) {
  return !!user && (user.role === 'sede' || user.role === 'tesoureiro_setor');
}

// Canceladas continuam visíveis, mas não são pendência nem gasto realizado.
function isCanceledExpense(e) {
  return expenseReviewState(e) === 'voided';
}
function countableExpenses(list) {
  return (list || []).filter(e => !['voided', 'rejected'].includes(expenseReviewState(e)));
}

// Despesas da semana que ainda dependem de aprovação do setor.
function pendingExpensesInWeek(scopeFilter, week) {
  const { start, end } = weekBounds(weekStartDate(week));
  return Storage.getExpenses().filter(e => {
    const t = new Date(e.date).getTime();
    return t >= start.getTime() && t <= end.getTime() && scopeFilter(e)
      && !isCanceledExpense(e) && !isExpenseApproved(e);
  });
}

// Bloco compacto com as despesas pendentes e as ações de aprovação do setor.
function pendingExpensesBlock(list) {
  if (!list || !list.length) return '';
  return `<div style="margin-top:6px; padding:6px 8px; background:#fff8e1; border-radius:8px;">
    <div style="font-size:11px; color:#8a6d3b; font-weight:700;">${list.length} despesa(s) aguardando aprovação do setor</div>
    ${list.map(e => `<div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:11px; margin-top:4px;">
      <span>${esc(e.category)} ÔÇö ${fmtMoney(e.value)}</span>
      <button class="btn btn-primary" style="padding:2px 8px; font-size:10px;" onclick="reviewExpenseItem('${e.id}','approve')">Aprovar</button>
      <button class="btn btn-outline" style="padding:2px 8px; font-size:10px; color:var(--error);" onclick="reviewExpenseItem('${e.id}','reject')">Rejeitar</button>
    </div>`).join('')}
  </div>`;
}

// Chave da semana (segunda) a partir de uma data vinda do servidor.
// O backend grava a segunda-feira à meia-noite do fuso do servidor; usar a
// parte UTC evita deslocar a semana em clientes a oeste de UTC (ex.: Brasil).
function weekKeyFromServer(value) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  return weekKeyOf(value);
}

function mapClosure(c) {
  return {
    id: c.id,
    weekStart: weekKeyFromServer(c.weekStart),
    scope: c.scope,
    sectorId: c.sectorId,
    congregationId: c.congregationId ?? null,
    income: c.income,
    expense: c.expense,
    balance: c.balance,
    ratio: c.ratio,
    limit: EXPENSE_LIMIT_RATIO,
    exceeded: c.exceeded,
    justification: c.justification || '',
    status: c.status,
    closedBy: c.closedBy,
    closedAt: c.closedAt,
    validatedBy: c.validatedBy ?? null,
    validatedAt: c.validatedAt ?? null,
  };
}

function mapAlert(a) {
  return {
    id: a.id,
    type: a.type,
    weekStart: weekKeyFromServer(a.weekStart),
    scope: a.scope,
    sectorId: a.sectorId,
    congregationId: a.congregationId ?? null,
    income: a.income,
    expense: a.expense,
    ratio: a.ratio,
    limit: a.limit,
    justification: a.justification || '',
    read: a.read,
    createdBy: a.createdBy || '',
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
  };
}

function weekKeyFromAny(anyDate) { return dateKey(startOfWeekMonday(anyDate)); }

function cacheWeekClosures(anyDate, closures) {
  const wk = weekKeyFromAny(anyDate);
  const others = Storage.getWeekClosures().filter(c => c.weekStart !== wk);
  Storage.set('adm_week_closures', others.concat((closures || []).map(mapClosure)));
}

async function refreshWeekClosures(anyDate) {
  if (!HAS_FETCH_MODE()) return;
  const out = await Api.get('/api/closures?week=' + encodeURIComponent(weekKeyFromAny(anyDate)));
  cacheWeekClosures(anyDate, out.closures);
}

function alertKeyOf(a) {
  if (a.type === 'cadastro_pendente') return 'pend:' + a.id;
  return `${a.scope}:${a.sectorId}:${a.congregationId == null ? '' : a.congregationId}:${a.weekStart}`;
}

async function refreshAlerts() {
  if (!HAS_FETCH_MODE()) return;
  let out;
  try { out = await Api.get('/api/alerts?all=1'); }
  catch (e) { if (e.status === 403) return; throw e; }
  const server = (out.alerts || []).map(mapAlert);
  const serverKeys = new Set(server.map(alertKeyOf));
  const localOnly = Storage.getAlerts().filter(a => !serverKeys.has(alertKeyOf(a)));
  Storage.set('adm_alerts', server.concat(localOnly));
}

function mapPrestacao(p) {
  const wk = weekKeyFromServer(p.weekStart);
  return {
    id: `prest_${wk}_${p.sectorId}`,
    serverId: p.id,
    sectorId: p.sectorId,
    weekStart: wk,
    status: p.status,
    declaredCash: p.declaredCash,
    declaredPix: p.declaredPix,
    amountSentToSede: Number(p.amountSentToSede || 0),
    amountReceivedBySede: Number(p.amountReceivedBySede || 0),
    carryOverPrev: Number(p.carryOverPrev || 0),
    carryOverBalance: Number(p.carryOverBalance || 0),
    incomeBy: p.incomeBy || null,
    expenseBy: p.expenseBy || null,
    note: p.note || '',
    repasseProof: p.repasseProof || null,
    pixProofs: p.pixProofs || [],
    submittedAt: p.submittedAt || null,
    reviewedBy: p.reviewedBy || null,
    reviewedAt: p.reviewedAt || null,
    reviewNote: p.reviewNote || '',
    receivedAt: p.receivedAt || null,
    receivedNote: p.receivedNote || '',
  };
}

function cachePrestacoes(anyDate, list) {
  const wk = weekKeyFromAny(anyDate);
  const others = Storage.getPrestacoes().filter(p => p.weekStart !== wk);
  Storage.set('adm_prestacoes', others.concat((list || []).map(mapPrestacao)));
}

async function refreshPrestacoes(anyDate) {
  if (!HAS_FETCH_MODE()) return;
  let out;
  try { out = await Api.get('/api/prestacoes?week=' + encodeURIComponent(weekKeyFromAny(anyDate))); }
  catch (e) { if (e.status === 403) return; throw e; }
  cachePrestacoes(anyDate, out.prestacoes || []);
}

function mapUser(u) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    phone: u.phone || '',
    memberCode: u.memberCode ?? null,
    sectorId: u.sectorId ?? null,
    congregationId: u.congregationId ?? null,
    cpf: u.cpf ?? null,
    cep: u.cep ?? null,
    profileComplete: !!u.profileComplete,
  };
}

// Carrega a lista de usuários do servidor (escopo do perfil logado).
async function refreshUsers() {
  if (!HAS_FETCH_MODE()) return;
  const out = await Api.get('/api/users');
  const list = (out.users || []).map(mapUser);
  USERS = list;
  Storage.saveUsers(list);
}

function mapSector(s) {
  return {
    id: s.id,
    name: s.name,
    congregations: (s.congregations || []).map(c => ({
      id: c.id,
      code: c.code,
      name: c.name,
      address: c.address || '',
      pixKey: c.pixKey || '',
      pixKeyType: c.pixKeyType || '',
    })),
  };
}

async function refreshSectors() {
  if (!HAS_FETCH_MODE()) return;
  const out = await Api.get('/api/sectors');
  const list = (out.sectors || []).map(mapSector);
  sectorsData = list;
  Storage.saveSectors(list);
}

const RECEIPT_PAYMENTS = ['dinheiro', 'pix', 'cartao'];
function normalizeReceiptPayment(p) {
  return RECEIPT_PAYMENTS.includes(p) ? p : 'dinheiro';
}

// Ativa o modo servidor (fonte de verdade) quando `fetch` está disponível (navegador).
// Sem fetch (ambientes de teste/legado) o app opera em modo local.
function HAS_FETCH_MODE() {
  return typeof fetch === 'function';
}

// Repopula o cache local com os dados financeiros autoritativos do servidor
async function syncFinancialData() {
  const [receipts, expenses] = await Promise.all([
    Api.get('/api/receipts?limit=1000'),
    Api.get('/api/expenses?limit=1000'),
  ]);
  Storage.set('adm_receipts', (receipts.receipts || []).map(mapReceipt));
  Storage.set('adm_expenses', (expenses.expenses || []).map(mapExpense));
}

async function afterLogin(user) {
  currentUser = { ...user };
  // Nunca deixe resumos do perfil anterior aparecerem para outro perfil.
  consultasResumo = null;
  consultasRowsCache = [];
  weeklyOverview = null;
  adminWeeklyData = null;
  Storage.setUser(currentUser);
  $('btnLogout').style.display = 'block';
  if ($('syncBadge')) $('syncBadge').style.display = 'inline-block';
  updateSyncBadge();
  // Rodapé/bottombar removido (atalhos ficavam no menu superior/quickNav)
  var _bb = $('bottombar'); if (_bb) _bb.style.display = 'none';
  updateAdminNav();

  try { await syncFinancialData(); }
  catch (e) { showToast('Servidor indispon├¡vel ÔÇö exibindo ├║ltimos dados locais.', 'warning'); }
  try { await refreshSectors(); } catch (e) { /* setores são opcionais por perfil */ }
  if (canManage(user)) { try { await refreshUsers(); } catch (e) { /* idem */ } }
  try { await refreshAlerts(); } catch (e) { /* alertas são opcionais por perfil */ }
  // Status de fechamento da semana precisa estar atualizado para liberar/bloquear a coleta.
  try { await refreshWeekClosures(new Date()); } catch (e) { /* opcional sem servidor */ }

  if (user.role === 'membro') {
    showToast(`Bem-vindo, ${user.name}!`, 'success');
    navigate('screenMember');
    renderMemberPortal();
    return;
  }

  if (user.role === 'coletor' || user.role === 'tesoureiro_congregacao') {
    selectedSector = sectorsData.find(s => s.id === user.sectorId);
    selectedCongregation = selectedSector?.congregations.find(c => c.id === user.congregationId);
    showToast(`Bem-vindo, ${user.name}! Cong ${selectedCongregation?.code || ''}`, 'success');
  } else if (user.role === 'tesoureiro_setor') {
    selectedSector = sectorsData.find(s => s.id === user.sectorId);
    selectedCongregation = null;
    showToast(`Bem-vindo, ${user.name}! ${selectedSector?.name || ''}`, 'success');
  } else {
    showToast(`Bem-vindo, ${user.name}!`, 'success');
  }
  // Todos os perfis de tesouraria começam no "Meu módulo", com o propósito e os botões do perfil.
  navigate('screenModule');
}

// ============ SPEECH SERVICE (Interface pronta para IA) ============
const SpeechService = {
  recognition: null,
  isSupported: false,
  isRecording: false,
  silenceTimer: null,
  finalText: '',
  interimText: '',
  hasProcessed: false,
  // Tempo de silêncio antes de encerrar a captura (ms). Ampliado para dar tempo
  // de ditar todos os dados sem que a escuta feche no meio da fala.
  silenceMs: 30000,
  // Limite duro de duração da gravação (ms), evita sessão aberta para sempre.
  maxMs: 300000,
  maxTimer: null,
  // Reinicia a escuta automaticamente quando o navegador encerra sozinho
  // (o Chrome mobile fecha o reconhecimento com frequência).
  autoRestart: true,
  restartAttempts: 0,
  maxRestartAttempts: 50,
  stoppedByUser: false,
  _isRestart: false,
  _watchdog: null,
  _failCount: 0,
  _maxFails: 2,
  _fallbackActive: false,
  sttEnabled: false,
  sttChecked: false,
  _sttTriedAsFallback: false,
  _mediaRecorder: null,
  _mediaStream: null,
  _audioChunks: [],
  _mediaMode: false,

  init() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      this.isSupported = false;
      $('btnVoice').disabled = true;
      $('voiceText').textContent = 'Voz n├úo suportada ÔÇö use a Entrada Manual';
      this._fallbackActive = true;
      setTimeout(()=>{ try{this._showVoiceNotice('<strong>Ditado por voz não é suportado neste navegador.</strong> Use a <strong>Entrada Manual</strong> para lançar o recebimento.'); this._openManualForm();}catch(e){} }, 0);
      return;
    }
    this.isSupported = true;
    this.recognition = new SR();
    this.recognition.lang = 'pt-BR';
    this.recognition.continuous = false;
    this.recognition.interimResults = true;

    this.recognition.onstart = () => {
      this._starting = false;
      this.isRecording = true;
      if (!this._isRestart) {
        // Início novo pelo usuário: limpa tudo
        this.finalText = '';
        this.interimText = '';
        this.hasProcessed = false;
        this.stoppedByUser = false;
        this.restartAttempts = 0;
        $('btnVoice').classList.add('recording');
        $('voiceText').textContent = 'Ouvindo... diga "finalizar" ou toque para encerrar';
        this.resetMaxTimer();
      }
      // Reinício automático: preserva texto acumulado
      this._isRestart = false;
      this.resetSilenceTimer();
      this._startWatchdog();
    };

    this.recognition.onend = () => {
      this._starting = false;
      this._clearWatchdog();
      this.clearSilenceTimer();
      console.log('[Speech onend] final:', JSON.stringify(this.finalText), '| interim:', JSON.stringify(this.interimText), '| stopped:', this.stoppedByUser);

      // Usuário parou explicitamente: processa (pequeno defer p/ resultado final pendente do Web Speech)
      if (this.stoppedByUser) {
        // Mantém isRecording/_finalizing até concluir, para evitar que um toque extra limpe o texto capturado
        this.isRecording = true;
        this._finalizing = true;
        this.clearMaxTimer();
        if ($('voiceText')) $('voiceText').textContent = 'Finalizando...';
        // Incorpora interim ao final para não perder o último trecho
        if (this.interimText && this.interimText.trim()) {
          const t = this.interimText.trim();
          const f = (this.finalText || '').trim();
          if (t && !f.toLowerCase().endsWith(t.toLowerCase())) {
            this.finalText = (f ? f + ' ' : '') + t;
          } else if (t && !f) {
            this.finalText = t;
          }
          this.interimText = '';
        }
        if (this._finalizeTimer) { clearTimeout(this._finalizeTimer); this._finalizeTimer = null; }
        this._finalizeTimer = setTimeout(() => { try { this._finalize(); } catch(e) { console.log('[Speech finalize err]', e); } }, 350);
        return;
      }

      // Navegador encerrou sozinho (muito comum no mobile): reinicia preservando texto
      if (this.autoRestart && !this.hasProcessed && this.restartAttempts < this.maxRestartAttempts) {
        this.restartAttempts++;
        this._isRestart = true;
        // Incorpora interim ao final para não perder
        if (this.interimText.trim()) {
          const t = this.interimText.trim();
          const f = this.finalText.trim();
          if (t && !f.toLowerCase().endsWith(t.toLowerCase())) {
            this.finalText = (f ? f + ' ' : '') + t;
          }
          this.interimText = '';
        }
        // Mantém visual de gravação ativo
        $('btnVoice').classList.add('recording');
        $('voiceText').textContent = '­ƒÄñ ' + (this.finalText.trim() || 'Ouvindo...');
        setTimeout(() => this._doRestart(), 100);
        return;
      }

      // Sem mais tentativas
      this.isRecording = false;
      this.clearMaxTimer();
      if (!this.hasProcessed && !(this.finalText||'').trim() && !(this.interimText||'').trim()) {
        this._failCount++;
        if (this._failCount >= this._maxFails) { this.triggerFallback('O ditado encerrou repetidamente neste aparelho.'); return; }
      }
      this._finalize();
    };

    this.recognition.onresult = (e) => {
      this.resetSilenceTimer();
      this._failCount = 0;
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const transcript = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          const t = transcript.trim();
          const f = this.finalText.trim();
          if (t && f.toLowerCase().includes(t.toLowerCase())) {
            console.log('[Speech final] Duplicado ignorado:', JSON.stringify(transcript));
          } else if (t && t.toLowerCase().includes(f.toLowerCase())) {
            this.finalText = ' ' + t;
            console.log('[Speech final] Substituído (mobile acumulativo):', JSON.stringify(transcript), '| finalText:', JSON.stringify(this.finalText));
          } else {
            this.finalText += ' ' + transcript;
            console.log('[Speech final]', JSON.stringify(transcript), '| finalText:', JSON.stringify(this.finalText));
          }
          this.resetSilenceTimer();

          // Comando de voz: "corrigir" ÔÇö zera tudo e reinicia
          if (/\bcorrigir\b/i.test(this.finalText)) {
            console.log('[Speech] Comando "corrigir" detectado');
            this.corrigir();
            return;
          }

          // Comando de voz: "finalizar" ÔÇö encerra e transfere o que foi ditado
          if (this._hasFinalizeCommand(this.finalText)) {
            console.log('[Speech] Comando "finalizar" detectado (final)');
            this.finalizarPorComando();
            return;
          }
        } else {
          interim += transcript;

          // Comando em tempo real no interim
          if (/\bcorrigir\b/i.test(interim)) {
            console.log('[Speech] Comando "corrigir" (interim) detectado');
            this.corrigir();
            return;
          }

          // Comando "finalizar" no interim: encerra na hora preservando o texto
          if (this._hasFinalizeCommand(interim)) {
            console.log('[Speech] Comando "finalizar" detectado (interim)');
            this.interimText = interim;
            this.finalizarPorComando();
            return;
          }
        }
      }
      this.interimText = interim;
      const displayText = (this.finalText + ' ' + interim).trim();
      if (displayText) {
        $('voiceText').textContent = displayText.length > 70 ? '...' + displayText.slice(-70) : displayText;
      }
    };

    this.recognition.onerror = (e) => {
      this._starting = false;
      console.log('[Speech error]', e.error);
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        this.triggerFallback('Permissão do microfone negada ou serviço de voz bloqueado. Verifique as permissões do site no navegador.');
        return;
      }
      if (e.error === 'network' || e.error === 'audio-capture') {
        this._failCount++;
        if (this._failCount >= this._maxFails) {
          this.triggerFallback('Falha de rede/áudio no ditado (' + e.error + ').');
          return;
        }
      }
      if (e.error !== 'no-speech' && e.error !== 'aborted') {
        showToast('Ditado: ' + e.error + ' ÔÇö tentando novamente ou use Entrada Manual', 'warning');
      }
    };
  },

  // Checagem STT em background
  _initSttCheck() { if(!this.sttChecked) this._checkStt(); },

  // Timer de silêncio: encerra a captura só depois de uma pausa longa (padrão 20s)
  resetSilenceTimer() {
    this.clearSilenceTimer();
    this.silenceTimer = setTimeout(() => {
      if (this.isRecording && this.recognition) {
        this.stoppedByUser = true;
        this.recognition.stop();
      }
    }, this.silenceMs);
  },

  clearSilenceTimer() {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
  },

  // Limite duro de duração da sessão de voz (padrão 3 minutos)
  resetMaxTimer() {
    this.clearMaxTimer();
    this.maxTimer = setTimeout(() => {
      if (this.isRecording && this.recognition) {
        this.stoppedByUser = true;
        this.recognition.stop();
      }
    }, this.maxMs);
  },

  clearMaxTimer() {
    if (this.maxTimer) {
      clearTimeout(this.maxTimer);
      this.maxTimer = null;
    }
  },


  _showVoiceNotice(msg) {
    const n = $('voiceFallbackNotice');
    if (n) { n.style.display = 'block'; if (msg) n.innerHTML = msg; }
  },
  _hideVoiceNotice() { const n = $('voiceFallbackNotice'); if (n) n.style.display = 'none'; },
  _openManualForm() {
    const c = $('cardManualForm'), v = $('btnVoice'), m = $('btnManualEntry');
    if (c) c.style.display = 'block';
    if (v) v.style.display = 'none';
    if (m) m.style.display = 'none';
  },


  async _checkStt() {
    try {
      const r = await fetch('/api/stt/status', { credentials: 'same-origin' });
      if (r.ok) { const d = await r.json(); this.sttEnabled = !!d.enabled; }
    } catch(e) {}
    this.sttChecked = true;
  },

  async startMediaRecording(opts) {
    opts = opts || {};
    if (this.isRecording) return this.stop();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      return this._fallbackToManualOnly(opts.reason || 'Gravação de áudio não suportada neste navegador.');
    }
    try {
      this._mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch(e) {
      return this._fallbackToManualOnly('Permissão do microfone negada ou indisponível.');
    }
    this._audioChunks = [];
    this._mediaMode = true;
    if (this._forceFinalizeTimer) { clearTimeout(this._forceFinalizeTimer); this._forceFinalizeTimer = null; }
    this.isRecording = true;
    this.stoppedByUser = false;
    this.hasProcessed = false;
    $('btnVoice') && $('btnVoice').classList.add('recording');
    if ($('voiceText')) $('voiceText').textContent = opts.asFallback ? 'Gravando (modo compatível)... toque para finalizar' : 'Gravando... toque para finalizar';
    this._hideVoiceNotice();
    const mime = (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) ? 'audio/webm;codecs=opus'
      : (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/webm')) ? 'audio/webm'
      : (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported('audio/mp4')) ? 'audio/mp4' : '';
    try {
      this._mediaRecorder = mime ? new MediaRecorder(this._mediaStream, { mimeType: mime }) : new MediaRecorder(this._mediaStream);
    } catch(e) {
      try { this._mediaRecorder = new MediaRecorder(this._mediaStream); } catch(e2) { return this._fallbackToManualOnly('Não foi possível iniciar a gravação.'); }
    }
    this._mediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) this._audioChunks.push(e.data); };
    this._mediaRecorder.onstop = async () => {
      const type = (this._mediaRecorder && this._mediaRecorder.mimeType) || 'audio/webm';
      this._releaseMediaStream();
      const blob = new Blob(this._audioChunks, { type });
      this._audioChunks = [];
      this._mediaMode = false;
      this.isRecording = false;
      $('btnVoice') && $('btnVoice').classList.remove('recording');
      if (this.stoppedByUser && blob.size < 1024) {
      if ($('voiceText')) $('voiceText').textContent = 'Transcrevendo ├íudio...';
        return;
      }
      if ($('voiceText')) $('voiceText').textContent = 'Transcrevendo áudio...';
      const text = await this._transcribeBlob(blob, type);
      if (text && text.trim()) {
        this.processTranscript(text.trim());
      } else {
        this._fallbackToManualOnly('Não foi possível transcrever o áudio. Tente falar mais perto do microfone ou use a Entrada Manual.');
      }
    };
    this._mediaRecorder.start(250);
    // limite de segurança
    this._mediaMaxTimer = setTimeout(() => { if (this._mediaMode && this.isRecording) this.stopMediaRecording(); }, 120000);
  },

  stopMediaRecording() {
    this.stoppedByUser = true;
    if (this._mediaMaxTimer) { clearTimeout(this._mediaMaxTimer); this._mediaMaxTimer = null; }
    try { if (this._mediaRecorder && this._mediaRecorder.state !== 'inactive') this._mediaRecorder.stop(); } catch(e) { this._releaseMediaStream(); this._mediaMode=false; this.isRecording=false; }
  },

  _releaseMediaStream() {
    try { if (this._mediaStream) this._mediaStream.getTracks().forEach(t=>t.stop()); } catch(e) {}
    this._mediaStream = null; this._mediaRecorder = null;
  },

  async _transcribeBlob(blob, mimeType) {
    try {
      const b64 = await new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result||''));
        fr.onerror = reject;
        fr.readAsDataURL(blob);
      });
      const r = await fetch('/api/stt/transcribe', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ audio: b64, mimeType: mimeType || blob.type || 'audio/webm' })
      });
      const d = await r.json().catch(()=>({}));
      if (r.ok && d && d.transcript) return d.transcript;
      if (d && d.fallback === false) return null;
      return null;
    } catch(e) { console.log('[STT upload]', e); return null; }
  },

  _fallbackToManualOnly(reason) {
    this._fallbackActive = true;
    this.stoppedByUser = true;
    this.isRecording = false;
    this._releaseMediaStream();
    $('btnVoice') && $('btnVoice').classList.remove('recording');
    if ($('voiceText')) $('voiceText').textContent = 'Use a Entrada Manual';
    this._showVoiceNotice('<strong>Não foi possível usar o ditado neste aparelho.</strong> ' + (reason||'') + ' Use a <strong>Entrada Manual</strong> abaixo.');
    this._openManualForm();
    showToast('Use a Entrada Manual para continuar', 'warning');
  },

  async triggerFallback(reason) {
    if (this._fallbackActive && this._sttTriedAsFallback) return;
    if (!this.sttChecked) { try { await this._checkStt(); } catch(e){} }
    // Se STT (gravação compatível) estiver disponível, tenta antes do manual
    if (this.sttEnabled && !this._sttTriedAsFallback) {
      this._sttTriedAsFallback = true;
      this.stoppedByUser = true;
      this._clearWatchdog(); this.clearSilenceTimer(); this.clearMaxTimer();
      this.isRecording = false;
      try { if (this.recognition) this.recognition.abort(); } catch(e) {}
      $('btnVoice') && $('btnVoice').classList.remove('recording');
      if ($('voiceText')) $('voiceText').textContent = 'Iniciando modo compatível...';
      showToast('Tentando gravação compatível de áudio', 'info');
      this.startMediaRecording({ asFallback: true, reason: reason });
      return;
    }
    this._fallbackToManualOnly(reason || 'O ditado por voz não está disponível neste navegador/celular.');
  },

  _doRestart() {
    if (this.stoppedByUser || this.hasProcessed) return;
    try {
      this.recognition.start();
    } catch (e) {
      console.log('[Speech restart] erro, recriando instancia:', e.message);
      try {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        const old = this.recognition;
        const r = new SR();
        r.lang = 'pt-BR'; r.continuous = false; r.interimResults = true;
        r.onstart = old.onstart; r.onend = old.onend; r.onresult = old.onresult; r.onerror = old.onerror;
        this.recognition = r;
        this._isRestart = true;
        r.start();
      } catch (e2) {
        console.log('[Speech restart] falha total', e2.message);
        this._failCount++;
        this.isRecording = false;
        this.clearMaxTimer();
        if (this._failCount >= this._maxFails) { this.triggerFallback('Não foi possível manter o ditado ativo neste aparelho.'); return; }
        this._finalize();
      }
    }
  },

  _startWatchdog() {
    this._clearWatchdog();
    // No mobile, às vezes onend não dispara - força verificação
    this._watchdog = setTimeout(() => {
      if (this.isRecording && !this.stoppedByUser && !this.hasProcessed) {
        console.log('[Speech watchdog] reiniciando por inatividade');
        try { this.recognition.stop(); } catch(e) { try { this.recognition.abort(); } catch(e2) {} }
      }
    }, 12000);
  },
  _clearWatchdog() { if (this._watchdog) { clearTimeout(this._watchdog); this._watchdog = null; } },

  _finalize() {
    this._clearWatchdog();
    if (this._finalizeTimer) { clearTimeout(this._finalizeTimer); this._finalizeTimer = null; }
    if (this._forceFinalizeTimer) { clearTimeout(this._forceFinalizeTimer); this._forceFinalizeTimer = null; }
    this._finalizing = false;
    this.isRecording = false;
    if (!this.hasProcessed) {
      const textToProcess = (this.finalText + ' ' + this.interimText).trim();
      console.log('[Speech finalize]', JSON.stringify(textToProcess));
      if (textToProcess) {
        this.hasProcessed = true;
        window.__lastVoiceTranscript = textToProcess;
        this.processTranscript(textToProcess);
      } else if (this.stoppedByUser) {
        // Usu├írio fechou sem capturar fala ÔÇö evita "retorno zerado" silencioso
        $('btnVoice') && $('btnVoice').classList.remove('recording');
        if ($('voiceText')) $('voiceText').textContent = 'Toque e fale ÔÇö ao terminar, diga "finalizar"';
        showToast('Nenhuma fala capturada. Toque no microfone, dite novamente e diga "finalizar" (ou toque para encerrar) ÔÇö ou use a Entrada Manual.', 'warning');
      }
    }
    $('btnVoice') && $('btnVoice').classList.remove('recording');
    if ($('voiceText')) $('voiceText').textContent = 'Toque e fale ÔÇö ao terminar, diga "finalizar"';
  },

  // Interface pública
  _isMobile() {
    try { return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/i.test(navigator.userAgent)); } catch(e){ return false; }
  },
  async start() {
    if (this.isRecording) {
      // Se já está finalizando (parada do usuário em curso), conclui agora sem perder o texto
      if (this._finalizing || (this.stoppedByUser && !this.hasProcessed)) {
        if (this._finalizeTimer) { clearTimeout(this._finalizeTimer); this._finalizeTimer = null; }
        if (!this.hasProcessed) this._finalize();
        return;
      }
      return this.stop();
    }
    // Ignora toque duplicado enquanto o microfone ainda está iniciando
    if (this._starting) return;
    if (this._finalizeTimer) { clearTimeout(this._finalizeTimer); this._finalizeTimer = null; }
    this._finalizing = false;
    // Checa o STT do servidor em background (não bloqueia o ditado; evita duplo toque/atraso no mobile)
    if (!this.sttChecked) { try { this._checkStt(); } catch(e){} }
    // Prioriza sempre o ditado nativo (Web Speech), que é o fluxo que transfere os valores.
    // A gravação + STT do servidor fica apenas como fallback quando o navegador não tem Web Speech.
    if (!this.isSupported) {
      if (this.sttEnabled) return this.startMediaRecording({ reason: 'Navegador sem Web Speech; usando gravação compatível.' });
      return this.triggerFallback('Navegador sem suporte ao ditado por voz.');
    }
    this._isRestart = false;
    if (this._forceFinalizeTimer) { clearTimeout(this._forceFinalizeTimer); this._forceFinalizeTimer = null; }
    this.stoppedByUser = false;
    this.hasProcessed = false;
    this.finalText = '';
    this.interimText = '';
    this.restartAttempts = 0;
    this._failCount = 0;
    this._fallbackActive = false;
    this._sttTriedAsFallback = false;
    this._hideVoiceNotice();
    this._starting = true;
    try { this.recognition.start(); } catch (e) {
      try {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        const old = this.recognition;
        const r = new SR();
        r.lang = 'pt-BR'; r.continuous = false; r.interimResults = true;
        r.onstart = old.onstart; r.onend = old.onend; r.onresult = old.onresult; r.onerror = old.onerror;
        this.recognition = r;
        r.start();
      } catch(e2) { this._starting = false; console.log('[Speech start]', e2.message); this._failCount++; if(this._failCount>=this._maxFails) return this.triggerFallback('Não foi possível iniciar o microfone neste aparelho.'); }
    }
  },

  stop() {
    this._starting = false;
    if (this._finalizeTimer) { clearTimeout(this._finalizeTimer); this._finalizeTimer = null; }
    this._finalizing = false;
    this.stoppedByUser = true;
    this._clearWatchdog();
    this.clearSilenceTimer();
    this.clearMaxTimer();
    if (this._mediaMaxTimer) { clearTimeout(this._mediaMaxTimer); this._mediaMaxTimer = null; }
    if (this._mediaMode) { this.stopMediaRecording(); return; }
    if (this.recognition) {
      // Segurança: se o navegador não disparar onend, força a transferência do que foi ditado
      if (this._forceFinalizeTimer) clearTimeout(this._forceFinalizeTimer);
      this._forceFinalizeTimer = setTimeout(() => {
        if (!this.hasProcessed) { console.log('[Speech] onend n├úo veio (stop) ÔÇö for├ºando finaliza├º├úo'); this._finalize(); }
      }, 1800);
      try { this.recognition.stop(); } catch(e) { this._finalize(); }
    }
  },

  // Detecta comandos de encerramento do ditado ("finalizar", "encerrar", "concluir"...)
  _hasFinalizeCommand(text) {
    return /\b(finalizar|finaliza|finalize|encerrar|encerra|encerre|concluir|conclui)\b/i.test(text || '');
  },

  // Remove o comando de encerramento do texto transcrito (para não virar nome/valor)
  _stripFinalizeCommand(text) {
    return String(text || '')
      .replace(/\b(finalizar|finaliza|finalize|encerrar|encerra|encerre|concluir|conclui)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  },

  // Comando de voz: "finalizar" ÔÇö encerra o ditado e transfere os valores para o formul├írio
  finalizarPorComando() {
    if (!this.isRecording && !this._finalizing) return;
    this.finalText = this._stripFinalizeCommand(this.finalText);
    this.interimText = this._stripFinalizeCommand(this.interimText);
    if (this.interimText) {
      const t = this.interimText.trim();
      const f = (this.finalText || '').trim();
      const tl = t.toLowerCase(), fl = f.toLowerCase();
      if (tl && !fl.endsWith(tl)) {
        if (!fl) {
          this.finalText = t;
        } else if (fl.includes(tl)) {
          // interim j├í est├í contido no final ÔÇö n├úo duplica
        } else if (tl.includes(fl)) {
          // interim é mais completo (acumulativo no mobile)
          this.finalText = t;
        } else {
          this.finalText = f + ' ' + t;
        }
      }
      this.interimText = '';
    }
    this._clearWatchdog();
    this.clearSilenceTimer();
    this.clearMaxTimer();
    this.stoppedByUser = true;
    if ($('btnVoice')) $('btnVoice').classList.remove('recording');
    if ($('voiceText')) $('voiceText').textContent = 'Finalizando...';
    showToast('Comando "finalizar" reconhecido ÔÇö transferindo os valores.', 'success');
    if (this._mediaMode) { this.stopMediaRecording(); return; }
    // Segurança: se o navegador não disparar onend, força a transferência
    if (this._forceFinalizeTimer) clearTimeout(this._forceFinalizeTimer);
    this._forceFinalizeTimer = setTimeout(() => {
      if (!this.hasProcessed) { console.log('[Speech] onend n├úo veio ÔÇö for├ºando finaliza├º├úo'); this._finalize(); }
    }, 1500);
    try { this.recognition.stop(); } catch (e) { this._finalize(); }
  },

  // Comando de voz: "corrigir" ÔÇö zera dados e reinicia grava├º├úo
  corrigir() {
    this.clearSilenceTimer();
    this.clearMaxTimer();
    if (this._finalizeTimer) { clearTimeout(this._finalizeTimer); this._finalizeTimer = null; }
    if (this._forceFinalizeTimer) { clearTimeout(this._forceFinalizeTimer); this._forceFinalizeTimer = null; }
    this._finalizing = false;
    this.stoppedByUser = true;
    try { this.recognition.abort(); } catch(e) {}

    this.isRecording = false;
    this.finalText = '';
    this.interimText = '';
    this.hasProcessed = false;

    // Zera formulário e dados
    $('inputPersonName').value = '';
    $('inputType').value = '';
    $('inputValue').value = '';
    $('inputPayment').value = 'dinheiro';
    currentReceipt = { person: null, name: '', type: '', value: 0, payment: 'dinheiro' };
    window.voiceParsedData = null;
    window.lastVoiceParsed = null;

    // Feedback visual
    $('btnVoice').classList.remove('recording');
    $('voiceText').textContent = 'Toque e fale ÔÇö ao terminar, diga "finalizar"';
    showToast('Dados zerados. Fale novamente.', 'success');

    // Reinicia gravação automaticamente após 1 segundo
    setTimeout(() => {
      if (!this.isRecording) {
        this.stoppedByUser = false;
        try { this.recognition.start(); } catch(e) {}
      }
    }, 1000);
  },

  // Processamento do transcript ÔÇö AQUI entra a IA no V3
  async processTranscript(text) {
    try {
      // Remove o comando "finalizar" (pode vir da transcrição por gravação/STT)
      const raw = this._stripFinalizeCommand(text);
      console.log('[processTranscript] Texto recebido:', JSON.stringify(raw));
      window.__lastVoiceTranscript = raw;
      if (!raw) {
        showToast('Nenhuma fala capturada. Dite novamente e diga "finalizar" ao terminar.', 'warning');
        return;
      }
      const parsed = this.parseWithRules(raw) || { name: '', type: '', value: 0, confidence: 0 };
      parsed.rawText = raw;
      console.log('[processTranscript] Parsed:', JSON.stringify(parsed));
      this.applyToForm(parsed);
      window.voiceParsedData = parsed;
      window.lastVoiceParsed = parsed;
      navigate('screenVoiceConfirm');
      renderVoiceConfirm(parsed);
      if (!parsed.value && !parsed.name && !parsed.type) {
        showToast('Texto capturado, mas não foi possível identificar os campos. Confira o texto transcrito e preencha.', 'warning');
      }
    } catch (e) {
      console.log('[processTranscript err]', e);
      showToast('Não foi possível transferir o ditado. Use a Entrada Manual.', 'error');
    }
  },

  // Parser baseado em regras (substituível por IA)
  parseWithRules(text) {
    const lower = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let name = '', type = '', value = 0, confidence = 0;

    value = this.extractValue(lower);
    if (value > 0) confidence += 0.4;

    type = this.extractType(lower);
    if (type) confidence += 0.3;

    name = this.extractName(text, lower, type);
    if (name) confidence += 0.3;

    return { name, type, value, confidence, rawText: text };
  },

  extractValue(text) {
    console.log('[extractValue] Input:', text);

    // Normaliza: remove "R$", "$", "reais", "real", "BRL", "USD"
    let clean = text.replace(/\bBRL\b/gi, '').replace(/\bUSD\b/gi, '').replace(/[rR]?\$\s*/g, '').replace(/\b(reais?|real)\b/gi, '').replace(/\s+/g, ' ').trim();

    // 1. "57 e 50" ÔåÆ 57.50 (reais e centavos em d├¡gitos)
    let m = clean.match(/(\d+)\s*e\s*(\d{1,2})(?!\d)/);
    if (m) {
      const r = parseInt(m[1]), c = parseInt(m[2]);
      if (c > 0 && c < 100) {
        const result = r + c / 100;
        console.log('[extractValue] Result (X e Y):', result);
        return result;
      }
    }

    // 2. "1.500,50" ÔåÆ 1500.50 (milhar + decimal brasileiro)
    m = clean.match(/(\d{1,3}(?:\.\d{3})+,\d{1,2})/);
    if (m) {
      const result = parseFloat(m[1].replace(/\./g, '').replace(',', '.'));
      console.log('[extractValue] Result (milhar+decimal):', result);
      return result;
    }

    // 3. "1500,50" ÔåÆ 1500.50 (v├¡rgula decimal)
    m = clean.match(/(\d+),(\d{1,2})(?!\d)/);
    if (m) {
      const result = parseFloat(m[1] + '.' + m[2]);
      console.log('[extractValue] Result (vírgula):', result);
      return result;
    }

    // 4. "1.500" ÔåÆ 1500 (ponto de milhar brasileiro)
    m = clean.match(/(\d{1,3}(?:\.\d{3})+)(?!\d)/);
    if (m) {
      const result = parseFloat(m[1].replace(/\./g, ''));
      console.log('[extractValue] Result (milhar):', result);
      return result;
    }

    // 5. "1500.50" → 1500.50 (ponto decimal inglês)
    m = clean.match(/(\d+)\.(\d{1,2})(?!\d)/);
    if (m) {
      const result = parseFloat(m[1] + '.' + m[2]);
      console.log('[extractValue] Result (ponto decimal):', result);
      return result;
    }

    // 5.5 "20 55 centavos" ÔåÆ 20.55 (dois n├║meros, segundo = centavos)
    m = clean.match(/(\d+)\s+(\d{1,2})\s*centavos?/);
    if (m) {
      const result = parseInt(m[1]) + parseInt(m[2]) / 100;
      console.log('[extractValue] Result (dois números + centavos):', result);
      return result;
    }

    // 5.6 "20 55" ÔåÆ 20.55 (dois n├║meros, segundo 1-2 d├¡gitos = centavos impl├¡citos)
    m = clean.match(/(\d+)\s+(\d{1,2})(?!\d)/);
    if (m) {
      const result = parseInt(m[1]) + parseInt(m[2]) / 100;
      console.log('[extractValue] Result (dois números):', result);
      return result;
    }

    // 6. "1000" → 1000 (inteiro simples — pega primeiro número)
    m = clean.match(/(\d+)/);
    if (m) {
      const result = parseFloat(m[1]);
      console.log('[extractValue] Result (inteiro):', result);
      return result;
    }

    // 7. Números por extenso (português BR)
    const units = { 'um':1,'uma':1,'dois':2,'duas':2,'tres':3,'quatro':4,'cinco':5,'seis':6,'sete':7,'oito':8,'nove':9,'dez':10,'onze':11,'doze':12,'treze':13,'catorze':14,'quinze':15,'dezesseis':16,'dezessete':17,'dezoito':18,'dezenove':19 };
    const tens = { 'vinte':20,'trinta':30,'quarenta':40,'cinquenta':50,'sessenta':60,'setenta':70,'oitenta':80,'noventa':90 };
    const hundreds = { 'cem':100,'cento':100,'duzentos':200,'trezentos':300,'quatrocentos':400,'quinhentos':500,'seiscentos':600,'setecentos':700,'oitocentos':800,'novecentos':900 };
    const centsWords = { 'centavo':1,'centavos':1,'centesimo':1,'centesimos':1 };

    let wordText = clean.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

    // Extrai centavos explícitos: "X centavos"
    let cents = 0;
    const centsMatch = wordText.match(/(\w+)\s*centavos?/);
    if (centsMatch) {
      const cw = centsMatch[1];
      if (centsWords[cw]) cents = 1;
      else if (units[cw]) cents = units[cw];
      else if (tens[cw]) cents = tens[cw];
      else if (hundreds[cw]) cents = hundreds[cw];
      wordText = wordText.replace(centsMatch[0], '');
    }

    // "mil" → 1000+
    let total = 0;
    if (wordText.includes('mil')) {
      const parts = wordText.split('mil');
      const beforeMil = parts[0].trim();
      const afterMil = parts[1] ? parts[1].trim() : '';
      let multiplier = 1;
      if (beforeMil) {
        for (const [w, v] of Object.entries({...hundreds, ...tens, ...units})) {
          if (beforeMil.endsWith(w)) { multiplier = v; break; }
        }
      }
      total += multiplier * 1000;
      wordText = afterMil;
    }

    // Centenas + dezenas + unidades (soma)
    for (const [w, v] of Object.entries(hundreds)) {
      if (wordText.includes(w)) { total += v; break; }
    }
    for (const [w, v] of Object.entries(tens)) {
      if (wordText.includes(w)) { total += v; break; }
    }
    for (const [w, v] of Object.entries(units)) {
      if (wordText.includes(w)) { total += v; break; }
    }

    if (total === 0 && cents === 0) {
      console.log('[extractValue] Result: 0 (sem correspondência)');
      return 0;
    }
    const result = total + cents / 100;
    console.log('[extractValue] Result (extenso):', result);
    return result;
  },

  extractType(text) {
    const patterns = [
      { k: 'dizimo', v: 'Dízimo' },
      { k: 'oferta missionaria', v: 'Oferta Missionária' },
      { k: 'oferta missoes', v: 'Oferta Missionária' },
      { k: 'missoes', v: 'Oferta Missionária' },
      { k: 'oferta de construcao', v: 'Oferta de Construção' },
      { k: 'construcao', v: 'Oferta de Construção' },
      { k: 'oferta', v: 'Oferta' },
      { k: 'outros', v: 'Outros' },
      { k: 'outro', v: 'Outros' },
    ];
    for (const p of patterns) if (text.includes(p.k)) return p.v;
    return '';
  },

  extractName(original, lower, detectedType) {
    // 1. Corta no primeiro ponto final ÔÇö nome termina ali
    const beforePeriod = lower.split(/[.!?]/)[0];

    // 2. Remove números, moedas e palavras-chave (tipo/valor)
    let clean = beforePeriod
      .replace(/\bBRL\b/gi, '')
      .replace(/[rR]?\$\s*/g, '')
      .replace(/\b\d+(?:[.,]\d{3})*(?:[.,]\d{2})?\b/g, '')
      .replace(/\b(dizimo|oferta|missionaria|missoes|construcao|reais?|real|outros?|centavos?|centesimos?|BRL|USD|EUR)\b/gi, '')
      // Números por extenso e forma de pagamento não fazem parte do nome
      .replace(/\b(um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa|cem|cento|duzentos|trezentos|quatrocentos|quinhentos|seiscentos|setecentos|oitocentos|novecentos|mil|milhao|milhoes|bilhao|bilhoes|dinheiro|especie|pix|cartao|credito|debito|transferencia|boleto|cheque|valor|irmao|irma|senhor|senhora)\b/gi, '')
      .replace(/[,\.]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // 3. Mapeia para palavras originais (mantendo capitalização do original)
    const cleanWords = clean.split(' ').filter(w => w.length > 1);
    const originalWords = original.split(/[\s,\.]+/).filter(w => w.length > 1);

    const nameWords = [];
    const seen = new Set();
    for (const cw of cleanWords) {
      if (seen.has(cw)) continue;
      seen.add(cw);
      const match = originalWords.find(ow =>
        ow.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '') === cw
      );
      if (match) {
        nameWords.push(match);
        if (nameWords.length >= 5) break;
      }
    }
    return nameWords.join(' ') || '';
  },

  applyToForm(parsed) {
    if (parsed.name) $('inputPersonName').value = parsed.name;
    if (parsed.type) $('inputType').value = parsed.type;
    if (parsed.value) $('inputValue').value = parsed.value.toFixed(2);
    if (parsed.payment && PAYMENT_LABELS_IN[parsed.payment]) $('inputPayment').value = parsed.payment;
    currentReceipt.name = parsed.name || currentReceipt.name;
    currentReceipt.type = parsed.type || currentReceipt.type;
    currentReceipt.value = parsed.value || currentReceipt.value;
    window.lastVoiceParsed = parsed;
    ['inputPersonName','inputType','inputValue'].forEach(id => {
      const el = $(id);
      if (el.value) { el.style.borderColor = 'var(--success)'; setTimeout(() => el.style.borderColor = '', 1500); }
    });
  },

  // --- V3: Implementação com IA (exemplo de assinatura) ---
  /*
  async parseWithAI(text) {
    const response = await fetch('/api/voice/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, context: { types: ['Dízimo','Oferta','Oferta Missionária','Oferta de Construção'] } })
    });
    return response.json(); // { name, type, value, confidence }
  }
  */
};

// Inicializa no load
function initSpeech() {
  SpeechService.init();
}

// ============ VOICE CONFIRMATION ============
function renderVoiceConfirm(parsed) {
  // Preenche campos editáveis
  $('vcName').value = parsed.name || '';
  $('vcType').value = parsed.type || '';
  $('vcValue').value = parsed.value ? parsed.value.toFixed(2) : '';
  $('vcPayment').value = (parsed.payment && PAYMENT_LABELS_IN[parsed.payment]) ? parsed.payment : 'dinheiro';

  // Contexto (setor, congrega├º├úo, data) ÔÇö somente leitura
  const dateStr = fmtDate();
  const timeStr = fmtTime();
  const sectorStr = selectedSector ? `${String(selectedSector.id).padStart(2,'0')} ÔÇö ${selectedSector.name}` : 'N├úo selecionado';
  const congStr = selectedCongregation ? `${selectedCongregation.code} ÔÇö ${selectedCongregation.name}` : 'N├úo selecionada';
  $('vcContext').textContent = `${sectorStr} ⬢ ${congStr} ⬢ ${dateStr} ${timeStr}`;

  // Texto transcrito (diagn├│stico) ÔÇö ajuda quando o preenchimento vier vazio/zerado
  const raw = (parsed && (parsed.rawText || parsed.transcript || parsed.text)) ? String(parsed.rawText || parsed.transcript || parsed.text).trim() : '';
  const rawWrap = $('vcRawWrap');
  const rawEl = $('vcRawText');
  const missing = !parsed || !parsed.name || !parsed.type || !parsed.value;
  if (rawWrap && rawEl) {
    if (raw) {
      rawWrap.style.display = 'block';
      rawEl.textContent = raw;
      rawWrap.style.borderColor = missing ? 'var(--warning, #f59e0b)' : '#d1d5db';
      rawWrap.style.background = missing ? '#fffbeb' : '#f8fafc';
    } else {
      rawWrap.style.display = 'none';
      rawEl.textContent = '';
    }
  }

  // Feedback visual nos campos que vieram vazios
  ['vcName', 'vcType', 'vcValue', 'vcPayment'].forEach(id => {
    const el = $(id);
    if (!el.value) {
      el.style.borderColor = 'var(--error)';
      el.placeholder = 'Preencha manualmente';
    } else {
      el.style.borderColor = 'var(--success)';
      setTimeout(() => el.style.borderColor = '', 1500);
    }
  });
}

function cancelVoiceConfirm() {
  window.voiceParsedData = null;
  navigate('screenNewReceipt');
}

async function confirmVoiceData() {
  // Lê dos campos editáveis (usuário pode ter corrigido)
  const name = $('vcName').value.trim();
  const type = $('vcType').value;
  const value = parseFloat($('vcValue').value);
  const payment = $('vcPayment').value || 'dinheiro';

  // Validações
  if (!name) return showToast('Preencha o nome.', 'error');
  if (!type) return showToast('Selecione o tipo.', 'error');
  if (!value || value <= 0) return showToast('Informe um valor válido.', 'error');

  let proofPending = false;
  if ((payment === 'pix' || payment === 'cartao')) {
    const inp = $('vcReceiptProof');
    const file = inp?.files?.[0];
    proofPending = !!$('vcReceiptProofPending')?.checked;
    if (!file && !currentReceiptProof && !proofPending) return showToast('Anexe a foto do comprovante para PIX/cartão, ou marque para anexar depois.', 'error');
    try { if (file) await captureReceiptProofFromInput('vcReceiptProof'); } catch (e) { return showToast(e.message || 'Falha ao ler comprovante', 'error'); }
    if (proofPending && !file && !$('vcReceiptProof')?.files?.[0]) currentReceiptProof = null;
  } else {
    currentReceiptProof = null;
  }

  // Salva e vai para identificação de pessoa
  currentReceipt = { person: null, name, type, value, payment, comprovante: currentReceiptProof, proofPending };
  window.voiceParsedData = null;
  navigate('screenPerson');
  searchPerson(name);
}

// ============ SCREEN LOGIC ============

// LOGIN
$('btnLogin').onclick = async () => {
  const email = $('loginEmail').value.trim().toLowerCase();
  const pass = $('loginPassword').value;
  if (!email || !pass) return showToast('Preencha e-mail e senha', 'error');

  let out;
  try {
    out = await Api.post('/api/auth/login', { email, password: pass });
  } catch (e) {
    return apiErrorToast(e);
  }
  Storage.setUser(out.user);
  await afterLogin(out.user);
};

$('btnLogout').onclick = logout;
async function logout() {
  if (HAS_FETCH_MODE()) {
    try { await Api.post('/api/auth/logout', {}); } catch (e) {}
  }
  currentUser = null;
  selectedSector = null;
  selectedCongregation = null;
  serviceReceipts = [];
  consultasResumo = null;
  consultasRowsCache = [];
  weeklyOverview = null;
  adminWeeklyData = null;
  Storage.clearUser();
  Storage.clearService();
  $('btnLogout').style.display = 'none';
  if ($('syncBadge')) $('syncBadge').style.display = 'none';
  var _bb = $('bottombar'); if (_bb) _bb.style.display = 'none';
  updateAdminNav();
  navigate('screenLogin');
}

// ============ AUTOCADASTRO DO MEMBRO ============
let pendingRegisterUser = null;

$('btnGoRegister').onclick = () => {
  $('registerCard').style.display = 'block';
  $('registerVerifyCard').style.display = 'none';
  $('registerError').style.display = 'none';
  ['regName','regCpf','regPhone','regCep','regNumber','regEmail','regPassword'].forEach(id => { $(id).value = ''; });
  loadPublicSectors();
  navigate('screenRegister');
};

async function loadPublicSectors() {
  let list = [];
  try {
    const out = await Api.get('/api/public/sectors');
    list = (out.sectors || []).map(mapSector);
  } catch (e) { list = sectorsData || []; }
  const selSec = $('regSector');
  selSec.innerHTML = '<option value="">ÔÇö</option>' + list.map(s => `<option value="${s.id}">${String(s.id).padStart(2,'0')} ÔÇö ${s.name}</option>`).join('');
  selSec.onchange = () => fillRegisterCongregations(list);
  fillRegisterCongregations(list);
}

function fillRegisterCongregations(list) {
  const secId = Number($('regSector').value);
  const sec = (list || []).find(s => s.id === secId);
  const selCong = $('regCongregation');
  const congs = sec ? (sec.congregations || []) : [];
  selCong.innerHTML = '<option value="">ÔÇö</option>' + congs.map(c => `<option value="${c.id}">${c.code} ÔÇö ${c.name}</option>`).join('');
}

function registerFieldError(errs) {
  const box = $('registerError');
  box.innerHTML = errs.map(e => '&bull; ' + e).join('<br>');
  box.style.display = 'block';
}

async function submitMemberRegister() {
  const name = ($('regName').value || '').trim();
  const cpf = onlyDigits($('regCpf').value);
  const phone = onlyDigits($('regPhone').value);
  const cep = onlyDigits($('regCep').value);
  const addressNumber = ($('regNumber').value || '').trim();
  const email = ($('regEmail').value || '').trim().toLowerCase();
  const password = $('regPassword').value || '';
  const sectorId = Number($('regSector').value) || null;
  const congregationId = Number($('regCongregation').value) || null;

  const errs = [];
  if (name.length < 5 || !name.includes(' ')) errs.push('Informe o nome completo (nome e sobrenome).');
  if (cpf.length !== 11 || !validCpf(cpf)) errs.push('CPF inválido.');
  if (phone.length < 10 || phone.length > 11) errs.push('Celular/WhatsApp inválido (DDD + número).');
  if (cep.length !== 8) errs.push('CEP inválido (8 dígitos).');
  if (!addressNumber) errs.push('Informe o número da residência.');
  if (!email || !email.includes('@')) errs.push('Informe um e-mail válido.');
  if (password.length < 6) errs.push('A senha deve ter ao menos 6 caracteres.');
  if (errs.length) return registerFieldError(errs);
  $('registerError').style.display = 'none';

  let out;
  try {
    out = await Api.post('/api/auth/register', {
      name, cpf, cep, phone, addressNumber, email, password, sectorId, congregationId,
    });
  } catch (e) { return registerFieldError([e && e.message ? e.message : 'Falha ao cadastrar']); }

  Storage.setUser(out.user);
  pendingRegisterUser = out.user;
  $('regVerifyCode').value = '';
  $('registerVerifyError').style.display = 'none';
  $('registerCard').style.display = 'none';
  $('registerVerifyCard').style.display = 'block';
  if (out.verificationCode) {
    showToast('Código de verificação: ' + out.verificationCode, 'success');
  } else {
    showToast('Cadastro criado! Confirme seu celular.', 'success');
  }
}

async function submitPhoneVerify() {
  const code = onlyDigits($('regVerifyCode').value);
  if (code.length !== 6) {
    $('registerVerifyError').innerHTML = 'Informe o código de 6 dígitos.';
    $('registerVerifyError').style.display = 'block';
    return;
  }
  try {
    const out = await Api.post('/api/auth/verify-phone', { code });
    if (out && out.user) { Storage.setUser(out.user); pendingRegisterUser = null; }
  } catch (e) {
    $('registerVerifyError').innerHTML = e && e.message ? e.message : 'Código incorreto';
    $('registerVerifyError').style.display = 'block';
    return;
  }
  showToast('Cadastro confirmado!', 'success');
  await afterLogin(Storage.getUser());
}

async function finishRegisterLater() {
  showToast('Você pode confirmar o celular depois no seu painel.', 'warning');
  await afterLogin(pendingRegisterUser || Storage.getUser());
}


function renderReceiptContext() {
  const sec = selectedSector;
  const cong = selectedCongregation;
  if (sec && cong) {
    $('receiptContext').textContent = `${String(sec.id).padStart(2,'0')} ÔÇö ${sec.name} ÔÇó ${cong.code} ÔÇö ${cong.name}`;
  }
  // Coletor e congregação não escolhem outra instância: o vínculo é fixo.
  const fixed = ['coletor', 'tesoureiro_congregacao'].includes(currentUser?.role);
  if ($('lockBadge')) $('lockBadge').style.display = fixed ? 'inline-block' : 'none';

  // Depois do fechamento da semana/culto, a tela vira somente consulta.
  const locked = isCollectionLocked();
  if ($('receiptLockedNotice')) $('receiptLockedNotice').style.display = locked ? 'block' : 'none';
  if ($('receiptEntryCard')) $('receiptEntryCard').style.display = locked ? 'none' : 'block';
}

function renderCongregationScreen() {
  const role = currentUser?.role;
  const fullyLocked = ['coletor', 'tesoureiro_congregacao'].includes(role);
  const sectorLocked = role === 'tesoureiro_setor';

  if (fullyLocked) {
    // Totalmente travado: setor + congregação do próprio usuário
    $('cardLocked').style.display = 'block';
    $('cardSectorSelect').style.display = 'none';
    $('cardCongregations').style.display = 'none';
    $('congregationActions').style.display = 'none';
    const sec = sectorsData.find(s => s.id === currentUser.sectorId);
    const cong = sec?.congregations.find(c => c.id === currentUser.congregationId);
    $('lockedInfo').textContent = sec && cong
      ? `${String(sec.id).padStart(2,'0')} ÔÇö ${sec.name} ÔÇó ${cong.code} ÔÇö ${cong.name}`
      : 'Setor/congregação não configurado';
  } else if (sectorLocked) {
    // Setor travado, escolhe congregação do próprio setor
    $('cardLocked').style.display = 'block';
    $('cardSectorSelect').style.display = 'none';
    $('cardCongregations').style.display = 'block';
    $('congregationActions').style.display = 'flex';
    const sec = sectorsData.find(s => s.id === currentUser.sectorId);
    $('lockedInfo').textContent = sec ? `Setor ${String(sec.id).padStart(2,'0')} ÔÇö ${sec.name} (fixo)` : 'Setor n├úo configurado';
    if (sec) {
      selectedSector = sec;
      renderCongregations();
      $('btnConfirmCongregation').disabled = true;
      $('btnChangeSector').style.display = 'none';
    }
  } else {
    // Sede: livre
    $('cardLocked').style.display = 'none';
    $('cardSectorSelect').style.display = 'block';
    $('cardCongregations').style.display = selectedCongregation ? 'block' : 'none';
    $('congregationActions').style.display = 'flex';
    $('btnChangeSector').style.display = 'inline-flex';
    renderSectors();
  }
}

function renderSectors() {
  const grid = $('gridSectors');
  grid.innerHTML = sectorsData.map(s => `
    <div class="grid-item" data-sector="${s.id}" onclick="selectSector(${s.id})" ontouchstart="this.classList.add('touch-active')" ontouchend="this.classList.remove('touch-active')">
      <div class="grid-item-number">${String(s.id).padStart(2,'0')}</div>
      <div class="grid-item-label">${s.name}</div>
    </div>
  `).join('');
  // Event delegation fallback
  grid.onclick = (e) => {
    const item = e.target.closest('.grid-item[data-sector]');
    if (item) selectSector(parseInt(item.dataset.sector));
  };
}

function selectSector(id) {
  console.log('selectSector called:', id);
  selectedSector = sectorsData.find(s => s.id === id);
  document.querySelectorAll('#gridSectors .grid-item').forEach(el => el.classList.toggle('selected', parseInt(el.dataset.sector) === id));
  renderCongregations();
  $('cardCongregations').style.display = 'block';
  $('btnConfirmCongregation').disabled = true;
  showToast('Setor ' + String(id).padStart(2,'0') + ' selecionado');
}

function renderCongregations() {
  console.log('renderCongregations for sector:', selectedSector?.id);
  const grid = $('gridCongregations');
  grid.innerHTML = selectedSector.congregations.map(c => `
    <div class="grid-item" data-cong="${c.id}" onclick="selectCongregation(${c.id})" ontouchstart="this.classList.add('touch-active')" ontouchend="this.classList.remove('touch-active')">
      <div class="grid-item-number">${c.code}</div>
      <div class="grid-item-label">${c.name}</div>
    </div>
  `).join('');
  grid.onclick = (e) => {
    const item = e.target.closest('.grid-item[data-cong]');
    if (item) selectCongregation(parseInt(item.dataset.cong));
  };
}

function selectCongregation(id) {
  selectedCongregation = selectedSector.congregations.find(c => c.id === id);
  document.querySelectorAll('#gridCongregations .grid-item').forEach(el => el.classList.toggle('selected', parseInt(el.dataset.cong) === id));
  $('btnConfirmCongregation').disabled = false;
}

$('btnConfirmCongregation').onclick = () => {
  if (!selectedCongregation) return;
  showToast(`Setor ${selectedSector.id} ⬢ Congregação ${selectedCongregation.code} selecionados`, 'success');
  navigate('screenNewReceipt');
};

$('btnChangeSector').onclick = () => {
  selectedCongregation = null;
  $('cardCongregations').style.display = 'none';
  $('btnConfirmCongregation').disabled = true;
  document.querySelectorAll('#gridSectors .grid-item').forEach(el => el.classList.remove('selected'));
};

// NEW RECEIPT
$('btnVoice').onclick = () => {
  SpeechService.start();
};

$('btnManualEntry').onclick = () => {
  syncReceiptProofUI();
  $('cardManualForm').style.display = 'block';
  $('btnVoice').style.display = 'none';
  $('btnManualEntry').style.display = 'none';
};

let currentReceiptProof = null;

function clearReceiptProofInput(inputId) {
  const inp = $(inputId);
  if (inp) inp.value = '';
  if (inputId === 'inputReceiptProof') {
    const prev = $('inputReceiptProofPreview'); if (prev) prev.style.display = 'none';
    const img = $('inputReceiptProofImg'); if (img) img.src = '';
  }
  if (inputId === 'vcReceiptProof') {
    const prev = $('vcReceiptProofPreview'); if (prev) prev.style.display = 'none';
    const img = $('vcReceiptProofImg'); if (img) img.src = '';
  }
  const a = $('inputReceiptProof'); const b = $('vcReceiptProof');
  if ((!a || !a.files || !a.files[0]) && (!b || !b.files || !b.files[0])) currentReceiptProof = null;
}

function syncReceiptProofUI() {
  const pay1 = $('inputPayment')?.value || 'dinheiro';
  const g1 = $('receiptProofGroup'); if (g1) g1.style.display = (pay1 === 'pix' || pay1 === 'cartao') ? 'block' : 'none';
  const pay2 = $('vcPayment')?.value || 'dinheiro';
  const g2 = $('vcReceiptProofGroup'); if (g2) g2.style.display = (pay2 === 'pix' || pay2 === 'cartao') ? 'block' : 'none';
}

function readReceiptProofFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('Selecione o comprovante'));
    if (!String(file.type || '').startsWith('image/')) return reject(new Error('Envie uma imagem (foto) do comprovante.'));
    const maxBytes = 2 * 1024 * 1024;
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler comprovante'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Falha ao processar imagem do comprovante'));
      img.onload = () => {
        try {
          const maxW = 1280;
          const scale = Math.min(1, maxW / Math.max(img.width || 1, 1));
          const w = Math.max(1, Math.round((img.width || 1) * scale));
          const h = Math.max(1, Math.round((img.height || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          let dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          if (dataUrl.length > maxBytes * 1.37) dataUrl = canvas.toDataURL('image/jpeg', 0.68);
          if (dataUrl.length > maxBytes * 1.37) return reject(new Error('Imagem do comprovante ficou grande demais (máx. 2MB). Tente outra foto.'));
          resolve({ name: file.name || 'comprovante.jpg', type: 'image/jpeg', size: Math.round(dataUrl.length * 0.75), data: dataUrl });
        } catch (err) { reject(err); }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

async function captureReceiptProofFromInput(inputId) {
  const inp = $(inputId);
  const file = inp?.files?.[0];
  if (!file) { currentReceiptProof = null; return null; }
  const proof = await readReceiptProofFile(file);
  currentReceiptProof = proof;
  if (inputId === 'inputReceiptProof') {
    const prev = $('inputReceiptProofPreview'); const img = $('inputReceiptProofImg');
    if (img) img.src = proof.data; if (prev) prev.style.display = 'block';
  }
  if (inputId === 'vcReceiptProof') {
    const prev = $('vcReceiptProofPreview'); const img = $('vcReceiptProofImg');
    if (img) img.src = proof.data; if (prev) prev.style.display = 'block';
  }
  return proof;
}

function hideManualForm() {
  $('cardManualForm').style.display = 'none';
  $('btnVoice').style.display = 'flex';
  $('btnManualEntry').style.display = 'flex';
  // Limpa formulário
  $('inputPersonName').value = '';
  $('inputType').value = '';
  $('inputValue').value = '';
  $('inputPayment').value = 'dinheiro';
  clearReceiptProofInput('inputReceiptProof');
  clearReceiptProofInput('vcReceiptProof');
  if (inputReceiptProofPending) inputReceiptProofPending.checked = false;
  if (vcReceiptProofPending) vcReceiptProofPending.checked = false;
  currentReceiptProof = null;
  syncReceiptProofUI();
}

$('btnNextPerson').onclick = async () => {
  const name = $('inputPersonName').value.trim();
  const type = $('inputType').value;
  const value = parseFloat($('inputValue').value);
  const payment = $('inputPayment').value || 'dinheiro';
  if (!name || !type || !value) return showToast('Preencha todos os campos', 'error');
  let proofPending = false;
  if ((payment === 'pix' || payment === 'cartao')) {
    const inp = $('inputReceiptProof');
    const file = inp?.files?.[0];
    proofPending = !!$('inputReceiptProofPending')?.checked;
    if (!file && !currentReceiptProof && !proofPending) return showToast('Anexe a foto do comprovante para PIX/cartão, ou marque para anexar depois.', 'error');
    try {
      if (file) await captureReceiptProofFromInput('inputReceiptProof');
    } catch (e) { return showToast(e.message || 'Falha ao ler comprovante', 'error'); }
    if (proofPending && !file && !$('inputReceiptProof')?.files?.[0]) currentReceiptProof = null;
  } else {
    currentReceiptProof = null;
  }
  currentReceipt = { person: null, name, type, value, payment, comprovante: currentReceiptProof, proofPending };
  navigate('screenPerson');
  searchPerson(name);
};

// PERSON SEARCH
function searchPerson(query) {
  const results = $('searchResults');
  const noResult = $('noResult');
  const cardSelected = $('cardSelectedPerson');

  if (!query.trim()) {
    results.innerHTML = '';
    noResult.style.display = 'none';
    cardSelected.style.display = 'none';
    return;
  }

  const q = query.trim().toLowerCase();
  const qDigits = onlyDigits(query);
  const matches = getAllPeople().filter(p => {
    if (selectedCongregation && p.congregationId !== selectedCongregation.id) return false;
    if (p.name.toLowerCase().includes(q)) return true;
    if ((p.memberCode || '').toLowerCase().includes(q)) return true;
    if (qDigits.length >= 11 && p.cpf && onlyDigits(p.cpf) === qDigits) return true;
    return false;
  });

  if (matches.length > 0) {
    results.innerHTML = matches.map(p => `
      <div class="search-result" onclick="selectPerson('${p.id}')">
        <div class="search-result-avatar">${p.name[0]}</div>
        <div class="search-result-info">
          <div class="search-result-name">${p.name}</div>
          <div class="search-result-meta">${p.type} ⬢ ${p.phone || 'sem telefone'}${p.memberCode ? ' ⬢ ' + p.memberCode : ''}</div>
        </div>
      </div>
    `).join('');
    noResult.style.display = 'none';
  } else {
    results.innerHTML = '';
    $('newPersonName').textContent = query;
    noResult.style.display = 'block';
    cardSelected.style.display = 'none';
  }
}

function selectPerson(id) {
  const person = getAllPeople().find(p => String(p.id) === String(id));
  if (!person) return;
  stopQRScan();
  currentReceipt.person = person;
  $('selectedAvatar').textContent = person.name[0];
  $('selectedName').textContent = person.name;
  $('selectedMeta').textContent = `${person.type} ⬢ ${person.phone || 'sem telefone'}${person.memberCode ? ' ⬢ ' + person.memberCode : ''}`;
  $('searchResults').innerHTML = '';
  $('noResult').style.display = 'none';
  $('cardSelectedPerson').style.display = 'block';
  $('btnConfirmPerson').disabled = false;
}

function createNewPerson() {
  const name = ($('searchPerson')?.value || '').trim() || (currentReceipt?.name || '').trim();
  if (!name) return showToast('Informe o nome para criar o cadastro', 'error');

  const congregationId = selectedCongregation?.id ?? null;
  const sectorId = selectedSector?.id ?? null;

  const newPerson = {
    id: Date.now(),
    name,
    sectorId,
    congregationId,
    phone: '',
    type: 'Membro',
    memberCode: generateMemberCode(),
    pendingRegistration: true,
    createdAt: new Date().toISOString(),
  };

  Storage.saveLocalPeople(Storage.getLocalPeople().concat(newPerson));
  currentReceipt.person = newPerson;
  selectPerson(newPerson.id);
  try { registerPendingRegistrationAlert(newPerson); } catch (e) { /* ignore */ }
  showToast('Cadastro criado com dados parciais', 'success');

  // Sincroniza com o servidor em background (fica visível na tela Membros & Contatos).
  if (HAS_FETCH_MODE() && isOnline()) {
    (async () => {
      try {
        const out = await Api.post('/api/members', { name, congregationId, sectorId });
        const m = out.member;
        const person = {
          id: m.id,
          serverId: m.id,
          name: m.name,
          sectorId: m.sectorId,
          congregationId: m.congregationId,
          phone: m.phone || '',
          cpf: m.cpf || null,
          cep: m.cep || null,
          addressNumber: m.addressNumber || '',
          type: 'Membro',
          memberCode: m.memberCode,
          profileComplete: false,
          pendingRegistration: true,
          createdAt: m.createdAt,
        };
        membersExtra = membersExtra.filter(p => p.memberCode !== person.memberCode);
        membersExtra.push(person);
        // Substitui o cadastro local pelo servidor (mesmo código)
        try {
          const locals = Storage.getLocalPeople().filter(p => p.memberCode !== person.memberCode);
          Storage.saveLocalPeople(locals.concat({ ...person, pendingRegistration: true }));
        } catch (e) { /* ignore */ }
        if (currentReceipt && currentReceipt.person && currentReceipt.person.memberCode === person.memberCode) {
          currentReceipt.person = person;
        }
        if (canManage(currentUser)) refreshMembersInBackground();
      } catch (e) {
        // offline/erro: mantém o cadastro local
      }
    })();
  }
}

// Recarrega silenciosamente a lista de membros se a tela estiver aberta.
function refreshMembersInBackground() {
  if ($('membersList')) renderMembersScreen();
}

// ============ QR CODE (coletor) ============
// O leitor de QR (câmera) fica FECHADO por padrão. Só abre quando o usuário
// toca em "Escanear QR" e sempre pode ser fechado pelo botão "Fechar câmera".
let qrScanner = null;
let qrStarting = false;

function setQRCloseButtonVisible(visible) {
  const closeBtn = $('btnCloseQR');
  if (closeBtn) closeBtn.style.display = visible ? 'block' : 'none';
}

function stopQRScan() {
  const reader = $('qrReader');
  const scanner = qrScanner;
  qrScanner = null;
  qrStarting = false;

  // Esconde imediatamente (a câmera é liberada em seguida)
  if (reader) reader.style.display = 'none';
  setQRCloseButtonVisible(false);

  if (!scanner) {
    if (reader) reader.innerHTML = '';
    return;
  }
  const cleanup = () => {
    try { if (typeof scanner.clear === 'function') scanner.clear(); } catch (e) {}
    if (reader) reader.innerHTML = '';
  };
  try {
    const p = scanner.stop();
    if (p && typeof p.then === 'function') p.then(cleanup).catch(cleanup);
    else cleanup();
  } catch (e) {
    cleanup();
  }
}

function findByMemberCode() {
  const code = $('memberCodeInput').value.trim().toUpperCase();
  if (!code) return showToast('Digite o código do membro', 'error');
  const person = getAllPeople().find(p => (p.memberCode || '').toUpperCase() === code);
  if (!person) { showToast('Código não encontrado', 'error'); return; }
  handleScannedPerson(person);
}

function handleScannedPerson(person) {
  // Se a pessoa pertence a outra congregação, ajusta o contexto
  if (selectedCongregation && person.congregationId !== selectedCongregation.id) {
    showToast(`Pessoa pertence a outra congregação`, 'error');
  }
  stopQRScan();
  selectPerson(person.id);
  showToast(`${person.name} identificado(a)!`, 'success');
}

function startQRScan() {
  // J├í aberto (ou abrindo) ÔåÆ o toque funciona como "fechar"
  if (qrScanner || qrStarting) { stopQRScan(); return; }
  if (typeof Html5Qrcode === 'undefined') { showToast('Scanner indisponível (precisa HTTPS/localhost)', 'error'); return; }
  const reader = $('qrReader');
  if (!reader) return;
  qrStarting = true;
  reader.style.display = 'block';
  reader.innerHTML = '';
  setQRCloseButtonVisible(true);
  const scanner = new Html5Qrcode('qrReader');
  qrScanner = scanner;
  scanner.start(
    { facingMode: 'environment' },
    { fps: 10, qrbox: 220 },
    (decodedText) => {
      const person = getAllPeople().find(p => (p.memberCode || '').toUpperCase() === String(decodedText || '').trim().toUpperCase());
      if (person) {
        handleScannedPerson(person);
      } else {
        showToast('QR não corresponde a um membro', 'error');
        stopQRScan();
      }
    },
    () => {}
  ).then(() => {
    qrStarting = false;
  }).catch(() => {
    qrStarting = false;
    stopQRScan();
    showToast('Não foi possível abrir a câmera', 'error');
  });
}

// Fecha a câmera se a aba/app perder o foco (evita câmera "presa" aberta)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopQRScan();
});

function clearPersonSelection() {
  stopQRScan();
  currentReceipt.person = null;
  $('searchPerson').value = '';
  $('searchResults').innerHTML = '';
  $('noResult').style.display = 'none';
  $('cardSelectedPerson').style.display = 'none';
  $('btnConfirmPerson').disabled = true;
}

$('btnConfirmPerson').onclick = () => {
  if (!currentReceipt.person) return showToast('Selecione uma pessoa', 'error');
  stopQRScan();
  navigate('screenConfirm');
  renderConfirm();
};

// CONFIRM
function renderConfirm() {
  $('confirmName').textContent = currentReceipt.person?.name || currentReceipt.name;
  $('confirmType').textContent = currentReceipt.type;
  $('confirmValue').textContent = fmtMoney(currentReceipt.value);
  $('confirmPayment').textContent = paymentLabel(currentReceipt.payment || 'dinheiro');
  $('confirmCongregation').textContent = `${selectedSector.name} ⬢ ${selectedCongregation.name}`;
}

$('btnRegister').onclick = async () => {
  const person = currentReceipt.person || { name: currentReceipt.name };
  const proof = currentReceipt.comprovante || currentReceiptProof || null;
  const paymentNorm = normalizeReceiptPayment(currentReceipt.payment);
  if ((paymentNorm === 'pix' || paymentNorm === 'cartao') && !(proof && proof.data)) {
    // Permite salvar sem foto se o tesoureiro marcar pendência (será anexado depois)
    const pending = currentReceipt.proofPending === true;
    if (!pending) {
      showToast('Anexe a foto do comprovante para PIX/cartão, ou marque para anexar depois.', 'error');
      return;
    }
  }
  const payload = {
    person: { name: person.name, memberCode: person.memberCode ?? null },
    type: currentReceipt.type,
    value: currentReceipt.value,
    payment: paymentNorm,
    sectorId: selectedSector.id,
    congregationId: selectedCongregation.id,
    date: new Date().toISOString(),
    comprovante: (proof && proof.data) ? { name: proof.name, type: proof.type, size: proof.size, data: proof.data } : null,
    proofPending: !(proof && proof.data) && (paymentNorm === 'pix' || paymentNorm === 'cartao'),
  };
  await refreshWeekClosures(payload.date).catch(()=>{});
  if (isCollectionLocked()) {
    showToast('O movimento desta semana foi fechado pela congregação. Se já foi reaberto, atualize a tela e tente novamente.', 'warning');
    return navigate('screenDay');
  }
  if (!assertMovementOpenForEntry(selectedSector?.id, selectedCongregation?.id, payload.date, 'recebimento')) return;
  let saved;
  let queued = false;
  if (HAS_FETCH_MODE() && isOnline()) {
    try {
      const out = await Api.post('/api/receipts', payload);
      saved = mapReceipt(out.receipt);
    } catch (e) {
      // Falha de rede (offline inesperado) ÔåÆ enfileira em vez de perder o recibo.
      if (!e || !e.status) { queued = true; } else { return apiErrorToast(e); }
    }
  } else if (HAS_FETCH_MODE()) {
    queued = true;
  }
  if (queued) {
    saved = {
      id: SyncQueue.add({ kind: 'receipt', payload }),
      number: generateReceiptNumber(),
      person: { name: person.name, memberCode: person.memberCode ?? null, congregationId: selectedCongregation.id },
      type: currentReceipt.type,
      value: currentReceipt.value,
      payment: payload.payment,
      sectorId: selectedSector.id,
      congregationId: selectedCongregation.id,
      date: payload.date,
      status: 'confirmado',
      pending: true,
      createdById: currentUser?.id ?? null,
      createdByName: currentUser?.name ?? '',
      createdByEmail: currentUser?.email ?? '',
    };
  } else if (!saved) {
    saved = {
      id: Date.now(),
      number: generateReceiptNumber(),
      person: { name: person.name, memberCode: person.memberCode ?? null, congregationId: selectedCongregation.id },
      type: currentReceipt.type,
      value: currentReceipt.value,
      payment: currentReceipt.payment || 'dinheiro',
      sectorId: selectedSector.id,
      congregationId: selectedCongregation.id,
      date: new Date().toISOString(),
      status: 'confirmado',
      createdById: currentUser?.id ?? null,
      createdByName: currentUser?.name ?? '',
      createdByEmail: currentUser?.email ?? '',
    };
  }
  Storage.saveReceipt(saved);
  Storage.saveServiceReceipt(saved);
  serviceReceipts.push(saved);
    showToast(`Enviados: ${s.sent || 0} ÔÇó Falhas: ${s.failed || 0} ÔÇó Ignorados: ${s.skipped || 0}`, s.failed ? 'warning' : 'success');
  navigate('screenReceipt');
  renderReceipt(saved);
};

// RECEIPT
function renderReceipt(r) {
  const sec = (typeof selectedSector !== 'undefined' && selectedSector) ? selectedSector : sectorsData.find(s => s.id === r.sectorId);
  const cong = (typeof selectedCongregation !== 'undefined' && selectedCongregation) ? selectedCongregation : (sec?.congregations.find(c => c.id === r.congregationId));
  const pend = isPendingReceipt(r);
  const canConfirm = pend && canConfirmReceipt(r);
  const canDelete = canDeleteReceipt(r);
  const statusRow = pend
    ? `<div class="receipt-row"><span>Situação:</span><strong style="color:var(--warning);">Aguardando confirmação do PIX</strong></div>`
    : `<div class="receipt-row"><span>Situação:</span><strong style="color:var(--success);">Confirmado</strong></div>`;
  const html = `
    <div class="receipt-header">
      <div class="receipt-title">ASSEMBLEIA DE DEUS MISS├òES</div>
      <div class="receipt-subtitle">RECIBO DE CONTRIBUI├ç├âO</div>
    </div>
    <div class="receipt-body">
      <div class="receipt-row"><span>Recibo nº</span><strong>${r.number}</strong></div>
      <div class="receipt-row"><span>Recebemos de:</span><strong>${r.person.name}</strong></div>
      <div class="receipt-row"><span>Referente a:</span><strong>${r.type}</strong></div>
      <div class="receipt-row"><span>Valor:</span><strong>${fmtMoney(r.value)}</strong></div>
      <div class="receipt-row"><span>Hora:</span><strong>${fmtTime(new Date(r.date))}</strong></div>
      <div class="receipt-row"><span>Hora:</span><strong>${fmtTime(new Date(r.date))}</strong></div>
      <div class="receipt-row"><span>Data:</span><strong>${fmtDate(new Date(r.date))}</strong></div>
      <div class="receipt-row"><span>Hora:</span><strong>${fmtTime(new Date(r.date))}</strong></div>
      ${statusRow}
    </div>
    <div class="receipt-total receipt-row">
      <span>Total</span><strong>${fmtMoney(r.value)}</strong>
    </div>
    ${canConfirm ? `<button class="btn btn-primary" style="width:100%; margin:12px 0 8px;" onclick="confirmReceiptPixAndReload('${r.id}')">Confirmar recebimento do PIX</button>` : ''}
    ${canDelete ? `<button class="btn btn-outline" style="width:100%; margin:0 0 8px; color:var(--error); border-color:#f1caca;" onclick="deleteReceiptEntry('${r.id}')">Excluir lançamento</button>` : ''}
    <div class="receipt-footer">
      Agradecemos sua contribuição.<br>
      Este recibo poderá ser consultado posteriormente.
    </div>
  `;
  $('receiptContent').innerHTML = html;
  lastReceipt = r;
  const btn = $('btnThankWhats');
  if (btn) btn.style.display = thankPhoneFor(r) ? 'block' : 'none';
}

// Telefone do contribuinte para a mensagem de agradecimento (por código/CPF/telefone no recibo)
function thankPhoneFor(r) {
  if (!r || !r.person) return '';
  const people = getAllPeople();
  const p = people.find(x =>
    (r.person.memberCode && x.memberCode && x.memberCode === r.person.memberCode) ||
    (r.person.cpf && x.cpf && onlyDigits(x.cpf) === onlyDigits(r.person.cpf)) ||
    (x.name && r.person.name && x.name.toLowerCase() === String(r.person.name).toLowerCase() && x.phone)
  );
  return (p && p.phone) ? p.phone : '';
}

function thankByWhatsApp() {
  if (!lastReceipt) return;
  const phone = onlyDigits(thankPhoneFor(lastReceipt));
  if (phone.length < 10) return showToast('Contribuinte sem celular cadastrado', 'warning');
  const intl = phone.length === 11 ? '55' + phone : '55' + phone;
  const nome = String(lastReceipt.person?.name || '').split(' ')[0] || 'irmão(ã)';
  const valor = fmtMoney(lastReceipt.value);
  const tipo = lastReceipt.type || 'contribuição';
  const msg = `A paz do Senhor, ${nome}! A Assembleia de Deus Missões agradece de coração pelo seu ${tipo} de ${valor}. "Cada um contribua segundo tiver proposto no coração" (2 Coríntios 9:7). Deus te abençoe!`;
  window.open('https://wa.me/' + intl + '?text=' + encodeURIComponent(msg), '_blank');
}

function printReceipt() {
  window.print();
}

// ===== AGRADECIMENTOS POR WHATSAPP (fila diária da sede) =====
let thanksQueueState = { date: '', status: 'all', data: null, busy: false };

function thanksLocalDate() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function thanksStatusMeta(status) {
  const map = {
    pending: { label: 'Aguardando', cls: 'pending' },
    sent: { label: 'Enviado', cls: 'sent' },
    failed: { label: 'Falhou', cls: 'failed' },
    skipped: { label: 'Dispensado', cls: 'skipped' },
  };
  return map[status] || { label: status || 'ÔÇö', cls: '' };
}

function thanksVisibleItems() {
  const items = (thanksQueueState.data && thanksQueueState.data.items) || [];
  if (thanksQueueState.status === 'all') return items;
  return items.filter(i => i.status === thanksQueueState.status);
}

function setThanksBusy(busy) {
  thanksQueueState.busy = busy;
  document.querySelectorAll('.thanks-action-btn').forEach(b => { b.disabled = busy; });
}

function renderThanksScreen() {
  if (!thanksQueueState.date) thanksQueueState.date = thanksLocalDate();
  const hero = $('thanksHero');
  if (!hero) return;
  hero.innerHTML = `<div class="module-hero" style="background:linear-gradient(135deg,#1B3A5C,var(--primary-light));">
    <div class="module-kicker">Tesouraria Sede</div>
    <h2>Agradecimentos por WhatsApp</h2>
    <p>Revise os dízimos confirmados do dia e envie o agradecimento aos membros com celular cadastrado.</p>
    <div class="module-scope">Visitantes e recebimentos sem cadastro não entram nesta fila.</div>
  </div>`;
  if ($('thanksDate')) $('thanksDate').value = thanksQueueState.date;
  if ($('thanksStatus')) $('thanksStatus').value = thanksQueueState.status;
  loadThanksQueue();
}

async function loadThanksQueue(prepare = false) {
  if (!HAS_FETCH_MODE()) {
    const list = $('thanksList');
    if (list) list.innerHTML = '<div class="empty">A fila de agradecimentos exige conexão com o servidor.</div>';
    return;
  }
  try {
    if (prepare) await Api.post('/api/thanks/build', { date: thanksQueueState.date });
    const out = await Api.get('/api/thanks/queue?date=' + encodeURIComponent(thanksQueueState.date));
    thanksQueueState.data = out;
    renderThanksSummary(out);
    renderThanksList();
  } catch (e) {
    const list = $('thanksList');
    if (list) list.innerHTML = '<div class="empty">Não foi possível carregar a fila. Tente novamente.</div>';
    apiErrorToast(e);
  }
}

function renderThanksSummary(out) {
  const c = out.counts || {};
  const cfg = out.whatsapp || {};
  if ($('thanksSummary')) {
    $('thanksSummary').innerHTML = `
      <div class="module-kpi"><div class="module-kpi-label">Aguardando</div><div class="module-kpi-value">${c.pending || 0}</div></div>
      <div class="module-kpi"><div class="module-kpi-label">Enviados</div><div class="module-kpi-value" style="color:var(--success);">${c.sent || 0}</div></div>
      <div class="module-kpi"><div class="module-kpi-label">Falhas</div><div class="module-kpi-value" style="color:var(--error);">${c.failed || 0}</div></div>
      <div class="module-kpi"><div class="module-kpi-label">Dispensados</div><div class="module-kpi-value">${c.skipped || 0}</div></div>`;
  }
  if ($('thanksConfig')) {
    const number = cfg.number ? String(cfg.number) : '';
    $('thanksConfig').innerHTML = cfg.configured
      ? `<span class="module-pill" style="background:var(--success); color:#fff;">API configurada</span>
         <span class="module-note" style="display:inline; margin-left:8px;">${esc(cfg.provider || 'evolution')}${number ? ' ⬢ ' + esc(number) : ''}</span>`
      : `<span class="module-pill" style="background:var(--error); color:#fff;">API não configurada</span>
         <span class="module-note" style="display:inline; margin-left:8px;">Configure WHATSAPP_API_URL, WHATSAPP_API_KEY e WHATSAPP_INSTANCE no Render para enviar.</span>`;
  }
  const busy = thanksQueueState.busy;
  if ($('btnThanksSendAll')) $('btnThanksSendAll').disabled = busy || !(c.pending > 0);
  if ($('btnThanksRetry')) $('btnThanksRetry').disabled = busy || !(c.failed > 0);
  if ($('btnThanksBuild')) $('btnThanksBuild').disabled = busy;
  if ($('btnThanksRefresh')) $('btnThanksRefresh').disabled = busy;
}

function renderThanksList() {
  const box = $('thanksList');
  if (!box) return;
  const items = thanksVisibleItems();
  if (!items.length) {
    box.innerHTML = '<div class="empty" style="padding:20px; text-align:center; color:var(--text-muted);">Nenhum agradecimento neste filtro.</div>';
    return;
  }
  box.innerHTML = items.map(i => {
    const meta = thanksStatusMeta(i.status);
    const canSend = i.status === 'pending' || i.status === 'failed' || i.status === 'sent';
    const sendLabel = i.status === 'failed' ? 'Tentar novamente' : (i.status === 'sent' ? 'Reenviar' : 'Enviar agora');
    const force = i.status === 'sent' || i.status === 'failed';
    return `
      <div class="thanks-item">
        <div class="thanks-item-head">
          <div>
            <div class="list-item-title">${esc(i.personName || 'ÔÇö')}</div>
            <div class="thanks-meta">${esc(i.type || 'Dízimo')} ⬢ ${fmtMoney(Number(i.value || 0))} ⬢ ${esc(i.maskedPhone || i.phone || '')}${i.memberCode ? ' ⬢ ' + esc(i.memberCode) : ''}${i.attempts ? ' ⬢ ' + i.attempts + ' tentativa(s)' : ''}${i.sentAt ? ' ⬢ enviado ' + esc(fmtDate(new Date(i.sentAt)) + ' ' + fmtTime(new Date(i.sentAt))) : ''}</div>
          </div>
          <span class="thanks-badge ${meta.cls}">${esc(meta.label)}</span>
        </div>
        <div class="thanks-msg">${esc(i.message || '')}</div>
        ${i.lastError ? `<div class="thanks-error">${esc(i.lastError)}</div>` : ''}
        <div class="thanks-actions">
          ${canSend ? `<button type="button" class="btn btn-primary thanks-action-btn" onclick="sendThanks(['${i.id}'], ${force ? 'true' : 'false'})">${sendLabel}</button>` : ''}
          ${i.status !== 'sent' ? `<button type="button" class="btn btn-outline thanks-action-btn" onclick="skipThanks('${i.id}')">Dispensar</button>` : ''}
          ${i.receiptId ? `<button type="button" class="btn btn-ghost thanks-action-btn" onclick="viewReceiptDetail('${i.receiptId}')">Ver recibo</button>` : ''}
        </div>
      </div>`;
  }).join('');
}

async function sendThanks(ids, force = false) {
  if (!ids || !ids.length || thanksQueueState.busy) return;
  setThanksBusy(true);
  try {
    const out = await Api.post('/api/thanks/send', { ids, force: !!force });
    const s = out.summary || {};
    showToast(`Enviados: ${s.sent || 0} ⬢ Falhas: ${s.failed || 0} ⬢ Ignorados: ${s.skipped || 0}`, s.failed ? 'warning' : 'success');
    await loadThanksQueue();
  } catch (e) {
    apiErrorToast(e);
  } finally {
    setThanksBusy(false);
    if (thanksQueueState.data) renderThanksSummary(thanksQueueState.data);
  }
}

async function skipThanks(id) {
  if (!id || thanksQueueState.busy) return;
  if (typeof confirm === 'function' && !confirm('Dispensar este agradecimento? Ele não será enviado.')) return;
  setThanksBusy(true);
  try {
    await Api.post('/api/thanks/skip', { ids: [id], reason: 'Dispensado pela sede' });
    showToast('Agradecimento dispensado.', 'success');
    await loadThanksQueue();
  } catch (e) {
    apiErrorToast(e);
  } finally {
    setThanksBusy(false);
    if (thanksQueueState.data) renderThanksSummary(thanksQueueState.data);
  }
}

// CLOSE SERVICE
// Tela inicial de cada perfil (destino do botão "Início")
function getHomeScreen() {
  if (!currentUser) return 'screenLogin';
  if (currentUser.role === 'membro') return 'screenMember';
  return 'screenModule';
}

function goHome() {
  navigate(getHomeScreen());
}

// Inicia a coleta: se o setor/congregação ainda não foi escolhido, abre a seleção.
// Depois do fechamento da semana pela congregação, a coleta fica bloqueada.
async function startCollection() {
  await refreshWeekClosures(new Date()).catch(()=>{});
  if (isCollectionLocked()) {
    showToast('O movimento desta semana foi fechado pela congregação. Se já foi reaberto, atualize e tente novamente.', 'warning');
    return navigate('screenDay');
  }
  if (!selectedSector || !selectedCongregation) return navigate('screenCongregation');
  navigate('screenNewReceipt');
}

// Fechamento da congregação para a semana corrente (vindo do servidor).
function currentCongregationClosure() {
  const u = currentUser;
  if (!u || !u.sectorId || !u.congregationId) return null;
  return getClosureFor('congregacao', u.sectorId, u.congregationId, new Date());
}

// Fechamento do culto registrado no aparelho para a congregação do usuário.
function congregationServiceClosureToday() {
  const u = currentUser;
  if (!u || !u.congregationId) return null;
  const today = dateKey(new Date());
  return Storage.getClosures().find(c =>
    String(c.congregationId) === String(u.congregationId) && dateKey(c.date) === today
  ) || null;
}

// Coleta bloqueada depois que a congregação fecha o movimento da semana
// (ou registra o fechamento do culto no mesmo aparelho).
function isCollectionLocked() {
  const u = currentUser;
  if (!u) return false;
  if (u.role !== 'coletor' && u.role !== 'tesoureiro_congregacao') return false;
  if (currentCongregationClosure()) return true;
  return !!congregationServiceClosureToday();
}

// Recebimentos de hoje no escopo do perfil (coletor vê os próprios).
function todayReceipts() {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(); end.setHours(23, 59, 59, 999);
  return confirmedOnly(getScopedReceipts()).filter(r => {
    const t = new Date(r.date).getTime();
    return t >= start.getTime() && t <= end.getTime();
  }).sort((a, b) => new Date(b.date) - new Date(a.date));
}

function moduleScopeLabel(u) {
  if (!u) return '';
  if (u.role === 'sede') return 'Todos os setores';
  const sec = sectorsData.find(s => s.id === u.sectorId);
  const cong = sec?.congregations.find(c => c.id === u.congregationId);
  if (sec && cong) return `${sec.name} ⬢ ${cong.name}`;
  if (sec) return sec.name;
  return '';
}

// Navegação rápida montada por perfil: só aparece o que o usuário realmente usa.
function renderQuickNav() {
  const q = $('quickNav');
  if (!q) return;
  const u = currentUser;
  if (!u || u.role === 'membro') { q.style.display = 'none'; q.innerHTML = ''; return; }

  const items = [{ label: 'Início', screen: 'screenModule', id: 'qnavModule' }];
  if (u.role === 'coletor') {
    items.push({ label: 'Receber', screen: 'screenNewReceipt', id: 'qnavNewReceipt', handler: 'startCollection' });
    items.push({ label: 'Meu dia', screen: 'screenDay', id: 'qnavDay' });
  } else if (u.role === 'tesoureiro_congregacao') {
    items.push({ label: 'Receber', screen: 'screenNewReceipt', id: 'qnavNewReceipt', handler: 'startCollection' });
    items.push({ label: 'Meu dia', screen: 'screenDay', id: 'qnavDay' });
    items.push({ label: 'Confirmar PIX', screen: 'screenEntries', id: 'qnavEntries', handler: 'openPendingPixConfirmations' });
    items.push({ label: 'Fechar semana', screen: 'screenWeeklyClose', id: 'qnavWeekly' });
    items.push({ label: 'Despesas', screen: 'screenFinanceControl', id: 'qnavFinance' });
    items.push({ label: 'Cadastros', screen: 'screenAdmin', id: 'qnavAdmin' });
  } else if (u.role === 'tesoureiro_setor') {
    items.push({ label: 'Pendências', screen: 'screenWeeklyClose', id: 'qnavWeekly' });
    items.push({ label: 'Despesas', screen: 'screenFinanceControl', id: 'qnavFinance' });
    items.push({ label: 'Painel', screen: 'screenDashboard', id: 'qnavDashboard' });
    items.push({ label: 'Congregações', screen: 'screenAdmin', id: 'qnavAdmin' });
  } else if (u.role === 'sede') {
    items.push({ label: 'Receber setores', screen: 'screenSede', id: 'qnavSede' });
    items.push({ label: 'Agradecimentos', screen: 'screenThanks', id: 'qnavThanks' });
    items.push({ label: 'Semana', screen: 'screenWeeklyClose', id: 'qnavWeekly' });
    items.push({ label: 'Finanças', screen: 'screenFinanceControl', id: 'qnavFinance' });
    items.push({ label: 'Painel', screen: 'screenDashboard', id: 'qnavDashboard' });
    items.push({ label: 'Gestão', screen: 'screenAdmin', id: 'qnavAdmin' });
  }

  q.innerHTML = items.map(it => {
    const click = it.handler ? `${it.handler}()` : `navigate('${it.screen}')`;
    return `<button type="button" class="qnav-btn" id="${it.id}" onclick="${click}">${esc(it.label)}</button>`;
  }).join('') + `<button type="button" class="qnav-btn qnav-danger" onclick="logout()">Sair</button>`;
  q.style.display = 'flex';
}

// Tela inicial do módulo: propósito + status + ações grandes e diretas.
async function renderModuleHome() {
  const u = currentUser;
  const hero = $('moduleHero');
  if (!u || !hero) return;
  const cfg = ROLE_MODULE[u.role];
  if (!cfg) { navigate('screenLogin'); return; }

  const scope = moduleScopeLabel(u);
  hero.innerHTML = `<div class="module-hero" style="background:linear-gradient(135deg, ${cfg.color || 'var(--primary)'}, var(--primary-light));">
    <div class="module-kicker">${esc(cfg.label)}</div>
    <h2>${esc(cfg.title)}</h2>
    <p>${esc(cfg.purpose)}</p>
    <div class="module-scope">${esc(u.name || '')}${scope ? ' ⬢ ' + esc(scope) : ''}</div>
  </div>`;

  if ($('moduleActions')) {
    $('moduleActions').innerHTML = (cfg.actions || []).map(a => {
      const click = a.handler ? `${a.handler}()` : `navigate('${a.screen}')`;
      return `
      <button type="button" class="module-action ${a.primary ? 'primary' : ''}" onclick="${click}">
        <span class="module-action-icon">${a.icon || '⬢'}</span>
        <span style="flex:1;">
          <span class="module-action-title">${esc(a.label)}</span>
          <span class="module-action-desc">${esc(a.desc)}</span>
        </span>
        <span class="module-arrow">⬺</span>
      </button>`;
    }).join('');
  }

  if ($('moduleHow')) {
    $('moduleHow').innerHTML = (cfg.steps || []).map((s, i) => `
      <div class="module-step"><span class="module-step-num">${i + 1}</span><span>${esc(s)}</span></div>`).join('');
  }

  await renderModuleStatus(u);
}

async function renderModuleStatus(u) {
  const box = $('moduleStatus');
  if (!box) return;

  if (u.role === 'coletor' || u.role === 'tesoureiro_congregacao') {
    const list = todayReceipts();
    const total = list.reduce((s, r) => s + r.value, 0);
    const locked = isCollectionLocked();
    let html = `<div class="card">
      <div class="card-title-row">
        <h3 class="card-title">Hoje</h3>
        <span class="module-pill" style="background:${locked ? 'var(--error)' : 'var(--success)'}; color:#fff;">${locked ? 'Fechado' : 'Em aberto'}</span>
      </div>
      <div style="display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px;">
        <div class="module-kpi"><div class="module-kpi-label">Recebido hoje</div><div class="module-kpi-value">${fmtMoney(total)}</div></div>
        <div class="module-kpi"><div class="module-kpi-label">Lançamentos</div><div class="module-kpi-value">${list.length}</div></div>
      </div>
      <div class="module-note">${locked
        ? (currentCongregationClosure()
          ? 'A congregação já fechou o movimento da semana. Você ainda pode consultar o movimento do dia.'
          : 'O culto de hoje foi fechado. Você ainda pode consultar o movimento; o fechamento da semana continua no Meu módulo.')
        : 'A coleta está liberada. Registre cada dízimo ou oferta e acompanhe o movimento do dia.'}</div>`;

    if (u.role === 'tesoureiro_congregacao') {
      const sums = weekSumsFor(scopeCong(u.sectorId, u.congregationId), new Date());
      const pend = pendingExpensesInWeek(scopeCong(u.sectorId, u.congregationId), new Date());
      html += `<div style="display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin-top:12px;">
        <div class="module-kpi"><div class="module-kpi-label">Receitas da semana</div><div class="module-kpi-value">${fmtMoney(sums.income)}</div></div>
        <div class="module-kpi"><div class="module-kpi-label">Despesas da semana</div><div class="module-kpi-value">${fmtMoney(sums.expense)}</div></div>
        <div class="module-kpi"><div class="module-kpi-label">Saldo da semana</div><div class="module-kpi-value">${fmtMoney(sums.balance)}</div></div>
        <div class="module-kpi"><div class="module-kpi-label">Despesas pendentes</div><div class="module-kpi-value" style="color:${pend.length ? 'var(--warning)' : 'var(--success)'};">${pend.length}</div></div>
      </div>`;
      if (pend.length) {
        html += `<div class="module-note" style="color:var(--warning);">${pend.length} despesa(s) aguardando aprovação do setor. O fechamento da semana fica bloqueado até a aprovação.</div>`;
      }
    }
    html += '</div>';

    if (u.role === 'tesoureiro_congregacao') {
      const pendingPix = pendingPixReceiptsInScope();
      const pendingPixTotal = pendingPix.reduce((s, r) => s + (Number(r.value) || 0), 0);
      html += `<div class="card" style="margin-top:12px; border:1px solid ${pendingPix.length ? '#F0D48A' : 'var(--border,#e5e7eb)'}; ${pendingPix.length ? 'background:#FFFCF0;' : ''}">
        <div class="card-title-row" style="align-items:flex-start; gap:10px;">
          <div>
            <h3 class="card-title" style="margin-bottom:4px;">Confirmação de PIX (dízimos/ofertas)</h3>
            <div style="font-size:12px; color:var(--text-muted); line-height:1.45;">Quando o membro registra um dízimo/oferta por PIX, ele fica <strong>pendente</strong> até a tesouraria confirmar. Confirme <strong>somente após o valor cair na conta corrente da igreja</strong>.</div>
          </div>
          <span class="module-pill" style="background:${pendingPix.length ? '#FFF3CD' : '#E8F5E9'}; color:${pendingPix.length ? '#8a6d00' : 'var(--success)'}; border:1px solid ${pendingPix.length ? '#F0D48A' : '#C8E6C9'};">${pendingPix.length ? (pendingPix.length + ' pendente' + (pendingPix.length===1?'':'s')) : 'Tudo confirmado'}</span>
        </div>
        ${pendingPix.length ? `
          <div style="display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; margin-top:10px;">
            <div class="module-kpi"><div class="module-kpi-label">Aguardando confirmação</div><div class="module-kpi-value" style="color:var(--warning);">${pendingPix.length}</div></div>
            <div class="module-kpi"><div class="module-kpi-label">Valor pendente</div><div class="module-kpi-value" style="color:var(--warning);">${fmtMoney(pendingPixTotal)}</div></div>
          </div>
          <div style="margin-top:12px; display:flex; flex-direction:column; gap:8px;">
            ${pendingPix.slice(0,5).map(r => `
              <div style="display:flex; align-items:center; gap:10px; padding:10px 12px; border:1px solid #F0D48A; border-radius:10px; background:#fff;">
                <div style="flex:1; min-width:0;">
                  <div style="font-weight:700; color:var(--text);">${esc(r.person?.name || 'Membro')}</div>
                  <div style="font-size:12px; color:var(--text-muted);">${esc(r.type || 'Contribuição')} ⬢ ${fmtDate(new Date(r.date))} ${fmtTime(new Date(r.date))} ⬢ ${fmtMoney(r.value || 0)}</div>
                  <div style="font-size:11px; color:#8a6d00; margin-top:2px;">Aguardando confirmação do crédito na conta</div>
                </div>
                <button class="btn btn-primary" style="padding:8px 12px; font-size:12px; white-space:nowrap;" onclick="confirmReceiptPix('${r.id}')">Confirmar PIX</button>
              </div>`).join('')}
          </div>
          ${pendingPix.length > 5 ? `<button class="btn btn-ghost" style="margin-top:10px; width:100%;" onclick="openPendingPixConfirmations()">Ver todos os ${pendingPix.length} pendentes</button>` : ''}
        ` : `<div class="module-note" style="margin-top:10px;">Nenhum PIX pendente de confirmação no momento.</div>`}
        <button class="btn btn-outline" style="margin-top:10px; width:100%;" onclick="openPendingPixConfirmations()">Abrir lançamentos / confirmações</button>
      </div>`;
    }

    box.innerHTML = html;
    return;
  }

  // Setor e sede: resumo da semana corrente vindo do servidor.
  try {
    const out = await Api.get('/api/closures/overview?weeks=1');
    const wk = (out.weeks || [])[0];
    const t = (wk && wk.totals) || {};
    if (u.role === 'tesoureiro_setor') {
      const secs = (wk && wk.sectors) || [];
      const mine = u.sectorId ? secs.filter(s => s.sectorId === u.sectorId) : secs;
      const open = mine.reduce((a, s) => a + ((s.totals && s.totals.open) || 0), 0);
      const closed = mine.reduce((a, s) => a + ((s.totals && s.totals.closed) || 0), 0);
      const validated = mine.reduce((a, s) => a + ((s.totals && s.totals.validated) || 0), 0);
      const pend = pendingExpensesInWeek(scopeSector(u.sectorId), new Date());
      box.innerHTML = `<div class="card">
        <div class="card-title-row"><h3 class="card-title">Semana atual</h3><span class="module-pill" style="background:#eef3f8; color:var(--primary);">${esc(wk ? wk.label : 'ÔÇö')}</span></div>
        <div style="display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px;">
          <div class="module-kpi"><div class="module-kpi-label">Em aberto</div><div class="module-kpi-value" style="color:${open ? 'var(--warning)' : 'var(--success)'};">${open}</div></div>
          <div class="module-kpi"><div class="module-kpi-label">Fechadas</div><div class="module-kpi-value">${closed}</div></div>
          <div class="module-kpi"><div class="module-kpi-label">Validadas</div><div class="module-kpi-value" style="color:var(--success);">${validated}</div></div>
          <div class="module-kpi"><div class="module-kpi-label">Despesas pendentes</div><div class="module-kpi-value" style="color:${pend.length ? 'var(--warning)' : 'var(--success)'};">${pend.length}</div></div>
        </div>
        <div class="module-note">${open ? `Há ${open} congregação(ões) que ainda não fecharam a semana.` : 'Todas as congregações do setor já fecharam a semana.'}${pend.length ? ` ${pend.length} despesa(s) aguardam sua aprovação.` : ''}</div>
      </div>`;
    } else {
      const pendingPrest = ((wk && wk.sectors) || []).filter(s => s.prestacao && s.prestacao.status === 'submitted').length;
      const received = t.sectorsReceived || 0;
      const sectors = t.sectors || 0;
      box.innerHTML = `<div class="card">
        <div class="card-title-row"><h3 class="card-title">Semana atual</h3><span class="module-pill" style="background:#eef3f8; color:var(--primary);">${esc(wk ? wk.label : 'ÔÇö')}</span></div>
        <div style="display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px;">
          <div class="module-kpi"><div class="module-kpi-label">Setores recebidos</div><div class="module-kpi-value">${received}/${sectors}</div></div>
          <div class="module-kpi"><div class="module-kpi-label">Prestações p/ aprovar</div><div class="module-kpi-value" style="color:${pendingPrest ? 'var(--warning)' : 'var(--success)'};">${pendingPrest}</div></div>
          <div class="module-kpi"><div class="module-kpi-label">Congregações em aberto</div><div class="module-kpi-value" style="color:${t.open ? 'var(--warning)' : 'var(--success)'};">${t.open || 0}</div></div>
          <div class="module-kpi"><div class="module-kpi-label">Validadas</div><div class="module-kpi-value" style="color:var(--success);">${t.validated || 0}</div></div>
        </div>
        <div class="module-note">${pendingPrest ? `${pendingPrest} prestação(ões) de setor aguardam aprovação da sede.` : 'Nenhuma prestação aguardando aprovação.'} ${received < sectors ? `${sectors - received} setor(es) ainda não foram recebidos.` : 'Todos os setores foram recebidos.'}</div>
      </div>`;
    }
  } catch (e) {
    box.innerHTML = `<div class="card"><div class="module-note">Resumo da semana indisponível sem conexão com o servidor. Os botões abaixo continuam funcionando.</div></div>`;
  }
}

// Movimento do dia: visão simples e somente leitura dos lançamentos de hoje.
function renderDayMovement() {
  const u = currentUser;
  const hero = $('dayHero');
  if (!u || !hero) return;

  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(); end.setHours(23, 59, 59, 999);
  const allToday = getScopedReceipts().filter(r => {
    const t = new Date(r.date).getTime();
    return t >= start.getTime() && t <= end.getTime();
  }).sort((a, b) => new Date(b.date) - new Date(a.date));
  const list = confirmedOnly(allToday);
  const pendingList = allToday.filter(isPendingReceipt);
  const total = list.reduce((s, r) => s + r.value, 0);
  const byPay = sumByPayment(list, receiptPayment);
  const isCong = u.role === 'tesoureiro_congregacao';

  hero.innerHTML = `<div class="module-hero" style="background:linear-gradient(135deg, var(--primary), var(--primary-light));">
    <div class="module-kicker">${u.role === 'coletor' ? 'Seus lançamentos' : (isCong ? 'Congregação' : 'Movimento do dia')}</div>
    <h2>Movimento de hoje</h2>
    <p>${esc(fmtDate(new Date()))} ⬢ ${list.length} confirmado(s)${pendingList.length ? ` ⬢ ${pendingList.length} pendente(s)` : ''}</p>
    <div class="module-scope">${esc(moduleScopeLabel(u))}</div>
  </div>`;

  if ($('dayTotals')) {
    const pendingTotal = pendingList.reduce((s, r) => s + (Number(r.value) || 0), 0);
    $('dayTotals').innerHTML = `
      <div class="confirm-item"><div class="confirm-label">Total confirmado</div><div class="confirm-value amount">${fmtMoney(total)}</div></div>
      <div class="confirm-item"><div class="confirm-label">Lançamentos</div><div class="confirm-value">${list.length}</div></div>
      ${Object.entries(byPay).map(([p, v]) => `<div class="confirm-item"><div class="confirm-label">${esc(paymentLabel(p))}</div><div class="confirm-value">${fmtMoney(v)}</div></div>`).join('')}
      ${pendingList.length ? `<div class="confirm-item"><div class="confirm-label">PIX pendente</div><div class="confirm-value" style="color:var(--warning);">${fmtMoney(pendingTotal)} (${pendingList.length})</div></div>` : ''}
    `;
  }

  if ($('dayList')) {
    const rows = [];
    if (pendingList.length) {
      rows.push(`<div style="margin:0 0 10px; padding:12px 14px; border-radius:10px; background:#FFF8E1; border:1px solid #F0D48A; color:#7a5a00; font-size:13px; line-height:1.45;">
        <strong>${pendingList.length} PIX aguardando confirmação.</strong> Confirme somente depois que o valor cair na conta da igreja. Enquanto estiver pendente, não entra no saldo.
      </div>`);
      rows.push(...pendingList.map(r => {
        const canConfirm = canConfirmReceipt(r);
        return `
        <div class="list-item" style="display:flex; align-items:center; gap:8px; border:1px solid #F0D48A; background:#FFFCF0;">
          <div class="list-item-info" style="flex:1;">
          <div class="list-item-title">${esc(r.person?.name || 'ÔÇö')}</div>
            <div class="list-item-sub">${esc(r.type)} ⬢ ${fmtTime(new Date(r.date))} ⬢ ${esc(paymentLabel(receiptPayment(r)))} ⬢ ${fmtMoney(r.value || 0)}</div>
          </div>
          ${canConfirm ? `<button class="btn btn-primary" style="padding:6px 10px; font-size:12px; white-space:nowrap;" onclick="confirmReceiptPix('${r.id}')">Confirmar PIX</button>` : `<span class="list-item-badge" style="background:#FFF3CD; color:#8a6d00; border:1px solid #F0D48A;">Pendente</span>`}
        </div>`;
      }));
    }
    rows.push(...list.map(r => `
        <div class="list-item" style="display:flex; align-items:center; gap:8px;">
          <div class="list-item-info" style="flex:1;">
          <div class="list-item-title">${esc(r.person?.name || 'ÔÇö')}</div>
            <div class="list-item-sub">${esc(r.type)} ⬢ ${fmtTime(new Date(r.date))} ⬢ ${esc(paymentLabel(receiptPayment(r)))}</div>
          </div>
          <span class="list-item-badge">${fmtMoney(r.value)}</span>
        </div>`));
    $('dayList').innerHTML = rows.length
      ? rows.join('')
      : '<div class="empty" style="padding:20px; text-align:center; color:var(--text-muted); font-size:14px;">Nenhum lançamento hoje ainda.</div>';
  }

  if ($('dayClosureCard')) {
    const weekClosed = !!currentCongregationClosure();
    const serviceClosed = !!congregationServiceClosureToday();
    let body;
    if (weekClosed) {
      body = `<h3 class="card-title" style="color:var(--error);">Movimento da semana fechado</h3>
        <p style="font-size:14px;">A congregação fechou o movimento desta semana. O dia continua disponível apenas para consulta.</p>`;
    } else if (serviceClosed) {
      body = `<h3 class="card-title" style="color:var(--error);">Culto de hoje fechado</h3>
        <p style="font-size:14px;">O culto de hoje já foi fechado. Os lançamentos continuam disponíveis apenas para consulta. O fechamento da semana fica no Meu módulo.</p>`;
    } else if (isCong) {
      body = `<h3 class="card-title">O que fazer agora</h3>
        <p style="font-size:14px;">Confira os lançamentos e, ao terminar o culto, feche o culto de hoje. O fechamento da semana fica no Meu módulo.</p>
        <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:12px;">
          <button type="button" class="btn btn-primary" style="flex:1; min-width:180px;" onclick="navigate('screenNewReceipt')">Novo recebimento</button>
          <button type="button" class="btn btn-outline" style="flex:1; min-width:180px;" onclick="navigate('screenCloseService')">Fechar culto de hoje</button>
        </div>`;
    } else if (u.role === 'coletor') {
      body = `<h3 class="card-title">Coleta liberada</h3>
        <p style="font-size:14px;">Você pode registrar novos recebimentos até a congregação fechar o movimento.</p>
        <button type="button" class="btn btn-primary" style="margin-top:12px;" onclick="navigate('screenNewReceipt')">Novo recebimento</button>`;
    } else {
      body = `<h3 class="card-title">Somente leitura</h3>
        <p style="font-size:14px;">Este é o movimento de hoje no seu escopo. Nenhuma ação é necessária nesta tela.</p>`;
    }
    $('dayClosureCard').innerHTML = `<div class="card">${body}</div>`;
  }
}

function navigate(screenId) {
  const previousScreenId = document.querySelector('.screen.active')?.id || null;
  // Coletor: só coleta e consulta o movimento do dia. Qualquer outro destino é barrado.
  if (currentUser?.role === 'coletor') {
    const allowed = ['screenModule','screenNewReceipt','screenVoiceConfirm','screenPerson','screenConfirm','screenReceipt','screenDay','screenCongregation','screenLogin'];
    if (!allowed.includes(screenId)) {
      showToast('Seu perfil registra recebimentos e consulta o movimento do dia.', 'warning');
      screenId = 'screenModule';
    }
  }
  if (screenId === 'screenThanks' && currentUser?.role !== 'sede') {
    showToast('Somente a sede pode revisar os agradecimentos.', 'warning');
    screenId = getHomeScreen();
  }
  // A câmera do leitor de QR só pode existir na tela de identificação da pessoa
  if (screenId !== 'screenPerson') stopQRScan();
  if (screenId !== 'screenSede') closeSedeAttendance();
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(screenId).classList.add('active');
  $('topbarTitle').textContent = $(screenId).dataset.title || 'ADM Recebimentos';
  updateNav(screenId);

  // Botão "Início": aparece em telas secundárias (fora da tela inicial e do login)
  const home = getHomeScreen();
  const showHome = currentUser && screenId !== 'screenLogin' && screenId !== home;
  $('btnHome').style.display = showHome ? 'inline-flex' : 'none';

  // O coletor não fecha o culto: o fechamento é feito pela congregação.
  if ($('btnCloseServiceFromReceipt')) {
    $('btnCloseServiceFromReceipt').style.display = currentUser?.role === 'coletor' ? 'none' : 'block';
  }

  window.scrollTo(0, 0);

  // Painel do dia em tempo real: liga só no Painel, desliga nas outras telas
  if (screenId === 'screenDashboard') startDayPanelAutoRefresh();
  else stopDayPanelAutoRefresh();

  if (screenId === 'screenCloseService') {
    serviceCloseReturnScreen = previousScreenId === 'screenNewReceipt' ? 'screenNewReceipt' : 'screenDay';
    renderServiceSummary();
  }
  if (screenId === 'screenCongregation') renderCongregationScreen();
  if (screenId === 'screenModule') { Promise.resolve(refreshWeekClosures(new Date())).catch(()=>{}).then(()=>syncServiceClosures(new Date()).catch(()=>{})).finally(()=>{ Promise.resolve(renderModuleHome()).finally(()=>renderExpenseIndicatorCard()); }); renderExpenseIndicatorCard(); if (!window.__expenseAlertRatioSynced) { window.__expenseAlertRatioSynced = true; syncExpenseAlertRatioFromServer().then(()=>{ if($('screenModule')?.classList.contains('active') || $('screenDashboard')?.classList.contains('active')) renderExpenseIndicatorCard(); }).catch(()=>{}); } }
  if (screenId === 'screenDay') { Promise.resolve(refreshWeekClosures(new Date())).catch(()=>{}).then(()=>syncServiceClosures(new Date()).catch(()=>{})).finally(()=>renderDayMovement()); }
  if (screenId === 'screenNewReceipt') { renderReceiptContext(); renderExpenseIndicatorCard(); }

  // Coletor/congregação: mantém o status de fechamento da semana atualizado ao abrir
  // o módulo, o recebimento ou o movimento do dia (bloqueio de coleta em dia real).
  if (['screenModule', 'screenNewReceipt', 'screenDay'].includes(screenId)
      && ['coletor', 'tesoureiro_congregacao'].includes(currentUser?.role)
      && HAS_FETCH_MODE()) {
    refreshWeekClosures(new Date()).then(() => {
      const sc = document.getElementById(screenId);
      if (!sc || !sc.classList.contains('active')) return;
      if (screenId === 'screenModule') renderModuleHome();
      else if (screenId === 'screenDay') renderDayMovement();
      else renderReceiptContext();
    }).catch(() => {});
  }
  if (screenId === 'screenAdmin') renderAdminScreen();
  if (screenId === 'screenUserRegister') renderUserRegisterScreen();
  if (screenId === 'screenSectorRegister') renderSectorRegisterScreen();
  if (screenId === 'screenCongregationRegister') renderCongregationRegisterScreen();
  if (screenId === 'screenDashboard') renderDashboard();
  if (screenId === 'screenWeeklyClose') { weeklyOverview = null; renderWeeklyClose(); }
  if (screenId === 'screenAdminWeeklyReceipts') adminWeeklyData = null;
  if (screenId === 'screenAdminWeeklyReceipts' && typeof renderAdminWeeklyReceipts === 'function') renderAdminWeeklyReceipts();
  if (screenId === 'screenSede') { sedeData = null; renderSedeModule(); }
  if (screenId === 'screenThanks') renderThanksScreen();
  if (screenId === 'screenFinanceControl') renderFinanceControl();
  if (screenId === 'screenConsultas') renderConsultasScreen();
  if (screenId === 'screenStructure') renderStructureScreen();;
  if (screenId === 'screenExpenseSettings') renderExpenseSettingsScreen();
  if (screenId === 'screenMember') renderMemberPortal();
  if (screenId === 'screenMembers') renderMembersScreen();
  if (screenId === 'screenMemberDetail') renderMemberDetailScreen();
}

$('btnHome').onclick = goHome;

// Recebimentos do culto de hoje: usa também o que ficou salvo no aparelho,
// para que o resumo continue correto após recarregar a página.
function currentServiceReceipts() {
  const u = currentUser;
  const today = dateKey(new Date());
  const byId = new Map();
  [...Storage.getServiceReceipts(), ...serviceReceipts].forEach(r => {
    if (!r || !r.date || dateKey(new Date(r.date)) !== today) return;
    if (u?.congregationId && String(r.congregationId ?? '') !== String(u.congregationId)) return;
    byId.set(String(r.id ?? r.number ?? Math.random()), r);
  });
  return [...byId.values()].sort((a, b) => new Date(a.date) - new Date(b.date));
}

function renderServiceSummary() {
  const serviceList = currentServiceReceipts();
  const total = serviceList.reduce((s, r) => s + r.value, 0);
  const byType = serviceList.reduce((acc, r) => {
    acc[r.type] = (acc[r.type] || 0) + r.value;
    return acc;
  }, {});

  $('serviceSummary').innerHTML = `
    <div class="confirm-item"><div class="confirm-label">Total Recebido</div><div class="confirm-value amount">${fmtMoney(total)}</div></div>
    <div class="confirm-item"><div class="confirm-label">Quantidade</div><div class="confirm-value">${serviceList.length}</div></div>
    ${Object.entries(byType).map(([type, val]) => `
      <div class="confirm-item"><div class="confirm-label">${type}</div><div class="confirm-value">${fmtMoney(val)}</div></div>
    `).join('')}
  `;

  const list = $('serviceReceiptsList');
  if (serviceList.length === 0) {
    list.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>Nenhum recebimento neste culto</div>';
  } else {
    list.innerHTML = serviceList.map(r => `
      <div class="list-item">
        <div class="list-item-info">
          <div class="list-item-title">${esc(r.person?.name || 'ÔÇö')}</div>
          <div class="list-item-sub">${r.type} ⬢ ${fmtDate(new Date(r.date))} ${fmtTime(new Date(r.date))}</div>
        </div>
        <span class="list-item-badge">${fmtMoney(r.value)}</span>
      </div>
    `).join('');
  }
}

$('btnCloseService').onclick = () => {
  const list = currentServiceReceipts();
  const total = list.reduce((s,r)=>s+r.value,0);
  const msg = list.length === 0
    ? 'Nenhum recebimento registrado neste culto. Confirmar fechamento zerado?'
    : `Confirmar fechamento do culto com ${list.length} recebimentos (${fmtMoney(total)})?`;
  showModal('Tem certeza que deseja fechar o culto?', msg, () => {
    // Registra o fechamento (mesmo zerado) para auditoria
    const closure = {
      id: Date.now(),
      date: new Date().toISOString(),
      sectorId: selectedSector?.id || null,
      congregationId: selectedCongregation?.id || null,
      sectorName: selectedSector ? `${String(selectedSector.id).padStart(2,'0')} - ${selectedSector.name}` : '',
      congregationName: selectedCongregation ? `${selectedCongregation.code} - ${selectedCongregation.name}` : '',
      responsible: currentUser?.name || '',
      count: list.length,
      total: total,
      receipts: list.slice()
    };
    Storage.saveClosure(closure);

    showToast(list.length === 0 ? 'Culto fechado (zerado).' : 'Culto fechado! Relatório gerado.', 'success');
    serviceReceipts = serviceReceipts.filter(r => !r.date || dateKey(new Date(r.date)) !== dateKey(new Date()));
    Storage.clearService();
    navigate(serviceCloseReturnScreen || 'screenDay');
  });
};

// ============ EXPORTAR EXCEL ============
$('btnExportExcel').onclick = exportToExcel;

function exportToExcel() {
  const list = currentServiceReceipts();
  if (list.length === 0) return showToast('Nenhum recebimento para exportar', 'warning');
  if (typeof XLSX === 'undefined') return showToast('Biblioteca Excel não carregada. Verifique a internet.', 'error');

  const sec = selectedSector;
  const cong = selectedCongregation;
  const exportDate = new Date();
  const now = fmtDate(exportDate) + ' ' + fmtTime(exportDate);

  // ---- Aba 1: Detalhamento ----
  const detHeader = ['Nº Recibo', 'Data', 'Hora', 'Pessoa', 'Tipo', 'Valor (R$)', 'Setor', 'Congregação', 'Status'];
  const detRows = list.map(r => {
    const d = new Date(r.date);
    const secId = r.sectorId || sec?.id || '';
    const congId = r.congregationId || cong?.id || '';
    const s = sectorsData.find(x => x.id === secId);
    const c = s?.congregations.find(x => x.id === congId);
    return [
      r.number,
      fmtDate(d),
      fmtTime(d),
      r.person?.name || 'ÔÇö',
      r.type,
      r.value,
      s ? `${String(s.id).padStart(2,'0')} - ${s.name}` : String(secId),
      c ? `${c.code} - ${c.name}` : String(congId),
      r.status || 'confirmado'
    ];
  });

  const total = list.reduce((s, r) => s + r.value, 0);
  const byType = list.reduce((acc, r) => { acc[r.type] = (acc[r.type]||0) + r.value; return acc; }, {});

  // ---- Aba 2: Resumo ----
  const resRows = [
    ['FECHAMENTO DE CULTO'],
    ['Data do Export:', now],
    ['Setor:', sec ? `${String(sec.id).padStart(2,'0')} - ${sec.name}` : ''],
    ['Congregação:', cong ? `${cong.code} - ${cong.name}` : ''],
    ['Responsável:', currentUser?.name || ''],
    [],
    ['TIPO', 'QUANTIDADE', 'VALOR TOTAL (R$)'],
    ...Object.entries(byType).map(([type, val]) => {
      const qty = serviceReceipts.filter(r => r.type === type).length;
      return [type, qty, val];
    }),
    [],
    ['TOTAL GERAL', serviceReceipts.length, total]
  ];

  const wb = XLSX.utils.book_new();
  const ws1 = XLSX.utils.aoa_to_sheet([detHeader, ...detRows]);
  const ws2 = XLSX.utils.aoa_to_sheet(resRows);

  // Largura das colunas
  ws1['!cols'] = [{wch:12},{wch:12},{wch:8},{wch:30},{wch:22},{wch:14},{wch:22},{wch:25},{wch:14}];
  ws2['!cols'] = [{wch:28},{wch:14},{wch:18}];

  XLSX.utils.book_append_sheet(wb, ws1, 'Detalhamento');
  XLSX.utils.book_append_sheet(wb, ws2, 'Resumo');

  const fileName = `Fechamento_${sec ? 'Setor'+String(sec.id).padStart(2,'0') : 'SemSetor'}_${cong ? 'Cong'+cong.code : ''}_${exportDate.toISOString().slice(0,10)}.xlsx`;
  XLSX.writeFile(wb, fileName);
  showToast(`Planilha "${fileName}" gerada!`, 'success');
}

// ============ GERENCIAMENTO (SEDE / TESOUREIROS) ============
// Quais perfis um usuário pode criar
function getCreatableRoles(userRole) {
  return ROLE_CREATES[userRole] || [];
}

// Verifica se usuário pode acessar tela de gerenciamento
function canManage(user) {
  return user && ['sede', 'tesoureiro_setor', 'tesoureiro_congregacao'].includes(user.role);
}

// Escopo de setores visíveis ao usuário (para selects de cadastro)
function getManageableSectors(user) {
  if (!user) return [];
  if (user.role === 'sede') return sectorsData;
  if (user.role === 'tesoureiro_setor') return sectorsData.filter(s => s.id === user.sectorId);
  if (user.role === 'tesoureiro_congregacao') return sectorsData.filter(s => s.id === user.sectorId);
  return [];
}

// Escopo de congregações visíveis ao usuário (sede: todas; setor: as do setor; congregação: só a sua)
function getManageableCongregations(user) {
  if (!user) return [];
  const sects = getManageableSectors(user);
  if (user.role === 'tesoureiro_congregacao') {
    for (const s of sects) {
      const c = s.congregations.find(c => c.id === user.congregationId);
      if (c) return [{ ...c, sectorId: s.id }];
    }
    return [];
  }
  return sects.flatMap(s => s.congregations.map(c => ({ ...c, sectorId: s.id })));
}

// Escopo de usuários que o usuário pode enxergar/gerenciar
function getManageableUsers(user) {
  if (!user) return [];
  if (user.role === 'sede') return USERS;
  if (user.role === 'tesoureiro_setor') return USERS.filter(u => u.sectorId === user.sectorId);
  if (user.role === 'tesoureiro_congregacao') return USERS.filter(u => u.congregationId === user.congregationId);
  return [];
}

// Mostra/esconde botões conforme perfil
function updateAdminNav() {
  const nav = $('navAdmin');
  if (nav) nav.style.display = canManage(currentUser) ? 'flex' : 'none';
  const dashNav = $('navDashboard');
  if (dashNav) dashNav.style.display = canViewDashboard(currentUser) ? 'flex' : 'none';
  const weeklyNav = $('navWeekly');
  if (weeklyNav) weeklyNav.style.display = canViewWeekly(currentUser) ? 'flex' : 'none';
  const nf = $('navFinance'); if (nf) nf.style.display = canManage(currentUser) ? 'flex' : 'none';
  const nc = $('navConsultas'); if (nc) nc.style.display = canManage(currentUser) ? 'flex' : 'none';
  const ns = $('navStructure'); if (ns) ns.style.display = canManage(currentUser) ? 'flex' : 'none';
  // A barra rápida é montada dinamicamente por perfil.
  renderQuickNav();
}

// Fechamento semanal: sede, tesoureiro de setor e de congregação
function canViewWeekly(user) {
  return user && ['sede', 'tesoureiro_setor', 'tesoureiro_congregacao'].includes(user.role);
}

// Despesas seguem a mesma visibilidade do fechamento semanal (coletor/membro não veem)
function canViewExpenses(user) {
  return canViewWeekly(user);
}

// MENU PRINCIPAL DE GERENCIAMENTO
function renderAdminScreen() {
  if (!canManage(currentUser)) {
    showToast('Acesso restrito', 'error');
    navigate('screenNewReceipt');
    return;
  }

  const creatable = getCreatableRoles(currentUser.role);
  const escH = (v)=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  $('adminRoleInfo').innerHTML = `<strong>${escH(currentUser.name)}</strong> ÔÇö ${escH(ROLE_LABELS[currentUser.role]||currentUser.role)}<br><span style="font-size:13px; color:var(--text-muted);">${escH(ROLE_DESC[currentUser.role]||'')}</span>`;

  const menu = $('adminMenu');
  let html = '';

  // --- Setores e Sede (destaque / instâncias) ---
  html += `<div style="font-size:12px; font-weight:700; color:var(--text-muted); margin:4px 0 6px; text-transform:uppercase; letter-spacing:.04em;">Setores e Sede (organização)</div>`;
  html += `<button class="btn btn-primary" onclick="navigate('screenStructure')" style="text-align:left; justify-content:flex-start;">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
    Setores e Sede ÔÇö ver estrutura e onde estou
  </button>`;
  if (currentUser.role === 'sede') {
    html += `<button class="btn btn-outline" onclick="navigate('screenSectorRegister')" style="text-align:left; justify-content:flex-start;">Cadastrar Setores</button>`;
  }
  if (currentUser.role === 'sede' || currentUser.role === 'tesoureiro_setor') {
    html += `<button class="btn btn-outline" onclick="navigate('screenCongregationRegister')" style="text-align:left; justify-content:flex-start;">Cadastrar Congregações${currentUser.role === 'tesoureiro_setor' ? ' (do meu setor)' : ''}</button>`;
  }

  // --- Consultas e controle ---
  html += `<div style="font-size:12px; font-weight:700; color:var(--text-muted); margin:12px 0 6px; text-transform:uppercase; letter-spacing:.04em;">Consultas e controle</div>`;
  html += `<button class="btn btn-secondary" onclick="navigate('screenConsultas')" style="text-align:left; justify-content:flex-start;">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
    Consultas de lançamentos (por data, período e situação)
  </button>`;
  html += `<button class="btn btn-secondary" onclick="navigate('screenDashboard')" style="text-align:left; justify-content:flex-start;">Painel de Controle e Relatórios</button>`;
  html += `<button class="btn btn-secondary" onclick="navigate('screenFinanceControl')" style="text-align:left; justify-content:flex-start;">Controle Financeiro Geral (Entradas/Saídas/Saldo)</button>`;
  if (canViewWeekly(currentUser)) {
    html += `<button class="btn btn-secondary" onclick="navigate('screenWeeklyClose')" style="text-align:left; justify-content:flex-start;">Fechamento Semanal (Seg a Dom)</button>`;
  }
  if (currentUser.role === 'sede') {
    html += `<button class="btn btn-primary" onclick="navigate('screenSede')" style="text-align:left; justify-content:flex-start;">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>
      M├│dulo Sede ÔÇö Receber setores da semana
    </button>`;
    html += `<button class="btn btn-outline" onclick="navigate('screenAdminWeeklyReceipts')" style="text-align:left; justify-content:flex-start;">Recepção rápida (tabela por setor)</button>`;
    html += `<button class=\"btn btn-outline\" onclick=\"navigate('screenExpenseSettings')\" style=\"text-align:left; justify-content:flex-start;\">Percentual de despesas (alerta)</button>`;
  }

  // --- Pessoas e cadastros ---
  html += `<div style="font-size:12px; font-weight:700; color:var(--text-muted); margin:12px 0 6px; text-transform:uppercase; letter-spacing:.04em;">Pessoas e cadastros</div>`;
  if (creatable.length > 0) {
    html += `<button class="btn btn-outline" onclick="navigate('screenUserRegister')" style="text-align:left; justify-content:flex-start;">Cadastrar Usuários (${creatable.map(r => ROLE_LABELS[r]).join(', ')})</button>`;
  }
  html += `<button class="btn btn-outline" onclick="navigate('screenMembers')" style="text-align:left; justify-content:flex-start;">Membros & Contatos</button>`;

  menu.innerHTML = html;

  // Estatísticas (escopo do perfil)
  const scoped = getManageableUsers(currentUser);
  const scopedReceipts = getScopedReceipts();
  $('statUsers').textContent = scoped.length;
  $('statSectors').textContent = getManageableSectors(currentUser).length;
  $('statCongs').textContent = getManageableCongregations(currentUser).length;
  $('statReceipts').textContent = scopedReceipts.length;

  renderAdminAlerts();
}

// CADASTRO DE USUÁRIOS
function renderUserRegisterScreen() {
  if (!canManage(currentUser)) { showToast('Acesso restrito', 'error'); return navigate('screenAdmin'); }

  const creatable = getCreatableRoles(currentUser.role);
  const roleSelect = $('userRegRole');
  roleSelect.innerHTML = '<option value="">Selecione</option>' + creatable.map(r =>
    `<option value="${r}">${ROLE_LABELS[r]}</option>`
  ).join('');
  $('userRegRoleHint').textContent = creatable.length
    ? `Você pode cadastrar: ${creatable.map(r => ROLE_LABELS[r]).join(', ')}`
    : 'Nenhum perfil disponível para cadastro';

  // Esconde campos até escolher perfil
  $('userRegSectorGroup').style.display = 'none';
  $('userRegCongGroup').style.display = 'none';
  $('userRegPhoneGroup').style.display = 'none';

  renderUsersList();
}

// Preenche o select de setores respeitando o escopo do usuário logado
function fillSectorSelect() {
  const allowed = getManageableSectors(currentUser);
  const sel = $('userRegSector');
  sel.innerHTML = congs.map(c => `<option value="${c.id}">${esc(c.code)} ÔÇö ${esc(c.name)}</option>`).join('');
  // tesoureiro_setor tem setor fixo; congregação escolhe
  sel.disabled = currentUser.role !== 'sede';
  fillCongSelect();
}

function fillCongSelect() {
  const secId = parseInt($('userRegSector').value);
  const sel = $('userRegCong');
  const congs = getManageableCongregations(currentUser)
    .filter(c => !secId || c.sectorId === secId);
      congs.map(c => `<option value="${c.id}">${esc(c.code)} ÔÇö ${esc(c.name)}</option>`).join('');
  // tesoureiro_congregacao tem congregação fixa, conforme cadastro do usuário
  sel.disabled = currentUser.role === 'tesoureiro_congregacao';
  if (currentUser.role === 'tesoureiro_congregacao') sel.value = String(currentUser.congregationId);
}

// Mostra/esconde campos conforme perfil selecionado
$('userRegRole')?.addEventListener('change', (e) => {
  const role = e.target.value;
  const needsSector = ROLE_NEEDS_SECTOR.includes(role);
  const needsCong = ROLE_NEEDS_CONG.includes(role);
  $('userRegSectorGroup').style.display = needsSector ? 'block' : 'none';
  $('userRegCongGroup').style.display = needsCong ? 'block' : 'none';
  $('userRegPhoneGroup').style.display = (role === 'membro' || role === 'coletor') ? 'block' : 'none';
  $('userRegCodeGroup').style.display = (role === 'membro') ? 'block' : 'none';
  if (needsSector) fillSectorSelect();
});

$('userRegSector')?.addEventListener('change', fillCongSelect);

// Salvar usuário
$('btnSaveUser')?.addEventListener('click', async () => {
  const name = $('userRegName').value.trim();
  const email = $('userRegEmail').value.trim().toLowerCase();
  const pass = $('userRegPass').value;
  const role = $('userRegRole').value;
  const phone = $('userRegPhone')?.value.trim() || '';

  if (!name || !email || !pass || !role) return showToast('Preencha todos os campos', 'error');
  if (pass.length < 6) return showToast('Senha deve ter mínimo 6 caracteres', 'error');

  // Verificação hierárquica
  const creatable = getCreatableRoles(currentUser.role);
  if (!creatable.includes(role)) return showToast(`Você não pode cadastrar perfis "${ROLE_LABELS[role]}"`, 'error');

  if (USERS.find(u => u.email === email)) return showToast('E-mail já cadastrado', 'error');

  // Setor/congregação conforme o perfil e o escopo do cadastrante
  let sectorId = null, congregationId = null;
  if (ROLE_NEEDS_SECTOR.includes(role)) {
    sectorId = currentUser.role === 'sede'
      ? parseInt($('userRegSector').value)
      : currentUser.sectorId;
    if (!sectorId) return showToast('Selecione o setor', 'error');
  }
  if (ROLE_NEEDS_CONG.includes(role)) {
    congregationId = currentUser.role === 'tesoureiro_congregacao'
      ? currentUser.congregationId
      : parseInt($('userRegCong').value);
    if (!congregationId) return showToast('Selecione a congregação', 'error');
  }

  // Membro: gera código único (servidor gera no modo API)
  let memberCode = null;
  if (role === 'membro' && !HAS_FETCH_MODE()) memberCode = generateMemberCode();

  let saved;
  if (HAS_FETCH_MODE()) {
    try {
      const out = await Api.post('/api/users', {
        email, password: pass, name, role,
        phone: phone || null, sectorId, congregationId, memberCode,
      });
      saved = out.user;
    } catch (e) { return apiErrorToast(e); }
    try { await refreshUsers(); } catch (e) { /* mantém cache atual */ }
  } else {
    saved = { email, password: pass, name, role, sectorId, congregationId, memberCode, phone };
    USERS.push(saved);
    Storage.saveUsers(USERS);
  }

  $('userRegName').value = '';
  $('userRegEmail').value = '';
  $('userRegPass').value = '';
  $('userRegRole').value = '';
  if ($('userRegPhone')) $('userRegPhone').value = '';
  $('userRegSectorGroup').style.display = 'none';
  $('userRegCongGroup').style.display = 'none';
  $('userRegPhoneGroup').style.display = 'none';
  $('userRegCodeGroup').style.display = 'none';

  const code = saved && saved.memberCode;
  showToast(`Usu├írio "${name}" cadastrado${code ? ' ÔÇö C├│digo ' + code : ''}!`, 'success');
  renderUsersList();
});

function renderUsersList() {
  const list = $('usersList');
  if (!list) return;
  const scoped = getManageableUsers(currentUser);
  list.innerHTML = scoped.map((u) => {
    const idx = USERS.indexOf(u);
    const sec = u.sectorId ? sectorsData.find(s => s.id === u.sectorId) : null;
    const cong = sec && u.congregationId ? sec.congregations.find(c => c.id === u.congregationId) : null;
    const creatable = getCreatableRoles(currentUser.role);
    const canDelete = u.email !== currentUser.email && creatable.includes(u.role);
    const badgeColor = u.role === 'sede' ? 'var(--primary)' : u.role === 'membro' ? '#8E24AA' : u.role === 'coletor' ? 'var(--success)' : 'var(--accent)';
    return `
      <div class="list-item">
        <div class="list-item-info">
          <div class="list-item-title">${u.name}</div>
          <div class="list-item-sub">${u.email} ⬢ ${ROLE_LABELS[u.role]}${sec ? ` ⬢ Setor ${String(sec.id).padStart(2,'0')}` : ''}${cong ? ` ⬢ Cong ${cong.code}` : ''}${u.memberCode ? ` ⬢ ${u.memberCode}` : ''}</div>
        </div>
        <span class="list-item-badge" style="background:${badgeColor}; color:${u.role === 'tesoureiro_setor' ? 'var(--primary)' : 'white'};">${ROLE_LABELS[u.role]}</span>
        ${u.email !== currentUser.email && canManageUser(u) ? `<button class="btn btn-ghost" title="Redefinir senha" style="padding:8px;" onclick="resetUserPassword(${idx})">­ƒöæ</button>` : ''}
        ${canDelete ? `<button class="btn btn-ghost" style="padding:8px; color:var(--error);" onclick="deleteUser(${idx})">Ô£ò</button>` : ''}
      </div>    `;
  }).join('') || '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:16px;">Nenhum usuário no seu escopo</div>';
}

// ============ MEMBROS & CONTATOS (base consolidada) ============
let membersData = [];
let membersDetail = null;

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function membersQuery() {
  const params = new URLSearchParams();
  const q = ($('membersSearch')?.value || '').trim();
  if (q) params.set('search', q);
  const sec = $('membersFilterSector')?.value;
  const cong = $('membersFilterCong')?.value;
  const status = $('membersFilterStatus')?.value;
  const sort = $('membersSort')?.value;
  if (sec) params.set('sectorId', sec);
  if (cong) params.set('congregationId', cong);
  if (status) params.set('status', status);
  if (sort) params.set('sort', sort);
  const s = params.toString();
  return s ? '?' + s : '';
}

// Monta os selects de filtro (setor/congregação) respeitando o escopo do perfil.
function fillMembersFilters() {
  const secSel = $('membersFilterSector');
  const congSel = $('membersFilterCong');
  if (!secSel || !congSel) return;
  const sects = getManageableSectors(currentUser);
  const isSede = currentUser?.role === 'sede';

  if (isSede) {
    const cur = secSel.value;
    secSel.innerHTML = '<option value="">Todos os setores</option>' +
      sects.map(s => `<option value="${s.id}">${String(s.id).padStart(2, '0')} ÔÇö ${esc(s.name)}</option>`).join('');
    secSel.value = cur;
  } else {
    secSel.innerHTML = '';
    secSel.style.display = 'none';
  }

  const congs = getManageableCongregations(currentUser).filter(c => !secSel.value || String(c.sectorId) === String(secSel.value));
  const curCong = congSel.value;
  const showCong = isSede || currentUser?.role === 'tesoureiro_setor';
  if (showCong) {
    congSel.style.display = '';
    congSel.innerHTML = '<option value="">Todas as congregações</option>' +
      congs.map(c => `<option value="${c.id}" ${String(curCong) === String(c.id) ? 'selected' : ''}>${esc(c.code)} - ${esc(c.name)}</option>`).join('');
    congSel.value = curCong;
  } else {
    congSel.innerHTML = '';
    congSel.style.display = 'none';
  }
}

function onMembersFilterChange() {
  $('membersFilterCong').value = '';
  fillMembersFilters();
  renderMembersScreen();
}

async function renderMembersScreen() {
  if (!canManage(currentUser)) { showToast('Acesso restrito', 'error'); return navigate('screenAdmin'); }
  fillMembersFilters();
  const listEl = $('membersList');
  const sumEl = $('membersSummary');
  if (!HAS_FETCH_MODE()) {
    listEl.innerHTML = '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:16px;">Disponível apenas conectado ao servidor.</div>';
    if (sumEl) sumEl.innerHTML = '';
    return;
  }
  listEl.innerHTML = '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:16px;">Carregando⬦</div>';
  try {
    const out = await Api.get('/api/members' + membersQuery());
    membersData = out.members || [];
    const s = out.summary || {};
    if (sumEl) {
      sumEl.innerHTML = `
        <div class="confirm-grid">
          <div class="confirm-item"><div class="confirm-label">Cadastrados</div><div class="confirm-value">${s.count || 0}</div></div>
          <div class="confirm-item"><div class="confirm-label">Incompletos</div><div class="confirm-value" style="color:var(--warning);">${s.incomplete || 0}</div></div>
          <div class="confirm-item"><div class="confirm-label">Contribuíram</div><div class="confirm-value" style="color:var(--success);">${s.contributors || 0}</div></div>
          <div class="confirm-item"><div class="confirm-label">Total confirmado</div><div class="confirm-value">${fmtMoney(s.total || 0)}</div></div>
        </div>`;
    }
    renderMembersList();
  } catch (e) {
    listEl.innerHTML = `<div style="color:var(--error); font-size:14px; text-align:center; padding:16px;">${esc(e.message || 'Falha ao carregar')}</div>`;
  }
}

function memberLocLabel(m) {
  const parts = [];
  if (m.sectorName || m.sectorId) parts.push('Setor ' + (m.sectorName ? esc(m.sectorName) : String(m.sectorId).padStart(2, '0')));
  if (m.congregationName || m.congregationCode) parts.push('Cong ' + esc(m.congregationCode || m.congregationName));
  return parts.join(' ⬢ ');
}

function renderMembersList() {
  const listEl = $('membersList');
  if (!membersData.length) {
    listEl.innerHTML = '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:16px;">Nenhum membro encontrado com os filtros atuais.</div>';
    return;
  }
  listEl.innerHTML = membersData.map(m => {
    const badge = m.profileComplete
      ? '<span class="list-item-badge" style="background:var(--success); color:white;">Completo</span>'
      : '<span class="list-item-badge" style="background:var(--warning); color:white;">Incompleto</span>';
    const total = m.totals && m.totals.total > 0
      ? `<span style="color:var(--success); font-weight:600;">${fmtMoney(m.totals.total)}</span>`
      : '<span style="color:var(--text-muted);">sem contribuição</span>';
    return `
      <div class="list-item">
        <div class="list-item-info" style="cursor:pointer;" onclick="openMemberDetail(${m.id})">
          <div class="list-item-title">${esc(m.name)} ${m.memberCode ? `<span style="font-family:monospace; font-size:12px; color:var(--primary);">${esc(m.memberCode)}</span>` : ''}</div>
          <div class="list-item-sub">${memberLocLabel(m) || 'Sem congregação'} ⬢ ${m.phone ? esc(m.phone) : 'sem telefone'} ⬢ ${total}</div>
        </div>
        <div style="display:flex; gap:4px; align-items:center;">
          ${badge}
        ${m.phone ? `<button class="btn btn-secondary" style="flex:1;" onclick="memberWhatsApp(${m.id}, 'felicitacao')">Felicitar</button>` : ''}
          <button class="btn btn-ghost" title="Abrir ficha" style="padding:8px;" onclick="openMemberDetail(${m.id})">⬺</button>
        </div>
      </div>`;
  }).join('');
}

function memberById(id) {
  return membersData.find(m => String(m.id) === String(id));
}

async function openMemberDetail(id) {
  if (!HAS_FETCH_MODE()) return showToast('Disponível apenas conectado ao servidor', 'warning');
  const listEl = $('memberDetailBody');
  navigate('screenMemberDetail');
  listEl.innerHTML = '<div class="card"><div style="color:var(--text-muted); text-align:center;">Carregando⬦</div></div>';
  try {
    membersDetail = await Api.get('/api/members/' + encodeURIComponent(id));
    renderMemberDetailScreen();
  } catch (e) {
    listEl.innerHTML = `<div class="card"><div style="color:var(--error); text-align:center;">${esc(e.message || 'Falha ao carregar')}</div></div>`;
  }
}

function renderMemberDetailScreen() {
  const el = $('memberDetailBody');
  if (!el) return;
  const d = membersDetail;
  if (!d || !d.member) {
    el.innerHTML = '<div class="card"><div style="color:var(--text-muted); text-align:center;">Selecione um membro na lista.</div></div>';
    return;
  }
  const m = d.member;
  const t = m.totals || {};
  const receipts = d.receipts || [];
  const badge = m.profileComplete
    ? '<span class="list-item-badge" style="background:var(--success); color:white;">Completo</span>'
    : '<span class="list-item-badge" style="background:var(--warning); color:white;">Incompleto</span>';
  const rows = receipts.length ? receipts.map(r => `
      <div class="list-item">
        <div class="list-item-info">
        <div class="list-item-title">${String(s.id).padStart(2,'0')} ÔÇö ${s.name}</div>
          <div class="list-item-sub">${fmtDate(new Date(r.date))} ⬢ ${metaLabel(r.payment)}${r.source === 'membro' ? ' ⬢ casa' : ''}</div>
        </div>
        <button class="btn btn-outline" style="flex:1;" onclick="toggleMemberEdit(${m.id})">Editar dados</button>
      </div>`).join('')
    : '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:12px;">Nenhuma contribuição confirmada.</div>';

  el.innerHTML = `
    <div class="card">
      <div class="card-title-row">
        <h3 class="card-title" style="margin:0;">${esc(m.name)}</h3>
        ${badge}
      </div>
      <div style="font-size:13px; color:var(--text-muted); line-height:1.7;">
        ${m.memberCode ? `<div><strong>Código:</strong> <span style="font-family:monospace; color:var(--primary);">${esc(m.memberCode)}</span></div>` : ''}
        ${memberLocLabel(m) ? `<div><strong>Local:</strong> ${memberLocLabel(m)}</div>` : ''}
        <div><strong>Celular:</strong> ${m.phone ? esc(m.phone) : 'ÔÇö'}</div>
        <div><strong>CPF:</strong> ${m.cpf ? esc(m.cpf) : 'ÔÇö'}</div>
        <div><strong>E-mail:</strong> ${esc(m.email)}</div>
        <div><strong>Login ativo:</strong> ${m.hasLogin ? 'Sim' : 'Não (aguardando completo)'}</div>
      </div>
      <div id="memberEditBox" style="display:none; margin-top:12px;"></div>
      <div style="display:flex; gap:8px; margin-top:12px; flex-wrap:wrap;">
        <button class="btn btn-outline" style="flex:1;" onclick="toggleMemberEdit(${m.id})">Editar dados</button>
        ${m.phone ? `<button class="btn btn-secondary" style="flex:1;" onclick="memberWhatsApp(${m.id}, 'agradecimento')">Agradecer</button>` : ''}
        ${m.phone ? `<button class="btn btn-secondary" style="flex:1;" onclick="memberWhatsApp(${m.id}, 'felicitacao')">Felicitar</button>` : ''}
      </div>
    </div>
    <div class="card">
      <h3 class="card-title">Histórico de contribuições</h3>
      <div class="confirm-grid" style="margin-bottom:12px;">
        <div class="confirm-item"><div class="confirm-label">Total</div><div class="confirm-value">${fmtMoney(t.total || 0)}</div></div>
        <div class="confirm-item"><div class="confirm-label">Dízimos</div><div class="confirm-value">${fmtMoney(t.dizimo || 0)}</div></div>
        <div class="confirm-item"><div class="confirm-label">Ofertas</div><div class="confirm-value">${fmtMoney(t.oferta || 0)}</div></div>
        <div class="confirm-item"><div class="confirm-label">Recibos</div><div class="confirm-value">${t.count || 0}</div></div>
      </div>
      ${rows}
    </div>`;
}

function metaLabel(p) {
  return p === 'pix' ? 'PIX' : p === 'cartao' ? 'Cartão' : 'Dinheiro';
}

function toggleMemberEdit(id) {
  const box = $('memberEditBox');
  const m = membersDetail && membersDetail.member;
  if (!box || !m) return;
  if (box.style.display !== 'none') { box.style.display = 'none'; box.innerHTML = ''; return; }
  const congs = getManageableCongregations(currentUser);
  const congOptions = '<option value="">Sem congregação</option>' + congs.map(c =>
    `<option value="${c.id}" ${String(m.congregationId) === String(c.id) ? 'selected' : ''}>${esc(c.code)} ÔÇö ${esc(c.name)}</option>`).join('');
  box.style.display = 'block';
  box.innerHTML = `
    <div class="form-group"><label class="form-label">Nome</label><input class="form-input" id="memEditName" value="${esc(m.name)}"></div>
    <div class="form-group"><label class="form-label">Celular</label><input class="form-input" id="memEditPhone" value="${esc(m.phone || '')}" placeholder="(00) 00000-0000"></div>
    <div class="form-group"><label class="form-label">CPF</label><input class="form-input" id="memEditCpf" value="${esc(m.cpf || '')}"></div>
    <div class="form-group"><label class="form-label">CEP</label><input class="form-input" id="memEditCep" value="${esc(m.cep || '')}"></div>
    <div class="form-group"><label class="form-label">Número</label><input class="form-input" id="memEditNumber" value="${esc(m.addressNumber || '')}"></div>
    ${currentUser?.role !== 'tesoureiro_congregacao' ? `<div class="form-group"><label class="form-label">Congregação</label><select class="form-select" id="memEditCong">${congOptions}</select></div>` : ''}
    <button class="btn btn-primary" onclick="saveMemberEdit(${id})">Salvar</button>`;
}

async function saveMemberEdit(id) {
  const body = {
    name: $('memEditName').value.trim(),
    phone: $('memEditPhone').value.trim() || null,
    cpf: $('memEditCpf').value.trim() || null,
    cep: $('memEditCep').value.trim() || null,
    addressNumber: $('memEditNumber').value.trim() || null,
  };
  if ($('memEditCong')) {
    const v = $('memEditCong').value;
    body.congregationId = v ? Number(v) : null;
  }
  try {
    await Api.put('/api/members/' + encodeURIComponent(id), body);
    showToast('Dados atualizados', 'success');
    await openMemberDetail(id);
  } catch (e) {
    apiErrorToast(e);
  }
}

// Abre o recibo de uma contribuição do membro (reaproveita a tela de recibo).
async function viewMemberReceipt(receiptId) {
  try {
    const out = await Api.get('/api/receipts/' + encodeURIComponent(receiptId));
    if (!out.receipt) return showToast('Recibo não encontrado', 'error');
    lastReceipt = out.receipt;
    renderReceipt(out.receipt);
    navigate('screenReceipt');
  } catch (e) {
    apiErrorToast(e);
  }
}

// Mensagens de interação por WhatsApp (agradecimento / felicitação), editáveis.
function memberWhatsApp(id, kind) {
  const m = membersDetail && membersDetail.member && String(membersDetail.member.id) === String(id)
    ? membersDetail.member
    : memberById(id);
  if (!m) return showToast('Membro não encontrado', 'error');
  const phone = onlyDigits(m.phone || '');
  if (phone.length < 10) return showToast('Membro sem celular cadastrado', 'warning');
  const intl = '55' + phone;
  const nome = String(m.name || '').split(' ')[0] || 'irmão(ã)';
  const total = m.totals && m.totals.total ? fmtMoney(m.totals.total) : '';
  let msg;
  if (kind === 'felicitacao') {
    msg = `A paz do Senhor, ${nome}! A Assembleia de Deus Missões se alegra com você e deseja as mais ricas bênçãos de Deus sobre a sua vida e a sua família. Felicitações!`;
  } else {
    msg = `A paz do Senhor, ${nome}! A Assembleia de Deus Missões agradece de coração pela sua contribuição${total ? ' (' + total + ')' : ''}. "Cada um contribua segundo tiver proposto no coração" (2 Coríntios 9:7). Deus te abençoe!`;
  }
  const custom = window.prompt('Mensagem para enviar (edite se quiser):', msg);
  if (custom === null) return;
  window.open('https://wa.me/' + intl + '?text=' + encodeURIComponent(custom || msg), '_blank');
}

function exportMembersExcel() {
  if (typeof XLSX === 'undefined') return showToast('Exportação indisponível offline', 'error');
  if (!membersData.length) return showToast('Nada para exportar', 'warning');
  const header = ['Nome', 'Código', 'Celular', 'CPF', 'CEP', 'Número', 'Setor', 'Congregação', 'Cadastro', 'Login ativo', 'Total contribuído', 'Dízimos', 'Ofertas', 'Recibos'];
  const rows = membersData.map(m => [
    m.name,
    m.memberCode || '',
    m.phone || '',
    m.cpf || '',
    m.cep || '',
    m.addressNumber || '',
    m.sectorName || (m.sectorId ? String(m.sectorId).padStart(2, '0') : ''),
    m.congregationCode || m.congregationName || '',
    m.profileComplete ? 'Completo' : 'Incompleto',
    m.hasLogin ? 'Sim' : 'Não',
    m.totals ? m.totals.total : 0,
    m.totals ? m.totals.dizimo : 0,
    m.totals ? m.totals.oferta : 0,
    m.totals ? m.totals.count : 0,
  ]);
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
  ws['!cols'] = [{ wch: 28 }, { wch: 12 }, { wch: 14 }, { wch: 14 }, { wch: 10 }, { wch: 8 }, { wch: 16 }, { wch: 22 }, { wch: 12 }, { wch: 11 }, { wch: 16 }, { wch: 12 }, { wch: 12 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Membros');
  const fileName = `Membros_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, fileName);
  showToast(`Planilha "${fileName}" gerada!`, 'success');
}

// Verifica se currentUser pode gerenciar o usuário-alvo
function canManageUser(target) {
  if (!canManage(currentUser)) return false;
  if (target.email === currentUser.email) return false;
  const creatable = getCreatableRoles(currentUser.role);
  if (!creatable.includes(target.role)) return false;
  if (currentUser.role === 'sede') return true;
  if (currentUser.role === 'tesoureiro_setor') return target.sectorId === currentUser.sectorId;
  if (currentUser.role === 'tesoureiro_congregacao') return target.congregationId === currentUser.congregationId;
  return false;
}

function deleteUser(idx) {
  const u = USERS[idx];
  if (!u) return;
  if (!canManageUser(u)) return showToast('Você não pode excluir este usuário', 'error');
  showModal('Excluir Usuário', `Excluir "${u.name}" (${u.email})?`, async () => {
    if (HAS_FETCH_MODE() && u.id) {
      try { await Api.del('/api/users/' + encodeURIComponent(u.id)); }
      catch (e) { return apiErrorToast(e); }
      try { await refreshUsers(); } catch (e) { /* mantém cache atual */ }
    } else {
      USERS.splice(idx, 1);
      Storage.saveUsers(USERS);
    }
    showToast('Usuário excluído', 'success');
    renderUsersList();
  });
}

// Reset de senha do membro pelo admin: gera senha temporária para o fiel trocar no 1º acesso.
function resetUserPassword(idx) {
  const u = USERS[idx];
  if (!u) return;
  if (!canManageUser(u)) return showToast('Você não pode redefinir a senha deste usuário', 'error');
  if (HAS_FETCH_MODE() && u.id) {
    showModal('Redefinir Senha', `Gerar uma senha temporária para "${u.name}" (${u.email})? O fiel deverá trocá-la no primeiro acesso.`, async () => {
      let out;
      try { out = await Api.post('/api/users/' + encodeURIComponent(u.id) + '/reset-password', {}); }
      catch (e) { return apiErrorToast(e); }
      showModal('Senha Tempor├íria', `Senha tempor├íria de ${u.name}: ${out.temporaryPassword} ÔÇö informe ao fiel por um canal seguro.`);
    });
  } else {
    showToast('Redefinição de senha exige conexão com o servidor', 'warning');
  }
}

// CADASTRO DE SETORES (sede)
function renderSectorRegisterScreen() {
  if (currentUser?.role !== 'sede') { showToast('Somente a Tesouraria Sede cadastra setores', 'error'); return navigate('screenAdmin'); }
  renderSectorsList();
}

$('btnSaveSector')?.addEventListener('click', async () => {
  const name = $('sectorRegName').value.trim();
  if (!name) return showToast('Digite o nome do setor', 'error');
  if (sectorsData.find(s => s.name.toLowerCase() === name.toLowerCase())) return showToast('Setor já existe', 'error');

  if (HAS_FETCH_MODE()) {
    try { await Api.post('/api/sectors', { name }); }
    catch (e) { return apiErrorToast(e); }
    try { await refreshSectors(); } catch (e) { /* mantém cache atual */ }
  } else {
    const newId = Math.max(...sectorsData.map(s => s.id), 0) + 1;
    sectorsData.push({ id: newId, name, congregations: [] });
    Storage.saveSectors(sectorsData);
  }

  $('sectorRegName').value = '';
  showToast(`Setor "${name}" cadastrado!`, 'success');
  renderSectorsList();
});

function renderSectorsList() {
  const list = $('sectorsList');
  if (!list) return;
  list.innerHTML = sectorsData.map((s, i) => `
    <div class="list-item">
      <div class="list-item-info">
        <div class="list-item-title">${c.code} ÔÇö ${c.name}</div>
        <div class="list-item-sub">${s.congregations.length} congregação(ões)</div>
      </div>
      ${currentUser.role === 'sede' ? `<button class="btn btn-ghost" style="padding:8px; color:var(--error);" onclick="deleteSector(${i})">Ô£ò</button>` : ''}
    </div>
  `).join('');
}

function deleteSector(idx) {
  const s = sectorsData[idx];
  if (!s) return;
  showModal('Excluir Setor', `Excluir "${s.name}" e suas ${s.congregations.length} congregações?`, async () => {
    if (HAS_FETCH_MODE() && s.id) {
      try { await Api.del('/api/sectors/' + encodeURIComponent(s.id)); }
      catch (e) { return apiErrorToast(e); }
      try { await refreshSectors(); } catch (e) { /* mantém cache atual */ }
    } else {
      sectorsData.splice(idx, 1);
      Storage.saveSectors(sectorsData);
    }
    showToast('Setor excluído', 'success');
    renderSectorsList();
  });
}

// CADASTRO DE CONGREGA├ç├òES (sede)
let editingCongregation = null; // { secId, congId } quando em modo de edição

function renderCongregationRegisterScreen() {
  const u = currentUser;
  if (!u || !['sede', 'tesoureiro_setor'].includes(u.role)) {
    showToast('Somente a Tesouraria Sede ou de Setor cadastra congregações', 'error');
    return navigate('screenAdmin');
  }
  editingCongregation = null;

  const sects = getManageableSectors(u);
  $('congRegSector').innerHTML = '<option value="">Selecione o setor</option>' + sects.map(s =>
    `<option value="${s.id}">${String(s.id).padStart(2,'0')} ÔÇö ${s.name}</option>`
  ).join('');
  // Tesoureiro de setor: trava no próprio setor
  $('congRegSector').disabled = u.role === 'tesoureiro_setor';
  if (u.role === 'tesoureiro_setor') {
    $('congRegSector').value = String(u.sectorId);
  }
  $('congRegSector').onchange = () => renderCongsList();
  $('congRegCode').value = '';
  $('congRegName').value = '';
  $('congRegAddress').value = '';
  if ($('congRegPixType')) $('congRegPixType').value = '';
  if ($('congRegPix')) $('congRegPix').value = '';
  renderCongsList();
}

$('btnSaveCongregation')?.addEventListener('click', async () => {
  const secId = parseInt($('congRegSector').value);
  const code = $('congRegCode').value.trim();
  const name = $('congRegName').value.trim();
  const address = $('congRegAddress').value.trim();
  const pixKey = ($('congRegPix')?.value || '').trim();
  const pixKeyType = ($('congRegPixType')?.value || '').trim();

  if (!secId || !code || !name) return showToast('Preencha setor, código e nome', 'error');

  const sec = sectorsData.find(s => s.id === secId);
  if (!sec) return showToast('Setor não encontrado', 'error');
  const isEditing = !!editingCongregation;
  if (!isEditing && sec.congregations.find(c => c.code === code)) return showToast('Código já existe neste setor', 'error');

  const payload = { code, name, address, pixKey, pixKeyType };
  if (HAS_FETCH_MODE()) {
    try {
      if (isEditing) {
        await Api.put(`/api/sectors/${editingCongregation.secId}/congregations/${editingCongregation.congId}`, payload);
      } else {
        await Api.post(`/api/sectors/${secId}/congregations`, payload);
      }
    } catch (e) { return apiErrorToast(e); }
    try { await refreshSectors(); } catch (e) { /* mantém cache atual */ }
  } else {
    if (isEditing) {
      const target = sectorsData.find(s => s.id === editingCongregation.secId);
      const c = target?.congregations.find(x => x.id === editingCongregation.congId);
      if (c) { c.code = code; c.name = name; c.address = address; c.pixKey = pixKey; c.pixKeyType = pixKeyType; }
    } else {
      const newId = Math.max(...sectorsData.flatMap(s => s.congregations.map(c => c.id)), 0) + 1;
      sec.congregations.push({ id: newId, code, name, address, pixKey, pixKeyType });
    }
    Storage.saveSectors(sectorsData);
  }

  editingCongregation = null;
  $('congRegCode').value = '';
  $('congRegName').value = '';
  $('congRegAddress').value = '';
  if ($('congRegPixType')) $('congRegPixType').value = '';
  if ($('congRegPix')) $('congRegPix').value = '';
  showToast(isEditing ? `Congregação "${name}" atualizada!` : `Congregação "${name}" cadastrada!`, 'success');
  renderCongsList();
});

function editCongregation(secId, congId) {
  const sec = sectorsData.find(s => s.id === secId);
  if (!sec) return;
  const c = sec.congregations.find(x => x.id === congId);
  if (!c) return;
  editingCongregation = { secId, congId };
  $('congRegSector').value = String(secId);
  $('congRegCode').value = c.code;
  $('congRegName').value = c.name;
  $('congRegAddress').value = c.address || '';
  if ($('congRegPixType')) $('congRegPixType').value = c.pixKeyType || '';
  if ($('congRegPix')) $('congRegPix').value = c.pixKey || '';
  showToast(`Editando "${c.name}" ÔÇö ajuste e salve`, 'info');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderCongsList() {
  const list = $('congsList');
  if (!list) return;
  const u = currentUser;
  const secId = parseInt($('congRegSector').value);
  if (!secId) { list.innerHTML = '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:16px;">Selecione um setor</div>'; return; }
  const sec = sectorsData.find(s => s.id === secId);
  if (!sec || !sec.congregations.length) { list.innerHTML = '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:16px;">Nenhuma congregação neste setor</div>'; return; }

  const canEdit = u && (u.role === 'sede' || u.role === 'tesoureiro_setor');
  const canDelete = u && u.role === 'sede';

  list.innerHTML = sec.congregations.map((c) => `
    <div class="list-item">
      <div class="list-item-info">
          <div class="list-item-title" style="font-size:14px;">${r.person?.name || 'ÔÇö'}</div>
        <div class="list-item-sub">${c.address || 'Sem endereço'}</div>
        <div class="list-item-sub">PIX: ${c.pixKey ? `${c.pixKey}${c.pixKeyType ? ' (' + c.pixKeyType + ')' : ''}` : '<span style="color:var(--warning);">não informada</span>'}</div>
      </div>
      ${canEdit ? `<button class="btn btn-ghost" style="padding:8px;" title="Editar" onclick="editCongregation(${sec.id}, ${c.id})">Ô£Ä</button>` : ''}
      ${canDelete ? `<button class="btn btn-ghost" style="padding:8px; color:var(--error);" title="Excluir" onclick="deleteCongregation(${sec.id}, ${c.id})">Ô£ò</button>` : ''}
    </div>
  `).join('');
}

function deleteCongregation(secId, congId) {
  if (currentUser?.role !== 'sede') { showToast('Somente a Tesouraria Sede exclui congregações', 'error'); return; }
  const sec = sectorsData.find(s => s.id === secId);
  if (!sec) return;
  const idx = sec.congregations.findIndex(c => c.id === congId);
  if (idx < 0) return;
  const c = sec.congregations[idx];
  showModal('Excluir Congregação', `Excluir "${c.name}"?`, async () => {
    if (HAS_FETCH_MODE()) {
      try { await Api.del(`/api/sectors/${secId}/congregations/${congId}`); }
      catch (e) { return apiErrorToast(e); }
      try { await refreshSectors(); } catch (e) { /* mantém cache atual */ }
    } else {
      sec.congregations.splice(idx, 1);
      Storage.saveSectors(sectorsData);
    }
    showToast('Congregação excluída', 'success');
    renderCongsList();
  });
}

// ============ PAINEL DE CONTROLE ============
function canViewDashboard(user) {
  return user && ['sede', 'tesoureiro_setor', 'tesoureiro_congregacao'].includes(user.role);
}

function updateDashboardNav() {
  const nav = $('navDashboard');
  if (nav) nav.style.display = canViewDashboard(currentUser) ? 'flex' : 'none';
}

// Visão de dados por instância (escopo do perfil)
function getScopedReceipts() {
  let all = Storage.getReceipts();
  const u = currentUser;
  if (!u) return [];
  if (u.role === 'sede') return all;
  if (u.role === 'tesoureiro_setor') return all.filter(r => r.sectorId === u.sectorId);
  if (u.role === 'tesoureiro_congregacao') {
    return all.filter(r => r.congregationId === u.congregationId);
  }
  if (u.role === 'coletor') {
    return all.filter(r => {
      if (r.createdByEmail) return r.createdByEmail === u.email;
      return r.createdById != null && r.createdById === u.id;
    });
  }
  if (u.role === 'membro') {
    return all.filter(r => r.person?.memberCode && r.person.memberCode === u.memberCode);
  }
  return [];
}

// Recibos pendentes (dízimo/oferta de membro aguardando confirmação) não entram nos totais.
function isPendingReceipt(r) { return r && r.status === 'pendente'; }
// Lista de recibos que devem entrar nos totais (exclui pendentes).
function confirmedOnly(list) { return (list || []).filter(r => !isPendingReceipt(r)); }

// Despesas com o mesmo escopo de visão dos recebimentos
function getScopedExpenses() {
  let all = Storage.getExpenses();
  const u = currentUser;
  if (!u) return [];
  if (u.role === 'sede') return all;
  if (u.role === 'tesoureiro_setor') return all.filter(e => e.sectorId === u.sectorId);
  if (u.role === 'tesoureiro_congregacao') return all.filter(e => e.congregationId === u.congregationId);
  return [];
}

// ============ RESUMO DO DIA (TEMPO REAL) ============
let dayPanelTimer = null;

function startDayPanelAutoRefresh() {
  stopDayPanelAutoRefresh();
  dayPanelTimer = setInterval(() => {
    const dash = $('screenDashboard');
    if (dash && dash.classList.contains('active')) renderDayPanel();
  }, 5000);
}

function stopDayPanelAutoRefresh() {
  if (dayPanelTimer) { clearInterval(dayPanelTimer); dayPanelTimer = null; }
}

function renderDayPanel() {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = new Date(); end.setHours(23, 59, 59, 999);
  const list = confirmedOnly(getScopedReceipts()).filter(r => {
    const t = new Date(r.date).getTime();
    return t >= start.getTime() && t <= end.getTime();
  });

  const total = list.reduce((s, r) => s + r.value, 0);
  const diz = list.filter(r => (r.type || '').startsWith('Dízimo')).reduce((s, r) => s + r.value, 0);
  const ofe = list.filter(r => (r.type || '').startsWith('Oferta')).reduce((s, r) => s + r.value, 0);

  $('dayTotal').textContent = fmtMoney(total);
  $('dayCount').textContent = list.length;
  $('dayDizimo').textContent = fmtMoney(diz);
  $('dayOferta').textContent = fmtMoney(ofe);

  // Despesas do dia (apenas para quem tem visibilidade de despesas)
  const showExp = canViewExpenses(currentUser);
  document.querySelectorAll('.day-expense-item').forEach(el => { el.style.display = showExp ? 'block' : 'none'; });
  if (showExp) {
    const expTotal = countableExpenses(getScopedExpenses()).filter(e => {
      const t = new Date(e.date).getTime();
      return t >= start.getTime() && t <= end.getTime();
    }).reduce((s, e) => s + e.value, 0);
    $('dayExpense').textContent = fmtMoney(expTotal);
    $('dayBalance').textContent = fmtMoney(total - expTotal);
  }

  $('dayUpdated').textContent = 'Atualizado às ' + new Date().toLocaleTimeString('pt-BR');

  const recent = list.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  $('dayLastList').innerHTML = recent.length
    ? recent.map(r => `
      <div class="list-item" style="padding:8px 0;">
        <div class="list-item-info">
          <div class="list-item-title" style="font-size:14px;">${r.person?.name || 'ÔÇö'}</div>
          <div class="list-item-sub">${r.type} ⬢ ${fmtTime(new Date(r.date))}</div>
        </div>
        <span class="list-item-badge">${fmtMoney(r.value)}</span>
      </div>`).join('')
    : '<div style="color:var(--text-muted); font-size:13px; text-align:center; padding:8px;">Nenhum lançamento hoje ainda</div>';
}

// ============ FECHAMENTO SEMANAL (Segunda a Domingo) ============
let weekOffset = 0;

// Retorna a segunda-feira da semana da data informada, às 00:00
function startOfWeekMonday(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const day = x.getDay(); // 0=Dom ... 6=Sáb
  const diff = (day === 0) ? -6 : (1 - day); // recua até segunda
  x.setDate(x.getDate() + diff);
  return x;
}

// Número da semana anual no padrão ISO 8601 (segunda a domingo).
// Ex.: 2026-11-09 -> { week: 46, year: 2026, label: 'Semana 46/2026' }
function isoWeekInfo(date) {
  const d = new Date(date);
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((t - yearStart) / 86400000) + 1) / 7);
  const year = t.getUTCFullYear();
  return { week, year, label: `Semana ${week}/${year}` };
}

// Rótulo padrão usado em todo o app: "Semana 46/2026 ⬢ 09/11/2026 a 15/11/2026"
function weekRangeLabel(start, end) {
  return `${new Date(start).toLocaleDateString('pt-BR')} a ${new Date(end).toLocaleDateString('pt-BR')}`;
}
function weekLabelWithNumber(start, end) {
  return `${isoWeekInfo(start).label} ⬢ ${weekRangeLabel(start, end)}`;
}

function getWeekRange() {
  const base = new Date();
  base.setDate(base.getDate() + weekOffset * 7);
  const start = startOfWeekMonday(base);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function shiftWeek(n) { weekOffset += n; renderWeeklyClose(); }
function goCurrentWeek() { weekOffset = 0; renderWeeklyClose(); }

function renderWeeklyClose() {
  renderWeeklyCloseRaw();
  if (!HAS_FETCH_MODE() || !canViewWeekly(currentUser)) return;
  const wk = weekKeyFromAny(displayedWeekStart());
  if (wkRefreshInFlight === wk) return;
  wkRefreshInFlight = wk;
  (async () => {
    try {
      await refreshWeekClosures(displayedWeekStart());
      await refreshAlerts();
      await refreshPrestacoes(displayedWeekStart());
    } catch (e) { /* falha de fundo: mantém o cache atual */ }
    wkRefreshInFlight = null;
    if (canViewWeekly(currentUser)) renderWeeklyCloseRaw();
  })();
}
let wkRefreshInFlight = null;

function renderWeeklyCloseRaw() {
  if (!canViewWeekly(currentUser)) { showToast('Acesso restrito', 'error'); return navigate('screenNewReceipt'); }

  const { start, end } = getWeekRange();
  $('weekLabel').textContent = weekLabelWithNumber(start, end);

  const inRange = (d) => { const t = new Date(d).getTime(); return t >= start.getTime() && t <= end.getTime(); };
  const receipts = confirmedOnly(getScopedReceipts()).filter(r => inRange(r.date));
  const expenses = getScopedExpenses().filter(e => inRange(e.date));

  const income = receipts.reduce((s, r) => s + r.value, 0);
  const expenseTotal = countableExpenses(expenses).reduce((s, e) => s + e.value, 0);

  $('wkIncome').textContent = fmtMoney(income);
  $('wkCount').textContent = receipts.length;
  $('wkTotalIncome').textContent = fmtMoney(income);
  $('wkTotalExpense').textContent = fmtMoney(expenseTotal);
  $('wkBalance').textContent = fmtMoney(income - expenseTotal);
  $('wkExpCount').textContent = countableExpenses(expenses).length;

  const byType = receipts.reduce((acc, r) => { acc[r.type] = (acc[r.type] || 0) + r.value; return acc; }, {});
  $('wkByType').innerHTML = Object.keys(byType).length
    ? Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([t, v]) => `
        <div class="list-item">
          <div class="list-item-info"><div class="list-item-title">${t}</div></div>
          <span class="list-item-badge" style="background:var(--primary); color:white;">${fmtMoney(v)}</span>
        </div>`).join('')
    : '<div style="color:var(--text-muted); font-size:13px; text-align:center; padding:8px;">Sem receitas no período</div>';

  renderExpenseList(expenses);
  fillExpenseCongSelect();

  if (!$('expDate').value) $('expDate').value = new Date().toISOString().slice(0, 10);

  renderWeeklyClosurePanel();
  refreshWeekAlertBanner();
  renderPrestacaoPanel();
  loadWeeklyOverview();
}

// Select de congregação do lançamento de despesa, respeitando o escopo
function fillExpenseCongSelect() {
  const sel = $('expCong');
  const group = $('expCongGroup');
  if (!sel) return;

  if (currentUser.role === 'tesoureiro_congregacao' || currentUser.role === 'coletor') {
    // Travado na própria congregação
    const sec = sectorsData.find(s => s.id === currentUser.sectorId);
    const cong = sec?.congregations.find(c => c.id === currentUser.congregationId);
    sel.innerHTML = cong ? `<option value="${currentUser.sectorId}|${currentUser.congregationId}">${cong.code} ÔÇö ${cong.name}</option>` : '';
    sel.disabled = true;
    group.style.display = 'block';
    return;
  }

  // sede (todos) ou tesoureiro de setor (apenas o seu setor)
  const allowed = currentUser.role === 'sede'
    ? sectorsData
    : sectorsData.filter(s => s.id === currentUser.sectorId);
  const opts = [];
  allowed.forEach(s => s.congregations.forEach(c => {
    opts.push(`<option value="${s.id}|${c.id}">Setor ${String(s.id).padStart(2,'0')} ÔÇó ${c.code} ÔÇö ${c.name}</option>`);
  }));
  sel.innerHTML = opts.join('');
  sel.disabled = false;
  group.style.display = 'block';

  // Pré-seleciona a congregação já escolhida no fluxo de coleta, se aplicável
  if (selectedCongregation && selectedSector) {
    sel.value = `${selectedSector.id}|${selectedCongregation.id}`;
  }
}

// ---- Comprovante de despesa (imagem/PDF) ----
let currentComprovante = null;
const COMPROVANTE_MAX_BYTES = 2 * 1024 * 1024;

function dataURLtoBlob(dataUrl) {
  const parts = String(dataUrl).split(',');
  const mimeMatch = parts[0].match(/data:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const bin = atob(parts[1] || '');
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

function receiptProofBtn(r) {
  if (!r || !r.comprovante) return '';
  return `<button class="btn btn-ghost" style="padding:2px 8px; font-size:11px; color:var(--primary);" onclick="viewReceiptProof('${r.id}')">📎 Comprovante</button>`;
}
function receiptProofBadge(r) {
  if (!r) return '';
  if (r.comprovante) return '<span style="font-size:11px; color:var(--primary); font-weight:600;">📎 comprovante</span>';
  if (r.proofPending) return '<span style="font-size:11px; color:var(--warning,#b45309); font-weight:600;">⏳ comprovante pendente</span>';
  if (r.payment === 'pix' || r.payment === 'cartao') return '<span style="font-size:11px; color:var(--error); font-weight:600;">sem comprovante</span>';
  return '';
}

async function attachReceiptProof(id) {
  try {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.capture = 'environment';
    input.onchange = async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        const proof = await readReceiptProofFile(file);
        const out = await Api.put('/api/receipts/' + encodeURIComponent(id), { comprovante: { name: proof.name, type: proof.type, size: proof.size, data: proof.data }, proofPending: false });
        const saved = mapReceipt ? mapReceipt(out.receipt) : out.receipt;
        const arr = Storage.getReceipts();
        const i = arr.findIndex(r => String(r.id) === String(id));
        if (i >= 0) arr[i] = { ...arr[i], ...saved }; else arr.push(saved);
        Storage.set('adm_receipts', arr);
        showToast('Comprovante anexado com sucesso.', 'success');
        if (typeof renderConsultasResults === 'function') { try { await refreshConsultas(); } catch(_){} }
        if ($('screenDashboard')?.classList.contains('active')) renderDashboard();
        if ($('screenDay')?.classList.contains('active')) renderDayMovement();
      } catch (e) { console.error('[attachReceiptProof]', e); showToast(e.message || 'Falha ao anexar comprovante', 'error'); }
    };
    input.click();
  } catch (e) { showToast(e.message || 'Falha ao abrir seletor de arquivo', 'error'); }
}

async function viewReceiptProof(id) {
  let rec = (Storage.getReceipts() || []).find(r => String(r.id) === String(id));
  if (rec && rec.comprovante && !rec.comprovante.data && HAS_FETCH_MODE()) {
    try {
      const out = await Api.get('/api/receipts/' + encodeURIComponent(id));
      if (out && out.receipt) {
        rec = mapReceipt ? mapReceipt(out.receipt) : out.receipt;
        // update cache
        const arr = Storage.getReceipts();
        const i = arr.findIndex(r => String(r.id) === String(id));
        if (i >= 0) { arr[i] = { ...arr[i], ...rec }; Storage.set('adm_receipts', arr); }
      }
    } catch (_) {}
  } else if ((!rec || !rec.comprovante || !rec.comprovante.data) && HAS_FETCH_MODE()) {
    try {
      const out = await Api.get('/api/receipts/' + encodeURIComponent(id));
      if (out && out.receipt) rec = mapReceipt ? mapReceipt(out.receipt) : out.receipt;
    } catch (_) {}
  }
  const proof = rec && rec.comprovante;
  if (!proof || !proof.data) return showToast('Comprovante não encontrado', 'warning');
  try {
    const blob = dataURLtoBlob(proof.data);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) {
    console.error('[receipt-proof] open', e);
    showToast('Não foi possível abrir o comprovante', 'error');
  }
}

async function viewComprovante(id) {
  let exp = Storage.getExpenses().find(e => String(e.id) === String(id));
  if (exp && exp.comprovante && !exp.comprovante.data && HAS_FETCH_MODE()) {
    try {
      const out = await Api.get('/api/expenses/' + encodeURIComponent(id));
      exp = mapExpense(out.expense);
    } catch (e) { return apiErrorToast(e); }
  }
  if (!exp || !exp.comprovante || !exp.comprovante.data) return showToast('Comprovante não encontrado', 'warning');
  try {
    const blob = dataURLtoBlob(exp.comprovante.data);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) {
    showToast('Não foi possível abrir o comprovante', 'error');
  }
}

function resetComprovante() {
  currentComprovante = null;
  const input = $('expComprovante');
  if (input) input.value = '';
  const box = $('expComprovantePreview');
  if (box) box.innerHTML = '';
}

function updateComprovantePreview() {
  const box = $('expComprovantePreview');
  if (!box) return;
  if (!currentComprovante) { box.innerHTML = ''; return; }
  const isImg = currentComprovante.type.startsWith('image/');
  const kb = Math.max(1, Math.round(currentComprovante.size / 1024));
  box.innerHTML = `<div style="display:flex; align-items:center; gap:10px; font-size:12px;">
    ${isImg ? `<img src="${currentComprovante.data}" style="width:48px; height:48px; object-fit:cover; border-radius:6px; border:1px solid #eee;">` : `<div style="width:48px; height:48px; display:flex; align-items:center; justify-content:center; background:#f5f5f5; border-radius:6px; font-weight:700;">PDF</div>`}
    <div><div style="font-weight:600;">${currentComprovante.name}</div><div style="color:var(--text-muted);">${kb} KB</div></div>
    <button class="btn btn-ghost" style="margin-left:auto; padding:6px 10px;" onclick="resetComprovante()">Remover</button>
  </div>`;
}

function compressImage(file, cb) {
  const reader = new FileReader();
  reader.onload = () => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1280;
      let width = img.width, height = img.height;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      cb(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => cb(null);
    img.src = reader.result;
  };
  reader.onerror = () => cb(null);
  reader.readAsDataURL(file);
}

function handleComprovanteFile(file) {
  if (!file) { currentComprovante = null; updateComprovantePreview(); return; }
  const okType = file.type.startsWith('image/') || file.type === 'application/pdf';
  if (!okType) { resetComprovante(); return showToast('Envie uma imagem ou PDF como comprovante', 'error'); }
  if (file.size > COMPROVANTE_MAX_BYTES) { resetComprovante(); return showToast('Comprovante acima de 2 MB', 'error'); }

  if (file.type === 'application/pdf') {
    const reader = new FileReader();
    reader.onload = () => {
      currentComprovante = { name: file.name, type: file.type, size: file.size, data: reader.result };
      updateComprovantePreview();
    };
    reader.onerror = () => { resetComprovante(); showToast('Falha ao ler o comprovante', 'error'); };
    reader.readAsDataURL(file);
  } else {
    compressImage(file, (dataUrl) => {
      if (!dataUrl) { resetComprovante(); return showToast('Falha ao processar a imagem', 'error'); }
      currentComprovante = { name: file.name, type: 'image/jpeg', size: Math.round(dataUrl.length * 0.75), data: dataUrl };
      updateComprovantePreview();
    });
  }
}

function renderExpenseList(expenses) {
  const el = $('expList');
  if (!expenses.length) {
    el.innerHTML = '<div style="color:var(--text-muted); font-size:13px; text-align:center; padding:8px;">Nenhuma despesa no período</div>';
    return;
  }
  const reviewer = canReviewExpenses(currentUser);
  const isCong = currentUser?.role === 'tesoureiro_congregacao';
  el.innerHTML = expenses.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).map(e => {
    const sec = sectorsData.find(s => s.id === e.sectorId);
    const cong = sec?.congregations.find(c => c.id === e.congregationId);
    const local = cong ? `${String(sec.id).padStart(2,'0')}/${cong.code}` : (sec ? `Setor ${String(sec.id).padStart(2,'0')}` : '');
    const state = expenseReviewState(e);
    const canceled = state === 'voided';
    const needsReview = state === 'pending' || state === 'flagged' || state === 'rejected';
    let reviewActions = '';
    if (reviewer && needsReview) {
      reviewActions = `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:6px;">
        <button class="btn btn-primary" style="padding:4px 10px; font-size:11px;" onclick="reviewExpenseItem('${e.id}','approve')">Aprovar</button>
        <button class="btn btn-outline" style="padding:4px 10px; font-size:11px; color:var(--error);" onclick="reviewExpenseItem('${e.id}','reject')">Rejeitar</button>
      </div>`;
    } else if (isCong && needsReview) {
      reviewActions = `<div style="margin-top:6px; font-size:11px; color:var(--accent-dark); font-weight:600;">Aguardando aprova├º├úo do setor ÔÇö voc├¬ n├úo pode aprovar as pr├│prias contas.</div>`;
    }
    const note = e.reviewNote ? `<div class="list-item-sub" style="color:var(--text-muted);"><strong>${canceled ? 'Motivo do cancelamento:' : 'Obs. do setor:'}</strong> ${esc(e.reviewNote)}</div>` : '';
    const cancelButton = canceled
      ? '<span style="font-size:11px; color:var(--text-muted); white-space:nowrap;">Registro mantido</span>'
      : `<button class="btn btn-ghost" style="padding:6px 10px; font-size:12px; color:var(--error);" onclick="cancelExpenseItem('${e.id}')">Cancelar</button>`;
    return `
      <div class="list-item" style="align-items:flex-start;">
        <div class="list-item-info">
          <div class="list-item-title">${e.category} ${expenseReviewBadge(e)}</div>
          <div class="list-item-sub">${e.description ? e.description + ' ⬢ ' : ''}${paymentLabel(expensePayment(e))} ⬢ ${fmtDate(new Date(e.date))}${local ? ' ⬢ ' + local : ''}</div>
          ${note}
          ${e.comprovante ? `<button class="btn btn-ghost" style="padding:2px 8px; font-size:11px; color:var(--primary);" onclick="viewComprovante('${e.id}')">­ƒôÄ Comprovante</button>` : ''}
          ${reviewActions}
        </div>
        <span class="list-item-badge" style="background:${canceled ? '#9ca3af' : 'var(--error)'}; color:white;">${fmtMoney(e.value)}</span>
        ${cancelButton}
      </div>`;
  }).join('');
}

// Lançar despesa
$('btnAddExpense')?.addEventListener('click', async () => {
  const value = parseFloat(($('expValue').value || '').replace(',', '.'));
  const category = $('expCategory').value;
  const description = $('expDesc').value.trim();
  const dateVal = $('expDate').value || new Date().toISOString().slice(0, 10);

  if (!value || value <= 0) return showToast('Informe um valor válido para a despesa', 'error');

  // "Outros" exige discriminação do tipo da despesa
  if (category === 'Outros' && !description) {
    return showToast('Para "Outros", discrimine o tipo da despesa (obrigatório)', 'error');
  }

  // Comprovante é obrigatório para toda despesa
  if (!currentComprovante) {
    return showToast('Anexe o comprovante da despesa (imagem ou PDF)', 'error');
  }

  let sectorId = currentUser.sectorId || null;
  let congregationId = currentUser.congregationId || null;
  if (currentUser.role === 'sede' || currentUser.role === 'tesoureiro_setor') {
    const parts = ($('expCong').value || '').split('|');
    sectorId = parseInt(parts[0]) || null;
    congregationId = parseInt(parts[1]) || null;
    if (!congregationId) return showToast('Selecione a congregação', 'error');
  }

  // Regra: n?o permitir lan?amento em movimento fechado (dia/semana)
  const expDate = new Date(dateVal + 'T12:00:00');
  await refreshWeekClosures(expDate).catch(()=>{});
  if (!assertMovementOpenForEntry(sectorId, congregationId, expDate, 'despesa')) return;

  // Confirmação antes de salvar (evita retrabalho/reabertura)
  const _sec = (sectorsData||[]).find(s => String(s.id) === String(sectorId));
  const _cong = _sec ? (_sec.congregations||[]).find(c => String(c.id) === String(congregationId)) : null;
  const _dest = _cong ? (_cong.code + ' - ' + _cong.name) : (_sec ? _sec.name : 'ÔÇö');
  const _ok = await confirmModalHtml('Confirmar lançamento de despesa', `
    <div style="text-align:left; font-size:13px; line-height:1.55;">
      <p style="margin:0 0 10px; color:var(--text-muted);">Confira os dados antes de salvar. Isso evita lançamento errado e retrabalho.</p>
      <div style="display:grid; gap:8px;">
        <div style="display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid #eee;"><span>Tipo/Categoria</span><strong>${esc(category)}</strong></div>
        <div style="display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid #eee;"><span>Valor</span><strong style="color:var(--primary);">${fmtMoney(value)}</strong></div>
        <div style="display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid #eee;"><span>Data</span><strong>${fmtDate(expDate)}</strong></div>
        <div style="display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid #eee;"><span>Congregação/Setor</span><strong>${esc(_dest)}</strong></div>
        ${description ? `<div style="display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid #eee;"><span>Descrição</span><strong>${esc(description)}</strong></div>` : ''}
      </div>
    </div>`, { confirmLabel: 'Confirmar lançamento', confirmClass: 'btn-primary' });
  if (!_ok) return;

  let exp;
  let queued = false;
  // Congregação lança como pendente; setor/sede já lançam aprovado.
  const createdByReviewer = canReviewExpenses(currentUser);
  const localReview = createdByReviewer
    ? { status: 'approved', reviewStatus: 'approved' }
    : { status: 'pending', reviewStatus: 'pending' };
  const expPayload = {
    date: new Date(dateVal + 'T12:00:00').toISOString(),
    category, description, value,
    payment: $('expPayment')?.value || 'dinheiro',
    sectorId, congregationId,
    comprovante: currentComprovante,
  };
  if (HAS_FETCH_MODE() && isOnline()) {
    try {
      const out = await Api.post('/api/expenses', expPayload);
      exp = mapExpense(out.expense);
    } catch (e) {
      if (!e || !e.status) { queued = true; } else { return apiErrorToast(e); }
    }
  } else if (HAS_FETCH_MODE()) {
    queued = true;
  }
  if (queued) {
    exp = {
      id: SyncQueue.add({ kind: 'expense', payload: expPayload }),
      date: expPayload.date,
      category, description, value,
      payment: expPayload.payment,
      sectorId, congregationId,
      comprovante: currentComprovante,
      pending: true,
      ...localReview,
      createdBy: currentUser.name,
      createdAt: new Date().toISOString(),
    };
  } else if (!exp) {
    exp = {
      id: String(Date.now()) + Math.random().toString(36).slice(2, 6),
      date: new Date(dateVal + 'T12:00:00').toISOString(),
      category, description, value,
      payment: $('expPayment')?.value || 'dinheiro',
      sectorId, congregationId,
      comprovante: currentComprovante,
      ...localReview,
      createdBy: currentUser.name,
      createdAt: new Date().toISOString(),
    };
  }
  Storage.saveExpense(exp);

  $('expValue').value = '';
  $('expDesc').value = '';
  if ($('expPayment')) $('expPayment').value = 'dinheiro';
  resetComprovante();
  showToast(queued ? 'Sem internet ÔÇö despesa salva no aparelho e ser├í enviada depois' : 'Despesa lan├ºada!', queued ? 'warning' : 'success');

  // Verifica limite de 40% da semana para a congregação da despesa
  const sums = weekSumsFor(scopeCong(sectorId, congregationId), weekStartDate(exp.date));
  if (sums.exceeded) {
    registerExcessAlert('congregacao', sectorId, congregationId, weekStartDate(exp.date), sums, '');
    showToast(`Atenção: despesas em ${Math.round(sums.ratio*100)}% das receitas (limite 40%). Alerta enviado ao admin sede.`, 'warning');
  }
  renderWeeklyClose();
});

// Anexo de comprovante da despesa
$('expComprovante')?.addEventListener('change', (e) => {
  handleComprovanteFile(e.target.files && e.target.files[0]);
});

function cancelExpenseItem(id) {
  const exp = Storage.getExpenses().find(e => String(e.id) === String(id));
  if (!exp) return;
  if (isCanceledExpense(exp)) return showToast('Esta despesa já está cancelada', 'warning');
  showModal('Cancelar Despesa', `Cancelar despesa "${exp.category}" de ${fmtMoney(exp.value)}? O lançamento será mantido como CANCELADO para auditoria.`, async () => {
    let note = '';
    try { note = window.prompt('Motivo do cancelamento (opcional):') || ''; } catch (e) { note = ''; }
    if (HAS_FETCH_MODE()) {
      try {
        const out = await Api.post('/api/expenses/' + encodeURIComponent(id) + '/cancel', { note: note || null });
        const mapped = mapExpense(out.expense);
        const arr = Storage.getExpenses().filter(x => String(x.id) !== String(mapped.id));
        arr.push(mapped);
        Storage.set('adm_expenses', arr);
      } catch (e) {
        return apiErrorToast(e);
      }
    } else {
      Storage.cancelExpense(id, note);
    }
    showToast('Despesa cancelada e mantida para auditoria', 'success');
    renderWeeklyClose();
    if ($('screenFinanceControl')?.classList.contains('active')) renderFinanceControl();
    if ($('screenDashboard')?.classList.contains('active')) renderDashboard();
  });
}

// Aprovação/rejeição da despesa pelo setor (ou sede). A congregação nunca aprova
// as próprias contas: apenas o setor responsável libera o fechamento da semana.
async function reviewExpenseItem(id, action) {
  if (!id) return;
  if (!canReviewExpenses(currentUser)) {
    return showToast('Apenas o tesoureiro de setor ou a sede aprovam despesas', 'error');
  }
  let note = '';
  if (action === 'reject' || action === 'flag') {
    note = promptJustification(action === 'reject' ? 'Motivo da rejeição da despesa:' : 'Motivo do sinal:');
    if (!note) return showToast('Informe o motivo', 'error');
  }
  const stateMap = { approve: 'approved', reject: 'rejected', flag: 'flagged', pending: 'pending' };
  const nextReview = stateMap[action] || 'approved';
  if (HAS_FETCH_MODE()) {
    try {
      const out = await Api.put('/api/expenses/' + encodeURIComponent(id) + '/review', { action, note: note || null });
      const mapped = mapExpense(out.expense);
      const arr = Storage.getExpenses().filter(x => String(x.id) !== String(mapped.id));
      arr.push(mapped);
      Storage.set('adm_expenses', arr);
    } catch (e) { return apiErrorToast(e); }
  } else {
    const arr = Storage.getExpenses().map(x => String(x.id) === String(id)
      ? {
          ...x,
          status: action === 'approve' ? 'approved' : (action === 'reject' ? 'rejected' : x.status),
          reviewStatus: nextReview,
          reviewNote: note || '',
        }
      : x);
    Storage.set('adm_expenses', arr);
  }
  showToast(action === 'approve' ? 'Despesa aprovada' : 'Despesa atualizada', 'success');
  if ($('screenWeeklyClose')?.classList.contains('active')) renderWeeklyClose();
  if ($('screenFinanceControl')?.classList.contains('active')) renderFinanceControl();
  if ($('screenDashboard')?.classList.contains('active')) renderDashboard();
}
window.reviewExpenseItem = reviewExpenseItem;

// Exportar fechamento semanal em Excel
function exportWeeklyExcel() {
  if (typeof XLSX === 'undefined') return showToast('Biblioteca Excel não carregada', 'error');
  const { start, end } = getWeekRange();
  const inRange = (d) => { const t = new Date(d).getTime(); return t >= start.getTime() && t <= end.getTime(); };
  const receipts = confirmedOnly(getScopedReceipts()).filter(r => inRange(r.date));
  const expenses = getScopedExpenses().filter(e => inRange(e.date));
  const income = receipts.reduce((s, r) => s + r.value, 0);
  const expenseTotal = countableExpenses(expenses).reduce((s, e) => s + e.value, 0);
  const periodStr = `${start.toLocaleDateString('pt-BR')} a ${end.toLocaleDateString('pt-BR')}`;

  const wb = XLSX.utils.book_new();

  // Receitas
  const recHeader = ['Nº Recibo', 'Data', 'Hora', 'Pessoa', 'Tipo', 'Valor (R$)', 'Setor', 'Congregação'];
  const recRows = receipts.map(r => {
    const s = sectorsData.find(x => x.id === r.sectorId);
    const c = s?.congregations.find(x => x.id === r.congregationId);
    return [r.number, fmtDate(new Date(r.date)), fmtTime(new Date(r.date)), r.person?.name || '', r.type, r.value,
      s ? `${String(s.id).padStart(2,'0')} - ${s.name}` : '', c ? `${c.code} - ${c.name}` : ''];
  });
  const wsRec = XLSX.utils.aoa_to_sheet([recHeader, ...recRows]);
  wsRec['!cols'] = [{wch:12},{wch:12},{wch:8},{wch:28},{wch:22},{wch:12},{wch:20},{wch:22}];
  XLSX.utils.book_append_sheet(wb, wsRec, 'Receitas');

  // Despesas
  const expHeader = ['Data', 'Categoria', 'Descrição', 'Setor', 'Congregação', 'Valor (R$)', 'Situação'];
  const expRows = expenses.map(e => {
    const s = sectorsData.find(x => x.id === e.sectorId);
    const c = s?.congregations.find(x => x.id === e.congregationId);
    return [fmtDate(new Date(e.date)), e.category, e.description || '',
      s ? `${String(s.id).padStart(2,'0')} - ${s.name}` : '', c ? `${c.code} - ${c.name}` : '', e.value,
      isCanceledExpense(e) ? 'Cancelada' : expenseReviewState(e)];
  });
  const wsExp = XLSX.utils.aoa_to_sheet([expHeader, ...expRows]);
  wsExp['!cols'] = [{wch:12},{wch:14},{wch:30},{wch:20},{wch:22},{wch:12},{wch:14}];
  XLSX.utils.book_append_sheet(wb, wsExp, 'Despesas');

  // Resumo
  const byType = receipts.reduce((acc, r) => { acc[r.type] = (acc[r.type] || 0) + r.value; return acc; }, {});
  const byCat = countableExpenses(expenses).reduce((acc, e) => { acc[e.category] = (acc[e.category] || 0) + e.value; return acc; }, {});
  const ratio = income > 0 ? expenseTotal / income : (expenseTotal > 0 ? 1 : 0);
  const exceeded = expenseTotal > income * EXPENSE_LIMIT_RATIO;
  const resRows = [
    ['FECHAMENTO SEMANAL'],
    ['Período:', periodStr],
    ['Responsável:', currentUser?.name || ''],
    ['Gerado em:', fmtDate() + ' ' + fmtTime()],
    [],
    ['RECEITAS POR TIPO', 'Valor (R$)'],
    ...Object.entries(byType).map(([t, v]) => [t, v]),
    ['TOTAL RECEITAS', income],
    ['Ôå│ D├¡zimos/ofertas de casa (membros)', receipts.filter(r => r.source === 'membro').reduce((s,r)=>s+r.value,0)],
    [],
    ['DESPESAS POR CATEGORIA', 'Valor (R$)'],
    ...Object.entries(byCat).map(([c, v]) => [c, v]),
    ['TOTAL DESPESAS', expenseTotal],
    [],
    ['SALDO (Receitas - Despesas)', income - expenseTotal],
    [],
    ['CONTROLE DO LIMITE DE DESPESAS', ''],
    ['Limite permitido (40% das receitas)', income * EXPENSE_LIMIT_RATIO],
    ['% Despesas / Receitas', `${Math.round(ratio * 100)}%`],
    ['Situação', expenseTotal > income * EXPENSE_LIMIT_RATIO ? 'EXCEDIDO' : 'Dentro do limite'],
    ['Justificativa do excedente', currentWeekJustification() || (expenseTotal > income * EXPENSE_LIMIT_RATIO ? '(n├úo informada)' : 'ÔÇö')]
  ];
  const wsRes = XLSX.utils.aoa_to_sheet(resRows);
  wsRes['!cols'] = [{wch:30},{wch:16}];
  XLSX.utils.book_append_sheet(wb, wsRes, 'Resumo');

  XLSX.writeFile(wb, `Fechamento_Semanal_${start.toISOString().slice(0,10)}.xlsx`);
  showToast('Fechamento semanal exportado!', 'success');
}

// Imprimir / PDF do fechamento semanal
function printWeekly() {
  const { start, end } = getWeekRange();
  const inRange = (d) => { const t = new Date(d).getTime(); return t >= start.getTime() && t <= end.getTime(); };
  const receipts = confirmedOnly(getScopedReceipts()).filter(r => inRange(r.date));
  const expenses = getScopedExpenses().filter(e => inRange(e.date));
  const income = receipts.reduce((s, r) => s + r.value, 0);
  const expenseTotal = countableExpenses(expenses).reduce((s, e) => s + e.value, 0);
  const byType = receipts.reduce((acc, r) => { acc[r.type] = (acc[r.type] || 0) + r.value; return acc; }, {});

  const w = window.open('', '_blank');
  w.document.write(`
    <html><head><title>Fechamento Semanal</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 24px; color: #1A1A1A; }
      h1 { color: #1B3A5C; font-size: 20px; }
      h2 { color: #1B3A5C; font-size: 15px; margin-top: 20px; }
      .meta { color: #666; font-size: 13px; margin-bottom: 16px; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
      th { background: #1B3A5C; color: white; padding: 8px; text-align: left; }
      td { border-bottom: 1px solid #ddd; padding: 6px 8px; }
      .right { text-align: right; }
      .total { font-size: 15px; font-weight: bold; }
      .bal { font-size: 16px; font-weight: bold; color: #2E7D32; }
    </style></head><body>
    <h1>ASSEMBLEIA DE DEUS MISS├òES ÔÇö Fechamento Semanal</h1>
    <div class="meta">
      Período (Seg a Dom): ${start.toLocaleDateString('pt-BR')} a ${end.toLocaleDateString('pt-BR')} ⬢
      Gerado em: ${fmtDate()} ${fmtTime()} ⬢ Responsável: ${currentUser?.name || ''}
    </div>

    <h2>Receitas por Tipo</h2>
    <table>
      <thead><tr><th>Tipo</th><th class="right">Valor</th></tr></thead>
      <tbody>
        ${Object.entries(byType).map(([t, v]) => `<tr><td>${t}</td><td class="right">${fmtMoney(v)}</td></tr>`).join('') || '<tr><td colspan="2">Sem receitas</td></tr>'}
      </tbody>
    </table>
    <div class="total">TOTAL RECEITAS: ${fmtMoney(income)} <span style="font-weight:400; color:#666;">(${receipts.length} recebimentos)</span></div>

    <h2>Despesas</h2>
    <table>
      <thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th>Situação</th><th class="right">Valor</th></tr></thead>
      <tbody>
        ${expenses.map(e => `<tr><td>${fmtDate(new Date(e.date))}</td><td>${e.category}</td><td>${e.description || ''}</td><td>${isCanceledExpense(e) ? 'Cancelada' : expenseReviewState(e)}</td><td class="right">${fmtMoney(e.value)}</td></tr>`).join('') || '<tr><td colspan="5">Sem despesas</td></tr>'}
      </tbody>
    </table>
    <div class="total">TOTAL DESPESAS: ${fmtMoney(expenseTotal)}</div>

    <h2>Resultado</h2>
    <div class="bal">SALDO: ${fmtMoney(income - expenseTotal)}</div>
    <h2>Controle do Limite de Despesas (40%)</h2>
    <table>
      <tbody>
        <tr><td>Limite permitido (40% das receitas)</td><td class="right">${fmtMoney(income * EXPENSE_LIMIT_RATIO)}</td></tr>
        <tr><td>% Despesas / Receitas</td><td class="right">${income > 0 ? Math.round((expenseTotal / income) * 100) : (expenseTotal > 0 ? 100 : 0)}%</td></tr>
        <tr><td><strong>Situação</strong></td><td class="right" style="color:${expenseTotal > income * EXPENSE_LIMIT_RATIO ? '#C62828' : '#2E7D32'}; font-weight:bold;">${expenseTotal > income * EXPENSE_LIMIT_RATIO ? 'EXCEDIDO' : 'Dentro do limite'}</td></tr>
        <tr><td>Justificativa do excedente</td><td class="right">${currentWeekJustification() || (expenseTotal > income * EXPENSE_LIMIT_RATIO ? '(n├úo informada)' : 'ÔÇö')}</td></tr>
      </tbody>
    </table>
    <script>setTimeout(()=>window.print(),300)<\/script>
    </body></html>
  `);
  w.document.close();
}


function renderDashboard() {
  if (!canViewDashboard(currentUser)) {
    showToast('Acesso restrito ao painel', 'error');
    return navigate(currentUser?.role === 'coletor' ? 'screenDay' : 'screenModule');
  }

  // Popula filtros de setor/congregação conforme o escopo do perfil.
  // Coletor e tesoureiro de congrega├º├úo: SEM vis├úo de setor ÔÇö s├│ a pr├│pria congrega├º├úo.
  const u = currentUser;
  const secGroup = $('dashSectorGroup');
  const congGroup = $('dashCongGroup');
  const secSel = $('dashSector');
  const congSel = $('dashCong');
  const lockedCong = u.role === 'coletor' || u.role === 'tesoureiro_congregacao';

  secGroup.style.display = lockedCong ? 'none' : 'block';
  congGroup.style.display = 'block';

  if (lockedCong) {
    const sec = sectorsData.find(s => s.id === u.sectorId);
    const cong = sec?.congregations.find(c => c.id === u.congregationId);
    congSel.innerHTML = cong
      ? `<option value="${u.congregationId}">${cong.code} ÔÇö ${cong.name}</option>`
      : '<option value="">Sem congregação vinculada</option>';
    congSel.value = String(u.congregationId ?? '');
    congSel.disabled = true;
    secSel.value = ''; // não filtra por setor
  } else {
    congSel.disabled = false;
    const prevSec = secSel.value;
    const scopedSectors = u.role === 'sede'
      ? sectorsData
      : sectorsData.filter(s => s.id === u.sectorId);
    secSel.innerHTML = '<option value="">Todos</option>' + scopedSectors.map(s =>
      `<option value="${c.id}">${String(c.secId).padStart(2,'0')} ÔÇó ${c.code} ÔÇö ${c.name}</option>`
    ).join('');
    // Se só há um setor no escopo, fixa nele
    if (scopedSectors.length === 1) secSel.value = String(scopedSectors[0].id);
    else if (prevSec) secSel.value = prevSec;

    // Congregações do escopo (restringidas ao setor selecionado, se houver)
    const secId = secSel.value ? Number(secSel.value) : null;
    const congList = [];
    scopedSectors.forEach(s => {
      if (secId && s.id !== secId) return;
      s.congregations.forEach(c => congList.push({ secId: s.id, ...c }));
    });
    const prevCong = congSel.value;
    congSel.innerHTML = '<option value="">Todas</option>' + congList.map(c =>
      `<option value="${c.id}">${String(c.secId).padStart(2,'0')} ÔÇó ${c.code} ÔÇö ${c.name}</option>`
    ).join('');
    if (prevCong && congList.some(c => String(c.id) === prevCong)) congSel.value = prevCong;
    else congSel.value = '';
  }

  // Data padrão: últimos 30 dias
  if (!$('dashDateFrom').value && !$('dashDateTo').value) {
    const to = new Date();
    const from = new Date();
    from.setDate(from.getDate() - 30);
    $('dashDateFrom').value = from.toISOString().slice(0,10);
    $('dashDateTo').value = to.toISOString().slice(0,10);
  }

  const filtered = applyDashFilters();
  renderDayPanel();
  renderDashKPIs(filtered);
  renderBarChart('chartByType', groupBy(filtered, r => r.type));
  renderBarChart('chartBySector', groupBy(filtered, r => {
    const s = sectorsData.find(x => x.id === r.sectorId);
    return s ? `${String(s.id).padStart(2,'0')} ${s.name}` : `Setor ${r.sectorId}`;
  }), 10);
  renderDayChart('chartByDay', filtered);
  renderDashResults(filtered);
  renderDashExpenses(applyDashExpenseFilters(), filtered.reduce((s,r) => s + r.value, 0));
  renderPendingClosures();
  renderWeekSummary(filtered);
  renderExpenseIndicatorCard();
  // Sincroniza percentual configurado pela sede (sem travar a tela)
  if (!window.__expenseAlertRatioSynced) {
    window.__expenseAlertRatioSynced = true;
    syncExpenseAlertRatioFromServer().then(() => {
      if ($('screenDashboard')?.classList.contains('active')) renderExpenseIndicatorCard();
    }).catch(() => {});
  }
  layoutDashboardSide();
}

function applyDashFilters() {
  let list = confirmedOnly(getScopedReceipts());

  const from = $('dashDateFrom').value;
  const to = $('dashDateTo').value;
  const sector = $('dashSector').value;
  const cong = $('dashCong').value;
  const type = $('dashType').value;
  const search = $('dashSearch').value.trim().toLowerCase();

  if (from) {
    const fromTs = new Date(from + 'T00:00:00').getTime();
    list = list.filter(r => new Date(r.date).getTime() >= fromTs);
  }
  if (to) {
    const toTs = new Date(to + 'T23:59:59').getTime();
    list = list.filter(r => new Date(r.date).getTime() <= toTs);
  }
  if (sector) list = list.filter(r => String(r.sectorId) === String(sector));
  if (cong) list = list.filter(r => String(r.congregationId) === String(cong));
  if (type) list = list.filter(r => r.type === type);
  if (search) list = list.filter(r => (r.person?.name || '').toLowerCase().includes(search));

  return list.sort((a,b) => new Date(b.date) - new Date(a.date));
}

// Mesmos filtros de período/setor/congregação, aplicados às despesas (escopo do perfil)
function applyDashExpenseFilters() {
  let list = getScopedExpenses();
  const from = $('dashDateFrom').value;
  const to = $('dashDateTo').value;
  const sector = $('dashSector').value;
  const cong = $('dashCong').value;

  if (from) {
    const fromTs = new Date(from + 'T00:00:00').getTime();
    list = list.filter(e => new Date(e.date).getTime() >= fromTs);
  }
  if (to) {
    const toTs = new Date(to + 'T23:59:59').getTime();
    list = list.filter(e => new Date(e.date).getTime() <= toTs);
  }
  if (sector) list = list.filter(e => String(e.sectorId) === String(sector));
  if (cong) list = list.filter(e => String(e.congregationId) === String(cong));

  return list.sort((a,b) => new Date(b.date) - new Date(a.date));
}

function renderDashExpenses(expenses, incomeTotal) {
  const card = $('dashExpensesCard');
  if (!canViewExpenses(currentUser)) { card.style.display = 'none'; return; }
  card.style.display = 'block';

  const counted = countableExpenses(expenses);
  const total = counted.reduce((s,e) => s + e.value, 0);
  $('kpiExpTotal').textContent = fmtMoney(total);
  $('kpiExpCount').textContent = counted.length;
  $('kpiBalance').textContent = fmtMoney(incomeTotal - total);

  renderBarChart('chartExpByCat', groupBy(counted, e => e.category));

  const list = $('dashExpenses');
  if (!expenses.length) {
    list.innerHTML = '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:16px;">Nenhuma despesa no período</div>';
    return;
  }
  const shown = expenses.slice(0, 50);
  list.innerHTML = shown.map(e => {
    const s = sectorsData.find(x => x.id === e.sectorId);
    const c = s?.congregations.find(x => x.id === e.congregationId);
    return `
      <div class="list-item">
        <div class="list-item-info">
          <div class="list-item-title">${e.category}${e.description ? ' ÔÇö ' + e.description : ''} ${expenseReviewBadge(e)}</div>
          <div class="list-item-sub">${fmtDate(new Date(e.date))} ⬢ ${s ? String(s.id).padStart(2,'0') : '?'}/${c ? c.code : '?'}${e.createdBy ? ' ⬢ ' + e.createdBy : ''}${isCanceledExpense(e) && e.reviewNote ? ' ⬢ ' + esc(e.reviewNote) : ''}</div>
        </div>
        <span class="list-item-badge" style="background:${isCanceledExpense(e) ? '#9ca3af' : 'var(--error)'}; color:white;">${fmtMoney(e.value)}</span>
      </div>`;
  }).join('') + (expenses.length > 50 ? `<div style="text-align:center; font-size:12px; color:var(--text-muted); padding:10px;">Mostrando 50 de ${expenses.length}.</div>` : '');
}

function clearDashFilters() {
  $('dashDateFrom').value = '';
  $('dashDateTo').value = '';
  $('dashSector').value = '';
  $('dashCong').value = '';
  $('dashType').value = '';
  $('dashSearch').value = '';
  renderDashboard();
}

function groupBy(list, keyFn) {
  const acc = {};
  list.forEach(r => {
    const k = keyFn(r) || 'Não informado';
    acc[k] = (acc[k] || 0) + r.value;
  });
  return acc;
}

// ============ PORTAL DO MEMBRO ============
// ============ CADASTRO OBRIGAT├ôRIO DO MEMBRO (1┬║ acesso) ============
// Base de dados do membro usada pelos demais módulos (identificação, relatórios, WhatsApp).
let memberProfileEditing = false;

function memberKey(u) {
  if (!u) return null;
  return u.memberCode ? String(u.memberCode) : (u.email ? 'email:' + u.email : null);
}
function getMemberProfileFor(u) {
  const k = memberKey(u);
  return k ? Storage.getMemberProfile(k) : null;
}
function isMemberProfileComplete(u) {
  if (u && u.profileComplete) return true;
  const p = getMemberProfileFor(u);
  return !!(p && p.name && p.cpf && p.cep && p.addressNumber && p.phone);
}
function memberProfilePrefill(u) {
  const p = getMemberProfileFor(u) || {};
  if (p.name && p.cpf && p.cep && p.addressNumber && p.phone) return p;
  return {
    name: p.name || (u && u.name) || '',
    cpf: p.cpf || (u && u.cpf ? fmtCpf(u.cpf) : ''),
    cep: p.cep || (u && u.cep ? fmtCep(u.cep) : ''),
    addressNumber: p.addressNumber || (u && u.addressNumber) || '',
    phone: p.phone || (u && u.phone ? fmtPhone(u.phone) : ''),
  };
}
function onlyDigits(v) { return String(v || '').replace(/\D/g, ''); }
function fmtCpf(d) { return onlyDigits(d).replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4'); }
function fmtCep(d) { return onlyDigits(d).replace(/(\d{5})(\d{3})/, '$1-$2'); }
function fmtPhone(d) { d = onlyDigits(d); return d.length === 11 ? d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3') : d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3'); }
function maskCpf(el) {
  const d = onlyDigits(el.value).slice(0, 11);
  el.value = d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}
function maskCep(el) {
  const d = onlyDigits(el.value).slice(0, 8);
  el.value = d.replace(/(\d{5})(\d)/, '$1-$2');
}
function maskPhoneInput(el) {
  const d = onlyDigits(el.value).slice(0, 11);
  if (d.length > 10) el.value = d.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3');
  else el.value = d.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3');
}
function validCpf(digits) {
  const d = onlyDigits(digits);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(d[i], 10) * (10 - i);
  let chk = (sum * 10) % 11;
  if (chk === 10) chk = 0;
  if (chk !== parseInt(d[9], 10)) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(d[i], 10) * (11 - i);
  chk = (sum * 10) % 11;
  if (chk === 10) chk = 0;
  return chk === parseInt(d[10], 10);
}

function renderMemberProfileSection() {
  const gate = $('memberProfileGate');
  const screenEl = $('screenMember');
  if (!gate || !screenEl) return;
  const p = memberProfilePrefill(currentUser);
  const complete = isMemberProfileComplete(currentUser);

  if (!complete || memberProfileEditing) {
    screenEl.classList.add('member-locked');
    $('memberProfileCard').style.display = 'none';
    $('memberName').value = p.name || '';
    $('memberCpf').value = p.cpf || '';
    $('memberCep').value = p.cep || '';
    $('memberNumber').value = p.addressNumber || '';
    $('memberPhone').value = p.phone || '';
    $('memberGateTag').textContent = complete ? 'edição dos dados' : 'obrigatório no 1º acesso';
    $('memberGateCancel').style.display = complete ? 'block' : 'none';
    $('memberGateError').style.display = 'none';
    gate.style.display = 'block';
    return;
  }

  screenEl.classList.remove('member-locked');
  gate.style.display = 'none';
  const rows = [
    ['Nome completo', p.name],
    ['CPF', p.cpf],
    ['CEP', p.cep],
    ['Nº da residência', p.addressNumber],
    ['Telefone / WhatsApp', p.phone]
  ].map(([label, val]) => `<div class="list-item"><div class="list-item-info"><div class="list-item-sub">${label}</div><div class="list-item-title">${val || 'ÔÇö'}</div></div></div>`).join('');
  $('memberProfileCard').style.display = 'block';
  $('memberProfileView').innerHTML = rows;
}

async function saveMemberProfile() {
  const name = ($('memberName').value || '').trim();
  const cpf = onlyDigits($('memberCpf').value);
  const cep = onlyDigits($('memberCep').value);
  const addressNumber = ($('memberNumber').value || '').trim();
  const phone = onlyDigits($('memberPhone').value);
  const errs = [];
  if (name.length < 5 || !name.includes(' ')) errs.push('Informe o nome completo (nome e sobrenome).');
  if (cpf.length !== 11 || !validCpf(cpf)) errs.push('CPF inválido.');
  if (cep.length !== 8) errs.push('CEP inválido (8 dígitos).');
  if (!addressNumber) errs.push('Informe o número da residência.');
  if (phone.length < 10 || phone.length > 11) errs.push('Telefone/WhatsApp inválido (DDD + número).');
  const errBox = $('memberGateError');
  if (errs.length) {
    errBox.innerHTML = errs.map(e => '&bull; ' + e).join('<br>');
    errBox.style.display = 'block';
    return;
  }
  errBox.style.display = 'none';

  if (HAS_FETCH_MODE()) {
    try {
      const out = await Api.put('/api/profile', { name, cpf, cep, addressNumber, phone });
      if (out && out.user) {
        currentUser = { ...currentUser, ...out.user };
        Storage.setUser(currentUser);
      }
    } catch (e) { return apiErrorToast(e); }
  }

  const key = memberKey(currentUser);
  Storage.saveMemberProfile(key, {
    name,
    cpf: fmtCpf(cpf),
    cep: fmtCep(cep),
    addressNumber,
    phone: fmtPhone(phone),
    cpfDigits: cpf,
    cepDigits: cep,
    phoneDigits: phone,
    updatedAt: new Date().toISOString()
  });
  memberProfileEditing = false;
  showToast('Dados salvos com sucesso', 'success');
  renderMemberPortal();
}

function editMemberProfile() {
  memberProfileEditing = true;
  renderMemberProfileSection();
  const el = $('screenMember');
  if (el && typeof el.scrollTo === 'function') el.scrollTo({ top: 0, behavior: 'smooth' });
}

function cancelMemberProfileEdit() {
  memberProfileEditing = false;
  renderMemberProfileSection();
}

function renderMemberPortal() {
  if (currentUser?.role !== 'membro') { showToast('Acesso restrito', 'error'); return navigate('screenLogin'); }
  const code = window.__memberPixCode || '';
  $('memberCodeDisplay').textContent = code;
  const sec = sectorsData.find(s => s.id === currentUser.sectorId);
  const cong = sec?.congregations.find(c => c.id === currentUser.congregationId);
  $('memberSubtitle').textContent = cong
      ? `${String(sec.id).padStart(2,'0')} ÔÇö ${sec.name} ÔÇó ${cong.code} ÔÇö ${cong.name}`
    : (currentUser.email || '');
  renderMemberQR(code);
  renderMemberGive();
  renderMemberReceipts();
  renderMemberProfileSection();
}

// Chave PIX da congregação do membro (para dizimar/ofertar de casa).
function memberCongregationPix() {
  const sec = sectorsData.find(s => s.id === currentUser?.sectorId);
  const cong = sec?.congregations.find(c => c.id === currentUser?.congregationId);
  return {
    cong,
    pixKey: (cong && cong.pixKey) || currentUser?.pixKey || '',
    pixKeyType: (cong && cong.pixKeyType) || currentUser?.pixKeyType || '',
  };
}

function renderMemberGive() {
  const box = $('memberPixBox');
  if (!box) return;
  const { cong, pixKey, pixKeyType } = memberCongregationPix();
  const congName = cong ? `${cong.code} ÔÇö ${cong.name}` : (currentUser?.congregationName || '');
  if (!pixKey) {
    box.innerHTML = `
      <div style="border:1px solid var(--warning); border-radius:8px; padding:12px; background:#FFF7E6;">
        <div style="font-size:13px; color:var(--warning); font-weight:600;">Chave PIX ainda não cadastrada</div>
        <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">A tesouraria da congregação ${congName} precisa cadastrar a chave PIX. Você já pode registrar seu dízimo/oferta abaixo para entrar no sistema.</div>
      </div>`;
    return;
  }
  const code = pixBRCode({
    key: pixKey,
    name: (cong?.name || currentUser?.congregationName || 'ADM Missoes'),
    city: 'CIDADE',
    amount: parseFloat(($('memGiveValue')?.value || '').replace(/\./g, '').replace(',', '.')),
    txid: 'ADM' + (currentUser?.memberCode || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 20),
  });
  window.__memberPixCode = code;
  box.innerHTML = `
    <div style="border:1px solid var(--border); border-radius:8px; padding:12px; background:#F5F5F0;">
      <div style="font-size:12px; color:var(--text-muted);">PIX da congregação ${congName}${pixKeyType ? ' (' + pixKeyType + ')' : ''}</div>
      <div style="display:flex; align-items:center; gap:8px; margin-top:4px;">
        <code id="memberPixValue" style="flex:1; font-size:15px; font-weight:600; color:var(--primary); word-break:break-all;">${pixKey}</code>
        <button class="btn btn-ghost" style="padding:6px 10px; white-space:nowrap;" onclick="copyMemberPix()">Copiar chave</button>
      </div>
      <div id="memberPixQr" style="display:flex; justify-content:center; margin-top:10px;"></div>
      <button class="btn btn-ghost" style="width:100%; margin-top:8px; font-size:13px;" onclick="copyMemberPixCode()">Copiar PIX copia-e-cola (com valor)</button>
    </div>`;
  const qr = $('memberPixQr');
  if (qr) {
    if (typeof QRCode === 'undefined') {
      qr.innerHTML = '<div style="font-size:12px; color:var(--text-muted);">QR indispon├¡vel offline ÔÇö use o copia-e-cola.</div>';
    } else {
      qr.innerHTML = '';
      new QRCode(qr, { text: code, width: 168, height: 168, colorDark: '#1a1a1a', colorLight: '#ffffff' });
    }
  }
}

// ---- PIX BR Code (EMV┬« QRCPS-MPM) ÔÇö gera o "copia-e-cola" a partir da chave ----
function pixField(id, value) {
  const v = String(value ?? '');
  return id + String(v.length).padStart(2, '0') + v;
}
function pixSanitize(s, max) {
  return String(s == null ? '' : s)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9 .\-]/g, '')
    .trim().slice(0, max);
}
function pixCRC16(payload) {
  let crc = 0xFFFF;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function pixBRCode({ key, name, city, amount, txid }) {
  const gui = pixField('00', 'br.gov.bcb.pix');
  let merchant = pixField('26', gui + pixField('01', String(key || '').trim()));
  const amountStr = (amount && amount > 0) ? Number(amount).toFixed(2) : '';
  const tx = pixSanitize(txid || '***', 25).replace(/\s/g, '') || '***';
  let payload =
    pixField('00', '01') +
    pixField('01', '12') +
    merchant +
    pixField('52', '0000') +
    pixField('53', '986') +
    (amountStr ? pixField('54', amountStr) : '') +
    pixField('58', 'BR') +
    pixField('59', pixSanitize(name || 'RECEBEDOR', 25).toUpperCase() || 'RECEBEDOR') +
    pixField('60', pixSanitize(city || 'CIDADE', 15).toUpperCase() || 'CIDADE') +
    pixField('62', pixField('05', tx)) +
    '6304';
  return payload + pixCRC16(payload);
}

function copyMemberPixCode() {
  const code = window.__memberPixCode || '';
  if (!code) return showToast('Chave PIX não cadastrada', 'error');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(code).then(() => showToast('PIX copia-e-cola copiado', 'success')).catch(() => showToast('Copie manualmente: ' + code, 'info'));
  } else {
    showToast('Copie o código: ' + code, 'info');
  }
}


function copyMemberPix() {
  const el = $('memberPixValue');
  if (!el) return;
  const txt = el.textContent || '';
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => showToast('Chave PIX copiada', 'success')).catch(() => showToast('Copie manualmente: ' + txt, 'info'));
  } else {
    showToast('Copie a chave: ' + txt, 'info');
  }
}

// Membro registra o próprio dízimo/oferta (sempre PIX, vinculado ao seu código).
async function submitMemberGive() {
  if (currentUser?.role !== 'membro') return showToast('Acesso restrito', 'error');
  const type = $('memGiveType')?.value || 'Dízimo';
  const note = ($('memGiveNote')?.value || '').trim();
  const value = parseFloat(($('memGiveValue')?.value || '').replace(/\./g, '').replace(',', '.'));
  if (!value || value <= 0) return showToast('Informe um valor válido', 'error');
  if (!currentUser.memberCode) return showToast('Seu cadastro ainda não tem código de membro', 'error');
  const proofInp = $('memGiveProof');
  const proofFile = proofInp?.files?.[0];
  if (!proofFile) return showToast('Anexe a foto do comprovante do PIX.', 'error');
  let proof;
  try { proof = await readReceiptProofFile(proofFile); } catch (e) { return showToast(e.message || 'Falha ao ler comprovante', 'error'); }

  const payload = {
    person: { name: currentUser.name, memberCode: currentUser.memberCode },
    type: note ? `${type} - ${note}` : type,
    value,
    payment: 'pix',
    date: new Date().toISOString(),
    comprovante: { name: proof.name, type: proof.type, size: proof.size, data: proof.data },
  };

  await refreshWeekClosures(payload.date).catch(()=>{});
  if (!assertMovementOpenForEntry(selectedSector?.id, selectedCongregation?.id, payload.date, 'recebimento')) return;
  let saved; let queued = false;
  if (HAS_FETCH_MODE() && isOnline()) {
    try {
      const out = await Api.post('/api/receipts', payload);
      saved = mapReceipt(out.receipt);
    } catch (e) {
      if (!e || !e.status) { queued = true; } else { return apiErrorToast(e); }
    }
  } else if (HAS_FETCH_MODE()) {
    queued = true;
  }
  if (queued) {
    saved = {
      id: SyncQueue.add({ kind: 'receipt', payload }),
      number: generateReceiptNumber(),
      person: { name: currentUser.name, memberCode: currentUser.memberCode, congregationId: currentUser.congregationId },
      type: payload.type, value, payment: 'pix',
      sectorId: currentUser.sectorId, congregationId: currentUser.congregationId,
      date: payload.date, status: 'pendente', source: 'membro', pending: true, comprovante: payload.comprovante || null,
      createdById: currentUser.id ?? null, createdByName: currentUser.name ?? '', createdByEmail: currentUser.email ?? '',
    };
  }
  if (saved) {
    try { saveMemberGiveLocally(saved); } catch (e) {}
  }
  $('memGiveValue').value = '';
  $('memGiveNote').value = '';
  showToast('Relat├│rio exportado!', 'success');
  renderMemberGive();
  renderMemberReceipts();
}

// Espelha no cache local o recibo do membro (para o histórico offline).
function saveMemberGiveLocally(r) {
  const list = Storage.getReceipts();
  list.push(r);
  Storage.saveReceipt(r);
}

function renderMemberQR(code) {
  const box = $('memberQrBox');
  box.innerHTML = '';
  if (typeof QRCode === 'undefined') {
    box.innerHTML = '<div style="font-size:12px; color:var(--text-muted);">QR indisponível offline</div>';
    return;
  }
  new QRCode(box, { text: code, width: 160, height: 160, colorDark: '#1a1a1a', colorLight: '#ffffff' });
}

function renderMemberReceipts() {
  const all = getScopedReceipts().sort((a,b) => new Date(b.date) - new Date(a.date));
  const isPending = r => r.status === 'pendente';
  const list = all.filter(r => !isPending(r));
  const pend = all.filter(isPending);
  const total = list.reduce((s,r) => s + r.value, 0);
  const diz = list.filter(r => (r.type || '').startsWith('Dízimo')).reduce((s,r) => s + r.value, 0);
  const ofe = list.filter(r => (r.type || '').startsWith('Oferta')).reduce((s,r) => s + r.value, 0);
  $('memTotal').textContent = fmtMoney(total);
  $('memCount').textContent = list.length;
  $('memDizimo').textContent = fmtMoney(diz);
  $('memOferta').textContent = fmtMoney(ofe);

  const el = $('memberReceipts');
  if (!all.length) {
    el.innerHTML = '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:16px;">Nenhum registro ainda</div>';
    return;
  }
  if (pend.length) {
    const pendTotal = pend.reduce((s,r) => s + r.value, 0);
    el.innerHTML = `<div style="border:1px solid var(--warning); border-radius:8px; padding:10px; background:#FFF7E6; margin-bottom:10px;">
          <div style="font-size:9px; color:var(--text-muted); margin-top:4px;">${day}</div>
      <div style="font-size:12px; color:var(--text-muted); margin-top:2px;">Ainda não entram nos totais. Serão somados assim que o PIX for confirmado.</div>
    </div>` + all.map(r => memberReceiptRow(r)).join('');
    return;
  }
  el.innerHTML = all.map(r => memberReceiptRow(r)).join('');
}

function memberReceiptRow(r) {
  const d = new Date(r.date);
  const dateStr = d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const pend = r.status === 'pendente';
  const badge = pend
    ? '<span class="list-item-badge" style="background:#FFF3CD; color:#8a6d00; border:1px solid #F0D48A;">Pendente</span>'
    : '<span class="list-item-badge" style="background:var(--success); color:white;">Confirmado</span>';
  return `<div class="list-item" ${pend ? 'style="opacity:0.85;"' : ''}>
    <div class="list-item-info">
      <div class="list-item-title">${r.type}</div>
      <div class="list-item-sub">${dateStr}</div>
    </div>
    <div style="display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
      <span class="list-item-badge" style="background:transparent; color:var(--text); font-weight:600;">${fmtMoney(r.value)}</span>
      ${badge}
    </div>
  </div>`;
}

function renderDashKPIs(filtered) {
  const total = filtered.reduce((s,r) => s + r.value, 0);
  const count = filtered.length;
  const avg = count ? total / count : 0;
  const people = new Set(filtered.map(r => (r.person?.name || '').toLowerCase())).size;

  $('kpiTotal').textContent = fmtMoney(total);
  $('kpiCount').textContent = count;
  $('kpiAvg').textContent = fmtMoney(avg);
  $('kpiPeople').textContent = people;
}

// Gráfico de barras horizontais (CSS puro)
function renderBarChart(containerId, dataObj, limit = 99) {
  const el = $(containerId);
  const entries = Object.entries(dataObj).sort((a,b) => b[1] - a[1]).slice(0, limit);
  if (entries.length === 0) {
    el.innerHTML = '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:16px;">Sem dados no período</div>';
    return;
  }
  const max = Math.max(...entries.map(e => e[1]));
  const colors = ['#1B3A5C','#2C5F8A','#D4A843','#2E7D32','#EF6C00','#8E24AA','#00838F'];

  el.innerHTML = entries.map((e, i) => {
    const pct = max > 0 ? (e[1] / max) * 100 : 0;
    const color = colors[i % colors.length];
    return `
      <div style="margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; font-size:13px; margin-bottom:4px;">
          <span style="font-weight:600;">${e[0]}</span>
          <span style="color:var(--text-muted);">${fmtMoney(e[1])}</span>
        </div>
        <div style="background:#eee; border-radius:6px; height:22px; overflow:hidden;">
          <div style="width:${pct}%; background:${color}; height:100%; border-radius:6px; transition:width 0.4s; display:flex; align-items:center; padding-left:8px; color:white; font-size:11px; font-weight:600;">${pct > 15 ? fmtMoney(e[1]) : ''}</div>
        </div>
      </div>`;
  }).join('');
}

// Gráfico de barras verticais por dia
function renderDayChart(containerId, filtered) {
  const el = $(containerId);
  const days = {};
  const today = new Date();

  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0,10);
    days[key] = 0;
  }
  filtered.forEach(r => {
    const key = new Date(r.date).toISOString().slice(0,10);
    if (key in days) days[key] += r.value;
  });

  const entries = Object.entries(days);
  const max = Math.max(...entries.map(e => e[1]), 1);

  el.innerHTML = `
    <div style="display:flex; align-items:flex-end; gap:4px; height:140px; padding:8px 0;">
      ${entries.map(([date, val]) => {
        const h = (val / max) * 100;
        const day = date.slice(8,10);
        return `<div style="flex:1; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; height:100%;" title="${date}: ${fmtMoney(val)}">
          <div style="width:100%; height:${Math.max(h,2)}%; background:var(--primary); border-radius:3px 3px 0 0; min-height:3px; transition:height 0.4s;"></div>
          <div style="font-size:9px; color:var(--text-muted); margin-top:4px;">${day}</div>
        </div>`;
      }).join('')}
    </div>
    <div style="text-align:center; font-size:12px; color:var(--text-muted);">Total: ${fmtMoney(entries.reduce((s,e)=>s+e[1],0))}</div>
  `;
}

// Resumo por dia da semana (segunda a domingo da semana corrente) ÔÇö coletado por data.
// Visível para sede, tesoureiro de setor e tesoureiro de congregação (módulos de setor/congregação/admin).
function canViewWeekSummary(user) {
  return !!user && ['sede', 'tesoureiro_setor', 'tesoureiro_congregacao'].includes(user.role);
}

function isWideDashboard() {
  try { return !!(window.matchMedia && window.matchMedia('(min-width: 1024px)').matches); } catch (e) { return false; }
}
function weekSummaryTarget() { return isWideDashboard() ? 'dashSide' : 'dashMain'; }

// Desktop (>=1024px): card na coluna da lateral. Abaixo disso: logo abaixo dos filtros/da consulta.
function layoutDashboardSide() {
  const card = $('weekSummaryCard');
  const side = $('dashSide');
  const main = $('dashMain');
  const results = $('resultsCard');
  if (!card || !side || !main) return;
  if (isWideDashboard()) {
    if (card.parentNode !== side) side.appendChild(card);
    return;
  }
  if (results && results.parentNode === main) {
    if (card.parentNode !== main || results.nextSibling !== card) main.insertBefore(card, results.nextSibling);
  } else if (card.parentNode !== main) {
    main.appendChild(card);
  }
}

function renderWeekSummary(filtered) {
  const card = $('weekSummaryCard');
  const grid = $('dashGrid');
  if (!card) return;
  if (!canViewWeekSummary(currentUser)) {
    card.style.display = 'none';
    if (grid) grid.classList.remove('has-side');
    return;
  }
  card.style.display = 'block';
  if (grid) grid.classList.add('has-side');

  const start = startOfWeekMonday(new Date());
  const days = {};
  const keys = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const key = dateKey(d);
    days[key] = { date: d, value: 0, count: 0 };
    keys.push(key);
  }
  (filtered || []).forEach(r => {
    const key = dateKey(r.date);
    if (days[key]) { days[key].value += r.value; days[key].count += 1; }
  });

  const WD = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const today = dateKey(new Date());
  const total = keys.reduce((s, k) => s + days[k].value, 0);
  $('weekSummaryRange').textContent = `${fmtDate(days[keys[0]].date)} ÔÇô ${fmtDate(days[keys[6]].date)}`;
  $('weekSummaryList').innerHTML = keys.map(key => {
    const item = days[key];
    const label = `${WD[item.date.getDay()]} ${key.slice(8, 10)}/${key.slice(5, 7)}`;
    return `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:7px 0; border-bottom:1px solid var(--border); font-size:13px;${key === today ? ' font-weight:700;' : ''}">
      <span>${label} <span style="color:var(--text-muted); font-weight:400; font-size:11px;">(${item.count})</span></span>
      <span class="amount">${fmtMoney(item.value)}</span>
    </div>`;
  }).join('');
  $('weekSummaryTotal').textContent = `Total da semana: ${fmtMoney(total)}`;
}

try { if (window.addEventListener) window.addEventListener('resize', layoutDashboardSide); } catch (e) { /* ambientes sem resize */ }

function renderDashResults(filtered) {
  const list = $('dashResults');
  $('dashResultCount').textContent = `(${filtered.length})`;

  if (filtered.length === 0) {
    list.innerHTML = '<div style="color:var(--text-muted); font-size:14px; text-align:center; padding:16px;">Nenhum resultado com os filtros atuais</div>';
    return;
  }

  const shown = filtered.slice(0, 50);
  list.innerHTML = shown.map(r => {
    const s = sectorsData.find(x => x.id === r.sectorId);
    const c = s?.congregations.find(x => x.id === r.congregationId);
    return `
      <div class="list-item" onclick="viewReceiptDetail('${r.id}')">
        <div class="list-item-info">
      <div class="list-item-title" style="font-size:13px;">${esc(cong.code)} ÔÇö ${esc(cong.name)}</div>
          <div class="list-item-sub">${r.type} ⬢ ${fmtDate(new Date(r.date))} ⬢ ${s ? String(s.id).padStart(2,'0') : '?'}/${c ? c.code : '?'}</div>
        </div>
        <span class="list-item-badge">${fmtMoney(r.value)}</span>
      </div>`;
  }).join('') + (filtered.length > 50 ? `<div style="text-align:center; font-size:12px; color:var(--text-muted); padding:10px;">Mostrando 50 de ${filtered.length}. Refine os filtros para ver mais.</div>` : '');
}

// Relat├│rio Excel ÔÇö dados filtrados
function exportDashboardExcel() {
  if (typeof XLSX === 'undefined') return showToast('Biblioteca Excel não carregada', 'error');
  const filtered = applyDashFilters();
  const expenses = canViewExpenses(currentUser) ? applyDashExpenseFilters() : [];
  if (filtered.length === 0 && expenses.length === 0) return showToast('Nenhum dado para exportar', 'warning');

  const header = ['Nº Recibo', 'Data', 'Hora', 'Pessoa', 'Tipo', 'Valor (R$)', 'Setor', 'Congregação', 'Origem', 'Status'];
  const rows = filtered.map(r => {
    const s = sectorsData.find(x => x.id === r.sectorId);
    const c = s?.congregations.find(x => x.id === r.congregationId);
    const d = new Date(r.date);
    return [r.number, fmtDate(d), fmtTime(d), r.person?.name || '', r.type, r.value,
      s ? `${String(s.id).padStart(2,'0')} - ${s.name}` : String(r.sectorId),
      c ? `${c.code} - ${c.name}` : String(r.congregationId),
      r.source === 'membro' ? 'Membro (casa)' : 'Coleta', r.status || 'confirmado'];
  });
  // Linha de destaque dos dízimos/ofertas de casa
  const memberRecs = filtered.filter(r => r.source === 'membro');
  if (memberRecs.length) {
    const mTotal = memberRecs.reduce((s, r) => s + r.value, 0);
    rows.push([]);
    rows.push(['Dízimos/ofertas de casa (membros)', '', '', `${memberRecs.length} registro(s)`, '', mTotal, '', '', 'Membro (casa)', 'resumo']);
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
  ws['!cols'] = [{wch:12},{wch:12},{wch:8},{wch:30},{wch:22},{wch:14},{wch:22},{wch:25},{wch:15},{wch:14}];
  XLSX.utils.book_append_sheet(wb, ws, 'Recebimentos');

  // Aba de Despesas (quando o perfil tem visibilidade)
  if (canViewExpenses(currentUser)) {
    const expHeader = ['Data', 'Categoria', 'Descrição', 'Valor (R$)', 'Setor', 'Congregação', 'Registrado por', 'Situação'];
    const expRows = expenses.map(e => {
      const s = sectorsData.find(x => x.id === e.sectorId);
      const c = s?.congregations.find(x => x.id === e.congregationId);
      return [fmtDate(new Date(e.date)), e.category, e.description || '', e.value,
        s ? `${String(s.id).padStart(2,'0')} - ${s.name}` : String(e.sectorId || ''),
        c ? `${c.code} - ${c.name}` : String(e.congregationId || ''), e.createdBy || '',
        isCanceledExpense(e) ? 'Cancelada' : expenseReviewState(e)];
    });
    const wsExp = XLSX.utils.aoa_to_sheet([expHeader, ...expRows]);
    wsExp['!cols'] = [{wch:12},{wch:14},{wch:30},{wch:14},{wch:22},{wch:25},{wch:20},{wch:14}];
    XLSX.utils.book_append_sheet(wb, wsExp, 'Despesas');
  }

  XLSX.writeFile(wb, `Relatorio_Recebimentos_${new Date().toISOString().slice(0,10)}.xlsx`);
  showToast('Relatório exportado!', 'success');
}

// Relat├│rio Excel ÔÇö resumo executivo
function exportDashboardSummaryExcel() {
  if (typeof XLSX === 'undefined') return showToast('Biblioteca Excel não carregada', 'error');
  const filtered = applyDashFilters();
  const expenses = canViewExpenses(currentUser) ? applyDashExpenseFilters() : [];
  if (filtered.length === 0 && expenses.length === 0) return showToast('Nenhum dado para exportar', 'warning');

  const total = filtered.reduce((s,r) => s + r.value, 0);
  const countedExpenses = countableExpenses(expenses);
  const expTotal = countedExpenses.reduce((s,e) => s + e.value, 0);
  const byType = groupBy(filtered, r => r.type);
  const byExpCat = groupBy(countedExpenses, e => e.category);
  const bySector = groupBy(filtered, r => {
    const s = sectorsData.find(x => x.id === r.sectorId);
    return s ? `${String(s.id).padStart(2,'0')} - ${s.name}` : `Setor ${r.sectorId}`;
  });

  const rows = [
    ['RESUMO EXECUTIVO'],
    ['Período:', `${$('dashDateFrom').value || 'início'} a ${$('dashDateTo').value || 'hoje'}`],
    ['Gerado em:', fmtDate() + ' ' + fmtTime()],
    ['Responsável:', currentUser?.name || ''],
    [],
    ['TOTAL RECEBIDO', filtered.length, total],
    (() => { const mr = filtered.filter(r => r.source === 'membro'); return ['Ôå│ D├¡zimos/ofertas de casa (membros)', mr.length, mr.reduce((s,r)=>s+r.value,0)]; })(),
    ...(canViewExpenses(currentUser) ? [
      ['TOTAL DESPESAS', countedExpenses.length, expTotal],
      ['SALDO (Recebido - Despesas)', '', total - expTotal]
    ] : []),
    [],
    ['POR TIPO', 'Qtd', 'Valor'],
    ...Object.entries(byType).sort((a,b)=>b[1]-a[1]).map(([t,v]) => [t, filtered.filter(r=>r.type===t).length, v]),
    ...(canViewExpenses(currentUser) ? [
      [],
      ['DESPESAS POR CATEGORIA', 'Qtd', 'Valor'],
      ...Object.entries(byExpCat).sort((a,b)=>b[1]-a[1]).map(([c,v]) => [c, countedExpenses.filter(e=>e.category===c).length, v])
    ] : []),
    [],
    ['POR SETOR', 'Qtd', 'Valor'],
    ...Object.entries(bySector).sort((a,b)=>b[1]-a[1]).map(([s,v]) => [s, filtered.filter(r=>`${String(sectorsData.find(x=>x.id===r.sectorId)?.id||'').padStart(2,'0')} - ${sectorsData.find(x=>x.id===r.sectorId)?.name||''}`===s).length, v])
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{wch:28},{wch:12},{wch:16}];
  XLSX.utils.book_append_sheet(wb, ws, 'Resumo');
  XLSX.writeFile(wb, `Resumo_Executivo_${new Date().toISOString().slice(0,10)}.xlsx`);
  showToast('Resumo executivo gerado!', 'success');
}

// Impressão / PDF
function printDashboard() {
  const filtered = applyDashFilters();
  const expenses = canViewExpenses(currentUser) ? applyDashExpenseFilters() : [];
  const showExp = canViewExpenses(currentUser);
  if (filtered.length === 0 && expenses.length === 0) return showToast('Nenhum dado para imprimir', 'warning');

  const total = filtered.reduce((s,r) => s + r.value, 0);
  const countedExpenses = countableExpenses(expenses);
  const expTotal = countedExpenses.reduce((s,e) => s + e.value, 0);
  const byType = groupBy(filtered, r => r.type);
  const w = window.open('', '_blank');
  w.document.write(`
    <html><head><title>Relatório de Recebimentos</title>
    <style>
      body { font-family: Arial, sans-serif; padding: 24px; color: #1A1A1A; }
      h1 { color: #1B3A5C; font-size: 20px; }
      h2 { color: #1B3A5C; font-size: 15px; margin-top: 22px; }
      .meta { color: #666; font-size: 13px; margin-bottom: 20px; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12px; }
      th { background: #1B3A5C; color: white; padding: 8px; text-align: left; }
      td { border-bottom: 1px solid #ddd; padding: 6px 8px; }
      .right { text-align: right; }
      .total { font-size: 16px; font-weight: bold; color: #2E7D32; margin-top: 16px; }
      .exp { color: #C62828; }
      .bal { font-size: 17px; font-weight: bold; color: #1B3A5C; margin-top: 16px; }
      .summary { margin-bottom: 20px; }
      .summary div { display: inline-block; margin-right: 20px; }
      @media print { button { display: none; } }
    </style></head><body>
    <h1>ASSEMBLEIA DE DEUS MISS├òES ÔÇö Relat├│rio de Recebimentos</h1>
    <div class="meta">
      Período: ${$('dashDateFrom').value || 'início'} a ${$('dashDateTo').value || 'hoje'} ⬢
      Gerado em: ${fmtDate()} ${fmtTime()} ⬢ Responsável: ${currentUser?.name || ''}
    </div>
    <div class="summary">
      <div><strong>Total Recebido:</strong> ${fmtMoney(total)}</div>
      <div><strong>Recibos:</strong> ${filtered.length}</div>
      <div><strong>Ticket Médio:</strong> ${fmtMoney(filtered.length ? total/filtered.length : 0)}</div>
      ${(() => { const mr = filtered.filter(r => r.source === 'membro'); return mr.length ? `<div style="color:#1B3A5C;"><strong>Dízimos/ofertas de casa:</strong> ${fmtMoney(mr.reduce((s,r)=>s+r.value,0))} (${mr.length})</div>` : ''; })()}
      ${showExp ? `<div class="exp"><strong>Total Despesas:</strong> ${fmtMoney(expTotal)}</div>
      <div class="bal" style="font-size:14px; display:inline-block; margin:0 0 0 20px;">Saldo: ${fmtMoney(total - expTotal)}</div>` : ''}
    </div>
    <div class="summary">
      ${Object.entries(byType).map(([t,v]) => `<div><strong>${t}:</strong> ${fmtMoney(v)}</div>`).join('')}
    </div>
    <table>
      <thead><tr><th>Recibo</th><th>Data</th><th>Pessoa</th><th>Tipo</th><th>Setor/Cong</th><th>Origem</th><th class="right">Valor</th></tr></thead>
      <tbody>
        ${filtered.map(r => {
          const s = sectorsData.find(x => x.id === r.sectorId);
          const c = s?.congregations.find(x => x.id === r.congregationId);
          return `<tr><td>${r.number}</td><td>${fmtDate(new Date(r.date))}</td><td>${r.person?.name||''}</td><td>${r.type}</td><td>${s?String(s.id).padStart(2,'0'):''}/${c?c.code:''}</td><td>${r.source === 'membro' ? 'Membro (casa)' : 'Coleta'}</td><td class="right">${fmtMoney(r.value)}</td></tr>`;
        }).join('')}
      </tbody>
    </table>
    <div class="total">TOTAL RECEBIDO: ${fmtMoney(total)}</div>
    ${showExp ? `
    <h2>Despesas do Período</h2>
    <table>
      <thead><tr><th>Data</th><th>Categoria</th><th>Descrição</th><th>Setor/Cong</th><th>Situação</th><th class="right">Valor</th></tr></thead>
      <tbody>
        ${expenses.map(e => {
          const s = sectorsData.find(x => x.id === e.sectorId);
          const c = s?.congregations.find(x => x.id === e.congregationId);
          return `<tr><td>${fmtDate(new Date(e.date))}</td><td>${e.category}</td><td>${e.description||''}</td><td>${s?String(s.id).padStart(2,'0'):''}/${c?c.code:''}</td><td>${isCanceledExpense(e) ? 'Cancelada' : expenseReviewState(e)}</td><td class="right exp">${fmtMoney(e.value)}</td></tr>`;
        }).join('') || '<tr><td colspan="6">Sem despesas no período</td></tr>'}
      </tbody>
    </table>
    <div class="total exp">TOTAL DESPESAS: ${fmtMoney(expTotal)}</div>
    <div class="bal">SALDO (Recebido - Despesas): ${fmtMoney(total - expTotal)}</div>
    ` : ''}
    <script>setTimeout(()=>window.print(),300)<\/script>
    </body></html>
  `);
  w.document.close();
}

// ============ VIS├âO GERAL POR SEMANA (congrega├º├Áes abertas/fechadas + setorÔåÆsede) ============
// Regra de FECHAMENTO (bloqueio/justificativa): mantém 40% (existente). 
// Regra de ALERTA (indicador, sem bloqueio): configurável pela Sede (padrão 60%).
const EXPENSE_LIMIT_RATIO = 0.40;
function getExpenseAlertRatio() {
  const v = parseFloat(localStorage.getItem('adm_expense_alert_ratio'));
  return (isFinite(v) && v > 0 && v <= 1) ? v : 0.60;
}
function setExpenseAlertRatio(v) {
  const n = parseFloat(String(v).replace(',', '.'));
  if (isFinite(n) && n > 0 && n <= 1) { localStorage.setItem('adm_expense_alert_ratio', String(n)); return true; }
  if (isFinite(n) && n > 1 && n <= 100) { localStorage.setItem('adm_expense_alert_ratio', String(n / 100)); return true; }
  return false;
}
function expenseAlertPct() { return Math.round(getExpenseAlertRatio() * 100); }

async function syncExpenseAlertRatioFromServer() {
  if (!HAS_FETCH_MODE()) return;
  try {
    const out = await Api.get('/api/settings?keys=expense_alert_ratio');
    const v = out?.data?.items?.expense_alert_ratio;
    if (v != null && String(v).trim() !== '') {
      const n = parseFloat(String(v).replace(',', '.'));
      if (isFinite(n) && n > 0 && n <= 1) localStorage.setItem('adm_expense_alert_ratio', String(n));
    }
  } catch (_) { /* usa cache local */ }
}

function renderExpenseSettingsScreen() {
  if (currentUser?.role !== 'sede') {
    showToast('Somente a sede pode configurar o percentual.', 'error');
    return navigate(getHomeScreen());
  }
  const inp = $('expenseAlertPctInput');
  if (inp) inp.value = String(expenseAlertPct());
  const msg = $('expenseAlertSettingMsg');
  if (msg) msg.textContent = 'Valor atual: ' + expenseAlertPct() + '%.';
}

async function saveExpenseAlertSetting() {
  if (currentUser?.role !== 'sede') return showToast('Somente a sede pode configurar o percentual.', 'error');
  const inp = $('expenseAlertPctInput');
  const raw = inp ? inp.value : '';
  const n = parseFloat(String(raw).replace(',', '.'));
  const ratio = (isFinite(n) && n > 1 && n <= 100) ? (n / 100) : n;
  if (!isFinite(ratio) || ratio <= 0 || ratio > 1) return showToast('Informe um percentual válido entre 1 e 100.', 'warning');
  // salva local
  localStorage.setItem('adm_expense_alert_ratio', String(ratio));
  // salva no servidor (fonte oficial)
  try {
    if (HAS_FETCH_MODE()) {
      await Api.put('/api/settings', { key: 'expense_alert_ratio', value: String(ratio) });
    }
    const msg = $('expenseAlertSettingMsg');
    if (msg) msg.textContent = 'Salvo: ' + Math.round(ratio * 100) + '%. Aplicado aos indicadores de congregações e setores.';
    showToast('Percentual de despesas atualizado.', 'success');
    if ($('screenDashboard')?.classList.contains('active')) renderDashboard();
  } catch (e) {
    console.error('[settings] save expense_alert_ratio', e);
    showToast('Salvo localmente, mas não foi possível salvar no servidor: ' + (e.message || 'erro'), 'warning');
  }
}

function getExpenseIndicatorScope() {
  const u = currentUser;
  if (!u) return { scopeFilter: () => false, label: '' };
  if (u.role === 'coletor' || u.role === 'tesoureiro_congregacao') {
    const sec = sectorsData.find(s => String(s.id) === String(u.sectorId));
    const cong = sec?.congregations?.find(c => String(c.id) === String(u.congregationId));
    const label = cong ? (cong.code + ' - ' + cong.name) : 'Minha congregação';
    return { scopeFilter: (x) => String(x.sectorId) === String(u.sectorId) && String(x.congregationId) === String(u.congregationId), label };
  }
  if (u.role === 'tesoureiro_setor') {
    const sec = sectorsData.find(s => String(s.id) === String(u.sectorId));
    const label = sec ? ('Setor ' + String(sec.id).padStart(2,'0') + ' - ' + sec.name) : 'Meu setor';
    return { scopeFilter: (x) => String(x.sectorId) === String(u.sectorId), label };
  }
  // sede: usa filtro do dashboard se selecionado; senão consolidado geral
  const secVal = $('dashSector')?.value ? String($('dashSector').value) : '';
  const congVal = $('dashCong')?.value ? String($('dashCong').value) : '';
  if (congVal) {
    let label = 'Congregação selecionada';
    sectorsData.forEach(s => (s.congregations||[]).forEach(c => { if (String(c.id) === congVal) label = (c.code + ' - ' + c.name); }));
    return { scopeFilter: (x) => String(x.congregationId) === congVal, label };
  }
  if (secVal) {
    const sec = sectorsData.find(s => String(s.id) === secVal);
    const label = sec ? ('Setor ' + String(sec.id).padStart(2,'0') + ' - ' + sec.name) : 'Setor selecionado';
    return { scopeFilter: (x) => String(x.sectorId) === secVal, label };
  }
  return { scopeFilter: () => true, label: 'Consolidado (sede)' };
}

function _setExpenseIndicatorCard(prefix, sums, limitRatio) {
  const pct = Math.round((sums.ratio || 0) * 100);
  const over = (sums.income > 0 && sums.ratio > limitRatio) || (sums.income <= 0 && sums.expense > 0);
  const pctEl = $(prefix + 'Pct');
  const bar = $(prefix + 'BarFill');
  const card = $(prefix + 'Card');
  const note = $(prefix + 'Note');
  if (pctEl) { pctEl.textContent = pct + '%'; pctEl.style.color = over ? 'var(--error)' : 'var(--primary)'; }
  if (bar) {
    const w = Math.max(0, Math.min(100, pct));
    bar.style.width = w + '%';
    bar.style.background = over ? 'var(--error)' : 'var(--primary)';
  }
  if (card) {
    card.style.borderColor = over ? 'var(--error)' : 'var(--border,#e5e7eb)';
    card.style.background = over ? '#fff5f5' : 'var(--bg,#fff)';
  }
  if (note) {
    if (sums.income <= 0 && sums.expense > 0) note.textContent = 'Atenção: há despesas sem receitas no período.';
    else if (sums.income <= 0) note.textContent = 'Sem receitas registradas no período.';
    else if (over) note.textContent = 'Acima do limite de ' + Math.round(limitRatio*100) + '%.';
    else note.textContent = 'Dentro do limite de ' + Math.round(limitRatio*100) + '%.';
    note.style.color = over ? 'var(--error)' : 'var(--text-muted)';
  }
  const inc = $(prefix + 'Income'); if (inc) inc.textContent = fmtMoney(sums.income || 0);
  const exp = $(prefix + 'Expense'); if (exp) exp.textContent = fmtMoney(sums.expense || 0);
  const bal = $(prefix + 'Balance'); if (bal) bal.textContent = fmtMoney(sums.balance || 0);
}

function renderExpenseIndicatorCard() {
  const mounts = Array.from(document.querySelectorAll('.expense-indicator-mount'));
  if (!mounts.length) return;
  const u = currentUser;
  if (!u) { mounts.forEach(m => m.innerHTML = ''); return; }
  const role = String(u.role || '');
  const show = ['sede','tesoureiro_setor','tesoureiro_congregacao','coletor'].includes(role) || role.endsWith('sede');
  if (!show) { mounts.forEach(m => m.innerHTML = ''); return; }

  const limitRatio = getExpenseAlertRatio();
  const limitPct = Math.round(limitRatio * 100);
  const { scopeFilter, label } = getExpenseIndicatorScope();
  const now = new Date();
  const weekSums = weekSumsFor(scopeFilter, now);
  const monthSums = monthSumsFor(scopeFilter, now);
  const overWeek = (weekSums.income > 0 && weekSums.ratio > limitRatio) || (weekSums.income <= 0 && weekSums.expense > 0);
  const overMonth = (monthSums.income > 0 && monthSums.ratio > limitRatio) || (monthSums.income <= 0 && monthSums.expense > 0);
  const overAny = overWeek || overMonth;
  const borderColor = overAny ? 'var(--error)' : 'var(--success, #1f7a45)';
  const badgeBg = overAny ? '#fde8e8' : '#e8f7ee';
  const badgeColor = overAny ? 'var(--error)' : '#1f7a45';
  const badgeText = overAny ? 'ATENÇÃO: LIMITE ULTRAPASSADO' : 'DENTRO DO LIMITE';

  const cardHtml = `
    <div class="card" style="border-left:4px solid ${borderColor}; margin-bottom:12px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
        <div>
          <h3 class="card-title" style="margin:0;">Indicador de Despesas <span style="font-weight:400; color:var(--text-muted); font-size:12px;">${label ? ('— ' + esc(label)) : ''}</span></h3>
          <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">Alerta (sem bloqueio): compara despesas x receitas. Limite configurado: <strong>${limitPct}%</strong>.</div>
        </div>
        <span style="font-size:11px; font-weight:700; padding:4px 10px; border-radius:999px; background:${badgeBg}; color:${badgeColor};">${badgeText}</span>
      </div>
      <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(220px,1fr)); gap:10px; margin-top:12px;">
        <div id="expenseIndWeekCard" style="border:1px solid var(--border,#e5e7eb); border-radius:10px; padding:12px; background:var(--bg,#fff);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="font-weight:700; color:var(--text);">Semana atual</div>
            <span id="expenseIndWeekPct" style="font-size:20px; font-weight:800; color:var(--primary);">0%</span>
          </div>
          <div style="height:8px; background:#e5e7eb; border-radius:999px; overflow:hidden; margin:8px 0;">
            <div id="expenseIndWeekBarFill" style="height:100%; width:0%; background:var(--primary); border-radius:999px;"></div>
          </div>
          <div style="font-size:12px; color:var(--text-muted); line-height:1.5;">
            <div>Receitas: <strong id="expenseIndWeekIncome">R$ 0,00</strong></div>
            <div>Despesas: <strong id="expenseIndWeekExpense">R$ 0,00</strong></div>
            <div>Saldo: <strong id="expenseIndWeekBalance">R$ 0,00</strong></div>
          </div>
          <div id="expenseIndWeekNote" style="margin-top:8px; font-size:11px; color:var(--text-muted);"></div>
        </div>
        <div id="expenseIndMonthCard" style="border:1px solid var(--border,#e5e7eb); border-radius:10px; padding:12px; background:var(--bg,#fff);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="font-weight:700; color:var(--text);">Mês acumulado</div>
            <span id="expenseIndMonthPct" style="font-size:20px; font-weight:800; color:var(--primary);">0%</span>
          </div>
          <div style="height:8px; background:#e5e7eb; border-radius:999px; overflow:hidden; margin:8px 0;">
            <div id="expenseIndMonthBarFill" style="height:100%; width:0%; background:var(--primary); border-radius:999px;"></div>
          </div>
          <div style="font-size:12px; color:var(--text-muted); line-height:1.5;">
            <div>Receitas: <strong id="expenseIndMonthIncome">R$ 0,00</strong></div>
            <div>Despesas: <strong id="expenseIndMonthExpense">R$ 0,00</strong></div>
            <div>Saldo: <strong id="expenseIndMonthBalance">R$ 0,00</strong></div>
          </div>
          <div id="expenseIndMonthNote" style="margin-top:8px; font-size:11px; color:var(--text-muted);"></div>
        </div>
      </div>
      <div style="margin-top:10px; font-size:11px; color:var(--text-muted);">Cálculo: despesas / receitas do período. Limite atual: ${limitPct}% (configurado pela sede). Quando não há receitas, qualquer despesa é sinalizada.</div>
    </div>`;

  // Renderiza no mount da tela ativa; se não houver, usa o primeiro. Limpa os demais para evitar IDs duplicados.
  const activeMount = mounts.find(m => m.closest('.screen')?.classList.contains('active')) || mounts[0];
  mounts.forEach(m => { m.innerHTML = (m === activeMount) ? cardHtml : ''; });

  _setExpenseIndicatorCard('expenseIndWeek', weekSums, limitRatio);
  _setExpenseIndicatorCard('expenseIndMonth', monthSums, limitRatio);
}


function dateKey(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
function weekStartDate(d) { return startOfWeekMonday(d); }
function weekKeyOf(d) { return dateKey(startOfWeekMonday(d)); }

// Segunda-feira da semana exibida na tela (conforme weekOffset)
function displayedWeekStart() {
  const base = new Date();
  base.setDate(base.getDate() + weekOffset * 7);
  return startOfWeekMonday(base);
}

function weekBounds(weekStart) {
  const start = new Date(weekStart); start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(start.getDate() + 6); end.setHours(23, 59, 59, 999);
  return { start, end };
}

function scopeCong(sectorId, congregationId) {
  return (x) => x.sectorId === sectorId && x.congregationId === congregationId;
}
function scopeSector(sectorId) {
  return (x) => x.sectorId === sectorId;
}

// Formas de pagamento (entradas: dinheiro/pix/cartao; saídas: dinheiro/pix/outros)
const PAYMENT_LABELS = { dinheiro: 'Dinheiro', pix: 'PIX', cartao: 'Cartão/POS', outros: 'Outros' };
const PAYMENT_LABELS_IN = { dinheiro: 'Dinheiro (espécie)', pix: 'PIX', cartao: 'Cartão/POS' };
function paymentLabel(p) { return PAYMENT_LABELS[p] || p || 'ÔÇö'; }
function receiptPayment(r) { return (r && r.payment) || 'dinheiro'; }
function expensePayment(e) { return (e && e.payment) || 'dinheiro'; }
function sumByPayment(arr, getPay) {
  const acc = {};
  arr.forEach(x => { const p = getPay(x); acc[p] = (acc[p] || 0) + x.value; });
  return acc;
}
function sumValues(obj) { return Object.values(obj).reduce((a, b) => a + b, 0); }

// Totais da semana (seg-dom) para um filtro de escopo
function weekSumsFor(scopeFilter, anyDateInWeek) {
  const { start, end } = weekBounds(weekStartDate(anyDateInWeek));
  const inR = (d) => { const t = new Date(d).getTime(); return t >= start.getTime() && t <= end.getTime(); };
  const income = confirmedOnly(Storage.getReceipts().filter(r => inR(r.date) && scopeFilter(r))).reduce((s, r) => s + r.value, 0);
  const expense = countableExpenses(Storage.getExpenses().filter(e => inR(e.date) && scopeFilter(e))).reduce((s, e) => s + e.value, 0);
  const ratio = income > 0 ? expense / income : (expense > 0 ? 1 : 0);
  return { income, expense, balance: income - expense, ratio, exceeded: expense > income * EXPENSE_LIMIT_RATIO };
}

function monthBounds(anyDate) {
  const d = new Date(anyDate);
  const start = new Date(d.getFullYear(), d.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

function monthSumsFor(scopeFilter, anyDate) {
  const { start, end } = monthBounds(anyDate || new Date());
  const inR = (d) => { const t = new Date(d).getTime(); return t >= start.getTime() && t <= end.getTime(); };
  const income = confirmedOnly(Storage.getReceipts().filter(r => inR(r.date) && scopeFilter(r))).reduce((s, r) => s + r.value, 0);
  const expense = countableExpenses(Storage.getExpenses().filter(e => inR(e.date) && scopeFilter(e))).reduce((s, e) => s + e.value, 0);
  const ratio = income > 0 ? expense / income : (expense > 0 ? 1 : 0);
  return { income, expense, balance: income - expense, ratio };
}

// ---- Fechamentos persistidos ----
function _sameId(a,b){ if (a == null && b == null) return true; if (a == null || b == null) return false; return String(a) === String(b); }
function getClosureFor(scope, sectorId, congregationId, anyDateInWeek) {
  const wk = weekKeyOf(anyDateInWeek);
  return (Storage.getWeekClosures()||[]).find(c => {
    if (c.scope !== scope) return false;
    const cWk = (typeof c.weekStart === 'string' && /^\d{4}-\d{2}-\d{2}/.test(c.weekStart)) ? c.weekStart.slice(0,10) : weekKeyOf(c.weekStart);
    if (cWk !== wk) return false;
    if (!_sameId(c.sectorId, sectorId)) return false;
    if (congregationId == null || congregationId === undefined) return c.congregationId == null;
    return _sameId(c.congregationId, congregationId);
  });
}

function buildClosure(scope, sectorId, congregationId, sums, justification, weekRef) {
  const wk = weekKeyOf(weekRef || displayedWeekStart());
  return {
    id: `wk_${wk}_${scope}_${sectorId}_${congregationId == null ? 'all' : congregationId}`,
    weekStart: wk,
    scope, sectorId, congregationId: congregationId == null ? null : congregationId,
    income: sums.income, expense: sums.expense, balance: sums.balance,
    ratio: sums.ratio, limit: EXPENSE_LIMIT_RATIO, exceeded: sums.exceeded,
    justification: justification || '',
    status: 'closed',
    closedBy: currentUser.name, closedAt: new Date().toISOString(),
    validatedBy: null, validatedAt: null
  };
}

// ---- Alertas de extrapolo (destinados ao admin sede) ----
function alertIdFor(scope, sectorId, congregationId, wk) {
  const c = (congregationId == null) ? 'all' : congregationId;
  return `exc_${wk}_${scope}_${sectorId}_${c}`;
}

function registerExcessAlert(scope, sectorId, congregationId, anyDateInWeek, sums, justification) {
  const wk = weekKeyOf(anyDateInWeek);
  const id = alertIdFor(scope, sectorId, congregationId, wk);
  const existing = Storage.getAlerts().find(a => a.id === id);
  const alert = existing || {
    id, type: 'excedente_despesa', weekStart: wk, scope, sectorId,
    congregationId: congregationId == null ? null : congregationId,
    createdAt: new Date().toISOString(), createdBy: currentUser?.name || '', read: false
  };
  alert.income = sums.income;
  alert.expense = sums.expense;
  alert.ratio = sums.ratio;
  alert.limit = EXPENSE_LIMIT_RATIO;
  if (justification) alert.justification = justification;
  alert.updatedAt = new Date().toISOString();
  Storage.saveAlert(alert);
  return alert;
}

// ---- Alerta de cadastro pendente (pessoa criada no balcão, aguardando o membro completar no app) ----
function pendingAlertIdFor(memberCode) { return 'pend_' + memberCode; }

function registerPendingRegistrationAlert(person) {
  const id = pendingAlertIdFor(person.memberCode);
  const alert = {
    id, type: 'cadastro_pendente', read: false,
    name: person.name, memberCode: person.memberCode,
    sectorId: person.sectorId, congregationId: person.congregationId,
    createdAt: new Date().toISOString(),
    createdBy: currentUser?.name || '',
    updatedAt: new Date().toISOString(),
  };
  Storage.saveAlert(alert);
  renderAdminAlerts();
  return alert;
}

// ---- UI: painel de fechamento por perfil ----
function statusBadge(st) {
  if (st === 'validated') return '<span style="background:var(--success); color:white; padding:2px 8px; border-radius:10px; font-size:11px;">Validada</span>';
  if (st === 'closed') return '<span style="background:var(--gold,#D4A843); color:#1A1A1A; padding:2px 8px; border-radius:10px; font-size:11px;">Fechada</span>';
  return '<span style="background:#ccc; color:#333; padding:2px 8px; border-radius:10px; font-size:11px;">Aberta</span>';
}

// ============ M├ôDULO SEDE: RECEBIMENTO SEMANAL DOS SETORES ============
// Mostra, para as últimas semanas, quais congregações ainda estão em aberto e
// quais já fecharam/prestaram contas, nos dois estágios:
//   congregação -> setor (fechamento/validação)
//   setor -> sede        (prestação de contas)
let weeklyOverview = null;
let weeklyOverviewLoading = false;

function canSeeWeeklyOverview() {
  const role = currentUser?.role;
  return role === 'sede' || role === 'tesoureiro_setor' || role === 'tesoureiro_congregacao';
}

async function loadWeeklyOverview(force) {
  const card = $('weeklyOverviewCard');
  if (!card) return;
  if (!canSeeWeeklyOverview()) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  const list = $('weeklyOverviewList');
  if (!HAS_FETCH_MODE()) {
    if (list) list.innerHTML = '<div style="font-size:12px; color:var(--text-muted);">Visão geral disponível quando conectado ao servidor.</div>';
    return;
  }
  if (weeklyOverviewLoading) return;
  if (!force && weeklyOverview) { renderWeeklyOverview(); return; }
  weeklyOverviewLoading = true;
  if (list && !weeklyOverview) list.innerHTML = '<div style="font-size:12px; color:var(--text-muted);">Carregando semanas⬦</div>';
  try {
    const out = await Api.get('/api/closures/overview?weeks=8');
    weeklyOverview = out;
    renderWeeklyOverview();
  } catch (e) {
    if (list) list.innerHTML = `<div style="font-size:12px; color:var(--error);">Não foi possível carregar a visão geral: ${esc(e.message || 'erro')}</div>`;
  } finally {
    weeklyOverviewLoading = false;
  }
}

function overviewWeekStatusPill(week) {
  if (week.isCurrent) return '<span style="background:var(--primary); color:white; padding:1px 8px; border-radius:10px; font-size:10px; margin-left:6px;">atual</span>';
  return '';
}

function overviewClosureById(id) {
  for (const w of (weeklyOverview?.weeks || [])) {
    for (const s of (w.sectors || [])) {
      if (s.closure && s.closure.id === id) return s.closure;
      for (const c of (s.congregations || [])) {
        if (c.closure && c.closure.id === id) return c.closure;
      }
    }
  }
  return null;
}

function overviewCongActions(sec, cong, week) {
  const role = currentUser?.role;
  const wk = week.weekStart;
  const st = cong.status;
  const btn = (label, color, call) => `<button type="button" class="btn btn-ghost" style="padding:3px 8px; font-size:11px; ${color ? 'color:' + color + ';' : ''}" onclick="${call}">${label}</button>`;
  const parts = [];
  if (role === 'tesoureiro_congregacao') {
    if (st === 'open') parts.push(btn('Fechar', '', `overviewCloseCongregation(${sec.sectorId}, ${cong.id}, '${wk}')`));
    return parts.join(' ');
  }
  if (st === 'open') parts.push(btn('Fechar', '', `overviewCloseCongregation(${sec.sectorId}, ${cong.id}, '${wk}')`));
  if (st === 'closed' && cong.closure) parts.push(btn('Validar', '', `overviewValidateCongregation('${cong.closure.id}', '${wk}')`));
  if (st !== 'open' && cong.closure) parts.push(btn('Reabrir', 'var(--error)', `overviewReopenClosure('${cong.closure.id}', '${wk}')`));
  return parts.join(' ');
}

function overviewCongRow(sec, cong, week) {
  const badge = statusBadge(cong.status);
  const pct = Math.round((cong.ratio || 0) * 100);
  const money = cong.hasMovement
    ? `Rec. ${fmtMoney(cong.income)} ⬢ Desp. ${fmtMoney(cong.expense)} ⬢ ${pct}%`
    : 'Sem movimentos na semana';
  return `<div class="list-item" style="align-items:flex-start; padding:8px 0;">
    <div class="list-item-info">
      <div class="list-item-title" style="font-size:13px;">${esc(cong.code)} ÔÇö ${esc(cong.name)}</div>
      <div class="list-item-sub">${money}${cong.exceeded ? ' ⬢ <span style="color:var(--error); font-weight:700;">EXCEDEU 40%</span>' : ''}</div>
    </div>
    <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
      <div>${badge}</div>
      <div>${overviewCongActions(sec, cong, week)}</div>
    </div>
  </div>`;
}

function overviewSectorBlock(sec, week) {
  const role = currentUser?.role;
  const isSede = role === 'sede';
  const wk = week.weekStart;
  // O setor não visualiza o andamento da prestação na sede (instância superior).
  const p = isSede ? sec.prestacao : null;
  const toSedeHtml = isSede
    ? `<div style="margin-top:2px;">Setor ÔåÆ sede: ${p ? statusBadgePrestacao(p.status) : statusBadgePrestacao('open')}</div>`
    : '';
  const allValidated = sec.totals.congregations > 0 && sec.totals.validated === sec.totals.congregations;
  const congRows = (sec.congregations || []).map(cong => overviewCongRow(sec, cong, week)).join('')
    || '<div style="font-size:12px; color:var(--text-muted); padding:6px 0;">Nenhuma congregação no escopo.</div>';

  let prestActions = '';
  if (isSede && p) {
    const b = (label, color, call) => `<button type="button" class="btn btn-ghost" style="padding:4px 10px; font-size:11px; ${color ? 'color:' + color + ';' : ''}" onclick="${call}">${label}</button>`;
    if (p.status === 'submitted') {
      prestActions = `${b('Aprovar', '', `overviewApprovePrestacao('${p.id}')`)} ${b('Rejeitar', 'var(--error)', `overviewRejectPrestacao('${p.id}')`)}`;
    } else if (p.status === 'approved') {
      prestActions = b('Confirmar recebimento', '', `overviewReceivePrestacao('${p.id}')`);
    } else if (p.status === 'received' || p.status === 'rejected' || p.status === 'open') {
      prestActions = b('Reabrir prestação', '', `overviewReopenPrestacao('${p.id}')`);
    }
  }

  let sectorActions = '';
  if (!sec.closure) {
    const canClose = role === 'sede' || (role === 'tesoureiro_setor' && allValidated);
    if (canClose) {
      sectorActions = `<button type="button" class="btn btn-outline" style="padding:4px 10px; font-size:11px;" onclick="overviewCloseSector(${sec.sectorId}, '${wk}')">Fechar semana do setor</button>`;
    } else if (role === 'tesoureiro_setor') {
      sectorActions = `<span style="font-size:11px; color:var(--text-muted);">Fechamento do setor aguarda ${sec.totals.congregations - sec.totals.validated} validação(ões)</span>`;
    }
  } else if (role === 'sede') {
    sectorActions = `<button type="button" class="btn btn-ghost" style="padding:4px 10px; font-size:11px; color:var(--error);" onclick="overviewReopenClosure('${sec.closure.id}', '${wk}')">Reabrir semana do setor</button>`;
  }

  return `<div style="border:1px solid #eee; border-radius:10px; padding:10px; margin-top:8px; background:#fff;">
    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
      <div>
        <div style="font-size:12px; color:var(--text-muted);">${wk ? esc(wk.label) : ''}${period ? ' ÔÇó ' + period : ''}</div>
        <div style="font-size:11px; color:var(--text-muted);">Congregações: ${sec.totals.open} aberta(s) ⬢ ${sec.totals.closed} fechada(s) ⬢ ${sec.totals.validated} validada(s)</div>
      </div>
      <div style="text-align:right; font-size:11px;">
        <div>Congrega├º├úo ÔåÆ setor: ${statusBadge(sec.sectorStatus)}</div>
        ${toSedeHtml}
      </div>
    </div>
    <div style="margin-top:6px;">${congRows}</div>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; border-top:1px solid #f0f0f0; margin-top:6px; padding-top:8px;">
      <div style="font-size:11px; color:var(--text-muted);">${sectorActions}</div>
      <div style="display:flex; gap:6px; flex-wrap:wrap;">${prestActions}</div>
    </div>
  </div>`;
}

function overviewWeekBlock(week) {
  const t = week.totals || { open: 0, closed: 0, validated: 0, sectors: 0, sectorsReceived: 0 };
  const role = currentUser && currentUser.role;
  const isCong = role === 'tesoureiro_congregacao';
  const isSede = role === 'sede';

  // Congrega├º├úo v├¬ somente a pr├│pria congrega├º├úo ÔÇö sem r├│tulo/totais de setor.
  // Setor vê somente o próprio setor — sem movimentação da sede.
  const rowsHtml = (week.sectors || []).map(sec => {
    if (isCong) return (sec.congregations || []).map(cong => overviewCongRow(sec, cong, week)).join('');
    return overviewSectorBlock(sec, week);
  }).join('') || `<div style="font-size:12px; color:var(--text-muted);">Nenhum registro no seu escopo.</div>`;
  const sedeCounts = isSede
    ? `<div style="color:var(--text-muted);">Setores recebidos pela sede: ${t.sectorsReceived}/${t.sectors}</div>`
    : '';

  return `<details ${week.isCurrent ? 'open' : ''} style="border:1px solid var(--border,#e5e7eb); border-radius:10px; padding:10px; margin-bottom:10px; background:#fafafa;">
    <summary style="cursor:pointer; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
      <div>
        <div style="font-weight:700; color:var(--primary);">${esc(week.label)}${overviewWeekStatusPill(week)}</div>
        <div style="font-size:11px; color:var(--text-muted);">${weekRangeLabel(week.periodStart, week.periodEnd)}</div>
      </div>
      <div style="text-align:right; font-size:11px;">
        <span style="color:${t.open ? 'var(--gold,#D4A843)' : 'var(--success)'}; font-weight:700;">${t.open} em aberto</span>
        ⬢ ${t.closed} fechada(s) ⬢ ${t.validated} validada(s)
        ${sedeCounts}
      </div>
    </summary>
    <div style="margin-top:10px;">${rowsHtml}</div>
  </details>`;
}

function renderWeeklyOverview() {
  const list = $('weeklyOverviewList');
  const meta = $('weeklyOverviewMeta');
  if (!list) return;
  if (!weeklyOverview || !weeklyOverview.weeks || !weeklyOverview.weeks.length) {
    list.innerHTML = '<div style="font-size:12px; color:var(--text-muted);">Nenhuma semana para exibir.</div>';
    if (meta) meta.textContent = 'ÔÇö';
    return;
  }
  if (meta) {
    meta.textContent = `├Ültimas ${weeklyOverview.weeks.length} semanas ÔÇó refer├¬ncia ${weeklyOverview.anchorWeekNumber}/${weeklyOverview.anchorWeekYear}`;
  }
  list.innerHTML = weeklyOverview.weeks.map(overviewWeekBlock).join('');
}

async function refreshAfterOverviewAction() {
  try { await loadWeeklyOverview(true); } catch (e) { /* mantém o que já está na tela */ }
  adminWeeklyData = null;
  const awrScreen = $('screenAdminWeeklyReceipts');
  if (awrScreen && awrScreen.classList.contains('active')) renderAdminWeeklyReceipts(true);
  if (canViewWeekly(currentUser)) {
    try { await refreshWeekClosures(displayedWeekStart()); } catch (e) { /* mantém cache */ }
    try { await refreshPrestacoes(displayedWeekStart()); } catch (e) { /* mantém cache */ }
    renderWeeklyCloseRaw();
  }
}

async function overviewCloseCongregation(sectorId, congregationId, weekIso) {
  if (!canManageClosureScope(sectorId) && currentUser?.role !== 'tesoureiro_congregacao') {
    return showToast('Sem permissão para fechar esta congregação', 'error');
  }
  let justification = '';
  const w = (weeklyOverview?.weeks || []).find(x => x.weekStart === weekIso);
  const sec = w?.sectors.find(s => s.sectorId === sectorId);
  const cong = sec?.congregations.find(c => c.id === congregationId);
  if (cong?.exceeded) {
    justification = promptJustification('Despesas excederam 40% das receitas. Justifique o excedente:');
    if (!justification) return showToast('Justificativa obrigatória para fechar o excedente', 'error');
  }
  try {
    await Api.post('/api/closures/close', { scope: 'congregacao', week: weekIso, congregationId, justification });
    showToast('Semana da congregação fechada', 'success');
    await refreshAfterOverviewAction();
  } catch (e) { apiErrorToast(e); }
}

async function overviewValidateCongregation(closureId, weekIso) {
  const cl = overviewClosureById(closureId);
  let justification = cl?.justification || '';
  if (cl?.exceeded && !justification) {
    justification = promptJustification('Despesas excederam 40% das receitas. Justifique o excedente autorizado:');
    if (!justification) return showToast('Justificativa obrigatória para validar o excedente', 'error');
  }
  try {
    await Api.post('/api/closures/' + encodeURIComponent(closureId) + '/validate', { justification });
    showToast('Fechamento da congregação validado', 'success');
    await refreshAfterOverviewAction();
  } catch (e) { apiErrorToast(e); }
}

async function overviewReopenClosure(closureId, weekIso) {
  showModal('Reabrir fechamento', 'Reabrir este fechamento? Se for de uma congregação, o fechamento do setor também será reaberto.', async () => {
    try {
      await Api.post('/api/closures/' + encodeURIComponent(closureId) + '/reopen');
      showToast('Fechamento reaberto', 'success');
      await refreshAfterOverviewAction();
    } catch (e) { apiErrorToast(e); }
  });
}

async function overviewCloseSector(sectorId, weekIso) {
  if (!canManageClosureScope(sectorId)) return showToast('Sem permissão para fechar este setor', 'error');
  try {
    await Api.post('/api/closures/close', { scope: 'setor', week: weekIso, sectorId });
    showToast('Semana do setor fechada', 'success');
    await refreshAfterOverviewAction();
  } catch (e) { apiErrorToast(e); }
}

async function overviewPrestacaoAction(id, action, note) {
  try {
    await Api.post('/api/prestacoes/' + encodeURIComponent(id) + '/' + action, note ? { note } : {});
    showToast('Prestação atualizada', 'success');
    await refreshAfterOverviewAction();
  } catch (e) { apiErrorToast(e); }
}
async function overviewApprovePrestacao(id) { return overviewPrestacaoAction(id, 'approve'); }
async function overviewReceivePrestacao(id) {
  const p = (Storage.getPrestacoes()||[]).find(x => String(x.serverId||x.id) === String(id) || String(x.id) === String(id));
  const suggested = p ? Number(p.amountSentToSede || 0) : 0;
  const raw = window.prompt('Valor recebido para quita??o (R$). Se n?o foi enviado/recebido, informe 0 para ficar negativo/acumulado:', String(suggested.toFixed(2)));
  if (raw === null) return;
  const amountReceivedBySede = Math.max(0, parseFloat(String(raw).replace(',','.')) || 0);
  const note = window.prompt('Observa??o do recebimento (opcional):', (p && p.receivedNote) || '') || '';
  try {
    await Api.post('/api/prestacoes/' + encodeURIComponent(id) + '/receive', { note, amountReceivedBySede });
    showToast('Recebimento confirmado. Saldo devedor acumulado atualizado.', 'success');
    await refreshAfterOverviewAction();
  } catch (e) { apiErrorToast(e); }
}
async function overviewReopenPrestacao(id) {
  showModal('Reabrir prestação', 'Reabrir a prestação deste setor para ajustes?', async () => {
    await overviewPrestacaoAction(id, 'reopen');
  });
}
async function overviewRejectPrestacao(id) {
  const note = promptJustification('Motivo da rejeição / ajuste necessário:');
  if (!note) return showToast('Informe o motivo da rejeição', 'error');
  return overviewPrestacaoAction(id, 'reject', note);
}

// ============ SEDE: RECEPCIONAR FECHAMENTOS SEMANAIS ============
let adminWeeklyOffset = 0;
let adminWeeklyData = null;
let adminWeeklyLoading = false;

function adminWeeklyWeekStart() {
  const base = new Date();
  base.setDate(base.getDate() + adminWeeklyOffset * 7);
  return startOfWeekMonday(base);
}
function shiftAdminWeekly(n) { adminWeeklyOffset += n; adminWeeklyData = null; renderAdminWeeklyReceipts(); }
function goCurrentAdminWeekly() { adminWeeklyOffset = 0; adminWeeklyData = null; renderAdminWeeklyReceipts(); }

async function renderAdminWeeklyReceipts(force) {
  if (!currentUser || currentUser.role !== 'sede') {
    showToast('Acesso restrito à sede', 'error');
    return navigate('screenDashboard');
  }
  const week = adminWeeklyWeekStart();
  const { start, end } = weekBounds(week);
  const label = $('adminWeeklyLabel');
  if (label) label.textContent = weekLabelWithNumber(start, end);

  if (!HAS_FETCH_MODE()) {
    if ($('awrTable')) $('awrTable').innerHTML = '<tr><td colspan="7" style="padding:10px; text-align:center; color:var(--text-muted);">Disponível quando conectado ao servidor.</td></tr>';
    return;
  }
  if (adminWeeklyLoading) return;
  const wkKey = weekKeyFromAny(week);
  if (!force && adminWeeklyData && adminWeeklyData.weekKey === wkKey) {
    renderAdminWeeklyTable();
    return;
  }
  adminWeeklyLoading = true;
  if ($('awrTable')) $('awrTable').innerHTML = '<tr><td colspan="7" style="padding:10px; text-align:center; color:var(--text-muted);">Carregando⬦</td></tr>';
  try {
    const out = await Api.get('/api/closures/overview?weeks=1&week=' + encodeURIComponent(wkKey));
    adminWeeklyData = { weekKey: wkKey, week: (out.weeks && out.weeks[0]) || null };
    renderAdminWeeklyTable();
  } catch (e) {
    if ($('awrTable')) $('awrTable').innerHTML = `<tr><td colspan="7" style="padding:10px; text-align:center; color:var(--error);">${esc(e.message || 'Falha ao carregar')}</td></tr>`;
  } finally {
    adminWeeklyLoading = false;
  }
}

function renderAdminWeeklyTable() {
  const wk = adminWeeklyData?.week;
  const tbody = $('awrTable');
  if (!wk || !tbody) return;
  const sectors = wk.sectors || [];
  let submitted = 0, received = 0, pending = 0;
  const rows = sectors.map(sec => {
    const p = sec.prestacao;
    const status = p ? p.status : 'open';
    if (status === 'submitted') submitted++;
    if (status === 'received') received++;
    if (status !== 'received') pending++;
  const sentAt = p && p.submittedAt ? new Date(p.submittedAt).toLocaleString('pt-BR') : '';
    const recvAt = p && p.receivedAt ? new Date(p.receivedAt).toLocaleString('pt-BR')
      : (p && status === 'received' && p.reviewedAt ? new Date(p.reviewedAt).toLocaleString('pt-BR') : 'ÔÇö');
    const b = (label, color, call) => `<button type="button" class="btn btn-ghost" style="padding:3px 8px; font-size:11px; ${color ? 'color:' + color + ';' : ''}" onclick="${call}">${label}</button>`;
    let actions = '<span style="font-size:11px; color:var(--text-muted);">Sem prestação</span>';
    if (p) {
      if (status === 'submitted') actions = `${b('Aprovar', '', `overviewApprovePrestacao('${p.id}')`)} ${b('Rejeitar', 'var(--error)', `overviewRejectPrestacao('${p.id}')`)}`;
      else if (status === 'approved') actions = b('Receber', '', `overviewReceivePrestacao('${p.id}')`);
      else actions = b('Reabrir', '', `overviewReopenPrestacao('${p.id}')`);
    }
    return `<tr>
      <td style="padding:6px; border:1px solid var(--border);">${esc(c.code)} ÔÇö ${esc(c.name)}</td>
      <td style="padding:8px; border:1px solid var(--border); text-align:center;">${statusBadgePrestacao(status)}</td>
      <td style="padding:6px; border:1px solid var(--border); text-align:center; color:${c.exceeded ? 'var(--error)' : 'inherit'};">${Math.round(sedeNum(c.ratio) * 100)}%${c.exceeded ? ' ÔÜá' : ''}</td>
      <td style="padding:6px; border:1px solid var(--border); text-align:center; color:${c.exceeded ? 'var(--error)' : 'inherit'};">${Math.round(sedeNum(c.ratio) * 100)}%${c.exceeded ? ' ÔÜá' : ''}</td>
      <td style="padding:8px; border:1px solid var(--border); text-align:center;">${sentAt}</td>
      <td style="padding:8px; border:1px solid var(--border); text-align:center;">${recvAt}</td>
      <td style="padding:8px; border:1px solid var(--border); text-align:center; white-space:nowrap;">${actions}</td>
    </tr>`;
  }).join('');
  tbody.innerHTML = rows || '<tr><td colspan="7" style="padding:10px; text-align:center; color:var(--text-muted);">Nenhum setor.</td></tr>';
  if ($('awrTotal')) $('awrTotal').textContent = sectors.length;
  if ($('awrSubmitted')) $('awrSubmitted').textContent = submitted;
  if ($('awrClosed')) $('awrClosed').textContent = received;
  if ($('awrPending')) $('awrPending').textContent = pending;
  if ($('adminWeeklyMeta')) $('adminWeeklyMeta').textContent = wk.label ? `⬢ ${wk.label}` : '';
}

// ============ PRESTA├ç├âO DE CONTAS SEMANAL (DINHEIRO x PIX/POS) ============
// Tela dedicada para o tesoureiro da sede conferir o relatório de cada setor:
// - setores em aberto, enviados, recepcionados e com divergência de batimento;
// - batimento caixa/PIX (esperado pelo movimento x declarado pelo setor);
// - comprovantes de repasse/PIX e ações de aprovar, receber, devolver e reabrir.
let sedeWeekOffset = 0;
let sedeData = null; // { weekKey, week }
let sedeLoading = false;
let sedeFilter = 'pending';
let sedeSearchTerm = '';
let sedeSelectedSectorId = null;
const SEDE_TOLERANCE = 0.01;

function sedeWeekStart() {
  const base = new Date();
  base.setDate(base.getDate() + sedeWeekOffset * 7);
  return startOfWeekMonday(base);
}
function shiftSedeWeek(n) { sedeWeekOffset += n; sedeData = null; renderSedeModule(true); }
function goCurrentSedeWeek() { sedeWeekOffset = 0; sedeData = null; renderSedeModule(true); }
function setSedeFilter(f) { sedeFilter = f; renderSedeScreen(); }
function setSedeSearch(v) { sedeSearchTerm = v || ''; renderSedeSectorList(); }

function sedeNum(v) { const n = Number(v); return Number.isFinite(n) ? n : 0; }
function money(v) { return fmtMoney(sedeNum(v)); }

function sedeWeekSectors() {
  return (sedeData && sedeData.week && sedeData.week.sectors) || [];
}

// Situação do setor no estágio setor -> sede (prestação de contas).
function sedeSectorState(sec) {
  const p = sec.prestacao;
  const st = p ? p.status : 'open';
  if (st === 'received') return { key: 'received', label: 'Recepcionado', color: 'var(--success)', bg: '#e8f5e9' };
  if (st === 'approved') return '<span style="background:var(--success); color:white; padding:2px 8px; border-radius:10px; font-size:11px;">Aprovada</span>';
  if (st === 'submitted') return '<span style="background:var(--gold,#D4A843); color:#1A1A1A; padding:2px 8px; border-radius:10px; font-size:11px;">Enviada (aguardando sede)</span>';
  if (st === 'rejected') return { key: 'rejected', label: 'Devolvido ao setor', color: 'var(--error)', bg: '#ffebee' };
  if (sec.closure) return { key: 'closed', label: 'Fechado ÔÇö sem presta├º├úo', color: '#6d4c41', bg: '#efebe9' };
  return { key: 'open', label: 'Em aberto', color: '#616161', bg: '#f5f5f5' };
}

// Batimento esperado x declarado (caixa e PIX/POS) a partir do snapshot do envio.
function sedeBatimento(sec) {
  const p = sec.prestacao;
  const incomeBy = (p && p.incomeBy) || {};
  const expenseBy = (p && p.expenseBy) || {};
  const expCash = sedeNum(incomeBy.dinheiro) - sedeNum(expenseBy.dinheiro);
  const expPix = (sedeNum(incomeBy.pix) + sedeNum(incomeBy.cartao))
    - (sedeNum(expenseBy.pix) + sedeNum(expenseBy.cartao));
  const declCash = p ? sedeNum(p.declaredCash) : null;
  const declPix = p ? sedeNum(p.declaredPix) : null;
  const diffCash = declCash == null ? null : declCash - expCash;
  const diffPix = declPix == null ? null : declPix - expPix;
  const hasDivergence = p != null && (
    (diffCash != null && Math.abs(diffCash) > SEDE_TOLERANCE) ||
    (diffPix != null && Math.abs(diffPix) > SEDE_TOLERANCE)
  );
  const income = Object.values(incomeBy).reduce((a, b) => a + sedeNum(b), 0);
  const expense = Object.values(expenseBy).reduce((a, b) => a + sedeNum(b), 0);
  return { expCash, expPix, declCash, declPix, diffCash, diffPix, hasDivergence, income, expense, balance: income - expense };
}

async function renderSedeModule(force) {
  if (!currentUser || currentUser.role !== 'sede') {
    showToast('Acesso restrito à sede', 'error');
    return navigate('screenDashboard');
  }
  const week = sedeWeekStart();
  const { start, end } = weekBounds(week);
  if ($('sedeWeekLabel')) $('sedeWeekLabel').textContent = weekLabelWithNumber(start, end);
  if (!HAS_FETCH_MODE()) {
    if ($('sedeSectorList')) $('sedeSectorList').innerHTML = '<div style="padding:12px; text-align:center; color:var(--text-muted);">Disponível quando conectado ao servidor.</div>';
    return;
  }
  if (sedeLoading) return;
  const wkKey = weekKeyFromAny(week);
  if (!force && sedeData && sedeData.weekKey === wkKey) { renderSedeScreen(); return; }
  sedeLoading = true;
  if ($('sedeSectorList')) $('sedeSectorList').innerHTML = '<div style="padding:12px; text-align:center; color:var(--text-muted);">Carregando setores da semana⬦</div>';
  try {
    const out = await Api.get('/api/closures/overview?weeks=1&week=' + encodeURIComponent(wkKey));
    sedeData = { weekKey: wkKey, week: (out.weeks && out.weeks[0]) || null };
    renderSedeScreen();
  } catch (e) {
    if ($('sedeSectorList')) $('sedeSectorList').innerHTML = `<div style="padding:12px; text-align:center; color:var(--error);">${esc(e.message || 'Falha ao carregar')}</div>`;
  } finally {
    sedeLoading = false;
  }
}

function renderSedeScreen() {
  const sectors = sedeWeekSectors();
  let open = 0, submitted = 0, received = 0, rejected = 0, divergences = 0, pendingCongs = 0;
  const totals = { cash: 0, pix: 0, income: 0, expense: 0 };
  sectors.forEach((sec) => {
    const st = sedeSectorState(sec).key;
    const b = sedeBatimento(sec);
    if (st === 'open' || st === 'closed') open++;
    if (st === 'submitted' || st === 'approved') submitted++;
    if (st === 'received') received++;
    if (st === 'rejected') rejected++;
    if (b.hasDivergence) divergences++;
    pendingCongs += (sec.totals && sec.totals.pending) || 0;
    if (sec.prestacao) {
      totals.cash += sedeNum(b.declCash);
      totals.pix += sedeNum(b.declPix);
      totals.income += b.income;
      totals.expense += b.expense;
    }
  });
  const set = (id, v) => { const el = $(id); if (el) el.textContent = String(v); };
  set('sedeKpiTotal', sectors.length);
  set('sedeKpiOpen', open);
  set('sedeKpiSubmitted', submitted);
  set('sedeKpiReceived', received);
  set('sedeKpiRejected', rejected);
  set('sedeKpiDivergence', divergences);
  set('sedeKpiPendingCongs', pendingCongs);
  const line = $('sedeTotalsLine');
  if (line) {
    line.innerHTML = `Prestações na semana: <strong>${money(totals.income)}</strong> em receitas e <strong style="color:var(--error);">${money(totals.expense)}</strong> em despesas ⬢ Declarado: caixa <strong>${money(totals.cash)}</strong> ⬢ PIX/POS <strong>${money(totals.pix)}</strong>`;
  }
  renderSedeFilterChips();
  renderSedeSectorList();
  renderSedeAttendance();
  const last = $('sedeLastUpdate');
  if (last) last.textContent = 'Atualizado às ' + new Date().toLocaleTimeString('pt-BR');
}

const SEDE_FILTERS = [
  { key: 'pending', label: 'Aguardando recepção' },
  { key: 'all', label: 'Todos' },
  { key: 'open', label: 'Em aberto' },
  { key: 'submitted', label: 'Enviados / devolvidos' },
  { key: 'received', label: 'Recepcionados' },
  { key: 'divergence', label: 'Divergências' },
];

function sedeMatchesFilter(sec, filter) {
  const st = sedeSectorState(sec).key;
  if (filter === 'all') return true;
  if (filter === 'pending') return st !== 'received';
  if (filter === 'open') return st === 'open' || st === 'closed';
  if (filter === 'submitted') return st === 'submitted' || st === 'approved' || st === 'rejected';
  if (filter === 'received') return st === 'received';
  if (filter === 'divergence') return sedeBatimento(sec).hasDivergence;
  return true;
}

function renderSedeFilterChips() {
  const box = $('sedeFilterChips');
  if (!box) return;
  const sectors = sedeWeekSectors();
  box.innerHTML = SEDE_FILTERS.map((f) => {
    const count = sectors.filter((sec) => sedeMatchesFilter(sec, f.key)).length;
    const active = sedeFilter === f.key;
    return `<button type="button" class="btn ${active ? 'btn-primary' : 'btn-outline'}" style="padding:5px 10px; font-size:12px; border-radius:999px;" onclick="setSedeFilter('${f.key}')">${f.label} (${count})</button>`;
  }).join('');
}

function renderSedeSectorList() {
  const box = $('sedeSectorList');
  if (!box) return;
  const sectors = sedeWeekSectors();
  if (!sectors.length) {
    box.innerHTML = '<div style="padding:16px; text-align:center; color:var(--text-muted);">Nenhum setor encontrado para esta semana.</div>';
    return;
  }
  const q = (sedeSearchTerm || '').trim().toLowerCase();
  const list = sectors.filter((sec) => {
    if (!sedeMatchesFilter(sec, sedeFilter)) return false;
    if (!q) return true;
    return String(sec.sectorName || '').toLowerCase().includes(q)
      || String(sec.sectorCode || '').toLowerCase().includes(q);
  });
  if (!list.length) {
    box.innerHTML = '<div style="padding:16px; text-align:center; color:var(--text-muted);">Nenhum setor neste filtro.</div>';
    return;
  }
  box.innerHTML = list.map((sec) => sedeSectorCardHtml(sec)).join('');
}

function sedeSectorCardHtml(sec) {
  const state = sedeSectorState(sec);
  const b = sedeBatimento(sec);
  const p = sec.prestacao;
  const t = sec.totals || {};
  const sentAt = p && p.submittedAt ? new Date(p.submittedAt).toLocaleString('pt-BR') : '';
  const recvAt = p && p.receivedAt ? new Date(p.receivedAt).toLocaleString('pt-BR') : '';
  const divTotal = Math.abs(sedeNum(b.diffCash)) + Math.abs(sedeNum(b.diffPix));
  const divChip = b.hasDivergence
    ? `<span style="background:#ffebee; color:var(--error); padding:2px 8px; border-radius:10px; font-size:11px; font-weight:700;">Divergência ${money(divTotal)}</span>`
    : '';
  const receiveBtn = p && (p.status === 'submitted' || p.status === 'approved')
    ? `<button type="button" class="btn btn-primary" style="padding:6px 10px; font-size:12px;" onclick="sedeQuickReceive('${esc(p.id)}')">Receber</button>`
    : '';
  return `<div style="border:1px solid var(--border); border-left:4px solid ${state.color}; border-radius:10px; padding:10px; margin-bottom:8px; background:#fff;">
    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
      <div style="flex:1; min-width:200px;">
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <strong>${esc(sec.sectorCode)} ÔÇö ${esc(sec.sectorName)}</strong>
          <span style="background:${state.bg}; color:${state.color}; padding:2px 8px; border-radius:10px; font-size:11px; font-weight:700;">${state.label}</span>
          ${divChip}
        </div>
        <div style="font-size:12px; color:var(--text-muted); margin-top:4px;">
          Congregações: ${sedeNum(t.validated)} validadas ⬢ ${sedeNum(t.closed)} fechadas ⬢ ${sedeNum(t.open)} abertas
          ${sentAt ? ` ⬢ Enviado em ${sentAt}` : ''}${recvAt ? ` ⬢ Recebido em ${recvAt}` : ''}
        </div>
        <div style="display:flex; gap:14px; flex-wrap:wrap; margin-top:6px; font-size:12px;">
          <span>Caixa: <strong>${p ? money(b.declCash) : 'ÔÇö'}</strong></span>
          <span>PIX/POS: <strong>${p ? money(b.declPix) : 'ÔÇö'}</strong></span>
          <span>Receitas: <strong>${money(b.income)}</strong></span>
          <span>Despesas: <strong style="color:var(--error);">${money(b.expense)}</strong></span>
        </div>
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
        <button type="button" class="btn btn-outline" style="padding:6px 10px; font-size:12px;" onclick="openSedeAttendance(${Number(sec.sectorId)})">${p ? 'Atender' : 'Ver setor'}</button>
        ${receiveBtn}
      </div>
    </div>
  </div>`;
}

function openSedeAttendance(sectorId) {
  sedeSelectedSectorId = Number(sectorId);
  renderSedeAttendance();
  const ov = $('sedeAttendanceOverlay');
  if (ov) ov.style.display = 'block';
  if (typeof document !== 'undefined' && document.body) document.body.style.overflow = 'hidden';
}

function closeSedeAttendance() {
  const ov = $('sedeAttendanceOverlay');
  if (ov) ov.style.display = 'none';
  if (typeof document !== 'undefined' && document.body) document.body.style.overflow = '';
  sedeSelectedSectorId = null;
}

function sedeDiffHtml(diff) {
  if (diff == null) return '<span style="color:var(--text-muted);">ÔÇö</span>';
  const ok = Math.abs(diff) <= SEDE_TOLERANCE;
  const color = ok ? 'var(--success)' : 'var(--error)';
  const sign = diff > 0 ? '+' : '';
  return `<span style="color:${color}; font-weight:700;">${sign}${money(diff)}</span>`;
}

function sedeProofLink(proof, label) {
  if (!proof || !proof.data) return '';
  let href = String(proof.data);
  if (!href.startsWith('data:')) {
    href = 'data:' + (proof.type || 'application/octet-stream') + ';base64,' + href;
  }
  return `<a class="btn btn-outline" style="padding:6px 10px; font-size:12px; text-decoration:none;" href="${esc(href)}" download="${esc(proof.name || label)}" target="_blank" rel="noopener">${esc(label)}</a>`;
}

function sedeCongregationRows(sec) {
  const congs = sec.congregations || [];
  if (!congs.length) return '<div style="font-size:13px; color:var(--text-muted);">Nenhuma congregação cadastrada neste setor.</div>';
  return `<div style="overflow-x:auto; margin-top:6px;"><table style="width:100%; border-collapse:collapse; font-size:12px;">
    <thead><tr style="background:var(--bg);">
      <th style="text-align:left; padding:6px; border:1px solid var(--border);">Congregação</th>
      <th style="text-align:center; padding:6px; border:1px solid var(--border);">Status</th>
      <th style="text-align:right; padding:6px; border:1px solid var(--border);">Receitas</th>
      <th style="text-align:right; padding:6px; border:1px solid var(--border);">Despesas</th>
      <th style="text-align:center; padding:6px; border:1px solid var(--border);">%</th>
    </tr></thead>
    <tbody>${congs.map((c) => `<tr>
      <td style="padding:4px 0;">${String(sec.id).padStart(2, '0')} ÔÇö ${sec.name}</td>
      <td style="padding:6px; border:1px solid var(--border); text-align:center;">${statusBadge(c.status)}</td>
      <td style="padding:6px; border:1px solid var(--border); text-align:right;">${money(c.income)}</td>
      <td style="padding:6px; border:1px solid var(--border); text-align:right; color:var(--error);">${money(c.expense)}</td>
      <td style="padding:4px 0;">${String(sec.id).padStart(2, '0')} ÔÇö ${sec.name}</td>
    </tr>`).join('')}</tbody>
  </table></div>`;
}

function renderSedeAttendance() {
  const card = $('sedeAttendanceCard');
  const ov = $('sedeAttendanceOverlay');
  if (!card || !ov) return;
  if (sedeSelectedSectorId == null) {
    ov.style.display = 'none';
    card.innerHTML = '';
    return;
  }
  const sec = sedeWeekSectors().find((s) => Number(s.sectorId) === Number(sedeSelectedSectorId));
  if (!sec) { closeSedeAttendance(); return; }
  const state = sedeSectorState(sec);
  const b = sedeBatimento(sec);
  const p = sec.prestacao;
  const wk = sedeData && sedeData.week;
  const period = wk ? `${new Date(wk.periodStart).toLocaleDateString('pt-BR')} a ${new Date(wk.periodEnd).toLocaleDateString('pt-BR')}` : '';

  const batimento = `
    <div class="confirm-grid" style="grid-template-columns:repeat(3,1fr); margin-top:8px;">
      <div class="confirm-item"><div class="confirm-label">Caixa esperado</div><div class="confirm-value">${money(b.expCash)}</div></div>
      <div class="confirm-item"><div class="confirm-label">Caixa declarado</div><div class="confirm-value">${p ? money(b.declCash) : 'ÔÇö'}</div></div>
      <div class="confirm-item"><div class="confirm-label">Diferença caixa</div><div class="confirm-value">${sedeDiffHtml(b.diffCash)}</div></div>
      <div class="confirm-item"><div class="confirm-label">PIX/POS esperado</div><div class="confirm-value">${money(b.expPix)}</div></div>
      <div class="confirm-item"><div class="confirm-label">PIX/POS declarado</div><div class="confirm-value">${p ? money(b.declPix) : 'ÔÇö'}</div></div>
      <div class="confirm-item"><div class="confirm-label">Diferença PIX/POS</div><div class="confirm-value">${sedeDiffHtml(b.diffPix)}</div></div>
    </div>
    <div class="confirm-grid" style="grid-template-columns:repeat(3,1fr); margin-top:8px;">
      <div class="confirm-item"><div class="confirm-label">Receitas da semana</div><div class="confirm-value amount">${money(b.income)}</div></div>
      <div class="confirm-item"><div class="confirm-label">Despesas da semana</div><div class="confirm-value" style="color:var(--error);">${money(b.expense)}</div></div>
      <div class="confirm-item"><div class="confirm-label">Saldo</div><div class="confirm-value">${money(b.balance)}</div></div>
    </div>`;

  const docs = p ? `
    <div style="margin-top:12px;">
      <div style="font-size:13px; font-weight:700; margin-bottom:6px;">Comprovantes enviados</div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        ${sedeProofLink(p.repasseProof, 'Comprovante de repasse') || '<span style="font-size:12px; color:var(--text-muted);">Sem comprovante de repasse.</span>'}
        ${(p.pixProofs || []).map((pr, i) => sedeProofLink(pr, 'Comprovante PIX ' + (i + 1))).join('')}
      </div>
    </div>` : '';

  const noteBlock = p ? `
    <div style="margin-top:12px;">
      <label class="form-label">Observação / motivo da devolução</label>
      <textarea class="form-input" id="sedeAttendanceNote" rows="2" placeholder="Ex.: divergência de PIX, comprovante ilegível, valor de caixa não confere⬦">${esc(p.receivedNote || p.reviewNote || '')}</textarea>
      ${p.note ? `<div style="font-size:12px; color:var(--text-muted); margin-top:4px;">Observação do setor: ${esc(p.note)}</div>` : ''}
    </div>` : '';

  const actions = p ? `
    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
      ${p.status === 'submitted' ? `<button type="button" class="btn btn-outline" onclick="sedePrestacaoAction('${esc(p.id)}','approve')">Aprovar</button>` : ''}
      ${(p.status === 'submitted' || p.status === 'approved') ? `<button type="button" class="btn btn-primary" style="background:var(--success); border-color:var(--success);" onclick="sedePrestacaoAction('${esc(p.id)}','receive')">Confirmar recebimento</button>` : ''}
      ${(p.status === 'submitted' || p.status === 'approved') ? `<button type="button" class="btn btn-outline" style="color:var(--error); border-color:var(--error);" onclick="sedePrestacaoAction('${esc(p.id)}','reject')">Devolver ao setor</button>` : ''}
      ${(p.status === 'received' || p.status === 'rejected' || p.status === 'approved') ? `<button type="button" class="btn btn-ghost" onclick="sedePrestacaoAction('${esc(p.id)}','reopen')">Reabrir</button>` : ''}
    </div>` : '';

  const timeline = p ? `
    <div style="font-size:12px; color:var(--text-muted); margin-top:10px; line-height:1.7;">
      ${p.submittedAt ? `Enviado pelo setor em <strong>${new Date(p.submittedAt).toLocaleString('pt-BR')}</strong><br>` : ''}
      ${p.reviewedAt ? `Analisado por <strong>${esc(p.reviewedBy || 'ÔÇö')}</strong> em ${new Date(p.reviewedAt).toLocaleString('pt-BR')}<br>` : ''}
      ${p.receivedAt ? `Recebido pela sede em <strong>${new Date(p.receivedAt).toLocaleString('pt-BR')}</strong>` : ''}
    </div>` : '';

  const sectorClosure = sec.closure ? `
    <div style="margin-top:10px; padding:8px 10px; background:var(--bg); border-radius:8px; font-size:12px;">
      Fechamento do setor: ${statusBadge(sec.closure.status)}
      <span style="color:var(--text-muted);"> ⬢ Receitas ${money(sec.closure.income)} ⬢ Despesas ${money(sec.closure.expense)} ⬢ Saldo ${money(sec.closure.balance)}</span>
    </div>` : '';

  card.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap;">
      <div>
        <h3 class="card-title" style="margin:0;">${esc(sec.sectorCode)} ÔÇö ${esc(sec.sectorName)}</h3>
        <div style="font-size:12px; color:var(--text-muted);">${wk ? esc(wk.label) : ''}${period ? ' ⬢ ' + period : ''}</div>
      </div>
    <button type="button" class="btn btn-ghost" style="padding:4px 8px; font-size:11px;" onclick="${viewCall}">Ver</button>
    </div>
    <div style="margin-top:8px; display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
      <span style="background:${state.bg}; color:${state.color}; padding:3px 10px; border-radius:10px; font-size:12px; font-weight:700;">${state.label}</span>
      ${b.hasDivergence ? '<span style="background:#ffebee; color:var(--error); padding:3px 10px; border-radius:10px; font-size:12px; font-weight:700;">Batimento divergente ÔÇö confira antes de receber</span>' : ''}
    </div>
    ${p ? batimento : `<div style="margin-top:10px; padding:10px; background:var(--bg); border-radius:8px; font-size:13px; color:var(--text-muted);">O setor ainda não enviou a prestação desta semana. Você pode acompanhar o andamento das congregações abaixo.</div>`}
    ${docs}
    ${sectorClosure}
    <div style="margin-top:12px;">
      <div style="font-size:13px; font-weight:700; margin-bottom:2px;">Congregações do setor</div>
      ${sedeCongregationRows(sec)}
    </div>
    ${timeline}
    ${noteBlock}
    ${actions}
    <div style="display:flex; justify-content:flex-end; margin-top:12px;">
      <button type="button" class="btn btn-ghost" onclick="closeSedeAttendance()">Fechar atendimento</button>
    </div>`;
}

async function sedeQuickReceive(id) {
  const sec = sedeWeekSectors().find((s) => s.prestacao && String(s.prestacao.id) === String(id));
  if (sec && sedeBatimento(sec).hasDivergence) {
    openSedeAttendance(sec.sectorId);
    showToast('Há divergência no batimento. Confira antes de receber.', 'warning');
    return;
  }
  try {
    await Api.post('/api/prestacoes/' + encodeURIComponent(id) + '/receive', {});
    showToast('Recebimento confirmado', 'success');
    sedeData = null;
    await renderSedeModule(true);
  } catch (e) { apiErrorToast(e); }
}

async function sedePrestacaoAction(id, action) {
  const noteEl = $('sedeAttendanceNote');
  const note = noteEl ? String(noteEl.value || '').trim() : '';
  if (action === 'reject' && !note) {
    showToast('Informe o motivo da devolução no campo de observação.', 'warning');
    if (noteEl) noteEl.focus();
    return;
  }
  try {
    await Api.post('/api/prestacoes/' + encodeURIComponent(id) + '/' + action, note ? { note } : {});
    const msg = action === 'receive' ? 'Recebimento confirmado'
      : action === 'approve' ? 'Prestação aprovada'
      : action === 'reject' ? 'Prestação devolvida ao setor'
      : 'Prestação reaberta';
    showToast(msg, 'success');
    sedeData = null;
    await renderSedeModule(true);
  } catch (e) { apiErrorToast(e); }
}

function renderWeeklyClosurePanel() {
  const panel = $('weeklyClosurePanel');
  if (!panel) return;
  const week = displayedWeekStart();

  if (currentUser.role === 'tesoureiro_congregacao') {
    const sums = weekSumsFor(scopeCong(currentUser.sectorId, currentUser.congregationId), week);
    const cl = getClosureFor('congregacao', currentUser.sectorId, currentUser.congregationId, week);
    const pct = Math.round(sums.ratio * 100);
    let html = `
      <div class="confirm-grid" style="grid-template-columns:1fr 1fr;">
        <div class="confirm-item"><div class="confirm-label">Receitas</div><div class="confirm-value amount" id="clIncome">${fmtMoney(sums.income)}</div></div>
        <div class="confirm-item"><div class="confirm-label">Despesas</div><div class="confirm-value amount" style="color:var(--error);" id="clExpense">${fmtMoney(sums.expense)}</div></div>
        <div class="confirm-item"><div class="confirm-label">% das Receitas</div><div class="confirm-value" style="color:${sums.exceeded ? 'var(--error)' : 'var(--success)'};" id="clPct">${pct}%</div></div>
        <div class="confirm-item"><div class="confirm-label">Limite (40%)</div><div class="confirm-value" id="clLimit">${fmtMoney(sums.income * EXPENSE_LIMIT_RATIO)}</div></div>
      </div>`;
    if (sums.exceeded) {
      html += `<div style="margin-top:10px; padding:8px; background:#fff5f5; border-radius:8px; font-size:13px; color:var(--error);">Despesas acima de 40% das receitas. ├ë obrigat├│ria a justificativa para fechar a semana.</div>`;
    }
    const pendingExp = pendingExpensesInWeek(scopeCong(currentUser.sectorId, currentUser.congregationId), week);
    if (!cl) {
      if (pendingExp.length) {
        const pendingTotal = pendingExp.reduce((s, e) => s + Number(e.value || 0), 0);
        html += `<div style="margin-top:10px; padding:8px; background:#fff8e1; border-radius:8px; font-size:13px; color:#8a6d3b;">
          <strong>${pendingExp.length} despesa(s) aguardando aprovação do setor</strong> (${fmtMoney(pendingTotal)}).<br>
          Você não pode aprovar as próprias contas. O fechamento será liberado após a aprovação do setor.
        </div>`;
        html += `<button class="btn btn-outline" style="width:100%; margin-top:12px;" disabled>Aguardando aprovação do setor (${pendingExp.length})</button>`;
      } else {
        html += `<button class="btn btn-primary" style="width:100%; margin-top:12px;" onclick="closeCongregationWeek()">Fechar Semana da Congregação</button>`;
      }
    } else {
      html += `<div style="margin-top:12px; font-size:13px;">Status: ${statusBadge(cl.status)}<br>
        Fechada por <strong>${cl.closedBy}</strong> em ${new Date(cl.closedAt).toLocaleString('pt-BR')}</div>`;
      if (cl.justification) html += `<div style="margin-top:6px; font-size:13px; color:var(--text-muted);"><strong>Justificativa:</strong> ${cl.justification}</div>`;
      if (cl.status === 'closed') html += `<div style="margin-top:6px; font-size:12px; color:var(--text-muted);">Aguardando validação do tesoureiro de setor.</div>`;
      if (cl.status === 'validated') html += `<div style="margin-top:6px; font-size:12px; color:var(--success);">Validada por ${cl.validatedBy} em ${new Date(cl.validatedAt).toLocaleString('pt-BR')}.</div>`;
    }
    panel.innerHTML = html;
    return;
  }

  if (currentUser.role === 'tesoureiro_setor') {
    const sector = sectorsData.find(s => s.id === currentUser.sectorId);
    let html = `<div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">Valide os fechamentos e as despesas de cada congregação e, em seguida, feche a semana do setor.</div>`;
    let allValidated = true;
    let pending = 0;

    sector.congregations.forEach(cong => {
      const sums = weekSumsFor(scopeCong(sector.id, cong.id), week);
      const cl = getClosureFor('congregacao', sector.id, cong.id, week);
      const st = cl ? cl.status : 'open';
      const pendingExp = pendingExpensesInWeek(scopeCong(sector.id, cong.id), week);
      if (st !== 'validated') { allValidated = false; pending++; }
      html += `
        <div class="list-item" style="align-items:flex-start;">
          <div class="list-item-info">
            <div class="list-item-title">${cong.code} ÔÇö ${cong.name}</div>
            <div class="list-item-sub">Rec. ${fmtMoney(sums.income)} ⬢ Desp. ${fmtMoney(sums.expense)} ⬢ ${Math.round(sums.ratio * 100)}% ${sums.exceeded ? '⬢ <span style="color:var(--error); font-weight:700;">EXCEDEU 40%</span>' : ''}</div>
            ${cl && cl.justification ? `<div class="list-item-sub" style="color:var(--text-muted);"><strong>Just.:</strong> ${cl.justification}</div>` : ''}
            ${pendingExpensesBlock(pendingExp)}
          </div>
          <div style="text-align:right;">${statusBadge(st)}${!cl ? `<br><button class="btn btn-outline" style="margin-top:6px; padding:4px 10px; font-size:11px;" ${pendingExp.length ? 'disabled title="Aprove as despesas pendentes antes de fechar"' : ''} onclick="closeCongregationFor(${sector.id}, ${cong.id})">Fechar</button>` : ''}${cl && st === 'closed' ? `<br><button class="btn btn-primary" style="margin-top:6px; padding:6px 12px; font-size:12px;" onclick="validateCongregationClosure(${sector.id}, ${cong.id})">Validar</button>` : ''}${cl ? `<br><button class="btn btn-ghost" style="margin-top:6px; padding:4px 10px; font-size:11px;" onclick="reopenCongregationClosure(${sector.id}, ${cong.id})">Reabrir</button>` : ''}</div>
        </div>`;
    });

    const sectorSums = weekSumsFor(scopeSector(sector.id), week);
    const sectorCl = getClosureFor('setor', sector.id, null, week);
    html += `<div style="margin-top:14px; padding-top:12px; border-top:1px solid #eee; font-size:13px;">
      <strong>Setor ${String(sector.id).padStart(2, '0')} ÔÇö ${sector.name}</strong><br>
      Receitas ${fmtMoney(sectorSums.income)} ⬢ Despesas ${fmtMoney(sectorSums.expense)} ⬢ ${Math.round(sectorSums.ratio * 100)}% ${sectorSums.exceeded ? '<span style="color:var(--error); font-weight:700;">(EXCEDEU 40%)</span>' : ''}
    </div>`;
    if (sectorCl) {
      html += `<div style="margin-top:8px; font-size:13px; color:var(--success);">Semana do setor fechada por ${sectorCl.closedBy} em ${new Date(sectorCl.closedAt).toLocaleString('pt-BR')}.</div>`;
      if (sectorCl.justification) html += `<div style="margin-top:4px; font-size:13px; color:var(--text-muted);"><strong>Just.:</strong> ${sectorCl.justification}</div>`;
      html += `<button class="btn btn-ghost" style="width:100%; margin-top:10px;" onclick="reopenSectorClosure(${sector.id})">Reabrir Semana do Setor</button>`;
    } else {
      html += `<button class="btn ${allValidated ? 'btn-primary' : 'btn-outline'}" style="width:100%; margin-top:12px;" ${allValidated ? '' : 'disabled'} onclick="closeSectorWeek(${sector.id})">
        ${allValidated ? 'Fechar Semana do Setor' : `Aguardando ${pending} validação(ões)`}
      </button>`;
    }
    panel.innerHTML = html;
    return;
  }

  // sede: resumo por setor + valida/justifica e fecha qualquer setor
  let summaryRows = '';
  let totIncome = 0, totExpense = 0, totValidated = 0, totCongs = 0;
  sectorsData.forEach(sec => {
    const sums = weekSumsFor(scopeSector(sec.id), week);
    const sectorCl = getClosureFor('setor', sec.id, null, week);
    const congCl = sec.congregations.map(c => getClosureFor('congregacao', sec.id, c.id, week)).filter(Boolean);
    const validated = congCl.filter(c => c.status === 'validated').length;
    totIncome += sums.income; totExpense += sums.expense;
    totValidated += validated; totCongs += sec.congregations.length;
    summaryRows += `<tr>
      <td style="padding:4px 0;">${String(sec.id).padStart(2, '0')} ÔÇö ${sec.name}</td>
      <td style="text-align:right;">${fmtMoney(sums.income)}</td>
      <td style="text-align:right; color:var(--error);">${fmtMoney(sums.expense)}</td>
      <td style="text-align:right; color:${sums.exceeded ? 'var(--error)' : 'var(--text-muted)'};">${Math.round(sums.ratio * 100)}%</td>
      <td style="text-align:center;">${validated}/${sec.congregations.length}</td>
      <td style="text-align:center;">${sectorCl ? statusBadge(sectorCl.status) : statusBadge('open')}</td>
    </tr>`;
  });
  const totPct = totIncome > 0 ? Math.round(totExpense / totIncome * 100) : 0;

  let html = `<div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">Você pode validar/justificar cada congregação e fechar (ou reabrir) a semana de qualquer setor.</div>
    <div style="border:1px solid #eee; border-radius:10px; padding:12px; margin-bottom:10px; background:#fafafa;">
      <div style="font-weight:700; margin-bottom:8px;">Resumo por Setor</div>
      <table style="width:100%; border-collapse:collapse; font-size:12px;">
        <thead><tr style="text-align:left; color:var(--text-muted); border-bottom:1px solid #eee;">
          <th style="padding-bottom:4px;">Setor</th>
          <th style="text-align:right; padding-bottom:4px;">Receitas</th>
          <th style="text-align:right; padding-bottom:4px;">Despesas</th>
          <th style="text-align:right; padding-bottom:4px;">%</th>
          <th style="text-align:center; padding-bottom:4px;">Validadas</th>
          <th style="text-align:center; padding-bottom:4px;">Status</th>
        </tr></thead>
        <tbody>${summaryRows}</tbody>
        <tfoot><tr style="font-weight:700; border-top:1px solid #eee;">
          <td style="padding-top:6px;">Total (${sectorsData.length} setores)</td>
          <td style="text-align:right; padding-top:6px;">${fmtMoney(totIncome)}</td>
          <td style="text-align:right; padding-top:6px; color:var(--error);">${fmtMoney(totExpense)}</td>
          <td style="text-align:right; padding-top:6px; color:${totPct > Math.round(EXPENSE_LIMIT_RATIO * 100) ? 'var(--error)' : 'var(--text-muted)'};">${totPct}%</td>
          <td style="text-align:center; padding-top:6px;">${totValidated}/${totCongs}</td>
          <td></td>
        </tr></tfoot>
      </table>
    </div>`;
  sectorsData.forEach(sec => {
    const sums = weekSumsFor(scopeSector(sec.id), week);
    const sectorCl = getClosureFor('setor', sec.id, null, week);
    const congCl = sec.congregations.map(c => getClosureFor('congregacao', sec.id, c.id, week)).filter(Boolean);
    const validated = congCl.filter(c => c.status === 'validated').length;
    const allValidated = validated === sec.congregations.length;

    html += `<div style="margin-top:14px; padding-top:12px; border-top:1px solid #eee;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start;">
        <div>
        <div style="font-weight:700; margin-bottom:6px;">Batimento da semana ÔÇö ${sector ? sector.name : ''}</div>
          <div style="font-size:12px; color:var(--text-muted);">Rec. ${fmtMoney(sums.income)} ⬢ Desp. ${fmtMoney(sums.expense)} ⬢ ${Math.round(sums.ratio * 100)}% ${sums.exceeded ? '<span style="color:var(--error); font-weight:700;">EXCEDEU 40%</span>' : ''}</div>
          <div style="font-size:12px; color:var(--text-muted);">Congregações validadas: ${validated}/${sec.congregations.length}</div>
        </div>
        <div style="text-align:right;">${sectorCl ? statusBadge(sectorCl.status) : statusBadge('open')}</div>
      </div>`;

    sec.congregations.forEach(cong => {
      const cs = weekSumsFor(scopeCong(sec.id, cong.id), week);
      const cl = getClosureFor('congregacao', sec.id, cong.id, week);
      const st = cl ? cl.status : 'open';
      const pendingExp = pendingExpensesInWeek(scopeCong(sec.id, cong.id), week);
      html += `
        <div class="list-item" style="align-items:flex-start; padding-left:10px;">
          <div class="list-item-info">
        <div class="list-item-title">${String(sec.id).padStart(2, '0')} ÔÇö ${sec.name}</div>
            <div class="list-item-sub">Rec. ${fmtMoney(cs.income)} ⬢ Desp. ${fmtMoney(cs.expense)} ⬢ ${Math.round(cs.ratio * 100)}%${cs.exceeded ? ' ⬢ <span style="color:var(--error); font-weight:700;">EXCEDEU 40%</span>' : ''}</div>
            ${pendingExpensesBlock(pendingExp)}
          </div>
          <div style="text-align:right;">${statusBadge(st)}${!cl ? `<br><button class="btn btn-outline" style="margin-top:6px; padding:4px 10px; font-size:11px;" ${pendingExp.length ? 'disabled title="Aprove as despesas pendentes antes de fechar"' : ''} onclick="closeCongregationFor(${sec.id}, ${cong.id})">Fechar</button>` : ''}${cl && st === 'closed' ? `<br><button class="btn btn-primary" style="margin-top:6px; padding:6px 12px; font-size:12px;" onclick="validateCongregationClosure(${sec.id}, ${cong.id})">Validar</button>` : ''}${cl ? `<br><button class="btn btn-ghost" style="margin-top:6px; padding:4px 10px; font-size:11px;" onclick="reopenCongregationClosure(${sec.id}, ${cong.id})">Reabrir</button>` : ''}</div>
        </div>`;
    });

    if (sectorCl) {
      html += `<button class="btn btn-ghost" style="width:100%; margin-top:8px;" onclick="reopenSectorClosure(${sec.id})">Reabrir Semana do Setor</button>`;
    } else {
      html += `<button class="btn ${allValidated ? 'btn-primary' : 'btn-outline'}" style="width:100%; margin-top:8px;" ${allValidated ? '' : 'disabled'} onclick="closeSectorWeek(${sec.id})">${allValidated ? 'Fechar Semana do Setor' : 'Aguardando validações'}</button>`;
    }
    html += `</div>`;
  });
  panel.innerHTML = html;
}

// ============ INDICADOR: SETORES PENDENTES DE FECHAMENTO ============
const PRESTACAO_TOLERANCE = 0.01;

// Totais da semana (seg-dom) de um setor, com quebra por forma de pagamento
function prestacaoComputed(sectorId, anyDateInWeek) {
  const { start, end } = weekBounds(weekStartDate(anyDateInWeek));
  const inR = (d) => { const t = new Date(d).getTime(); return t >= start.getTime() && t <= end.getTime(); };
  const recs = confirmedOnly(Storage.getReceipts().filter(r => inR(r.date) && r.sectorId === sectorId));
  const exps = countableExpenses(Storage.getExpenses().filter(e => inR(e.date) && e.sectorId === sectorId));
  const incomeBy = sumByPayment(recs, receiptPayment);
  const expenseBy = sumByPayment(exps, expensePayment);
  const income = sumValues(incomeBy);
  const expense = sumValues(expenseBy);
  const cashIncome = incomeBy.dinheiro || 0;
  const cashExpense = expenseBy.dinheiro || 0;
  const pixIncome = (incomeBy.pix || 0) + (incomeBy.cartao || 0);
  const pixExpense = expenseBy.pix || 0;
  const otherIncome = incomeBy.outros || 0;
  const otherExpense = expenseBy.outros || 0;
  // Dízimos/ofertas de casa registrados pelos próprios membros (destacar na prestação)
  const memberRecs = recs.filter(r => r.source === 'membro');
  const memberIncome = memberRecs.reduce((s, r) => s + r.value, 0);
  const memberPixIncome = memberRecs.filter(r => receiptPayment(r) === 'pix').reduce((s, r) => s + r.value, 0);
  const memberDizimo = memberRecs.filter(r => (r.type || '').toLowerCase().startsWith('dízimo')).reduce((s, r) => s + r.value, 0);
  const memberOferta = memberRecs.filter(r => (r.type || '').toLowerCase().startsWith('oferta')).reduce((s, r) => s + r.value, 0);
  return {
    start, end, income, expense, balance: income - expense, incomeBy, expenseBy,
    cashIncome, cashExpense, expectedCash: cashIncome - cashExpense,
    pixIncome, pixExpense, otherIncome, otherExpense,
    pixNet: pixIncome - pixExpense,
    memberIncome, memberPixIncome, memberDizimo, memberOferta
  };
}

function prestacaoId(sectorId, anyDateInWeek) { return `prest_${weekKeyOf(anyDateInWeek)}_${sectorId}`; }
function getPrestacao(sectorId, anyDateInWeek) {
  const id = prestacaoId(sectorId, anyDateInWeek);
  return Storage.getPrestacoes().find(p => p.id === id) || null;
}

function statusBadgePrestacao(st) {
  if (st === 'received') return '<span style="background:var(--success); color:white; padding:2px 8px; border-radius:10px; font-size:11px;">Recebida pela sede</span>';
  if (st === 'approved') return '<span style="background:var(--success); color:white; padding:2px 8px; border-radius:10px; font-size:11px;">Aprovada</span>';
  if (st === 'submitted') return '<span style="background:var(--gold,#D4A843); color:#1A1A1A; padding:2px 8px; border-radius:10px; font-size:11px;">Enviada (aguardando sede)</span>';
  if (st === 'rejected') return '<span style="background:var(--error); color:white; padding:2px 8px; border-radius:10px; font-size:11px;">Rejeitada / Ajustar</span>';
  return '<span style="background:#ccc; color:#333; padding:2px 8px; border-radius:10px; font-size:11px;">Aberta</span>';
}

// ---- Rascunho editável (para não perder o que foi digitado a cada re-render) ----
let prestacaoDraft = null;
function ensurePrestacaoDraft(sectorId, week, computed, existing) {
  const key = prestacaoId(sectorId, week);
  if (prestacaoDraft && prestacaoDraft.key === key) return prestacaoDraft;
  prestacaoDraft = {
    key, sectorId,
    cash: existing ? Number(existing.declaredCash) || 0 : Math.max(0, computed.expectedCash),
    pix: existing ? Number(existing.declaredPix) : computed.pixIncome,
    amountSentToSede: existing ? Number(existing.amountSentToSede || 0) : 0,
    note: existing ? (existing.note || '') : '',
    repasseProof: existing ? (existing.repasseProof || null) : null,
    pixProofs: existing && existing.pixProofs ? existing.pixProofs.slice() : []
  };
  return prestacaoDraft;
}

// ---- Leitura genérica de comprovante (imagem/PDF) ----
function readProof(file, cb) {
  if (!file) return cb(null);
  const okType = file.type.startsWith('image/') || file.type === 'application/pdf';
  if (!okType) { showToast('Envie imagem ou PDF nos comprovantes', 'error'); return cb(null); }
  if (file.size > COMPROVANTE_MAX_BYTES) { showToast('Comprovante acima de 2 MB', 'error'); return cb(null); }
  if (file.type === 'application/pdf') {
    const reader = new FileReader();
    reader.onload = () => cb({ name: file.name, type: file.type, size: file.size, data: reader.result });
    reader.onerror = () => cb(null);
    reader.readAsDataURL(file);
  } else {
    compressImage(file, dataUrl => {
      if (!dataUrl) return cb(null);
      cb({ name: file.name, type: 'image/jpeg', size: Math.round(dataUrl.length * 0.75), data: dataUrl });
    });
  }
}
function onPrestProofPicked(ev, kind) {
  const files = Array.from((ev.target && ev.target.files) || []);
  if (ev.target) ev.target.value = '';
  if (!files.length || !prestacaoDraft) return;
  if (kind === 'repasse') {
    readProof(files[0], p => { if (p) { prestacaoDraft.repasseProof = p; renderPrestacaoPanel(); } });
  } else {
    let pending = files.length;
    files.forEach(f => readProof(f, p => {
      if (p) prestacaoDraft.pixProofs.push(p);
      if (--pending === 0) renderPrestacaoPanel();
    }));
  }
}
function removePrestProof(kind, idx) {
  if (!prestacaoDraft) return;
  if (kind === 'repasse') prestacaoDraft.repasseProof = null;
  else prestacaoDraft.pixProofs.splice(idx, 1);
  renderPrestacaoPanel();
}
function viewProofData(dataUrl) {
  if (!dataUrl) return;
  try {
    const blob = dataURLtoBlob(dataUrl);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (e) { showToast('Não foi possível abrir o comprovante', 'error'); }
}
function viewPrestProof(kind, idx) {
  if (!prestacaoDraft) return;
  const p = kind === 'repasse' ? prestacaoDraft.repasseProof : (prestacaoDraft.pixProofs || [])[idx];
  if (p) viewProofData(p.data);
}
function viewPrestacaoProof(sectorId, kind, idx) {
  const p = getPrestacao(sectorId, displayedWeekStart());
  if (!p) return;
  const proof = kind === 'repasse' ? p.repasseProof : (p.pixProofs || [])[idx];
  if (proof) viewProofData(proof.data);
}

function proofRow(p, kind, idx, readOnly, sectorId) {
  const isImg = (p.type || '').startsWith('image/');
  const kb = Math.max(1, Math.round((p.size || 0) / 1024));
  const viewCall = readOnly ? `viewPrestacaoProof(${sectorId}, '${kind}', ${idx})` : `viewPrestProof('${kind}', ${idx})`;
  const removeBtn = readOnly ? '' : `<button type="button" class="btn btn-ghost" style="padding:4px 8px; color:var(--error);" onclick="removePrestProof('${kind}', ${idx})">Ô£ò</button>`;
  return `<div style="display:flex; align-items:center; gap:8px; font-size:12px; background:#fff; border:1px solid #eee; border-radius:8px; padding:6px 8px; margin-top:6px;">
    ${isImg ? `<img src="${p.data}" style="width:32px;height:32px;object-fit:cover;border-radius:6px;">` : `<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:#eee;border-radius:6px;font-weight:700;">PDF</div>`}
    <div style="flex:1; min-width:0;"><div style="font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${p.name || 'comprovante'}</div><div style="color:var(--text-muted);">${kb} KB</div></div>
    <button type="button" class="btn btn-ghost" style="padding:4px 8px; font-size:11px;" onclick="${viewCall}">Ver</button>
    ${removeBtn}
  </div>`;
}

// Só re-renderiza os indicadores de divergência (sem perder o foco do campo)
function onPrestValueInput(field, value) {
  if (!prestacaoDraft) return;
  if (field === 'note') { prestacaoDraft.note = value || ''; return; }
  prestacaoDraft[field] = parseFloat((value || '').replace(',', '.')) || 0;
  updatePrestDivergences();
}
function updatePrestDivergences() {
  if (!prestacaoDraft) return;
  const role = currentUser?.role;
  const sectorId = role === 'tesoureiro_setor' ? currentUser.sectorId : prestacaoDraft.sectorId;
  const computed = prestacaoComputed(sectorId, displayedWeekStart());
  const paint = (id, v) => {
    const el = $(id); if (!el) return;
    const ok = Math.abs(v) <= PRESTACAO_TOLERANCE;
    el.style.color = ok ? 'var(--success)' : 'var(--error)';
    el.style.fontWeight = '700';
    el.textContent = `${v >= 0 ? '+' : 'ÔêÆ'}${fmtMoney(Math.abs(v))}${ok ? ' Ô£ô' : ' ÔÜá'}`;
  };
  paint('prestDivCash', (prestacaoDraft.cash || 0) - computed.expectedCash);
  paint('prestDivPix', (prestacaoDraft.pix || 0) - computed.pixIncome);
}
function divText(v) {
  const ok = Math.abs(v) <= PRESTACAO_TOLERANCE;
  return `<span style="color:${ok ? 'var(--success)' : 'var(--error)'}; font-weight:700;">${v >= 0 ? '+' : 'ÔêÆ'}${fmtMoney(Math.abs(v))}${ok ? ' Ô£ô' : ' ÔÜá'}</span>`;
}

function goPreviousWeekForPrestacao() { weekOffset = -1; renderWeeklyClose(); }

// Ação: tesoureiro do setor salva e envia a prestação à sede
async function submitPrestacao() {
  if (currentUser?.role !== 'tesoureiro_setor') return showToast('Apenas o tesoureiro do setor presta contas', 'error');
  const sectorId = currentUser.sectorId;
  const week = displayedWeekStart();
  const computed = prestacaoComputed(sectorId, week);
  const draft = ensurePrestacaoDraft(sectorId, week, computed, getPrestacao(sectorId, week));

  const dCash = (draft.cash || 0) - computed.expectedCash;
  const dPix = (draft.pix || 0) - computed.pixIncome;
  const hasDiv = Math.abs(dCash) > PRESTACAO_TOLERANCE || Math.abs(dPix) > PRESTACAO_TOLERANCE;

  if (computed.pixIncome > 0 && (draft.pixProofs || []).length === 0) {
    return showToast('Anexe ao menos um comprovante de PIX/POS da semana', 'error');
  }
  if (hasDiv && !(draft.note || '').trim()) {
    return showToast('Há divergência no batimento. Informe a justificativa antes de enviar.', 'error');
  }

  if (HAS_FETCH_MODE()) {
    try {
      const out = await Api.post('/api/prestacoes', {
        week: weekKeyFromAny(week),
        declaredCash: draft.cash || 0,
        declaredPix: draft.pix || 0,
        amountSentToSede: Number(draft.amountSentToSede || 0),
        note: (draft.note || '').trim(),
        repasseProof: draft.repasseProof || undefined,
        pixProofs: (draft.pixProofs || []).slice(),
      });
      Storage.savePrestacao(mapPrestacao(out.prestacao));
    } catch (e) { return apiErrorToast(e); }
  } else {
    const p = {
      id: prestacaoId(sectorId, week),
      weekStart: weekKeyOf(week),
      sectorId,
      declaredCash: draft.cash || 0,
      declaredPix: draft.pix || 0,
      expectedCash: computed.expectedCash,
      expectedPix: computed.pixIncome,
      income: computed.income, expense: computed.expense,
      incomeBy: computed.incomeBy, expenseBy: computed.expenseBy,
      repasseProof: draft.repasseProof || null,
      pixProofs: (draft.pixProofs || []).slice(),
      note: (draft.note || '').trim(),
      status: 'submitted',
      submittedBy: currentUser.name,
      submittedAt: new Date().toISOString(),
      reviewedBy: null, reviewedAt: null, reviewNote: ''
    };
    Storage.savePrestacao(p);
  }
  prestacaoDraft = null;
  showToast('Prestação enviada para a sede!', 'success');
  renderWeeklyClose();
}

// Ações da sede
async function approvePrestacao(sectorId) {
  if (currentUser?.role !== 'sede') return showToast('Apenas a sede valida a prestação', 'error');
  const p = getPrestacao(sectorId, displayedWeekStart());
  if (!p) return showToast('Sem prestação enviada para este setor', 'error');
  if (HAS_FETCH_MODE() && p.serverId) {
    try {
      const out = await Api.post('/api/prestacoes/' + encodeURIComponent(p.serverId) + '/approve', {});
      Storage.savePrestacao(mapPrestacao(out.prestacao));
    } catch (e) { return apiErrorToast(e); }
  } else {
    p.status = 'approved';
    p.reviewedBy = currentUser.name;
    p.reviewedAt = new Date().toISOString();
    p.reviewNote = '';
    Storage.savePrestacao(p);
  }
  showToast('Prestação aprovada', 'success');
  renderWeeklyClose();
}
async function rejectPrestacao(sectorId) {
  if (currentUser?.role !== 'sede') return showToast('Apenas a sede analisa a prestação', 'error');
  const p = getPrestacao(sectorId, displayedWeekStart());
  if (!p) return showToast('Sem prestação enviada para este setor', 'error');
  const note = promptJustification('Descreva o motivo da rejeição / ajuste necessário:');
  if (!note) return showToast('Informe o motivo da rejeição', 'error');
  if (HAS_FETCH_MODE() && p.serverId) {
    try {
      const out = await Api.post('/api/prestacoes/' + encodeURIComponent(p.serverId) + '/reject', { note });
      Storage.savePrestacao(mapPrestacao(out.prestacao));
    } catch (e) { return apiErrorToast(e); }
  } else {
    p.status = 'rejected';
    p.reviewedBy = currentUser.name;
    p.reviewedAt = new Date().toISOString();
    p.reviewNote = note;
    Storage.savePrestacao(p);
  }
  showToast('Presta├º├úo rejeitada ÔÇö setor deve ajustar', 'warning');
  renderWeeklyClose();
}
async function reopenPrestacao(sectorId) {
  if (currentUser?.role !== 'sede') return showToast('Apenas a sede reabre a prestação', 'error');
  const p = getPrestacao(sectorId, displayedWeekStart());
  if (!p) return showToast('Sem prestação para reabrir', 'warning');
  if (HAS_FETCH_MODE() && p.serverId) {
    try {
      const out = await Api.post('/api/prestacoes/' + encodeURIComponent(p.serverId) + '/reopen', {});
      Storage.savePrestacao(mapPrestacao(out.prestacao));
    } catch (e) { return apiErrorToast(e); }
  } else {
    p.status = 'rejected';
    p.reviewedBy = currentUser.name;
    p.reviewedAt = new Date().toISOString();
    p.reviewNote = 'Reaberta pela sede para ajustes.';
    Storage.savePrestacao(p);
  }
  showToast('Prestação reaberta para ajustes', 'success');
  renderWeeklyClose();
}

function renderPrestacaoPanel() {
  const card = $('prestacaoCard');
  const panel = $('prestacaoPanel');
  if (!card || !panel) return;
  const role = currentUser?.role;
  if (role !== 'tesoureiro_setor' && role !== 'sede') { card.style.display = 'none'; return; }
  card.style.display = 'block';
  const week = displayedWeekStart();

  if (role === 'tesoureiro_setor') {
    const sectorId = currentUser.sectorId;
    const sector = sectorsData.find(s => s.id === sectorId);
    const computed = prestacaoComputed(sectorId, week);
    const existing = getPrestacao(sectorId, week);
    const locked = !!(existing && existing.status === 'approved');
    const draft = ensurePrestacaoDraft(sectorId, week, computed, existing);
    const dCash = (draft.cash || 0) - computed.expectedCash;
    const dPix = (draft.pix || 0) - computed.pixIncome;

    const flowRow = (label, value, color) =>
      `<tr><td style="padding:3px 0; color:var(--text-muted);">${label}</td><td style="text-align:right; padding:3px 0; ${color ? 'color:' + color + ';' : ''}">${fmtMoney(value)}</td></tr>`;

    const computedTable = `<table style="width:100%; border-collapse:collapse; font-size:13px;">
      ${flowRow('Entradas ÔÇö Dinheiro', computed.cashIncome)}
      ${flowRow('Entradas ÔÇö PIX/POS', computed.pixIncome)}
      ${computed.memberIncome ? flowRow('Ôå│ D├¡zimos/ofertas de casa (inclusos no PIX)', computed.memberIncome, 'var(--primary)') : ''}
      ${computed.otherIncome ? flowRow('Entradas ÔÇö Outras', computed.otherIncome) : ''}
      ${flowRow('(ÔêÆ) Sa├¡das ÔÇö Dinheiro', computed.cashExpense, 'var(--error)')}
      ${flowRow('(ÔêÆ) Sa├¡das ÔÇö PIX/Outros', computed.pixExpense + computed.otherExpense, 'var(--error)')}
      <tr style="border-top:1px solid #eee;"><td style="padding-top:6px; font-weight:700;">Caixa esperado (dinheiro)</td><td style="text-align:right; padding-top:6px; font-weight:700;">${fmtMoney(computed.expectedCash)}</td></tr>
      <tr><td style="font-weight:700;">PIX/POS líquido esperado</td><td style="text-align:right; font-weight:700;">${fmtMoney(computed.pixNet)}</td></tr>
    </table>
    ${computed.memberIncome ? `<div style="margin-top:8px; border:1px solid var(--primary); border-radius:8px; padding:8px; background:#EEF3F8; font-size:12px;">
      <strong>Dízimos e ofertas de casa (membros):</strong> ${fmtMoney(computed.memberIncome)}
      ÔÇö D├¡zimos ${fmtMoney(computed.memberDizimo)} ÔÇó Ofertas ${fmtMoney(computed.memberOferta)}
      <div style="color:var(--text-muted); margin-top:2px;">Recebidos por PIX de casa e já confirmados pela tesouraria; incluídos nas entradas acima.</div>
    </div>` : ''}`;

    let proofsHtml = `<div style="margin-top:10px;">
      <div style="font-size:12px; color:var(--text-muted);">Comprovante do repasse em dinheiro (opcional)</div>`;
    proofsHtml += draft.repasseProof
      ? proofRow(draft.repasseProof, 'repasse', -1, false, sectorId)
      : `<label class="btn btn-outline" style="margin-top:6px; font-size:12px;">Anexar comprovante<input type="file" accept="image/*,application/pdf" style="display:none;" onchange="onPrestProofPicked(event,'repasse')"></label>`;
    proofsHtml += `</div>`;

    proofsHtml += `<div style="margin-top:10px;">
      <div style="font-size:12px; color:var(--text-muted);">Comprovantes de PIX/POS ${computed.pixIncome > 0 ? '(obrigatório — ofertas por PIX/POS)' : ''}</div>`;
    (draft.pixProofs || []).forEach((pr, i) => { proofsHtml += proofRow(pr, 'pix', i, false, sectorId); });
    proofsHtml += `<label class="btn btn-outline" style="margin-top:6px; font-size:12px;">Anexar comprovante(s)<input type="file" accept="image/*,application/pdf" multiple style="display:none;" onchange="onPrestProofPicked(event,'pix')"></label>
    </div>`;

    let statusHtml = '';
    if (existing) {
      statusHtml = `<div style="margin-top:12px; padding:8px; border-radius:8px; background:#fafafa; font-size:12px;">
        ${statusBadgePrestacao(existing.status)} ÔÇö enviada por ${existing.submittedBy || 'ÔÇö'}${existing.submittedAt ? ' em ' + new Date(existing.submittedAt).toLocaleString('pt-BR') : ''}
        ${existing.reviewedBy ? `<br>Conferida por ${existing.reviewedBy}${existing.reviewedAt ? ' em ' + new Date(existing.reviewedAt).toLocaleString('pt-BR') : ''}` : ''}
        ${existing.reviewNote ? `<br><strong>Observação da sede:</strong> ${existing.reviewNote}` : ''}
      </div>`;
    }

    const editable = `<div class="form-row" style="margin-top:8px;">
        <div class="form-group" style="margin:0;">
          <label class="form-label" style="font-size:12px;">Repasse em dinheiro (R$)</label>
          <input type="number" step="0.01" class="form-input" id="prestCash" value="${Number(draft.cash || 0).toFixed(2)}" oninput="onPrestValueInput('cash', this.value)" style="padding:10px; font-size:14px;">
          <div style="font-size:11px; margin-top:4px;">Divergência: <span id="prestDivCash">${divText(dCash)}</span></div>
        </div>
        <div class="form-group" style="margin:0;">
          <label class="form-label" style="font-size:12px;">Total PIX/POS (R$)</label>
          <input type="number" step="0.01" class="form-input" id="prestPix" value="${Number(draft.pix || 0).toFixed(2)}" oninput="onPrestValueInput('pix', this.value)" style="padding:10px; font-size:14px;">
          <div style="font-size:11px; margin-top:4px;">Divergência: <span id="prestDivPix">${divText(dPix)}</span></div>
        </div>
      </div>
      ${proofsHtml}
      <div class="form-group" style="margin-top:10px;">
        <label class="form-label" style="font-size:12px;">Valor enviado para quitação à sede / enviado a mais (R$)</label>
        <input type="number" step="0.01" class="form-input" id="prestAmountSentToSede" value="${Number(draft.amountSentToSede || 0).toFixed(2)}" oninput="onPrestValueInput('amountSentToSede', this.value)" style="padding:10px; font-size:14px;">
        <div style="font-size:11px; margin-top:4px; color:var(--text-muted); line-height:1.4;">Registre o valor enviado para quitação de despesas (inclusive valor enviado a mais). Se o valor não for enviado/confirmado pela sede, o saldo devedor fica negativo e acumulado para as próximas semanas.</div>
        ${existing && (Number(existing.carryOverPrev||0) !== 0 || Number(existing.carryOverBalance||0) !== 0) ? `<div style="margin-top:6px; font-size:12px; padding:8px 10px; border-radius:8px; background:#FFF8E1; border:1px solid #F0D48A; color:#7a5a00;">Saldo acumulado anterior: <strong>${fmtMoney(existing.carryOverPrev||0)}</strong> ⬢ Saldo acumulado desta semana: <strong style="color:${Number(existing.carryOverBalance||0)>0?'var(--error)':'var(--success)'};">${fmtMoney(existing.carryOverBalance||0)}</strong></div>` : ''}
      </div>
      <div class="form-group">
        <label class="form-label" style="font-size:12px;">Justificativa de divergência (obrigatória se houver diferença)</label>
        <textarea id="prestNote" rows="2" class="form-input" style="padding:10px; font-size:13px;" oninput="onPrestValueInput('note', this.value)" placeholder="Ex.: diferença por troco, taxa da maquininha...">${draft.note || ''}</textarea>
      </div>
      <button class="btn btn-primary" style="width:100%;" onclick="submitPrestacao()">Salvar prestação e enviar à sede</button>`;

    panel.innerHTML = `
      <div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">
        Processo: <strong>toda segunda-feira</strong> o tesoureiro do setor presta contas da <strong>semana anterior</strong> (segÔÇôdom). Confira o batimento, informe o <strong>repasse em dinheiro</strong> e anexe os <strong>comprovantes de PIX/POS</strong>. A sede confere e valida.
        <div style="margin-top:8px;"><button class="btn btn-ghost" style="padding:4px 10px; font-size:12px;" onclick="goPreviousWeekForPrestacao()">Prestar contas da semana anterior</button></div>
      </div>
      <div style="border:1px solid #eee; border-radius:10px; padding:12px; background:#fafafa; margin-bottom:6px;">
        <div style="font-weight:700; margin-bottom:4px;">Despesas pendentes:</div>
        ${computedTable}
      </div>
      ${locked ? `<div style="font-size:12px; color:var(--text-muted); margin-top:8px;">Presta├º├úo aprovada pela sede ÔÇö somente leitura.</div>` : editable}
      ${statusHtml}`;
    return;
  }

  // ---- sede: conferência e validação ----
  let rows = '';
  let pendingCount = 0;
  let memberTotalAll = 0;
  sectorsData.forEach(sec => {
    const c = prestacaoComputed(sec.id, week);
    const p = getPrestacao(sec.id, week);
    memberTotalAll += c.memberIncome || 0;
    if (p && p.status === 'submitted') pendingCount++;
    const dCash = p ? (Number(p.declaredCash) - c.expectedCash) : null;
    const dPix = p ? (Number(p.declaredPix) - c.pixIncome) : null;
    const divCell = (d) => d == null
      ? '<td style="text-align:right; color:var(--text-muted);">ÔÇö</td>'
      : `<td style="text-align:right; color:${Math.abs(d) <= PRESTACAO_TOLERANCE ? 'var(--success)' : 'var(--error)'};">${d >= 0 ? '+' : 'ÔêÆ'}${fmtMoney(Math.abs(d))}</td>`;
    rows += `<tr>
      <td style="padding:4px 0;">${String(sec.id).padStart(2, '0')} ÔÇö ${sec.name}</td>
      <td style="text-align:right;">${fmtMoney(c.cashIncome)}</td>
      <td style="text-align:right;">${fmtMoney(c.pixIncome)}</td>
      <td style="text-align:right;">${fmtMoney(c.expectedCash)}</td>
      ${divCell(dCash)}
      ${divCell(dPix)}
      <td style="text-align:center;">${p ? statusBadgePrestacao(p.status) : '<span style="color:var(--text-muted); font-size:11px;">Sem prestação</span>'}</td>
    </tr>`;
  });

  let detail = '';
  sectorsData.forEach(sec => {
    const c = prestacaoComputed(sec.id, week);
    const p = getPrestacao(sec.id, week);
    detail += `<div style="margin-top:14px; padding-top:12px; border-top:1px solid #eee;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start;">
        <div>
        <div style="font-weight:700; margin-bottom:4px;">Despesas pendentes:</div>
          <div style="font-size:12px; color:var(--text-muted);">Caixa esperado ${fmtMoney(c.expectedCash)} ⬢ PIX/POS esperado ${fmtMoney(c.pixIncome)}</div>
          ${c.memberIncome ? `<div style="font-size:12px; color:var(--primary); margin-top:2px;">Ôå│ D├¡zimos/ofertas de casa (membros): ${fmtMoney(c.memberIncome)} ÔÇö D├¡zimo ${fmtMoney(c.memberDizimo)} ÔÇó Oferta ${fmtMoney(c.memberOferta)}</div>` : ''}
        </div>
        <div style="text-align:right;">${p ? statusBadgePrestacao(p.status) : statusBadgePrestacao('open')}</div>
      </div>`;

    if (p) {
      const dCash = Number(p.declaredCash) - c.expectedCash;
      const dPix = Number(p.declaredPix) - c.pixIncome;
      const okC = Math.abs(dCash) <= PRESTACAO_TOLERANCE;
      const okP = Math.abs(dPix) <= PRESTACAO_TOLERANCE;
      detail += `<div style="font-size:12px; margin-top:6px;">
        Repasse declarado: <strong>${fmtMoney(p.declaredCash)}</strong> ? div. <span style="color:${okC ? 'var(--success)' : 'var(--error)'};">${dCash >= 0 ? '+' : '−'}${fmtMoney(Math.abs(dCash))}${okC ? ' ✓' : ' ⚠'}</span><br>
        PIX/POS declarado: <strong>${fmtMoney(p.declaredPix)}</strong> ? div. <span style="color:${okP ? 'var(--success)' : 'var(--error)'};">${dPix >= 0 ? '+' : '−'}${fmtMoney(Math.abs(dPix))}${okP ? ' ✓' : ' ⚠'}</span>
      </div>`;
      if (p.note) detail += `<div style="font-size:12px; margin-top:4px;"><strong>Justificativa:</strong> ${p.note}</div>`;
      if (p.reviewNote) detail += `<div style="font-size:12px; margin-top:4px;"><strong>Observação:</strong> ${p.reviewNote}</div>`;
      let proofs = '';
      if (p.repasseProof) proofs += proofRow(p.repasseProof, 'repasse', -1, true, sec.id);
      (p.pixProofs || []).forEach((pr, i) => { proofs += proofRow(pr, 'pix', i, true, sec.id); });
      detail += proofs
        ? `<div style="font-size:11px; color:var(--text-muted); margin-top:8px;">Comprovantes anexados:</div>${proofs}`
        : `<div style="font-size:11px; color:var(--text-muted); margin-top:6px;">Nenhum comprovante anexado.</div>`;
      if (p.status === 'submitted') {
        detail += `<div style="display:flex; gap:8px; margin-top:10px;">
          <button class="btn btn-primary" style="flex:1;" onclick="approvePrestacao(${sec.id})">Aprovar</button>
          <button class="btn btn-outline" style="flex:1; color:var(--error);" onclick="rejectPrestacao(${sec.id})">Rejeitar</button>
        </div>`;
      } else if (p.status === 'approved') {
        detail += `<button class="btn btn-ghost" style="width:100%; margin-top:10px;" onclick="reopenPrestacao(${sec.id})">Reabrir prestação</button>`;
      } else if (p.status === 'rejected') {
        detail += `<div style="font-size:11px; color:var(--text-muted); margin-top:6px;">Aguardando ajuste do setor.</div>`;
      }
    } else {
      detail += `<div style="font-size:12px; color:var(--text-muted); margin-top:6px;">Sem prestação enviada nesta semana.</div>`;
    }
    detail += `</div>`;
  });

  panel.innerHTML = `
    <div style="font-size:12px; color:var(--text-muted); margin-bottom:10px;">
      Conferência das prestações por setor (seg-dom). ${pendingCount ? `<strong>${pendingCount} prestação(ões) aguardando sua análise.</strong>` : 'Nenhuma prestação aguardando análise.'}
      ${memberTotalAll ? `<div style="margin-top:6px; color:var(--primary);"><strong>D├¡zimos e ofertas de casa (membros) na semana: ${fmtMoney(memberTotalAll)}</strong> ÔÇö j├í inclu├¡dos nas entradas PIX de cada setor.</div>` : ''}
    </div>
    <div style="border:1px solid #eee; border-radius:10px; padding:12px; background:#fafafa;">
      <table style="width:100%; border-collapse:collapse; font-size:12px;">
        <thead><tr style="text-align:left; color:var(--text-muted); border-bottom:1px solid #eee;">
          <th style="padding-bottom:4px;">Setor</th>
          <th style="text-align:right; padding-bottom:4px;">Ent. Dinheiro</th>
          <th style="text-align:right; padding-bottom:4px;">Ent. PIX/POS</th>
          <th style="text-align:right; padding-bottom:4px;">Caixa esp.</th>
          <th style="text-align:right; padding-bottom:4px;">Div. Caixa</th>
          <th style="text-align:right; padding-bottom:4px;">Div. PIX</th>
          <th style="text-align:center; padding-bottom:4px;">Status</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    ${detail}`;
}

// ============ INDICADOR: SETORES PENDENTES DE FECHAMENTO ============
// Semana de refer├¬ncia = semana corrente (segÔÇôdom), a mesma semana 0 usada
// pelo Fechamento Semanal e pela Prestação de Contas (displayedWeekStart).
function pendingClosureWeek() {
  return startOfWeekMonday(new Date());
}

// Garante que o card de pendências use os fechamentos atualizados do servidor.
// Sem isso, logo após o login o cache local pode estar vazio/antigo e todas as
// congregações apareceriam como "Aberta" mesmo já tendo fechado.
let pendingClosuresRefreshKey = null;
function ensurePendingClosuresFresh(week) {
  if (!HAS_FETCH_MODE()) return;
  const key = weekKeyFromAny(week);
  if (pendingClosuresRefreshKey === key) return;
  pendingClosuresRefreshKey = key;
  (async () => {
    try {
      await refreshWeekClosures(week);
      renderPendingClosures();
    } catch (e) {
      pendingClosuresRefreshKey = null; // permite nova tentativa no próximo render
    }
  })();
}

// Valor da prestação a repassar (dinheiro) de um setor numa semana
function prestacaoRepassFor(sectorId, week) {
  const p = getPrestacao(sectorId, week);
  if (p) return { value: Number(p.declaredCash) || 0, source: 'informado', prestacao: p };
  const c = prestacaoComputed(sectorId, week);
  // Repasse em dinheiro nunca é negativo (caixa deficitário: o que se entrega é zero)
  return { value: Math.max(0, c.expectedCash), source: 'previsto', prestacao: null };
}

function renderPendingClosures() {
  const card = $('pendingClosuresCard');
  if (!card) return;
  const grid = $('dashGrid');
  const role = currentUser?.role;
  if (role !== 'sede' && role !== 'tesoureiro_setor') { card.style.display = 'none'; if (grid) grid.classList.remove('has-pending'); return; }

  const week = pendingClosureWeek();
  ensurePendingClosuresFresh(week);
  const { start, end } = weekBounds(week);
  const range = `${start.toLocaleDateString('pt-BR')} a ${end.toLocaleDateString('pt-BR')}`;

  card.style.display = 'block';
  if (grid) grid.classList.add('has-pending');
  $('pendingClosuresMeta').textContent = `${isoWeekInfo(week).label} ÔÇó ${range} (segÔÇôdom)`;

  // Título/legenda variam por perfil: a sede acompanha setores; o setor
  // acompanha as congregações que ainda não fecharam/validaram a semana.
  const titleEl = $('pendingClosuresTitle');
  const hintEl = $('pendingClosuresHint');
  if (role === 'tesoureiro_setor') {
    if (titleEl) titleEl.textContent = 'Congregações Pendentes';
    if (hintEl) hintEl.textContent = 'Fechamento congrega├º├úo ÔåÆ setor';
    renderPendingCongregationsForSector(week);
    return;
  }
  if (titleEl) titleEl.textContent = 'Setores Pendentes de Fechamento';
  if (hintEl) hintEl.textContent = 'Repasse da prestação (dinheiro)';

  const pending = sectorsData.filter(sec => !getClosureFor('setor', sec.id, null, week));
  $('pendingClosuresCount').textContent = pending.length ? `(${pending.length})` : '';

  if (!pending.length) {
    $('pendingClosuresList').innerHTML = `<div style="color:var(--success); font-size:13px; padding:6px 0;">Todos os setores fecharam a semana. Ô£ô</div>`;
    return;
  }

  let totalRepass = 0;
  const rows = pending.map(sec => {
    const r = prestacaoRepassFor(sec.id, week);
    totalRepass += r.value;
    const badge = statusBadgePrestacao(r.prestacao ? r.prestacao.status : 'open');
    const srcTxt = r.source === 'informado' ? 'declarado' : 'previsto';
    return `<div class="list-item" style="align-items:flex-start;">
      <div class="list-item-info">
          <div class="list-item-title" style="color:var(--warning);">${a.name || 'Pessoa sem nome'} ÔÇö c├│digo ${a.memberCode}</div>
        <div class="list-item-sub">Repasse ${srcTxt}: <strong style="color:var(--text);">${fmtMoney(r.value)}</strong> ⬢ Prestação: ${badge}</div>
      </div>
      <button class="btn btn-outline" style="padding:6px 12px; font-size:12px; white-space:nowrap;" onclick="openPendingWeekClose()">Ver</button>
    </div>`;
  }).join('');

  $('pendingClosuresList').innerHTML = rows +
    `<div style="border-top:1px solid #eee; margin-top:8px; padding-top:8px; font-size:13px; font-weight:700; display:flex; justify-content:space-between;">
      <span>Total a repassar (${pending.length} setor${pending.length > 1 ? 'es' : ''})</span><span>${fmtMoney(totalRepass)}</span>
    </div>`;
}

// Perfil setor: relação das congregações do setor que ainda estão em aberto
// (não fecharam) ou fechadas aguardando validação do próprio setor.
function renderPendingCongregationsForSector(week) {
  const sector = sectorsData.find(s => s.id === currentUser?.sectorId);
  const listEl = $('pendingClosuresList');
  if (!sector) {
    $('pendingClosuresCount').textContent = '';
    if (listEl) listEl.innerHTML = `<div style="color:var(--text-muted); font-size:13px; padding:6px 0;">Setor não encontrado.</div>`;
    return;
  }

  const wk = weekKeyFromAny(week);
  const items = (sector.congregations || []).map(cong => {
    const cl = getClosureFor('congregacao', sector.id, cong.id, week);
    const status = cl ? cl.status : 'open';
    const sums = weekSumsFor(scopeCong(sector.id, cong.id), week);
    const pendingExp = pendingExpensesInWeek(scopeCong(sector.id, cong.id), week);
    return { cong, cl, status, sums, pendingExp };
  }).filter(x => x.status !== 'validated');

  $('pendingClosuresCount').textContent = items.length ? `(${items.length})` : '';

  if (!items.length) {
    if (listEl) listEl.innerHTML = `<div style="color:var(--success); font-size:13px; padding:6px 0;">Todas as congrega├º├Áes do setor fecharam e foram validadas nesta semana. Ô£ô</div>`;
    return;
  }

  const rows = items.map(({ cong, cl, status, sums, pendingExp }) => {
    const pct = Math.round((sums.ratio || 0) * 100);
    const money = (sums.income || sums.expense)
      ? `Rec. ${fmtMoney(sums.income)} ⬢ Desp. ${fmtMoney(sums.expense)} ⬢ ${pct}%`
      : 'Sem movimentos na semana';
    const action = status === 'open'
      ? `<button type="button" class="btn btn-outline" style="padding:4px 10px; font-size:11px; white-space:nowrap;" ${pendingExp.length ? 'disabled title="Aprove as despesas pendentes antes de fechar"' : ''} onclick="closeCongregationForWeek(${sector.id}, ${cong.id}, '${wk}')">Fechar</button>`
      : `<button type="button" class="btn btn-primary" style="padding:4px 10px; font-size:11px; white-space:nowrap;" onclick="validateCongregationClosureForWeek(${sector.id}, ${cong.id}, '${wk}')">Validar</button>`;
    return `<div class="list-item" style="align-items:flex-start;">
      <div class="list-item-info">
          <div class="list-item-title" style="color:var(--warning);">${a.name || 'Pessoa sem nome'} ÔÇö c├│digo ${a.memberCode}</div>
        <div class="list-item-sub">${money}${sums.exceeded ? ' ⬢ <span style="color:var(--error); font-weight:700;">EXCEDEU 40%</span>' : ''}</div>
        ${cl && cl.justification ? `<div class="list-item-sub" style="color:var(--text-muted);"><strong>Just.:</strong> ${esc(cl.justification)}</div>` : ''}
        ${pendingExpensesBlock(pendingExp)}
      </div>
      <div style="text-align:right; display:flex; flex-direction:column; align-items:flex-end; gap:4px;">
        <div>${statusBadge(status)}</div>
        <div>${action}</div>
      </div>
    </div>`;
  }).join('');

  if (listEl) listEl.innerHTML = rows;
}

// Abre a tela de fechamento na mesma semana do indicador (semana corrente)
function openPendingWeekClose() { weekOffset = 0; navigate('screenWeeklyClose'); }
function openWeeklyOverviewScreen() { weekOffset = 0; navigate('screenWeeklyClose'); }

function refreshWeekAlertBanner() {
  const banner = $('weekAlertBanner');
  if (!banner) return;
  const week = displayedWeekStart();
  let sums = null;
  if (currentUser.role === 'tesoureiro_congregacao') sums = weekSumsFor(scopeCong(currentUser.sectorId, currentUser.congregationId), week);
  else if (currentUser.role === 'tesoureiro_setor') sums = weekSumsFor(scopeSector(currentUser.sectorId), week);
  else { banner.style.display = 'none'; return; }

  if (!sums.exceeded) { banner.style.display = 'none'; return; }
  const pct = Math.round(sums.ratio * 100);
  $('weekAlertText').innerHTML = `Despesas de <strong>${fmtMoney(sums.expense)}</strong> sobre receitas de ${fmtMoney(sums.income)} (<strong>${pct}%</strong>). Limite permitido: 40% (${fmtMoney(sums.income * EXPENSE_LIMIT_RATIO)}).`;

  // Preenche com justificativa existente, se houver
  const ta = $('weekJustification');
  if (ta && !ta.value) {
    let existing = '';
    if (currentUser.role === 'tesoureiro_congregacao') {
      const cl = getClosureFor('congregacao', currentUser.sectorId, currentUser.congregationId, displayedWeekStart());
      const al = Storage.getAlerts().find(a => a.id === alertIdFor('congregacao', currentUser.sectorId, currentUser.congregationId, weekKeyOf(displayedWeekStart())));
      existing = (cl && cl.justification) || (al && al.justification) || '';
    }
    if (existing) ta.value = existing;
  }
  $('weekAlertBanner').style.display = 'block';
}

// ---- Ações do fluxo ----
function promptJustification(msg) {
  if (typeof window !== 'undefined' && typeof window.prompt === 'function') {
    return (window.prompt(msg) || '').trim();
  }
  return '';
}

async function closeCongregationWeek() {
  if (!currentUser || currentUser.role !== 'tesoureiro_congregacao') return showToast('Apenas o tesoureiro da congrega??o fecha a semana local', 'error');
  return closeCongregationFor(currentUser.sectorId, currentUser.congregationId, displayedWeekStart());
}

// Converte uma chave de semana "YYYY-MM-DD" em Date local (sem deslocamento de fuso)
function parseWeekKeyLocal(key) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

// Resolve a semana de uma ação: chave "YYYY-MM-DD", Date ou semana exibida
function resolveWeekRef(weekRef) {
  if (!weekRef) return displayedWeekStart();
  if (weekRef instanceof Date) return startOfWeekMonday(weekRef);
  return parseWeekKeyLocal(weekRef) || displayedWeekStart();
}

// Fecha a semana de uma congregação a partir do painel do setor/sede (semana exibida)
function _closingMoney(v) { return fmtMoney(Number(v) || 0); }

function closingExpenseBreakdown(scopeFilter, weekRef) {
  const { start, end } = weekBounds(weekStartDate(weekRef));
  const list = Storage.getExpenses().filter(e => {
    const t = new Date(e.date).getTime();
    return t >= start.getTime() && t <= end.getTime() && scopeFilter(e) && !isCanceledExpense(e);
  });
  const sum = arr => arr.reduce((s, e) => s + (Number(e.value) || 0), 0);
  const paid = list.filter(e => expenseReviewState(e) === 'paid');
  const aQuitar = list.filter(e => expenseReviewState(e) === 'approved'); // aprovadas, ainda não marcadas como pagas
  const pending = list.filter(e => ['pending', 'flagged'].includes(expenseReviewState(e)));
  const sentToSede = list.filter(e => !!e.sentToSede);
  return {
    list,
    total: sum(list.filter(e => isExpenseApproved(e) || expenseReviewState(e) === 'paid')),
    paidTotal: sum(paid),
    paidCount: paid.length,
    aQuitarTotal: sum(aQuitar),
    aQuitarCount: aQuitar.length,
    pendingTotal: sum(pending),
    pendingCount: pending.length,
    sentToSedeTotal: sum(sentToSede),
    sentToSedeCount: sentToSede.length,
  };
}

async function fetchSettlementSummarySafe(sectorId, weekRef) {
  if (!HAS_FETCH_MODE() || !sectorId) return null;
  try {
    const wk = weekKeyFromAny(resolveWeekRef(weekRef));
    const out = await Api.get('/api/acerto/items?week=' + encodeURIComponent(wk) + '&sectorId=' + encodeURIComponent(sectorId));
    return out && out.summary ? out.summary : null;
  } catch (e) {
    return null;
  }
}

function closingSummaryHtml({ title, periodLabel, income, expense, paidTotal, aQuitarTotal, sentToSedeTotal, pendingCount, pendingTotal, balance, settlement, extraNoteFieldId, showRemittanceField }) {
  const saldo = Number(balance);
  const saldoColor = saldo < 0 ? 'var(--error)' : 'var(--success)';
  const rows = [
    ['Recebimentos (entradas)', _closingMoney(income), 'var(--success)'],
    ['Saídas/despesas (total)', _closingMoney(expense), 'var(--error)'],
    ['Despesas pagas/quitadas', _closingMoney(paidTotal), ''],
    ['Despesas a quitar (não pagas)', _closingMoney(aQuitarTotal), aQuitarTotal > 0 ? 'var(--warning)' : ''],
  ];
  if (sentToSedeTotal > 0) rows.push(['Despesas enviadas à sede', _closingMoney(sentToSedeTotal), 'var(--primary)']);
  rows.push(['Saldo do período', _closingMoney(saldo), saldoColor]);

  let settlementHtml = '';
  if (settlement) {
    const toProvision = Number(settlement.toProvision || 0);
    const quitRem = Number(settlement.quitadasRemaining || 0);
    const enviada = Number(settlement.enviadaSede || 0);
    const aQuitar = Number(settlement.aQuitarAmount || 0);
    const provisioned = Number(settlement.aQuitarProvisioned || 0);
    settlementHtml = `
      <div style="margin-top:12px; padding:12px; border-radius:10px; background:#F7F9FC; border:1px solid #D9E2EF;">
        <div style="font-weight:700; margin-bottom:8px; color:var(--primary);">Acerto de contas (setor/sede)</div>
        <div style="display:grid; gap:6px; font-size:13px;">
          <div style="display:flex; justify-content:space-between; gap:10px;"><span>Quitadas (pagas)</span><strong>${_closingMoney(settlement.quitadasPaid || 0)}</strong></div>
          <div style="display:flex; justify-content:space-between; gap:10px;"><span>Quitadas com remanescente a prestar contas</span><strong style="color:${quitRem>0?'var(--warning)':''};">${_closingMoney(quitRem)}</strong></div>
          <div style="display:flex; justify-content:space-between; gap:10px;"><span>A quitar (valor total)</span><strong style="color:${aQuitar>0?'var(--warning)':''};">${_closingMoney(aQuitar)}</strong></div>
          <div style="display:flex; justify-content:space-between; gap:10px;"><span>Provisionado para quitar</span><strong>${_closingMoney(provisioned)}</strong></div>
          <div style="display:flex; justify-content:space-between; gap:10px;"><span>Falta provisionar / quitar</span><strong style="color:${toProvision>0?'var(--error)':'var(--success)'};">${_closingMoney(toProvision)}</strong></div>
          <div style="display:flex; justify-content:space-between; gap:10px;"><span>Enviadas à sede para quitação</span><strong style="color:${enviada>0?'var(--primary)':''};">${_closingMoney(enviada)}</strong></div>
        </div>
        ${(aQuitar > 0 || enviada > 0 || toProvision > 0) ? `<div style="margin-top:10px; font-size:12px; color:#7a4a00; line-height:1.45; background:#FFF8E1; border:1px solid #F0D48A; padding:10px; border-radius:8px;">
          <strong>Atenção:</strong> valores <strong>a quitar/enviados à sede</strong> devem ser provisionados e enviados para quitação. Se o valor não for enviado, o fechamento fica <strong>negativo/devedor</strong> e o saldo pendente fica <strong>acumulado para as próximas semanas</strong> até a quitação.
        </div>` : ''}
      </div>`;
  }

  const pendingWarn = pendingCount > 0
    ? `<div style="margin-top:10px; padding:10px; border-radius:8px; background:#FDECEA; border:1px solid #F5C6C6; color:#8a1f1f; font-size:12px; line-height:1.45;"><strong>Bloqueio:</strong> há ${pendingCount} despesa(s) aguardando aprovação (${_closingMoney(pendingTotal)}). Aprove antes de fechar.</div>`
    : '';

  const remittanceField = showRemittanceField ? `
    <div style="margin-top:12px; padding:12px; border-radius:10px; background:#F8FAF8; border:1px solid #D7E7D8;">
      <label style="display:block; font-size:12px; font-weight:700; color:var(--text); margin-bottom:6px;">Valor enviado para quitação / enviado a mais (R$)</label>
      <input id="${extraNoteFieldId || 'closeRemittanceAmount'}" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0,00" style="width:100%; padding:10px 12px; border:1px solid #cfd8dc; border-radius:8px; font-size:14px;" />
      <div style="margin-top:6px; font-size:11px; color:var(--text-muted); line-height:1.4;">Informe o valor que está sendo enviado agora para quitação (inclusive valor a mais). O recebedor deve conferir: se não foi enviado, o saldo fica negativo e acumulado para a próxima semana.</div>
    </div>` : '';

  return `
    <div style="text-align:left;">
      <div style="font-size:13px; color:var(--text-muted); margin-bottom:10px;">${esc(title)}<br><strong style="color:var(--text);">${esc(periodLabel)}</strong></div>
      <div style="display:grid; gap:6px; font-size:13px;">
        ${rows.map(([label, val, color]) => `<div style="display:flex; justify-content:space-between; gap:10px; padding:6px 0; border-bottom:1px solid #f0f0f0;"><span>${esc(label)}</span><strong style="color:${color || 'var(--text)'};">${val}</strong></div>`).join('')}
      </div>
      ${pendingWarn}
      ${settlementHtml}
      ${remittanceField}
      <div style="margin-top:12px; padding:10px 12px; border-radius:8px; background:#FFF8E1; border:1px solid #F0D48A; color:#7a5a00; font-size:13px; line-height:1.45;"><strong>Tem certeza que deseja fechar?</strong> Confira os valores acima. Após fechar, a semana fica registrada para prestação de contas.</div>
    </div>`;
}

function canCloseCongregationScope(sectorId, congregationId) {
  if (!currentUser) return false;
  if (currentUser.role === 'sede') return true;
  if (currentUser.role === 'tesoureiro_setor') return currentUser.sectorId === sectorId;
  if (currentUser.role === 'tesoureiro_congregacao') return currentUser.sectorId === sectorId && currentUser.congregationId === congregationId;
  return false;
}

async function closeCongregationFor(sectorId, congregationId, weekRef) {
  if (!canCloseCongregationScope(sectorId, congregationId)) return showToast('Sem permiss?o para fechar esta congrega??o', 'error');
  const wk = resolveWeekRef(weekRef);
  const existing = getClosureFor('congregacao', sectorId, congregationId, wk);
  if (existing) return showToast('Esta semana j? foi fechada.', 'warning');

  const pendingExp = pendingExpensesInWeek(scopeCong(sectorId, congregationId), wk);
  if (pendingExp.length && currentUser?.role !== 'sede') {
    const listHtml = pendingExp.map(e => `<li style="margin:6px 0;">${esc(e.category || 'Despesa')} ÔÇö ${fmtMoney(e.value || 0)} <span style="color:#8a6d00;">(aguardando aprova├º├úo do setor)</span></li>`).join('');
    return showModalHtml('Não é possível fechar a semana', `
      <div style="text-align:left; font-size:13px; line-height:1.5;">
        <div style="padding:10px 12px; background:#FFF8E1; border:1px solid #F0D48A; border-radius:8px; color:#7a5a00; margin-bottom:10px;">
          <strong>Existem ${pendingExp.length} despesa(s) pendente(s) de aprovação pelo setor.</strong>
        </div>
        <p>Para fechar a semana, é necessário:</p>
        <ul style="margin:6px 0 10px 18px;">
          <li><strong>Aprovação do setor</strong> (o setor deve aprovar/rejeitar as despesas), <strong>ou</strong></li>
          <li><strong>Excluir/cancelar a despesa</strong> do movimento (se foi lançada errada) enquanto o movimento estiver aberto.</li>
        </ul>
        <div style="font-weight:700; margin-bottom:4px;">Despesas pendentes:</div>
        <ul style="margin:0 0 0 18px; padding:0;">${listHtml}</ul>
      </div>`, () => {}, { confirmLabel: 'Entendi', confirmClass: 'btn-primary' });
  }

  const sums = weekSumsFor(scopeCong(sectorId, congregationId), wk);
  const brk = closingExpenseBreakdown(scopeCong(sectorId, congregationId), wk);
  const cong = (sectorsData.find(s=>s.id===sectorId)?.congregations||[]).find(c=>c.id===congregationId);
  const sector = sectorsData.find(s=>s.id===sectorId);
  const label = cong ? (cong.code + ' - ' + cong.name) : ('Congrega??o ' + congregationId);
  const periodLabel = isoWeekInfo(wk).label + (sector ? ' — ' + sector.name : '');
  const settlement = await fetchSettlementSummarySafe(sectorId, wk);

  const html = closingSummaryHtml({
    title: 'Confer?ncia antes de fechar a semana da congrega??o: ' + label,
    periodLabel,
    income: sums.income,
    expense: sums.expense,
    paidTotal: brk.paidTotal,
    aQuitarTotal: brk.aQuitarTotal,
    sentToSedeTotal: brk.sentToSedeTotal,
    pendingCount: brk.pendingCount,
    pendingTotal: brk.pendingTotal,
    balance: sums.balance,
    settlement,
    extraNoteFieldId: 'closeRemittanceAmountCong',
    showRemittanceField: (brk.aQuitarTotal > 0 || brk.sentToSedeTotal > 0 || (settlement && (Number(settlement.toProvision||0) > 0 || Number(settlement.enviadaSede||0) > 0 || Number(settlement.aQuitarAmount||0) > 0)))
  });

  showModalHtml('Tem certeza que deseja fechar a semana?', html, async () => {
    let justification = ($('weekJustification')?.value || '').trim();
    const remEl = $('closeRemittanceAmountCong');
    const remAmt = remEl ? Number(remEl.value || 0) : 0;
    if (remAmt > 0) {
      const remNote = '[Remessa para quita??o: ' + fmtMoney(remAmt) + ']';
      justification = justification ? (justification + ' ' + remNote) : remNote;
    }
    if (sums.exceeded && !justification.replace(/\[Remessa.*?\]/g,'').trim()) {
      const j2 = promptJustification('Despesas excederam 40% das receitas. Justifique o excedente:');
      if (!j2) return showToast('Justificativa obrigat?ria para fechar o excedente', 'error');
      justification = j2 + (remAmt > 0 ? ' [Remessa para quita??o: ' + fmtMoney(remAmt) + ']' : '');
    }
    if (HAS_FETCH_MODE()) {
      try {
        const out = await Api.post('/api/closures/close', {
          scope: 'congregacao',
          week: weekKeyFromAny(wk),
          congregationId,
          justification,
        });
        Storage.saveWeekClosure(mapClosure(out.closure));
        await refreshAlerts().catch(() => {});
      } catch (e) { return apiErrorToast(e); }
    } else {
      Storage.saveWeekClosure(buildClosure('congregacao', sectorId, congregationId, sums, justification, wk));
      if (sums.exceeded) registerExcessAlert('congregacao', sectorId, congregationId, wk, sums, justification);
    }
    showToast('Semana da congrega??o fechada!', 'success');
    renderWeeklyClose();
    if ($('screenDashboard')?.classList.contains('active')) renderDashboard();
  }, { confirmLabel: 'Sim, fechar semana', confirmClass: 'btn-primary' });
}

// Fecha uma congregação numa semana explícita (usado pelo card do painel do setor)
function closeCongregationForWeek(sectorId, congregationId, weekKey) {
  return closeCongregationFor(sectorId, congregationId, weekKey);
}


function canManageClosureScope(sectorId) {
  if (!currentUser) return false;
  if (currentUser.role === 'sede') return true;
  if (currentUser.role === 'tesoureiro_setor') return currentUser.sectorId === sectorId;
  return false;
}

async function validateCongregationClosure(sectorId, congregationId, weekRef) {
  if (!canManageClosureScope(sectorId)) return showToast('Sem permissão para validar este setor', 'error');
  const wk = resolveWeekRef(weekRef);
  const cl = getClosureFor('congregacao', sectorId, congregationId, wk);
  if (!cl) return showToast('Congregação ainda não fechou a semana', 'error');

  let justification = cl.justification || '';
  if (cl.exceeded && !justification) {
    justification = promptJustification('Despesas excederam 40% das receitas. Justifique o excedente autorizado:');
    if (!justification) return showToast('Justificativa obrigatória para validar o excedente', 'error');
  }

  if (HAS_FETCH_MODE()) {
    try {
      const out = await Api.post('/api/closures/' + encodeURIComponent(cl.id) + '/validate', { justification });
      Storage.saveWeekClosure(mapClosure(out.closure));
    } catch (e) { return apiErrorToast(e); }
  } else {
    cl.justification = justification;
    cl.status = 'validated';
    cl.validatedBy = currentUser.name;
    cl.validatedAt = new Date().toISOString();
    Storage.saveWeekClosure(cl);
    if (cl.exceeded) {
      registerExcessAlert('congregacao', sectorId, congregationId, wk, weekSumsFor(scopeCong(sectorId, congregationId), wk), justification);
    }
  }
  showToast('Fechamento da congregação validado', 'success');
  renderWeeklyClose();
  if ($('screenDashboard')?.classList.contains('active')) renderDashboard();
}

// Valida uma congregação numa semana explícita (usado pelo card do painel do setor)
function validateCongregationClosureForWeek(sectorId, congregationId, weekKey) {
  return validateCongregationClosure(sectorId, congregationId, weekKey);
}

async function closeSectorWeek(sectorId, weekRef) {
  if (sectorId == null) sectorId = currentUser?.sectorId;
  if (!canManageClosureScope(sectorId)) return showToast('Sem permiss?o para fechar este setor', 'error');
  const sector = sectorsData.find(s => s.id === sectorId);
  if (!sector) return showToast('Setor n?o encontrado', 'error');
  const wk = resolveWeekRef(weekRef || displayedWeekStart());

  const pending = sector.congregations
    .map(c => getClosureFor('congregacao', sector.id, c.id, wk))
    .filter(cl => !cl || cl.status !== 'validated');
  if (pending.length > 0) {
    return showToast(`Ainda faltam ${pending.length} congrega??o(?es) validar(em) o fechamento`, 'error');
  }
  if (getClosureFor('setor', sector.id, null, wk)) return showToast('Semana do setor j? fechada', 'warning');

  const sums = weekSumsFor(scopeSector(sector.id), wk);
  const brk = closingExpenseBreakdown(scopeSector(sector.id), wk);
  const settlement = await fetchSettlementSummarySafe(sector.id, wk);
  const periodLabel = isoWeekInfo(wk).label + ' — ' + sector.name;
  const html = closingSummaryHtml({
    title: 'Confer?ncia antes de fechar a semana do setor: ' + sector.name,
    periodLabel,
    income: sums.income,
    expense: sums.expense,
    paidTotal: brk.paidTotal,
    aQuitarTotal: brk.aQuitarTotal,
    sentToSedeTotal: brk.sentToSedeTotal,
    pendingCount: brk.pendingCount,
    pendingTotal: brk.pendingTotal,
    balance: sums.balance,
    settlement,
    extraNoteFieldId: 'closeRemittanceAmountSector',
    showRemittanceField: true
  });

  showModalHtml('Tem certeza que deseja fechar o setor?', html, async () => {
    let justification = ($('weekJustification')?.value || '').trim();
    const remEl = $('closeRemittanceAmountSector');
    const remAmt = remEl ? Number(remEl.value || 0) : 0;
    if (remAmt > 0) {
      const remNote = '[Remessa para quita??o: ' + fmtMoney(remAmt) + ']';
      justification = justification ? (justification + ' ' + remNote) : remNote;
    }
    if (sums.exceeded && !justification.replace(/\[Remessa.*?\]/g,'').trim()) {
      const j2 = promptJustification('Despesas do setor excederam 40% das receitas. Justifique o excedente autorizado:');
      if (!j2) return showToast('Justificativa obrigat?ria para fechar o setor', 'error');
      justification = j2 + (remAmt > 0 ? ' [Remessa para quita??o: ' + fmtMoney(remAmt) + ']' : '');
    }
    if (HAS_FETCH_MODE()) {
      try {
        const out = await Api.post('/api/closures/close', { scope: 'setor', week: weekKeyFromAny(wk), sectorId: sector.id, justification });
        Storage.saveWeekClosure(mapClosure(out.closure));
        await refreshAlerts().catch(() => {});
      } catch (e) { return apiErrorToast(e); }
    } else {
      Storage.saveWeekClosure(buildClosure('setor', sector.id, null, sums, justification, wk));
      if (sums.exceeded) {
        registerExcessAlert('setor', sector.id, null, wk, sums, justification);
      }
    }
    showToast('Semana do setor fechada com sucesso', 'success');
    renderWeeklyClose();
    if ($('screenConsultas')?.classList.contains('active')) await refreshConsultas().catch(()=>{});
  }, { confirmLabel: 'Sim, fechar setor', confirmClass: 'btn-primary' });
}

// Reabrir fechamentos (sede ou tesoureiro de setor responsável)
function reopenCongregationClosure(sectorId, congregationId) {
  if (!canManageClosureScope(sectorId)) return showToast('Sem permissão para reabrir', 'error');
  const wk = displayedWeekStart();
  const cl = getClosureFor('congregacao', sectorId, congregationId, wk);
  if (!cl) return showToast('Fechamento não encontrado', 'warning');
  showModal('Reabrir semana', 'Reabrir o fechamento desta congregação? O fechamento do setor também será reaberto.', async () => {
    if (HAS_FETCH_MODE()) {
      try { await Api.post('/api/closures/' + encodeURIComponent(cl.id) + '/reopen'); }
      catch (e) { return apiErrorToast(e); }
      try { await refreshWeekClosures(wk); } catch (e) { /* mantém cache local */ }
    } else {
      Storage.deleteWeekClosure(cl.id);
      const scl = getClosureFor('setor', sectorId, null, wk);
      if (scl) Storage.deleteWeekClosure(scl.id);
    }
    showToast('Semana da congregação reaberta', 'success');
    renderWeeklyClose();
  });
}

function reopenSectorClosure(sectorId) {
  if (!canManageClosureScope(sectorId)) return showToast('Sem permissão para reabrir este setor', 'error');
  const wk = displayedWeekStart();
  const scl = getClosureFor('setor', sectorId, null, wk);
  if (!scl) return showToast('Fechamento do setor não encontrado', 'warning');
  showModal('Reabrir semana do setor', 'Reabrir o fechamento do setor? As congregações permanecem validadas.', async () => {
    if (HAS_FETCH_MODE()) {
      try { await Api.post('/api/closures/' + encodeURIComponent(scl.id) + '/reopen'); }
      catch (e) { return apiErrorToast(e); }
      try { await refreshWeekClosures(wk); } catch (e) { /* mantém cache local */ }
    } else {
      Storage.deleteWeekClosure(scl.id);
    }
    showToast('Semana do setor reaberta', 'success');
    renderWeeklyClose();
  });
}

async function saveWeekJustification() {
  const text = ($('weekJustification')?.value || '').trim();
  if (!text) return showToast('Digite a justificativa', 'error');
  const wk = displayedWeekStart();

  let scope, sectorId, congregationId;
  if (currentUser.role === 'tesoureiro_congregacao' || currentUser.role === 'coletor') {
    scope = 'congregacao'; sectorId = currentUser.sectorId; congregationId = currentUser.congregationId;
  } else if (currentUser.role === 'tesoureiro_setor') {
    scope = 'setor'; sectorId = currentUser.sectorId; congregationId = null;
  } else {
    return showToast('Perfil sem justificativa semanal', 'error');
  }

  const cl = getClosureFor(scope, sectorId, congregationId, wk);
  if (cl && HAS_FETCH_MODE()) {
    try {
      const out = await Api.put('/api/closures/' + encodeURIComponent(cl.id) + '/justification', { justification: text });
      Storage.saveWeekClosure(mapClosure(out.closure));
    } catch (e) { return apiErrorToast(e); }
  } else if (cl) {
    cl.justification = text; Storage.saveWeekClosure(cl);
  }

  const sums = weekSumsFor(scope === 'setor' ? scopeSector(sectorId) : scopeCong(sectorId, congregationId), wk);
  registerExcessAlert(scope, sectorId, congregationId, wk, sums, text);

  showToast('Justificativa salva', 'success');
  renderWeeklyClose();
}

// Justificativa da semana exibida, conforme o escopo do perfil atual
function currentWeekJustification() {
  const wk = displayedWeekStart();
  let cl = null;
  if (currentUser.role === 'tesoureiro_congregacao') cl = getClosureFor('congregacao', currentUser.sectorId, currentUser.congregationId, wk);
  else if (currentUser.role === 'tesoureiro_setor') cl = getClosureFor('setor', currentUser.sectorId, null, wk);
  return (cl && cl.justification) || ($('weekJustification')?.value || '').trim();
}

// ---- Alertas no painel do admin sede ----
function renderAdminAlerts() {
  const card = $('adminAlertsCard');
  if (!card) return;
  if (!currentUser) { card.style.display = 'none'; return; }
  if (currentUser.role !== 'sede') { card.style.display = 'none'; return; }

  const alerts = Storage.getAlerts().filter(a => !a.read);
  if (!alerts.length) { card.style.display = 'none'; return; }

  card.style.display = 'block';
  $('adminAlertsCount').textContent = `(${alerts.length})`;
  $('adminAlerts').innerHTML = alerts.slice().sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)).map(a => {
    if (a.type === 'cadastro_pendente') {
      const s = a.sectorId != null ? sectorsData.find(x => x.id === a.sectorId) : null;
      const c = s && a.congregationId != null ? s.congregations.find(x => x.id === a.congregationId) : null;
      const local = c ? `Setor ${String(a.sectorId).padStart(2, '0')} ÔÇó ${c.code} ÔÇö ${c.name}`
        : s ? `Setor ${String(a.sectorId).padStart(2, '0')} ÔÇö ${s.name}`
        : 'Sem setor/congregação definidos';
      return `<div class="list-item" style="align-items:flex-start;">
        <div class="list-item-info">
          <div class="list-item-title" style="color:var(--warning);">${a.name || 'Pessoa sem nome'} ÔÇö c├│digo ${a.memberCode}</div>
          <div class="list-item-sub">${local}</div>
          <div class="list-item-sub" style="color:var(--text-muted);">Cadastro criado no balcão com dados parciais. Solicite ao membro completar o cadastro no aplicativo (código ${a.memberCode}).</div>
        </div>
        <button class="btn btn-ghost" style="padding:6px 10px; font-size:12px;" onclick="dismissAlert('${a.id}')">Marcar lido</button>
      </div>`;
    }
    const s = sectorsData.find(x => x.id === a.sectorId);
    const c = s?.congregations.find(x => x.id === a.congregationId);
    const local = c ? `Setor ${String(a.sectorId).padStart(2, '0')} ÔÇó ${c.code} ÔÇö ${c.name}` : `Setor ${String(a.sectorId).padStart(2, '0')} ÔÇö ${s ? s.name : ''}`;
    return `<div class="list-item" style="align-items:flex-start;">
      <div class="list-item-info">
        <div class="list-item-title" style="color:var(--error);">${local}</div>
        <div class="list-item-sub">Semana de ${a.weekStart.split('-').reverse().join('/')} ⬢ Despesas ${fmtMoney(a.expense)} de ${fmtMoney(a.income)} (<strong>${Math.round(a.ratio * 100)}%</strong>, limite 40%)</div>
        <div class="list-item-sub" style="color:var(--text-muted);">${a.justification ? '<strong>Justificativa:</strong> ' + a.justification : 'Sem justificativa (aguardando tesoureiro de setor)'}</div>
      </div>
      <button class="btn btn-ghost" style="padding:6px 10px; font-size:12px;" onclick="dismissAlert('${a.id}')">Marcar lido</button>
    </div>`;
  }).join('');
}

async function dismissAlert(id) {
  const a = Storage.getAlerts().find(x => x.id === id);
  if (!a) return;
  if (HAS_FETCH_MODE() && !/^(exc_|pend_)/.test(String(id))) {
    try { await Api.post('/api/alerts/' + encodeURIComponent(id) + '/read'); }
    catch (e) { return apiErrorToast(e); }
  }
  a.read = true;
  Storage.saveAlert(a);
  renderAdminAlerts();
  showToast('Alerta arquivado', 'success');
}

// ============ ENTRIES SCREEN (Lançamentos) ============
let currentFilter = 'all';
let currentEntriesStatus = 'all'; // 'all' | 'pending'

function openPendingPixConfirmations() {
  currentFilter = 'all';
  currentEntriesStatus = 'pending';
  navigate('screenEntries');
}

function pendingPixReceiptsInScope() {
  return getScopedReceipts()
    .filter(r => isPendingReceipt(r) && canConfirmReceipt(r))
    .sort((a,b) => new Date(b.date) - new Date(a.date));
}

function renderEntriesScreen() {
  const allReceipts = getScopedReceipts().sort((a,b) => new Date(b.date) - new Date(a.date));
  const pendingCount = allReceipts.filter(isPendingReceipt).length;
  const typeFiltered = currentFilter === 'all' ? allReceipts : allReceipts.filter(r => r.type === currentFilter);
  const filtered = currentEntriesStatus === 'pending' ? typeFiltered.filter(isPendingReceipt) : typeFiltered;
  const list = $('entriesList');
  const summaryEl = $('entriesSummary');
  const summaryGrid = $('entriesSummaryGrid');
  const filterChips = $('filterChips');

  // Filtros (status + tipos)
  const types = [...new Set(allReceipts.map(r => r.type))];
  filterChips.innerHTML = `
    <button class="btn ${currentEntriesStatus==='pending'?'btn-primary':'btn-outline'}" onclick="filterEntriesStatus('pending')" style="font-size:12px; padding:6px 12px; ${pendingCount ? 'border-color:var(--warning);' : ''}">⏳ Aguardando confirmação PIX${pendingCount ? ' ('+pendingCount+')' : ''}</button>
    <button class="btn ${currentEntriesStatus==='all' && currentFilter==='all'?'btn-primary':'btn-outline'}" onclick="currentEntriesStatus='all'; filterEntries('all');" style="font-size:12px; padding:6px 12px;">Todos</button>
    ${types.map(t => `<button class="btn ${currentEntriesStatus!=='pending' && currentFilter===t?'btn-primary':'btn-outline'}" onclick="filterEntries('${t}')" style="font-size:12px; padding:6px 12px;">${t}</button>`).join('')}
  `;

  const noteId = 'entriesPendingNote';
  let note = $(noteId);
  if (!note && filterChips && filterChips.parentNode) {
    note = document.createElement('div');
    note.id = noteId;
    filterChips.parentNode.insertBefore(note, filterChips.nextSibling);
  }
  if (note) {
    if (currentEntriesStatus === 'pending') {
      note.style.display = 'block';
      note.style.cssText = 'display:block; margin:10px 0 0; padding:12px 14px; border-radius:10px; background:#FFF8E1; border:1px solid #F0D48A; color:#7a5a00; font-size:13px; line-height:1.45;';
      note.innerHTML = '<strong>Confirme somente depois que o PIX cair na conta da igreja.</strong><br>Ao confirmar, o valor entra no saldo/fechamento da congregação. Se ainda não caiu, deixe pendente.';
    } else {
      note.style.display = 'none';
      note.innerHTML = '';
    }
  }

  if (filtered.length === 0) {
    list.innerHTML = '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>Nenhum recebimento encontrado</div>';
    summaryEl.style.display = 'none';
    return;
  }

  list.innerHTML = filtered.map(r => {
    const pend = isPendingReceipt(r);
    const canConfirm = pend && canConfirmReceipt(r);
    const canDelete = canDeleteReceipt(r);
    const badge = pend
      ? '<span class="list-item-badge" style="background:#FFF3CD; color:#8a6d00; border:1px solid #F0D48A;">Pendente</span>'
      : '<span class="list-item-badge">' + fmtMoney(r.value) + '</span>';
    return `<div class="list-item" style="display:flex; align-items:center; gap:8px;">
      <div class="list-item-info" style="flex:1;" onclick="viewReceiptDetail('${r.id}')">
        <div class="list-item-title">${r.person.name}${r.source === 'membro' ? ' <span style="font-size:10px; color:var(--primary);">(membro)</span>' : ''}</div>
        <div class="list-item-sub">${r.type} ⬢ ${fmtDate(new Date(r.date))} ${fmtTime(new Date(r.date))} ⬢ Recibo ${r.number}</div>
      </div>
      <div style="display:flex; align-items:center; gap:6px;">
        ${canConfirm ? `<button class="btn btn-primary" style="padding:6px 10px; font-size:12px;" onclick="confirmReceiptPix('${r.id}')">Confirmar PIX</button>` : ''}
        ${canDelete ? `<button class="btn btn-ghost" style="padding:6px 8px; font-size:12px; color:var(--error);" title="Excluir" onclick="deleteReceiptEntry('${r.id}')">Excluir</button>` : ''}
        ${badge}
      </div>
    </div>`;
  }).join('');

  // Resumo (pendentes não entram nos totais)
  const confirmed = confirmedOnly(filtered);
  const pending = filtered.filter(isPendingReceipt);
  const total = confirmed.reduce((s,r) => s+r.value, 0);
  const byType = confirmed.reduce((acc,r) => { acc[r.type] = (acc[r.type]||0)+r.value; return acc; }, {});
  const pendTotal = pending.reduce((s,r) => s+r.value, 0);
  summaryGrid.innerHTML = `
    <div class="confirm-item"><div class="confirm-label">Total</div><div class="confirm-value amount">${fmtMoney(total)}</div></div>
    <div class="confirm-item"><div class="confirm-label">Quantidade</div><div class="confirm-value">${confirmed.length}</div></div>
    ${pending.length ? `<div class="confirm-item"><div class="confirm-label">Pendentes</div><div class="confirm-value" style="color:var(--warning);">${fmtMoney(pendTotal)} (${pending.length})</div></div>` : ''}
    ${Object.entries(byType).map(([type,val]) => `<div class="confirm-item"><div class="confirm-label">${type}</div><div class="confirm-value">${fmtMoney(val)}</div></div>`).join('')}
  `;
  summaryEl.style.display = 'block';
}

// Quem pode confirmar o recebimento de um PIX (dízimo/oferta de membro)
function canConfirmReceipt(r) {
  const u = currentUser;
  if (!u) return false;
  if (u.role === 'sede') return true;
  if (u.role === 'tesoureiro_setor') return r.sectorId === u.sectorId;
  if (u.role === 'tesoureiro_congregacao') return r.congregationId === u.congregationId;
  return false;
}

function showMovementClosedPopup(kindLabel, scopeLabel) {
  const msg = `
    <div style="text-align:left; font-size:13px; line-height:1.55;">
      <div style="padding:10px 12px; background:#FDECEA; border:1px solid #F5C6C6; border-radius:8px; color:#8a1f1f; margin-bottom:10px;">
        <strong>Movimento fechado (${esc(scopeLabel)}).</strong> Não é possível cadastrar ${esc(kindLabel)} nesta semana/período.
      </div>
      <p style="margin:0;">Para registrar este lançamento, escolha uma <strong>próxima data em movimento aberto</strong> ou solicite a <strong>reabertura</strong> à instância superior.</p>
    </div>`;
  if (typeof showModalHtml === 'function') {
    showModalHtml('Lançamento não permitido', msg, () => {}, { confirmLabel: 'Entendi', confirmClass: 'btn-primary' });
  } else {
    showToast(`Movimento fechado (${scopeLabel}). Lance na próxima data aberta ou solicite reabertura à instância superior.`, 'error');
  }
}

function assertMovementOpenForEntry(sectorId, congregationId, date, kindLabel) {
  const dt = date ? new Date(date) : new Date();
  if (congregationId) {
    const wkCl = getClosureFor('congregacao', sectorId, congregationId, dt);
    if (wkCl) { showMovementClosedPopup(kindLabel, 'semana da congregação'); return false; }
    const dayCl = (Storage.getClosures()||[]).find(c => Number(c.congregationId) === Number(congregationId) && dateKey(new Date(c.date)) === dateKey(dt));
    if (dayCl) { showMovementClosedPopup(kindLabel, 'dia fechado'); return false; }
    if (sectorId) {
      const sw = getClosureFor('setor', sectorId, null, dt);
      if (sw) { showMovementClosedPopup(kindLabel, 'semana do setor'); return false; }
    }
  } else if (sectorId) {
    const sw = getClosureFor('setor', sectorId, null, dt);
    if (sw) { showMovementClosedPopup(kindLabel, 'semana do setor'); return false; }
  }
  const sedeCl = (Storage.getWeekClosures()||[]).find(c => c.scope === 'sede' && weekKeyOf(c.weekStart) === weekKeyOf(dt));
  if (sedeCl && (!sectorId && !congregationId)) { showMovementClosedPopup(kindLabel, 'semana da sede'); return false; }
  return true;
}

function canDeleteReceipt(r) {
  const u = currentUser;
  if (!u || !r) return false;
  const roleOk = (u.role === 'sede') || (u.role === 'tesoureiro_setor' && r.sectorId === u.sectorId) || (u.role === 'tesoureiro_congregacao' && r.congregationId === u.congregationId) || (u.role === 'coletor' && String(r.createdBy) === String(u.name));
  if (!roleOk) return false;
  // enquanto movimento estiver aberto (semana da congregação não fechada)
  if (u.role !== 'sede') {
    const wk = startOfWeekMonday(new Date(r.date || new Date()));
    const cl = getClosureFor('congregacao', r.sectorId, r.congregationId, wk);
    if (cl) return false;
  }
  return true;
}

async function deleteReceiptEntry(id) {
  const r = Storage.getReceipts().find(x => String(x.id) === String(id));
  if (!r) return showToast('Lançamento não encontrado', 'error');
  if (!canDeleteReceipt(r)) return showToast('Movimento fechado ou sem permissão para excluir este lançamento.', 'error');
  if (!confirm('Tem certeza que deseja excluir este lan├ºamento?\n\n' + (r.person?.name || 'ÔÇö') + ' ÔÇó ' + (r.type || '') + ' ÔÇó ' + fmtMoney(r.value || 0) + '\n\nEsta a├º├úo n├úo pode ser desfeita.')) return;
  if (HAS_FETCH_MODE() && isOnline()) {
    try {
      await Api.delete('/api/receipts/' + encodeURIComponent(id));
    } catch (e) { return apiErrorToast(e); }
  }
  Storage.set('adm_receipts', Storage.getReceipts().filter(x => String(x.id) !== String(id)));
  showToast('Lançamento excluído.', 'success');
  if ($('screenReceipt')?.classList.contains('active')) { if (history.length > 1) goBack(); else navigate('screenModule'); }
  if ($('screenEntries')?.classList.contains('active')) renderEntriesScreen();
  if ($('screenDay')?.classList.contains('active') && typeof renderDayMovement === 'function') renderDayMovement();
  if ($('screenModule')?.classList.contains('active') && typeof renderModuleHome === 'function') renderModuleHome();
  if (typeof renderDashboard === 'function' && $('screenDashboard')?.classList.contains('active')) renderDashboard();
  if (typeof renderWeeklyClose === 'function' && $('screenWeeklyClose')?.classList.contains('active')) renderWeeklyClose();
}

async function confirmReceiptPix(id) {
  const r = Storage.getReceipts().find(x => String(x.id) === String(id));
  if (!r) return;
  if (!isOnline() || !HAS_FETCH_MODE()) return showToast('Sem internet ÔÇö confirme quando estiver online', 'warning');
  if (!confirm('Confirmar que este PIX já caiu na conta da igreja?\n\n' + (r.person?.name || 'Membro') + ' — ' + (r.type || 'Contribuição') + ' — ' + fmtMoney(r.value || 0) + '\n\nSó confirme se o valor já estiver no extrato/conta da igreja.')) return;
  try {
    const out = await Api.put('/api/receipts/' + encodeURIComponent(id) + '/confirm', {});
    const upd = mapReceipt(out.receipt);
    Storage.saveReceipt(upd);
    showToast('PIX confirmado! O valor entrou nos totais da congregação.', 'success');
  } catch (e) {
    return apiErrorToast(e);
  }
  if ($('screenEntries')?.classList.contains('active')) renderEntriesScreen();
  if ($('screenModule')?.classList.contains('active') && typeof renderModuleHome === 'function') renderModuleHome();
  if ($('screenDay')?.classList.contains('active') && typeof renderDayMovement === 'function') renderDayMovement();
  if (typeof renderDashboard === 'function' && $('screenDashboard')?.classList.contains('active')) renderDashboard();
  if (typeof renderWeeklyClose === 'function' && $('screenWeeklyClose')?.classList.contains('active')) renderWeeklyClose();
}

async function confirmReceiptPixAndReload(id) {
  await confirmReceiptPix(id);
  const r = Storage.getReceipts().find(x => String(x.id) === String(id));
  if (r) { renderReceipt(r); navigate('screenReceipt'); }
}

function filterEntries(type) {
  currentFilter = type;
  if (currentEntriesStatus === 'pending') currentEntriesStatus = 'all';
  renderEntriesScreen();
}
function filterEntriesStatus(status) {
  currentEntriesStatus = status;
  if (status === 'pending') currentFilter = 'all';
  renderEntriesScreen();
}

function viewReceiptDetail(id) {
  const receipt = Storage.getReceipts().find(r => r.id == id);
  if (!receipt) return;
  // Reutiliza a tela de recibo
  renderReceipt(receipt);
  navigate('screenReceipt');
}

// Override navigate para renderizar entries ao entrar
const originalNavigate = navigate;
navigate = function(screenId) {
  originalNavigate(screenId);
  if (screenId === 'screenEntries') renderEntriesScreen();
};

// INIT
async function init() {
  // Exibe versao discreta no rodape
  showVersionBadge();
  initSpeech();
  initOfflineSync();
  registerServiceWorker();
  let savedUser = Storage.getUser();
  if (savedUser && ROLE_HIERARCHY[savedUser.role] && HAS_FETCH_MODE()) {
    try {
      const me = await Api.get('/api/auth/me');
      await afterLogin(me.user || me);
      return;
    } catch (e) {
      if (e && e.status === 401) {
        Storage.clearUser();
        Storage.clearService();
        savedUser = null;
      }
    }
  }
  if (savedUser && ROLE_HIERARCHY[savedUser.role]) {
    currentUser = savedUser;
    $('btnLogout').style.display = 'block';
    var _bb = $('bottombar'); if (_bb) _bb.style.display = 'none';
    updateAdminNav();
    if (currentUser.role === 'membro') {
      navigate('screenMember');
      renderMemberPortal();
      return;
    }
    if (['coletor', 'tesoureiro_congregacao'].includes(currentUser.role)) {
      selectedSector = sectorsData.find(s => s.id === currentUser.sectorId);
      selectedCongregation = selectedSector?.congregations.find(c => c.id === currentUser.congregationId);
    } else if (currentUser.role === 'tesoureiro_setor') {
      selectedSector = sectorsData.find(s => s.id === currentUser.sectorId);
      selectedCongregation = null;
    }
    navigate('screenModule');
  } else {
    navigate('screenLogin');
  }
}

init();


// ============ BOTTOMBAR MOBILE FIX ============
(function(){'use strict';
function fix(){
  var nav=document.getElementById('bottombar');
  if(!nav)return;
  // Previne "Touch to Search" / seleção no Android Chrome
  if(!nav._bfNav){
    nav._bfNav=true;
    nav.style.touchAction='manipulation';
    nav.style.webkitTapHighlightColor='transparent';
    nav.addEventListener('contextmenu',function(e){e.preventDefault();},{passive:false});
    nav.addEventListener('selectstart',function(e){e.preventDefault();},{passive:false});
  }
  var btns=nav.querySelectorAll('.nav-btn');
  for(var i=0;i<btns.length;i++){
    (function(b){
      b.setAttribute('type','button');
      b.style.touchAction='manipulation';
      b.style.webkitTapHighlightColor='transparent';
      b.style.webkitTouchCallout='none';
      b.style.webkitUserSelect='none';
      b.style.userSelect='none';
      if(b._bf)return;
      b._bf=true;
      var fn=b.getAttribute('onclick');
      b.removeAttribute('onclick');
      function run(){
        if(!fn)return;
        try{var c=fn.replace(/return\s*false\s*;?$/,'');(new Function(c))();}
        catch(ex){console.error('nav click error',ex,fn);}
      }
      var handled=false;
      b.addEventListener('touchstart',function(e){handled=false;e.preventDefault();e.stopPropagation();},{passive:false});
      b.addEventListener('touchend',function(e){e.preventDefault();e.stopPropagation();if(handled)return;handled=true;run();setTimeout(function(){handled=false;},400);},{passive:false});
      b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();if(handled)return;handled=true;run();setTimeout(function(){handled=false;},400);});
      b.addEventListener('contextmenu',function(e){e.preventDefault();});
    })(btns[i]);
  }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fix);else fix();
setInterval(fix,600);
window.__bottombarFix=fix;
})();

// ============ CONTROLE FINANCEIRO GERAL (Fases 1-2) ============
function _finMoney(v){ return (typeof fmt === 'function') ? fmt(v||0) : ('R$ ' + Number(v||0).toFixed(2).replace('.', ',')); }
function _finQS(){
  var from = (($('finFrom')||{}).value || '').trim();
  var to = (($('finTo')||{}).value || '').trim();
  var qs = [];
  if (from) qs.push('from=' + encodeURIComponent(from));
  if (to) qs.push('to=' + encodeURIComponent(to));
  return qs.length ? ('?' + qs.join('&')) : '';
}
function _finPopulatePayableScope(){
  var ss = $('paySector'), cs = $('payCong');
  if (!ss || !cs) return;
  var role = currentUser?.role;
  var scopeKey = [role, currentUser?.sectorId, currentUser?.congregationId].join(':');
  if (ss.dataset.scope === scopeKey) return;
  var fixedSector = role !== 'sede';
  var fixedCong = role === 'tesoureiro_congregacao';
  var sectors = getManageableSectors(currentUser);
  var congs = getManageableCongregations(currentUser);
  ss.innerHTML = (fixedSector ? '' : '<option value="">Selecione setor</option>') +
    sectors.map(function(s){ return '<option value="'+s.id+'">'+esc(s.name || ('Setor '+s.id))+'</option>'; }).join('');
  if (fixedSector && currentUser?.sectorId != null) ss.value = String(currentUser.sectorId);
  ss.disabled = fixedSector;
  function fillCongs(){
    var sid = ss.value;
    var list = congs.filter(function(c){ return !sid || String(c.sectorId) === String(sid); });
    cs.innerHTML = (fixedCong ? '' : '<option value="">Todas (no meu acesso)</option>') + list.map(function(c){ return '<option value="'+c.id+'">'+esc(c.code ? c.code + ' - ' + (c.name||'') : (c.name||('#'+c.id)))+'</option>'; }).join('');
    if (fixedCong) cs.value = String(currentUser?.congregationId ?? '');
    cs.disabled = fixedCong;
  }
  ss.onchange = fillCongs; fillCongs(); ss.dataset.scope = scopeKey;
}

// Badge único para os dois blocos (em aprovação / aprovadas), com linguagem de leigo.
function _finBadge(status){
  var s = String(status || '');
  if (s === 'paid_by_setor') return '<span class="finance-badge pending">Aguardando validação da sede</span>';
  if (s === 'paid_by_sede') return '<span class="finance-badge paid">Paga pela sede</span>';
  if (['paid','quitada'].indexOf(s) >= 0) return '<span class="finance-badge paid">Paga</span>';
  if (['approved','reviewed','scheduled','confirmado','approved_by_sede'].indexOf(s) >= 0) return '<span class="finance-badge approved">Aprovada</span>';
  if (s === 'partially_paid') return '<span class="finance-badge approved">Aprovada (parcial)</span>';
  if (['pending','pending_approval','draft','flagged','preparando'].indexOf(s) >= 0) return '<span class="finance-badge pending">Em aprovação</span>';
  if (['voided','rejected','canceled'].indexOf(s) >= 0) return '<span class="finance-badge overdue">Cancelada</span>';
  return '<span class="cq-badge '+(tone||'')+'">'+esc(label)+'</span>';
}
function _finLocalScope(e){
  var u = currentUser || {};
  if (u.role === 'tesoureiro_congregacao') return String(e.congregationId) === String(u.congregationId);
  if (u.role === 'tesoureiro_setor') return String(e.sectorId) === String(u.sectorId);
  return true;
}
function _finLocalPendingItem(e){
  return {
    kind: 'expense', id: e.id, date: e.date,
    label: (e.category || 'Despesa') + (e.description ? (': ' + e.description) : ''),
    value: Number(e.value || 0), payment: e.payment || '',
    status: e.status || 'pending', reviewStatus: e.reviewStatus || 'pending',
    reviewNote: e.reviewNote || '',
    sectorId: e.sectorId, congregationId: e.congregationId,
    meta: { hasProof: !!(e.comprovante && e.comprovante.data) }
  };
}

async function renderFinanceControl() {
  if (!canManage(currentUser)) { showToast('Acesso restrito', 'error'); return navigate('screenAdmin'); }
  _finPopulatePayableScope();
  var qstr = _finQS();
  var extra = qstr ? ('&' + qstr.slice(1)) : '';
  try {
    // Cada consulta é independente: se uma falhar, as demais ainda mostram a tela.
    var results = await Promise.allSettled([
      Api.get('/api/finance/overview' + qstr),
      Api.get('/api/finance/pending' + qstr),
      Api.get('/api/payables?status=open&limit=200' + extra),
      Api.get('/api/expenses?limit=200' + extra)
    ]);
    function ok(i){ return results[i] && results[i].status === 'fulfilled' ? results[i].value : null; }
    var ov = ok(0) || {};
    var pend = ok(1) || {};
    var payablesRes = ok(2) || {};
    var expensesRes = ok(3) || {};
    var localExpenses = countableExpenses(Storage.getExpenses()).filter(_finLocalScope);

    var pendItems = Array.isArray(pend.items) ? pend.items.slice() : [];
    if (!ok(1)) {
      pendItems = localExpenses.filter(function(e){ return !isExpenseApproved(e); }).map(_finLocalPendingItem);
    }
    var expenses = Array.isArray(expensesRes.expenses) ? expensesRes.expenses.slice() : [];
    if (!ok(3)) expenses = localExpenses.slice();

    var r = ov.realized || {};
    var p = ov.pending || {};
    var ob = ov.obligations || {};
    var pr = ov.projected || {};
    var offline = !ok(0);
    if ($('finIncome')) $('finIncome').textContent = offline ? 'ÔÇö' : _finMoney(r.income);
    if ($('finExpense')) $('finExpense').textContent = offline ? _finMoney(localExpenses.filter(isExpenseApproved).reduce(function(a,e){ return a + Number(e.value||0); },0)) : _finMoney(r.expense);
    var bal = Number(r.balance || 0);
    if ($('finBalance')) { $('finBalance').textContent = offline ? 'ÔÇö' : _finMoney(bal); $('finBalance').style.color = (!offline && bal < 0) ? 'var(--error)' : ''; }
    if ($('finObligations')) $('finObligations').textContent = offline ? 'ÔÇö' : (_finMoney(ob.openAmount) + ' (' + (ob.openCount||0) + ')');
    var pbal = Number(pr.balance != null ? pr.balance : (bal - Number(ob.openAmount||0)));
    if ($('finProjected')) { $('finProjected').textContent = offline ? 'ÔÇö' : _finMoney(pbal); $('finProjected').style.color = (!offline && pbal < 0) ? 'var(--error)' : ''; }
    if ($('finPending')) $('finPending').textContent = offline ? (pendItems.length + ' item(ns)') : ((Number(p.incomeCount||0) + Number(p.expenseCount||0) + Number(ob.pendingApprovalCount||0)) + ' item(ns)');
    if ($('financeScopeInfo')) $('financeScopeInfo').textContent = (offline ? 'Sem conex├úo ÔÇö mostrando dados salvos no aparelho. ' : '') + 'Perfil: ' + esc((currentUser&&currentUser.name)||'') + ' (' + esc((currentUser&&currentUser.role)||'') + ') ┬À Atualizado: ' + new Date(ov.generatedAt||Date.now()).toLocaleString('pt-BR');
    if ($('financeBreakdown')) {
      if (offline) {
        $('financeBreakdown').textContent = 'Conecte-se para atualizar entradas, saldo e contas da sede.';
      } else {
        var ib = r.incomeByPayment || {}; var eb = r.expenseByPayment || {};
        $('financeBreakdown').innerHTML = 'Entradas a conferir: <strong>' + _finMoney(p.income) + '</strong> (' + (p.incomeCount||0) + ') ┬À Despesas em aprova├º├úo: <strong>' + _finMoney(p.expense) + '</strong> (' + (p.expenseCount||0) + ') ┬À Contas vencidas: <strong>' + (ob.overdueCount||0) + '</strong><br>Por forma (realizado) ÔÇö Entradas: dinheiro ' + _finMoney(ib.dinheiro) + ', pix ' + _finMoney(ib.pix) + ' ┬À Sa├¡das: dinheiro ' + _finMoney(eb.dinheiro) + ', pix ' + _finMoney(eb.pix) + ', outros ' + _finMoney(eb.outros);
      }
    }

    var filter = (($('payFilterStatus')||{}).value || 'all');
    var approvalItems = pendItems.filter(function(it){ return ['expense','payable','settlement'].indexOf(it.kind) >= 0; });
    var receiptItems = pendItems.filter(function(it){ return it.kind === 'receipt'; });
    if (filter === 'approved' || filter === 'paid') approvalItems = [];
    if ($('financeApprovalCount')) $('financeApprovalCount').textContent = String(approvalItems.length);
    renderFinancePendingList(approvalItems);
    renderFinanceReceiptList(receiptItems);
    renderFinanceApprovedList((payablesRes && payablesRes.payables) || [], expenses, filter);
  } catch (e) {
    console.error('[finance]', e);
    showToast((e && e.message) ? e.message : 'Falha ao carregar despesas', 'error');
  }
}

function renderFinancePendingList(items) {
  var el = $('financePendingList');
  if (!el) return;
  var list = (items || []).filter(function(it){ return ['expense','payable','settlement'].indexOf(it.kind) >= 0; });
  if (!list.length) { el.innerHTML = '<div class="finance-empty">Nada aguardando aprovação. Tudo em dia por aqui.</div>'; return; }
  el.innerHTML = list.map(function(it){
    var kindLabel = it.kind === 'expense' ? 'Despesa' : (it.kind === 'payable' ? 'Conta a pagar' : 'Acerto da semana');
    var proof = (it.kind === 'expense' && it.meta && it.meta.hasProof) ? ' · com comprovante' : '';
    var date = it.date ? new Date(it.date).toLocaleDateString('pt-BR') : '';
    var note = it.reviewNote ? '<div class="finance-item-meta">Obs: ' + esc(it.reviewNote) + '</div>' : '';
    var actions = '';
    if (it.kind === 'expense' && currentUser && currentUser.role === 'tesoureiro_congregacao') {
      actions = '<div class="finance-item-meta">A congregação não aprova as próprias despesas. Aguardando o setor/sede.</div>';
    } else if (it.kind === 'expense') {
      actions = '<button type="button" class="btn btn-primary" onclick="reviewFinanceItem(\'expense\',\'' + esc(it.id) + '\',\'approve\')">Aprovar</button> '
        + '<button type="button" class="btn btn-outline" onclick="reviewFinanceItem(\'expense\',\'' + esc(it.id) + '\',\'flag\')">Sinalizar</button> '
        + '<button type="button" class="btn btn-outline" style="color:var(--error);" onclick="reviewFinanceItem(\'expense\',\'' + esc(it.id) + '\',\'reject\')">Rejeitar</button>';
    } else if (it.kind === 'payable' && currentUser && currentUser.role === 'tesoureiro_congregacao') {
      actions = '<div class="finance-item-meta">Aguardando aprovação do setor/sede.</div>';
    } else if (it.kind === 'payable') {
      actions = '<button type="button" class="btn btn-primary" onclick="payableAction(\'' + esc(it.id) + '\',\'approve\')">Aprovar</button> '
        + '<button type="button" class="btn btn-outline" style="color:var(--error);" onclick="payableAction(\'' + esc(it.id) + '\',\'cancel\')">Cancelar</button>';
    } else if (it.kind === 'settlement' && currentUser && currentUser.role === 'sede') {
      actions = '<button type="button" class="btn btn-primary" onclick="acertoValidate(\'' + esc(it.id) + '\',\'approved\')">Validar acerto</button> '
        + '<button type="button" class="btn btn-outline" onclick="acertoValidate(\'' + esc(it.id) + '\',\'flagged\')">Sinalizar</button>';
    } else {
      actions = '<div class="finance-item-meta">Aguardando validação da sede.</div>';
    }
    return '<div class="finance-item"><div class="finance-item-head"><div><div class="finance-item-title">' + esc(kindLabel) + ' · ' + esc(it.label||'') + '</div>'
      + '<div class="finance-item-meta">' + esc(date) + ' · ' + _finMoney(it.value) + (it.payment ? (' · ' + esc(it.payment)) : '') + proof + '</div>' + note + '</div>'
      + _finBadge(it.status || it.reviewStatus) + '</div>'
      + (actions ? ('<div class="finance-item-actions">' + actions + '</div>') : '') + '</div>';
  }).join('');
}

function renderFinanceReceiptList(items) {
  var el = $('financeReceiptList');
  if (!el) return;
  var list = items || [];
  if (!list.length) { el.innerHTML = '<div class="finance-empty">Nenhuma entrada aguardando conferência.</div>'; return; }
  el.innerHTML = list.map(function(it){
    var date = it.date ? new Date(it.date).toLocaleDateString('pt-BR') : '';
    return '<div class="finance-item"><div class="finance-item-head"><div><div class="finance-item-title">' + esc(it.label||'Entrada') + '</div>'
      + '<div class="finance-item-meta">' + esc(date) + ' · ' + _finMoney(it.value) + (it.payment ? (' · ' + esc(it.payment)) : '') + '</div></div>'
      + _finBadge(it.status) + '</div><div class="finance-item-actions">'
      + '<button type="button" class="btn btn-primary" onclick="reviewFinanceItem(\'receipt\',\'' + esc(it.id) + '\',\'approve\')">Conferir</button> '
      + '<button type="button" class="btn btn-outline" onclick="reviewFinanceItem(\'receipt\',\'' + esc(it.id) + '\',\'flag\')">Sinalizar</button></div></div>';
  }).join('');
}

function renderFinanceApprovedList(payables, expenses, filter) {
  var el = $('financeApprovedList');
  if (!el) return;
  var show = filter || (($('payFilterStatus')||{}).value || 'all');
  var rows = [];
  (payables || []).forEach(function(p){
    var st = String(p.status || '');
    if (['approved','scheduled','partially_paid','paid'].indexOf(st) < 0) return;
    if (show === 'approved' && st === 'paid') return;
    if (show === 'paid' && st !== 'paid') return;
    var due = p.dueDate ? new Date(p.dueDate) : null;
    var today = new Date(); today.setHours(0,0,0,0);
    var overdue = due && due < today && st !== 'paid';
    var open = Math.max(0, Number(p.amount||0) - Number(p.amountPaid||0));
    var actions = '';
    if (['approved','scheduled','partially_paid'].indexOf(st) >= 0) {
      actions += '<button type="button" class="btn btn-primary" onclick="payPayable(\'' + esc(p.id) + '\',' + open + ')">Registrar pagamento</button> ';
      actions += '<button type="button" class="btn btn-outline" style="color:var(--error);" onclick="payableAction(\'' + esc(p.id) + '\',\'cancel\')">Cancelar conta</button>';
    }
    rows.push({
      date: p.dueDate || p.createdAt || '',
      html: '<div class="finance-item"><div class="finance-item-head"><div>'
        + '<div class="finance-item-title">' + esc(p.category||'Conta a pagar') + (p.payee ? (' · ' + esc(p.payee)) : '') + '</div>'
        + '<div class="finance-item-meta">Vencimento ' + esc((p.dueDate||'').slice(0,10)) + ' · ' + _finMoney(p.amount)
        + (Number(p.amountPaid||0) > 0 ? (' · pago ' + _finMoney(p.amountPaid)) : '')
        + (overdue ? ' · <span style="color:var(--error);font-weight:700;">vencida</span>' : '')
        + (p.description ? ('<br>' + esc(p.description)) : '') + '</div></div>'
        + _finBadge(st) + '</div>' + (actions ? ('<div class="finance-item-actions">' + actions + '</div>') : '') + '</div>'
    });
  });
  (expenses || []).forEach(function(e){
    var st = expenseReviewState(e);
    if (['approved','paid'].indexOf(st) < 0 || e.payableId) return;
    if (show === 'approved' && st === 'paid') return;
    if (show === 'paid' && st !== 'paid') return;
    rows.push({
      date: e.date || createdAtOf(e),
      html: '<div class="finance-item"><div class="finance-item-head"><div>'
        + '<div class="finance-item-title">' + esc(e.category||'Despesa') + (e.description ? (' · ' + esc(e.description)) : '') + '</div>'
        + '<div class="finance-item-meta">' + esc((e.date||'').slice(0,10)) + ' · ' + _finMoney(e.value) + (e.payment ? (' · ' + esc(e.payment)) : '') + '</div></div>'
        + _finBadge(st) + '</div><div class="finance-item-actions">'
        + '<button type="button" class="btn btn-outline" style="color:var(--error);" onclick="cancelExpenseItem(\'' + esc(e.id) + '\')">Cancelar despesa</button></div></div>'
    });
  });
  rows.sort(function(a,b){ return String(b.date||'').localeCompare(String(a.date||'')); });
  if (!rows.length) { el.innerHTML = '<div class="finance-empty">Nenhuma conta aprovada neste filtro.</div>'; return; }
  el.innerHTML = rows.map(function(x){ return x.html; }).join('');
}
function createdAtOf(e){ return (e && (e.createdAt || e.created_at)) || ''; }

// Compatibilidade com chamadas antigas (o filtro agora usa renderFinanceControl).
function renderPayablesList(items) { renderFinanceApprovedList(items || [], [], 'all'); }
async function renderPayables() { return renderFinanceControl(); }

function togglePayableForm(){
  var w=$('payableFormWrap'); if(!w) return;
  var show = w.style.display==='none';
  w.style.display = show ? 'block' : 'none';
  if (show) {
    var ss=$('paySector'); if(ss) ss.dataset.scope='';
    _finPopulatePayableScope();
    try { w.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
    var cat = $('payCategory'); if (cat && typeof cat.focus === 'function') cat.focus();
  }
}

async function createPayable(){
  if (!canManage(currentUser)) return;
  var category = (($('payCategory')||{}).value||'').trim();
  var amount = Number((($('payAmount')||{}).value||'').replace(',','.'));
  var dueDate = (($('payDue')||{}).value||'').trim();
  var sectorId = Number(($('paySector')||{}).value);
  var congregationId = Number(($('payCong')||{}).value);
  // A congregação só pode lançar no próprio vínculo, independente do DOM.
  if (currentUser?.role === 'tesoureiro_congregacao') {
    sectorId = currentUser.sectorId;
    congregationId = currentUser.congregationId;
  }
  if (!category || !(amount>0) || !dueDate || !sectorId || !congregationId) { showToast('Preencha categoria, valor, vencimento, setor e congregação', 'error'); return; }

  // Regra: não permitir lançamento em movimento fechado (dia/semana)
  const payDate = new Date(dueDate + 'T12:00:00');
  await refreshWeekClosures(payDate).catch(()=>{});
  if (!assertMovementOpenForEntry(sectorId, congregationId, payDate, 'conta a pagar/despesa')) return;

  // Confirmação antes de salvar (evita retrabalho/reabertura)
  const _secP = (sectorsData||[]).find(s => String(s.id) === String(sectorId));
  const _congP = _secP ? (_secP.congregations||[]).find(c => String(c.id) === String(congregationId)) : null;
  const _destP = _congP ? (_congP.code + ' - ' + _congP.name) : (_secP ? _secP.name : 'ÔÇö');
  const _okP = await confirmModalHtml('Confirmar lançamento de conta a pagar', `
    <div style="text-align:left; font-size:13px; line-height:1.55;">
      <p style="margin:0 0 10px; color:var(--text-muted);">Confira os dados antes de salvar. Isso evita lançamento errado e retrabalho.</p>
      <div style="display:grid; gap:8px;">
        <div style="display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid #eee;"><span>Tipo/Categoria</span><strong>${esc(category)}</strong></div>
        <div style="display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid #eee;"><span>Valor</span><strong style="color:var(--primary);">${fmtMoney(amount)}</strong></div>
        <div style="display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid #eee;"><span>Vencimento/Data</span><strong>${fmtDate(payDate)}</strong></div>
        <div style="display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid #eee;"><span>Congregação/Setor</span><strong>${esc(_destP)}</strong></div>
        ${(($('payPayee')||{}).value||'').trim() ? `<div style="display:flex; justify-content:space-between; gap:10px; padding:8px 0; border-bottom:1px solid #eee;"><span>Favorecido</span><strong>${esc((($('payPayee')||{}).value||'').trim())}</strong></div>` : ''}
      </div>
    </div>`, { confirmLabel: 'Confirmar lançamento', confirmClass: 'btn-primary' });
  if (!_okP) return;

  try {
    await Api.post('/api/payables', {
      category: category,
      payee: (($('payPayee')||{}).value||'').trim() || null,
      amount: amount,
      dueDate: dueDate,
      payment: (($('payPayment')||{}).value||'pix'),
      description: (($('payDesc')||{}).value||'').trim() || null,
      sectorId: sectorId,
      congregationId: congregationId,
      status: 'pending_approval'
    });
    showToast('Conta a pagar registrada (aguardando aprovação)', 'success');
    ['payCategory','payPayee','payAmount','payDue','payDesc'].forEach(function(id){ if($(id)) $(id).value=''; });
    if ($('payableFormWrap')) $('payableFormWrap').style.display='none';
    renderFinanceControl();
  } catch(e){
    const msg = (e&&e.message)||'Falha ao salvar conta a pagar';
    if (/movimento fechado|semana fechada|dia fechado/i.test(msg)) {
      showModalHtml('Lançamento não permitido', `<div style="text-align:left; font-size:13px; line-height:1.55;"><div style="padding:10px 12px; background:#FDECEA; border:1px solid #F5C6C6; border-radius:8px; color:#8a1f1f; margin-bottom:10px;"><strong>Movimento fechado.</strong></div><p style="margin:0;">${esc(msg)}</p></div>`, () => {}, { confirmLabel: 'Entendi', confirmClass: 'btn-primary' });
    } else {
      showToast(msg,'error');
    }
  }
}

async function payableAction(id, action){
  if (!id) return;
  try {
    await Api.put('/api/payables/' + encodeURIComponent(id) + '/status', { action: action });
    showToast('Atualizado', 'success');
    renderFinanceControl();
  } catch(e){ showToast((e&&e.message)||'Falha ao atualizar conta','error'); }
}

function _readProofFile(file){
  return new Promise(function(resolve, reject){
    if (!file) return reject(new Error('Selecione o comprovante'));
    var max = 2 * 1024 * 1024;
    function done(data){ resolve({ name: file.name, type: file.type || 'application/octet-stream', size: file.size, data: data }); }
    if (file.type === 'application/pdf') {
      if (file.size > max) return reject(new Error('Comprovante PDF deve ter no máximo 2MB'));
      var r = new FileReader();
      r.onload = function(){ done(r.result); };
      r.onerror = function(){ reject(new Error('Falha ao ler comprovante')); };
      r.readAsDataURL(file);
      return;
    }
    if (file.type && file.type.indexOf('image/') === 0) {
      var r2 = new FileReader();
      r2.onload = function(){
        var data = r2.result;
        if (file.size <= max) return done(data);
        // compressão simples
        var img = new Image();
        img.onload = function(){
          var maxDim = 1600, w=img.width,h=img.height, scale=Math.min(1,maxDim/Math.max(w,h));
          var c=document.createElement('canvas'); c.width=Math.round(w*scale); c.height=Math.round(h*scale);
          c.getContext('2d').drawImage(img,0,0,c.width,c.height);
          var out=c.toDataURL('image/jpeg',0.78);
          if (out.length > max * 1.37) return reject(new Error('Imagem do comprovante ficou grande demais (máx. 2MB). Tente outra foto.'));
          done(out);
        };
        img.onerror = function(){ reject(new Error('Falha ao processar imagem do comprovante')); };
        img.src = data;
      };
      r2.onerror = function(){ reject(new Error('Falha ao ler comprovante')); };
      r2.readAsDataURL(file);
      return;
    }
    // fallback
    if (file.size > max) return reject(new Error('Comprovante deve ter no máximo 2MB'));
    var r3 = new FileReader();
    r3.onload = function(){ done(r3.result); };
    r3.onerror = function(){ reject(new Error('Falha ao ler comprovante')); };
    r3.readAsDataURL(file);
  });
}

function payPayable(id, remaining){
  if (!id) return;
  if ($('payablePayId')) $('payablePayId').value = id;
  if ($('payablePayAmount')) $('payablePayAmount').value = Number(remaining||0).toFixed(2);
  if ($('payablePayDate')) $('payablePayDate').value = new Date().toISOString().slice(0,10);
  if ($('payablePayMethod')) $('payablePayMethod').value = 'pix';
  if ($('payablePayProof')) $('payablePayProof').value = '';
  if ($('payablePayProofName')) $('payablePayProofName').textContent = 'Comprovante obrigatório para validar o pagamento.';
  if ($('payablePayNote')) $('payablePayNote').value = '';
  if ($('payablePayInfo')) $('payablePayInfo').textContent = 'Saldo em aberto: ' + _finMoney(remaining) + '. Ao confirmar, a saída realizada será gerada automaticamente.';
  if ($('payablePayModal')) $('payablePayModal').style.display = 'block';
  var inp = $('payablePayProof');
  if (inp && !inp.dataset.bound) { inp.dataset.bound='1'; inp.addEventListener('change', function(){ if($('payablePayProofName')) $('payablePayProofName').textContent = (inp.files&&inp.files[0]) ? ('Arquivo: '+inp.files[0].name) : ''; }); }
}

function closePayablePayModal(){ if ($('payablePayModal')) $('payablePayModal').style.display = 'none'; }

async function submitPayablePayment(){
  var id = (($('payablePayId')||{}).value||'').trim();
  var amount = Number((($('payablePayAmount')||{}).value||'').replace(',','.'));
  var paidAt = (($('payablePayDate')||{}).value||'').trim();
  var payment = (($('payablePayMethod')||{}).value||'pix');
  var note = (($('payablePayNote')||{}).value||'').trim();
  var file = $('payablePayProof') && $('payablePayProof').files ? $('payablePayProof').files[0] : null;
  if (!id || !(amount>0) || !paidAt) { showToast('Informe valor e data do pagamento', 'error'); return; }
  if (!file) { showToast('Comprovante é obrigatório para registrar o pagamento', 'error'); return; }
  try {
    var comprovante = await _readProofFile(file);
    await Api.post('/api/payables/' + encodeURIComponent(id) + '/pay', { amount: amount, paidAt: paidAt, payment: payment, note: note || null, comprovante: comprovante });
    showToast('Pagamento registrado e saída realizada gerada', 'success');
    closePayablePayModal();
    renderFinanceControl();
  } catch (e) {
    console.error('[payable pay]', e);
    showToast((e && e.message) ? e.message : 'Falha ao registrar pagamento', 'error');
  }
}

async function reviewFinanceItem(kind, id, action) {
  if (!id) return;
  if (kind === 'expense' && !canReviewExpenses(currentUser)) {
    return showToast('Apenas o tesoureiro de setor ou a sede aprovam despesas', 'error');
  }
  var note = '';
  try {
    var v = window.prompt('Observação (opcional):');
    if (v === null) return;
    note = v || '';
  } catch(e) { note = ''; }
  var path = kind === 'expense' ? ('/api/expenses/' + encodeURIComponent(id) + '/review') : ('/api/receipts/' + encodeURIComponent(id) + '/review');
  try {
    var out = await Api.put(path, { action: action, note: note || null });
    if (kind === 'expense' && out && out.expense) {
      var mapped = mapExpense(out.expense);
      var arr = Storage.getExpenses().filter(function(x){ return String(x.id) !== String(mapped.id); });
      arr.push(mapped);
      Storage.set('adm_expenses', arr);
    }
    showToast('Validação registrada', 'success');
    if (kind === 'expense' && $('screenWeeklyClose')?.classList.contains('active')) renderWeeklyClose();
    renderFinanceControl();
  } catch (e) {
    console.error('[finance review]', e);
    showToast((e && e.message) ? e.message : 'Falha ao validar lançamento', 'error');
  }
}
window.renderFinanceControl = renderFinanceControl;
window.reviewFinanceItem = reviewFinanceItem;
window.renderPayables = renderPayables;
window.togglePayableForm = togglePayableForm;
window.createPayable = createPayable;
window.payableAction = payableAction;
window.payPayable = payPayable;
window.closePayablePayModal = closePayablePayModal;
window.submitPayablePayment = submitPayablePayment;

// ============ SETORES E SEDE (Fatia A) + CONSULTAS (Fatia B) ============
function _scopeLabel(){
  if (!currentUser) return 'screenLogin';
  var role = ROLE_LABELS[currentUser.role] || currentUser.role || '';
  if (currentUser.role === 'sede') return '<strong>Sede</strong> ÔÇö vis├úo geral (todos os setores e congrega├º├Áes)';
  if (currentUser.role === 'tesoureiro_setor') return '<strong>Setor</strong> ' + esc(currentUser.sectorId != null ? ('#'+currentUser.sectorId) : 'ÔÇö') + ' ÔÇö voc├¬ v├¬ as congrega├º├Áes do seu setor (' + esc(role) + ')';
  if (currentUser.role === 'tesoureiro_congregacao') return '<strong>Congregação</strong> ' + esc(currentUser.congregationId != null ? ('#'+currentUser.congregationId) : '—') + ' (setor ' + esc(currentUser.sectorId != null ? ('#'+currentUser.sectorId) : '—') + ') — acesso ao seu local (' + esc(role) + ')';
  return '<strong>' + esc(role) + '</strong> ÔÇö acesso conforme seu perfil';
}
function _sectorName(id){
  var list = (typeof sectorsData !== 'undefined' && sectorsData) ? sectorsData : (typeof SECTORS !== 'undefined' ? SECTORS : []);
  var s = list.filter(function(x){ return String(x.id)===String(id); })[0];
  return s ? (s.name || ('Setor '+s.id)) : (id!=null ? ('Setor '+id) : 'ÔÇö');
}
function _congName(sectorId, congId){
  var list = (typeof sectorsData !== 'undefined' && sectorsData) ? sectorsData : (typeof SECTORS !== 'undefined' ? SECTORS : []);
  var s = list.filter(function(x){ return String(x.id)===String(sectorId); })[0];
  var cs = (s && s.congregations) ? s.congregations : [];
  var c = cs.filter(function(x){ return String(x.id)===String(congId); })[0];
  return c ? (c.name || c.code || ('#'+c.id)) : (congId!=null ? ('#'+congId) : 'ÔÇö');
}
function _canPickSector(){ return currentUser && (currentUser.role === 'sede' || currentUser.role === 'tesoureiro_setor'); }
function _canPickCong(){ return currentUser && (currentUser.role === 'sede' || currentUser.role === 'tesoureiro_setor'); }

function renderStructureScreen(){
  if (!canManage(currentUser)) { showToast('Acesso restrito', 'error'); return navigate('screenAdmin'); }
  if ($('structureContext')) $('structureContext').innerHTML = 'Você está em: ' + _scopeLabel();
  var el = $('structureContent'); if (!el) return;
  var sectors = (typeof getManageableSectors === 'function') ? getManageableSectors(currentUser) : ((typeof sectorsData !== 'undefined' && sectorsData) ? sectorsData : []);
  var html = '';

  if (currentUser.role === 'sede') {
    html += '<div class="card" style="margin-bottom:12px; border-left:4px solid var(--primary,#2563eb);">'
      + '<h3 class="card-title">Sede ÔÇö vis├úo geral (consolidado)</h3>'
      + '<p style="font-size:13px; color:var(--text-muted); margin:0 0 10px;">Acompanhe tudo (todos os setores e congregações), valide lançamentos e consulte o consolidado.</p>'
      + '<div style="display:flex; gap:8px; flex-wrap:wrap;">'
      + '<button type="button" class="btn btn-primary" onclick="navigate(\'screenConsultas\')">Consultas (consolidado)</button>'
      + '<button type="button" class="btn btn-secondary" onclick="navigate(\'screenFinanceControl\')">Controle Financeiro</button>'
      + '<button type="button" class="btn btn-outline" onclick="navigate(\'screenDashboard\')">Painel e Relatórios</button>'
      + '</div></div>';
  }

  html += '<div class="card" style="margin-bottom:12px;">'
    + '<h3 class="card-title">Setores' + (currentUser.role==='sede' ? '' : ' (no seu acesso)') + '</h3>'
    + '<p style="font-size:13px; color:var(--text-muted); margin:0 0 10px;">Toque em um setor para ver suas congregações e consultar os lançamentos daquele local.</p>';
  if (!sectors || !sectors.length) {
    html += '<div style="font-size:13px; color:var(--text-muted);">Nenhum setor disponível no seu acesso.</div>';
  } else {
    html += sectors.map(function(sec){
      var congs = (sec.congregations || []);
      var congHtml = congs.length ? ('<div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap;">' + congs.map(function(c){
        return '<button type="button" class="btn btn-outline" style="padding:6px 10px; font-size:12px;" onclick="openConsultasScope('+Number(sec.id)+','+Number(c.id)+')">' + esc(c.name||c.code||('#'+c.id)) + '</button>';
      }).join('') + '</div>') : '<div style="font-size:12px; color:var(--text-muted); margin-top:6px;">Sem congregações cadastradas.</div>';
      return '<div style="padding:12px; border:1px solid var(--border,#e5e7eb); border-radius:10px; margin-bottom:10px;">'
        + '<div style="display:flex; justify-content:space-between; gap:8px; align-items:center; flex-wrap:wrap;">'
        + '<div><strong>' + esc(sec.name || ('Setor '+sec.id)) + '</strong><div style="font-size:12px; color:var(--text-muted);">' + congs.length + ' congregação(ões)</div></div>'
        + '<button type="button" class="btn btn-secondary" style="padding:6px 10px; font-size:12px;" onclick="openConsultasScope('+Number(sec.id)+',null)">Consultar setor</button>'
        + '</div>' + congHtml + '</div>';
    }).join('');
  }
  html += '</div>';

  html += '<div class="card">'
    + '<h3 class="card-title">Atalhos rápidos</h3>'
    + '<div style="display:flex; gap:8px; flex-wrap:wrap;">'
    + '<button type="button" class="btn btn-outline" onclick="navigate(\'screenConsultas\')">Consultas de lançamentos</button>'
    + '<button type="button" class="btn btn-outline" onclick="navigate(\'screenFinanceControl\')">Controle Financeiro</button>'
    + ((currentUser.role==='sede'||currentUser.role==='tesoureiro_setor') ? '<button type="button" class="btn btn-outline" onclick="navigate(\'screenCongregationRegister\')">Cadastrar Congregações</button>' : '')
    + (currentUser.role==='sede' ? '<button type="button" class="btn btn-outline" onclick="navigate(\'screenSectorRegister\')">Cadastrar Setores</button>' : '')
    + '<button type="button" class="btn btn-outline" onclick="navigate(\'screenAdmin\')">Gerir (menu)</button>'
    + '</div></div>';
  el.innerHTML = html;
}

let consultasResumo = null;
let consultasRowsCache = [];

function openConsultasScope(sectorId, congId){
  navigate('screenConsultas');
  setTimeout(function(){
    if ($('cqSector') && sectorId!=null) $('cqSector').value = String(sectorId);
    if (typeof fillConsultasCongs === 'function') fillConsultasCongs();
    if ($('cqCong') && congId!=null) $('cqCong').value = String(congId);
    refreshConsultas();
  }, 0);
}

function _cqIso(d){ return d.toISOString().slice(0,10); }
function _cqUpdateChips(p){
  var chips = document.querySelectorAll('#screenConsultas .cq-chip');
  for (var i=0;i<chips.length;i++) chips[i].classList.toggle('active', chips[i].getAttribute('data-period')===p);
}
function applyConsultasPeriod(){
  var p = (($('cqPeriod')||{}).value)||'week';
  var now = new Date(); var from = new Date(now); var to = new Date(now);
  if (p==='today') { /* mesmo dia */ }
  else if (p==='week') { var day=(now.getDay()+6)%7; from.setDate(now.getDate()-day); }
  else if (p==='30') { from.setDate(now.getDate()-29); }
  else if (p==='month') { from = new Date(now.getFullYear(), now.getMonth(), 1); }
  else { _cqUpdateChips('custom'); return; } // personalizado: mantém as datas escolhidas
  if ($('cqFrom')) $('cqFrom').value = _cqIso(from);
  if ($('cqTo')) $('cqTo').value = _cqIso(to);
  _cqUpdateChips(p);
}
function setConsultasPeriod(p){
  if ($('cqPeriod')) $('cqPeriod').value = p;
  applyConsultasPeriod();
  refreshConsultas();
}
function onConsultasSectorChange(){
  fillConsultasCongs();
}
function toggleConsultasFilters(){
  var side = $('cqSide'); if (!side) return;
  side.classList.toggle('open');
}
function fillConsultasCongs(){
  var ss=$('cqSector'), cs=$('cqCong'); if(!ss||!cs) return;
  var sid = ss.value;
  var congs = getManageableCongregations(currentUser)
    .filter(function(c){ return !sid || String(c.sectorId)===String(sid); });
  cs.innerHTML = '<option value="">Todas (no meu acesso)</option>' + congs.map(function(c){ return '<option value="'+c.id+'">'+esc(c.code ? c.code + ' ÔÇö ' + (c.name||'') : (c.name||('#'+c.id)))+'</option>'; }).join('');
}
function _populateConsultasScope(){
  var ss=$('cqSector'), cs=$('cqCong'); if(!ss||!cs) return;
  var isCong = !!(currentUser && currentUser.role === 'tesoureiro_congregacao');
  // Congregação não vê o filtro de setor: só existe a própria congregação.
  if($('cqSectorGroup')) $('cqSectorGroup').style.display = isCong ? 'none' : '';
  var sectors = (typeof getManageableSectors === 'function') ? getManageableSectors(currentUser) : ((typeof sectorsData !== 'undefined' && sectorsData) ? sectorsData : []);
  ss.innerHTML = '<option value="">Todos (no meu acesso)</option>' + sectors.map(function(s){ return '<option value="'+s.id+'">'+esc(s.name||('Setor '+s.id))+'</option>'; }).join('');
  if (currentUser && currentUser.role === 'tesoureiro_setor' && currentUser.sectorId!=null) ss.value = String(currentUser.sectorId);
  if (currentUser && currentUser.role === 'tesoureiro_congregacao' && currentUser.sectorId!=null) ss.value = String(currentUser.sectorId);
  // Ao trocar de perfil na mesma sessão, sede/setor não herdam filtros do perfil anterior.
  if (currentUser && currentUser.role === 'sede') ss.value = '';
  if (!_canPickSector()) ss.disabled = true; else ss.disabled = false;
  fillConsultasCongs();
  if (currentUser && currentUser.role === 'tesoureiro_congregacao' && currentUser.congregationId!=null) cs.value = String(currentUser.congregationId);
  else cs.value = '';
  if (!_canPickCong()) cs.disabled = true; else cs.disabled = false;
}
function renderConsultasScreen(){
  if (!canManage(currentUser)) { showToast('Acesso restrito', 'error'); return navigate('screenAdmin'); }
  _populateConsultasScope();
  if (!$('cqFrom') || !$('cqFrom').value) applyConsultasPeriod();
  _cqUpdateChips((($('cqPeriod')||{}).value)||'week');
  refreshConsultas();
}
function clearConsultasFilters(){
  if($('cqKind')) $('cqKind').value='all';
  if($('cqPeriod')) $('cqPeriod').value='week';
  applyConsultasPeriod();
  if($('cqStatus')) $('cqStatus').value='';
  if($('cqPayment')) $('cqPayment').value='';
  if($('cqSearch')) $('cqSearch').value='';
  if($('cqOnlyTithers')) $('cqOnlyTithers').checked=false;
  _populateConsultasScope();
  refreshConsultas();
}

function _cqQueryParts(){
  var p=[];
  var from=(($('cqFrom')||{}).value||'').trim();
  var to=(($('cqTo')||{}).value||'').trim();
  if(from) p.push('from='+encodeURIComponent(from));
  if(to) p.push('to='+encodeURIComponent(to));
  var sectorId=(($('cqSector')||{}).value||'').trim();
  var congId=(($('cqCong')||{}).value||'').trim();
  if(sectorId && _canPickSector()) p.push('sectorId='+encodeURIComponent(sectorId));
  if(congId && _canPickCong()) p.push('congregationId='+encodeURIComponent(congId));
  return p;
}

async function refreshConsultas(){
  if (!canManage(currentUser)) return;
  await Promise.allSettled([loadConsultasResumo(), runConsultas()]);
}

async function loadConsultasResumo(){
  try {
    if($('cqStatusText')) $('cqStatusText').textContent='Carregando o resumo do movimento...';
    var p=_cqQueryParts();
    var out=await Api.get('/api/consultas/resumo'+(p.length?('?'+p.join('&')):''));
    consultasResumo=out;
    renderConsultasResumo(out);
  } catch(e) {
    console.error('[consultas] resumo', e);
    consultasResumo=null;
    if($('cqStatusText')) $('cqStatusText').textContent='Não foi possível carregar o resumo agora. Tente novamente.';
    if($('cqStatusBadge')) { $('cqStatusBadge').textContent='Sem conexão'; $('cqStatusBadge').className='cq-badge alert'; }
    if($('cqCongAcerto')) $('cqCongAcerto').innerHTML='<div class="cq-empty">Resumo indisponível no momento.</div>';
    if($('cqSectorAcerto')) $('cqSectorAcerto').innerHTML='<div class="cq-empty">Resumo indisponível no momento.</div>';
    if($('cqContributorsList')) $('cqContributorsList').innerHTML='';
    if($('cqContributorsInfo')) $('cqContributorsInfo').textContent='';
  }
}

function _cqBadge(label, tone){
  return '<span class="cq-badge '+(tone||'')+'">'+esc(label)+'</span>';
}

function renderConsultasResumo(data){
  if(!data) return;
  var t=data.totals||{};
  var from=(($('cqFrom')||{}).value||'').trim();
  var to=(($('cqTo')||{}).value||'').trim();
  var period=(from||to) ? ('Período: '+esc(from||'início')+' a '+esc(to||'hoje')) : '';

  if($('cqScopeTitle')) $('cqScopeTitle').textContent=(data.scope&&data.scope.label)||'Resumo do movimento';
  if($('cqStatusText')) {
    var isCong = !!(currentUser && currentUser.role === 'tesoureiro_congregacao');
    var privacy = isCong ? '<br><span style="font-size:12px; font-weight:700;">Você visualiza somente os dados da sua congregação. Dados do setor e de outras congregações são confidenciais.</span>' : '';
    $('cqStatusText').innerHTML='<strong>'+esc((data.overall&&data.overall.label)||'Resumo atualizado')+'</strong> · '+esc((data.week&&data.week.label)||'')+(period?(' · '+period):'')+'<br><span style="font-size:12px;">Atualizado em '+esc(new Date(data.period&&data.period.generatedAt||Date.now()).toLocaleTimeString('pt-BR'))+'. Enquanto a semana está aberta, novos lançamentos entram aqui automaticamente ao atualizar a tela.</span>'+privacy;
  }
  if($('cqStatusBadge')) {
    var tone=(data.overall&&data.overall.tone)||'ok';
    $('cqStatusBadge').className='cq-badge '+(tone==='alert'?'alert':(tone==='wait'?'wait':'ok'));
    $('cqStatusBadge').textContent=tone==='alert'?'Precisa de atenção':(tone==='wait'?'Aguardando validação':'Tudo certo');
  }
  if($('cqKpiIncome')) $('cqKpiIncome').textContent=_finMoney(t.income||0);
  if($('cqKpiExpense')) $('cqKpiExpense').textContent=_finMoney(t.expense||0);
  if($('cqKpiBalance')) { $('cqKpiBalance').textContent=_finMoney(t.balance||0); $('cqKpiBalance').style.color=(t.balance||0)<0?'var(--error)':'var(--success)'; }
  if($('cqKpiPayables')) $('cqKpiPayables').textContent=_finMoney(t.payablesOpen||0);
  if($('cqKpiContributors')) $('cqKpiContributors').textContent=String(t.contributors||0);

  renderConsultasClosingActions(data);
  renderConsultasAcerto(data);
  renderConsultasContributors();
}

function renderConsultasClosingActions(data){
  var box=$('cqClosingActions'); if(!box) return;
  var role=(currentUser&&currentUser.role)||'';
  var html='';
  if(role==='tesoureiro_congregacao') {
    var mine=(data.congregations||[]).filter(function(c){ return Number(c.id)===Number(currentUser.congregationId); })[0];
    if(mine && mine.canClose) html+='<button type="button" class="btn btn-primary" onclick="cqCloseCong('+Number(mine.sectorId)+','+Number(mine.id)+')">Fechar a semana da minha congregação</button>';
    else if(mine && mine.closure && mine.closure.status==='closed') html+='<p class="cq-help">Sua congregação já fechou. Aguarde a validação do setor.</p>';
    else if(mine && mine.closure && mine.closure.status==='validated') html+='<p class="cq-help">Semana fechada e validada. Pronto para a prestação de contas.</p>';
    else html+='<p class="cq-help">Ajuste as pendências abaixo para liberar o fechamento da semana.</p>';
  } else if(role==='tesoureiro_setor') {
    var canCloseSec=(data.sectors||[]).filter(function(s){ return s.canClose; });
    var toValidate=(data.congregations||[]).filter(function(c){ return c.canValidate; });
    if(canCloseSec.length) html+='<button type="button" class="btn btn-primary" onclick="cqCloseSector('+Number(canCloseSec[0].id)+')">Fechar a semana do setor</button>';
    else if(toValidate.length) html+='<button type="button" class="btn btn-secondary" onclick="cqValidateCong(\''+esc(toValidate[0].closure.id)+'\')">Validar próximo fechamento</button>';
    else html+='<p class="cq-help">Acompanhe os fechamentos das congregações para liberar o fechamento do setor.</p>';
  } else if(role==='sede') {
    html+='<p class="cq-help">A sede acompanha e valida os fechamentos. Use os botões em cada linha quando o acerto estiver correto.</p>';
  }
  box.innerHTML=html;
}

function _cqAcertoMeta(c, isSector){
  var parts=[];
  parts.push('Entradas '+_finMoney(c.income||0));
  parts.push('Saídas '+_finMoney(c.expense||0));
  parts.push('Saldo '+_finMoney(c.balance||0));
  if(isSector) {
    parts.push((c.validatedCongregations||0)+'/'+ (c.congregations||0)+' congregações validadas');
    if(c.prestacao&&c.prestacao.label) parts.push('Prestação: '+c.prestacao.label);
  } else {
    if(c.pendingExpenses) parts.push(c.pendingExpenses+' despesa(s) aguardando aprovação');
    if(c.openPayables) parts.push('Contas em aberto: '+_finMoney(c.openPayables));
  }
  return esc(parts.join(' · '));
}

function renderConsultasAcerto(data){
  var congs=(data.congregations||[]);
  var sectors=(data.sectors||[]);
  var isCong=!!(currentUser && currentUser.role === 'tesoureiro_congregacao');
  var congBox=$('cqCongAcerto'), sectorBox=$('cqSectorAcerto');
  var sectorCard=$('cqSectorAcertoCard');
  if(sectorCard) sectorCard.style.display = isCong ? 'none' : '';
  if(congBox) {
    congBox.innerHTML = congs.length ? congs.map(function(c){
      var actions='';
      if(c.canClose) actions+='<button type="button" class="btn btn-primary" onclick="cqCloseCong('+Number(c.sectorId)+','+Number(c.id)+')">Fechar semana</button>';
      if(c.canValidate) actions+='<button type="button" class="btn btn-secondary" onclick="cqValidateCong(\''+esc(c.closure.id)+'\')">Validar fechamento</button>';
      if(c.closure&&c.closure.status==='validated') actions+='<button type="button" class="btn btn-outline" onclick="cqReopenCong(\''+esc(c.closure.id)+'\')">Reabrir</button>';
      return '<div class="cq-acerto-row">'
        + '<div style="display:flex; justify-content:space-between; gap:8px; align-items:flex-start; flex-wrap:wrap;">'
        + '<div class="cq-acerto-title">'+esc(c.name||('Congregação '+c.id))+'</div>'
        + _cqBadge(c.statusLabel||'', c.tone)
        + '</div>'
        + '<div class="cq-acerto-meta">'+_cqAcertoMeta(c,false)+'</div>'
        + (actions?('<div class="cq-acerto-actions">'+actions+'</div>'):'')
        + '</div>';
    }).join('') : '<div class="cq-empty">Nenhuma congregação no seu acesso.</div>';
  }
  if(sectorBox) {
    if(isCong) { sectorBox.innerHTML=''; return; }
    sectorBox.innerHTML = sectors.length ? sectors.map(function(s){
      var actions='';
      if(s.canClose) actions+='<button type="button" class="btn btn-primary" onclick="cqCloseSector('+Number(s.id)+')">Fechar semana do setor</button>';
      if(s.canValidate) actions+='<button type="button" class="btn btn-secondary" onclick="cqValidateCong(\''+esc(s.closure.id)+'\')">Validar fechamento</button>';
      if(s.closure&&s.closure.status==='validated') actions+='<button type="button" class="btn btn-outline" onclick="cqReopenSector(\''+esc(s.closure.id)+'\')">Reabrir</button>';
      var settlement=s.settlement||{};
      var extra=[];
      if(settlement.enviadaSede) extra.push('Enviado à sede: '+_finMoney(settlement.enviadaSede));
      if(settlement.aQuitarAmount) extra.push('A quitar: '+_finMoney(settlement.aQuitarAmount));
      return '<div class="cq-acerto-row">'
        + '<div style="display:flex; justify-content:space-between; gap:8px; align-items:flex-start; flex-wrap:wrap;">'
        + '<div class="cq-acerto-title">'+esc(s.name||('Setor '+s.id))+'</div>'
        + _cqBadge(s.statusLabel||'', s.tone)
        + '</div>'
        + '<div class="cq-acerto-meta">'+_cqAcertoMeta(s,true)+(extra.length?(' · '+esc(extra.join(' · '))):'')+'</div>'
        + (actions?('<div class="cq-acerto-actions">'+actions+'</div>'):'')
        + '</div>';
    }).join('') : '<div class="cq-empty">Nenhum setor no seu acesso.</div>';
  }
}

function _cqWeekKey(){
  if(consultasResumo && consultasResumo.week && consultasResumo.week.start) return weekKeyFromAny(consultasResumo.week.start);
  return weekKeyFromAny(new Date());
}

async function cqCloseCong(sectorId, congregationId){
  await closeCongregationFor(sectorId, congregationId, consultasWeekStart());
  if ($('screenConsultas')?.classList.contains('active')) await refreshConsultas().catch(()=>{});
}

async function cqValidateCong(closureId){
  var cl=null;
  (consultasResumo&&consultasResumo.congregations||[]).some(function(c){ if(c.closure&&c.closure.id===closureId){ cl=c; return true; } return false; });
  var justification=(cl&&cl.closure&&cl.closure.justification)||'';
  if(cl&&cl.exceeded&&!justification) {
    justification=promptJustification('Despesas acima de 40% das entradas. Informe a justificativa:');
    if(!justification) return showToast('Justificativa obrigatória para validar com excedente','error');
  }
  try {
    await Api.post('/api/closures/'+encodeURIComponent(closureId)+'/validate',{ justification:justification });
    showToast('Fechamento validado','success');
    await refreshConsultas();
  } catch(e){ apiErrorToast(e); }
}

async function cqCloseSector(sectorId){
  await closeSectorWeek(sectorId, consultasWeekStart());
  if ($('screenConsultas')?.classList.contains('active')) await refreshConsultas().catch(()=>{});
}

function cqReopenCong(closureId){
  showModal('Reabrir fechamento','Reabrir o fechamento desta congregação? O fechamento do setor também será reaberto.',async function(){
    try { await Api.post('/api/closures/'+encodeURIComponent(closureId)+'/reopen'); showToast('Fechamento reaberto','success'); await refreshConsultas(); }
    catch(e){ apiErrorToast(e); }
  });
}

function cqReopenSector(closureId){
  showModal('Reabrir fechamento','Reabrir o fechamento deste setor?',async function(){
    try { await Api.post('/api/closures/'+encodeURIComponent(closureId)+'/reopen'); showToast('Fechamento reaberto','success'); await refreshConsultas(); }
    catch(e){ apiErrorToast(e); }
  });
}

function _cqFilteredContributors(){
  var list=(consultasResumo&&consultasResumo.contributors)||[];
  var only=!!($('cqOnlyTithers')&&$('cqOnlyTithers').checked);
  return only ? list.filter(function(c){ return (c.titheCount||0)>0; }) : list;
}

function renderConsultasContributors(){
  var list=_cqFilteredContributors();
  var total=list.reduce(function(a,c){ return a+Number(c.total||0); },0);
  if($('cqContributorsInfo')) {
    $('cqContributorsInfo').textContent=list.length
      ? (list.length+' membro(s) contribuíram no período escolhido · total '+_finMoney(total)+'. Toque nos filtros para trocar o período.')
      : 'Nenhum membro contribuiu neste recorte.';
  }
  if(!$('cqContributorsList')) return;
  if(!list.length){ $('cqContributorsList').innerHTML='<div class="cq-empty">Sem contribuições no período selecionado.</div>'; return; }
  $('cqContributorsList').innerHTML='<table class="cq-table"><thead><tr><th>Membro</th><th>Código</th><th>Telefone</th><th style="text-align:right;">Dízimos</th><th style="text-align:right;">Contribuições</th><th style="text-align:right;">Total</th></tr></thead><tbody>'
    + list.map(function(c){
      return '<tr><td>'+esc(c.name||'—')+'</td><td>'+esc(c.memberCode||'—')+'</td><td>'+esc(c.phone||'—')+'</td>'
        + '<td class="right">'+String(c.titheCount||0)+'</td><td class="right">'+String(c.count||0)+'</td><td class="right">'+_finMoney(c.total||0)+'</td></tr>';
    }).join('')
    + '</tbody></table>';
}

function _cqSheet(rows, cols){
  var ws=XLSX.utils.aoa_to_sheet(rows);
  if(cols) ws['!cols']=cols.map(function(w){ return {wch:w}; });
  return ws;
}

function exportConsultasExcel(){
  if(typeof XLSX==='undefined') return showToast('Biblioteca Excel não carregada','error');
  var d=consultasResumo;
  if(!d) return showToast('Carregue o resumo antes de exportar','warning');
  var wb=XLSX.utils.book_new();
  var t=d.totals||{};
  var sheet=_cqSheet([
    ['CONSULTAS ÔÇö RESUMO EM TEMPO REAL'],
    ['Emitido por', currentUser&&currentUser.name||''],
    ['Período', (($('cqFrom')||{}).value||'início')+' a '+(($('cqTo')||{}).value||'hoje')],
    ['Semana', (d.week&&d.week.label)||''],
    [],
    ['Entradas', t.income||0],
    ['Saídas pagas', t.expense||0],
    ['Saldo para acerto', t.balance||0],
    ['Contas em aberto', t.payablesOpen||0],
    ['Membros que contribuíram', t.contributors||0],
  ], [28,22]);
  XLSX.utils.book_append_sheet(wb,sheet,'Resumo');
  var isCong=!!(currentUser && currentUser.role === 'tesoureiro_congregacao');
  var congHeader=isCong
    ? ['Congregação','Entradas','Saídas','Saldo','Despesas pendentes','Situação']
    : ['Congregação','Setor','Entradas','Saídas','Saldo','Despesas pendentes','Situação'];
  var congWidths=isCong ? [26,14,14,14,18,34] : [26,22,14,14,14,18,34];
  XLSX.utils.book_append_sheet(wb,_cqSheet(
    [congHeader].concat((d.congregations||[]).map(function(c){
      return isCong
        ? [c.name,c.income,c.expense,c.balance,c.pendingExpenses,c.statusLabel]
        : [c.name,c.sectorName,c.income,c.expense,c.balance,c.pendingExpenses,c.statusLabel];
    })), congWidths), 'Acerto congregação x setor');
  // Congregação não recebe nem exporta dados da instância superior (setor → sede).
  if(!isCong) {
    XLSX.utils.book_append_sheet(wb,_cqSheet(
      [['Setor','Entradas','Saídas','Saldo','Congregações validadas','Prestação','Situação']].concat((d.sectors||[]).map(function(s){
        return [s.name,s.income,s.expense,s.balance,(s.validatedCongregations||0)+'/'+(s.congregations||0),(s.prestacao&&s.prestacao.label)||'',s.statusLabel];
      })), [24,14,14,14,20,24,34]), 'Acerto setor x sede');
  }
  XLSX.utils.book_append_sheet(wb,_cqSheet(
    [['Membro','Código','Telefone','Dízimos','Contribuições','Total']].concat(_cqFilteredContributors().map(function(c){
      return [c.name,c.memberCode,c.phone,c.titheCount||0,c.count||0,c.total||0];
    })), [30,16,18,12,16,14]), 'Dizimistas');
  if(consultasRowsCache.length) {
    XLSX.utils.book_append_sheet(wb,_cqSheet(
      [['Data','Tipo','Descrição','Valor','Forma','Situação']].concat(consultasRowsCache.map(function(r){
        var dt=r.date?new Date(r.date):null;
        return [dt&&!isNaN(dt.getTime())?dt.toLocaleDateString('pt-BR'):'',r.kind||'',r.label||'',r.value||0,r.payment||'',r.status||''];
      })), [12,14,42,14,12,20]), 'Lançamentos');
  }
  XLSX.writeFile(wb,'Consultas_'+dateKey(new Date())+'.xlsx');
  showToast('Relatório exportado em Excel','success');
}

function exportConsultasDizimistasExcel(){
  if(typeof XLSX==='undefined') return showToast('Biblioteca Excel não carregada','error');
  var list=_cqFilteredContributors();
  if(!list.length) return showToast('Nenhum dizimista para exportar','warning');
  var wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,_cqSheet(
    [['Membro','Código','Telefone','Quantidade de dízimos','Total dos dízimos','Contribuições','Total geral','Última contribuição']]
      .concat(list.map(function(c){
        return [c.name,c.memberCode,c.phone,c.titheCount||0,c.titheTotal||0,c.count||0,c.total||0,c.lastDate?new Date(c.lastDate).toLocaleDateString('pt-BR'):''];
      })), [30,16,18,20,18,16,14,18]), 'Dizimistas');
  XLSX.writeFile(wb,'Dizimistas_'+dateKey(new Date())+'.xlsx');
  showToast('Lista de dizimistas exportada','success');
}

function printConsultas(){
  var d=consultasResumo;
  if(!d) return showToast('Carregue o resumo antes de imprimir','warning');
  var t=d.totals||{};
  var list=_cqFilteredContributors();
  var escHtml=function(v){ return esc(v); };
  var isCong=!!(currentUser && currentUser.role === 'tesoureiro_congregacao');
  // Congregação não imprime a instância superior (setor → sede).
  var sectorHtml='';
  if(!isCong) {
    sectorHtml='<h2>Acerto setor → sede</h2><table><tr><th>Setor</th><th>Entradas</th><th>Saídas</th><th>Saldo</th><th>Situação</th></tr>'
      + (d.sectors||[]).map(function(s){ return '<tr><td>'+escHtml(s.name)+'</td><td class="right">'+_finMoney(s.income)+'</td><td class="right">'+_finMoney(s.expense)+'</td><td class="right">'+_finMoney(s.balance)+'</td><td>'+escHtml(s.statusLabel)+'</td></tr>'; }).join('')
      + '</table>';
  }
  var w=window.open('','_blank');
  if(!w) return showToast('Permita pop-ups para imprimir','error');
  w.document.write('<html><head><title>Consultas ÔÇö resumo e dizimistas</title><style>'
    + 'body{font-family:Arial,sans-serif;padding:24px;color:#1a1a1a;font-size:13px;}'
    + 'h1{font-size:20px;color:#1B3A5C;margin:0 0 4px;} h2{font-size:15px;color:#1B3A5C;margin-top:22px;}'
    + '.meta{color:#666;margin-bottom:16px;} table{width:100%;border-collapse:collapse;margin-top:10px;}'
    + 'th{background:#1B3A5C;color:#fff;padding:7px;text-align:left;} td{border-bottom:1px solid #ddd;padding:6px 7px;}'
    + '.right{text-align:right;} .summary div{display:inline-block;margin-right:22px;font-size:15px;}'
    + '@media print{button{display:none;}}</style></head><body>'
    + '<h1>Relatório de Consultas</h1>'
    + '<div class="meta">'+escHtml((d.scope&&d.scope.label)||'')+' · '+escHtml((d.week&&d.week.label)||'')
    + ' · '+escHtml(($('cqFrom')||{}).value||'início')+' a '+escHtml(($('cqTo')||{}).value||'hoje')
    + ' · Emitido por '+escHtml((currentUser&&currentUser.name)||'')+'</div>'
    + '<div class="summary"><div><strong>Entradas:</strong> '+_finMoney(t.income||0)+'</div><div><strong>Saídas:</strong> '+_finMoney(t.expense||0)+'</div><div><strong>Saldo:</strong> '+_finMoney(t.balance||0)+'</div><div><strong>Contribuintes:</strong> '+(t.contributors||0)+'</div></div>'
    + '<h2>Acerto congregação → setor</h2><table><tr><th>Congregação</th><th>Entradas</th><th>Saídas</th><th>Saldo</th><th>Situação</th></tr>'
    + (d.congregations||[]).map(function(c){ return '<tr><td>'+escHtml(c.name)+'</td><td class="right">'+_finMoney(c.income)+'</td><td class="right">'+_finMoney(c.expense)+'</td><td class="right">'+_finMoney(c.balance)+'</td><td>'+escHtml(c.statusLabel)+'</td></tr>'; }).join('')
    + '</table>' + sectorHtml + '<h2>Lista de dizimistas e contribuintes ('+list.length+')</h2><table><tr><th>Membro</th><th>Código</th><th>Telefone</th><th class="right">Dízimos</th><th class="right">Contribuições</th><th class="right">Total</th></tr>'
    + list.map(function(c){ return '<tr><td>'+escHtml(c.name)+'</td><td>'+escHtml(c.memberCode||'ÔÇö')+'</td><td>'+escHtml(c.phone||'ÔÇö')+'</td><td class="right">'+String(c.titheCount||0)+'</td><td class="right">'+String(c.count||0)+'</td><td class="right">'+_finMoney(c.total)+'</td></tr>'; }).join('')
    + '</table><p style="margin-top:18px;"><button onclick="window.print()">Imprimir / salvar como PDF</button></p></body></html>');
  w.document.close();
  showToast('Relatório aberto para impressão','success');
}

function _cqStatusMatch(kind, raw, want){
  if (!want) return true;
  var st = String((raw && raw.status) || '').toLowerCase();
  var rev = String((raw && raw.reviewStatus) || '').toLowerCase();
  var today = new Date(); today.setHours(0,0,0,0);
  var due = raw && raw.dueDate ? new Date(raw.dueDate) : null;
  var overdue = due && due < today && ['paid','canceled','cancelled'].indexOf(st) < 0;
  if (kind==='payable') {
    if (want==='vencida') return overdue;
    if (want==='pago') return st==='paid';
    if (want==='aprovado') return ['approved','scheduled','partially_paid','paid'].indexOf(st)>=0;
    if (want==='pendente') return ['draft','pending_approval'].indexOf(st)>=0;
    if (want==='confirmado') return st==='paid';
    if (want==='cancelado') return st==='canceled' || st==='cancelled';
  }
  if (kind==='expense') {
    if (want==='pago' || want==='confirmado') return st==='paid' || st==='confirmed';
    if (want==='aprovado') return rev==='approved' || st==='paid';
    if (want==='pendente') return rev==='pending' || rev==='flagged' || st==='pending';
    if (want==='cancelado') return st==='cancelled' || st==='canceled' || rev==='rejected';
  }
  if (kind==='receipt') {
    if (want==='confirmado' || want==='aprovado' || want==='pago') return st==='confirmed' || rev==='reviewed' || rev==='approved';
    if (want==='pendente') return st!=='confirmed' && rev!=='reviewed';
    if (want==='cancelado') return st==='cancelled' || st==='canceled';
  }
  return true;
}

async function runConsultas(){
  if (!canManage(currentUser)) return;
  var kind = (($('cqKind')||{}).value)||'all';
  var from = (($('cqFrom')||{}).value)||'';
  var to = (($('cqTo')||{}).value)||'';
  var sectorId = (($('cqSector')||{}).value)||'';
  var congId = (($('cqCong')||{}).value)||'';
  var wantStatus = (($('cqStatus')||{}).value)||'';
  var wantPay = (($('cqPayment')||{}).value)||'';
  var search = (($('cqSearch')||{}).value||'').trim().toLowerCase();
  if (!from || !to) { showToast('Informe a data inicial e final', 'error'); return; }

  if($('consultasSummary')) $('consultasSummary').textContent = 'Consultando...';
  if($('consultasResults')) $('consultasResults').innerHTML = '';
  if($('consultasTotals')) $('consultasTotals').innerHTML = '';

  function baseQS(extra){
    var p=['from='+encodeURIComponent(from),'to='+encodeURIComponent(to),'limit=1000'];
    if (sectorId && _canPickSector()) p.push('sectorId='+encodeURIComponent(sectorId));
    if (congId && _canPickCong()) p.push('congregationId='+encodeURIComponent(congId));
    if (extra) p.push(extra);
    return '?'+p.join('&');
  }
  var tasks=[];
  if (kind==='all' || kind==='receipt') tasks.push(Api.get('/api/receipts'+baseQS(search ? ('search='+encodeURIComponent(search)) : '')).then(function(r){ return {k:'receipt', data:(r&&r.receipts)||[]}; }).catch(function(e){ return {k:'receipt', data:[], err:e}; }));
  if (kind==='all' || kind==='expense') tasks.push(Api.get('/api/expenses'+baseQS()).then(function(r){ return {k:'expense', data:(r&&r.expenses)||[]}; }).catch(function(e){ return {k:'expense', data:[], err:e}; }));
  if (kind==='all' || kind==='payable') tasks.push(Api.get('/api/payables'+baseQS()).then(function(r){ return {k:'payable', data:(r&&r.payables)||[]}; }).catch(function(e){ return {k:'payable', data:[], err:e}; }));

  try {
    var res = await Promise.all(tasks);
    var rows=[];
    res.forEach(function(pack){
      if (pack.err) console.warn('[consultas]', pack.k, pack.err);
      (pack.data||[]).forEach(function(it){
        var row = { kind: pack.k, raw: it };
        if (pack.k==='receipt') {
          row.date = it.date; row.value = Number(it.value||0); row.payment = String(it.payment||'');
          row.label = (it.type||'Entrada') + (it.personName ? (' ÔÇö '+it.personName) : '');
          row.status = it.status||''; row.sectorId=it.sectorId; row.congregationId=it.congregationId;
        } else if (pack.k==='expense') {
          row.date = it.date; row.value = Number(it.value||0); row.payment = String(it.payment||'');
          row.label = (it.category||'Despesa') + (it.payee ? (' ÔÇö '+it.payee) : '') + (it.description ? (': '+it.description) : '');
          row.status = it.status||''; row.sectorId=it.sectorId; row.congregationId=it.congregationId;
        } else {
          row.date = it.dueDate || it.paidAt || it.createdAt; row.value = Number(it.amount||0); row.payment = String(it.payment||'');
          row.label = (it.category||'Conta a pagar') + (it.payee ? (' ÔÇö '+it.payee) : '');
          row.status = it.status||''; row.sectorId=it.sectorId; row.congregationId=it.congregationId; row.open = Math.max(0, Number(it.amount||0)-Number(it.amountPaid||0));
        }
        // client-side filters
        if (wantPay && row.payment && row.payment.toLowerCase() !== wantPay) return;
        if (search && pack.k!=='receipt') { // receipt already searched server-side
          var blob = (row.label+' '+(it.description||'')+' '+(it.category||'')+' '+(it.payee||'')).toLowerCase();
          if (blob.indexOf(search) < 0) return;
        }
        if (!_cqStatusMatch(pack.k, it, wantStatus)) return;
        rows.push(row);
      });
    });
    rows.sort(function(a,b){ return String(b.date||'').localeCompare(String(a.date||'')); });
    consultasRowsCache=rows;

    var sumIn=0,sumOut=0,sumPayOpen=0,pend=0;
    rows.forEach(function(r){
      if (r.kind==='receipt') sumIn += r.value;
      else if (r.kind==='expense') sumOut += r.value;
      else sumPayOpen += (r.open!=null ? r.open : 0);
      var st=String((r.raw&&r.raw.status)||'').toLowerCase(); var rev=String((r.raw&&r.raw.reviewStatus)||'').toLowerCase();
      if (rev==='pending' || rev==='flagged' || st==='pending_approval' || st==='draft') pend++;
    });
    var saldo = sumIn - sumOut;
    if($('consultasSummary')) $('consultasSummary').innerHTML = '<strong>'+rows.length+'</strong> lançamento(s) encontrado(s) no período ' + esc(from) + ' a ' + esc(to) + (sectorId||congId ? (' · filtro por local aplicado') : (currentUser.role==='sede'?' · Sede (consolidado)':'')) + (pend?(' · <span style="color:var(--warning,#b45309);">'+pend+' em análise/pendente</span>'):'') + '.';
    if($('consultasTotals')) $('consultasTotals').innerHTML =
      '<div class="confirm-item" style="min-width:140px;"><div class="confirm-label">Entradas</div><div class="confirm-value">'+_finMoney(sumIn)+'</div></div>'
      + '<div class="confirm-item" style="min-width:140px;"><div class="confirm-label">Saídas (pagas)</div><div class="confirm-value">'+_finMoney(sumOut)+'</div></div>'
      + '<div class="confirm-item" style="min-width:140px;"><div class="confirm-label">Saldo do recorte</div><div class="confirm-value" style="color:'+(saldo<0?'var(--error)':'inherit')+'">'+_finMoney(saldo)+'</div></div>'
      + (sumPayOpen>0 ? '<div class="confirm-item" style="min-width:140px;"><div class="confirm-label">Contas a pagar (aberto)</div><div class="confirm-value">'+_finMoney(sumPayOpen)+'</div></div>' : '');

    if (!rows.length) { if($('consultasResults')) $('consultasResults').innerHTML = '<div style="font-size:13px; color:var(--text-muted);">Nenhum lançamento encontrado com esses filtros.</div>'; return; }
    var kindLabel = {receipt:'Entrada', expense:'Saída', payable:'Conta a pagar'};
    $('consultasResults').innerHTML = rows.slice(0,500).map(function(r){
      var d = r.date ? new Date(r.date).toLocaleDateString('pt-BR') : '';
      var loc = (r.sectorId!=null||r.congregationId!=null) ? (' · ' + esc(_sectorName(r.sectorId)) + (r.congregationId!=null ? (' / '+esc(_congName(r.sectorId,r.congregationId))) : '')) : '';
      var st = esc((r.raw&&r.raw.status)||''); var rev = (r.raw&&r.raw.reviewStatus&&r.raw.reviewStatus!=='none') ? (' · revisão: '+esc(r.raw.reviewStatus)) : '';
      var val = r.kind==='payable' ? (_finMoney(r.value) + (r.open!=null && r.open!==r.value ? (' · aberto '+_finMoney(r.open)) : '')) : _finMoney(r.value);
      var proofBtn = (r.kind==='receipt' && r.raw && r.raw.comprovante) ? (' <button class="btn btn-ghost" style="padding:2px 8px; font-size:11px; color:var(--primary);" onclick="viewReceiptProof(\''+esc(String(r.raw.id||''))+'\')">📎 Comprovante</button>') : ((r.kind==='receipt' && r.raw && r.raw.proofPending) ? (' <span style="font-size:11px; color:var(--warning,#b45309); font-weight:600;">⏳ comprovante pendente</span> <button class="btn btn-ghost" style="padding:2px 8px; font-size:11px; color:var(--primary);" onclick="attachReceiptProof(\''+esc(String(r.raw.id||''))+'\')">Anexar foto</button>') : ((r.kind==='receipt' && r.raw && (r.raw.payment==='pix'||r.raw.payment==='cartao') && !r.raw.comprovante) ? (' <span style="font-size:11px; color:var(--error); font-weight:600;">sem comprovante</span> <button class="btn btn-ghost" style="padding:2px 8px; font-size:11px; color:var(--primary);" onclick="attachReceiptProof(\''+esc(String(r.raw.id||''))+'\')">Anexar foto</button>') : ''));
      return '<div style="padding:10px 0; border-bottom:1px solid var(--border,#eee);">'
        + '<div><strong>'+esc(kindLabel[r.kind]||r.kind)+'</strong> · '+esc(r.label)+'</div>'
        + '<div style="font-size:12px; color:var(--text-muted); margin-top:2px;">'+esc(d)+' · '+val+' · '+esc(r.payment||'-')+' · situação: '+st+rev+loc+proofBtn+'</div>'
        + '</div>';
    }).join('') + (rows.length>500 ? '<div style="font-size:12px; color:var(--text-muted); margin-top:8px;">Mostrando 500 de '+rows.length+'. Refine o período/filtros para ver mais.</div>' : '');
  } catch(e) {
    console.error('[consultas]', e);
    if($('consultasSummary')) $('consultasSummary').textContent = 'Falha ao consultar.';
    showToast((e&&e.message)||'Falha ao consultar lançamentos','error');
  }
}

window.renderStructureScreen = renderStructureScreen;
window.renderConsultasScreen = renderConsultasScreen;
window.runConsultas = runConsultas;
window.refreshConsultas = refreshConsultas;
window.applyConsultasPeriod = applyConsultasPeriod;
window.setConsultasPeriod = setConsultasPeriod;
window.onConsultasSectorChange = onConsultasSectorChange;
window.toggleConsultasFilters = toggleConsultasFilters;
window.clearConsultasFilters = clearConsultasFilters;
window.fillConsultasCongs = fillConsultasCongs;
window.openConsultasScope = openConsultasScope;
window.renderConsultasContributors = renderConsultasContributors;
window.cqCloseCong = cqCloseCong;
window.cqValidateCong = cqValidateCong;
window.cqCloseSector = cqCloseSector;
window.cqReopenCong = cqReopenCong;
window.viewReceiptProof = viewReceiptProof;
window.attachReceiptProof = attachReceiptProof;
window.cqReopenSector = cqReopenSector;
window.exportConsultasExcel = exportConsultasExcel;
window.exportConsultasDizimistasExcel = exportConsultasDizimistasExcel;
window.printConsultas = printConsultas;


// ============ FATIA 1: ACERTO SEMANAL (quitadas / a quitar / enviadas à sede / provisão sede) ============
let acertoSedeSectorId = null;
function acertoSectorOptionsHtml(selected) {
  const list = (typeof sectorsData !== 'undefined' && Array.isArray(sectorsData)) ? sectorsData : [];
  return '<option value="">Selecione o setor⬦</option>' + list.map(s =>
    `<option value="${s.id}" ${Number(selected) === Number(s.id) ? 'selected' : ''}>${String(s.id).padStart(2, '0')} ÔÇö ${esc(s.name)}</option>`
  ).join('');
}
function acertoSelectSector(v) {
  acertoSedeSectorId = v ? Number(v) : null;
  renderAcertoBlock();
}
async function loadAcertoItems(sectorId, weekStart) {
  const wk = (weekStart && typeof weekStart.toISOString==='function') ? weekStart.toISOString().slice(0,10) : (weekStart || (typeof weekKeyFromAny==='function'?weekKeyFromAny(displayedWeekStart()):''));
  const sid = sectorId || (currentUser && currentUser.sectorId);
  if (!sid || !wk) return null;
  return await Api.get('/api/acerto/items?week=' + encodeURIComponent(wk) + '&sectorId=' + encodeURIComponent(sid));
}
function _acertoMoney(v){ return (typeof fmt==='function')?fmt(v||0):('R$ '+Number(v||0).toFixed(2).replace('.',',')); }
function _acertoDispLabel(d){ return d==='quitada'?'Quitada (já paga)':(d==='enviada_sede'?'Enviada para a sede':'A quitar (falta pagar)'); }
function _acertoRow(it, isSede){
  const val = _acertoMoney(it.amount);
  const paid = Number(it.amountPaid||0);
  const prov = Number(it.amountProvisioned||0);
  const rem = Number(it.remaining!=null?it.remaining:(it.disposition==='quitada'?Math.max(0,Number(it.amount||0)-paid):Math.max(0,Number(it.amount||0)-Math.max(paid,prov))));
  let meta = val + (paid>0?(' · pago '+_acertoMoney(paid)):'') + (prov>0?(' · provisionado '+_acertoMoney(prov)):'') + (it.disposition==='quitada'?(' · <strong>remanescente '+_acertoMoney(rem)+'</strong>'):(rem!==Number(it.amount||0)?(' · falta '+_acertoMoney(rem)):''));
  if (it.isBasic) meta += ' · <span style="color:#0369a1;">conta básica</span>';
  if (it.responsible==='sede') meta += ' · responsável: sede';
  const v = it.sedeValidationStatus||'pending';
  const vLabel = v==='approved'?'validado (sede)':(v==='rejected'?'rejeitado (sede)':(v==='flagged'?'sinalizado (sede)':(it.status==='paid_by_setor'?'aguardando validação da sede':'aguardando validação')));
  meta += ' · <span style="color:'+(v==='approved'?'var(--success)':(v==='rejected'?'var(--error)':'var(--warning,#b45309)'))+'">'+vLabel+'</span>';
  let actions = '';
  if (it.disposition !== 'enviada_sede' && it.disposition !== 'quitada') {
    actions += `<button type="button" class="btn btn-outline" style="padding:4px 8px;font-size:12px;" onclick="acertoSetDisposition('${it.id}','quitada')">Marcar quitada</button> `;
    actions += `<button type="button" class="btn btn-outline" style="padding:4px 8px;font-size:12px;" onclick="acertoSetDisposition('${it.id}','a_quitar')">Marcar a quitar</button> `;
    if (it.isBasic || true) actions += `<button type="button" class="btn btn-outline" style="padding:4px 8px;font-size:12px;" onclick="acertoSendToSede('${it.id}')">Enviar p/ sede</button> `;
  }
  if (it.disposition === 'a_quitar' && !isSede) {
    actions += `<button type="button" class="btn btn-outline" style="padding:4px 8px;font-size:12px;" onclick="acertoSetProvisioned('${it.id}',${Number(it.amount||0)})">Informar provisionado</button> `;
  }
  if (isSede) {
    actions += `<button type="button" class="btn btn-primary" style="padding:4px 8px;font-size:12px;" onclick="acertoValidate('${it.id}','approved')">Validar</button> `;
    actions += `<button type="button" class="btn btn-outline" style="padding:4px 8px;font-size:12px;" onclick="acertoValidate('${it.id}','flagged')">Sinalizar</button> `;
    if (it.disposition==='a_quitar' || it.disposition==='enviada_sede') actions += `<button type="button" class="btn btn-outline" style="padding:4px 8px;font-size:12px;" onclick="acertoSedeFund('${it.id}')">Provisionar/repasse (sede)</button> `;
    if (it.disposition!=='quitada') actions += `<button type="button" class="btn btn-outline" style="padding:4px 8px;font-size:12px;" onclick="acertoSettleBySede('${it.id}')">Sede paga credor direto</button> `;
    if (it.disposition==='a_quitar') actions += `<button type="button" class="btn btn-outline" style="padding:4px 8px;font-size:12px;" onclick="acertoReleaseToSector('${it.id}')">Liberar repasse ao setor</button> `;
  }
  return `<div style="padding:10px 0; border-bottom:1px solid var(--border,#eee);"><div><strong>${(typeof esc==='function'?esc(it.label):it.label)}</strong></div><div style="font-size:12px;color:var(--text-muted);margin-top:2px;">${meta}</div>${actions?('<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">'+actions+'</div>'):''}</div>`;
}

async function renderAcertoBlock() {
  const panel = $('prestacaoPanel'); const card = $('prestacaoCard');
  if (!panel || !card || card.style.display === 'none') return;
  const role = currentUser && currentUser.role;
  if (role !== 'tesoureiro_setor' && role !== 'sede') return;
  let sectorId = null;
  if (role === 'tesoureiro_setor') sectorId = currentUser.sectorId;
  else if (role === 'sede') sectorId = acertoSedeSectorId;
  let host = $('acertoBlockHost');
  if (!host) { host = document.createElement('div'); host.id='acertoBlockHost'; host.style.marginTop='14px'; panel.appendChild(host); }
  if (!sectorId) {
    if (role === 'sede') {
      host.innerHTML = `<div class="card" style="padding:12px;">
        <h3 class="card-title" style="margin:0 0 6px;">Acerto do setor (sede)</h3>
        <div style="font-size:13px;color:var(--text-muted);margin-bottom:8px;">Selecione o setor para ver e validar o acerto da semana exibida: contas quitadas, a quitar, enviadas à sede e provisão/repasse. Pagamentos executados pelo setor aparecem aqui e aguardam validação da sede.</div>
        <select class="form-input" id="acertoSectorSelect" onchange="acertoSelectSector(this.value)">${acertoSectorOptionsHtml(null)}</select>
      </div>`;
    } else {
      host.innerHTML = '';
    }
    return;
  }
  host.innerHTML = '<div class="card" style="padding:12px;"><div style="font-size:13px;color:var(--text-muted);">Carregando acerto...</div></div>';
  try {
    const week = (typeof displayedWeekStart==='function') ? displayedWeekStart() : new Date();
    const data = await loadAcertoItems(sectorId, week);
    if (!data) { host.innerHTML = ''; return; }
    const items = data.items || [];
    const sum = data.summary || {};
    const quitadas = items.filter(x=>x.disposition==='quitada');
    const aQuitar = items.filter(x=>x.disposition==='a_quitar');
    const enviadas = items.filter(x=>x.disposition==='enviada_sede');
    const isSede = role === 'sede';
    const head = `<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center;"><h3 class="card-title" style="margin:0;">Acerto do setor (Fatia 1) — contas quitadas / a quitar</h3><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">${isSede ? `<select class="form-input" style="width:auto;max-width:240px;padding:6px 8px;font-size:12px;" onchange="acertoSelectSector(this.value)">${acertoSectorOptionsHtml(sectorId)}</select>` : ''}<button type="button" class="btn btn-outline" style="padding:6px 10px;font-size:12px;" onclick="acertoSync(${sectorId})">Atualizar/pré-registrar contas</button></div></div>
      <div style="font-size:12px;color:var(--text-muted);margin:6px 0 10px;">Tudo previamente registrado no acerto. Pagamentos executados pelo setor constam aqui e ficam <strong>pendentes de validação da sede (admin)</strong>. Contas básicas sem recurso podem ser enviadas à sede.</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <div class="confirm-item" style="min-width:150px;"><div class="confirm-label">Quitadas (pago)</div><div class="confirm-value">${_acertoMoney(sum.quitadasPaid)}</div></div>
        <div class="confirm-item" style="min-width:150px;"><div class="confirm-label">Remanescente a prestar contas</div><div class="confirm-value">${_acertoMoney(sum.quitadasRemaining)}</div></div>
        <div class="confirm-item" style="min-width:150px;"><div class="confirm-label">A quitar (valor)</div><div class="confirm-value">${_acertoMoney(sum.aQuitarAmount)}</div></div>
        <div class="confirm-item" style="min-width:150px;"><div class="confirm-label">Provisionado p/ quitação</div><div class="confirm-value">${_acertoMoney(sum.aQuitarProvisioned)}</div></div>
        <div class="confirm-item" style="min-width:150px;"><div class="confirm-label">Enviadas à sede</div><div class="confirm-value">${_acertoMoney(sum.enviadaSede)}</div></div>
      </div>`;
    const sec = (title, arr, hint) => `<div style="margin-top:10px;"><h4 style="margin:0 0 4px;font-size:14px;">${title}</h4>${hint?('<div style="font-size:12px;color:var(--text-muted);margin-bottom:4px;">'+hint+'</div>'):''}${arr.length?arr.map(it=>_acertoRow(it,isSede)).join(''):'<div style="font-size:13px;color:var(--text-muted);">Nenhuma conta neste grupo.</div>'}</div>`;
    host.innerHTML = '<div class="card" style="padding:12px;">' + head
      + sec('Contas quitadas (prestar contas do remanescente)', quitadas, 'Já pagas. No acerto, preste contas do valor remanescente.')
      + sec('Contas a quitar (provisionar valor para quitação)', aQuitar, 'Falta pagar: informe o valor provisionado. Se o setor não tiver, a sede pode provisionar/repasse futuramente.')
      + sec('Enviadas para pagamento na sede', enviadas, 'Contas (ex.: energia, água, internet) encaminhadas para a sede pagar.')
      + '</div>';
  } catch(e) {
    console.warn('[acerto]', e);
    host.innerHTML = '<div class="card" style="padding:12px;"><strong>Acerto (Fatia 1)</strong><div style="font-size:13px;color:var(--error);margin-top:6px;">Não foi possível carregar o acerto. '+((e&&e.message)?e.message:'')+' (reinicie o backend após <code>npx prisma generate</code> para ativar os novos endpoints).</div></div>';
  }
}
async function acertoSync(sectorId){ try{ const wk=(typeof displayedWeekStart==='function')?displayedWeekStart():new Date(); await Api.post('/api/acerto/items/sync?week='+encodeURIComponent(wk.toISOString().slice(0,10))+'&sectorId='+encodeURIComponent(sectorId|| (currentUser&&currentUser.sectorId)),{}); if(typeof showToast==='function') showToast('Acerto atualizado','success'); renderAcertoBlock(); }catch(e){ if(typeof showToast==='function') showToast((e&&e.message)||'Falha ao atualizar acerto','error'); } }
async function acertoSetDisposition(id, disp){ try{ const body={disposition:disp}; if(disp==='quitada'){ const v=prompt('Valor pago (R$) ÔÇö deixe em branco para manter:',''); if(v===null) return; if(v!=='') body.amountPaid=Number(String(v).replace(',','.')); } await Api.put('/api/acerto/items/'+encodeURIComponent(id), body); renderAcertoBlock(); }catch(e){ if(typeof showToast==='function') showToast((e&&e.message)||'Falha','error'); } }
async function acertoSetProvisioned(id, amount){ try{ const v=prompt('Valor provisionado para quitação (R$):', String(amount||'')); if(v===null) return; const n=Number(String(v).replace(',','.')); if(!(n>=0)) return; await Api.put('/api/acerto/items/'+encodeURIComponent(id), { amountProvisioned:n }); renderAcertoBlock(); }catch(e){ if(typeof showToast==='function') showToast((e&&e.message)||'Falha','error'); } }
async function acertoSendToSede(id){ try{ if(!confirm('Enviar esta conta para pagamento na sede?')) return; await Api.post('/api/acerto/items/'+encodeURIComponent(id)+'/send-to-sede',{ note:'Enviada pelo setor (sem recurso ou conta básica)' }); if(typeof showToast==='function') showToast('Conta enviada para a sede','success'); renderAcertoBlock(); }catch(e){ if(typeof showToast==='function') showToast((e&&e.message)||'Falha','error'); } }
async function acertoSedeFund(id){ try{ const v=prompt('Valor da provisão/repasse da sede ao setor (R$):',''); if(v===null) return; const n=Number(String(v).replace(',','.')); if(!(n>0)) { alert('Informe um valor válido'); return; } await Api.post('/api/acerto/items/'+encodeURIComponent(id)+'/sede-funding',{ amount:n, note:'Provisão pela sede (repasse futuro ao setor)' }); if(typeof showToast==='function') showToast('Provisão registrada','success'); renderAcertoBlock(); }catch(e){ if(typeof showToast==='function') showToast((e&&e.message)||'Falha','error'); } }
async function acertoValidate(id, status){ try{ await Api.put('/api/acerto/items/'+encodeURIComponent(id)+'/validate',{ status }); if(typeof showToast==='function') showToast('Validação registrada','success'); renderAcertoBlock(); }catch(e){ if(typeof showToast==='function') showToast((e&&e.message)||'Falha','error'); } }

try {
  if (typeof renderPrestacaoPanel === 'function') {
    const _origRPP = renderPrestacaoPanel;
    renderPrestacaoPanel = function(){ const r = _origRPP.apply(this, arguments); try{ renderAcertoBlock(); }catch(e){ console.warn(e); } return r; };
  }
} catch(e) {}

async function acertoSettleBySede(id){ try{ if(!confirm('Registrar que a SEDE pagou direto ao credor? (conta quitada/validada pela sede)')) return; await Api.post('/api/acerto/items/'+encodeURIComponent(id)+'/settle-by-sede',{ note:'Pago diretamente pela sede ao credor' }); if(typeof showToast==='function') showToast('Pagamento direto pela sede registrado','success'); renderAcertoBlock(); }catch(e){ if(typeof showToast==='function') showToast((e&&e.message)||'Falha','error'); } }
async function acertoReleaseToSector(id){ try{ if(!confirm('Liberar repasse da sede ao setor para esta conta? (o setor quitará o credor com o recurso repassado)')) return; await Api.post('/api/acerto/items/'+encodeURIComponent(id)+'/release-to-sector',{ note:'Repasse da sede liberado ao setor' }); if(typeof showToast==='function') showToast('Repasse liberado ao setor','success'); renderAcertoBlock(); }catch(e){ if(typeof showToast==='function') showToast((e&&e.message)||'Falha','error'); } }

window.renderAcertoBlock = renderAcertoBlock; window.acertoSettleBySede = acertoSettleBySede; window.acertoReleaseToSector = acertoReleaseToSector;
window.acertoSync = acertoSync; window.acertoSetDisposition = acertoSetDisposition; window.acertoSetProvisioned = acertoSetProvisioned;
window.acertoSelectSector = acertoSelectSector;
window.acertoSendToSede = acertoSendToSede; window.acertoSedeFund = acertoSedeFund; window.acertoValidate = acertoValidate;


document.addEventListener('change', (e) => {
  if (e.target && (e.target.id === 'inputPayment' || e.target.id === 'vcPayment')) syncReceiptProofUI();
  if (e.target && e.target.id === 'inputReceiptProof') captureReceiptProofFromInput('inputReceiptProof').catch(err=>showToast(err.message||String(err),'error'));
  if (e.target && e.target.id === 'vcReceiptProof') captureReceiptProofFromInput('vcReceiptProof').catch(err=>showToast(err.message||String(err),'error'));
  if (e.target && e.target.id === 'memGiveProof') {
    const f = e.target.files && e.target.files[0];
    const prev = $('memGiveProofPreview'); const img = $('memGiveProofImg');
    if (f && img && prev) {
      const reader = new FileReader();
      reader.onload = () => { img.src = String(reader.result||''); prev.style.display='block'; };
      reader.readAsDataURL(f);
    } else if (prev) { prev.style.display='none'; }
  }
});


