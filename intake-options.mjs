import jobGroups from './src/data/catalog/job-types.json' with { type: 'json' };
import serviceTypes from './src/data/catalog/service-types.json' with { type: 'json' };
import options from './src/data/catalog/options.json' with { type: 'json' };
import businessCategories from './src/data/catalog/business-categories.json' with { type: 'json' };

export { businessCategories, jobGroups, serviceTypes };

export const jobTypes = Object.assign({}, ...jobGroups.map((group) => group.types));

export const { requestKinds, businessNeeds, budgets, personTypes, workFormats, levels, teamRoles } = options;
