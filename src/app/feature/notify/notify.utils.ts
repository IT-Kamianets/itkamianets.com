/** Longest notice we send; Telegram allows 4096 characters, the team needs only a summary. */
const maxLength = 900;

const clip = (value: string, max: number): string => {
	const line = value.replace(/\s+/g, ' ').trim();
	return line.length > max ? line.slice(0, max - 1) + '…' : line;
};

/**
 * The Telegram notice about a new or changed entry. It never carries the person's contact: the team
 * reads that in the Firebase console, at the path given on the last line.
 */
export function teamNotice(title: string, lines: readonly (string | false | null | undefined)[], path: string): string {
	const body = lines.filter((line): line is string => typeof line === 'string' && line.trim() !== '').map((line) => clip(line, 300));
	const text = ['IT Kamianets: ' + title, ...body, 'Перевірити: Firestore ' + path].join('\n');
	return text.length > maxLength ? text.slice(0, maxLength - 1) + '…' : text;
}
