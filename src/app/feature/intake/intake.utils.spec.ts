import { describe, expect, it } from 'vitest';
import { contact, InputError, prepareProfile, prepareRequest } from './intake.utils';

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
