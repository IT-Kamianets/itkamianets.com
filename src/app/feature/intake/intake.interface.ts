export type IntakeKind = 'messages' | 'requests' | 'profiles' | 'hide-profile';

export type RequestKind = 'job' | 'software' | 'service';

export interface MessageEntry {
	name: string;
	description: string;
}

export interface RequestEntry {
	kind: RequestKind;
	company: string;
	name: string;
	candidate: string;
	jobType: string;
	jobTitle: string;
	duties: string;
	formats: string[];
	pay: string;
	headcount: number | null;
	noExperience: boolean;
	grantHelp: boolean;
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

export interface Prepared<T> {
	values: T;
	contact: string;
}
