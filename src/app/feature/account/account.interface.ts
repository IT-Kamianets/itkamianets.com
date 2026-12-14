import { EntryStatus, JobFields, Prepared, ProfileEntry } from '../intake/intake.interface';

/** What the visitor told us during onboarding. */
export type Role = 'worker' | 'business';

/** The signed-in person, as the profile pages need them. */
export interface AccountUser {
	uid: string;
	name: string;
	email: string;
}

export interface BusinessEntry {
	company: string;
	name: string;
	sector: string;
	address: string;
	website: string;
	about: string;
}

/** A worker profile with its private contact, as the owner edits it. */
export type WorkerForm = Prepared<ProfileEntry>;

/** Business details with their contact, as the owner edits them. */
export type BusinessForm = Prepared<BusinessEntry>;

/** A job the business posted, as its owner sees it on /profile/. */
export interface OwnJob extends JobFields {
	id: string;
	status: EntryStatus;
}
