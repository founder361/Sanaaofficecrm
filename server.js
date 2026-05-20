/*
  Sanaa Office CRM + Work Management
  Original app inspired by kanban boards, customizable work tables, dashboards, and CRM pipelines.
  Runtime: Node.js 18+ with no external dependencies.
*/
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');
const PORT = Number(process.env.PORT || 3030);
const sessions = new Map();

function now() {
  return new Date().toISOString();
}

function id(prefix) {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.pbkdf2Sync(password, salt, 120000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, expected] = stored.split(':');
  const actual = crypto.pbkdf2Sync(password, salt, 120000, 64, 'sha512').toString('hex');
  return crypto.timingSafeEqual(Buffer.from(actual, 'hex'), Buffer.from(expected, 'hex'));
}

function ensureDataFile() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(seedDatabase(), null, 2));
  }
}

function loadDb() {
  ensureDataFile();
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveDb(db) {
  db.meta.updatedAt = now();
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

function publicUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}

function seedDatabase() {
  const createdAt = now();
  const users = [
    {
      id: 'usr_admin',
      name: 'Amina Hassan',
      email: 'admin@sanaa.office',
      role: 'admin',
      department: 'Leadership',
      title: 'Office Director',
      phone: '+967 1 555 010',
      avatar: 'AH',
      status: 'active',
      passwordHash: hashPassword('Sanaa@2026'),
      createdAt
    },
    {
      id: 'usr_ops',
      name: 'Omar Al-Sheikh',
      email: 'operations@sanaa.office',
      role: 'manager',
      department: 'Operations',
      title: 'Operations Manager',
      phone: '+967 1 555 011',
      avatar: 'OA',
      status: 'active',
      passwordHash: hashPassword('Sanaa@2026'),
      createdAt
    },
    {
      id: 'usr_sales',
      name: 'Lina Nasser',
      email: 'sales@sanaa.office',
      role: 'manager',
      department: 'Sales',
      title: 'Sales Lead',
      phone: '+967 1 555 012',
      avatar: 'LN',
      status: 'active',
      passwordHash: hashPassword('Sanaa@2026'),
      createdAt
    },
    {
      id: 'usr_design',
      name: 'Faris Saleh',
      email: 'design@sanaa.office',
      role: 'staff',
      department: 'Design',
      title: 'Senior Designer',
      phone: '+967 1 555 013',
      avatar: 'FS',
      status: 'active',
      passwordHash: hashPassword('Sanaa@2026'),
      createdAt
    },
    {
      id: 'usr_finance',
      name: 'Mariam Qasim',
      email: 'finance@sanaa.office',
      role: 'staff',
      department: 'Finance',
      title: 'Accountant',
      phone: '+967 1 555 014',
      avatar: 'MQ',
      status: 'active',
      passwordHash: hashPassword('Sanaa@2026'),
      createdAt
    },
    {
      id: 'usr_projects',
      name: 'Yousef Karim',
      email: 'projects@sanaa.office',
      role: 'staff',
      department: 'Projects',
      title: 'Project Coordinator',
      phone: '+967 1 555 015',
      avatar: 'YK',
      status: 'active',
      passwordHash: hashPassword('Sanaa@2026'),
      createdAt
    },
    {
      id: 'usr_hr',
      name: 'Noor Ahmed',
      email: 'hr@sanaa.office',
      role: 'staff',
      department: 'People',
      title: 'HR Officer',
      phone: '+967 1 555 016',
      avatar: 'NA',
      status: 'active',
      passwordHash: hashPassword('Sanaa@2026'),
      createdAt
    }
  ];

  const boards = [
    {
      id: 'brd_ops',
      name: 'Sanaa Office Operations',
      description: 'Daily internal work, facilities, HR, finance, and admin tasks.',
      color: '#2563eb',
      ownerId: 'usr_ops',
      members: users.map(u => u.id),
      createdAt,
      updatedAt: createdAt
    },
    {
      id: 'brd_clients',
      name: 'Client Delivery Projects',
      description: 'Implementation work for client accounts and active deals.',
      color: '#7c3aed',
      ownerId: 'usr_projects',
      members: ['usr_admin', 'usr_sales', 'usr_design', 'usr_projects', 'usr_finance'],
      createdAt,
      updatedAt: createdAt
    }
  ];

  const columns = [
    { id: 'col_ops_backlog', boardId: 'brd_ops', name: 'Backlog', position: 0, color: '#64748b' },
    { id: 'col_ops_week', boardId: 'brd_ops', name: 'This Week', position: 1, color: '#0ea5e9' },
    { id: 'col_ops_progress', boardId: 'brd_ops', name: 'In Progress', position: 2, color: '#f59e0b' },
    { id: 'col_ops_waiting', boardId: 'brd_ops', name: 'Waiting', position: 3, color: '#ef4444' },
    { id: 'col_ops_done', boardId: 'brd_ops', name: 'Done', position: 4, color: '#10b981' },
    { id: 'col_cli_backlog', boardId: 'brd_clients', name: 'Backlog', position: 0, color: '#64748b' },
    { id: 'col_cli_discovery', boardId: 'brd_clients', name: 'Discovery', position: 1, color: '#06b6d4' },
    { id: 'col_cli_build', boardId: 'brd_clients', name: 'Build', position: 2, color: '#a855f7' },
    { id: 'col_cli_review', boardId: 'brd_clients', name: 'Client Review', position: 3, color: '#f97316' },
    { id: 'col_cli_done', boardId: 'brd_clients', name: 'Done', position: 4, color: '#22c55e' }
  ];

  const cards = [
    {
      id: 'crd_reception', boardId: 'brd_ops', columnId: 'col_ops_progress', position: 0,
      title: 'Refresh reception layout', description: 'Update seating plan, visitor signage, and front desk checklist.',
      assigneeId: 'usr_design', reporterId: 'usr_ops', priority: 'High', status: 'In Progress', tags: ['Facilities', 'Brand'],
      startDate: '2026-05-18', dueDate: '2026-05-26', estimateHours: 10, progress: 55,
      checklist: [
        { id: 'chk_1', text: 'Confirm layout measurements', done: true },
        { id: 'chk_2', text: 'Approve signage copy', done: false },
        { id: 'chk_3', text: 'Schedule installation', done: false }
      ], createdAt, updatedAt: createdAt
    },
    {
      id: 'crd_tax', boardId: 'brd_ops', columnId: 'col_ops_week', position: 0,
      title: 'Prepare monthly tax package', description: 'Collect invoices, reconcile bank statement, and export summary for accountant review.',
      assigneeId: 'usr_finance', reporterId: 'usr_admin', priority: 'Urgent', status: 'This Week', tags: ['Finance', 'Compliance'],
      startDate: '2026-05-20', dueDate: '2026-05-28', estimateHours: 8, progress: 20,
      checklist: [
        { id: 'chk_4', text: 'Collect supplier invoices', done: true },
        { id: 'chk_5', text: 'Reconcile bank statement', done: false }
      ], createdAt, updatedAt: createdAt
    },
    {
      id: 'crd_contractors', boardId: 'brd_ops', columnId: 'col_ops_waiting', position: 0,
      title: 'Confirm MEP contractor schedule', description: 'Call maintenance vendor and confirm electricity backup inspection window.',
      assigneeId: 'usr_ops', reporterId: 'usr_admin', priority: 'Medium', status: 'Waiting', tags: ['Vendor', 'Maintenance'],
      startDate: '2026-05-19', dueDate: '2026-05-24', estimateHours: 3, progress: 40,
      checklist: [], createdAt, updatedAt: createdAt
    },
    {
      id: 'crd_onboarding', boardId: 'brd_ops', columnId: 'col_ops_backlog', position: 0,
      title: 'New employee onboarding template', description: 'Create repeatable onboarding checklist for Sanaa Office employees.',
      assigneeId: 'usr_hr', reporterId: 'usr_admin', priority: 'Medium', status: 'Backlog', tags: ['HR', 'Template'],
      startDate: '2026-05-22', dueDate: '2026-06-05', estimateHours: 6, progress: 0,
      checklist: [], createdAt, updatedAt: createdAt
    },
    {
      id: 'crd_crescent_discovery', boardId: 'brd_clients', columnId: 'col_cli_discovery', position: 0,
      title: 'Crescent Interiors discovery workshop', description: 'Map current customer intake flow and define CRM fields.',
      assigneeId: 'usr_sales', reporterId: 'usr_projects', priority: 'High', status: 'Discovery', tags: ['CRM', 'Workshop'], crmDealId: 'deal_crescent',
      startDate: '2026-05-21', dueDate: '2026-05-27', estimateHours: 12, progress: 35,
      checklist: [
        { id: 'chk_6', text: 'Send agenda', done: true },
        { id: 'chk_7', text: 'Capture current pipeline stages', done: false }
      ], createdAt, updatedAt: createdAt
    },
    {
      id: 'crd_noor_mockups', boardId: 'brd_clients', columnId: 'col_cli_build', position: 0,
      title: 'Al Noor portal dashboard mockups', description: 'Design admin dashboard cards and reporting layout.',
      assigneeId: 'usr_design', reporterId: 'usr_projects', priority: 'High', status: 'Build', tags: ['Design', 'Dashboard'], crmDealId: 'deal_noor',
      startDate: '2026-05-19', dueDate: '2026-05-29', estimateHours: 16, progress: 60,
      checklist: [], createdAt, updatedAt: createdAt
    },
    {
      id: 'crd_bayt_invoice', boardId: 'brd_clients', columnId: 'col_cli_review', position: 0,
      title: 'Bayt Digital launch invoice', description: 'Prepare final invoice after launch acceptance.',
      assigneeId: 'usr_finance', reporterId: 'usr_projects', priority: 'Medium', status: 'Client Review', tags: ['Finance', 'Launch'], crmDealId: 'deal_bayt',
      startDate: '2026-05-18', dueDate: '2026-05-23', estimateHours: 2, progress: 80,
      checklist: [], createdAt, updatedAt: createdAt
    }
  ];

  const accounts = [
    { id: 'acc_crescent', name: 'Crescent Interiors', industry: 'Interior Design', website: 'crescent.example', ownerId: 'usr_sales', status: 'Active', createdAt, updatedAt: createdAt },
    { id: 'acc_noor', name: 'Al Noor Foundation', industry: 'Nonprofit', website: 'alnoor.example', ownerId: 'usr_sales', status: 'Active', createdAt, updatedAt: createdAt },
    { id: 'acc_bayt', name: 'Bayt Digital', industry: 'Technology', website: 'baytdigital.example', ownerId: 'usr_sales', status: 'Active', createdAt, updatedAt: createdAt }
  ];

  const contacts = [
    { id: 'con_samir', accountId: 'acc_crescent', name: 'Samir Haddad', email: 'samir@crescent.example', phone: '+967 777 010 010', role: 'Operations Sponsor', ownerId: 'usr_sales', createdAt, updatedAt: createdAt },
    { id: 'con_huda', accountId: 'acc_noor', name: 'Huda Saleh', email: 'huda@alnoor.example', phone: '+967 777 020 020', role: 'Program Director', ownerId: 'usr_sales', createdAt, updatedAt: createdAt },
    { id: 'con_adel', accountId: 'acc_bayt', name: 'Adel Mansour', email: 'adel@baytdigital.example', phone: '+967 777 030 030', role: 'CEO', ownerId: 'usr_sales', createdAt, updatedAt: createdAt }
  ];

  const leads = [
    { id: 'lead_saba', company: 'Saba Logistics', contactName: 'Rasha Amin', email: 'rasha@saba.example', phone: '+967 777 040 040', source: 'Referral', score: 78, stage: 'New', ownerId: 'usr_sales', nextStep: 'Schedule discovery call', createdAt, updatedAt: createdAt },
    { id: 'lead_green', company: 'Green Gate Trading', contactName: 'Khaled Noman', email: 'khaled@greengate.example', phone: '+967 777 050 050', source: 'Website', score: 64, stage: 'Contacted', ownerId: 'usr_sales', nextStep: 'Send CRM brochure', createdAt, updatedAt: createdAt }
  ];

  const deals = [
    { id: 'deal_crescent', accountId: 'acc_crescent', contactId: 'con_samir', name: 'CRM rollout for Crescent Interiors', value: 18500, probability: 70, stage: 'Proposal', status: 'Open', ownerId: 'usr_sales', closeDate: '2026-06-10', createdAt, updatedAt: createdAt },
    { id: 'deal_noor', accountId: 'acc_noor', contactId: 'con_huda', name: 'Al Noor donor portal dashboard', value: 32000, probability: 55, stage: 'Negotiation', status: 'Open', ownerId: 'usr_sales', closeDate: '2026-06-22', createdAt, updatedAt: createdAt },
    { id: 'deal_bayt', accountId: 'acc_bayt', contactId: 'con_adel', name: 'Bayt Digital launch support', value: 9200, probability: 90, stage: 'Won', status: 'Won', ownerId: 'usr_sales', closeDate: '2026-05-24', closedAt: '2026-05-18T09:00:00.000Z', createdAt, updatedAt: createdAt }
  ];

  const automations = [
    { id: 'auto_done_progress', name: 'When a card moves to Done, set progress to 100%', trigger: 'card_moved_to_done', action: 'set_card_progress_100', enabled: true, createdAt, updatedAt: createdAt },
    { id: 'auto_card_status', name: 'When a card moves columns, update status to the column name', trigger: 'card_moved_columns', action: 'sync_card_status_to_column', enabled: true, createdAt, updatedAt: createdAt },
    { id: 'auto_deal_won', name: 'When a deal moves to Won, mark status as Won and stamp close time', trigger: 'deal_stage_won', action: 'close_deal_won', enabled: true, createdAt, updatedAt: createdAt },
    { id: 'auto_deal_lost', name: 'When a deal moves to Lost, mark status as Lost', trigger: 'deal_stage_lost', action: 'close_deal_lost', enabled: true, createdAt, updatedAt: createdAt }
  ];

  const comments = [
    { id: 'com_1', entityType: 'card', entityId: 'crd_reception', userId: 'usr_ops', body: 'Please keep visitor path clear for deliveries.', createdAt },
    { id: 'com_2', entityType: 'deal', entityId: 'deal_crescent', userId: 'usr_sales', body: 'Client wants account/contact import in phase one.', createdAt }
  ];

  const activities = [
    { id: 'act_1', type: 'seed', entityType: 'workspace', entityId: 'sanaa', userId: 'usr_admin', message: 'Sanaa Office CRM workspace created.', createdAt, meta: {} }
  ];

  return {
    meta: {
      name: 'Sanaa Office CRM',
      version: '1.0.0',
      createdAt,
      updatedAt: createdAt,
      demoCredentials: {
        email: 'admin@sanaa.office',
        password: 'Sanaa@2026'
      }
    },
    users,
    boards,
    columns,
    cards,
    accounts,
    contacts,
    leads,
    deals,
    comments,
    activities,
    automations
  };
}

function parseRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 1_000_000) {
        reject(new Error('Request body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error('Invalid JSON body'));
      }
    });
  });
}

function send(res, status, payload, headers = {}) {
  const json = JSON.stringify(payload, null, 2);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...headers
  });
  res.end(json);
}

function sendError(res, status, message, details) {
  send(res, status, { error: message, details: details || null });
}

function sendStatic(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml'
  };
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': types[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    res.end(data);
  });
}

function tokenFromRequest(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) return auth.slice('Bearer '.length);
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/sanaa_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function authenticate(req, db) {
  const token = tokenFromRequest(req);
  if (!token || !sessions.has(token)) return null;
  const userId = sessions.get(token).userId;
  const user = db.users.find(u => u.id === userId && u.status === 'active');
  return user || null;
}

function requireRole(user, roles) {
  return user && roles.includes(user.role);
}

function actorName(db, userId) {
  return db.users.find(u => u.id === userId)?.name || 'Unknown user';
}

function logActivity(db, userId, type, entityType, entityId, message, meta = {}) {
  db.activities.unshift({
    id: id('act'),
    type,
    entityType,
    entityId,
    userId,
    message,
    meta,
    createdAt: now()
  });
  db.activities = db.activities.slice(0, 500);
}

function normalizeCards(db, boardId) {
  const columns = db.columns.filter(c => c.boardId === boardId).sort((a, b) => a.position - b.position);
  for (const column of columns) {
    const cards = db.cards
      .filter(card => card.boardId === boardId && card.columnId === column.id)
      .sort((a, b) => Number(a.position || 0) - Number(b.position || 0));
    cards.forEach((card, index) => {
      card.position = index;
    });
  }
}

function runCardMoveAutomations(db, user, card, column, oldColumnId) {
  const enabled = db.automations.filter(a => a.enabled);
  if (enabled.some(a => a.trigger === 'card_moved_columns' && a.action === 'sync_card_status_to_column')) {
    card.status = column.name;
  }
  if (column.name.toLowerCase() === 'done' && enabled.some(a => a.trigger === 'card_moved_to_done' && a.action === 'set_card_progress_100')) {
    card.progress = 100;
  }
  const oldColumn = db.columns.find(c => c.id === oldColumnId);
  logActivity(db, user.id, 'card_moved', 'card', card.id, `${actorName(db, user.id)} moved card "${card.title}" from ${oldColumn?.name || 'Unknown'} to ${column.name}.`, {
    fromColumnId: oldColumnId,
    toColumnId: column.id
  });
}

function runDealAutomations(db, user, deal, previousStage) {
  const enabled = db.automations.filter(a => a.enabled);
  if (deal.stage === 'Won' && enabled.some(a => a.trigger === 'deal_stage_won')) {
    deal.status = 'Won';
    deal.probability = 100;
    deal.closedAt = deal.closedAt || now();
  }
  if (deal.stage === 'Lost' && enabled.some(a => a.trigger === 'deal_stage_lost')) {
    deal.status = 'Lost';
    deal.probability = 0;
    deal.closedAt = deal.closedAt || now();
  }
  if (previousStage && previousStage !== deal.stage) {
    logActivity(db, user.id, 'deal_stage_changed', 'deal', deal.id, `${actorName(db, user.id)} moved deal "${deal.name}" from ${previousStage} to ${deal.stage}.`, {
      previousStage,
      nextStage: deal.stage
    });
  }
}

function cleanString(value, fallback = '') {
  if (typeof value !== 'string') return fallback;
  return value.trim();
}

function optionalString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function numberOr(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function buildDashboard(db, user) {
  const today = new Date();
  const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  const visibleCards = db.cards.filter(card => {
    const board = db.boards.find(b => b.id === card.boardId);
    return user.role === 'admin' || board?.members.includes(user.id) || card.assigneeId === user.id;
  });
  const openCards = visibleCards.filter(card => card.status.toLowerCase() !== 'done');
  const overdueCards = openCards.filter(card => card.dueDate && new Date(`${card.dueDate}T23:59:59`) < today);
  const upcomingCards = openCards
    .filter(card => card.dueDate && new Date(`${card.dueDate}T23:59:59`) <= weekFromNow)
    .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
    .slice(0, 8);
  const openDeals = db.deals.filter(deal => deal.status === 'Open');
  const weightedPipeline = openDeals.reduce((sum, deal) => sum + deal.value * (deal.probability / 100), 0);
  const wonValue = db.deals.filter(deal => deal.status === 'Won').reduce((sum, deal) => sum + deal.value, 0);
  const cardsByStatus = db.columns.map(column => ({
    id: column.id,
    label: column.name,
    count: visibleCards.filter(card => card.columnId === column.id).length,
    color: column.color
  })).filter(item => item.count > 0);
  const cardsByEmployee = db.users.map(employee => ({
    employeeId: employee.id,
    name: employee.name,
    count: openCards.filter(card => card.assigneeId === employee.id).length
  })).filter(item => item.count > 0).sort((a, b) => b.count - a.count);
  const dealStages = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'].map(stage => ({
    stage,
    count: db.deals.filter(deal => deal.stage === stage).length,
    value: db.deals.filter(deal => deal.stage === stage).reduce((sum, deal) => sum + deal.value, 0)
  }));
  return {
    stats: {
      employees: db.users.filter(u => u.status === 'active').length,
      openCards: openCards.length,
      overdueCards: overdueCards.length,
      openDeals: openDeals.length,
      weightedPipeline,
      wonValue,
      activeLeads: db.leads.filter(lead => !['Converted', 'Disqualified'].includes(lead.stage)).length
    },
    upcomingCards,
    overdueCards: overdueCards.slice(0, 8),
    cardsByStatus,
    cardsByEmployee,
    dealStages,
    recentActivities: db.activities.slice(0, 12)
  };
}

function boardPayload(db, boardId) {
  const board = db.boards.find(b => b.id === boardId);
  if (!board) return null;
  return {
    board,
    columns: db.columns.filter(c => c.boardId === boardId).sort((a, b) => a.position - b.position),
    cards: db.cards.filter(c => c.boardId === boardId).sort((a, b) => a.position - b.position),
    members: db.users.filter(u => board.members.includes(u.id)).map(publicUser)
  };
}

function crmPayload(db) {
  return {
    accounts: db.accounts,
    contacts: db.contacts,
    leads: db.leads,
    deals: db.deals,
    comments: db.comments.filter(c => c.entityType === 'deal' || c.entityType === 'lead')
  };
}

async function handleApi(req, res, pathname) {
  const db = loadDb();
  const method = req.method.toUpperCase();

  if (pathname === '/api/health' && method === 'GET') {
    return send(res, 200, { ok: true, name: db.meta.name, version: db.meta.version, updatedAt: db.meta.updatedAt });
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await parseRequestBody(req);
    const email = cleanString(body.email).toLowerCase();
    const password = String(body.password || '');
    const user = db.users.find(u => u.email.toLowerCase() === email && u.status === 'active');
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return sendError(res, 401, 'Invalid email or password');
    }
    const token = crypto.randomBytes(32).toString('hex');
    sessions.set(token, { userId: user.id, createdAt: now() });
    logActivity(db, user.id, 'login', 'user', user.id, `${user.name} signed in.`, {});
    saveDb(db);
    return send(res, 200, { token, user: publicUser(user) }, {
      'Set-Cookie': `sanaa_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax`
    });
  }

  const user = authenticate(req, db);
  if (!user) return sendError(res, 401, 'Authentication required');

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const token = tokenFromRequest(req);
    if (token) sessions.delete(token);
    return send(res, 200, { ok: true }, { 'Set-Cookie': 'sanaa_token=; Path=/; Max-Age=0; SameSite=Lax' });
  }

  if (pathname === '/api/me' && method === 'GET') {
    return send(res, 200, { user: publicUser(user), meta: { name: db.meta.name, version: db.meta.version } });
  }

  if (pathname === '/api/bootstrap' && method === 'GET') {
    return send(res, 200, {
      user: publicUser(user),
      meta: { name: db.meta.name, version: db.meta.version },
      employees: db.users.map(publicUser),
      boards: db.boards,
      columns: db.columns,
      cards: db.cards,
      crm: crmPayload(db),
      automations: db.automations,
      dashboard: buildDashboard(db, user)
    });
  }

  if (pathname === '/api/dashboard' && method === 'GET') {
    return send(res, 200, buildDashboard(db, user));
  }

  if (pathname === '/api/employees' && method === 'GET') {
    return send(res, 200, { employees: db.users.map(publicUser) });
  }

  if (pathname === '/api/employees' && method === 'POST') {
    if (!requireRole(user, ['admin', 'manager'])) return sendError(res, 403, 'Manager or admin role required');
    const body = await parseRequestBody(req);
    const email = cleanString(body.email).toLowerCase();
    const name = cleanString(body.name);
    if (!email || !name) return sendError(res, 400, 'Employee name and email are required');
    if (db.users.some(u => u.email.toLowerCase() === email)) return sendError(res, 409, 'Email already exists');
    const employee = {
      id: id('usr'),
      name,
      email,
      role: ['admin', 'manager', 'staff'].includes(body.role) ? body.role : 'staff',
      department: optionalString(body.department) || 'General',
      title: optionalString(body.title) || 'Team Member',
      phone: optionalString(body.phone),
      avatar: name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase(),
      status: 'active',
      passwordHash: hashPassword(String(body.password || 'Sanaa@2026')),
      createdAt: now()
    };
    db.users.push(employee);
    for (const board of db.boards) {
      if (!board.members.includes(employee.id)) board.members.push(employee.id);
    }
    logActivity(db, user.id, 'employee_created', 'user', employee.id, `${actorName(db, user.id)} added employee ${employee.name}.`, {});
    saveDb(db);
    return send(res, 201, { employee: publicUser(employee) });
  }

  const employeePatch = pathname.match(/^\/api\/employees\/([^/]+)$/);
  if (employeePatch && method === 'PATCH') {
    if (!requireRole(user, ['admin', 'manager'])) return sendError(res, 403, 'Manager or admin role required');
    const employee = db.users.find(u => u.id === employeePatch[1]);
    if (!employee) return sendError(res, 404, 'Employee not found');
    const body = await parseRequestBody(req);
    for (const field of ['name', 'department', 'title', 'phone', 'status']) {
      if (body[field] !== undefined) employee[field] = cleanString(body[field], employee[field]);
    }
    if (body.role && requireRole(user, ['admin'])) employee.role = ['admin', 'manager', 'staff'].includes(body.role) ? body.role : employee.role;
    employee.updatedAt = now();
    logActivity(db, user.id, 'employee_updated', 'user', employee.id, `${actorName(db, user.id)} updated employee ${employee.name}.`, {});
    saveDb(db);
    return send(res, 200, { employee: publicUser(employee) });
  }

  if (pathname === '/api/boards' && method === 'GET') {
    const boards = user.role === 'admin' ? db.boards : db.boards.filter(board => board.members.includes(user.id));
    return send(res, 200, { boards });
  }

  if (pathname === '/api/boards' && method === 'POST') {
    const body = await parseRequestBody(req);
    const name = cleanString(body.name);
    if (!name) return sendError(res, 400, 'Board name is required');
    const board = {
      id: id('brd'),
      name,
      description: optionalString(body.description),
      color: body.color || '#2563eb',
      ownerId: user.id,
      members: Array.isArray(body.members) && body.members.length ? Array.from(new Set([...body.members, user.id])) : [user.id],
      createdAt: now(),
      updatedAt: now()
    };
    db.boards.push(board);
    ['Backlog', 'This Week', 'In Progress', 'Waiting', 'Done'].forEach((name, index) => {
      db.columns.push({ id: id('col'), boardId: board.id, name, position: index, color: ['#64748b', '#0ea5e9', '#f59e0b', '#ef4444', '#10b981'][index] });
    });
    logActivity(db, user.id, 'board_created', 'board', board.id, `${actorName(db, user.id)} created board ${board.name}.`, {});
    saveDb(db);
    return send(res, 201, boardPayload(db, board.id));
  }

  const boardMatch = pathname.match(/^\/api\/boards\/([^/]+)$/);
  if (boardMatch && method === 'GET') {
    const payload = boardPayload(db, boardMatch[1]);
    if (!payload) return sendError(res, 404, 'Board not found');
    if (user.role !== 'admin' && !payload.board.members.includes(user.id)) return sendError(res, 403, 'Board access denied');
    return send(res, 200, payload);
  }

  const boardColumnMatch = pathname.match(/^\/api\/boards\/([^/]+)\/columns$/);
  if (boardColumnMatch && method === 'POST') {
    const board = db.boards.find(b => b.id === boardColumnMatch[1]);
    if (!board) return sendError(res, 404, 'Board not found');
    if (user.role !== 'admin' && !board.members.includes(user.id)) return sendError(res, 403, 'Board access denied');
    const body = await parseRequestBody(req);
    const name = cleanString(body.name);
    if (!name) return sendError(res, 400, 'Column name is required');
    const column = {
      id: id('col'),
      boardId: board.id,
      name,
      position: db.columns.filter(c => c.boardId === board.id).length,
      color: body.color || '#64748b'
    };
    db.columns.push(column);
    logActivity(db, user.id, 'column_created', 'column', column.id, `${actorName(db, user.id)} added column ${column.name}.`, { boardId: board.id });
    saveDb(db);
    return send(res, 201, { column });
  }

  if (pathname === '/api/cards' && method === 'POST') {
    const body = await parseRequestBody(req);
    const board = db.boards.find(b => b.id === body.boardId);
    if (!board) return sendError(res, 404, 'Board not found');
    if (user.role !== 'admin' && !board.members.includes(user.id)) return sendError(res, 403, 'Board access denied');
    const column = db.columns.find(c => c.id === body.columnId && c.boardId === board.id) || db.columns.find(c => c.boardId === board.id);
    if (!column) return sendError(res, 400, 'Board has no columns');
    const title = cleanString(body.title);
    if (!title) return sendError(res, 400, 'Card title is required');
    const card = {
      id: id('crd'),
      boardId: board.id,
      columnId: column.id,
      position: db.cards.filter(c => c.boardId === board.id && c.columnId === column.id).length,
      title,
      description: optionalString(body.description),
      assigneeId: body.assigneeId || user.id,
      reporterId: user.id,
      priority: ['Low', 'Medium', 'High', 'Urgent'].includes(body.priority) ? body.priority : 'Medium',
      status: column.name,
      tags: Array.isArray(body.tags) ? body.tags.map(String).map(s => s.trim()).filter(Boolean) : [],
      startDate: optionalString(body.startDate),
      dueDate: optionalString(body.dueDate),
      estimateHours: numberOr(body.estimateHours, 0),
      progress: numberOr(body.progress, 0),
      crmDealId: optionalString(body.crmDealId),
      checklist: [],
      createdAt: now(),
      updatedAt: now()
    };
    db.cards.push(card);
    logActivity(db, user.id, 'card_created', 'card', card.id, `${actorName(db, user.id)} created card "${card.title}".`, { boardId: board.id });
    saveDb(db);
    return send(res, 201, { card });
  }

  const cardMatch = pathname.match(/^\/api\/cards\/([^/]+)$/);
  if (cardMatch && method === 'PATCH') {
    const card = db.cards.find(c => c.id === cardMatch[1]);
    if (!card) return sendError(res, 404, 'Card not found');
    const board = db.boards.find(b => b.id === card.boardId);
    if (user.role !== 'admin' && !board?.members.includes(user.id)) return sendError(res, 403, 'Board access denied');
    const body = await parseRequestBody(req);
    for (const field of ['title', 'description', 'assigneeId', 'priority', 'status', 'startDate', 'dueDate', 'crmDealId']) {
      if (body[field] !== undefined) card[field] = typeof body[field] === 'string' ? body[field].trim() : body[field];
    }
    if (body.tags !== undefined) card.tags = Array.isArray(body.tags) ? body.tags.map(String).map(s => s.trim()).filter(Boolean) : [];
    if (body.estimateHours !== undefined) card.estimateHours = numberOr(body.estimateHours, card.estimateHours);
    if (body.progress !== undefined) card.progress = Math.max(0, Math.min(100, numberOr(body.progress, card.progress)));
    if (Array.isArray(body.checklist)) card.checklist = body.checklist.map(item => ({ id: item.id || id('chk'), text: String(item.text || '').trim(), done: Boolean(item.done) })).filter(item => item.text);
    card.updatedAt = now();
    logActivity(db, user.id, 'card_updated', 'card', card.id, `${actorName(db, user.id)} updated card "${card.title}".`, {});
    saveDb(db);
    return send(res, 200, { card });
  }

  if (cardMatch && method === 'DELETE') {
    const cardIndex = db.cards.findIndex(c => c.id === cardMatch[1]);
    if (cardIndex === -1) return sendError(res, 404, 'Card not found');
    const card = db.cards[cardIndex];
    const board = db.boards.find(b => b.id === card.boardId);
    if (user.role !== 'admin' && !board?.members.includes(user.id)) return sendError(res, 403, 'Board access denied');
    db.cards.splice(cardIndex, 1);
    db.comments = db.comments.filter(c => !(c.entityType === 'card' && c.entityId === card.id));
    normalizeCards(db, board.id);
    logActivity(db, user.id, 'card_deleted', 'card', card.id, `${actorName(db, user.id)} deleted card "${card.title}".`, {});
    saveDb(db);
    return send(res, 200, { ok: true });
  }

  const cardMoveMatch = pathname.match(/^\/api\/cards\/([^/]+)\/move$/);
  if (cardMoveMatch && method === 'POST') {
    const card = db.cards.find(c => c.id === cardMoveMatch[1]);
    if (!card) return sendError(res, 404, 'Card not found');
    const board = db.boards.find(b => b.id === card.boardId);
    if (user.role !== 'admin' && !board?.members.includes(user.id)) return sendError(res, 403, 'Board access denied');
    const body = await parseRequestBody(req);
    const column = db.columns.find(c => c.id === body.columnId && c.boardId === card.boardId);
    if (!column) return sendError(res, 404, 'Target column not found');
    const oldColumnId = card.columnId;
    card.columnId = column.id;
    card.position = Math.max(0, numberOr(body.position, db.cards.filter(c => c.boardId === card.boardId && c.columnId === column.id).length));
    card.updatedAt = now();
    runCardMoveAutomations(db, user, card, column, oldColumnId);
    normalizeCards(db, card.boardId);
    saveDb(db);
    return send(res, 200, { card });
  }

  const cardCommentsMatch = pathname.match(/^\/api\/cards\/([^/]+)\/comments$/);
  if (cardCommentsMatch && method === 'GET') {
    return send(res, 200, { comments: db.comments.filter(c => c.entityType === 'card' && c.entityId === cardCommentsMatch[1]) });
  }
  if (cardCommentsMatch && method === 'POST') {
    const card = db.cards.find(c => c.id === cardCommentsMatch[1]);
    if (!card) return sendError(res, 404, 'Card not found');
    const body = await parseRequestBody(req);
    const bodyText = cleanString(body.body);
    if (!bodyText) return sendError(res, 400, 'Comment body is required');
    const comment = { id: id('com'), entityType: 'card', entityId: card.id, userId: user.id, body: bodyText, createdAt: now() };
    db.comments.unshift(comment);
    logActivity(db, user.id, 'comment_created', 'card', card.id, `${actorName(db, user.id)} commented on card "${card.title}".`, {});
    saveDb(db);
    return send(res, 201, { comment });
  }

  if (pathname === '/api/crm' && method === 'GET') {
    return send(res, 200, crmPayload(db));
  }

  if (pathname === '/api/crm/accounts' && method === 'POST') {
    const body = await parseRequestBody(req);
    const name = cleanString(body.name);
    if (!name) return sendError(res, 400, 'Account name is required');
    const account = {
      id: id('acc'),
      name,
      industry: optionalString(body.industry),
      website: optionalString(body.website),
      ownerId: body.ownerId || user.id,
      status: optionalString(body.status) || 'Active',
      createdAt: now(),
      updatedAt: now()
    };
    db.accounts.push(account);
    logActivity(db, user.id, 'account_created', 'account', account.id, `${actorName(db, user.id)} created account ${account.name}.`, {});
    saveDb(db);
    return send(res, 201, { account });
  }

  if (pathname === '/api/crm/contacts' && method === 'POST') {
    const body = await parseRequestBody(req);
    const name = cleanString(body.name);
    if (!name) return sendError(res, 400, 'Contact name is required');
    const contact = {
      id: id('con'),
      accountId: optionalString(body.accountId),
      name,
      email: optionalString(body.email),
      phone: optionalString(body.phone),
      role: optionalString(body.role),
      ownerId: body.ownerId || user.id,
      createdAt: now(),
      updatedAt: now()
    };
    db.contacts.push(contact);
    logActivity(db, user.id, 'contact_created', 'contact', contact.id, `${actorName(db, user.id)} created contact ${contact.name}.`, {});
    saveDb(db);
    return send(res, 201, { contact });
  }

  if (pathname === '/api/crm/leads' && method === 'POST') {
    const body = await parseRequestBody(req);
    const company = cleanString(body.company);
    const contactName = cleanString(body.contactName);
    if (!company || !contactName) return sendError(res, 400, 'Company and contact name are required');
    const lead = {
      id: id('lead'),
      company,
      contactName,
      email: optionalString(body.email),
      phone: optionalString(body.phone),
      source: optionalString(body.source) || 'Manual',
      score: Math.max(0, Math.min(100, numberOr(body.score, 50))),
      stage: optionalString(body.stage) || 'New',
      ownerId: body.ownerId || user.id,
      nextStep: optionalString(body.nextStep),
      createdAt: now(),
      updatedAt: now()
    };
    db.leads.push(lead);
    logActivity(db, user.id, 'lead_created', 'lead', lead.id, `${actorName(db, user.id)} created lead ${lead.company}.`, {});
    saveDb(db);
    return send(res, 201, { lead });
  }

  const leadPatchMatch = pathname.match(/^\/api\/crm\/leads\/([^/]+)$/);
  if (leadPatchMatch && method === 'PATCH') {
    const lead = db.leads.find(l => l.id === leadPatchMatch[1]);
    if (!lead) return sendError(res, 404, 'Lead not found');
    const body = await parseRequestBody(req);
    for (const field of ['company', 'contactName', 'email', 'phone', 'source', 'stage', 'ownerId', 'nextStep']) {
      if (body[field] !== undefined) lead[field] = typeof body[field] === 'string' ? body[field].trim() : body[field];
    }
    if (body.score !== undefined) lead.score = Math.max(0, Math.min(100, numberOr(body.score, lead.score)));
    lead.updatedAt = now();
    logActivity(db, user.id, 'lead_updated', 'lead', lead.id, `${actorName(db, user.id)} updated lead ${lead.company}.`, {});
    saveDb(db);
    return send(res, 200, { lead });
  }

  const leadConvertMatch = pathname.match(/^\/api\/crm\/leads\/([^/]+)\/convert$/);
  if (leadConvertMatch && method === 'POST') {
    const lead = db.leads.find(l => l.id === leadConvertMatch[1]);
    if (!lead) return sendError(res, 404, 'Lead not found');
    const body = await parseRequestBody(req);
    const account = {
      id: id('acc'),
      name: lead.company,
      industry: optionalString(body.industry),
      website: optionalString(body.website),
      ownerId: lead.ownerId || user.id,
      status: 'Active',
      createdAt: now(),
      updatedAt: now()
    };
    const contact = {
      id: id('con'),
      accountId: account.id,
      name: lead.contactName,
      email: lead.email,
      phone: lead.phone,
      role: optionalString(body.contactRole),
      ownerId: lead.ownerId || user.id,
      createdAt: now(),
      updatedAt: now()
    };
    const deal = {
      id: id('deal'),
      accountId: account.id,
      contactId: contact.id,
      name: cleanString(body.dealName) || `${lead.company} CRM opportunity`,
      value: numberOr(body.value, 0),
      probability: numberOr(body.probability, 25),
      stage: optionalString(body.stage) || 'Qualified',
      status: 'Open',
      ownerId: lead.ownerId || user.id,
      closeDate: optionalString(body.closeDate),
      createdAt: now(),
      updatedAt: now()
    };
    lead.stage = 'Converted';
    lead.updatedAt = now();
    db.accounts.push(account);
    db.contacts.push(contact);
    db.deals.push(deal);
    logActivity(db, user.id, 'lead_converted', 'lead', lead.id, `${actorName(db, user.id)} converted lead ${lead.company} into a deal.`, { accountId: account.id, contactId: contact.id, dealId: deal.id });
    saveDb(db);
    return send(res, 201, { account, contact, deal, lead });
  }

  if (pathname === '/api/crm/deals' && method === 'POST') {
    const body = await parseRequestBody(req);
    const name = cleanString(body.name);
    if (!name) return sendError(res, 400, 'Deal name is required');
    const deal = {
      id: id('deal'),
      accountId: optionalString(body.accountId),
      contactId: optionalString(body.contactId),
      name,
      value: numberOr(body.value, 0),
      probability: Math.max(0, Math.min(100, numberOr(body.probability, 25))),
      stage: optionalString(body.stage) || 'New',
      status: ['Won', 'Lost'].includes(body.stage) ? body.stage : 'Open',
      ownerId: body.ownerId || user.id,
      closeDate: optionalString(body.closeDate),
      createdAt: now(),
      updatedAt: now()
    };
    runDealAutomations(db, user, deal, null);
    db.deals.push(deal);
    logActivity(db, user.id, 'deal_created', 'deal', deal.id, `${actorName(db, user.id)} created deal "${deal.name}".`, {});
    saveDb(db);
    return send(res, 201, { deal });
  }

  const dealPatchMatch = pathname.match(/^\/api\/crm\/deals\/([^/]+)$/);
  if (dealPatchMatch && method === 'PATCH') {
    const deal = db.deals.find(d => d.id === dealPatchMatch[1]);
    if (!deal) return sendError(res, 404, 'Deal not found');
    const body = await parseRequestBody(req);
    const previousStage = deal.stage;
    for (const field of ['accountId', 'contactId', 'name', 'stage', 'status', 'ownerId', 'closeDate']) {
      if (body[field] !== undefined) deal[field] = typeof body[field] === 'string' ? body[field].trim() : body[field];
    }
    if (body.value !== undefined) deal.value = numberOr(body.value, deal.value);
    if (body.probability !== undefined) deal.probability = Math.max(0, Math.min(100, numberOr(body.probability, deal.probability)));
    deal.updatedAt = now();
    runDealAutomations(db, user, deal, previousStage);
    saveDb(db);
    return send(res, 200, { deal });
  }

  const dealCommentsMatch = pathname.match(/^\/api\/crm\/deals\/([^/]+)\/comments$/);
  if (dealCommentsMatch && method === 'POST') {
    const deal = db.deals.find(d => d.id === dealCommentsMatch[1]);
    if (!deal) return sendError(res, 404, 'Deal not found');
    const body = await parseRequestBody(req);
    const bodyText = cleanString(body.body);
    if (!bodyText) return sendError(res, 400, 'Comment body is required');
    const comment = { id: id('com'), entityType: 'deal', entityId: deal.id, userId: user.id, body: bodyText, createdAt: now() };
    db.comments.unshift(comment);
    logActivity(db, user.id, 'comment_created', 'deal', deal.id, `${actorName(db, user.id)} commented on deal "${deal.name}".`, {});
    saveDb(db);
    return send(res, 201, { comment });
  }

  if (pathname === '/api/automations' && method === 'GET') {
    return send(res, 200, { automations: db.automations });
  }

  const automationPatch = pathname.match(/^\/api\/automations\/([^/]+)$/);
  if (automationPatch && method === 'PATCH') {
    if (!requireRole(user, ['admin', 'manager'])) return sendError(res, 403, 'Manager or admin role required');
    const automation = db.automations.find(a => a.id === automationPatch[1]);
    if (!automation) return sendError(res, 404, 'Automation not found');
    const body = await parseRequestBody(req);
    if (body.enabled !== undefined) automation.enabled = Boolean(body.enabled);
    if (body.name !== undefined) automation.name = cleanString(body.name, automation.name);
    automation.updatedAt = now();
    logActivity(db, user.id, 'automation_updated', 'automation', automation.id, `${actorName(db, user.id)} updated automation "${automation.name}".`, { enabled: automation.enabled });
    saveDb(db);
    return send(res, 200, { automation });
  }

  if (pathname === '/api/search' && method === 'GET') {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const q = (url.searchParams.get('q') || '').toLowerCase().trim();
    if (!q) return send(res, 200, { results: [] });
    const results = [];
    for (const card of db.cards) {
      if (`${card.title} ${card.description} ${(card.tags || []).join(' ')}`.toLowerCase().includes(q)) {
        results.push({ type: 'card', id: card.id, title: card.title, subtitle: card.status });
      }
    }
    for (const deal of db.deals) {
      if (`${deal.name} ${deal.stage}`.toLowerCase().includes(q)) {
        results.push({ type: 'deal', id: deal.id, title: deal.name, subtitle: `${deal.stage} - $${deal.value}` });
      }
    }
    for (const lead of db.leads) {
      if (`${lead.company} ${lead.contactName} ${lead.email}`.toLowerCase().includes(q)) {
        results.push({ type: 'lead', id: lead.id, title: lead.company, subtitle: lead.contactName });
      }
    }
    for (const account of db.accounts) {
      if (`${account.name} ${account.industry}`.toLowerCase().includes(q)) {
        results.push({ type: 'account', id: account.id, title: account.name, subtitle: account.industry });
      }
    }
    return send(res, 200, { results: results.slice(0, 25) });
  }

  return sendError(res, 404, 'API route not found');
}

function safeStaticPath(pathname) {
  let requested = decodeURIComponent(pathname);
  if (requested === '/') requested = '/index.html';
  const full = path.normalize(path.join(PUBLIC_DIR, requested));
  if (!full.startsWith(PUBLIC_DIR)) return null;
  return full;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      return await handleApi(req, res, url.pathname);
    }
    const filePath = safeStaticPath(url.pathname);
    if (!filePath) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Forbidden');
      return;
    }
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) return sendStatic(res, filePath);
    return sendStatic(res, path.join(PUBLIC_DIR, 'index.html'));
  } catch (err) {
    console.error(err);
    return sendError(res, 500, 'Server error', err.message);
  }
});

ensureDataFile();
server.listen(PORT, () => {
  console.log(`Sanaa Office CRM running at http://localhost:${PORT}`);
  console.log('Demo login: admin@sanaa.office / Sanaa@2026');
});
