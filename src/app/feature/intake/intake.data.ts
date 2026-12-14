import jobGroups from '../../../data/catalog/job-types.json';
import serviceTypes from '../../../data/catalog/service-types.json';
import options from '../../../data/catalog/options.json';

export type Labels = Readonly<Record<string, string>>;

export const jobTypes: Labels = Object.assign({}, ...jobGroups.map((group) => group.types));
export const services: Labels = serviceTypes;
export const requestKinds: Labels = options.requestKinds;
export const businessNeeds: Labels = options.businessNeeds;
export const budgets: Labels = options.budgets;
export const personTypes: Labels = options.personTypes;
export const workFormats: Labels = options.workFormats;
export const levels: Labels = options.levels;
