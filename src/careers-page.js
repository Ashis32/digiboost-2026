import {
    getVacancies,
    submitApplication,
    MAX_CV_BYTES,
    POSITION_OPTIONS,
    formatFileSize
} from './careers-store.js';

function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

document.addEventListener('DOMContentLoaded', async () => {
    const grid = document.getElementById('careers-vacancy-grid');
    const openCountEl = document.getElementById('careers-open-count');
    const form = document.getElementById('career-application-form');
    const applyBlock = document.getElementById('apply-form');
    if (!grid || !form) return;

    const nameInput = document.getElementById('career-name');
    const emailInput = document.getElementById('career-email');
    const phoneInput = document.getElementById('career-phone');
    const expInput = document.getElementById('career-experience');
    const vacancyTitleInput = document.getElementById('career-vacancy-title');
    const otherWrap = document.getElementById('careers-other-wrap');
    const otherInput = document.getElementById('career-other-position');
    const selectedRolePill = document.getElementById('careers-selected-role-pill');
    const selectedRoleText = document.getElementById('careers-selected-role-text');

    const cvInput = document.getElementById('career-cv');
    const dropzone = document.getElementById('careers-dropzone');
    const dropIdle = document.getElementById('careers-dropzone-idle');
    const dropSelected = document.getElementById('careers-dropzone-selected');
    const fileNameEl = document.getElementById('careers-file-name');
    const fileSizeEl = document.getElementById('careers-file-size');
    const fileRemoveBtn = document.getElementById('careers-file-remove');

    const errorEl = document.getElementById('careers-form-error');
    const submitBtn = document.getElementById('career-submit-btn');
    const successPanel = document.getElementById('careers-success-panel');
    const successNameEl = document.getElementById('careers-success-name');
    const successRoleEl = document.getElementById('careers-success-role');
    const successRefEl = document.getElementById('careers-success-ref');
    const applyAnotherBtn = document.getElementById('careers-apply-another');

    let selectedCvFile = null;

    const showError = (msg) => {
        if (!errorEl) return;
        errorEl.textContent = msg;
        errorEl.hidden = false;
    };

    const clearError = () => {
        if (!errorEl) return;
        errorEl.textContent = '';
        errorEl.hidden = true;
    };

    const syncOtherField = () => {
        const checked = form.querySelector('input[name="position"]:checked');
        const isOther = checked && checked.value === 'Other';
        if (otherWrap) otherWrap.hidden = !isOther;
        if (otherInput) otherInput.required = Boolean(isOther);
    };

    const selectPosition = (position, customPosition = '', vacancyTitle = '') => {
        const standardMatch = POSITION_OPTIONS.includes(position) ? position : 'Other';
        const radio = form.querySelector(`input[name="position"][value="${CSS.escape(standardMatch)}"]`);
        if (radio) radio.checked = true;

        syncOtherField();

        if (standardMatch === 'Other' && otherInput) {
            otherInput.value = customPosition || (position !== 'Other' ? position : '');
        }
        if (vacancyTitleInput) {
            vacancyTitleInput.value = vacancyTitle || '';
        }

        const displayRole = vacancyTitle || (standardMatch === 'Other' ? (customPosition || 'Other') : standardMatch);
        if (selectedRolePill && selectedRoleText && displayRole) {
            selectedRoleText.textContent = displayRole;
            selectedRolePill.hidden = false;
        }
    };

    const setCvFile = (file) => {
        clearError();
        if (!file) {
            selectedCvFile = null;
            if (cvInput) cvInput.value = '';
            if (dropIdle) dropIdle.hidden = false;
            if (dropSelected) dropSelected.hidden = true;
            return;
        }

        const ext = file.name.split('.').pop().toLowerCase();
        if (!['pdf', 'doc', 'docx'].includes(ext)) {
            showError('Unsupported file type. Please upload a PDF, DOC, or DOCX file.');
            setCvFile(null);
            return;
        }

        if (file.size > MAX_CV_BYTES) {
            showError(`Your file is ${formatFileSize(file.size)}. Please upload a CV smaller than 10 MB.`);
            setCvFile(null);
            return;
        }

        selectedCvFile = file;
        if (fileNameEl) fileNameEl.textContent = file.name;
        if (fileSizeEl) fileSizeEl.textContent = formatFileSize(file.size);
        if (dropIdle) dropIdle.hidden = true;
        if (dropSelected) dropSelected.hidden = false;
    };

    // Render active hiring profile cards from store (managed in /admin)
    const renderVacancies = async () => {
        const vacancies = await getVacancies({ onlyActive: true });

        if (openCountEl) {
            openCountEl.textContent = vacancies.length === 1
                ? '1 Open Role'
                : `${vacancies.length} Open Roles`;
        }

        if (!vacancies.length) {
            grid.innerHTML = `
                <div class="careers-empty-vacancies">
                    <i class="fas fa-sparkles"></i>
                    <h3>Always Open to Great Talent</h3>
                    <p>We don't have a specific role listed right now, but we love meeting creative minds. Submit your CV using the application form below!</p>
                    <a href="#apply-form" class="btn btn-primary">Send General Application</a>
                </div>
            `;
            return;
        }

        grid.innerHTML = vacancies.map((vac) => {
            const roleBadge = vac.position === 'Other' && vac.customPosition
                ? vac.customPosition
                : vac.position;
            const skillsHtml = (vac.skills || []).slice(0, 4)
                .map(s => `<span>${escapeHtml(s)}</span>`)
                .join('');

            return `
                <article class="careers-vacancy-card" data-vacancy-id="${escapeHtml(vac.id)}">
                    <div class="cvc-top">
                        <span class="cvc-pos-badge">${escapeHtml(roleBadge)}</span>
                        <span class="cvc-type-badge">${escapeHtml(vac.type || 'Full-Time')}</span>
                    </div>
                    <h3 class="cvc-title">${escapeHtml(vac.title)}</h3>
                    <div class="cvc-meta">
                        <span><i class="fas fa-location-dot"></i> ${escapeHtml(vac.location || 'Bhubaneswar, Odisha')}</span>
                        <span><i class="fas fa-briefcase"></i> ${escapeHtml(vac.experience || 'Open')}</span>
                    </div>
                    <p class="cvc-summary">${escapeHtml(vac.summary)}</p>
                    ${skillsHtml ? `<div class="cvc-skills">${skillsHtml}</div>` : ''}
                    <a href="?position=${encodeURIComponent(vac.position)}#apply-form"
                       class="btn btn-primary cvc-apply-btn"
                       data-position="${escapeHtml(vac.position)}"
                       data-custom="${escapeHtml(vac.customPosition || '')}"
                       data-title="${escapeHtml(vac.title)}">
                        Apply for this Role <i class="fas fa-arrow-right"></i>
                    </a>
                </article>
            `;
        }).join('');

        grid.querySelectorAll('.cvc-apply-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                const pos = btn.dataset.position;
                const custom = btn.dataset.custom;
                const title = btn.dataset.title;

                selectPosition(pos, custom, title);

                // Reset success view if user submits again
                if (successPanel && !successPanel.hidden) {
                    successPanel.hidden = true;
                    form.hidden = false;
                }

                // Update URL cleanly without reloading
                const url = new URL(window.location.href);
                url.searchParams.set('position', pos);
                if (title) url.searchParams.set('role', title);
                url.hash = 'apply-form';
                window.history.replaceState({}, '', url.toString());

                if (applyBlock) {
                    applyBlock.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
                setTimeout(() => nameInput && nameInput.focus({ preventScroll: true }), 450);
            });
        });
    };

    // Wire position radio changes
    form.querySelectorAll('input[name="position"]').forEach(radio => {
        radio.addEventListener('change', () => {
            syncOtherField();
            clearError();
        });
    });

    // Wire CV input & drag/drop
    if (cvInput) {
        cvInput.addEventListener('change', () => {
            const file = cvInput.files && cvInput.files[0];
            if (file) setCvFile(file);
        });
    }

    if (dropzone) {
        ['dragenter', 'dragover'].forEach(evt => {
            dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                dropzone.classList.add('is-dragover');
            });
        });
        ['dragleave', 'drop'].forEach(evt => {
            dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                dropzone.classList.remove('is-dragover');
            });
        });
        dropzone.addEventListener('drop', (e) => {
            const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
            if (file) setCvFile(file);
        });
    }

    if (fileRemoveBtn) {
        fileRemoveBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setCvFile(null);
        });
    }

    // Handle Form Submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearError();

        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const phone = phoneInput.value.trim();
        const experience = expInput.value.trim();
        const posRadio = form.querySelector('input[name="position"]:checked');
        const position = posRadio ? posRadio.value : '';
        const otherPosition = otherInput ? otherInput.value.trim() : '';

        if (!name) return showError('Please enter your full name.');
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return showError('Please enter a valid Email ID.');
        }
        if (!phone || phone.replace(/\D/g, '').length < 7) {
            return showError('Please enter a valid Phone Number.');
        }
        if (!position) {
            return showError('Please select the position you are applying for.');
        }
        if (position === 'Other' && !otherPosition) {
            return showError('Please specify the position under Other.');
        }
        if (!experience) {
            return showError('Please enter your work experience.');
        }
        if (!selectedCvFile) {
            return showError('Please upload your CV (PDF, DOC, or DOCX — less than 10 MB).');
        }

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = 'Submitting... <i class="fas fa-spinner fa-spin" style="margin-left: 8px;"></i>';
        }

        try {
            const saved = await submitApplication({
                name,
                email,
                phone,
                position,
                otherPosition,
                vacancyTitle: vacancyTitleInput ? vacancyTitleInput.value : '',
                experience
            }, selectedCvFile);

            const roleLabel = saved.position === 'Other' && saved.otherPosition
                ? `Other: ${saved.otherPosition}`
                : saved.position;

            if (successNameEl) successNameEl.textContent = saved.name;
            if (successRoleEl) successRoleEl.textContent = saved.vacancyTitle || roleLabel;
            if (successRefEl) successRefEl.textContent = saved.id;

            form.hidden = true;
            if (successPanel) successPanel.hidden = false;
        } catch (err) {
            showError(err && err.message ? err.message : 'Something went wrong. Please try again.');
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = 'Submit Application <i class="fas fa-arrow-right" style="margin-left: 8px;"></i>';
            }
        }
    });

    if (applyAnotherBtn) {
        applyAnotherBtn.addEventListener('click', () => {
            form.reset();
            setCvFile(null);
            syncOtherField();
            if (vacancyTitleInput) vacancyTitleInput.value = '';
            if (selectedRolePill) selectedRolePill.hidden = true;
            if (successPanel) successPanel.hidden = true;
            form.hidden = false;
            clearError();
        });
    }

    // Live-sync if admin edits vacancies in another tab
    window.addEventListener('storage', (e) => {
        if (e.key === 'digiboost_career_vacancies_v1') {
            renderVacancies();
        }
    });

    await renderVacancies();

    // Check URL query parameters (?position=...&role=...) for direct redirects
    const params = new URLSearchParams(window.location.search);
    const qPos = params.get('position');
    const qRole = params.get('role');
    if (qPos) {
        selectPosition(qPos, params.get('custom') || '', qRole || '');
    }
});
