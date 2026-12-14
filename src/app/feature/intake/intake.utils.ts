import {
	budgets, businessNeeds, jobTypes, Labels, levels, personTypes, requestKinds, services, workFormats,
} from './intake.data';
import { MessageEntry, Prepared, ProfileEntry, RequestEntry, RequestKind } from './intake.interface';

/** Form values: one string per field, or every value of a repeated field (checkboxes). */
export type FormValues = Readonly<Record<string, string | readonly string[]>>;

export class InputError extends Error {}

const acceptedContact = /^(?:[^\s@]+@[^\s@]+\.[^\s@]+|@[a-z\d_]{5,32}|\+?[\d\s().-]{7,25})$/i;
const contactInText = /(?:@[^\s@]{4,}|(?:\+?\d[\s().-]*){8,})/u;

export function text(data: FormValues, key: string, max: number, label: string, required = false): string {
	const raw = data[key];
	const value = typeof raw === 'string' ? raw.trim() : '';
	if ((required && !value) || value.length > max) throw new InputError(`Перевірте поле «${label}».`);
	return value;
}

export function webAddress(data: FormValues, key: string, max: number, label: string): string {
	const value = text(data, key, max, label);
	if (!value) return '';
	let parsed: URL;
	try {
		parsed = new URL(value);
	} catch {
		throw new InputError(`Перевірте посилання «${label}».`);
	}
	if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password) {
		throw new InputError(`У полі «${label}» потрібне посилання http або https.`);
	}
	return value;
}

function many(data: FormValues, key: string, labels: Labels, min = 0, max = Infinity): string[] {
	const raw = data[key];
	const values = Array.isArray(raw) ? [...new Set(raw)] : typeof raw === 'string' && raw ? [raw] : [];
	if (values.length < min || values.length > max || values.some((value) => !Object.hasOwn(labels, value))) {
		throw new InputError(max < Infinity ? `Оберіть від ${min} до ${max} варіантів.` : 'Перевірте обрані варіанти.');
	}
	return Object.keys(labels).filter((value) => values.includes(value));
}

export function one(data: FormValues, key: string, labels: Labels): string {
	const value = data[key];
	if (typeof value !== 'string' || !Object.hasOwn(labels, value)) {
		throw new InputError('Оберіть один із запропонованих варіантів.');
	}
	return value;
}

function count(data: FormValues, key: string, max: number, error: string): number | null {
	const raw = data[key];
	if (raw === undefined || raw === '') return null;
	const value = Number(raw);
	if (!Number.isInteger(value) || value < 1 || value > max) throw new InputError(error);
	return value;
}

const flag = (data: FormValues, key: string): boolean => data[key] === 'on';

export function contact(data: FormValues): string {
	const value = text(data, 'contact', 120, 'Контакт', true);
	if (!acceptedContact.test(value) || (!/[@a-z]/i.test(value) && value.replace(/\D/g, '').length < 7)) {
		throw new InputError('Вкажіть телефон, email або Telegram у форматі @ім’я.');
	}
	return value;
}

export function prepareMessage(data: FormValues): Prepared<MessageEntry> {
	return {
		values: { name: text(data, 'name', 80, 'Ім’я', true), description: text(data, 'description', 1100, 'Повідомлення', true) },
		contact: contact(data),
	};
}

export function prepareRequest(data: FormValues): Prepared<RequestEntry> {
	const kind = one(data, 'kind', requestKinds) as RequestKind;
	const job = kind === 'job';
	const software = kind === 'software';
	const service = kind === 'service';
	return {
		values: {
			kind,
			company: text(data, 'company', 100, 'Назва бізнесу', true),
			name: text(data, 'name', 80, 'Ім’я', true),
			candidate: text(data, 'candidate', 40, 'Профіль'),
			jobType: job ? one(data, 'jobType', jobTypes) : '',
			jobTitle: job ? text(data, 'jobTitle', 100, 'Назва посади', true) : '',
			duties: job ? text(data, 'duties', 1100, 'Обов’язки й умови', true) : '',
			formats: job ? many(data, 'formats', workFormats) : [],
			pay: job ? text(data, 'pay', 80, 'Оплата') : '',
			headcount: job ? count(data, 'headcount', 50, 'Вкажіть від 1 до 50 людей.') : null,
			noExperience: job && flag(data, 'noExperience'),
			grantHelp: job && flag(data, 'grantHelp'),
			needs: software ? many(data, 'needs', businessNeeds) : [],
			description: software ? text(data, 'description', 1100, 'Задача', true) : '',
			website: software ? webAddress(data, 'website', 200, 'Сайт бізнесу') : '',
			serviceType: service ? one(data, 'serviceType', services) : '',
			serviceDescription: service ? text(data, 'serviceDescription', 1100, 'Опис задачі', true) : '',
			timeline: job ? '' : text(data, 'timeline', 100, 'Бажані строки'),
			budget: job ? '' : one(data, 'budget', budgets),
		},
		contact: contact(data),
	};
}

export function prepareProfile(data: FormValues): Prepared<ProfileEntry> {
	const values: ProfileEntry = {
		name: text(data, 'name', 70, 'Ім’я для профілю', true),
		personType: one(data, 'personType', personTypes),
		school: text(data, 'school', 120, 'Навчальний заклад'),
		jobTypes: many(data, 'jobTypes', jobTypes, 1, 5),
		formats: many(data, 'formats', workFormats, 1),
		level: one(data, 'level', levels),
		hours: count(data, 'hours', 60, 'Вкажіть від 1 до 60 годин на тиждень.'),
		pay: text(data, 'pay', 80, 'Очікувана оплата'),
		skills: text(data, 'skills', 150, 'Навички', true),
		bio: text(data, 'bio', 500, 'Про себе'),
		portfolio: webAddress(data, 'portfolio', 220, 'Портфоліо'),
		publish: flag(data, 'publish'),
	};
	if (values.publish && contactInText.test([values.name, values.school, values.skills, values.bio].join(' '))) {
		throw new InputError('Перенесіть контактні дані в поле для команди, щоб вони не з’явилися в каталозі.');
	}
	return { values, contact: contact(data) };
}

/** Labels of the chosen values, in catalog order, joined for display. */
export const labelList = (values: readonly string[], labels: Labels): string =>
	values.map((value) => labels[value]).filter(Boolean).join(', ');
