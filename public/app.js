const app = document.getElementById('app');

const state = {
  token: localStorage.getItem('sanaa_token') || '',
  data: null,
  view: localStorage.getItem('sanaa_view') || 'dashboard',
  boardView: localStorage.getItem('sanaa_board_view') || 'kanban',
  selectedBoardId: localStorage.getItem('sanaa_board_id') || '',
  selectedCardId: '',
  selectedCardComments: [],
  dragCardId: '',
  searchResults: [],
  searchOpen: false
};

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: 'D' },
  { id: 'boards', label: 'Work Boards', icon: 'B' },
  { id: 'crm', label: 'CRM Pipeline', icon: 'C' },
  { id: 'employees', label: 'Employees', icon: 'E' },
  { id: 'automations', label: 'Automations', icon: 'A' }
];

const dealStages = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const leadStages = ['New', 'Contacted', 'Qualified', 'Converted', 'Disqualified'];
const priorities = ['Low', 'Medium', 'High', 'Urgent'];

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function attr(value) {
  return escapeHtml(value).replaceAll('`', '&#096;');
}

function money(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number(value || 0));
}

function shortDate(value) {
  if (!value) return 'No date';
  const date = new Date(value.includes('T') ? value : `${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function compactDate(value) {
  if (!value) return 'No date';
  const date = new Date(value.includes('T') ? value : `${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function initials(name) {
  return String(name || '?').split(/\s+/).filter(Boolean).map(part => part[0]).join('').slice(0, 2).toUpperCase();
}

function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const response = await fetch(path, { ...options, headers });
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : await response.text();
  if (!response.ok) {
    if (response.status === 401 && path !== '/api/auth/login') logout(false);
    const message = typeof payload === 'object' ? payload.error || 'Request failed' : payload;
    throw new Error(message);
  }
  return payload;
}

async function bootstrap() {
  if (!state.token) {
    renderLogin();
    return;
  }
  try {
    state.data = await api('/api/bootstrap');
    if (!state.selectedBoardId || !state.data.boards.some(board => board.id === state.selectedBoardId)) {
      state.selectedBoardId = state.data.boards[0]?.id || '';
      localStorage.setItem('sanaa_board_id', state.selectedBoardId);
    }
    renderApp();
  } catch (err) {
    console.error(err);
    renderLogin(err.message);
  }
}

function renderLogin(error = '') {
  app.innerHTML = `
    <section class="login-screen">
      <div class="login-card">
        <div class="logo-row">
          <div class="logo-mark">SO</div>
          <div class="logo-copy"><strong>Sanaa Office CRM</strong><span>Work boards + sales pipeline</span></div>
        </div>
        <h1>Run the office from one workspace.</h1>
        <p>Sign in to manage employee tasks, client delivery boards, leads, deals, contacts, comments, and automations.</p>
        <div class="demo-box"><strong>Demo login</strong><br>Email: admin@sanaa.office<br>Password: Sanaa@2026</div>
        ${error ? `<div class="error">${escapeHtml(error)}</div>` : ''}
        <form id="login-form" class="form-grid">
          <div class="form-row">
            <label>Email</label>
            <input name="email" type="email" value="admin@sanaa.office" autocomplete="email" required />
          </div>
          <div class="form-row">
            <label>Password</label>
            <input name="password" type="password" value="Sanaa@2026" autocomplete="current-password" required />
          </div>
          <button class="btn btn-primary full" type="submit">Sign in</button>
        </form>
      </div>
      <div class="login-hero">
        <div class="hero-panel">
          <h2>Boards, tables, CRM, and employees in one original system.</h2>
          <p>Use kanban-style drag and drop, Monday-style task tables, a sales pipeline, employee ownership, activity logs, lead conversion, and simple automation rules for Sanaa Office operations.</p>
          <div class="grid grid-3" style="margin-top: 28px;">
            <div class="card-panel" style="background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.1); color: #fff;"><strong>Kanban</strong><p>Columns, cards, due dates, assignees.</p></div>
            <div class="card-panel" style="background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.1); color: #fff;"><strong>CRM</strong><p>Leads, contacts, accounts, deals.</p></div>
            <div class="card-panel" style="background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.1); color: #fff;"><strong>Automate</strong><p>Status sync and close logic.</p></div>
          </div>
        </div>
      </div>
    </section>
  `;
  const form = document.getElementById('login-form');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    try {
      const payload = await api('/api/auth/login', { method: 'POST', body: JSON.stringify(data) });
      state.token = payload.token;
      localStorage.setItem('sanaa_token', state.token);
      await bootstrap();
    } catch (err) {
      renderLogin(err.message);
    }
  });
}

function renderApp() {
  const user = state.data.user;
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="logo-row">
          <div class="logo-mark">SO</div>
          <div class="logo-copy"><strong>Sanaa Office</strong><span>CRM workspace</span></div>
        </div>
        <nav class="nav">
          ${navItems.map(item => `<button type="button" data-action="nav" data-view="${item.id}" class="${state.view === item.id ? 'active' : ''}"><span class="badge">${item.icon}</span>${item.label}</button>`).join('')}
        </nav>
        <div class="sidebar-footer">
          <div class="user-chip">
            <div class="avatar dark">${escapeHtml(user.avatar || initials(user.name))}</div>
            <div><strong>${escapeHtml(user.name)}</strong><span>${escapeHtml(user.title)} - ${escapeHtml(user.role)}</span></div>
          </div>
          <button class="btn btn-ghost full" type="button" data-action="logout">Sign out</button>
        </div>
      </aside>
      <main class="main">
        <div class="topbar">
          <div class="search-wrap">
            <span class="search-icon">/</span>
            <input id="global-search" placeholder="Search cards, deals, leads, accounts..." autocomplete="off" />
            <div id="search-results" class="search-results ${state.searchOpen ? 'show' : ''}">${renderSearchResults()}</div>
          </div>
          <button class="btn" type="button" data-action="refresh">Refresh</button>
        </div>
        <div id="view-root">${renderCurrentView()}</div>
        ${renderDrawer()}
      </main>
    </div>
  `;
  bindAppEvents();
}

function renderCurrentView() {
  if (state.view === 'boards') return renderBoards();
  if (state.view === 'crm') return renderCRM();
  if (state.view === 'employees') return renderEmployees();
  if (state.view === 'automations') return renderAutomations();
  return renderDashboard();
}

function employees() { return state.data.employees || []; }
function employeeById(id) { return employees().find(user => user.id === id); }
function employeeName(id) { return employeeById(id)?.name || 'Unassigned'; }
function employeeAvatar(id) { const user = employeeById(id); return user?.avatar || initials(user?.name || '?'); }
function accountById(id) { return state.data.crm.accounts.find(account => account.id === id); }
function contactById(id) { return state.data.crm.contacts.find(contact => contact.id === id); }
function dealById(id) { return state.data.crm.deals.find(deal => deal.id === id); }
function boardById(id) { return state.data.boards.find(board => board.id === id); }
function columnsForBoard(boardId) { return state.data.columns.filter(column => column.boardId === boardId).sort((a, b) => a.position - b.position); }
function cardsForBoard(boardId) { return state.data.cards.filter(card => card.boardId === boardId).sort((a, b) => a.position - b.position); }

function renderDashboard() {
  const dashboard = state.data.dashboard;
  const s = dashboard.stats;
  const maxEmployeeCards = Math.max(1, ...dashboard.cardsByEmployee.map(item => item.count));
  const maxStageValue = Math.max(1, ...dashboard.dealStages.map(item => item.value));
  return `
    <section>
      <div class="page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Live view of Sanaa Office work, CRM pipeline, employee load, and recent activity.</p>
        </div>
        <div class="actions"><span class="badge info">${escapeHtml(state.data.meta.name)} v${escapeHtml(state.data.meta.version)}</span></div>
      </div>
      <div class="grid grid-4">
        ${statCard('Open tasks', s.openCards, `${s.overdueCards} overdue`)}
        ${statCard('Active leads', s.activeLeads, 'Lead inbox')}
        ${statCard('Open deals', s.openDeals, `${money(s.weightedPipeline)} weighted`)}
        ${statCard('Won revenue', money(s.wonValue), 'Closed deals')}
      </div>
      <div class="grid grid-2" style="margin-top: 16px;">
        <div class="card-panel">
          <h2>Upcoming work</h2>
          <div class="list">
            ${dashboard.upcomingCards.length ? dashboard.upcomingCards.map(card => renderMiniCard(card)).join('') : `<div class="empty">No upcoming cards due this week.</div>`}
          </div>
        </div>
        <div class="card-panel">
          <h2>Recent activity</h2>
          <div class="list">
            ${dashboard.recentActivities.map(activity => `
              <div class="list-item activity">
                <div><strong>${escapeHtml(activity.message)}</strong><span>${shortDate(activity.createdAt)}</span></div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
      <div class="grid grid-2" style="margin-top: 16px;">
        <div class="card-panel">
          <h2>Employee workload</h2>
          <div class="bar-list">
            ${dashboard.cardsByEmployee.length ? dashboard.cardsByEmployee.map(item => `
              <div class="bar-row">
                <div class="bar-meta"><strong>${escapeHtml(item.name)}</strong><span>${item.count} open</span></div>
                <div class="progress"><span style="width: ${Math.round((item.count / maxEmployeeCards) * 100)}%"></span></div>
              </div>
            `).join('') : `<div class="empty">No active cards assigned.</div>`}
          </div>
        </div>
        <div class="card-panel">
          <h2>Pipeline by stage</h2>
          <div class="bar-list">
            ${dashboard.dealStages.map(stage => `
              <div class="bar-row">
                <div class="bar-meta"><strong>${escapeHtml(stage.stage)}</strong><span>${stage.count} deals - ${money(stage.value)}</span></div>
                <div class="progress"><span style="width: ${Math.round((stage.value / maxStageValue) * 100)}%"></span></div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </section>
  `;
}

function statCard(label, value, note) {
  return `<div class="card-panel stat-card"><div class="stat-label">${escapeHtml(label)}</div><div class="stat-value">${escapeHtml(value)}</div><div class="stat-note">${escapeHtml(note)}</div></div>`;
}

function renderMiniCard(card) {
  return `
    <button class="list-item" type="button" data-action="open-card" data-card-id="${attr(card.id)}" style="text-align:left; width:100%;">
      <div><strong>${escapeHtml(card.title)}</strong><span>${escapeHtml(employeeName(card.assigneeId))} - due ${compactDate(card.dueDate)}</span></div>
      <span class="badge ${escapeHtml(card.priority || '').toLowerCase()}">${escapeHtml(card.priority || 'Medium')}</span>
    </button>
  `;
}

function renderBoards() {
  const boards = state.data.boards;
  const selectedBoard = boardById(state.selectedBoardId) || boards[0];
  if (!selectedBoard) return `<div class="empty">No boards yet.</div>`;
  const columns = columnsForBoard(selectedBoard.id);
  const cards = cardsForBoard(selectedBoard.id);
  return `
    <section>
      <div class="page-head">
        <div>
          <h1>Work Boards</h1>
          <p>Kanban drag and drop plus table view for internal tasks and client delivery.</p>
        </div>
        <div class="actions"><span class="badge purple">${cards.length} cards</span><span class="badge info">${columns.length} columns</span></div>
      </div>
      <div class="board-toolbar">
        <select id="board-selector">
          ${boards.map(board => `<option value="${attr(board.id)}" ${board.id === selectedBoard.id ? 'selected' : ''}>${escapeHtml(board.name)}</option>`).join('')}
        </select>
        <div><strong>${escapeHtml(selectedBoard.name)}</strong><br><span style="color: var(--muted);">${escapeHtml(selectedBoard.description)}</span></div>
        <div class="view-toggle">
          <button class="btn btn-small ${state.boardView === 'kanban' ? 'active' : ''}" data-action="board-view" data-board-view="kanban" type="button">Kanban</button>
          <button class="btn btn-small ${state.boardView === 'table' ? 'active' : ''}" data-action="board-view" data-board-view="table" type="button">Table</button>
        </div>
      </div>
      ${state.boardView === 'table' ? renderBoardTable(selectedBoard, columns, cards) : renderKanban(selectedBoard, columns, cards)}
      <div class="card-panel" style="margin-top: 16px;">
        <h2>Add a card</h2>
        <form id="new-card-form" class="form-grid three">
          <input type="hidden" name="boardId" value="${attr(selectedBoard.id)}" />
          <div class="form-row"><label>Title</label><input name="title" placeholder="Task name" required /></div>
          <div class="form-row"><label>Column</label><select name="columnId">${columns.map(column => `<option value="${attr(column.id)}">${escapeHtml(column.name)}</option>`).join('')}</select></div>
          <div class="form-row"><label>Assignee</label><select name="assigneeId">${employees().map(user => `<option value="${attr(user.id)}">${escapeHtml(user.name)}</option>`).join('')}</select></div>
          <div class="form-row"><label>Priority</label><select name="priority">${priorities.map(priority => `<option>${priority}</option>`).join('')}</select></div>
          <div class="form-row"><label>Due date</label><input type="date" name="dueDate" /></div>
          <div class="form-row"><label>Estimate hours</label><input type="number" name="estimateHours" min="0" step="0.5" value="1" /></div>
          <div class="form-row" style="grid-column: 1 / -1;"><label>Description</label><textarea name="description" placeholder="What needs to happen?"></textarea></div>
          <button class="btn btn-primary" type="submit">Create card</button>
        </form>
      </div>
    </section>
  `;
}

function renderKanban(board, columns, cards) {
  return `
    <div class="kanban" data-board-id="${attr(board.id)}">
      ${columns.map(column => {
        const columnCards = cards.filter(card => card.columnId === column.id);
        return `
          <div class="kanban-column">
            <div class="column-head"><strong><span class="color-dot" style="background:${attr(column.color)}"></span>${escapeHtml(column.name)}</strong><span class="badge">${columnCards.length}</span></div>
            <div class="dropzone" data-column-id="${attr(column.id)}">
              ${columnCards.length ? columnCards.map(renderTaskCard).join('') : `<div class="empty">Drop cards here</div>`}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderTaskCard(card) {
  const assignee = employeeById(card.assigneeId);
  const priorityClass = String(card.priority || 'Medium').toLowerCase();
  return `
    <article class="task-card" draggable="true" data-card-id="${attr(card.id)}">
      <button class="btn btn-ghost" type="button" data-action="open-card" data-card-id="${attr(card.id)}" style="padding:0; justify-content:flex-start; text-align:left;">
        <div class="task-title">${escapeHtml(card.title)}</div>
      </button>
      ${card.description ? `<div class="task-desc">${escapeHtml(card.description).slice(0, 150)}</div>` : ''}
      <div class="task-meta">
        <span class="badge ${priorityClass}">${escapeHtml(card.priority)}</span>
        <span class="badge">Due ${compactDate(card.dueDate)}</span>
        ${(card.tags || []).slice(0, 3).map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('')}
      </div>
      <div class="progress"><span style="width:${Math.max(0, Math.min(100, Number(card.progress || 0)))}%"></span></div>
      <div class="assignee"><span class="avatar">${escapeHtml(assignee?.avatar || initials(assignee?.name || '?'))}</span>${escapeHtml(assignee?.name || 'Unassigned')}</div>
    </article>
  `;
}

function renderBoardTable(board, columns, cards) {
  const columnMap = Object.fromEntries(columns.map(column => [column.id, column.name]));
  return `
    <div class="table-wrap">
      <table>
        <thead><tr><th>Task</th><th>Status</th><th>Assignee</th><th>Priority</th><th>Due</th><th>Progress</th><th>Deal link</th></tr></thead>
        <tbody>
          ${cards.map(card => `
            <tr>
              <td><button class="btn btn-ghost" type="button" data-action="open-card" data-card-id="${attr(card.id)}" style="padding:0; text-align:left;"><strong>${escapeHtml(card.title)}</strong></button><br><span style="color:var(--muted);">${escapeHtml(card.description || '')}</span></td>
              <td>${escapeHtml(columnMap[card.columnId] || card.status)}</td>
              <td>${escapeHtml(employeeName(card.assigneeId))}</td>
              <td><span class="badge ${escapeHtml(card.priority || '').toLowerCase()}">${escapeHtml(card.priority)}</span></td>
              <td>${shortDate(card.dueDate)}</td>
              <td><div class="progress"><span style="width:${Number(card.progress || 0)}%"></span></div>${Number(card.progress || 0)}%</td>
              <td>${card.crmDealId ? escapeHtml(dealById(card.crmDealId)?.name || card.crmDealId) : '-'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderCRM() {
  const crm = state.data.crm;
  return `
    <section>
      <div class="page-head">
        <div>
          <h1>CRM Pipeline</h1>
          <p>Track leads, contacts, accounts, deal stages, values, ownership, and client activity.</p>
        </div>
        <div class="actions"><span class="badge info">${crm.leads.length} leads</span><span class="badge purple">${crm.deals.length} deals</span></div>
      </div>
      <div class="pipeline">
        ${dealStages.map(stage => {
          const deals = crm.deals.filter(deal => deal.stage === stage);
          const stageValue = deals.reduce((sum, deal) => sum + Number(deal.value || 0), 0);
          return `
            <div class="stage-column">
              <div class="column-head"><strong>${escapeHtml(stage)}</strong><span class="badge">${money(stageValue)}</span></div>
              ${deals.length ? deals.map(renderDealCard).join('') : `<div class="empty">No deals</div>`}
            </div>
          `;
        }).join('')}
      </div>
      <div class="split-panel" style="margin-top: 16px;">
        <div class="card-panel">
          <h2>Leads</h2>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Company</th><th>Contact</th><th>Stage</th><th>Score</th><th>Owner</th><th>Next step</th><th></th></tr></thead>
              <tbody>
                ${crm.leads.map(lead => `
                  <tr>
                    <td><strong>${escapeHtml(lead.company)}</strong><br><span style="color:var(--muted);">${escapeHtml(lead.source)}</span></td>
                    <td>${escapeHtml(lead.contactName)}<br><span style="color:var(--muted);">${escapeHtml(lead.email)}</span></td>
                    <td><span class="badge ${lead.stage === 'Converted' ? 'success' : 'info'}">${escapeHtml(lead.stage)}</span></td>
                    <td>${escapeHtml(lead.score)}</td>
                    <td>${escapeHtml(employeeName(lead.ownerId))}</td>
                    <td>${escapeHtml(lead.nextStep || '-')}</td>
                    <td>${lead.stage !== 'Converted' ? `<button class="btn btn-small" data-action="convert-lead" data-lead-id="${attr(lead.id)}" type="button">Convert</button>` : ''}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div class="grid">
          <div class="card-panel">
            <h2>Add lead</h2>
            <form id="new-lead-form" class="form-grid">
              <div class="form-row"><label>Company</label><input name="company" required /></div>
              <div class="form-row"><label>Contact name</label><input name="contactName" required /></div>
              <div class="form-row"><label>Email</label><input type="email" name="email" /></div>
              <div class="form-row"><label>Phone</label><input name="phone" /></div>
              <div class="form-row"><label>Source</label><input name="source" value="Manual" /></div>
              <div class="form-row"><label>Owner</label><select name="ownerId">${employees().map(user => `<option value="${attr(user.id)}">${escapeHtml(user.name)}</option>`).join('')}</select></div>
              <button class="btn btn-primary" type="submit">Create lead</button>
            </form>
          </div>
          <div class="card-panel">
            <h2>Add deal</h2>
            <form id="new-deal-form" class="form-grid">
              <div class="form-row"><label>Deal name</label><input name="name" required /></div>
              <div class="form-row"><label>Account</label><select name="accountId"><option value="">No account</option>${crm.accounts.map(account => `<option value="${attr(account.id)}">${escapeHtml(account.name)}</option>`).join('')}</select></div>
              <div class="form-row"><label>Value</label><input type="number" name="value" min="0" value="0" /></div>
              <div class="form-row"><label>Stage</label><select name="stage">${dealStages.map(stage => `<option>${stage}</option>`).join('')}</select></div>
              <div class="form-row"><label>Close date</label><input type="date" name="closeDate" /></div>
              <button class="btn btn-primary" type="submit">Create deal</button>
            </form>
          </div>
        </div>
      </div>
      <div class="grid grid-2" style="margin-top: 16px;">
        <div class="card-panel">
          <h2>Accounts</h2>
          <div class="list">${crm.accounts.map(account => `<div class="list-item"><div><strong>${escapeHtml(account.name)}</strong><span>${escapeHtml(account.industry || 'No industry')} - owner ${escapeHtml(employeeName(account.ownerId))}</span></div><span class="badge success">${escapeHtml(account.status)}</span></div>`).join('')}</div>
        </div>
        <div class="card-panel">
          <h2>Contacts</h2>
          <div class="list">${crm.contacts.map(contact => `<div class="list-item"><div><strong>${escapeHtml(contact.name)}</strong><span>${escapeHtml(accountById(contact.accountId)?.name || 'No account')} - ${escapeHtml(contact.email || contact.phone || '')}</span></div><span class="badge">${escapeHtml(contact.role || 'Contact')}</span></div>`).join('')}</div>
        </div>
      </div>
    </section>
  `;
}

function renderDealCard(deal) {
  const account = accountById(deal.accountId);
  return `
    <article class="deal-card">
      <strong>${escapeHtml(deal.name)}</strong>
      <div class="deal-value">${money(deal.value)}</div>
      <span style="color:var(--muted);">${escapeHtml(account?.name || 'No account')} - ${escapeHtml(employeeName(deal.ownerId))}</span>
      <div class="progress"><span style="width:${Math.max(0, Math.min(100, Number(deal.probability || 0)))}%"></span></div>
      <div class="form-row">
        <label>Stage</label>
        <select data-deal-stage="${attr(deal.id)}">
          ${dealStages.map(stage => `<option ${deal.stage === stage ? 'selected' : ''}>${stage}</option>`).join('')}
        </select>
      </div>
      <span class="badge ${deal.status === 'Won' ? 'success' : deal.status === 'Lost' ? 'high' : 'info'}">${escapeHtml(deal.status)}</span>
    </article>
  `;
}

function renderEmployees() {
  const isManager = ['admin', 'manager'].includes(state.data.user.role);
  return `
    <section>
      <div class="page-head">
        <div>
          <h1>Employees</h1>
          <p>Manage Sanaa Office roles, departments, contact information, and task ownership.</p>
        </div>
        <div class="actions"><span class="badge info">${employees().length} employees</span></div>
      </div>
      <div class="split-panel">
        <div class="card-panel">
          <h2>Directory</h2>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>Department</th><th>Role</th><th>Phone</th><th>Open tasks</th></tr></thead>
              <tbody>
                ${employees().map(user => {
                  const count = state.data.cards.filter(card => card.assigneeId === user.id && String(card.status).toLowerCase() !== 'done').length;
                  return `<tr><td><div class="user-chip" style="margin:0;"><span class="avatar">${escapeHtml(user.avatar || initials(user.name))}</span><div><strong>${escapeHtml(user.name)}</strong><span>${escapeHtml(user.email)}</span></div></div></td><td>${escapeHtml(user.department)}</td><td><span class="badge">${escapeHtml(user.role)}</span></td><td>${escapeHtml(user.phone || '-')}</td><td>${count}</td></tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div class="card-panel">
          <h2>Add employee</h2>
          ${isManager ? `
            <form id="new-employee-form" class="form-grid">
              <div class="form-row"><label>Name</label><input name="name" required /></div>
              <div class="form-row"><label>Email</label><input type="email" name="email" required /></div>
              <div class="form-row"><label>Title</label><input name="title" /></div>
              <div class="form-row"><label>Department</label><input name="department" /></div>
              <div class="form-row"><label>Role</label><select name="role"><option>staff</option><option>manager</option><option>admin</option></select></div>
              <div class="form-row"><label>Temporary password</label><input name="password" value="Sanaa@2026" /></div>
              <button class="btn btn-primary" type="submit">Create employee</button>
            </form>
          ` : `<div class="empty">Only managers and admins can add employees.</div>`}
        </div>
      </div>
    </section>
  `;
}

function renderAutomations() {
  const canEdit = ['admin', 'manager'].includes(state.data.user.role);
  return `
    <section>
      <div class="page-head">
        <div>
          <h1>Automations</h1>
          <p>Simple workflow rules that keep cards and deals updated automatically.</p>
        </div>
        <div class="actions"><span class="badge purple">${state.data.automations.filter(a => a.enabled).length} enabled</span></div>
      </div>
      <div class="grid grid-2">
        ${state.data.automations.map(automation => `
          <div class="card-panel">
            <div class="switch-row">
              <div>
                <h2>${escapeHtml(automation.name)}</h2>
                <p><strong>Trigger:</strong> ${escapeHtml(automation.trigger)}<br><strong>Action:</strong> ${escapeHtml(automation.action)}</p>
              </div>
              <label class="switch" title="Toggle automation">
                <input type="checkbox" data-automation-toggle="${attr(automation.id)}" ${automation.enabled ? 'checked' : ''} ${canEdit ? '' : 'disabled'} />
                <span class="slider"></span>
              </label>
            </div>
          </div>
        `).join('')}
      </div>
      ${canEdit ? '' : `<div class="empty" style="margin-top:16px;">Only managers and admins can change automation settings.</div>`}
    </section>
  `;
}

function renderSearchResults() {
  if (!state.searchOpen || !state.searchResults.length) return '';
  return state.searchResults.map(result => `
    <div class="search-result">
      <strong>${escapeHtml(result.title)}</strong>
      <span>${escapeHtml(result.type)} - ${escapeHtml(result.subtitle)}</span>
    </div>
  `).join('');
}

function renderDrawer() {
  if (!state.selectedCardId || !state.data) return '';
  const card = state.data.cards.find(item => item.id === state.selectedCardId);
  if (!card) return '';
  const board = boardById(card.boardId);
  const columns = columnsForBoard(card.boardId);
  return `
    <div class="drawer-backdrop" data-action="close-drawer">
      <aside class="drawer" onclick="event.stopPropagation()">
        <div class="drawer-head">
          <div>
            <h2>${escapeHtml(card.title)}</h2>
            <p>${escapeHtml(board?.name || 'Board')} - ${escapeHtml(card.status)}</p>
          </div>
          <button class="btn" type="button" data-action="close-drawer">Close</button>
        </div>
        <form id="card-edit-form" class="form-grid two">
          <div class="form-row" style="grid-column:1 / -1;"><label>Title</label><input name="title" value="${attr(card.title)}" required /></div>
          <div class="form-row" style="grid-column:1 / -1;"><label>Description</label><textarea name="description">${escapeHtml(card.description || '')}</textarea></div>
          <div class="form-row"><label>Column</label><select name="columnId">${columns.map(column => `<option value="${attr(column.id)}" ${column.id === card.columnId ? 'selected' : ''}>${escapeHtml(column.name)}</option>`).join('')}</select></div>
          <div class="form-row"><label>Assignee</label><select name="assigneeId">${employees().map(user => `<option value="${attr(user.id)}" ${user.id === card.assigneeId ? 'selected' : ''}>${escapeHtml(user.name)}</option>`).join('')}</select></div>
          <div class="form-row"><label>Priority</label><select name="priority">${priorities.map(priority => `<option ${card.priority === priority ? 'selected' : ''}>${priority}</option>`).join('')}</select></div>
          <div class="form-row"><label>Due date</label><input type="date" name="dueDate" value="${attr(card.dueDate || '')}" /></div>
          <div class="form-row"><label>Estimate hours</label><input type="number" name="estimateHours" step="0.5" min="0" value="${attr(card.estimateHours || 0)}" /></div>
          <div class="form-row"><label>Progress</label><input type="number" name="progress" min="0" max="100" value="${attr(card.progress || 0)}" /></div>
          <div class="form-row" style="grid-column:1 / -1;"><label>Tags, comma separated</label><input name="tags" value="${attr((card.tags || []).join(', '))}" /></div>
          <button class="btn btn-primary" type="submit">Save card</button>
          <button class="btn btn-danger" type="button" data-action="delete-card" data-card-id="${attr(card.id)}">Delete</button>
        </form>
        <div class="card-panel" style="margin-top: 16px;">
          <h2>Comments</h2>
          <form id="card-comment-form" class="form-grid">
            <textarea name="body" placeholder="Add an update for the team..."></textarea>
            <button class="btn" type="submit">Add comment</button>
          </form>
          <div class="comments">
            ${state.selectedCardComments.length ? state.selectedCardComments.map(comment => `
              <div class="comment"><strong>${escapeHtml(employeeName(comment.userId))}</strong><small>${shortDate(comment.createdAt)}</small><p>${escapeHtml(comment.body)}</p></div>
            `).join('') : `<div class="empty">No comments yet.</div>`}
          </div>
        </div>
      </aside>
    </div>
  `;
}

function bindAppEvents() {
  document.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', handleActionClick);
  });

  document.querySelectorAll('.task-card[draggable="true"]').forEach(card => {
    card.addEventListener('dragstart', event => {
      state.dragCardId = card.dataset.cardId;
      card.classList.add('dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', state.dragCardId);
    });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
  });

  document.querySelectorAll('.dropzone').forEach(zone => {
    zone.addEventListener('dragover', event => {
      event.preventDefault();
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', async event => {
      event.preventDefault();
      zone.classList.remove('drag-over');
      const cardId = event.dataTransfer.getData('text/plain') || state.dragCardId;
      if (!cardId) return;
      await moveCard(cardId, zone.dataset.columnId);
    });
  });

  const boardSelector = document.getElementById('board-selector');
  if (boardSelector) {
    boardSelector.addEventListener('change', event => {
      state.selectedBoardId = event.target.value;
      localStorage.setItem('sanaa_board_id', state.selectedBoardId);
      renderApp();
    });
  }

  const searchInput = document.getElementById('global-search');
  if (searchInput) {
    let timer;
    searchInput.addEventListener('input', event => {
      clearTimeout(timer);
      const query = event.target.value.trim();
      timer = setTimeout(async () => {
        if (!query) {
          state.searchResults = [];
          state.searchOpen = false;
          renderSearchBoxOnly();
          return;
        }
        try {
          const payload = await api(`/api/search?q=${encodeURIComponent(query)}`);
          state.searchResults = payload.results;
          state.searchOpen = true;
          renderSearchBoxOnly();
          document.getElementById('global-search')?.focus();
        } catch (err) {
          toast(err.message);
        }
      }, 220);
    });
  }

  const loginForm = document.getElementById('login-form');
  if (loginForm) loginForm.addEventListener('submit', () => {});

  const newCardForm = document.getElementById('new-card-form');
  if (newCardForm) newCardForm.addEventListener('submit', createCard);

  const cardEditForm = document.getElementById('card-edit-form');
  if (cardEditForm) cardEditForm.addEventListener('submit', updateCard);

  const cardCommentForm = document.getElementById('card-comment-form');
  if (cardCommentForm) cardCommentForm.addEventListener('submit', addCardComment);

  const leadForm = document.getElementById('new-lead-form');
  if (leadForm) leadForm.addEventListener('submit', createLead);

  const dealForm = document.getElementById('new-deal-form');
  if (dealForm) dealForm.addEventListener('submit', createDeal);

  const employeeForm = document.getElementById('new-employee-form');
  if (employeeForm) employeeForm.addEventListener('submit', createEmployee);

  document.querySelectorAll('[data-deal-stage]').forEach(select => {
    select.addEventListener('change', async event => {
      const dealId = event.target.dataset.dealStage;
      await updateDealStage(dealId, event.target.value);
    });
  });

  document.querySelectorAll('[data-automation-toggle]').forEach(toggle => {
    toggle.addEventListener('change', async event => {
      const automationId = event.target.dataset.automationToggle;
      await toggleAutomation(automationId, event.target.checked);
    });
  });
}

function renderSearchBoxOnly() {
  const results = document.getElementById('search-results');
  if (!results) return;
  results.className = `search-results ${state.searchOpen ? 'show' : ''}`;
  results.innerHTML = renderSearchResults();
}

async function handleActionClick(event) {
  const actionEl = event.currentTarget;
  const action = actionEl.dataset.action;
  if (action === 'nav') {
    state.view = actionEl.dataset.view;
    localStorage.setItem('sanaa_view', state.view);
    state.selectedCardId = '';
    renderApp();
  }
  if (action === 'logout') logout(true);
  if (action === 'refresh') await refresh();
  if (action === 'board-view') {
    state.boardView = actionEl.dataset.boardView;
    localStorage.setItem('sanaa_board_view', state.boardView);
    renderApp();
  }
  if (action === 'open-card') {
    await openCard(actionEl.dataset.cardId);
  }
  if (action === 'close-drawer') {
    state.selectedCardId = '';
    state.selectedCardComments = [];
    renderApp();
  }
  if (action === 'delete-card') {
    await deleteCard(actionEl.dataset.cardId);
  }
  if (action === 'convert-lead') {
    await convertLead(actionEl.dataset.leadId);
  }
}

async function refresh() {
  try {
    state.data = await api('/api/bootstrap');
    renderApp();
    toast('Workspace refreshed.');
  } catch (err) {
    toast(err.message);
  }
}

async function logout(callApi) {
  try {
    if (callApi && state.token) await api('/api/auth/logout', { method: 'POST', body: '{}' });
  } catch (err) {
    console.warn(err);
  }
  state.token = '';
  state.data = null;
  localStorage.removeItem('sanaa_token');
  renderLogin();
}

async function createCard(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target).entries());
  data.estimateHours = Number(data.estimateHours || 0);
  try {
    await api('/api/cards', { method: 'POST', body: JSON.stringify(data) });
    await refresh();
    toast('Card created.');
  } catch (err) {
    toast(err.message);
  }
}

async function moveCard(cardId, columnId) {
  try {
    const payload = await api(`/api/cards/${encodeURIComponent(cardId)}/move`, { method: 'POST', body: JSON.stringify({ columnId }) });
    const index = state.data.cards.findIndex(card => card.id === cardId);
    if (index >= 0) state.data.cards[index] = payload.card;
    await refresh();
    toast('Card moved.');
  } catch (err) {
    toast(err.message);
  }
}

async function openCard(cardId) {
  try {
    state.selectedCardId = cardId;
    const payload = await api(`/api/cards/${encodeURIComponent(cardId)}/comments`);
    state.selectedCardComments = payload.comments;
    renderApp();
  } catch (err) {
    toast(err.message);
  }
}

async function updateCard(event) {
  event.preventDefault();
  const card = state.data.cards.find(item => item.id === state.selectedCardId);
  if (!card) return;
  const data = Object.fromEntries(new FormData(event.target).entries());
  const columnChanged = data.columnId && data.columnId !== card.columnId;
  const columnId = data.columnId;
  delete data.columnId;
  data.tags = String(data.tags || '').split(',').map(tag => tag.trim()).filter(Boolean);
  data.estimateHours = Number(data.estimateHours || 0);
  data.progress = Number(data.progress || 0);
  try {
    await api(`/api/cards/${encodeURIComponent(card.id)}`, { method: 'PATCH', body: JSON.stringify(data) });
    if (columnChanged) {
      await api(`/api/cards/${encodeURIComponent(card.id)}/move`, { method: 'POST', body: JSON.stringify({ columnId }) });
    }
    state.selectedCardId = '';
    state.selectedCardComments = [];
    await refresh();
    toast('Card saved.');
  } catch (err) {
    toast(err.message);
  }
}

async function deleteCard(cardId) {
  const ok = confirm('Delete this card?');
  if (!ok) return;
  try {
    await api(`/api/cards/${encodeURIComponent(cardId)}`, { method: 'DELETE' });
    state.selectedCardId = '';
    state.selectedCardComments = [];
    await refresh();
    toast('Card deleted.');
  } catch (err) {
    toast(err.message);
  }
}

async function addCardComment(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target).entries());
  if (!data.body.trim()) return;
  try {
    await api(`/api/cards/${encodeURIComponent(state.selectedCardId)}/comments`, { method: 'POST', body: JSON.stringify(data) });
    const payload = await api(`/api/cards/${encodeURIComponent(state.selectedCardId)}/comments`);
    state.selectedCardComments = payload.comments;
    renderApp();
    toast('Comment added.');
  } catch (err) {
    toast(err.message);
  }
}

async function createLead(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target).entries());
  try {
    await api('/api/crm/leads', { method: 'POST', body: JSON.stringify(data) });
    await refresh();
    toast('Lead created.');
  } catch (err) {
    toast(err.message);
  }
}

async function createDeal(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target).entries());
  data.value = Number(data.value || 0);
  try {
    await api('/api/crm/deals', { method: 'POST', body: JSON.stringify(data) });
    await refresh();
    toast('Deal created.');
  } catch (err) {
    toast(err.message);
  }
}

async function createEmployee(event) {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target).entries());
  try {
    await api('/api/employees', { method: 'POST', body: JSON.stringify(data) });
    await refresh();
    toast('Employee created and added to boards.');
  } catch (err) {
    toast(err.message);
  }
}

async function updateDealStage(dealId, stage) {
  try {
    await api(`/api/crm/deals/${encodeURIComponent(dealId)}`, { method: 'PATCH', body: JSON.stringify({ stage }) });
    await refresh();
    toast('Deal stage updated.');
  } catch (err) {
    toast(err.message);
  }
}

async function toggleAutomation(automationId, enabled) {
  try {
    await api(`/api/automations/${encodeURIComponent(automationId)}`, { method: 'PATCH', body: JSON.stringify({ enabled }) });
    await refresh();
    toast(enabled ? 'Automation enabled.' : 'Automation disabled.');
  } catch (err) {
    toast(err.message);
  }
}

async function convertLead(leadId) {
  const lead = state.data.crm.leads.find(item => item.id === leadId);
  if (!lead) return;
  const valueInput = prompt(`Deal value for ${lead.company}?`, '5000');
  if (valueInput === null) return;
  const value = Number(valueInput || 0);
  try {
    await api(`/api/crm/leads/${encodeURIComponent(leadId)}/convert`, {
      method: 'POST',
      body: JSON.stringify({ value, dealName: `${lead.company} CRM opportunity`, stage: 'Qualified' })
    });
    await refresh();
    toast('Lead converted to account, contact, and deal.');
  } catch (err) {
    toast(err.message);
  }
}

bootstrap();
