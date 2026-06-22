// ── PIN ─────────────────────────────────────────────────
const PIN = "210403";
const pinInputs = document.querySelectorAll(".pin-input");

pinInputs.forEach((input, i) => {
  input.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
    if (e.target.value && i < pinInputs.length - 1) pinInputs[i + 1].focus();
    checkPin();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Backspace" && !input.value && i > 0) pinInputs[i - 1].focus();
  });
  input.addEventListener("paste", (e) => {
    const paste = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    paste.split("").forEach((char, j) => { if (pinInputs[j]) pinInputs[j].value = char; });
    checkPin();
    e.preventDefault();
  });
});

function checkPin() {
  const entered = Array.from(pinInputs).map(i => i.value).join("");
  if (entered.length < 6) return;
  if (entered === PIN) {
    document.getElementById("loginScreen").style.display = "none";
    const app = document.getElementById("app");
    app.style.display = "flex";
    app.style.width = "100%";
    init();
  } else {
    pinInputs.forEach(i => { i.value = ""; i.classList.add("error"); });
    document.getElementById("pinError").textContent = "Wrong code.";
    setTimeout(() => { pinInputs.forEach(i => i.classList.remove("error")); pinInputs[0].focus(); }, 600);
  }
}
pinInputs[0].focus();

// ── STATE ────────────────────────────────────────────────
let clients = [];
let notes = [];
let activity = [];

function save() {
  localStorage.setItem("kz_crm_clients", JSON.stringify(clients));
  localStorage.setItem("kz_crm_notes", JSON.stringify(notes));
  localStorage.setItem("kz_crm_activity", JSON.stringify(activity));
}

function load() {
  clients = JSON.parse(localStorage.getItem("kz_crm_clients") || "[]");
  notes = JSON.parse(localStorage.getItem("kz_crm_notes") || "[]");
  activity = JSON.parse(localStorage.getItem("kz_crm_activity") || "[]");
}

// ── NAV ──────────────────────────────────────────────────
document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`view-${btn.dataset.view}`).classList.add("active");
    if (btn.dataset.view === "dashboard") renderDashboard();
    if (btn.dataset.view === "pipeline") renderPipeline();
    if (btn.dataset.view === "clients") renderClients();
    if (btn.dataset.view === "notes") renderNotes();
  });
});

// ── INIT ─────────────────────────────────────────────────
function init() {
  load();
  document.getElementById("dashDate").textContent = new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  renderDashboard();
}

// ── DASHBOARD ────────────────────────────────────────────
const STAGES = ["Lead", "Contacted", "Proposal Sent", "Onboarded", "Completed"];
const STAGE_COLORS = {
  "Lead": "#3b82f6",
  "Contacted": "#eab308",
  "Proposal Sent": "#a855f7",
  "Onboarded": "#22c55e",
  "Completed": "#555"
};

function renderDashboard() {
  // Stats
  const total = clients.length;
  const pipeline = clients.filter(c => !["Completed"].includes(c.stage));
  const pipelineValue = pipeline.reduce((s, c) => s + (parseFloat(c.value) || 0), 0);
  const totalRevenue = clients.filter(c => c.stage === "Completed").reduce((s, c) => s + (parseFloat(c.value) || 0), 0);

  const now = new Date();
  const thisMonth = clients.filter(c => {
    const d = new Date(c.createdAt);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  document.getElementById("statGrid").innerHTML = `
    <div class="stat-card stat-green">
      <div class="stat-label">Total Clients</div>
      <div class="stat-value">${total}</div>
      <div class="stat-sub">All time</div>
    </div>
    <div class="stat-card stat-blue">
      <div class="stat-label">Pipeline Value</div>
      <div class="stat-value">₹${formatNum(pipelineValue)}</div>
      <div class="stat-sub">${pipeline.length} active deals</div>
    </div>
    <div class="stat-card stat-purple">
      <div class="stat-label">Revenue Closed</div>
      <div class="stat-value">₹${formatNum(totalRevenue)}</div>
      <div class="stat-sub">Completed deals</div>
    </div>
    <div class="stat-card stat-yellow">
      <div class="stat-label">This Month</div>
      <div class="stat-value">${thisMonth}</div>
      <div class="stat-sub">New clients added</div>
    </div>
  `;

  // Stage chart
  const maxCount = Math.max(...STAGES.map(s => clients.filter(c => c.stage === s).length), 1);
  document.getElementById("stageChart").innerHTML = STAGES.map(stage => {
    const count = clients.filter(c => c.stage === stage).length;
    const pct = Math.round((count / maxCount) * 100);
    return `
      <div class="stage-bar-row">
        <div class="stage-bar-label">${stage}</div>
        <div class="stage-bar-track">
          <div class="stage-bar-fill" style="width:${pct}%;background:${STAGE_COLORS[stage]}"></div>
        </div>
        <div class="stage-bar-count">${count}</div>
      </div>`;
  }).join("");

  // Monthly chart
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const count = clients.filter(c => {
      const cd = new Date(c.createdAt);
      return cd.getMonth() === d.getMonth() && cd.getFullYear() === d.getFullYear();
    }).length;
    months.push({ label: d.toLocaleDateString("en-IN", { month: "short" }), count, current: i === 0 });
  }
  const maxM = Math.max(...months.map(m => m.count), 1);
  document.getElementById("monthlyChart").innerHTML = `
    <div class="monthly-chart">
      ${months.map(m => `
        <div class="monthly-col">
          <div class="monthly-bar ${m.current ? "current" : ""}" style="height:${Math.max(4, Math.round((m.count / maxM) * 90))}px"></div>
          <div class="monthly-month">${m.label}</div>
        </div>`).join("")}
    </div>`;

  // Recent activity
  const recent = [...activity].slice(0, 8);
  document.getElementById("recentActivity").innerHTML = recent.length
    ? recent.map(a => `
      <div class="activity-item">
        <div class="activity-dot"></div>
        <div class="activity-text">${a.text}</div>
        <div class="activity-time">${timeAgo(a.time)}</div>
      </div>`).join("")
    : `<p style="color:var(--text3);font-size:13px;padding:16px 0;">No activity yet.</p>`;
}

// ── PIPELINE ─────────────────────────────────────────────
let dragId = null;

function renderPipeline() {
  const board = document.getElementById("pipelineBoard");
  board.innerHTML = STAGES.map(stage => {
    const stageClients = clients.filter(c => c.stage === stage);
    return `
      <div class="pipeline-col" data-stage="${stage}" ondragover="onDragOver(event)" ondrop="onDrop(event,\'${stage}\')" ondragleave="onDragLeave(event)">
        <div class="pipeline-col-header">
          <div class="pipeline-col-title" style="color:${STAGE_COLORS[stage]}">${stage}</div>
          <div class="pipeline-col-count">${stageClients.length}</div>
        </div>
        ${stageClients.map(c => `
          <div class="pipeline-card" draggable="true" data-id="${c.id}"
            ondragstart="onDragStart(event,${c.id})"
            ondragend="onDragEnd(event)"
            onclick="openDetailModal(${c.id})">
            <div class="pipeline-card-name">${escHtml(c.name)}</div>
            <div class="pipeline-card-company">${escHtml(c.company || "—")}</div>
            <div class="pipeline-card-bottom">
              <div class="pipeline-card-value">${c.value ? "₹" + formatNum(c.value) : ""}</div>
              <div class="pipeline-card-program">${escHtml(c.program || "")}</div>
            </div>
          </div>`).join("")}
      </div>`;
  }).join("");
}

function onDragStart(e, id) {
  dragId = id;
  setTimeout(() => e.target.classList.add("dragging"), 0);
}

function onDragEnd(e) { e.target.classList.remove("dragging"); }

function onDragOver(e) {
  e.preventDefault();
  e.currentTarget.classList.add("drag-over");
}

function onDragLeave(e) { e.currentTarget.classList.remove("drag-over"); }

function onDrop(e, stage) {
  e.preventDefault();
  e.currentTarget.classList.remove("drag-over");
  if (dragId === null) return;
  const client = clients.find(c => c.id === dragId);
  if (client && client.stage !== stage) {
    const old = client.stage;
    client.stage = stage;
    logActivity(`<strong>${escHtml(client.name)}</strong> moved from ${old} → <strong>${stage}</strong>`);
    save();
    renderPipeline();
    renderDashboard();
  }
  dragId = null;
}

// ── CLIENTS ──────────────────────────────────────────────
function renderClients() {
  const q = (document.getElementById("clientSearch")?.value || "").toLowerCase();
  const sf = document.getElementById("stageFilter")?.value || "";
  let filtered = clients.filter(c =>
    (c.name + (c.company || "") + (c.email || "")).toLowerCase().includes(q) &&
    (!sf || c.stage === sf)
  );

  const table = document.getElementById("clientsTable");
  const empty = document.getElementById("noClients");

  if (!filtered.length) {
    table.innerHTML = "";
    empty.style.display = "flex";
    return;
  }
  empty.style.display = "none";

  table.innerHTML = `
    <table class="clients-table">
      <thead>
        <tr>
          <th>Client</th>
          <th>Email</th>
          <th>Phone</th>
          <th>Stage</th>
          <th>Value</th>
          <th>Program</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        ${filtered.map(c => `
          <tr onclick="openDetailModal(${c.id})">
            <td>
              <div style="display:flex;align-items:center;">
                <div class="client-avatar-sm">${initials(c.name)}</div>
                <div>
                  <div style="font-weight:600;">${escHtml(c.name)}</div>
                  <div style="font-size:11px;color:var(--text3);">${escHtml(c.company || "")}</div>
                </div>
              </div>
            </td>
            <td style="color:var(--text2)">${escHtml(c.email || "—")}</td>
            <td style="color:var(--text2)">${escHtml(c.phone || "—")}</td>
            <td><span class="stage-pill stage-${c.stage.split(" ")[0]}">${c.stage}</span></td>
            <td style="color:var(--green);font-weight:600">${c.value ? "₹" + formatNum(c.value) : "—"}</td>
            <td style="color:var(--text2);font-size:12px">${escHtml(c.program || "—")}</td>
            <td onclick="event.stopPropagation()">
              <div class="tbl-actions">
                <button class="tbl-btn" onclick="openEditClientModal(${c.id})">Edit</button>
                <button class="tbl-btn del" onclick="deleteClient(${c.id})">Delete</button>
              </div>
            </td>
          </tr>`).join("")}
      </tbody>
    </table>`;
}

// ── CLIENT MODAL ─────────────────────────────────────────
function openAddClientModal() {
  document.getElementById("clientModalTitle").textContent = "Add Client";
  document.getElementById("cEditId").value = "";
  ["cName","cCompany","cEmail","cPhone","cCity","cProgram","cValue","cSource","cNotes"].forEach(id => document.getElementById(id).value = "");
  document.getElementById("cStage").value = "Lead";
  document.getElementById("clientModal").classList.add("open");
  setTimeout(() => document.getElementById("cName").focus(), 100);
}

function openEditClientModal(id) {
  const c = clients.find(x => x.id === id);
  if (!c) return;
  document.getElementById("clientModalTitle").textContent = "Edit Client";
  document.getElementById("cEditId").value = id;
  document.getElementById("cName").value = c.name || "";
  document.getElementById("cCompany").value = c.company || "";
  document.getElementById("cEmail").value = c.email || "";
  document.getElementById("cPhone").value = c.phone || "";
  document.getElementById("cCity").value = c.city || "";
  document.getElementById("cProgram").value = c.program || "";
  document.getElementById("cStage").value = c.stage || "Lead";
  document.getElementById("cValue").value = c.value || "";
  document.getElementById("cSource").value = c.source || "";
  document.getElementById("cNotes").value = c.notes || "";
  document.getElementById("clientModal").classList.add("open");
}

function closeClientModal() { document.getElementById("clientModal").classList.remove("open"); }

function confirmSaveClient() {
  const name = document.getElementById("cName").value.trim();
  const email = document.getElementById("cEmail").value.trim();
  if (!name) { alert("Name is required."); return; }

  const editId = document.getElementById("cEditId").value;
  const data = {
    id: editId ? parseInt(editId) : Date.now(),
    name,
    company: document.getElementById("cCompany").value.trim(),
    email,
    phone: document.getElementById("cPhone").value.trim(),
    city: document.getElementById("cCity").value.trim(),
    program: document.getElementById("cProgram").value.trim(),
    stage: document.getElementById("cStage").value,
    value: document.getElementById("cValue").value.trim(),
    source: document.getElementById("cSource").value.trim(),
    notes: document.getElementById("cNotes").value.trim(),
    createdAt: editId ? (clients.find(c => c.id === parseInt(editId))?.createdAt || new Date().toISOString()) : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  if (editId) {
    clients = clients.map(c => c.id === parseInt(editId) ? data : c);
    logActivity(`<strong>${escHtml(name)}</strong> updated`);
  } else {
    clients.push(data);
    logActivity(`<strong>${escHtml(name)}</strong> added as <strong>${data.stage}</strong>${data.program ? " — " + escHtml(data.program) : ""}`);
  }

  save();
  closeClientModal();
  renderClients();
  renderPipeline();
  renderDashboard();
}

function deleteClient(id) {
  const c = clients.find(x => x.id === id);
  if (!confirm(`Delete ${c?.name}? This cannot be undone.`)) return;
  clients = clients.filter(x => x.id !== id);
  logActivity(`<strong>${escHtml(c?.name || "Client")}</strong> deleted`);
  save();
  renderClients();
  renderPipeline();
  renderDashboard();
}

// ── DETAIL MODAL ─────────────────────────────────────────
function openDetailModal(id) {
  const c = clients.find(x => x.id === id);
  if (!c) return;

  document.getElementById("detailName").textContent = c.name;

  const clientNotes = notes.filter(n => n.clientId === id);

  document.getElementById("detailBody").innerHTML = `
    <div class="detail-grid">
      <div class="detail-item"><div class="detail-item-label">Company</div><div class="detail-item-value">${escHtml(c.company || "—")}</div></div>
      <div class="detail-item"><div class="detail-item-label">Stage</div><div class="detail-item-value"><span class="stage-pill stage-${c.stage.split(" ")[0]}">${c.stage}</span></div></div>
      <div class="detail-item"><div class="detail-item-label">Email</div><div class="detail-item-value">${escHtml(c.email || "—")}</div></div>
      <div class="detail-item"><div class="detail-item-label">Phone</div><div class="detail-item-value">${escHtml(c.phone || "—")}</div></div>
      <div class="detail-item"><div class="detail-item-label">City</div><div class="detail-item-value">${escHtml(c.city || "—")}</div></div>
      <div class="detail-item"><div class="detail-item-label">Source</div><div class="detail-item-value">${escHtml(c.source || "—")}</div></div>
      <div class="detail-item"><div class="detail-item-label">Program</div><div class="detail-item-value">${escHtml(c.program || "—")}</div></div>
      <div class="detail-item"><div class="detail-item-label">Deal Value</div><div class="detail-item-value" style="color:var(--green)">${c.value ? "₹" + formatNum(c.value) : "—"}</div></div>
    </div>
    ${c.notes ? `<div style="margin-bottom:16px"><div class="detail-item-label" style="margin-bottom:8px">Notes</div><div class="detail-notes">${escHtml(c.notes)}</div></div>` : ""}
    ${clientNotes.length ? `
      <div>
        <div class="detail-item-label" style="margin-bottom:10px">Linked Notes (${clientNotes.length})</div>
        ${clientNotes.map(n => `
          <div style="background:var(--surface2);border-radius:8px;padding:12px;margin-bottom:8px;">
            <div style="font-weight:600;font-size:13px;margin-bottom:4px">${escHtml(n.title)}</div>
            <div style="font-size:12px;color:var(--text2);line-height:1.6">${escHtml(n.body)}</div>
            <div style="font-size:11px;color:var(--text3);margin-top:6px">${timeAgo(n.createdAt)}</div>
          </div>`).join("")}
      </div>` : ""}
    <div style="margin-top:16px">
      <div class="detail-item-label" style="margin-bottom:6px">Move Stage</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        ${STAGES.filter(s => s !== c.stage).map(s => `
          <button onclick="moveStage(${id},'${s}')" style="padding:6px 12px;border-radius:6px;border:1px solid var(--border2);background:transparent;color:var(--text2);font-size:12px;cursor:pointer;font-family:Inter,sans-serif;transition:all 0.15s" onmouseover="this.style.borderColor='${STAGE_COLORS[s]}';this.style.color='${STAGE_COLORS[s]}'" onmouseout="this.style.borderColor='var(--border2)';this.style.color='var(--text2)'">${s}</button>`).join("")}
      </div>
    </div>`;

  document.getElementById("detailFooter").innerHTML = `
    <button class="btn-ghost" onclick="closeDetailModal()">Close</button>
    <button class="btn-ghost" onclick="closeDetailModal();openAddNoteModalForClient(${id})">Add Note</button>
    <button class="btn-green" onclick="closeDetailModal();openEditClientModal(${id})">Edit Client</button>`;

  document.getElementById("detailModal").classList.add("open");
}

function closeDetailModal() { document.getElementById("detailModal").classList.remove("open"); }

function moveStage(id, stage) {
  const c = clients.find(x => x.id === id);
  if (!c) return;
  const old = c.stage;
  c.stage = stage;
  logActivity(`<strong>${escHtml(c.name)}</strong> moved from ${old} → <strong>${stage}</strong>`);
  save();
  closeDetailModal();
  renderPipeline();
  renderDashboard();
  renderClients();
}

// ── NOTES ────────────────────────────────────────────────
function updateNoteClientDropdown() {
  const sel = document.getElementById("nClient");
  sel.innerHTML = `<option value="">General / No client</option>` +
    clients.map(c => `<option value="${c.id}">${escHtml(c.name)}${c.company ? " — " + escHtml(c.company) : ""}</option>`).join("");
}

function openAddNoteModal() {
  updateNoteClientDropdown();
  document.getElementById("noteModalTitle").textContent = "Add Note";
  document.getElementById("nEditId").value = "";
  ["nTitle","nBody","nFollowup"].forEach(id => document.getElementById(id).value = "");
  document.getElementById("nClient").value = "";
  document.getElementById("noteModal").classList.add("open");
  setTimeout(() => document.getElementById("nTitle").focus(), 100);
}

function openAddNoteModalForClient(clientId) {
  openAddNoteModal();
  document.getElementById("nClient").value = clientId;
}

function closeNoteModal() { document.getElementById("noteModal").classList.remove("open"); }

function confirmSaveNote() {
  const title = document.getElementById("nTitle").value.trim();
  const body = document.getElementById("nBody").value.trim();
  if (!title || !body) { alert("Title and note body are required."); return; }

  const editId = document.getElementById("nEditId").value;
  const clientId = parseInt(document.getElementById("nClient").value) || null;
  const client = clientId ? clients.find(c => c.id === clientId) : null;

  const data = {
    id: editId ? parseInt(editId) : Date.now(),
    title,
    body,
    clientId,
    clientName: client?.name || null,
    followup: document.getElementById("nFollowup").value || null,
    createdAt: editId ? (notes.find(n => n.id === parseInt(editId))?.createdAt || new Date().toISOString()) : new Date().toISOString(),
  };

  if (editId) {
    notes = notes.map(n => n.id === parseInt(editId) ? data : n);
  } else {
    notes.unshift(data);
    logActivity(`Note added: <strong>${escHtml(title)}</strong>${client ? " for " + escHtml(client.name) : ""}`);
  }

  save();
  closeNoteModal();
  renderNotes();
}

function renderNotes() {
  const q = (document.getElementById("noteSearch")?.value || "").toLowerCase();
  const filtered = notes.filter(n =>
    (n.title + n.body + (n.clientName || "")).toLowerCase().includes(q)
  );

  const list = document.getElementById("notesList");
  const empty = document.getElementById("noNotes");

  if (!filtered.length) {
    list.innerHTML = "";
    empty.style.display = "flex";
    return;
  }
  empty.style.display = "none";

  list.innerHTML = `<div class="notes-list">${filtered.map(n => `
    <div class="note-card">
      <div class="note-card-title">${escHtml(n.title)}</div>
      ${n.clientName ? `<div class="note-card-client">↳ ${escHtml(n.clientName)}</div>` : ""}
      <div class="note-card-body">${escHtml(n.body)}</div>
      <div class="note-card-footer">
        <div class="note-card-date">${timeAgo(n.createdAt)}</div>
        ${n.followup ? `<div class="note-followup">⏰ ${n.followup}</div>` : ""}
      </div>
      <div class="note-actions">
        <button class="tbl-btn" onclick="editNote(${n.id})">Edit</button>
        <button class="tbl-btn del" onclick="deleteNote(${n.id})">Delete</button>
      </div>
    </div>`).join("")}</div>`;
}

function editNote(id) {
  const n = notes.find(x => x.id === id);
  if (!n) return;
  updateNoteClientDropdown();
  document.getElementById("noteModalTitle").textContent = "Edit Note";
  document.getElementById("nEditId").value = id;
  document.getElementById("nTitle").value = n.title || "";
  document.getElementById("nBody").value = n.body || "";
  document.getElementById("nClient").value = n.clientId || "";
  document.getElementById("nFollowup").value = n.followup || "";
  document.getElementById("noteModal").classList.add("open");
}

function deleteNote(id) {
  if (!confirm("Delete this note?")) return;
  notes = notes.filter(n => n.id !== id);
  save();
  renderNotes();
}

// ── ACTIVITY LOG ─────────────────────────────────────────
function logActivity(text) {
  activity.unshift({ text, time: new Date().toISOString() });
  if (activity.length > 50) activity = activity.slice(0, 50);
}

// ── UTILS ────────────────────────────────────────────────
function escHtml(str) {
  return String(str || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

function initials(name) {
  return String(name).trim().split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
}

function formatNum(n) {
  const num = parseFloat(n) || 0;
  if (num >= 100000) return (num / 100000).toFixed(1).replace(/\.0$/, "") + "L";
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
  return num.toString();
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString("en-IN");
}
