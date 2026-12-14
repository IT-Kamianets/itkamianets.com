export type IntakeKind = 'messages' | 'requests' | 'profiles' | 'team' | 'hide-profile';

export type RequestKind = 'job' | 'software' | 'service';

export interface MessageEntry {
	name: string;
	description: string;
}

/** The fields of a job, shared by the job request and the jobs a business posts on /profile/. */
export interface JobFields {
	jobType: string;
	jobTitle: string;
	duties: string;
	formats: string[];
	pay: string;
	headcount: number | null;
	noExperience: boolean;
	grantHelp: boolean;
}

export interface RequestEntry extends JobFields {
	kind: RequestKind;
	company: string;
	name: string;
	candidate: string;
	needs: string[];
	description: string;
	website: string;
	serviceType: string;
	serviceDescription: string;
	timeline: string;
	budget: string;
}

export interface ProfileEntry {
	name: string;
	personType: string;
	school: string;
	jobTypes: string[];
	formats: string[];
	level: string;
	hours: number | null;
	pay: string;
	skills: string;
	bio: string;
	portfolio: string;
	publish: boolean;
}

/** A profile as the public directory shows it. */
export interface PublicProfile extends Omit<ProfileEntry, 'publish'> {
	id: string;
}

/** A request to join the team: test, build, design or bring an own project. */
export interface TeamApplicationEntry {
	name: string;
	roles: string[];
	level: string;
	hours: number | null;
	idea: string;
	portfolio: string;
	school: string;
}

/** Review state of an entry. Visitors always write `new`; only the team changes it. */
export type EntryStatus = 'new' | 'in-progress' | 'approved' | 'rejected' | 'done';

/** A job as the jobs board shows it. The business name and category are copied from its profile. */
export interface PublicJob extends JobFields {
	id: string;
	company: string;
	category: string;
	created: Date | null;
}

export interface Prepared<T> {
	values: T;
	contact: string;
}
