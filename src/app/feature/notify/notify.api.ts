import { environment } from '../../../environments/environment';

/**
 * Tells the team chat about a new entry through our API. The entry is already saved, so a failed
 * notice is ignored: the team still finds the entry in Firestore.
 */
export function notifyTeam(message: string): void {
	fetch(environment.apiUrl + '/api/telegram/contact', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ message }),
		keepalive: true,
	}).catch(() => undefined);
}
