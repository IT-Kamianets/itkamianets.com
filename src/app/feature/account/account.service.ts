import { Service, signal } from '@angular/core';
import { JobFields } from '../intake/intake.interface';
import { AccountUser, BusinessEntry, BusinessForm, OwnJob, Role, WorkerForm } from './account.interface';

type Api = typeof import('./account.api');

/**
 * The signed-in person and their profile. Firebase loads only when a page asks for the account, so
 * the reading pages of the site stay light.
 */
@Service()
export class AccountService {
	/** undefined while Firebase starts, null when nobody is signed in. */
	readonly user = signal<AccountUser | null | undefined>(undefined);
	private api?: Promise<Api>;
	private known?: Promise<AccountUser | null>;

	private load(): Promise<Api> {
		return this.api ??= import('./account.api').then((api) => {
			this.known = new Promise((resolve) => api.watchUser((user) => {
				this.user.set(user);
				resolve(user);
			}));
			return api;
		});
	}

	/** Resolves once Firebase knows whether someone is signed in. */
	async ready(): Promise<AccountUser | null> {
		await this.load();
		await this.known;
		return this.user() ?? null;
	}

	async signIn(): Promise<void> {
		await (await this.load()).signInWithGoogle();
	}

	async signOut(): Promise<void> {
		await (await this.load()).signOutUser();
	}

	async role(uid: string): Promise<Role | null> {
		return (await this.load()).loadRole(uid);
	}

	async setRole(uid: string, role: Role): Promise<void> {
		await (await this.load()).saveRole(uid, role);
	}

	async worker(uid: string): Promise<WorkerForm | null> {
		return (await this.load()).loadWorker(uid);
	}

	async saveWorker(uid: string, form: WorkerForm, existing: boolean): Promise<void> {
		await (await this.load()).saveWorker(uid, form, existing);
	}

	async business(uid: string): Promise<BusinessForm | null> {
		return (await this.load()).loadBusiness(uid);
	}

	async saveBusiness(uid: string, form: BusinessForm, existing: boolean): Promise<void> {
		await (await this.load()).saveBusiness(uid, form, existing);
	}

	async jobs(uid: string): Promise<OwnJob[]> {
		return (await this.load()).loadJobs(uid);
	}

	async saveJob(uid: string, id: string | null, job: JobFields, business: BusinessEntry): Promise<string> {
		return (await this.load()).saveJob(uid, id, job, business);
	}
}
