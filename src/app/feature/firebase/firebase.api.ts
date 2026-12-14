import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { environment } from '../../../environments/environment';

/** The one Firebase app of the site, created on first use in the browser. */
export function firebaseApp(): FirebaseApp {
	return getApps()[0] ?? initializeApp(environment.firebase);
}
