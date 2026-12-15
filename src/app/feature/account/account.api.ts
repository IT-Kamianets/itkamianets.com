import {
	getAuth, GoogleAuthProvider, linkWithPopup, onAuthStateChanged, signInWithCredential, signInWithPopup, signOut, User,
} from 'firebase/auth';
import {
	collection, doc, getDoc, getDocs, getFirestore, query, serverTimestamp, Timestamp, where, writeBatch,
} from 'firebase/firestore/lite';
import { firebaseApp } from '../firebase/firebase.api';
import { notifyTeam } from '../notify/notify.api';
import { teamNotice } from '../notify/notify.utils';
import { EntryStatus, JobFields, ProfileEntry } from '../intake/intake.interface';
import { AccountUser, BusinessEntry, BusinessForm, OwnJob, Role, WorkerForm } from './account.interface';

const auth = () => getAuth(firebaseApp());
const db = () => getFirestore(firebaseApp());

function errorCode(error: unknown): string {
	return typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
}

function failure(error: unknown): Error {
	const code = errorCode(error);
	if (code.includes('popup-closed') || code.includes('cancelled-popup')) return new Error('Вхід скасовано.');
	if (code.includes('popup-blocked')) return new Error('Браузер заблокував вікно входу. Дозвольте спливні вікна для цього сайту.');
	if (code.includes('operation-not-allowed')) return new Error('Вхід через Google ще не ввімкнено. Спробуйте пізніше.');
	if (code.includes('permission-denied')) return new Error('Дані не пройшли перевірку. Оновіть сторінку й спробуйте ще раз.');
	if (code.includes('unavailable') || code.includes('network')) return new Error('Немає зв’язку із сервером. Перевірте інтернет і спробуйте ще раз.');
	return new Error('Щось пішло не так. Спробуйте пізніше.');
}

const toUser = (user: User | null): AccountUser | null => user && !user.isAnonymous
	? { uid: user.uid, name: user.displayName ?? '', email: user.email ?? '' }
	: null;

/** Calls back with the signed-in person, or null for visitors and anonymous form senders. */
export function watchUser(callback: (user: AccountUser | null) => void): () => void {
	return onAuthStateChanged(auth(), (user) => callback(toUser(user)));
}

/**
 * Signs in with Google. A visitor who already sent a form has an anonymous account: linking keeps its
 * id, so the profiles they made stay theirs. If that Google account exists already, we sign in to it.
 */
export async function signInWithGoogle(): Promise<void> {
	const provider = new GoogleAuthProvider();
	const current = auth().currentUser;
	try {
		if (!current?.isAnonymous) {
			await signInWithPopup(auth(), provider);
			return;
		}
		try {
			await linkWithPopup(current, provider);
		} catch (error) {
			const credential = errorCode(error).includes('credential-already-in-use') && GoogleAuthProvider.credentialFromError(error as never);
			if (!credential) throw error;
			await signInWithCredential(auth(), credential);
		}
	} catch (error) {
		throw failure(error);
	}
}

export const signOutUser = (): Promise<void> => signOut(auth());

export async function loadRole(uid: string): Promise<Role | null> {
	try {
		const snapshot = await getDoc(doc(db(), 'users', uid));
		const role = snapshot.data()?.['role'];
		return role === 'worker' || role === 'business' ? role : null;
	} catch (error) {
		throw failure(error);
	}
}

export async function saveRole(uid: string, role: Role): Promise<void> {
	try {
		const batch = writeBatch(db());
		batch.set(doc(db(), 'users', uid), { role, updated: serverTimestamp() });
		await batch.commit();
	} catch (error) {
		throw failure(error);
	}
}

/** The worker profile kept under the person's own id, with its private contact. */
export async function loadWorker(uid: string): Promise<WorkerForm | null> {
	try {
		const ref = doc(db(), 'profiles', uid);
		const [profile, contact] = await Promise.all([getDoc(ref), getDoc(doc(ref, 'private', 'contact'))]);
		const data = profile.data();
		if (!data) return null;
		const { public: publish, uid: _uid, status: _status, created: _created, updated: _updated, ...values } = data;
		return { values: { ...(values as Omit<ProfileEntry, 'publish'>), publish: publish === true }, contact: String(contact.data()?.['contact'] ?? '') };
	} catch (error) {
		throw failure(error);
	}
}

/** Every change goes back to the team for review before the profile shows in the catalog again. */
export async function saveWorker(uid: string, { values, contact }: WorkerForm, existing: boolean): Promise<void> {
	try {
		const ref = doc(db(), 'profiles', uid);
		const { publish, ...fields } = values;
		const batch = writeBatch(db());
		const entry = { ...fields, public: publish, uid, status: 'new' };
		if (existing) batch.update(ref, { ...entry, updated: serverTimestamp() });
		else batch.set(ref, { ...entry, created: serverTimestamp() });
		batch.set(doc(ref, 'private', 'contact'), { contact, uid });
		await batch.commit();
		notifyTeam(teamNotice(existing ? 'профіль працівника змінено' : 'новий профіль працівника', [fields.name, fields.skills], 'profiles/' + uid));
	} catch (error) {
		throw failure(error);
	}
}

export async function loadBusiness(uid: string): Promise<BusinessForm | null> {
	try {
		const data = (await getDoc(doc(db(), 'businesses', uid))).data();
		if (!data) return null;
		const { contact, uid: _uid, status: _status, created: _created, updated: _updated, ...values } = data;
		return { values: values as BusinessEntry, contact: String(contact ?? '') };
	} catch (error) {
		throw failure(error);
	}
}

export async function saveBusiness(uid: string, { values, contact }: BusinessForm, existing: boolean): Promise<void> {
	try {
		const ref = doc(db(), 'businesses', uid);
		const entry = { ...values, contact, uid, status: 'new' };
		const batch = writeBatch(db());
		if (existing) batch.update(ref, { ...entry, updated: serverTimestamp() });
		else batch.set(ref, { ...entry, created: serverTimestamp() });
		await batch.commit();
		notifyTeam(teamNotice(existing ? 'дані бізнесу змінено' : 'новий бізнес', [values.company, values.name], 'businesses/' + uid));
	} catch (error) {
		throw failure(error);
	}
}

const time = (value: unknown): number => value instanceof Timestamp ? value.toMillis() : 0;

/** Jobs this business posted, newest first. */
export async function loadJobs(uid: string): Promise<OwnJob[]> {
	try {
		const snapshot = await getDocs(query(collection(db(), 'jobs'), where('uid', '==', uid)));
		return snapshot.docs
			.sort((a, b) => time(b.data()['created']) - time(a.data()['created']))
			.map((entry) => {
				const { status, uid: _uid, company: _company, category: _category, created: _created, updated: _updated, ...fields } = entry.data();
				return { ...(fields as JobFields), id: entry.id, status: status as EntryStatus };
			});
	} catch (error) {
		throw failure(error);
	}
}

/**
 * Creates or edits a job. The business name and category come from the business profile, and every
 * save goes back to the team for review before the job shows on /jobs/.
 */
export async function saveJob(uid: string, id: string | null, job: JobFields, business: BusinessEntry): Promise<string> {
	try {
		const ref = id ? doc(db(), 'jobs', id) : doc(collection(db(), 'jobs'));
		const entry = { ...job, company: business.company, category: business.sector, uid, status: 'new' };
		const batch = writeBatch(db());
		if (id) batch.update(ref, { ...entry, updated: serverTimestamp() });
		else batch.set(ref, { ...entry, created: serverTimestamp() });
		await batch.commit();
		notifyTeam(teamNotice(id ? 'вакансію змінено' : 'нова вакансія', [job.jobTitle, business.company], 'jobs/' + ref.id));
		return ref.id;
	} catch (error) {
		throw failure(error);
	}
}
