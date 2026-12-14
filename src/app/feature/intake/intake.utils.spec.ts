import { describe, expect, it } from 'vitest';
import { PublicJob } from './intake.interface';
import {
	contact, filterJobs, InputError, jobFacts, jobMessage, prepareJob, prepareProfile, prepareRequest, prepareTeamApplication,
} from './intake.utils';

const person = {
	name: 'Олена',
	personType: 'student',
	jobTypes: ['frontend', 'waiter'],
	formats: ['part-time'],
	level: 'projects',
	skills: 'HTML, CSS',
	contact: '@olena_k',
};

describe('contact', () => {
	it('accepts phone, email and Telegram', () => {
		for (const value of ['+380 67 123 45 67', 'a@b.ua', '@olena_k']) expect(contact({ contact: value })).toBe(value);
	});

	it('rejects free text', () => {
		expect(() => contact({ contact: 'call me' })).toThrow(InputError);
	});
});

describe('prepareProfile', () => {
	it('keeps catalog order and splits the contact out', () => {
		const { values, contact: saved } = prepareProfile({ ...person, jobTypes: ['waiter', 'frontend'] });
		expect(values.jobTypes).toEqual(['frontend', 'waiter']);
		expect(values.publish).toBe(false);
		expect(saved).toBe('@olena_k');
	});

	it('limits job types to five', () => {
		const many = ['frontend', 'backend', 'qa-manual', 'waiter', 'cook', 'driver'];
		expect(() => prepareProfile({ ...person, jobTypes: many })).toThrow(InputError);
	});

	it('keeps contacts out of a public profile', () => {
		expect(() => prepareProfile({ ...person, publish: 'on', bio: 'Пишіть @olena_k' })).toThrow(/контактні дані/);
	});
});

describe('prepareRequest', () => {
	const business = { company: 'Кав’ярня', name: 'Іван', contact: 'a@b.ua' };

	it('keeps only the fields of a job request', () => {
		const { values } = prepareRequest({
			...business, kind: 'job', jobType: 'barista', jobTitle: 'Бариста', duties: 'Варити каву', description: 'ignored', budget: 'quote',
		});
		expect(values.jobType).toBe('barista');
		expect(values.description).toBe('');
		expect(values.budget).toBe('');
	});

	it('requires a budget for software', () => {
		expect(() => prepareRequest({ ...business, kind: 'software', description: 'Сайт' })).toThrow(InputError);
		expect(prepareRequest({ ...business, kind: 'software', description: 'Сайт', budget: 'quote' }).values.kind).toBe('software');
	});

	it('rejects an unknown kind', () => {
		expect(() => prepareRequest({ ...business, kind: 'other' })).toThrow(InputError);
	});
});

describe('prepareJob', () => {
	const job = { jobType: 'cook', jobTitle: ' Кухар ', duties: 'Готувати сніданки' };

	it('trims text and reads flags and numbers', () => {
		expect(prepareJob({ ...job, formats: ['full-time', 'internship'], headcount: '2', noExperience: 'on' })).toEqual({
			jobType: 'cook', jobTitle: 'Кухар', duties: 'Готувати сніданки', formats: ['internship', 'full-time'],
			pay: '', headcount: 2, noExperience: true, grantHelp: false,
		});
	});

	it('requires a known job type, a title and duties', () => {
		expect(() => prepareJob({ ...job, jobType: 'pilot' })).toThrow(InputError);
		expect(() => prepareJob({ ...job, jobTitle: '' })).toThrow(InputError);
		expect(() => prepareJob({ ...job, duties: ' ' })).toThrow(InputError);
	});

	it('limits the headcount to 1 to 50', () => {
		expect(() => prepareJob({ ...job, headcount: '0' })).toThrow(InputError);
		expect(() => prepareJob({ ...job, headcount: '51' })).toThrow(InputError);
	});
});

describe('prepareTeamApplication', () => {
	const person = { name: 'Андрій', roles: ['tester'], level: 'learning', contact: '@andrii_k' };

	it('keeps the fields and drops the idea when no own project is chosen', () => {
		const { values, contact: saved } = prepareTeamApplication({ ...person, hours: '10', idea: 'Бот для кав’ярні' });
		expect(values).toEqual({ name: 'Андрій', roles: ['tester'], level: 'learning', hours: 10, idea: '', portfolio: '', school: '' });
		expect(saved).toBe('@andrii_k');
	});

	it('requires the idea for an own project', () => {
		expect(() => prepareTeamApplication({ ...person, roles: 'own-project' })).toThrow(/Ваша ідея/);
		expect(prepareTeamApplication({ ...person, roles: 'own-project', idea: 'Запис до перукарні' }).values.idea).toBe('Запис до перукарні');
	});

	it('takes one to three known roles', () => {
		expect(() => prepareTeamApplication({ ...person, roles: [] })).toThrow(InputError);
		expect(() => prepareTeamApplication({ ...person, roles: ['tester', 'frontend', 'backend', 'designer'] })).toThrow(InputError);
		expect(() => prepareTeamApplication({ ...person, roles: ['hacker'] })).toThrow(InputError);
	});

	it('limits hours to 1 to 60 a week', () => {
		expect(() => prepareTeamApplication({ ...person, hours: '61' })).toThrow(InputError);
	});
});

describe('jobs board', () => {
	const job = (id: string, jobType: string, formats: string[]): PublicJob => ({
		id, jobType, formats, jobTitle: id, duties: '', pay: '', headcount: null, noExperience: false, grantHelp: false,
		company: 'Кав’ярня', category: 'food', created: null,
	});
	const jobs = [job('a', 'frontend', ['remote']), job('b', 'cook', ['full-time']), job('c', 'barista', ['part-time', 'full-time'])];

	it('filters by job type group and format', () => {
		expect(filterJobs(jobs, '', '').map(({ id }) => id)).toEqual(['a', 'b', 'c']);
		expect(filterJobs(jobs, 'development', '').map(({ id }) => id)).toEqual(['a']);
		expect(filterJobs(jobs, '', 'full-time').map(({ id }) => id)).toEqual(['b', 'c']);
	});

	it('describes a card without a contact', () => {
		const facts = jobFacts({ ...job('d', 'cook', ['full-time']), pay: '18 000 грн', noExperience: true, created: new Date('2026-12-15T10:00:00Z') });
		expect(facts.business).toBe('Кав’ярня · Кафе, ресторани й доставка їжі');
		expect(facts.terms).toBe('Повна зайнятість · 18 000 грн · без досвіду');
		expect(facts.date).toContain('15');
	});

	it('writes the start of a message about a job', () => {
		expect(jobMessage('abc', 'Кухар')).toBe('Мене цікавить вакансія «Кухар» (код abc). Коротко про себе: ');
		expect(jobMessage('abc', '')).toBe('Мене цікавить вакансія (код abc). Коротко про себе: ');
	});
});
