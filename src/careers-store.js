/**
 * Digiboost Careers Data & Auth Store (Firebase-Ready Adapter)
 * ------------------------------------------------------------------
 * Currently backed by localStorage (metadata) + IndexedDB (CV files up to 10 MB)
 * so both `/careers/` and `/admin/` work seamlessly right away.
 *
 * When connecting Firebase later:
 *   1. Initialize Firebase (`initializeApp`, `getFirestore`, `getStorage`, `getAuth`)
 *      using the `VITE_FIREBASE_*` keys in `.env`.
 *   2. Replace the internal bodies of `getVacancies`, `saveVacancy`, `deleteVacancy`,
 *      `getApplications`, `submitApplication`, `updateApplicationStatus`,
 *      `deleteApplication`, and `getCvFile` with Firestore + Storage calls.
 *   3. Optionally replace `verifyAdminPassword` with Firebase Auth `signInWithEmailAndPassword`.
 */

export const POSITION_OPTIONS = [
    'SMM',
    'Graphic Designer',
    'Video Editor',
    'Cinematography',
    'SEO',
    'Other'
];

export const MAX_CV_BYTES = 10 * 1024 * 1024; // 10 MB

const STORAGE_KEYS = {
    VACANCIES: 'digiboost_career_vacancies_v1',
    APPLICATIONS: 'digiboost_career_applications_v1',
    SEEDED: 'digiboost_career_seeded_v1',
    ADMIN_SESSION: 'digiboost_admin_session_v1'
};

const IDB_NAME = 'digiboost_careers_files_db';
const IDB_STORE = 'cv_files';
const SESSION_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

const DEFAULT_VACANCIES = [
    {
        id: 'vac-smm-01',
        title: 'Social Media Executive (SMM)',
        position: 'SMM',
        customPosition: '',
        type: 'Full-Time',
        location: 'Bhubaneswar, Odisha',
        experience: '1–3 Years',
        summary: 'Plan monthly content calendars, craft scroll-stopping reel scripts, manage client Instagram & LinkedIn handles, and grow brand communities.',
        skills: ['Content Strategy', 'Instagram Reels', 'Copywriting', 'Analytics'],
        active: true,
        createdAt: '2026-12-01T10:00:00.000Z'
    },
    {
        id: 'vac-gd-02',
        title: 'Graphic Designer',
        position: 'Graphic Designer',
        customPosition: '',
        type: 'Full-Time',
        location: 'Bhubaneswar, Odisha',
        experience: '1–2 Years',
        summary: 'Design standout social creatives, brand identity systems, campaign carousels, and ad visuals that elevate brands across Odisha and beyond.',
        skills: ['Photoshop', 'Illustrator', 'Figma', 'Brand Design'],
        active: true,
        createdAt: '2026-12-02T10:00:00.000Z'
    },
    {
        id: 'vac-ve-03',
        title: 'Video Editor & Motion Artist',
        position: 'Video Editor',
        customPosition: '',
        type: 'Full-Time',
        location: 'Bhubaneswar, Odisha',
        experience: '1–3 Years',
        summary: 'Edit fast-paced Instagram Reels, brand documentaries, and ad commercials with crisp pacing, sound design, and motion graphics.',
        skills: ['Premiere Pro', 'After Effects', 'DaVinci Resolve', 'Reels Pacing'],
        active: true,
        createdAt: '2026-12-03T10:00:00.000Z'
    },
    {
        id: 'vac-cin-04',
        title: 'Cinematographer',
        position: 'Cinematography',
        customPosition: '',
        type: 'Full-Time',
        location: 'Bhubaneswar, Odisha',
        experience: '1–4 Years',
        summary: 'Lead on-location commercial shoots, frame cinematic brand visuals, manage lighting setups, and collaborate with editors from storyboard to cut.',
        skills: ['Camera Framing', 'Lighting', 'Commercial Shoots', 'Gimbal'],
        active: true,
        createdAt: '2026-12-04T10:00:00.000Z'
    },
    {
        id: 'vac-seo-05',
        title: 'SEO Specialist',
        position: 'SEO',
        customPosition: '',
        type: 'Full-Time',
        location: 'Bhubaneswar, Odisha',
        experience: '1–3 Years',
        summary: 'Drive organic search growth through technical audits, local Bhubaneswar SEO, keyword strategy, and conversion-focused content optimization.',
        skills: ['Technical SEO', 'Google Search Console', 'Keyword Research', 'Local SEO'],
        active: true,
        createdAt: '2026-12-05T10:00:00.000Z'
    }
];

/* =========================================================
   1. Pure-JS SHA-256 & Salted Hash Verifier (No Plaintext Password)
   ========================================================= */
function sha256Hex(ascii) {
    const rightRotate = (value, amount) => (value >>> amount) | (value << (32 - amount));
    const maxWord = Math.pow(2, 32);
    const words = [];
    const bytes = new TextEncoder().encode(ascii);
    const bitLength = bytes.length * 8;

    let hash = sha256Hex._h;
    let k = sha256Hex._k;
    if (!hash || !k) {
        hash = [];
        k = [];
        let primeCounter = 0;
        const isComposite = {};
        for (let candidate = 2; primeCounter < 64; candidate++) {
            if (!isComposite[candidate]) {
                for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
                hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
                k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
            }
        }
        sha256Hex._h = hash;
        sha256Hex._k = k;
    }

    hash = hash.slice(0, 8);

    const padded = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(padded.length - 8, Math.floor(bitLength / 0x100000000), false);
    view.setUint32(padded.length - 4, bitLength >>> 0, false);

    for (let i = 0; i < padded.length; i += 4) {
        words.push(view.getUint32(i, false));
    }

    const w = new Array(64);
    for (let j = 0; j < words.length; j += 16) {
        const oldHash = hash.slice(0);
        for (let i = 0; i < 64; i++) {
            if (i < 16) {
                w[i] = words[j + i] | 0;
            } else {
                const w15 = w[i - 15];
                const w2 = w[i - 2];
                const s0 = rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
                const s1 = rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
                w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
            }

            const a = hash[0], b = hash[1], c = hash[2], d = hash[3];
            const e = hash[4], f = hash[5], g = hash[6], h = hash[7];
            const S1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (h + S1 + ch + k[i] + w[i]) | 0;
            const S0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) | 0;

            hash = [
                (temp1 + temp2) | 0,
                a, b, c,
                (d + temp1) | 0,
                e, f, g
            ];
        }
        for (let i = 0; i < 8; i++) {
            hash[i] = (hash[i] + oldHash[i]) | 0;
        }
    }

    let result = '';
    for (let i = 0; i < 8; i++) {
        result += (hash[i] >>> 0).toString(16).padStart(8, '0');
    }
    return result;
}

function timingSafeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
}

export async function verifyAdminPassword(password) {
    const salt = import.meta.env.VITE_ADMIN_SALT || '';
    const expectedHash = import.meta.env.VITE_ADMIN_HASH || '';
    if (!salt || !expectedHash || !password) return false;

    let h = sha256Hex(`${salt}:${password}`);
    for (let i = 0; i < 10000; i++) {
        h = sha256Hex(`${h}:${salt}`);
    }
    return timingSafeEqual(h, expectedHash);
}

export function isAdminAuthenticated() {
    try {
        const raw = sessionStorage.getItem(STORAGE_KEYS.ADMIN_SESSION);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.expiresAt !== 'number') return false;
        if (Date.now() > parsed.expiresAt) {
            sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
            return false;
        }
        return true;
    } catch {
        return false;
    }
}

export function createAdminSession() {
    const payload = {
        loggedInAt: Date.now(),
        expiresAt: Date.now() + SESSION_TTL_MS
    };
    sessionStorage.setItem(STORAGE_KEYS.ADMIN_SESSION, JSON.stringify(payload));
}

export function clearAdminSession() {
    sessionStorage.removeItem(STORAGE_KEYS.ADMIN_SESSION);
}

/* =========================================================
   2. IndexedDB Helper for CV Files (Supports up to 10 MB+)
   ========================================================= */
function openCvDb() {
    return new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) {
            reject(new Error('IndexedDB is unavailable in this browser.'));
            return;
        }
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
            const db = req.result;
            if (!db.objectStoreNames.contains(IDB_STORE)) {
                db.createObjectStore(IDB_STORE, { keyPath: 'id' });
            }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}

async function putCvBlob(id, file) {
    const db = await openCvDb();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put({
            id,
            name: file.name,
            type: file.type || 'application/octet-stream',
            size: file.size,
            blob: file
        });
        tx.oncomplete = () => resolve(id);
        tx.onerror = () => reject(tx.error);
    });
}

export async function getCvFile(cvId) {
    if (!cvId) return null;
    try {
        const db = await openCvDb();
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readonly');
            const req = tx.objectStore(IDB_STORE).get(cvId);
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => reject(req.error);
        });
    } catch {
        return null;
    }
}

async function deleteCvBlob(cvId) {
    if (!cvId) return;
    try {
        const db = await openCvDb();
        await new Promise((resolve, reject) => {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            tx.objectStore(IDB_STORE).delete(cvId);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    } catch {
        // Ignore missing blob errors
    }
}

/* =========================================================
   3. Vacancies Repository (Firebase Collection: `vacancies`)
   ========================================================= */
function ensureSeeded() {
    try {
        if (!localStorage.getItem(STORAGE_KEYS.SEEDED)) {
            if (!localStorage.getItem(STORAGE_KEYS.VACANCIES)) {
                localStorage.setItem(STORAGE_KEYS.VACANCIES, JSON.stringify(DEFAULT_VACANCIES));
            }
            localStorage.setItem(STORAGE_KEYS.SEEDED, '1');
        }
    } catch {
        // Storage unavailable
    }
}

export async function getVacancies({ onlyActive = false } = {}) {
    ensureSeeded();
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.VACANCIES);
        const list = raw ? JSON.parse(raw) : [];
        const sorted = Array.isArray(list)
            ? list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
            : [];
        return onlyActive ? sorted.filter(v => v.active !== false) : sorted;
    } catch {
        return onlyActive ? DEFAULT_VACANCIES.filter(v => v.active) : [...DEFAULT_VACANCIES];
    }
}

export async function saveVacancy(vacancyData) {
    const list = await getVacancies();
    const now = new Date().toISOString();
    const skills = Array.isArray(vacancyData.skills)
        ? vacancyData.skills.filter(Boolean)
        : String(vacancyData.skills || '')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);

    if (vacancyData.id) {
        const idx = list.findIndex(v => v.id === vacancyData.id);
        if (idx !== -1) {
            list[idx] = {
                ...list[idx],
                ...vacancyData,
                skills,
                updatedAt: now
            };
            localStorage.setItem(STORAGE_KEYS.VACANCIES, JSON.stringify(list));
            return list[idx];
        }
    }

    const created = {
        id: `vac-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: String(vacancyData.title || '').trim(),
        position: vacancyData.position || 'Other',
        customPosition: String(vacancyData.customPosition || '').trim(),
        type: vacancyData.type || 'Full-Time',
        location: String(vacancyData.location || 'Bhubaneswar, Odisha').trim(),
        experience: String(vacancyData.experience || '0–2 Years').trim(),
        summary: String(vacancyData.summary || '').trim(),
        skills,
        active: vacancyData.active !== false,
        createdAt: now,
        updatedAt: now
    };
    list.unshift(created);
    localStorage.setItem(STORAGE_KEYS.VACANCIES, JSON.stringify(list));
    return created;
}

export async function toggleVacancyStatus(id) {
    const list = await getVacancies();
    const target = list.find(v => v.id === id);
    if (!target) return null;
    target.active = !target.active;
    target.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEYS.VACANCIES, JSON.stringify(list));
    return target;
}

export async function deleteVacancy(id) {
    const list = await getVacancies();
    const next = list.filter(v => v.id !== id);
    localStorage.setItem(STORAGE_KEYS.VACANCIES, JSON.stringify(next));
    return true;
}

/* =========================================================
   4. Applications Repository (Firebase Collection: `applications`)
   ========================================================= */
export async function getApplications() {
    try {
        const raw = localStorage.getItem(STORAGE_KEYS.APPLICATIONS);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list)
            ? list.sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0))
            : [];
    } catch {
        return [];
    }
}

export async function submitApplication(formData, cvFile) {
    if (!cvFile) {
        throw new Error('Please upload your CV (less than 10 MB).');
    }
    if (cvFile.size > MAX_CV_BYTES) {
        throw new Error('CV file exceeds the 10 MB limit. Please upload a smaller file.');
    }

    const appId = `APP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
    const cvId = `cv-${appId}`;

    await putCvBlob(cvId, cvFile);

    const record = {
        id: appId,
        name: String(formData.name || '').trim(),
        email: String(formData.email || '').trim(),
        phone: String(formData.phone || '').trim(),
        position: formData.position || 'Other',
        otherPosition: formData.position === 'Other' ? String(formData.otherPosition || '').trim() : '',
        vacancyTitle: String(formData.vacancyTitle || '').trim(),
        experience: String(formData.experience || '').trim(),
        cvId,
        cvName: cvFile.name,
        cvSize: cvFile.size,
        cvType: cvFile.type || 'application/octet-stream',
        status: 'New',
        submittedAt: new Date().toISOString()
    };

    const existing = await getApplications();
    existing.unshift(record);
    localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(existing));
    return record;
}

export async function updateApplicationStatus(id, status) {
    const list = await getApplications();
    const item = list.find(a => a.id === id);
    if (!item) return null;
    item.status = status;
    localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(list));
    return item;
}

export async function deleteApplication(id) {
    const list = await getApplications();
    const target = list.find(a => a.id === id);
    if (target && target.cvId) {
        await deleteCvBlob(target.cvId);
    }
    const next = list.filter(a => a.id !== id);
    localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(next));
    return true;
}

export function formatFileSize(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
