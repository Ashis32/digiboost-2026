import './admin.css';
import {
    signInAdmin,
    isAdminAuthenticated,
    signOutAdmin,
    getVacancies,
    seedDefaultVacancies,
    saveVacancy,
    setVacancyActive,
    deleteVacancy,
    getApplications,
    updateApplicationStatus,
    deleteApplication,
    getCvBlob,
    formatFileSize
} from './careers-store.js';

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function formatDate(iso) {
    if (!iso) return '—';
    try {
        return new Date(iso).toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return iso;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const loginView = document.getElementById('admin-login-view');
    const dashboardView = document.getElementById('admin-dashboard-view');
    const loginForm = document.getElementById('admin-login-form');
    const emailInput = document.getElementById('admin-email');
    const passInput = document.getElementById('admin-password');
    const togglePassBtn = document.getElementById('admin-toggle-pass');
    const loginError = document.getElementById('admin-login-error');
    const loginBtn = document.getElementById('admin-login-btn');
    const logoutBtn = document.getElementById('admin-logout-btn');
    const toastEl = document.getElementById('admin-toast');

    // KPIs
    const kpiTotalApps = document.getElementById('kpi-total-apps');
    const kpiNewApps = document.getElementById('kpi-new-apps');
    const kpiShortlistedApps = document.getElementById('kpi-shortlisted-apps');
    const kpiActiveVacancies = document.getElementById('kpi-active-vacancies');
    const tabBadgeApps = document.getElementById('tab-badge-apps');
    const tabBadgeVacancies = document.getElementById('tab-badge-vacancies');

    // Tabs
    const tabButtons = document.querySelectorAll('.admin-tab');
    const panelApps = document.getElementById('panel-applications');
    const panelVacancies = document.getElementById('panel-vacancies');

    // Applications controls
    const appSearch = document.getElementById('app-search');
    const appFilterPos = document.getElementById('app-filter-position');
    const appFilterStatus = document.getElementById('app-filter-status');
    const appExportCsvBtn = document.getElementById('app-export-csv');
    const appsTbody = document.getElementById('admin-apps-tbody');
    const appsEmpty = document.getElementById('admin-apps-empty');

    // Vacancy form controls
    const vacForm = document.getElementById('admin-vacancy-form');
    const vacFormHeading = document.getElementById('vac-form-heading');
    const vacCancelEditBtn = document.getElementById('vac-cancel-edit');
    const vacIdInput = document.getElementById('vac-id');
    const vacTitleInput = document.getElementById('vac-title');
    const vacPosSelect = document.getElementById('vac-position');
    const vacCustomPosWrap = document.getElementById('vac-custom-pos-wrap');
    const vacCustomPosInput = document.getElementById('vac-custom-position');
    const vacTypeSelect = document.getElementById('vac-type');
    const vacLocationInput = document.getElementById('vac-location');
    const vacExpInput = document.getElementById('vac-experience');
    const vacSummaryInput = document.getElementById('vac-summary');
    const vacSkillsInput = document.getElementById('vac-skills');
    const vacActiveCheck = document.getElementById('vac-active');
    const vacSubmitBtn = document.getElementById('vac-submit-btn');
    const vacListEl = document.getElementById('admin-vacancies-list');

    let allApplications = [];
    let allVacancies = [];
    let toastTimer;

    const showToast = (message) => {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
    };

    // Runs a Firebase action and tells the admin if it fails. Resolves to true on success.
    const attempt = async (action, failureMessage) => {
        try {
            await action();
            return true;
        } catch (err) {
            console.error(err);
            showToast(failureMessage);
            return false;
        }
    };

    const showView = (authenticated) => {
        if (loginView) loginView.hidden = authenticated;
        if (dashboardView) dashboardView.hidden = !authenticated;
        if (authenticated) {
            refreshDashboard();
        } else if (passInput) {
            passInput.value = '';
            setTimeout(() => (emailInput.value ? passInput : emailInput).focus(), 50);
        }
    };

    // Password eye toggle
    if (togglePassBtn && passInput) {
        togglePassBtn.addEventListener('click', () => {
            const isHidden = passInput.type === 'password';
            passInput.type = isHidden ? 'text' : 'password';
            togglePassBtn.innerHTML = isHidden
                ? '<i class="fas fa-eye-slash"></i>'
                : '<i class="fas fa-eye"></i>';
        });
    }

    // Login submission
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            if (loginError) loginError.hidden = true;

            loginBtn.disabled = true;
            loginBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Verifying...';

            try {
                await signInAdmin(emailInput.value.trim(), passInput.value);
                showView(true);
                showToast('Welcome back, Admin.');
            } catch (err) {
                loginError.textContent = err.message;
                loginError.hidden = false;
                passInput.select();
            } finally {
                loginBtn.disabled = false;
                loginBtn.innerHTML = '<i class="fas fa-lock-open"></i> Sign In to Dashboard';
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
            await signOutAdmin();
            allApplications = [];
            allVacancies = [];
            renderApplications();
            renderVacancies();
            showView(false);
            showToast('Signed out.');
        });
    }

    // Tab switching
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
            const target = btn.dataset.tab;
            if (panelApps) panelApps.hidden = target !== 'applications';
            if (panelVacancies) panelVacancies.hidden = target !== 'vacancies';
        });
    });

    // Update KPI counters
    const updateKpis = () => {
        const totalApps = allApplications.length;
        const newApps = allApplications.filter(a => (a.status || 'New') === 'New').length;
        const shortlisted = allApplications.filter(a => ['Shortlisted', 'Interview'].includes(a.status)).length;
        const activeVacs = allVacancies.filter(v => v.active !== false).length;

        if (kpiTotalApps) kpiTotalApps.textContent = totalApps;
        if (kpiNewApps) kpiNewApps.textContent = newApps;
        if (kpiShortlistedApps) kpiShortlistedApps.textContent = shortlisted;
        if (kpiActiveVacancies) kpiActiveVacancies.textContent = activeVacs;
        if (tabBadgeApps) tabBadgeApps.textContent = totalApps;
        if (tabBadgeVacancies) tabBadgeVacancies.textContent = allVacancies.length;
    };

    // Render Applications Table
    const getFilteredApplications = () => {
        const q = (appSearch ? appSearch.value : '').trim().toLowerCase();
        const pos = appFilterPos ? appFilterPos.value : 'all';
        const status = appFilterStatus ? appFilterStatus.value : 'all';

        return allApplications.filter(app => {
            if (pos !== 'all' && app.position !== pos) return false;
            if (status !== 'all' && (app.status || 'New') !== status) return false;
            if (q) {
                const hay = [
                    app.id,
                    app.name,
                    app.email,
                    app.phone,
                    app.position,
                    app.otherPosition,
                    app.vacancyTitle,
                    app.experience,
                    app.cvName
                ].join(' ').toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    };

    const renderApplications = () => {
        const rows = getFilteredApplications();
        if (!appsTbody) return;

        if (!rows.length) {
            appsTbody.innerHTML = '';
            if (appsEmpty) appsEmpty.hidden = false;
            return;
        }
        if (appsEmpty) appsEmpty.hidden = true;

        appsTbody.innerHTML = rows.map(app => {
            const status = app.status || 'New';
            const posDisplay = app.position === 'Other' && app.otherPosition
                ? `Other: ${app.otherPosition}`
                : app.position;

            return `
                <tr>
                    <td>
                        <div class="admin-applicant-name">${escapeHtml(app.name)}</div>
                        <div class="admin-applicant-ref">${escapeHtml(app.id)}</div>
                    </td>
                    <td>
                        <a href="mailto:${escapeHtml(app.email)}" class="admin-contact-link">${escapeHtml(app.email)}</a>
                        <a href="tel:${escapeHtml(app.phone)}" class="admin-contact-sub">${escapeHtml(app.phone)}</a>
                    </td>
                    <td>
                        <span class="admin-pos-pill">${escapeHtml(posDisplay)}</span>
                        ${app.vacancyTitle ? `<div class="admin-vac-sub">${escapeHtml(app.vacancyTitle)}</div>` : ''}
                    </td>
                    <td>${escapeHtml(app.experience)}</td>
                    <td>
                        <button type="button" class="admin-cv-btn" data-cv-app="${escapeHtml(app.id)}">
                            <i class="fas fa-file-arrow-down"></i>
                            <span>${escapeHtml(app.cvName || 'Download CV')}</span>
                            <small>${formatFileSize(app.cvSize)}</small>
                        </button>
                    </td>
                    <td>
                        <select class="admin-status-select status-${status.toLowerCase()}" data-app-id="${escapeHtml(app.id)}" aria-label="Application status">
                            <option value="New" ${status === 'New' ? 'selected' : ''}>New</option>
                            <option value="Shortlisted" ${status === 'Shortlisted' ? 'selected' : ''}>Shortlisted</option>
                            <option value="Interview" ${status === 'Interview' ? 'selected' : ''}>Interview</option>
                            <option value="Rejected" ${status === 'Rejected' ? 'selected' : ''}>Rejected</option>
                        </select>
                    </td>
                    <td class="admin-date-cell">${formatDate(app.submittedAt)}</td>
                    <td class="text-right">
                        <button type="button" class="admin-icon-btn admin-icon-danger" data-delete-app="${escapeHtml(app.id)}" title="Delete application" aria-label="Delete application">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');

        // Bind CV download/preview
        appsTbody.querySelectorAll('.admin-cv-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                const app = allApplications.find(a => a.id === btn.dataset.cvApp);
                let blob;
                btn.disabled = true;
                const ok = await attempt(async () => { blob = await getCvBlob(app); }, 'Could not download this CV. Please try again.');
                btn.disabled = false;
                if (!ok) return;
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = app.cvName || 'candidate-cv.pdf';
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(url), 5000);
            });
        });

        // Bind status updates
        appsTbody.querySelectorAll('.admin-status-select').forEach(sel => {
            sel.addEventListener('change', async () => {
                const id = sel.dataset.appId;
                const nextStatus = sel.value;
                const app = allApplications.find(a => a.id === id);
                const ok = await attempt(() => updateApplicationStatus(id, nextStatus), 'Status was not saved. Please try again.');
                if (!ok) {
                    sel.value = app.status;
                    return;
                }
                app.status = nextStatus;
                sel.className = `admin-status-select status-${nextStatus.toLowerCase()}`;
                updateKpis();
                showToast(`Status updated to ${nextStatus}.`);
            });
        });

        // Bind delete
        appsTbody.querySelectorAll('[data-delete-app]').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (!confirm('Delete this application and its uploaded CV?')) return;
                const app = allApplications.find(a => a.id === btn.dataset.deleteApp);
                if (!await attempt(() => deleteApplication(app), 'Application was not deleted. Please try again.')) return;
                allApplications = allApplications.filter(a => a !== app);
                updateKpis();
                renderApplications();
                showToast('Application deleted.');
            });
        });
    };

    // Export CSV
    if (appExportCsvBtn) {
        appExportCsvBtn.addEventListener('click', () => {
            const rows = getFilteredApplications();
            if (!rows.length) {
                showToast('No applications to export.');
                return;
            }
            const headers = ['ID', 'Name', 'Email ID', 'Phone Number', 'Position', 'Other Position', 'Vacancy Card', 'Experience', 'CV File', 'Status', 'Submitted At'];
            // Text typed by applicants must not run as a formula when opened in Excel or Sheets
            const csvEscape = (v) => {
                const text = String(v || '');
                const safe = /^[=+\-@\t\r]/.test(text) && !/^\+?[\d\s()-]+$/.test(text) ? `'${text}` : text;
                return `"${safe.replace(/"/g, '""')}"`;
            };
            const lines = [
                headers.join(','),
                ...rows.map(r => [
                    r.id, r.name, r.email, r.phone, r.position,
                    r.otherPosition, r.vacancyTitle, r.experience,
                    r.cvName, r.status, r.submittedAt
                ].map(csvEscape).join(','))
            ];
            const blob = new Blob(['\uFEFF', lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `digiboost-applications-${new Date().toISOString().slice(0, 10)}.csv`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
            showToast(`Exported ${rows.length} applications.`);
        });
    }

    if (appSearch) appSearch.addEventListener('input', renderApplications);
    if (appFilterPos) appFilterPos.addEventListener('change', renderApplications);
    if (appFilterStatus) appFilterStatus.addEventListener('change', renderApplications);

    // Vacancy Form Logic
    const syncVacCustomPos = () => {
        const isOther = vacPosSelect && vacPosSelect.value === 'Other';
        if (vacCustomPosWrap) vacCustomPosWrap.hidden = !isOther;
        if (vacCustomPosInput) vacCustomPosInput.required = Boolean(isOther);
    };

    const resetVacancyForm = () => {
        if (!vacForm) return;
        vacForm.reset();
        vacIdInput.value = '';
        vacLocationInput.value = 'Bhubaneswar, Odisha';
        vacActiveCheck.checked = true;
        syncVacCustomPos();
        if (vacFormHeading) vacFormHeading.innerHTML = '<i class="fas fa-plus-circle"></i> Add Vacancy Card';
        if (vacSubmitBtn) vacSubmitBtn.innerHTML = '<i class="fas fa-plus"></i> Add Vacancy to Careers Page';
        if (vacCancelEditBtn) vacCancelEditBtn.hidden = true;
    };

    const populateVacancyEdit = (vac) => {
        vacIdInput.value = vac.id;
        vacTitleInput.value = vac.title || '';
        vacPosSelect.value = vac.position || 'Other';
        vacCustomPosInput.value = vac.customPosition || '';
        vacTypeSelect.value = vac.type || 'Full-Time';
        vacLocationInput.value = vac.location || 'Bhubaneswar, Odisha';
        vacExpInput.value = vac.experience || '';
        vacSummaryInput.value = vac.summary || '';
        vacSkillsInput.value = (vac.skills || []).join(', ');
        vacActiveCheck.checked = vac.active !== false;
        syncVacCustomPos();

        if (vacFormHeading) vacFormHeading.innerHTML = '<i class="fas fa-pen"></i> Edit Vacancy Card';
        if (vacSubmitBtn) vacSubmitBtn.innerHTML = '<i class="fas fa-check"></i> Save Changes';
        if (vacCancelEditBtn) vacCancelEditBtn.hidden = false;
        vacTitleInput.focus();
    };

    if (vacPosSelect) vacPosSelect.addEventListener('change', syncVacCustomPos);
    if (vacCancelEditBtn) vacCancelEditBtn.addEventListener('click', resetVacancyForm);

    if (vacForm) {
        vacForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const isEdit = Boolean(vacIdInput.value);

            vacSubmitBtn.disabled = true;
            const ok = await attempt(() => saveVacancy({
                id: vacIdInput.value,
                title: vacTitleInput.value.trim(),
                position: vacPosSelect.value,
                customPosition: vacPosSelect.value === 'Other' ? vacCustomPosInput.value.trim() : '',
                type: vacTypeSelect.value,
                location: vacLocationInput.value.trim() || 'Bhubaneswar, Odisha',
                experience: vacExpInput.value.trim() || '0–2 Years',
                summary: vacSummaryInput.value.trim(),
                skills: vacSkillsInput.value,
                active: vacActiveCheck.checked
            }), 'Vacancy was not saved. Please try again.');
            vacSubmitBtn.disabled = false;
            if (!ok) return;

            resetVacancyForm();
            await refreshDashboard();
            showToast(isEdit ? 'Vacancy card updated.' : 'New vacancy added to Careers page!');
        });
    }

    const renderVacancies = () => {
        if (!vacListEl) return;
        if (!allVacancies.length) {
            vacListEl.innerHTML = `
                <div class="admin-empty-state">
                    <i class="fas fa-briefcase"></i>
                    <h3>No Vacancy Cards Yet</h3>
                    <p>Use the form on the left to add open roles to the Careers page.</p>
                </div>
            `;
            return;
        }

        vacListEl.innerHTML = allVacancies.map(vac => {
            const isActive = vac.active !== false;
            const roleBadge = vac.position === 'Other' && vac.customPosition
                ? `Other: ${vac.customPosition}`
                : vac.position;
            const skillsHtml = (vac.skills || []).map(s => `<span>${escapeHtml(s)}</span>`).join('');

            return `
                <article class="admin-vac-card ${isActive ? '' : 'is-paused'}">
                    <div class="admin-vac-card-top">
                        <div class="admin-vac-badges">
                            <span class="admin-pos-pill">${escapeHtml(roleBadge)}</span>
                            <span class="admin-live-badge ${isActive ? 'is-live' : 'is-off'}">
                                ${isActive ? 'Live on Careers' : 'Paused'}
                            </span>
                        </div>
                        <div class="admin-vac-actions">
                            <button type="button" class="admin-icon-btn" data-toggle-vac="${escapeHtml(vac.id)}" title="${isActive ? 'Pause vacancy' : 'Publish vacancy'}">
                                <i class="fas ${isActive ? 'fa-eye-slash' : 'fa-eye'}"></i>
                            </button>
                            <button type="button" class="admin-icon-btn" data-edit-vac="${escapeHtml(vac.id)}" title="Edit vacancy">
                                <i class="fas fa-pen"></i>
                            </button>
                            <button type="button" class="admin-icon-btn admin-icon-danger" data-delete-vac="${escapeHtml(vac.id)}" title="Delete vacancy">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>

                    <h3>${escapeHtml(vac.title)}</h3>
                    <div class="admin-vac-meta">
                        <span><i class="fas fa-clock"></i> ${escapeHtml(vac.type || 'Full-Time')}</span>
                        <span><i class="fas fa-location-dot"></i> ${escapeHtml(vac.location || 'Bhubaneswar, Odisha')}</span>
                        <span><i class="fas fa-briefcase"></i> ${escapeHtml(vac.experience || 'Open')}</span>
                    </div>
                    <p>${escapeHtml(vac.summary)}</p>
                    ${skillsHtml ? `<div class="admin-vac-skills">${skillsHtml}</div>` : ''}
                </article>
            `;
        }).join('');

        vacListEl.querySelectorAll('[data-toggle-vac]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const vac = allVacancies.find(v => v.id === btn.dataset.toggleVac);
                const active = vac.active === false;
                if (!await attempt(() => setVacancyActive(vac.id, active), 'Vacancy was not updated. Please try again.')) return;
                await refreshDashboard();
                showToast(active ? 'Vacancy published to Careers page.' : 'Vacancy paused.');
            });
        });

        vacListEl.querySelectorAll('[data-edit-vac]').forEach(btn => {
            btn.addEventListener('click', () => {
                const target = allVacancies.find(v => v.id === btn.dataset.editVac);
                if (target) populateVacancyEdit(target);
            });
        });

        vacListEl.querySelectorAll('[data-delete-vac]').forEach(btn => {
            btn.addEventListener('click', async () => {
                if (!confirm('Remove this vacancy card from the Careers page?')) return;
                if (!await attempt(() => deleteVacancy(btn.dataset.deleteVac), 'Vacancy was not removed. Please try again.')) return;
                await refreshDashboard();
                showToast('Vacancy removed.');
            });
        });
    };

    const refreshDashboard = () => attempt(async () => {
        await seedDefaultVacancies();
        [allApplications, allVacancies] = await Promise.all([getApplications(), getVacancies()]);
        updateKpis();
        renderApplications();
        renderVacancies();
    }, 'Could not load the latest data. Check your connection and reload.');

    // Pick up new applications when the admin returns to this tab
    document.addEventListener('visibilitychange', async () => {
        if (document.hidden || dashboardView.hidden) return;
        await attempt(async () => {
            if (await isAdminAuthenticated()) await refreshDashboard();
            else showView(false);
        }, 'Could not load the latest data. Check your connection and reload.');
    });

    // Initial auth check
    isAdminAuthenticated()
        .catch((err) => {
            console.error(err);
            return false;
        })
        .then(showView);
});
