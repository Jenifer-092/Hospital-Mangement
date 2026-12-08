
const API = '/api/v1/patients';
const OTHER_DISEASE = '__OTHER__';

const DOCTORS = [
    { name: 'Dr. Sharma', dept: 'General Medicine' },
    { name: 'Dr. Mehta', dept: 'Neurology & Orthopedics' },
    { name: 'Dr. Iyer', dept: 'Pediatrics' },
    { name: 'Dr. Nair', dept: 'Cardiology' },
    { name: 'Dr. Patel', dept: 'Pulmonology' },
    { name: 'Dr. Rao', dept: 'Dermatology' },
    { name: 'Dr. Verma', dept: 'ENT' },
    { name: 'Dr. Deshmukh', dept: 'General Surgery' }
];

const DISEASES = [
    'Diabetes',
    'Migraine',
    'Hypertension',
    'Viral Fever',
    'Fracture - Arm',
    'Asthma',
    'Dengue',
    'Typhoid',
    'Malaria',
    'Pneumonia',
    'Common Cold',
    'Gastritis',
    'Arthritis',
    'Anemia',
    'Heart Disease',
    'Kidney Stone',
    'Skin Allergy',
    'Thyroid Disorder',
    'Appendicitis',
    'COVID-19'
];

let allPatients = [];
let deleteTarget = null;

const $ = (id) => document.getElementById(id);

function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) =>
        ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c])
    );
}

function todayISO() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/* ---------- Dropdown helpers ---------- */

function populateDoctorSelect(selectEl, extraDoctors = [], placeholder = 'Select doctor...') {
    const prev = selectEl.value;
    const seen = new Set();
    const opts = [`<option value="">${esc(placeholder)}</option>`];

    DOCTORS.forEach((d) => {
        seen.add(d.name.toLowerCase());
        opts.push(`<option value="${esc(d.name)}">${esc(d.name)} (${esc(d.dept)})</option>`);
    });

    extraDoctors.forEach((name) => {
        const clean = String(name || '').trim();

        if (clean && !seen.has(clean.toLowerCase())) {
            seen.add(clean.toLowerCase());
            opts.push(`<option value="${esc(clean)}">${esc(clean)}</option>`);
        }
    });

    selectEl.innerHTML = opts.join('');

    if (prev && Array.from(selectEl.options).some((o) => o.value === prev)) {
        selectEl.value = prev;
    }
}

function populateDiseaseSelect(selectEl, extraDiseases = [], otherLabel = 'Other (Custom)') {
    const prev = selectEl.value;
    const seen = new Set();
    const opts = ['<option value="">Select disease...</option>'];

    DISEASES.forEach((disease) => {
        seen.add(disease.toLowerCase());
        opts.push(`<option value="${esc(disease)}">${esc(disease)}</option>`);
    });

    extraDiseases.forEach((disease) => {
        const clean = String(disease || '').trim();

        if (clean && !seen.has(clean.toLowerCase())) {
            seen.add(clean.toLowerCase());
            opts.push(`<option value="${esc(clean)}">${esc(clean)}</option>`);
        }
    });

    opts.push(`<option value="${OTHER_DISEASE}">${esc(otherLabel)}</option>`);

    selectEl.innerHTML = opts.join('');

    if (prev && Array.from(selectEl.options).some((o) => o.value === prev)) {
        selectEl.value = prev;
    }
}

function toggleOtherDisease(selectId, wrapId, inputId, focusInput = false) {
    const isOther = $(selectId).value === OTHER_DISEASE;

    $(wrapId).classList.toggle('d-none', !isOther);

    if (isOther) {
        if (focusInput) $(inputId).focus();
    } else {
        $(inputId).value = '';
    }
}

function setDiseaseControl(selectId, wrapId, inputId, value) {
    const clean = String(value || '').trim();

    if (!clean) {
        $(selectId).value = '';
        toggleOtherDisease(selectId, wrapId, inputId, false);
        return;
    }

    const matched = DISEASES.find(
        (d) => d.toLowerCase() === clean.toLowerCase()
    );

    if (matched) {
        $(selectId).value = matched;
        toggleOtherDisease(selectId, wrapId, inputId, false);
    } else {
        $(selectId).value = OTHER_DISEASE;
        $(wrapId).classList.remove('d-none');
        $(inputId).value = clean;
    }
}

function readDiseaseControl(selectId, inputId) {
    const selected = $(selectId).value;

    if (selected === OTHER_DISEASE) {
        return {
            value: $(inputId).value.trim(),
            isOther: true
        };
    }

    return {
        value: selected.trim(),
        isOther: false
    };
}

function syncReportDropdowns() {
    const dbDoctors = allPatients.map((p) => p.assignedDoctor);
    const dbDiseases = allPatients.map((p) => p.ailment);

    populateDoctorSelect($('repDoctor'), dbDoctors, 'Select doctor...');
    populateDiseaseSelect($('repAilment'), dbDiseases, 'Other (custom search)');

    toggleOtherDisease(
        'repAilment',
        'repAilmentOtherWrap',
        'repAilmentOther',
        false
    );
}

/* ---------- Toast messages ---------- */

function toast(message, type = 'success') {
    const el = document.createElement('div');

    el.className = `toast align-items-center text-bg-${type} border-0`;
    el.setAttribute('role', 'alert');

    el.innerHTML = `
        <div class="d-flex">
            <div class="toast-body">${esc(message)}</div>
            <button type="button"
                class="btn-close btn-close-white me-2 m-auto"
                data-bs-dismiss="toast">
            </button>
        </div>`;

    $('toastContainer').appendChild(el);

    const t = new bootstrap.Toast(el, { delay: 4500 });

    el.addEventListener('hidden.bs.toast', () => el.remove());

    t.show();
}

/* ---------- Fetch helper ---------- */

async function api(path = '', options = {}) {
    const res = await fetch(API + path, {
        headers: {
            'Content-Type': 'application/json'
        },
        ...options
    });

    if (res.status === 204) return null;

    const text = await res.text();
    let data = null;

    if (text) {
        try {
            data = JSON.parse(text);
        } catch (e) {
            data = null;
        }
    }

    if (!res.ok) {
        let msg = (data && data.message) ||
            `Request failed (HTTP ${res.status})`;

        if (data && data.details) {
            msg += ': ' + Object.values(data.details).join(', ');
        }

        throw new Error(msg);
    }

    return data;
}

/* ---------- Navigation ---------- */

const PAGE_INFO = {
    dashboard: ['Dashboard', 'Overview of patient activity'],
    add: ['Add Patient', 'Register a new patient admission'],
    records: ['Patient Records', 'View, search, edit and delete patient records'],
    reports: ['Reports', 'Filter patients by date, disease or doctor']
};

let currentSection = null;

function showSection(name, replace = false) {
    if (!PAGE_INFO[name]) name = 'dashboard';

    document.querySelectorAll('.app-section').forEach((s) =>
        s.classList.add('d-none')
    );

    $('section-' + name).classList.remove('d-none');

    document.querySelectorAll('.side-nav .nav-link').forEach((l) =>
        l.classList.toggle('active', l.dataset.section === name)
    );

    $('pageTitle').textContent = PAGE_INFO[name][0];
    $('pageSub').textContent = PAGE_INFO[name][1];

    currentSection = name;

    if (location.hash !== '#' + name) {
        const url = location.pathname + location.search + '#' + name;

        if (replace) {
            history.replaceState(null, '', url);
        } else {
            history.pushState(null, '', url);
        }
    }

    const menu = bootstrap.Offcanvas.getInstance($('sidebarMenu'));

    if (menu) menu.hide();

    window.scrollTo(0, 0);
}

window.addEventListener('hashchange', () => {
    const name = location.hash.slice(1);

    if (PAGE_INFO[name] && name !== currentSection) {
        showSection(name, true);
    }
});

/* ---------- Rendering ---------- */

function genderBadge(g) {
    const cls = g === 'Male'
        ? 'chip-male'
        : g === 'Female'
            ? 'chip-female'
            : 'chip-other';

    return `<span class="chip ${cls}">${esc(g)}</span>`;
}

function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/);

    return (
        (parts[0][0] || '') +
        (parts.length > 1 ? parts[parts.length - 1][0] : '')
    ).toUpperCase();
}

function rowHtml(p) {
    const id = Number(p.patientId);

    return `
        <tr>
            <td class="id-tag">${esc(p.patientId)}</td>
            <td>
                <div class="name-cell">
                    <span class="avatar">${esc(initials(p.patientName))}</span>
                    ${esc(p.patientName)}
                </div>
            </td>
            <td>${esc(p.age)}</td>
            <td>${genderBadge(p.gender)}</td>
            <td>${esc(p.admissionDate)}</td>
            <td>${esc(p.ailment)}</td>
            <td>${esc(p.assignedDoctor)}</td>
            <td class="text-end text-nowrap row-actions">
                <button class="btn btn-sm btn-outline-secondary"
                    onclick="openEdit(${id})">
                    <i class="bi bi-pencil"></i> Edit
                </button>

                <button class="btn btn-sm btn-outline-danger"
                    onclick="openDelete(${id})">
                    <i class="bi bi-trash"></i> Delete
                </button>
            </td>
        </tr>`;
}

function renderPatients(tbodyId, list) {
    const body = $(tbodyId);

    if (!list || list.length === 0) {
        body.innerHTML = `
            <tr>
                <td colspan="8">
                    <div class="empty-state">
                        <i class="bi bi-inbox"></i>
                        No records found
                    </div>
                </td>
            </tr>`;
    } else {
        body.innerHTML = list.map(rowHtml).join('');
    }

    if (tbodyId === 'patientsBody') {
        $('recordCount').textContent = list ? list.length : 0;
    }
}

function renderCounts(tbodyId, counts) {
    const body = $(tbodyId);

    if (!counts || counts.length === 0) {
        body.innerHTML = `
            <tr>
                <td colspan="2">
                    <div class="empty-state">
                        <i class="bi bi-inbox"></i>
                        No data
                    </div>
                </td>
            </tr>`;
        return;
    }

    const max = Math.max(
        ...counts.map((c) => Number(c.patientCount))
    );

    body.innerHTML = counts.map((c) => {
        const pct = max
            ? Math.round((Number(c.patientCount) / max) * 100)
            : 0;

        return `
            <tr>
                <td>${esc(c.doctor)}</td>
                <td>
                    <div class="bar-wrap">
                        <div class="bar-track">
                            <div class="bar-fill" style="width:${pct}%"></div>
                        </div>
                        <span class="bar-num">${esc(c.patientCount)}</span>
                    </div>
                </td>
            </tr>`;
    }).join('');
}

/* Client-side quick filter */

function applyTableFilter() {
    const q = $('tableFilter').value.trim().toLowerCase();

    const list = q
        ? allPatients.filter((p) =>
            [p.patientId, p.patientName, p.ailment, p.assignedDoctor]
                .some((v) => String(v).toLowerCase().includes(q))
        )
        : allPatients;

    renderPatients('patientsBody', list);
}

/* ---------- Data loading ---------- */

async function loadPatients() {
    try {
        allPatients = await api();

        syncReportDropdowns();
        applyTableFilter();

        await updateDashboard();
    } catch (e) {
        toast('Could not load patients: ' + e.message, 'danger');
    }
}

async function updateDashboard() {
    const today = todayISO();

    $('statTotal').textContent = allPatients.length;

    $('statToday').textContent = allPatients.filter(
        (p) => p.admissionDate === today
    ).length;

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);

    const pad = (n) => String(n).padStart(2, '0');

    const cutoffISO =
        `${cutoff.getFullYear()}-${pad(cutoff.getMonth() + 1)}-${pad(cutoff.getDate())}`;

    $('statRecent').textContent = allPatients.filter(
        (p) => p.admissionDate >= cutoffISO
    ).length;

    const recent = [...allPatients]
        .sort((x, y) =>
            y.admissionDate.localeCompare(x.admissionDate) ||
            y.patientId - x.patientId
        )
        .slice(0, 5);

    $('recentBody').innerHTML = recent.length
        ? recent.map((p) => `
            <tr>
                <td class="id-tag">${esc(p.patientId)}</td>
                <td>${esc(p.patientName)}</td>
                <td>${esc(p.ailment)}</td>
                <td>${esc(p.assignedDoctor)}</td>
                <td>${esc(p.admissionDate)}</td>
            </tr>`).join('')
        : `
            <tr>
                <td colspan="5">
                    <div class="empty-state">
                        <i class="bi bi-inbox"></i>
                        No admissions yet
                    </div>
                </td>
            </tr>`;

    try {
        const counts = await api('/reports/doctor-count');

        $('statDoctors').textContent = counts.length;

        renderCounts('dashDoctorBody', counts);
    } catch (e) {
        toast('Could not load doctor statistics: ' + e.message, 'danger');
    }
}

/* ---------- Validation ---------- */

const AGE_MIN = 0;
const AGE_MAX = 120;

const NAME_PATTERN = /^[\p{L} .'-]+$/u;
const NAME_BLOCKED = /[^\p{L} .'-]/gu;

const NAME_WARNING = 'Name field accepts only letters, not numbers';

const AGE_WARNING =
    `Age must be a whole number between ${AGE_MIN} and ${AGE_MAX}`;

function setFieldWarning(input, message) {
    const box = document.getElementById(input.id + 'Warn');

    input.classList.toggle('is-invalid', !!message);

    if (box) box.textContent = message || '';
}

function nameWarning(input) {
    const v = input.value.trim();

    return v !== '' && !NAME_PATTERN.test(v)
        ? NAME_WARNING
        : '';
}

function ageWarning(input) {
    if (input.value === '') {
        return input.validity && input.validity.badInput
            ? AGE_WARNING
            : '';
    }

    const n = Number(input.value);

    return (
        !Number.isInteger(n) ||
        n < AGE_MIN ||
        n > AGE_MAX
    ) ? AGE_WARNING : '';
}

function guardNameInput(input) {
    input.addEventListener('input', () =>
        setFieldWarning(input, nameWarning(input))
    );
}

function guardAgeInput(input) {
    input.addEventListener('input', () =>
        setFieldWarning(input, ageWarning(input))
    );
}

function refreshFieldWarnings(prefix) {
    setFieldWarning($(prefix + 'Name'), nameWarning($(prefix + 'Name')));
    setFieldWarning($(prefix + 'Age'), ageWarning($(prefix + 'Age')));
}

function validatePatient(p, isOtherDisease = false) {
    const errors = [];

    if (!p.patientName) {
        errors.push('Patient name is required');
    } else if (!NAME_PATTERN.test(p.patientName)) {
        errors.push(NAME_WARNING);
    }

    if (
        p.age === '' ||
        isNaN(p.age) ||
        !Number.isInteger(p.age) ||
        p.age < AGE_MIN ||
        p.age > AGE_MAX
    ) {
        errors.push(AGE_WARNING);
    }

    if (!p.gender) errors.push('Gender is required');

    if (!p.admissionDate) {
        errors.push('Admission date is required');
    } else if (p.admissionDate > todayISO()) {
        errors.push('Admission date cannot be in the future');
    }

    if (!p.ailment) {
        errors.push(
            isOtherDisease
                ? 'Please enter the custom disease name'
                : 'Please select a disease / ailment'
        );
    }

    if (!p.assignedDoctor) {
        errors.push('Please select an assigned doctor');
    }

    return errors;
}

/* ---------- UPDATED FORM READING ---------- */

function readForm(prefix) {
    const ids = prefix === 'p'
        ? {
            name: 'pName',
            age: 'pAge',
            gender: 'pGender',
            date: 'pDate',
            ailment: 'pAilment',
            ailmentOther: 'pAilmentOther',
            doctor: 'pDoctor'
        }
        : {
            name: 'eName',
            age: 'eAge',
            gender: 'eGender',
            date: 'eDate',
            ailment: 'eAilment',
            ailmentOther: 'eAilmentOther',
            doctor: 'eDoctor'
        };

    const disease = readDiseaseControl(
        ids.ailment,
        ids.ailmentOther
    );

    const selectedGender = document.querySelector(
        `input[name="${ids.gender}"]:checked`
    );

    return {
        patient: {
            patientName: $(ids.name).value.trim(),

            age: $(ids.age).value === ''
                ? ''
                : Number($(ids.age).value),

            gender: selectedGender
                ? selectedGender.value
                : '',

            admissionDate: $(ids.date).value,
            ailment: disease.value,
            assignedDoctor: $(ids.doctor).value.trim()
        },

        isOtherDisease: disease.isOther
    };
}

/* ---------- Add ---------- */

$('addForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();

    const { patient, isOtherDisease } = readForm('p');

    refreshFieldWarnings('p');

    const errors = validatePatient(patient, isOtherDisease);

    if (errors.length) {
        toast(errors.join('. '), 'warning');
        return;
    }

    try {
        const saved = await api('', {
            method: 'POST',
            body: JSON.stringify(patient)
        });

        toast(
            `Patient "${saved.patientName}" added with Patient ID ${saved.patientId}`
        );

        $('addForm').reset();

        $('pDate').value = todayISO();

        toggleOtherDisease(
            'pAilment',
            'pAilmentOtherWrap',
            'pAilmentOther',
            false
        );

        await loadPatients();
    } catch (e) {
        toast(e.message, 'danger');
    }
});

$('addForm').addEventListener('reset', () => {
    setTimeout(() => {
        refreshFieldWarnings('p');

        $('pDate').value = todayISO();

        toggleOtherDisease(
            'pAilment',
            'pAilmentOtherWrap',
            'pAilmentOther',
            false
        );
    }, 0);
});

/* ---------- Edit ---------- */

const editModal = new bootstrap.Modal($('editModal'));

/* ---------- UPDATED EDIT FUNCTION ---------- */

async function openEdit(id) {
    let p = allPatients.find(
        (x) => Number(x.patientId) === Number(id)
    );

    if (!p) {
        try {
            p = await api('/' + id);
        } catch (e) {
            toast('Patient not found. Try refreshing.', 'warning');
            return;
        }
    }

    $('eId').value = p.patientId;
    $('eIdDisplay').value = p.patientId;

    $('editIdLabel').textContent = `(ID ${p.patientId})`;

    $('eName').value = p.patientName;
    $('eAge').value = p.age;

    // Select the saved gender radio button
    document.querySelectorAll(
        'input[name="eGender"]'
    ).forEach((radio) => {
        radio.checked =
            radio.value.trim().toLowerCase() ===
            String(p.gender || '').trim().toLowerCase();
    });

    $('eDate').value = p.admissionDate;

    populateDiseaseSelect(
        $('eAilment'),
        [],
        'Other (Custom)'
    );

    setDiseaseControl(
        'eAilment',
        'eAilmentOtherWrap',
        'eAilmentOther',
        p.ailment
    );

    populateDoctorSelect(
        $('eDoctor'),
        [p.assignedDoctor],
        'Select doctor...'
    );

    $('eDoctor').value = p.assignedDoctor;

    refreshFieldWarnings('e');

    editModal.show();
}

$('saveEditBtn').addEventListener('click', async () => {
    const { patient, isOtherDisease } = readForm('e');

    refreshFieldWarnings('e');

    const errors = validatePatient(patient, isOtherDisease);

    if (errors.length) {
        toast(errors.join('. '), 'warning');
        return;
    }

    try {
        const id = Number($('eId').value);

        await api('/' + id, {
            method: 'PUT',
            body: JSON.stringify(patient)
        });

        editModal.hide();

        toast(`Patient ID ${id} updated successfully`);

        $('searchId').value = '';

        await loadPatients();

        refreshVisibleResults();
    } catch (e) {
        toast(e.message, 'danger');
    }
});

/* ---------- Delete ---------- */

const deleteModal = new bootstrap.Modal($('deleteModal'));

async function openDelete(id) {
    const numericId = Number(id);

    const p = allPatients.find(
        (x) => Number(x.patientId) === numericId
    );

    deleteTarget = numericId;

    const promptEl = $('deleteServerPrompt');

    promptEl.classList.add('d-none');
    promptEl.textContent = '';

    try {
        const res = await fetch(
            API + '/' + numericId,
            { method: 'DELETE' }
        );

        const text = await res.text();

        let data = null;

        if (text) {
            try {
                data = JSON.parse(text);
            } catch (e) {
                data = null;
            }
        }

        if (res.status === 409 && data && data.confirmationRequired) {
            $('deleteName').textContent =
                data.patientName || (p ? p.patientName : 'this patient');

            $('deleteIdLabel').textContent =
                data.patientId ?? numericId;

            promptEl.textContent =
                data.message ||
                'Server confirmation required before deleting this patient.';

            promptEl.classList.remove('d-none');

            deleteModal.show();

            return;
        }

        if (!res.ok) {
            throw new Error(
                (data && data.message) ||
                `Request failed (HTTP ${res.status})`
            );
        }
    } catch (e) {
        toast(e.message, 'danger');
    }
}

$('confirmDeleteBtn').addEventListener('click', async () => {
    try {
        await api('/' + deleteTarget + '?confirm=true', {
            method: 'DELETE'
        });

        deleteModal.hide();

        toast(`Patient ID ${deleteTarget} deleted successfully`);

        $('searchId').value = '';

        await loadPatients();

        refreshVisibleResults();
    } catch (e) {
        deleteModal.hide();
        toast(e.message, 'danger');
    }
});

/* After edit/delete, remove stale rows from report tables */

function refreshVisibleResults() {
    ['reportBody'].forEach((id) => {
        const body = $(id);

        if (body.innerHTML.trim() !== '') {
            body.innerHTML = `
                <tr>
                    <td colspan="8">
                        <div class="empty-state">
                            Data changed - please run the report again
                        </div>
                    </td>
                </tr>`;
        }
    });
}

/* ---------- Search by ID ---------- */

$('idSearchForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();

    const raw = $('searchId').value.trim().replace(/^#/, '');

    if (!/^\d+$/.test(raw) || Number(raw) < 1) {
        toast('Enter a valid positive Patient ID', 'warning');
        return;
    }

    const id = Number(raw);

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
    $('reportTitle').textContent =
        `${title} (${patients.length} result${patients.length === 1 ? '' : 's'})`;

    $('reportCountTable').classList.add('d-none');

    $('reportPatientsTable').classList.remove('d-none');

    renderPatients('reportBody', patients);
}

$('dateForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();

    const start = $('repStart').value;
    const end = $('repEnd').value;

    if (!start || !end) {
        toast('Select both From and To dates', 'warning');
        return;
    }

    if (start > end) {
        toast('From date must not be after To date', 'warning');
        return;
    }

    try {
        const list = await api(
            `/reports/admissions?${new URLSearchParams({ start, end })}`
        );

        showReport(`Admissions from ${start} to ${end}`, list);
    } catch (e) {
        toast(e.message, 'danger');
    }
});

$('ailmentForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();

    const { value: q, isOther } = readDiseaseControl(
        'repAilment',
        'repAilmentOther'
    );

    if (!q) {
        toast(
            isOther
                ? 'Enter a custom disease keyword to search'
                : 'Select a disease to search',
            'warning'
        );
        return;
    }

    try {
        const list = await api(
            `/reports/ailment?${new URLSearchParams({ ailment: q })}`
        );

        showReport(`Disease matching "${q}"`, list);
    } catch (e) {
        toast(e.message, 'danger');
    }
});

$('doctorForm').addEventListener('submit', async (ev) => {
    ev.preventDefault();

    const q = $('repDoctor').value.trim();

    if (!q) {
        toast('Select a doctor name', 'warning');
        return;
    }

    try {
        const list = await api(
            `/reports/doctor?${new URLSearchParams({ doctor: q })}`
        );

        showReport(`Patients of ${q}`, list);
    } catch (e) {
        toast(e.message, 'danger');
    }
});

$('doctorCountBtn').addEventListener('click', async () => {
    try {
        const counts = await api('/reports/doctor-count');

        $('reportTitle').textContent = 'Doctor-wise Patient Count';

        $('reportPatientsTable').classList.add('d-none');

        $('reportCountTable').classList.remove('d-none');

        renderCounts('reportCountBody', counts);
    } catch (e) {
        toast(e.message, 'danger');
    }
});

/* ---------- Dropdown events ---------- */

$('pAilment').addEventListener('change', () =>
    toggleOtherDisease(
        'pAilment',
        'pAilmentOtherWrap',
        'pAilmentOther',
        true
    )
);

$('eAilment').addEventListener('change', () =>
    toggleOtherDisease(
        'eAilment',
        'eAilmentOtherWrap',
        'eAilmentOther',
        true
    )
);

$('repAilment').addEventListener('change', () =>
    toggleOtherDisease(
        'repAilment',
        'repAilmentOtherWrap',
        'repAilmentOther',
        true
    )
);

/* ---------- Init ---------- */

guardNameInput($('pName'));
guardNameInput($('eName'));

guardAgeInput($('pAge'));
guardAgeInput($('eAge'));

populateDoctorSelect($('pDoctor'));
populateDoctorSelect($('eDoctor'));
populateDoctorSelect($('repDoctor'));

populateDiseaseSelect($('pAilment'), [], 'Other (Custom)');
populateDiseaseSelect($('eAilment'), [], 'Other (Custom)');

populateDiseaseSelect(
    $('repAilment'),
    [],
    'Other (custom search)'
);

/* Navigation events */

document.querySelectorAll('[data-section]').forEach((el) =>
    el.addEventListener('click', (ev) => {
        ev.preventDefault();

        showSection(el.dataset.section);

        if (el.dataset.focus) {
            $(el.dataset.focus).focus();
        }
    })
);

$('refreshBtn').addEventListener('click', () => {
    $('searchId').value = '';
    $('tableFilter').value = '';

    loadPatients();
});

$('tableFilter').addEventListener('input', applyTableFilter);

$('todayLabel').textContent = new Date().toLocaleDateString(
    undefined,
    {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
    }
);

$('pDate').value = todayISO();
$('pDate').max = todayISO();
$('eDate').max = todayISO();

showSection(
    PAGE_INFO[location.hash.slice(1)]
        ? location.hash.slice(1)
        : 'dashboard',
    true
);

loadPatients();
