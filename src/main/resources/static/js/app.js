const API = '/api/v1/patients';
let allPatients = [];
let deleteTarget = null;

const $ = (id) => document.getElementById(id);

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function todayISO() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/* ---------- Toast messages ---------- */
function toast(message, type = 'success') {
    const el = document.createElement('div');
    el.className = `toast align-items-center text-bg-${type} border-0`;
    el.setAttribute('role', 'alert');
    el.innerHTML = `<div class="d-flex"><div class="toast-body">${esc(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button></div>`;
    $('toastContainer').appendChild(el);
    const t = new bootstrap.Toast(el, { delay: 4500 });
    el.addEventListener('hidden.bs.toast', () => el.remove());
    t.show();
}

/* ---------- Fetch helper (handles 204 and JSON errors) ---------- */
async function api(path = '', options = {}) {
    const res = await fetch(API + path, {
        headers: { 'Content-Type': 'application/json' },
        ...options
    });
    if (res.status === 204) return null;
    const text = await res.text();
    let data = null;
    if (text) {
        try { data = JSON.parse(text); } catch (e) { data = null; }
    }
    if (!res.ok) {
        let msg = (data && data.message) || `Request failed (HTTP ${res.status})`;
        if (data && data.details) msg += ': ' + Object.values(data.details).join(', ');
        throw new Error(msg);
    }
    return data;
}

/* ---------- Navigation ---------- */
const PAGE_INFO = {
    dashboard: ['Dashboard', 'Overview of patient activity'],
    add: ['Add Patient', 'Register a new patient admission'],
    records: ['Patient Records', 'View, search, edit and delete patient records'],
    reports: ['Reports', 'Filter patients by date, ailment or doctor']
};

let currentSection = null;

/** Shows one "page". The address bar hash (#records, #reports ...) is updated so the
    browser Back/Forward buttons and bookmarks work. */
function showSection(name, replace = false) {
    if (!PAGE_INFO[name]) name = 'dashboard';
    document.querySelectorAll('.app-section').forEach((s) => s.classList.add('d-none'));
    $('section-' + name).classList.remove('d-none');
    document.querySelectorAll('.side-nav .nav-link').forEach((l) =>
        l.classList.toggle('active', l.dataset.section === name));
    $('pageTitle').textContent = PAGE_INFO[name][0];
    $('pageSub').textContent = PAGE_INFO[name][1];
    currentSection = name;
    if (location.hash !== '#' + name) {
        const url = location.pathname + location.search + '#' + name;
        if (replace) history.replaceState(null, '', url); else history.pushState(null, '', url);
    }
    const menu = bootstrap.Offcanvas.getInstance($('sidebarMenu'));
    if (menu) menu.hide();
    window.scrollTo(0, 0);
}

window.addEventListener('hashchange', () => {
    const name = location.hash.slice(1);
    if (PAGE_INFO[name] && name !== currentSection) showSection(name, true);
});

/* ---------- Rendering ---------- */
function genderBadge(g) {
    const cls = g === 'Male' ? 'chip-male' : g === 'Female' ? 'chip-female' : 'chip-other';
    return `<span class="chip ${cls}">${esc(g)}</span>`;
}

function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);
    return ((parts[0][0] || '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

function rowHtml(p) {
    return `<tr>
        <td class="id-tag">#${esc(p.patientId)}</td>
        <td><div class="name-cell"><span class="avatar">${esc(initials(p.patientName))}</span>${esc(p.patientName)}</div></td>
        <td>${esc(p.age)}</td>
        <td>${genderBadge(p.gender)}</td>
        <td>${esc(p.admissionDate)}</td>
        <td>${esc(p.ailment)}</td>
        <td>${esc(p.assignedDoctor)}</td>
        <td class="text-end text-nowrap row-actions">
            <button class="btn btn-sm btn-outline-secondary" onclick="openEdit(${Number(p.patientId)})"><i class="bi bi-pencil"></i> Edit</button>
            <button class="btn btn-sm btn-outline-danger" onclick="openDelete(${Number(p.patientId)})"><i class="bi bi-trash"></i> Delete</button>
        </td></tr>`;
}

function renderPatients(tbodyId, list) {
    const body = $(tbodyId);
    if (!list || list.length === 0) {
        body.innerHTML = '<tr><td colspan="8"><div class="empty-state"><i class="bi bi-inbox"></i>No records found</div></td></tr>';
    } else {
        body.innerHTML = list.map(rowHtml).join('');
    }
    if (tbodyId === 'patientsBody') $('recordCount').textContent = list ? list.length : 0;
}

function renderCounts(tbodyId, counts) {
    const body = $(tbodyId);
    if (!counts || counts.length === 0) {
        body.innerHTML = '<tr><td colspan="2"><div class="empty-state"><i class="bi bi-inbox"></i>No data</div></td></tr>';
        return;
    }
    const max = Math.max(...counts.map((c) => Number(c.patientCount)));
    body.innerHTML = counts.map((c) => {
        const pct = max ? Math.round((Number(c.patientCount) / max) * 100) : 0;
        return `<tr><td>${esc(c.doctor)}</td><td><div class="bar-wrap">
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
            <span class="bar-num">${esc(c.patientCount)}</span></div></td></tr>`;
    }).join('');
}

/* Client-side quick filter for the records table */
function applyTableFilter() {
    const q = $('tableFilter').value.trim().toLowerCase();
    const list = q
        ? allPatients.filter((p) => [p.patientName, p.ailment, p.assignedDoctor]
            .some((v) => String(v).toLowerCase().includes(q)))
        : allPatients;
    renderPatients('patientsBody', list);
}

/* ---------- Data loading ---------- */
async function loadPatients() {
    try {
        allPatients = await api();
        applyTableFilter();
        await updateDashboard();
    } catch (e) {
        toast('Could not load patients: ' + e.message, 'danger');
    }
}

async function updateDashboard() {
    const today = todayISO();
    $('statTotal').textContent = allPatients.length;
    $('statToday').textContent = allPatients.filter((p) => p.admissionDate === today).length;

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    const pad = (n) => String(n).padStart(2, '0');
    const cutoffISO = `${cutoff.getFullYear()}-${pad(cutoff.getMonth() + 1)}-${pad(cutoff.getDate())}`;
    $('statRecent').textContent = allPatients.filter((p) => p.admissionDate >= cutoffISO).length;

    const recent = [...allPatients]
        .sort((x, y) => y.admissionDate.localeCompare(x.admissionDate) || y.patientId - x.patientId)
        .slice(0, 5);
    $('recentBody').innerHTML = recent.length
        ? recent.map((p) => `<tr><td class="id-tag">#${esc(p.patientId)}</td><td>${esc(p.patientName)}</td>
            <td>${esc(p.ailment)}</td><td>${esc(p.assignedDoctor)}</td><td>${esc(p.admissionDate)}</td></tr>`).join('')
        : '<tr><td colspan="5"><div class="empty-state"><i class="bi bi-inbox"></i>No admissions yet</div></td></tr>';

    try {
        const counts = await api('/reports/doctor-count');
        $('statDoctors').textContent = counts.length;
        renderCounts('dashDoctorBody', counts);
    } catch (e) {
        toast('Could not load doctor statistics: ' + e.message, 'danger');
    }
}

/* ---------- Validation ---------- */
function validatePatient(p) {
    const errors = [];
    if (!p.patientName) errors.push('Patient name is required');
    if (p.age === '' || isNaN(p.age) || p.age < 0 || p.age > 120) errors.push('Age must be between 0 and 120');
    if (!p.gender) errors.push('Gender is required');
    if (!p.admissionDate) errors.push('Admission date is required');
    else if (p.admissionDate > todayISO()) errors.push('Admission date cannot be in the future');
    if (!p.ailment) errors.push('Ailment is required');
    if (!p.assignedDoctor) errors.push('Assigned doctor is required');
    return errors;
}

function readForm(prefix) {
    const ids = prefix === 'p'
        ? { name: 'pName', age: 'pAge', gender: 'pGender', date: 'pDate', ailment: 'pAilment', doctor: 'pDoctor' }
        : { name: 'eName', age: 'eAge', gender: 'eGender', date: 'eDate', ailment: 'eAilment', doctor: 'eDoctor' };
    return {
        patientName: $(ids.name).value.trim(),
        age: $(ids.age).value === '' ? '' : Number($(ids.age).value),
        gender: $(ids.gender).value,
        admissionDate: $(ids.date).value,
        ailment: $(ids.ailment).value.trim(),
        assignedDoctor: $(ids.doctor).value.trim()
    };
}

/* ---------- Add ---------- */
$('addForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const patient = readForm('p');
    const errors = validatePatient(patient);
    if (errors.length) { toast(errors.join('. '), 'warning'); return; }
    try {
        const saved = await api('', { method: 'POST', body: JSON.stringify(patient) });
        toast(`Patient "${saved.patientName}" added with ID ${saved.patientId}`);
        $('addForm').reset();
        $('pDate').value = todayISO();
        await loadPatients();
    } catch (e) {
        toast(e.message, 'danger');
    }
});

/* ---------- Edit ---------- */
const editModal = new bootstrap.Modal($('editModal'));
function openEdit(id) {
    const p = allPatients.find((x) => x.patientId === id);
    if (!p) { toast('Patient not found in the current list. Try refreshing.', 'warning'); return; }
    $('eId').value = p.patientId;
    $('editIdLabel').textContent = '#' + p.patientId;
    $('eName').value = p.patientName;
    $('eAge').value = p.age;
    $('eGender').value = p.gender;
    $('eDate').value = p.admissionDate;
    $('eAilment').value = p.ailment;
    $('eDoctor').value = p.assignedDoctor;
    editModal.show();
}

$('saveEditBtn').addEventListener('click', async () => {
    const patient = readForm('e');
    const errors = validatePatient(patient);
    if (errors.length) { toast(errors.join('. '), 'warning'); return; }
    try {
        const id = $('eId').value;
        await api('/' + id, { method: 'PUT', body: JSON.stringify(patient) });
        editModal.hide();
        toast('Patient updated successfully');
        await loadPatients();
        refreshVisibleResults();
    } catch (e) {
        toast(e.message, 'danger');
    }
});

/* ---------- Delete ---------- */
const deleteModal = new bootstrap.Modal($('deleteModal'));
function openDelete(id) {
    const p = allPatients.find((x) => x.patientId === id);
    deleteTarget = id;
    $('deleteName').textContent = p ? p.patientName : 'this patient';
    $('deleteIdLabel').textContent = id;
    deleteModal.show();
}

$('confirmDeleteBtn').addEventListener('click', async () => {
    try {
        await api('/' + deleteTarget, { method: 'DELETE' }); // 204 No Content handled in api()
        deleteModal.hide();
        toast('Patient deleted successfully');
        await loadPatients();
        refreshVisibleResults();
    } catch (e) {
        deleteModal.hide();
        toast(e.message, 'danger');
    }
});

/* After edit/delete, remove stale rows from search/report tables */
function refreshVisibleResults() {
    ['reportBody'].forEach((id) => {
        const body = $(id);
        if (body.innerHTML.trim() !== '') {
            body.innerHTML = '<tr><td colspan="8"><div class="empty-state">Data changed - please run the report again</div></td></tr>';
        }
    });
}

/* ---------- Search by ID ---------- */
$('idSearchForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const id = $('searchId').value;
    if (!id || Number(id) < 1) { toast('Enter a valid patient ID', 'warning'); return; }
    try {
        const p = await api('/' + id);
        renderPatients('patientsBody', [p]);
    } catch (e) {
        renderPatients('patientsBody', []);
        toast(e.message, 'danger');
    }
});

/* ---------- Reports ---------- */
function showReport(title, patients) {
    $('reportTitle').textContent = `${title} (${patients.length} result${patients.length === 1 ? '' : 's'})`;
    $('reportCountTable').classList.add('d-none');
    $('reportPatientsTable').classList.remove('d-none');
    renderPatients('reportBody', patients);
}

$('dateForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const start = $('repStart').value, end = $('repEnd').value;
    if (!start || !end) { toast('Select both From and To dates', 'warning'); return; }
    if (start > end) { toast('From date must not be after To date', 'warning'); return; }
    try {
        const list = await api(`/reports/admissions?${new URLSearchParams({ start, end })}`);
        showReport(`Admissions from ${start} to ${end}`, list);
    } catch (e) { toast(e.message, 'danger'); }
});

$('ailmentForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const q = $('repAilment').value.trim();
    if (!q) { toast('Enter an ailment to search', 'warning'); return; }
    try {
        const list = await api(`/reports/ailment?${new URLSearchParams({ ailment: q })}`);
        showReport(`Ailment matching "${q}"`, list);
    } catch (e) { toast(e.message, 'danger'); }
});

$('doctorForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const q = $('repDoctor').value.trim();
    if (!q) { toast('Enter a doctor name', 'warning'); return; }
    try {
        const list = await api(`/reports/doctor?${new URLSearchParams({ doctor: q })}`);
        showReport(`Patients of ${q}`, list);
    } catch (e) { toast(e.message, 'danger'); }
});

$('doctorCountBtn').addEventListener('click', async () => {
    try {
        const counts = await api('/reports/doctor-count');
        $('reportTitle').textContent = 'Doctor-wise Patient Count';
        $('reportPatientsTable').classList.add('d-none');
        $('reportCountTable').classList.remove('d-none');
        renderCounts('reportCountBody', counts);
    } catch (e) { toast(e.message, 'danger'); }
});

/* ---------- Init ---------- */
/* Every element with data-section (sidebar links, quick-action cards, "view all") opens that page */
document.querySelectorAll('[data-section]').forEach((el) =>
    el.addEventListener('click', (ev) => {
        ev.preventDefault();
        showSection(el.dataset.section);
        if (el.dataset.focus) $(el.dataset.focus).focus();
    }));
$('refreshBtn').addEventListener('click', () => { $('searchId').value = ''; $('tableFilter').value = ''; loadPatients(); });
$('tableFilter').addEventListener('input', applyTableFilter);
$('todayLabel').textContent = new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
$('pDate').value = todayISO();
$('pDate').max = todayISO();
$('eDate').max = todayISO();
showSection(PAGE_INFO[location.hash.slice(1)] ? location.hash.slice(1) : 'dashboard', true);
loadPatients();
