import {
	hideOwnProfiles, publicJobs, publicProfiles, saveProfile, sendMessage, sendRequest, sendTeamApplication,
} from './intake.api';
import { jobTypes, levels, teamRoles, workFormats } from './intake.data';
import { IntakeKind, PublicJob, PublicProfile } from './intake.interface';
import {
	filterJobs, FormValues, InputError, jobFacts, jobMessage, labelList, prepareMessage, prepareProfile, prepareRequest,
	prepareTeamApplication,
} from './intake.utils';

function message(status: Element, text: string, error = false): void {
	status.textContent = text;
	status.toggleAttribute('data-error', error);
}

function values(form: HTMLFormElement): FormValues {
	const data: Record<string, string | string[]> = {};
	for (const [key, value] of new FormData(form)) {
		if (typeof value !== 'string') continue;
		const known = data[key];
		data[key] = known === undefined ? value : [...(Array.isArray(known) ? known : [known]), value];
	}
	return data;
}

function validGroups(form: HTMLFormElement, status: Element): boolean {
	for (const group of form.querySelectorAll<HTMLElement>('[data-required-group]')) {
		const checked = group.querySelectorAll(':checked').length;
		const max = Number(group.dataset['max'] ?? Infinity);
		if (!checked || checked > max) {
			const name = group.dataset['requiredGroup'];
			message(status, group.dataset['groupError'] ?? (name === 'jobTypes' ? 'Оберіть від одного до п’яти типів роботи.' : 'Оберіть щонайменше один формат роботи.'), true);
			group.querySelector('details')?.setAttribute('open', '');
			group.querySelector('input')?.focus();
			return false;
		}
	}
	return true;
}

/** Shows only the fieldsets of the chosen request kind, so hidden required fields do not block sending. */
function connectKindSwitch(form: HTMLFormElement): void {
	const radios = [...form.querySelectorAll<HTMLInputElement>('input[name=kind]')];
	if (!radios.length) return;
	const kind = new URLSearchParams(location.search).get('kind') ?? 'job';
	(radios.find((radio) => radio.value === kind) ?? radios[0]).checked = true;
	const update = () => {
		const chosen = radios.find((radio) => radio.checked)?.value ?? '';
		for (const fieldset of form.querySelectorAll<HTMLFieldSetElement>('[data-kind]')) {
			const active = (fieldset.dataset['kind'] ?? '').split(' ').includes(chosen);
			fieldset.hidden = !active;
			fieldset.disabled = !active;
			for (const field of fieldset.querySelectorAll<HTMLInputElement>('[data-required]')) field.required = active;
		}
	};
	for (const radio of radios) radio.addEventListener('change', update);
	update();
}

/** Team form: `?role=<id>` pre-checks a role, and the idea field is asked only for an own project. */
function connectTeamForm(form: HTMLFormElement): void {
	const roles = [...form.querySelectorAll<HTMLInputElement>('input[name=roles]')];
	const idea = form.querySelector<HTMLElement>('[data-idea]');
	const field = idea?.querySelector('textarea');
	if (!roles.length || !idea || !field) return;
	const wanted = new URLSearchParams(location.search).get('role');
	if (wanted && Object.hasOwn(teamRoles, wanted)) {
		const role = roles.find((input) => input.value === wanted);
		if (role) role.checked = true;
	}
	const update = () => {
		const own = roles.some((input) => input.value === 'own-project' && input.checked);
		idea.hidden = !own;
		field.disabled = !own;
		field.required = own;
	};
	for (const input of roles) input.addEventListener('change', update);
	update();
}

/** Contact form opened from a job card: start the message with the job, so the team knows which one. */
function prefillJob(form: HTMLFormElement): void {
	const params = new URLSearchParams(location.search);
	const job = params.get('job');
	const field = form.querySelector<HTMLTextAreaElement>('textarea[name=description]');
	if (!job || !field || field.value) return;
	field.value = jobMessage(job, params.get('title') ?? '');
}

async function send(kind: IntakeKind, data: FormValues): Promise<string> {
	if (kind === 'messages') return sendMessage(prepareMessage(data));
	if (kind === 'team') return sendTeamApplication(prepareTeamApplication(data));
	if (kind === 'requests') return sendRequest(prepareRequest(data));
	if (kind === 'profiles') return saveProfile(prepareProfile(data));
	const hidden = await hideOwnProfiles();
	return hidden ? 'Профіль приховано з каталогу.' : 'У цьому браузері немає відкритих профілів.';
}

function done(form: HTMLFormElement, kind: IntakeKind, status: Element, result: string, publish: boolean): void {
	if (kind === 'hide-profile') return message(status, result);
	if (kind === 'team') return message(status, 'Заявку надіслано. Команда перегляне її й напише вам за вказаним контактом.');
	if (kind !== 'profiles') return message(status, 'Заявку надіслано. Команда зв’яжеться з вами за вказаним контактом.');
	message(status, publish ? 'Профіль збережено. Він з’явиться в каталозі після перевірки командою.' : 'Профіль збережено для команди IT Kamianets.');
	const detail = form.querySelector<HTMLElement>('[data-profile-result]');
	if (detail && publish) {
		const link = document.createElement('a');
		link.href = '/hide-profile/';
		link.textContent = 'сторінці приховування профілю';
		detail.append('Щоб прибрати профіль з каталогу, відкрийте в цьому браузері посилання на ', link, '.');
		detail.hidden = false;
	}
}

function enableForm(form: HTMLFormElement): void {
	const kind = form.dataset['intake'] as IntakeKind;
	const status = form.querySelector('[data-status]')!;
	const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
	const candidate = new URLSearchParams(location.search).get('student') ?? '';
	connectKindSwitch(form);
	if (kind === 'team') connectTeamForm(form);
	if (kind === 'messages') prefillJob(form);
	if (kind === 'requests' && candidate) {
		const note = form.querySelector<HTMLElement>('[data-candidate]');
		if (note) {
			note.hidden = false;
			note.textContent = 'Заявка пов’язана з обраним профілем.';
			publicProfiles().then((profiles) => {
				const match = profiles.find(({ id }) => id === candidate);
				if (match) note.textContent = 'Хочу познайомитися: ' + match.name;
			}).catch(() => undefined);
		}
	}

	let submitting = false;
	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		if (submitting || !validGroups(form, status)) return;
		submitting = true;
		button.disabled = true;
		message(status, 'Надсилаємо…');
		const data: FormValues = { ...values(form), candidate };
		try {
			const result = await send(kind, data);
			done(form, kind, status, result, data['publish'] === 'on');
			for (const field of form.querySelectorAll<HTMLInputElement>('input, select, textarea')) field.disabled = true;
		} catch (error) {
			message(status, error instanceof Error ? error.message : 'Не вдалося надіслати дані.', true);
			if (!(error instanceof InputError)) console.error(error);
			submitting = false;
			button.disabled = false;
		}
	});
	form.inert = false;
}

function element(tag: string, text = '', className = ''): HTMLElement {
	const node = document.createElement(tag);
	if (text) node.textContent = text;
	if (className) node.className = className;
	return node;
}

function card(profile: PublicProfile): HTMLElement {
	const item = element('li', '', 'card');
	const facts = [labelList(profile.formats, workFormats), levels[profile.level], profile.hours && profile.hours + ' год/тиждень', profile.pay];
	item.append(
		element('h2', profile.name),
		element('p', labelList(profile.jobTypes, jobTypes), 'eyebrow'),
		element('p', facts.filter(Boolean).join(' · ')),
		element('p', profile.skills),
	);
	if (profile.bio) item.append(element('p', profile.bio));
	const actions = element('div', '', 'inline-links');
	if (profile.portfolio) {
		const portfolio = element('a', 'Портфоліо') as HTMLAnchorElement;
		portfolio.href = profile.portfolio;
		portfolio.rel = 'nofollow noopener';
		actions.append(portfolio);
	}
	const request = element('a', 'Запросити до роботи') as HTMLAnchorElement;
	request.href = '/business-request/?student=' + encodeURIComponent(profile.id);
	actions.append(request);
	item.append(actions);
	return item;
}

async function enableDirectory(directory: HTMLElement): Promise<void> {
	const status = directory.querySelector('[data-status]')!;
	const search = directory.querySelector<HTMLInputElement>('[data-search]')!;
	const type = directory.querySelector<HTMLSelectElement>('[data-role]')!;
	const list = directory.querySelector('[data-profiles]')!;
	try {
		const profiles = await publicProfiles();
		const filter = () => {
			const needle = search.value.trim().toLocaleLowerCase('uk');
			const matches = profiles.filter((person) => (!type.value || person.jobTypes.includes(type.value)) &&
				[person.name, person.skills, labelList(person.jobTypes, jobTypes)].join(' ').toLocaleLowerCase('uk').includes(needle));
			list.replaceChildren(...matches.map(card));
			message(status, !profiles.length ? 'Поки що немає опублікованих профілів.' : matches.length ? 'Профілів знайдено: ' + matches.length : 'Немає профілів за цими умовами.');
		};
		search.disabled = type.disabled = false;
		search.addEventListener('input', filter);
		type.addEventListener('change', filter);
		filter();
	} catch (error) {
		console.error(error);
		message(status, 'Не вдалося завантажити каталог. Оновіть сторінку або спробуйте пізніше.', true);
	}
}

function jobCard(job: PublicJob): HTMLElement {
	const facts = jobFacts(job);
	const item = element('li', '', 'card job-card');
	item.append(element('p', jobTypes[job.jobType] ?? '', 'eyebrow'), element('h2', job.jobTitle), element('p', facts.business));
	if (facts.terms) item.append(element('p', facts.terms));
	if (job.duties) item.append(element('p', job.duties, 'job-duties'));
	if (facts.date) {
		const date = element('time', 'Додано ' + facts.date);
		date.setAttribute('datetime', job.created!.toISOString());
		item.append(date);
	}
	const apply = element('a', 'Цікавить ця робота', 'button') as HTMLAnchorElement;
	apply.href = '/contact/?' + new URLSearchParams({ job: job.id, title: job.jobTitle }).toString() + '#message';
	item.append(apply);
	return item;
}

async function enableJobs(board: HTMLElement): Promise<void> {
	const status = board.querySelector('[data-status]')!;
	const group = board.querySelector<HTMLSelectElement>('[data-group]')!;
	const format = board.querySelector<HTMLSelectElement>('[data-format]')!;
	const list = board.querySelector('[data-list]')!;
	const empty = board.querySelector<HTMLElement>('[data-empty]')!;
	try {
		const jobs = await publicJobs();
		const filter = () => {
			const matches = filterJobs(jobs, group.value, format.value);
			list.replaceChildren(...matches.map(jobCard));
			message(status, !jobs.length ? '' : matches.length ? 'Вакансій знайдено: ' + matches.length : 'Немає вакансій за цими умовами.');
		};
		empty.hidden = jobs.length > 0;
		group.disabled = format.disabled = jobs.length === 0;
		group.addEventListener('change', filter);
		format.addEventListener('change', filter);
		filter();
	} catch (error) {
		console.error(error);
		message(status, 'Не вдалося завантажити вакансії. Оновіть сторінку або спробуйте пізніше.', true);
	}
}

export function connectIntake(root: HTMLElement): void {
	const form = root.querySelector<HTMLFormElement>('[data-intake]');
	const directory = root.querySelector<HTMLElement>('[data-directory]');
	const jobs = root.querySelector<HTMLElement>('[data-jobs]');
	if (form) enableForm(form);
	if (directory) void enableDirectory(directory);
	if (jobs) void enableJobs(jobs);
}
