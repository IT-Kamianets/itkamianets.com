import jobGroups from '../../../data/catalog/job-types.json';
import serviceTypes from '../../../data/catalog/service-types.json';
import options from '../../../data/catalog/options.json';
import categories from '../../../data/catalog/business-categories.json';

export type Labels = Readonly<Record<string, string>>;

// The JSON import types every group with the keys of the others as optional, so it is narrowed here.
export const jobTypeGroups: readonly { id: string; title: string; types: Labels }[] = jobGroups as unknown as readonly { id: string; title: string; types: Labels }[];
export const jobTypes: Labels = Object.assign({}, ...jobGroups.map((group) => group.types));
export const services: Labels = serviceTypes;
export const requestKinds: Labels = options.requestKinds;
export const businessNeeds: Labels = options.businessNeeds;
export const budgets: Labels = options.budgets;
export const personTypes: Labels = options.personTypes;
export const workFormats: Labels = options.workFormats;
export const levels: Labels = options.levels;
export const teamRoles: Labels = options.teamRoles;

/** Kinds of local business, used by the business form, the jobs board and the projects page. */
export const businessCategories: readonly { id: string; title: string; examples: string }[] = categories;
export const businessSectors: Labels = Object.fromEntries(categories.map(({ id, title }) => [id, title]));
