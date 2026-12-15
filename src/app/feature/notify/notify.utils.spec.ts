import { describe, expect, it } from 'vitest';
import { teamNotice } from './notify.utils';

describe('teamNotice', () => {
	it('puts the title, the filled lines and the path on separate lines', () => {
		expect(teamNotice('Нова вакансія', ['Бариста', '', null, false, 'Кава на Ринку'], 'jobs/a1')).toBe(
			'IT Kamianets: Нова вакансія\nБариста\nКава на Ринку\nПеревірити: Firestore jobs/a1',
		);
	});

	it('shortens long lines and the whole notice', () => {
		const line = 'а'.repeat(500);
		const notice = teamNotice('Повідомлення', [line, line, line, line], 'messages/x');
		expect(notice.length).toBeLessThanOrEqual(900);
		expect(notice.split('\n')[1]).toHaveLength(300);
	});

	it('joins whitespace inside a line', () => {
		expect(teamNotice('T', ['перший\n\nрядок'], 'p')).toContain('\nперший рядок\n');
	});
});
