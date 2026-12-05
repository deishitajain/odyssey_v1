import { readFileSync } from 'node:fs';

function load(name) {
  return JSON.parse(readFileSync(new URL('../data/' + name + '.json', import.meta.url), 'utf8'));
}

function extend(name, additions) {
  const original = load(name);
  for (const id of Object.keys(additions)) {
    if (Object.hasOwn(original, id)) throw Error('Duplicate catalog entry in '+name+': '+id);
  }
  return {...original,...additions};
}

export const roles = extend('roles', load('world-roles'));
export const sectors = load('sectors');
export const departments = load('departments');
export const fields = load('fields');
export const worlds = load('worlds');
export const featuredWorldIds = ['eras-tour','board-meeting','artwork-exhibition'];
export const { paths, orgBranches, branchTitle, sources: coreSources, searchAliases } = load('reference');
export const sources = {...coreSources,...load('world-sources')};

export const catalog = { sectors, departments, roles, fields, worlds };
export const categoryOrder = Object.keys(catalog);
export const labels = { sectors: 'Sectors', departments: 'Departments', roles: 'Roles', fields: 'Fields of study & work', worlds: 'Worlds of work' };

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
  return Object.keys(catalog[type]).sort((a, b) => {
    const priority = type === 'worlds' ? featurePosition(a)-featurePosition(b) : 0;
    return priority || names.compare(catalog[type][a].name, catalog[type][b].name);
  });
}

function featurePosition(id) {
  const position = featuredWorldIds.indexOf(id);
  return position < 0 ? featuredWorldIds.length : position;
}
