import { getAuth, signInAnonymously } from 'firebase/auth';
import {
	collection, doc, getDocs, getFirestore, limit, orderBy, query, serverTimestamp, Timestamp, where, writeBatch,
} from 'firebase/firestore/lite';
import { firebaseApp as app } from '../firebase/firebase.api';
import { notifyTeam } from '../notify/notify.api';
import { teamNotice } from '../notify/notify.utils';
import { jobTypes, requestKinds, teamRoles } from './intake.data';
import { labelList } from './intake.utils';
import {
	MessageEntry, Prepared, ProfileEntry, PublicJob, PublicProfile, RequestEntry, TeamApplicationEntry,
} from './intake.interface';

/**
 * Every write carries the visitor's user id, so the security rules can tie a profile to the browser
 * that made it. Visitors without an account get an anonymous one that a later sign-in can upgrade.
 */
async function userId(): Promise<string> {
	const auth = getAuth(app());
	await auth.authStateReady();
	return (auth.currentUser ?? (await signInAnonymously(auth)).user).uid;
}

function failure(error: unknown): Error {
	const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
	if (code.includes('permission-denied')) return new Error('Дані не пройшли перевірку. Оновіть сторінку й спробуйте ще раз.');
	if (code.includes('unavailable') || code.includes('network')) return new Error('Немає зв’язку із сервером. Перевірте інтернет і спробуйте ще раз.');
	return new Error('Не вдалося надіслати дані. Спробуйте пізніше.');
}

async function save(
	name: 'messages' | 'requests' | 'teamApplications',
	entry: Prepared<MessageEntry | RequestEntry | TeamApplicationEntry>,
	title: string,
	lines: (string | false)[],
): Promise<string> {
	try {
		const uid = await userId();
		const db = getFirestore(app());
		const ref = doc(collection(db, name));
		const batch = writeBatch(db);
		batch.set(ref, { ...entry.values, contact: entry.contact, uid, status: 'new', created: serverTimestamp() });
		await batch.commit();
		notifyTeam(teamNotice(title, lines, name + '/' + ref.id));
		return ref.id;
	} catch (error) {
		throw failure(error);
	}
}

export const sendMessage = (entry: Prepared<MessageEntry>): Promise<string> =>
	save('messages', entry, 'нове повідомлення', [entry.values.name, entry.values.description]);

export const sendRequest = (entry: Prepared<RequestEntry>): Promise<string> => {
	const { kind, company, name, jobTitle, description, serviceDescription } = entry.values;
	return save('requests', entry, 'заявка від бізнесу: ' + (requestKinds[kind] ?? kind), [company, name, jobTitle || description || serviceDescription]);
};

export const sendTeamApplication = (entry: Prepared<TeamApplicationEntry>): Promise<string> =>
	save('teamApplications', entry, 'заявка до команди', [entry.values.name, labelList(entry.values.roles, teamRoles), entry.values.idea]);

/** Saves a profile. The contact goes to a private subdocument that only the team can read. */
export async function saveProfile({ values, contact }: Prepared<ProfileEntry>): Promise<string> {
	try {
		const uid = await userId();
		const db = getFirestore(app());
		const ref = doc(collection(db, 'profiles'));
		const { publish, ...fields } = values;
		const batch = writeBatch(db);
		batch.set(ref, { ...fields, public: publish, uid, status: 'new', created: serverTimestamp() });
		batch.set(doc(ref, 'private', 'contact'), { contact, uid });
		await batch.commit();
		notifyTeam(teamNotice('новий профіль працівника', [
			fields.name, labelList(fields.jobTypes, jobTypes), publish ? 'Хоче бути в каталозі' : 'Тільки для команди',
		], 'profiles/' + ref.id));
		return ref.id;
	} catch (error) {
		throw failure(error);
	}
}

/** Profiles the team approved and their owners chose to show. */
export async function publicProfiles(): Promise<PublicProfile[]> {
	const db = getFirestore(app());
	const snapshot = await getDocs(query(collection(db, 'profiles'), where('public', '==', true), where('status', '==', 'approved')));
	return snapshot.docs.map((entry) => ({ ...(entry.data() as Omit<PublicProfile, 'id'>), id: entry.id }));
}

/** Hides every public profile this browser created. Returns how many were hidden. */
export async function hideOwnProfiles(): Promise<number> {
	try {
		const uid = await userId();
		const db = getFirestore(app());
		const own = await getDocs(query(collection(db, 'profiles'), where('uid', '==', uid), where('public', '==', true)));
		if (own.empty) return 0;
		const batch = writeBatch(db);
		for (const entry of own.docs) batch.update(entry.ref, { public: false });
		await batch.commit();
		return own.size;
	} catch (error) {
		throw failure(error);
	}
}

/** The newest jobs the team approved. */
export async function publicJobs(): Promise<PublicJob[]> {
	const db = getFirestore(app());
	const snapshot = await getDocs(query(collection(db, 'jobs'), where('status', '==', 'approved'), orderBy('created', 'desc'), limit(100)));
	return snapshot.docs.map((entry) => {
		const { created, uid: _uid, status: _status, updated: _updated, ...fields } = entry.data();
		return { ...(fields as Omit<PublicJob, 'id' | 'created'>), id: entry.id, created: created instanceof Timestamp ? created.toDate() : null };
	});
}
