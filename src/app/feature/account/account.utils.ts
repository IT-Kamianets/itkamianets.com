import { businessSectors } from '../intake/intake.data';
import { contact, FormValues, one, text, webAddress } from '../intake/intake.utils';
import { BusinessForm } from './account.interface';

/** Reads a form into one string per field, or every value of a repeated field (checkboxes). */
export function formValues(form: HTMLFormElement): FormValues {
	const data: Record<string, string | string[]> = {};
	for (const [key, value] of new FormData(form)) {
		if (typeof value !== 'string') continue;
		const known = data[key];
		data[key] = known === undefined ? value : [...(Array.isArray(known) ? known : [known]), value];
	}
	return data;
}

export function prepareBusiness(data: FormValues): BusinessForm {
	return {
		values: {
			company: text(data, 'company', 100, 'Назва бізнесу', true),
			name: text(data, 'name', 80, 'Контактна особа', true),
			sector: one(data, 'sector', businessSectors),
			address: text(data, 'address', 150, 'Адреса'),
			website: webAddress(data, 'website', 200, 'Сайт або сторінка'),
			about: text(data, 'about', 600, 'Про бізнес'),
		},
		contact: contact(data),
	};
}
