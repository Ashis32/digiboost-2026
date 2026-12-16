/**
 * Digiboost Careers Data & Auth Store (Firebase)
 * ------------------------------------------------------------------
 * Auth       Firebase Authentication (email + password). An account is an admin
 *            only if a document `admins/{uid}` exists in Firestore.
 * Data       Firestore collections `vacancies` and `applications`.
 * CV files   Split into parts under `applications/{id}/cv/{part}`, so the project
 *            can stay on Firebase's free plan (Firebase Storage needs billing).
 *
 * Access is enforced by `firestore.rules`, not by this file. After editing the
 * rules, publish them in Firebase console > Firestore Database > Rules.
 */

import { initializeApp } from 'firebase/app';
import {
    initializeAuth,
    browserSessionPersistence,
    signInWithEmailAndPassword,
    signOut
} from 'firebase/auth';
import {
    getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc,
    writeBatch, query, where, serverTimestamp, Bytes
} from 'firebase/firestore/lite';
import { firebaseConfig } from './firebase-config.js';

const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, { persistence: browserSessionPersistence });
const db = getFirestore(app);

export const POSITION_OPTIONS = [
    'SMM',
    'Graphic Designer',
    'Video Editor',
    'Cinematography',
    'SEO',
    'Other'
];

export const MAX_CV_BYTES = 10 * 1024 * 1024; // 10 MB

const CV_PART_BYTES = 900000; // Firestore documents are limited to 1 MiB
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
   1. Admin sign-in
   ========================================================= */
async function isAdminUser(user) {
    return (await getDoc(doc(db, 'admins', user.uid))).exists();
}

function sessionExpired(user) {
    return Date.now() - new Date(user.metadata.lastSignInTime).getTime() > SESSION_TTL_MS;
}

/** Signs in and confirms admin rights. Throws an Error with a user-facing message. */
export async function signInAdmin(email, password) {
    let user;
    try {
        ({ user } = await signInWithEmailAndPassword(auth, email, password));
    } catch (err) {
        const messages = {
            'auth/too-many-requests': 'Too many failed attempts. Please wait a few minutes and try again.',
            'auth/network-request-failed': 'Could not reach the server. Check your internet connection.',
            'auth/user-disabled': 'This account has been disabled.'
        };
        const credentialErrors = ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email'];
        if (credentialErrors.includes(err.code)) throw new Error('Incorrect email or password. Please try again.');
        console.error(err);
        throw new Error(messages[err.code] || 'Sign-in failed. Please try again.');
    }

    let allowed;
    try {
        allowed = await isAdminUser(user);
    } catch (err) {
        console.error(err);
        await signOut(auth);
        throw new Error('Could not check admin access. Please try again.');
    }
    if (!allowed) {
        await signOut(auth);
        throw new Error('This account does not have admin access.');
    }
}

/** True if a signed-in admin session from this tab is still valid. */
export async function isAdminAuthenticated() {
    await auth.authStateReady();
    const user = auth.currentUser;
    if (!user) return false;
    if (sessionExpired(user)) {
        await signOut(auth);
        return false;
    }
    return isAdminUser(user);
}

export function signOutAdmin() {
    return signOut(auth);
}

/* =========================================================
   2. Vacancies (Firestore collection: `vacancies`)
   ========================================================= */
const byNewest = (field) => (a, b) => new Date(b[field] || 0) - new Date(a[field] || 0);

export async function getVacancies({ onlyActive = false } = {}) {
    const ref = collection(db, 'vacancies');
    const snap = await getDocs(onlyActive ? query(ref, where('active', '==', true)) : ref);
    return snap.docs.map(d => ({ ...d.data(), id: d.id })).sort(byNewest('createdAt'));
}

/** Adds the starter vacancy cards once, the first time an admin opens the panel. */
export async function seedDefaultVacancies() {
    const flag = doc(db, 'settings', 'careers');
    if ((await getDoc(flag)).exists()) return;
    const batch = writeBatch(db);
    DEFAULT_VACANCIES.forEach(({ id, ...data }) => batch.set(doc(db, 'vacancies', id), data));
    batch.set(flag, { seededAt: serverTimestamp() });
    await batch.commit();
}

export async function saveVacancy({ id, ...data }) {
    const now = new Date().toISOString();
    const skills = (Array.isArray(data.skills) ? data.skills : String(data.skills || '').split(','))
        .map(s => s.trim())
        .filter(Boolean);
    const fields = { ...data, skills, updatedAt: now };

    if (id) {
        await updateDoc(doc(db, 'vacancies', id), fields);
    } else {
        await setDoc(doc(collection(db, 'vacancies')), { ...fields, createdAt: now });
    }
}

export async function setVacancyActive(id, active) {
    await updateDoc(doc(db, 'vacancies', id), { active, updatedAt: new Date().toISOString() });
}

export async function deleteVacancy(id) {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'vacancies', id));
    await batch.commit();
}

/* =========================================================
   3. Applications (Firestore collection: `applications`)
   ========================================================= */
const cvPartRef = (appId, index) =>
    doc(db, 'applications', appId, 'cv', String(index).padStart(2, '0'));

function newApplicationId() {
    const random = crypto.getRandomValues(new Uint8Array(6));
    const suffix = Array.from(random, b => (b % 36).toString(36)).join('');
    return `APP-${Date.now().toString(36)}-${suffix}`.toUpperCase();
}

export async function getApplications() {
    const snap = await getDocs(collection(db, 'applications'));
    return snap.docs
        .map(d => {
            const data = d.data();
            const submittedAt = data.submittedAt && typeof data.submittedAt.toDate === 'function'
                ? data.submittedAt.toDate().toISOString()
                : (data.submittedAt || '');
            return { ...data, id: d.id, submittedAt };
        })
        .sort(byNewest('submittedAt'));
}

export async function submitApplication(formData, cvFile) {
    if (!cvFile || !cvFile.size) {
        throw new Error('Please upload your CV (less than 10 MB).');
    }
    if (cvFile.size > MAX_CV_BYTES) {
        throw new Error('CV file exceeds the 10 MB limit. Please upload a smaller file.');
    }

    // Maximum lengths match firestore.rules
    const text = (value, max) => String(value || '').trim().slice(0, max);
    const id = newApplicationId();
    const cvParts = Math.ceil(cvFile.size / CV_PART_BYTES);
    const record = {
        name: text(formData.name, 120),
        email: text(formData.email, 200),
        phone: text(formData.phone, 40),
        position: formData.position || 'Other',
        otherPosition: formData.position === 'Other' ? text(formData.otherPosition, 120) : '',
        vacancyTitle: text(formData.vacancyTitle, 200),
        experience: text(formData.experience, 500),
        cvName: cvFile.name.slice(-255),
        cvSize: cvFile.size,
        cvType: text(cvFile.type || 'application/octet-stream', 150),
        cvParts,
        status: 'New'
    };

    try {
        // CV first: the application only appears in the admin panel once its CV is complete.
        const bytes = new Uint8Array(await cvFile.arrayBuffer());
        for (let i = 0; i < cvParts; i++) {
            const part = bytes.slice(i * CV_PART_BYTES, (i + 1) * CV_PART_BYTES);
            await setDoc(cvPartRef(id, i), { data: Bytes.fromUint8Array(part) });
        }
        await setDoc(doc(db, 'applications', id), { ...record, submittedAt: serverTimestamp() });
    } catch (err) {
        console.error(err);
        throw new Error('We could not submit your application. Please check your connection and try again.');
    }
    return { ...record, id };
}

/** Rebuilds the CV of an application as a Blob. */
export async function getCvBlob({ id, cvParts, cvType }) {
    const parts = await Promise.all(
        Array.from({ length: cvParts }, (_, i) => getDoc(cvPartRef(id, i)))
    );
    if (parts.some(p => !p.exists())) throw new Error('CV file is incomplete.');
    return new Blob(parts.map(p => p.data().data.toUint8Array()), { type: cvType });
}

export async function updateApplicationStatus(id, status) {
    await updateDoc(doc(db, 'applications', id), { status });
}

export async function deleteApplication({ id, cvParts }) {
    const batch = writeBatch(db);
    for (let i = 0; i < cvParts; i++) batch.delete(cvPartRef(id, i));
    batch.delete(doc(db, 'applications', id));
    await batch.commit();
}

export function formatFileSize(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
}
