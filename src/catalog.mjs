import { readFileSync } from 'node:fs';

function load(name) {
  return JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'));
}

export const roles = load('roles');
export const sectors = load('sectors');
export const departments = load('departments');
export const fields = load('fields');
export const { paths, orgBranches, branchTitle, sources, searchAliases } = load('reference');

export const catalog = { sectors, departments, roles, fields };
export const categoryOrder = Object.keys(catalog);
export const labels = { sectors: 'Sectors', departments: 'Departments', roles: 'Roles', fields: 'Fields of study & work' };

function project(records, key) {
  return Object.fromEntries(Object.entries(records).flatMap(([id, record]) =>
    Object.hasOwn(record, key) ? [[id, record[key]]] : []
  ));
}
export const workdays = project(roles, 'workday');
export const reviewerProfiles = project(roles, 'reviewer');
export const progressionBranches = project(roles, 'progression');
export const sectorBranches = project(sectors, 'branches');
export const sectorDepartments = project(sectors, 'departments');
export const departmentPreparation = project(departments, 'preparation');
export const departmentSectorFocus = project(sectors, 'studyFocus');

const names = new Intl.Collator('en', { sensitivity: 'base' });
export function sortedIds(type) {
  return Object.keys(catalog[type]).sort((a, b) => names.compare(catalog[type][a].name, catalog[type][b].name));
}
