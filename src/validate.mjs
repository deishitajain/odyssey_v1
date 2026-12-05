import { catalog, roles, sectors, departments, fields, worlds, featuredWorldIds, paths, orgBranches, sources } from './catalog.mjs';

const own = (object,key) => Object.hasOwn(object,key);

export function validateCatalog() {
  const issues = [];
  const check = (condition,message) => { if (!condition) issues.push(message); };
  for (const id of featuredWorldIds) check(worlds[id]?.feature,'Missing homepage feature '+id);
  for(const [category,records] of Object.entries(catalog)) {
    for(const [id,record] of Object.entries(records)){
      check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id),category+'/'+id+': invalid URL id');
      check(record.name && record.summary,category+'/'+id+': missing name or summary');
    }
  }
  for(const [id,role] of Object.entries(roles)){
    check(own(departments,role.department),id+': unknown department '+role.department);
    check(role.workday?.length===4,id+': missing workday');
    for(const key of ['day','skills','subjects','sources']){
      check(Array.isArray(role[key]) && role[key].length>0,id+': missing '+key);
    }
    check(role.preparation,id+': missing preparation');
    check(Object.keys(role.examples ?? {}).length>0,id+': missing sector examples');
    for(const sector of Object.keys(role.examples ?? {})){
      check(own(sectors,sector),id+': unknown sector '+sector);
      check(own(sectors[sector]?.departments ?? {},role.department),id+': missing contextual department in '+sector);
    }
    for(const ref of role.sources ?? []) check(own(sources,ref),id+': unknown source '+ref);
    for(const path of role.paths ?? []) check(own(paths,path),id+': unknown path '+path);
    for(const step of role.progression ?? []) {
      if(!step.includes(' ')) check(own(roles,step),id+': unknown progression role '+step);
    }
    check(role.paths?.length || role.progression?.includes(id) || Object.values(orgBranches).some(branch=>branch.includes(id)),id+': no career progression');
    for(const note of [...role.workday ?? [],...role.reviewer ?? []]) {
      for(const [,ref] of note.matchAll(/\{([^{}]+)\}/g)) check(own(roles,ref),id+': unknown reviewer role '+ref);
    }
  }
  for(const [id,dept] of Object.entries(departments)){
    check(dept.preparation?.length===3,id+': missing department preparation');
    check(Object.values(roles).some(role=>role.department===id),id+': empty department');
  }
  for(const [id,sector] of Object.entries(sectors)){
    check(sector.branches?.length===6 && new Set(sector.branches).size===6,id+': expected six distinct featured branches');
    for(const branch of sector.branches ?? []){
      check(own(orgBranches,branch),id+': unknown branch '+branch);
      for(const role of orgBranches[branch] ?? []) check(own(roles[role]?.examples ?? {},id),id+': missing sector example for '+role);
    }
    for(const dept of new Set([...Object.keys(sector.departments ?? {}),...Object.keys(sector.teams ?? {})])) {
      check(own(departments,dept) && own(sector.departments ?? {},dept),id+': missing department '+dept);
      check(Object.values(roles).some(role=>role.department===dept&&own(role.examples ?? {},id)),id+': no roles for '+dept);
    }
  }
  for(const [id,field] of Object.entries(fields)){
    check(field.study && field.entry && field.roles?.length && field.refs?.length,id+': incomplete field');
    for(const role of field.roles ?? []) check(own(roles,role),id+': unknown role '+role);
    for(const ref of field.refs ?? []) check(own(sources,ref),id+': unknown source '+ref);
  }
  for(const [id,world] of Object.entries(worlds)) {
    check(world.situation && world.sectors?.length && world.sources?.length,id+': incomplete world');
    check(new Set(world.steps?.map(step=>step.role)).size>=3,id+': expected at least three roles in the story');
    for(const sector of world.sectors ?? []) check(own(sectors,sector),id+': unknown sector '+sector);
    for(const ref of world.sources ?? []) check(own(sources,ref),id+': unknown source '+ref);
    for(const {role,title,detail} of world.steps ?? []) {
      check(own(roles,role),id+': unknown role '+role);
      check(title && detail,id+': incomplete step for '+role);
    }
    if (world.decision) {
      const {title,prompt,options,evidence,storyTitle} = world.decision;
      check(title && prompt && storyTitle && options?.length>=2 && evidence?.length>=2,id+': incomplete decision');
      for (const clue of evidence ?? []) check(clue.title && clue.detail,id+': incomplete evidence');
      for (const option of options ?? []) {
        check(option.title && option.consequence && option.roles?.length,id+': incomplete decision option');
        for (const role of option.roles ?? []) {
          check(world.steps?.some(step=>step.role===role),id+': decision role must appear in the story');
        }
      }
    }
    if (world.feature) {
      const {image,chapters,metrics,money} = world.feature;
      check(/^[-a-z0-9]+\.jpg$/.test(image?.file ?? '') && image.alt && image.credit,id+': incomplete image attribution');
      if (image?.source || image?.license || image?.licenseLabel) {
        check(image.source && image.license && image.licenseLabel,id+': incomplete external image attribution');
      }
      check(metrics?.length && chapters?.length,id+': incomplete world feature');
      check(!world.feature.tone || ['boardroom','gallery'].includes(world.feature.tone),id+': unknown visual theme');
      const anchors = new Set();
      for (const chapter of chapters ?? []) {
        check(/^[a-z-]+$/.test(chapter.id) && !anchors.has(chapter.id),id+': invalid chapter ID '+chapter.id);
        anchors.add(chapter.id);
        check(chapter.title && chapter.question && chapter.paragraphs?.length && chapter.roles?.length && chapter.fact?.text,id+': incomplete chapter '+chapter.id);
        for (const role of chapter.roles ?? []) check(world.steps?.some(step=>step.role===role),id+': missing chapter role '+role);
        for (const ref of chapter.sources ?? []) check(own(sources,ref),id+': unknown chapter source '+ref);
      }
      for (const item of money ?? []) check(item.title && item.number && item.detail && own(sources,item.source),id+': incomplete revenue item');
    }
  }
  for(const [id,branch] of Object.entries(orgBranches)){
    check(branch.length>=2,id+': incomplete branch');
    for(const role of branch) check(own(roles,role),id+': unknown role '+role);
  }
  for(const [id,path] of Object.entries(paths)){
    for(const [,,role] of path.steps) if(role) check(own(roles,role),id+': unknown role '+role);
  }
  if (issues.length) throw Error('Catalog validation failed:\n'+issues.map(issue=>' - '+issue).join('\n'));
}
