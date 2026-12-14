import { hideOwnProfiles, publicProfiles, saveProfile, sendMessage, sendRequest } from './intake.api';
import { jobTypes, levels, workFormats } from './intake.data';
import { IntakeKind, PublicProfile } from './intake.interface';
import { FormValues, InputError, labelList, prepareMessage, prepareProfile, prepareRequest } from './intake.utils';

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
			message(status, group.dataset['requiredGroup'] === 'jobTypes' ? 'Оберіть від одного до п’яти типів роботи.' : 'Оберіть щонайменше один формат роботи.', true);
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

async function send(kind: IntakeKind, data: FormValues): Promise<string> {
	if (kind === 'messages') return sendMessage(prepareMessage(data));
	if (kind === 'requests') return sendRequest(prepareRequest(data));
	if (kind === 'profiles') return saveProfile(prepareProfile(data));
	const hidden = await hideOwnProfiles();
	return hidden ? 'Профіль приховано з каталогу.' : 'У цьому браузері немає відкритих профілів.';
}

function done(form: HTMLFormElement, kind: IntakeKind, status: Element, result: string, publish: boolean): void {
	if (kind === 'hide-profile') return message(status, result);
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

export function connectIntake(root: HTMLElement): void {
	const form = root.querySelector<HTMLFormElement>('[data-intake]');
	const directory = root.querySelector<HTMLElement>('[data-directory]');
	if (form) enableForm(form);
	if (directory) void enableDirectory(directory);
}
