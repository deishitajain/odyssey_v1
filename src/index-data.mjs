import { catalog, categoryOrder, sortedIds, roles, sectors, departments, sectorDepartments, searchAliases } from './catalog.mjs';
import { normalizeSearch } from './search.mjs';

export function makeSearchIndex() {
  return Object.fromEntries(categoryOrder.map(type => [type, sortedIds(type).map(id => {
    const item = catalog[type][id];
    const title = normalizeSearch(item.name);
    const aliases = normalizeSearch(searchAliases[id] || '');
    const metadata = type === 'roles' ? [departments[item.department].name, ...Object.keys(item.examples).map(key => sectors[key].name)]
      : type === 'sectors' ? Object.keys(sectorDepartments[id]).map(key => departments[key].name)
      : type === 'fields' ? [item.study, ...item.roles.map(key => roles[key].name)]
      : type === 'worlds' ? [item.situation, ...item.steps.map(step => roles[step.role].name), ...item.sectors.map(key => sectors[key].name)] : [];
    return {
      id, name: item.name, summary: item.summary, title,
      aliases: aliases.split(' ').filter(Boolean),
      text: normalizeSearch([title, aliases, item.summary, ...metadata].join(' ')),
      ...(type === 'roles' && { department: item.department, departmentName: departments[item.department].name }),
      ...(type === 'sectors' && { color: item.color })
    };
  })]));
}
