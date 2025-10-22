// Basic frontend single-file SPA logic
// Small helper functions
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const api = (path, opts) => fetch(path, opts).then(r => r.json ? r.json() : r.text());

// Views navigation
$$('.sidebar button').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('.sidebar button').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    const view = btn.dataset.view;
    $$('.view').forEach(v => v.classList.add('hidden'));
    $(`#view-${view}`).classList.remove('hidden');
    if (view === 'dashboard') loadDashboard();
    if (view === 'resources') loadResources();
    if (view === 'locations') loadLocations();
    if (view === 'inventory') loadInventory();
    if (view === 'requests') loadRequests();
  });
});

// Dashboard
async function loadDashboard(){
  const resources = await api('/api/resources');
  const locations = await api('/api/locations');
  const requests = await api('/api/requests');
  const low = await api('/api/lowstock?threshold=10');

  $('#card-resources .value').innerText = resources.length;
  $('#card-locations .value').innerText = locations.length;
  $('#card-pending .value').innerText = requests.filter(r=>r.Status==='Pending').length;
  $('#card-lowstock .value').innerText = low.length;

  const rqEl = $('#recent-requests');
  rqEl.innerHTML = '';
  requests.slice(0,6).forEach(r=>{
    const li = document.createElement('li');
    li.textContent = `${r.ResourceName} — ${r.QuantityNeeded} — ${r.Status}`;
    rqEl.appendChild(li);
  });

  const lsEl = $('#dashboard-lowstock');
  lsEl.innerHTML = '';
  low.slice(0,6).forEach(l=>{
    const li = document.createElement('li');
    li.textContent = `${l.ResourceName} @ ${l.LocationName} — ${l.QuantityAvailable}`;
    lsEl.appendChild(li);
  });
}

// Resources
async function loadResources(){
  const rows = await api('/api/resources');
  const tbody = $('#resources-table tbody');
  tbody.innerHTML = '';
  rows.forEach(r=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${r.Name}</td><td>${r.Type||''}</td><td>${r.UnitOfMeasure||''}</td>
      <td>
        <button data-id="${r.ResourceID}" class="edit-res">Edit</button>
        <button data-id="${r.ResourceID}" class="del-res">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });

  // attach actions
  $$('.edit-res').forEach(b=>{
    b.onclick = async () => {
      const id = b.dataset.id;
      const name = prompt('New name?');
      if (!name) return;
      await fetch(`/api/resources/${id}`, { method:'PUT', headers:{'content-type':'application/json'}, body: JSON.stringify({ Name: name, Type:'', UnitOfMeasure:'' })});
      loadResources();
    };
  });
  $$('.del-res').forEach(b=>{
    b.onclick = async () => {
      if (!confirm('Delete resource?')) return;
      await fetch(`/api/resources/${b.dataset.id}`, { method:'DELETE' });
      loadResources();
    };
  });
}

$('#resource-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = Object.fromEntries(fd.entries());
  await fetch('/api/resources', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(data) });
  e.target.reset();
  loadResources();
});

// Locations
async function loadLocations(){
  const rows = await api('/api/locations');
  const tbody = $('#locations-table tbody');
  tbody.innerHTML = '';
  rows.forEach(r=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${r.Name}</td><td>${r.Address||''}</td><td>${r.Contact||''}</td>
      <td>
        <button data-id="${r.LocationID}" class="edit-loc">Edit</button>
        <button data-id="${r.LocationID}" class="del-loc">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });

  $$('.edit-loc').forEach(b=>{
    b.onclick = async () => {
      const id = b.dataset.id;
      const name = prompt('New name?');
      if (!name) return;
      await fetch(`/api/locations/${id}`, { method:'PUT', headers:{'content-type':'application/json'}, body: JSON.stringify({ Name: name, Address:'', Contact:'' })});
      loadLocations();
    };
  });
  $$('.del-loc').forEach(b=>{
    b.onclick = async () => {
      if (!confirm('Delete location?')) return;
      await fetch(`/api/locations/${b.dataset.id}`, { method:'DELETE' });
      loadLocations();
    };
  });
}

$('#location-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = Object.fromEntries(fd.entries());
  await fetch('/api/locations', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(data) });
  e.target.reset();
  loadLocations();
});

// Inventory
async function loadInventory(){
  const resources = await api('/api/resources');
  const locations = await api('/api/locations');
  const invent = await api('/api/inventory');

  // populate selects
  const resSel = document.querySelector('#inventory-form select[name="ResourceID"]');
  const locSel = document.querySelector('#inventory-form select[name="LocationID"]');
  resSel.innerHTML = '';
  locSel.innerHTML = '';
  resources.forEach(r => resSel.appendChild(Object.assign(document.createElement('option'), { value: r.ResourceID, textContent: r.Name })));
  locations.forEach(l => locSel.appendChild(Object.assign(document.createElement('option'), { value: l.LocationID, textContent: l.Name })));

  const tbody = $('#inventory-table tbody');
  tbody.innerHTML = '';
  invent.forEach(i => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${i.ResourceName}</td><td>${i.LocationName}</td><td>${i.QuantityAvailable}</td><td>${new Date(i.LastUpdatedDate).toLocaleString()}</td>
      <td>
        <button data-id="${i.InventoryID}" class="edit-inv">Edit</button>
        <button data-id="${i.InventoryID}" class="del-inv">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });

  $$('.edit-inv').forEach(b=>{
    b.onclick = async () => {
      const id = b.dataset.id;
      const q = prompt('New quantity:');
      if (q === null) return;
      await fetch(`/api/inventory/${id}`, { method:'PUT', headers:{'content-type':'application/json'}, body: JSON.stringify({ QuantityAvailable: parseInt(q,10) })});
      loadInventory();
    };
  });
  $$('.del-inv').forEach(b=>{
    b.onclick = async () => {
      if (!confirm('Delete inventory row?')) return;
      await fetch(`/api/inventory/${b.dataset.id}`, { method:'DELETE' });
      loadInventory();
    };
  });
}

$('#inventory-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = Object.fromEntries(fd.entries());
  data.QuantityAvailable = parseInt(data.QuantityAvailable,10);
  await fetch('/api/inventory', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(data) });
  e.target.reset();
  loadInventory();
});

// Requests
async function loadRequests(){
  const resources = await api('/api/resources');
  const requests = await api('/api/requests');

  const resSel = document.querySelector('#request-form select[name="ResourceID"]');
  resSel.innerHTML = '';
  resources.forEach(r => resSel.appendChild(Object.assign(document.createElement('option'), { value: r.ResourceID, textContent: r.Name })));

  const tbody = $('#requests-table tbody');
  tbody.innerHTML = '';
  requests.forEach(r => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${r.ResourceName}</td><td>${r.QuantityNeeded}</td><td>${r.RequesterName||''}</td><td>${r.Status}</td>
      <td>
        ${r.Status === 'Pending' ? `<button data-id="${r.RequestID}" class="approve">Approve</button>` : ''}
        <button data-id="${r.RequestID}" class="del-req">Delete</button>
      </td>`;
    tbody.appendChild(tr);
  });

  $$('.approve').forEach(b=>{
    b.onclick = async () => {
      const id = b.dataset.id;
      await fetch(`/api/requests/${id}`, { method:'PUT', headers:{'content-type':'application/json'}, body: JSON.stringify({ Status: 'Approved' })});
      loadRequests();
    };
  });
  $$('.del-req').forEach(b=>{
    b.onclick = async () => {
      if (!confirm('Delete request?')) return;
      await fetch(`/api/requests/${b.dataset.id}`, { method:'DELETE' });
      loadRequests();
    };
  });
}

$('#request-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const data = Object.fromEntries(fd.entries());
  data.QuantityNeeded = parseInt(data.QuantityNeeded,10);
  await fetch('/api/requests', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(data) });
  e.target.reset();
  loadRequests();
});

// Reports low stock check
document.getElementById('threshold-check').addEventListener('click', async (e) => {
  e.preventDefault();
  const t = document.getElementById('threshold-input').value || 10;
  const rows = await api(`/api/lowstock?threshold=${t}`);
  const el = document.getElementById('report-results');
  el.innerHTML = '<h3>Low Stock Results</h3>';
  if (!rows.length) { el.innerHTML += '<p>All good — no items under threshold.</p>'; return; }
  const ul = document.createElement('ul');
  rows.forEach(r => {
    const li = document.createElement('li');
    li.textContent = `${r.ResourceName} @ ${r.LocationName} — ${r.QuantityAvailable}`;
    ul.appendChild(li);
  });
  el.appendChild(ul);
});

// initial load
loadDashboard();
