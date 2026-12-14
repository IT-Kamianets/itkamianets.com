import { describe, expect, it } from 'vitest';
import { InputError } from '../intake/intake.utils';
import { prepareBusiness } from './account.utils';

const business = { company: 'Кав’ярня на Ринку', name: 'Ірина', sector: 'food', contact: '+380 67 123 45 67' };

describe('prepareBusiness', () => {
	it('keeps the fields and splits the contact out', () => {
		const { values, contact } = prepareBusiness({ ...business, website: 'https://example.com', about: ' Кава й випічка ' });
		expect(values).toEqual({
			company: 'Кав’ярня на Ринку', name: 'Ірина', sector: 'food', address: '', website: 'https://example.com', about: 'Кава й випічка',
		});
		expect(contact).toBe('+380 67 123 45 67');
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
