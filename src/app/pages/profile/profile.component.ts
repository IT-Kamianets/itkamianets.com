import { afterNextRender, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AccountUser, BusinessForm, OwnJob, Role, WorkerForm } from '../../feature/account/account.interface';
import { AccountService } from '../../feature/account/account.service';
import { formValues, jobStatusLabel, prepareBusiness } from '../../feature/account/account.utils';
import { businessSectors, jobTypeGroups, levels, personTypes, workFormats } from '../../feature/intake/intake.data';
import { prepareJob, prepareProfile } from '../../feature/intake/intake.utils';

type Step = 'loading' | 'choose' | Role;

@Component({
	selector: 'app-profile',
	imports: [RouterLink],
	templateUrl: './profile.component.html',
})
export class Profile {
	private readonly account = inject(AccountService);
	private readonly router = inject(Router);

	protected readonly step = signal<Step>('loading');
	protected readonly user = signal<AccountUser | null>(null);
	protected readonly worker = signal<WorkerForm | null>(null);
	protected readonly business = signal<BusinessForm | null>(null);
	protected readonly busy = signal(false);
	protected readonly status = signal('');
	protected readonly error = signal(false);

	/** Jobs of a business: null until loaded. `editing` is the job in the form, `new` for a blank one. */
	protected readonly jobs = signal<OwnJob[] | null>(null);
	protected readonly editing = signal<OwnJob | 'new' | null>(null);
	/** One entry, so the form is built again for every job that opens in it. */
	protected readonly drafts = computed(() => {
		const job = this.editing();
		return job ? [{ key: job === 'new' ? 'new' : job.id, job: job === 'new' ? null : job }] : [];
	});
	protected readonly jobBusy = signal(false);
	protected readonly jobStatus = signal('');
	protected readonly jobError = signal(false);
	protected readonly statusLabel = jobStatusLabel;

	protected readonly options = {
		groups: jobTypeGroups.map((group) => ({ id: group.id, title: group.title, entries: Object.entries(group.types) })),
		formats: Object.entries(workFormats),
		people: Object.entries(personTypes),
		levels: Object.entries(levels),
		sectors: Object.entries(businessSectors),
	};

	constructor() {
		afterNextRender(() => this.start());
	}

	private async start(): Promise<void> {
		try {
			const user = await this.account.ready();
			if (!user) {
				await this.router.navigateByUrl('/sign-in');
				return;
			}
			this.user.set(user);
			const role = await this.account.role(user.uid);
			if (role) await this.open(role);
			else this.step.set('choose');
		} catch (error) {
			this.report(error);
		}
	}

	private async open(role: Role): Promise<void> {
		const uid = this.user()!.uid;
		if (role === 'worker') this.worker.set(await this.account.worker(uid));
		else {
			this.business.set(await this.account.business(uid));
			if (this.business()) this.jobs.set(await this.account.jobs(uid));
		}
		this.status.set('');
		this.step.set(role);
	}

	private report(error: unknown): void {
		this.error.set(true);
		this.status.set(error instanceof Error ? error.message : 'Щось пішло не так. Спробуйте пізніше.');
		this.busy.set(false);
	}

	protected async choose(role: Role): Promise<void> {
		this.busy.set(true);
		try {
			await this.account.setRole(this.user()!.uid, role);
			await this.open(role);
			this.busy.set(false);
		} catch (error) {
			this.report(error);
		}
	}

	protected changeRole(): void {
		this.status.set('');
		this.step.set('choose');
	}

	protected async save(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		const form = event.target as HTMLFormElement;
		const uid = this.user()!.uid;
		this.busy.set(true);
		this.error.set(false);
		this.status.set('Зберігаємо…');
		try {
			const data = formValues(form);
			if (this.step() === 'worker') {
				const entry = prepareProfile(data);
				await this.account.saveWorker(uid, entry, this.worker() !== null);
				this.worker.set(entry);
				this.status.set(entry.values.publish
					? 'Профіль збережено. Після кожної зміни команда перевіряє його, а потім показує в каталозі.'
					: 'Профіль збережено. Його бачить тільки команда IT Kamianets.');
			} else {
				const entry = prepareBusiness(data);
				await this.account.saveBusiness(uid, entry, this.business() !== null);
				this.business.set(entry);
				if (!this.jobs()) this.jobs.set(await this.account.jobs(uid));
				this.status.set('Дані бізнесу збережено.');
			}
			this.busy.set(false);
		} catch (error) {
			this.report(error);
		}
	}

	protected newJob(): void {
		this.jobStatus.set('');
		this.jobError.set(false);
		this.editing.set('new');
	}

	protected editJob(job: OwnJob): void {
		this.jobStatus.set('');
		this.jobError.set(false);
		this.editing.set(job);
	}

	protected cancelJob(): void {
		this.jobStatus.set('');
		this.editing.set(null);
	}

	protected async saveJob(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		const form = event.target as HTMLFormElement;
		const uid = this.user()!.uid;
		const business = this.business();
		const editing = this.editing();
		if (!business || !editing) return;
		this.jobBusy.set(true);
		this.jobError.set(false);
		this.jobStatus.set('Зберігаємо…');
		try {
			const job = prepareJob(formValues(form));
			const id = await this.account.saveJob(uid, editing === 'new' ? null : editing.id, job, business.values);
			const saved: OwnJob = { ...job, id, status: 'new' };
			this.jobs.update((jobs) => [saved, ...(jobs ?? []).filter((entry) => entry.id !== id)]);
			this.editing.set(null);
			this.jobStatus.set('Вакансію збережено. Вона з’явиться на сторінці вакансій після перевірки командою.');
		} catch (error) {
			this.jobError.set(true);
			this.jobStatus.set(error instanceof Error ? error.message : 'Щось пішло не так. Спробуйте пізніше.');
		}
		this.jobBusy.set(false);
	}

	protected async signOut(): Promise<void> {
		await this.account.signOut();
		await this.router.navigateByUrl('/');
	}

	protected chosenIn(entries: readonly (readonly [string, string])[]): boolean {
		return entries.some(([value]) => this.has(this.worker()?.values.jobTypes, value));
	}

	protected has(values: readonly string[] | undefined, value: string): boolean {
		return values?.includes(value) ?? false;
	}
}
