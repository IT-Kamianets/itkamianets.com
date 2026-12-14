import { describe, expect, it } from 'vitest';
import { InputError } from '../intake/intake.utils';
import { jobStatusLabel, prepareBusiness } from './account.utils';

const business = { company: 'Кав’ярня на Ринку', name: 'Ірина', sector: 'food', contact: '+380 67 123 45 67' };

describe('prepareBusiness', () => {
	it('keeps the fields and splits the contact out', () => {
		const { values, contact } = prepareBusiness({ ...business, website: 'https://example.com', about: ' Кава й випічка ' });
		expect(values).toEqual({
			company: 'Кав’ярня на Ринку', name: 'Ірина', sector: 'food', address: '', website: 'https://example.com', about: 'Кава й випічка',
		});
		expect(contact).toBe('+380 67 123 45 67');
	});

	it('accepts every business category, old and new', () => {
		for (const sector of ['food', 'beauty', 'tourism', 'realestate']) expect(prepareBusiness({ ...business, sector }).values.sector).toBe(sector);
	});

	it('rejects an unknown sector', () => {
		expect(() => prepareBusiness({ ...business, sector: 'casino' })).toThrow(InputError);
	});

	it('rejects a website that is not http or https', () => {
		expect(() => prepareBusiness({ ...business, website: 'javascript:alert(1)' })).toThrow(InputError);
	});

	it('requires the company name', () => {
		expect(() => prepareBusiness({ ...business, company: ' ' })).toThrow(InputError);
	});
});

describe('jobStatusLabel', () => {
	it('shows a new or edited job as waiting for review', () => {
		expect(jobStatusLabel('new')).toBe('На перевірці');
		expect(jobStatusLabel('in-progress')).toBe('На перевірці');
		expect(jobStatusLabel('approved')).toBe('Опубліковано');
	});
});
