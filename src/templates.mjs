
import { catalog, labels, categoryOrder, sortedIds, roles, sectors, departments, fields, worlds, featuredWorldIds,
  workdays, reviewerProfiles, progressionBranches, sectorBranches, sectorDepartments,
  departmentPreparation, departmentSectorFocus, paths, orgBranches, branchTitle, sources } from './catalog.mjs';

function progressionFor(roleId, context) {
  const role = roles[roleId];
  if (role.paths.length) return role.paths.map(id => paths[id]);
  const preferred = context ? sectorBranches[context] : [];
  const key = [...preferred,departmentBranch(role.department,context),...Object.keys(orgBranches)].find(branch => orgBranches[branch]?.includes(roleId));
  const sequence = progressionBranches[roleId] || [...orgBranches[key]].reverse();
  return [{
    name: departments[role.department].name + " career progression",
    note: roleId === "chartered-accountant" || roleId === "accounting-associate"
      ? "One route through accounting and financial leadership. Chartered Accountant is a qualification with its own requirements. Employers can use different titles and offer other routes."
      : "An illustrative path through the work. People can take other routes, and employers use different titles and levels.",
    steps: sequence.map(id => Object.hasOwn(roles,id)
      ? [roles[id].name,roles[id].summary,id]
      : [id[0].toUpperCase()+id.slice(1),"Take on a broader scope of work and responsibility."])
  }];
}

function departmentBranch(id,context){
  const featured=context && sectorBranches[context].find(key=>roles[orgBranches[key][0]].department===id);
  if(featured) return featured;
  if(id==="science" && context && context!=="agriculture") return ({healthcare:"clinicalResearch",manufacturing:"industrialResearch"})[context] || "userResearch";
  if(id==="audit" && context && !["finance","professional"].includes(context)) return "internalAudit";
  if(id==="risk" && context && !["finance","banking"].includes(context)) return "operationalRisk";
  return id;
}

function titlePage(title, description, parent, context) {
  const crumbLink = context
    ? '<a href="#/sectors/' + context + '">' + sectors[context].name + '</a>'
    : '<a href="#/' + parent + '">' + labels[parent] + '</a>';
  const crumbs = parent ? '<nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Odyssey</a><span aria-hidden="true">/</span>' + crumbLink + '<span aria-hidden="true">/</span><span aria-current="page">' + title + '</span></nav>' : '';
  return crumbs + '<div class="entry"><h1>' + title + '</h1><p class="intro">' + description + '</p></div>';
}

function card(type, id, detail, context) {
  const item = catalog[type][id];
  const attr = type === "sectors" ? ' sector-card" style="--accent:' + item.color : '';
  const meta = type === "roles" ? '<span class="meta">' + departments[item.department].name + '</span>' : '';
  const href = '#/' + type + '/' + id + (context ? '/' + context : '');
  return '<a class="card' + attr + '" href="' + href + '"><div class="card-head"><h3>' + item.name + '</h3><span aria-hidden="true">↗</span></div><p>' + (detail || item.summary) + '</p>' + meta + '</a>';
}

function cards(items) {
  return '<div class="cards">' + items.join("") + '</div>';
}

function section(heading, body) {
  return '<section class="section"><h2>' + heading + '</h2>' + body + '</section>';
}

function box(title, body, extraClass = "") {
  return '<div class="box ' + extraClass + '"><h3>' + title + '</h3>' + body + '</div>';
}

function list(items) {
  return '<ul>' + items.map(item => '<li>' + item + '</li>').join("") + '</ul>';
}

function chip(type, id, context, trackRole = false) {
  return '<a class="chip" href="#/' + type + '/' + id + (context ? '/' + context : '') + '"'
    + (trackRole ? ' data-world-role="' + id + '"' : '') + '>' + catalog[type][id].name + '</a>';
}

function home() {
  return '<section class="hero home-hero"><div class="hero-copy"><span class="kicker">The career encyclopedia</span><h1>Explore the world of work.</h1><p>See what people do, how teams work together, and where a job can take you.</p><a class="hero-scroll" href="#home-worlds-heading">Step inside a world <span aria-hidden="true">↓</span></a></div><div class="art" aria-hidden="true"><div class="orbit"></div><div class="orbit"></div><div class="orbit"></div><div class="orb"></div><span class="star">✦</span><span class="star">✧</span></div></section>'
    + '<section class="home-featured-worlds" aria-labelledby="home-worlds-heading"><h2 id="home-worlds-heading">Step inside a world</h2>'
    + '<div class="home-world-grid">' + featuredWorldIds.map(id => {
      const {summary,feature} = worlds[id];
      return '<a class="home-world-card" href="#/worlds/' + id + '"><img src="./assets/' + feature.image.file + '" alt="" width="960" height="540">'
        + '<div><h3>' + feature.headline + '</h3><p>' + summary + '</p></div></a>';
    }).join("") + '</div></section>'
    + '<section class="sector-home-grid" id="home-sectors" tabindex="-1" aria-labelledby="home-sectors-heading"><h2 id="home-sectors-heading">Explore sectors</h2>'
    + cards(sortedIds("sectors").map(id => card("sectors", id))) + '</section>';
}

function searchControls(label) {
  return '<div class="catalog-search" role="search"><label for="catalog-query">' + label + '</label><input id="catalog-query" type="search" spellcheck="false" autocomplete="off"></div>';
}

function searchOutput() {
  return '<p id="result-count" class="fine" role="status"></p><div class="search-results" id="catalog-results"></div>';
}

function indexPage(type) {
  if (type !== "roles") {
    const descriptions = {
      fields:"Start with what you might study or the kind of work that interests you. Explore the roles and sectors it can lead to.",
      sectors:"See which teams and jobs are involved in different parts of the economy.",
      departments:"Explore common teams and the roles within them. Companies group and name teams differently.",
      worlds:"Step into a work setting and discover the people who make it run."
    };
    const description = descriptions[type];
    const name = type === "fields" ? "fields" : type;
    return titlePage(labels[type], description) + searchControls("Search " + name) + searchOutput();
  }
  return titlePage("Roles", "See what people do, what skills they use, and which roles you could explore next.")
    + searchControls("Search roles") + '<div class="filters" role="group" aria-label="Filter roles by department"><button type="button" data-department="all" aria-pressed="true">All roles</button>'
    + Object.entries(departments).map(([id, dep]) => '<button type="button" data-department="' + id + '" aria-pressed="false">' + dep.name + '</button>').join("")
    + '</div>' + searchOutput();
}

function sourceLinks(ids) {
  return list(ids.map(key => {
    const [name,url] = sources[key];
    return '<li><a target="_blank" rel="noopener noreferrer" href="' + url + '">' + name + '</a></li>';
  }));
}

function fieldPage(id) {
  const field = fields[id];
  const sectorIds = new Set(field.roles.flatMap(roleId => Object.keys(roles[roleId].examples)));
  const places = sortedIds("sectors").filter(sector => sectorIds.has(sector));
  return titlePage(field.name,field.summary,"fields")
    + section("What to study", '<div class="prep-grid field-prep">' + box("Subjects and skills",'<p>' + field.study + '</p>') + box("Ways to get started",'<p>' + field.entry + '</p>') + '</div>')
    + section("Roles to explore", cards(field.roles.map(roleId => card("roles",roleId))))
    + section("Where this work shows up", '<div class="chips">' + places.map(sector => chip("sectors",sector)).join("") + '</div>')
    + '<div class="source-note evidence">' + reveal("Sources and further reading",sourceLinks(field.refs)) + '</div>';
}

function searchPage() {
  return titlePage("Search Odyssey","Find a sector, department, role, field or world by name or keyword.")
    + searchControls("Search the catalog")
    + '<div class="filters" role="group" aria-label="Search category"><button type="button" data-scope="all" aria-pressed="true">All</button>'
    + categoryOrder.map(type => '<button type="button" data-scope="' + type + '" aria-pressed="false">' + (type === "fields" ? "Fields" : labels[type]) + '</button>').join("")
    + '</div>' + searchOutput();
}

function worldPage(id) {
  const world = worlds[id];
  const roleChip = role => chip("roles",role,world.sectors.find(sector => Object.hasOwn(roles[role].examples,sector)), Boolean(world.feature));
  if (world.feature) return featurePage(id, world, roleChip);
  const links = world.steps.map(({role,title,detail}) => {
    return '<li><h3>' + title + '</h3><p>' + detail + '</p><div class="chips">' + roleChip(role) + '</div></li>';
  }).join("");
  const story = '<ol class="path world-path">' + links + '</ol>';
  const situation = world.decision
    ? '<div class="box example world-situation"><p>' + world.situation + '</p><div class="world-evidence">'
      + world.decision.evidence.map(({title,detail}) => box(title,'<p>' + detail + '</p>')).join("") + '</div></div>'
    : '<div class="box example"><p>' + world.situation + '</p></div>';
  const work = world.decision ? section(world.decision.title,
    '<p class="world-decision-prompt">' + world.decision.prompt + '</p>'
      + '<div class="world-decisions">' + world.decision.options.map(({title,consequence,roles}) =>
        '<details name="world-choice"><summary>' + title + '</summary><div class="detail-body"><p>' + consequence
        + '</p><div class="chips">' + roles.map(roleChip).join("") + '</div></div></details>'
      ).join("") + '</div>'
      + '<div class="detail-list world-context">' + reveal(world.decision.storyTitle,story) + '</div>')
    : section("How the work moves",story);
  return titlePage(world.name,world.summary,"worlds")
    + '<div class="chips">' + world.sectors.map(sector => chip("sectors",sector)).join("") + '</div>'
    + section("The situation",situation)
    + work
    + '<div class="source-note evidence">' + reveal("Sources and further reading",
      '<p class="fine">The scenario is illustrative. The references describe the work and roles behind it.</p>' + sourceLinks(world.sources)) + '</div>' + feedbackPrompt(id);
}

function feedbackPrompt(id) {
  return '<p class="world-feedback fine">Which world should we map next? <a href="https://github.com/deishitajain/odyssey_v1/issues/new?template=world-request.yml&amp;title='
    + encodeURIComponent('World suggestion after '+worlds[id].name) + '">Tell us →</a> <span>(public GitHub form)</span></p>';
}

function featurePage(id, world, roleChip) {
  const {eyebrow,headline,image,metrics,context,chapters,money,tone} = world.feature;
  const credit = image.source
    ? '<a href="' + image.source + '">' + image.credit + '</a> <a href="' + image.license + '">' + image.licenseLabel + '</a> · Cropped for layout'
    : image.credit;
  const photo = '<figure class="feature-photo"><img src="../../assets/' + image.file + '" width="' + (image.width ?? 960)
    + '" height="' + (image.height ?? 720) + '" alt="' + image.alt
    + '" fetchpriority="high"><figcaption>' + credit + '</figcaption></figure>';
  const hero = '<section class="feature-hero"><div class="feature-intro"><a class="feature-back" href="#/worlds">← Worlds of work</a>'
    + '<p class="feature-kicker">' + eyebrow + '</p><h1>' + headline + '</h1><p>' + world.summary + '</p>'
    + '<a class="feature-start" href="#' + chapters[0].id + '">' + (money ? "Start with the first deal" : "Start at the beginning") + ' ↓</a></div>' + photo + '</section>';
  const numbers = '<dl class="feature-metrics">' + metrics.map(({value,label}) => '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>').join("") + '</dl>';
  const chaptersNav = '<nav class="feature-nav" aria-label="Chapters"><details class="feature-index"><summary>Chapters</summary><ol>'
    + chapters.map(chapter => '<li><a href="#' + chapter.id + '"><span>' + chapter.number + '</span> ' + chapter.title + '</a></li>').join("")
    + '</ol></details><span class="feature-index-position" aria-hidden="true" hidden></span></nav>';
  const story = chapters.map(({id,number,title,question,paragraphs,roles,fact,sources}) =>
    '<section class="feature-chapter" id="' + id + '"><div class="chapter-intro"><span aria-hidden="true" class="chapter-number">' + number
    + '</span><h2 tabindex="-1">' + title + '</h2><p>' + question + '</p></div><div class="chapter-body">'
    + paragraphs.map(text=>'<p>' + text + '</p>').join("")
    + '<aside class="chapter-fact"><strong>' + fact.label + '</strong><p>' + fact.text + '</p></aside>'
    + '<div class="chapter-roles"><h3>Meet the people behind it</h3><div class="chips">' + roles.map(roleChip).join("") + '</div></div>'
    + '<div class="feature-chapter-sources evidence">' + reveal("Chapter sources",sourceLinks(sources))
    + '</div><span class="world-read-marker" aria-hidden="true" data-world-chapter="' + number + '"></span></div></section>'
  ).join("");
  const receipts = money?.length ? '<section class="feature-receipts"><h2>Four ways the tour reached paying audiences</h2><div class="receipt-grid">'
    + money.map(({title,number,detail,source}) => {
      const [label,url] = sources[source];
      return '<div class="receipt"><h3>' + title + '</h3><strong>' + number + '</strong><p>' + detail + '</p><a href="' + url
        + '" target="_blank" rel="noopener noreferrer">' + label + '</a></div>';
    }).join("") + '</div></section>' : "";
  return '<article class="world-feature' + (tone ? ' world-feature--' + tone : '') + '" data-world="' + id + '">'
    + hero + numbers + '<p class="feature-context">' + context + '</p>' + chaptersNav + story + receipts
    + '<div class="feature-footer evidence">' + reveal("All sources",sourceLinks(world.sources))
    + feedbackPrompt(id) + '<a class="chip" href="#/worlds">Explore more worlds</a></div></article>';
}

function orgRoleList(roleIds, context) {
  const links = roleIds.map(roleId => {
    const suffix = context && Object.hasOwn(roles[roleId].examples, context) ? '/' + context : '';
    return '<li><a class="org-role" href="#/roles/' + roleId + suffix + '"><span>' + roles[roleId].name + '</span><span aria-hidden="true">↗</span></a></li>';
  }).join("");
  return '<ol>' + links + '</ol>';
}

function orgBranch(roleIds, context) {
  return '<div class="org-branch">' + orgRoleList(roleIds, context) + '</div>';
}

function orgTree(sectorId) {
  const branches = sectorBranches[sectorId].map(key => {
    const branch = orgBranches[key];
    const departmentId = roles[branch[0]].department;
    const name = branchTitle[key] || departments[departmentId].name;
    const heading = '<h3><a href="#/departments/' + departmentId + '/' + sectorId + '">' + name + '</a></h3>';
    const other = Object.entries(roles).filter(([roleId, role]) =>
      role.department === departmentId && Object.hasOwn(role.examples, sectorId) && !branch.includes(roleId)
    ).map(([roleId]) => roleId);
    const remaining = branch.slice(3);
    const hiddenCount = remaining.length + other.length;
    const details = (remaining.length ? orgRoleList(remaining, sectorId) : "")
      + (other.length ? '<p class="fine org-other">Other roles on this team</p>' + orgRoleList(other, sectorId) : "");
    const label = "Show " + hiddenCount + " more " + (hiddenCount === 1 ? "role" : "roles");
    return '<div class="org-branch">' + heading + orgRoleList(branch.slice(0,3), sectorId)
      + (hiddenCount ? '<details class="org-more"><summary>' + label + '</summary>' + details + '</details>' : "") + '</div>';
  });
  return '<p class="fine">Six teams chosen to show the work that defines this sector and the functions it relies on. Their size and structure vary by employer. Select a role or expand a team to explore more positions.</p>'
    + '<div class="org-root">Organisation at a glance</div><div class="org-grid">' + branches.join("") + '</div>';
}

function sectorPage(id) {
  const sector = sectors[id];
  const teams = Object.entries(sector.teams);
  const treeRoles = new Set(sectorBranches[id].flatMap(branch => orgBranches[branch]));
  const treeDepartments = new Set([...treeRoles].map(roleId => roles[roleId].department));
  const otherTeams = Object.entries(sectorDepartments[id]).filter(([department]) => !treeDepartments.has(department));
  return titlePage(sector.name, sector.summary, "sectors")
    + section("How teams work together", box(sector.scenarioTitle, '<p>' + sector.scenario + '</p>' + list(teams.map(([team, work]) => '<a href="#/departments/' + team + '/' + id + '">' + departments[team].name + '</a> · ' + work)), "example"))
    + section("Roles in " + sector.name, orgTree(id))
    + (otherTeams.length ? section("More teams in " + sector.name, cards(otherTeams.map(([department,[summary]]) => card("departments",department,summary,id)))) : "");
}

function departmentRoles(id, entries, context) {
  const available = new Set(entries.map(([roleId]) => roleId));
  const preferred = departmentBranch(id, context);
  const line = (orgBranches[preferred] || []).filter(roleId => available.has(roleId));
  const other = entries.filter(([roleId]) => !line.includes(roleId));
  const ladder = line.length > 1
    ? '<p class="fine">Sample team structure. Titles, levels and reporting lines vary by organisation.</p><div class="department-ladder">' + orgBranch(line, context) + '</div>'
    : '';
  const remaining = ladder ? other : entries;
  const more = remaining.length
    ? '<div class="department-ladder">' + (ladder ? '<h3 class="section">Other roles on this team</h3>' : '')
      + remaining.map(([roleId]) => orgBranch([roleId], context)).join("") + '</div>'
    : '';
  return section("Roles in " + departments[id].name, ladder + more);
}

function departmentPrep(id, context) {
  const [qualifications, subjects, evidence] = departmentPreparation[id];
  const focus = departmentSectorFocus[context]?.[id];
  const content = '<div class="qual-grid">'
    + box("Typical qualifications", '<p>' + qualifications + '</p>')
    + box("What to study", list(subjects))
    + box("What to be ready to show", '<p>' + evidence + '</p>') + '</div>';
  return section("Before you apply", content + (focus ? box("What to know in " + sectors[context].name, '<p>' + focus + '</p>', "example") : ""));
}

function departmentPage(id, context) {
  const department = departments[id];
  const rolesInDepartment = Object.entries(roles).filter(([, role]) => role.department === id);
  const overview = sectorDepartments[context]?.[id];
  if (overview) {
    const sector = sectors[context];
    const contextualRoles = rolesInDepartment.filter(([, role]) => Object.hasOwn(role.examples, context));
    const example = sector.teams[id] ? box(sector.scenarioTitle, '<p>' + sector.scenario + '</p><p>' + sector.teams[id] + '</p>', "example") : "";
    return titlePage(department.name + " in " + sector.name, overview[0], "departments", context)
      + section("Inside the department", '<div class="stack">' + box("Who they work with", '<p>' + overview[1] + '</p>') + example + '</div>')
      + departmentRoles(id, contextualRoles, context)
      + departmentPrep(id, context);
  }
  const sectorsInDepartment = new Set(rolesInDepartment.flatMap(([, role]) => Object.keys(role.examples)));
  const collaboration = box("Who they work with", '<p>' + department.people + '</p>');
  const ml = id === "data" ? box("What if I like machine learning?", '<p>Start by comparing what you’d be doing. Data science may put more emphasis on framing questions and evaluating models. ML engineering may put more emphasis on building and operating the software that uses them. A product role can use ML in a product without owning the model implementation. Check the responsibilities in each job description.</p><div class="chips">' + ["data-scientist","machine-learning-engineer","product-manager"].map(roleId => chip("roles", roleId)).join("") + '</div>', "example") : '';
  return titlePage(department.name, department.summary, "departments")
    + section("Inside the department", '<div class="stack">' + collaboration + ml + '</div>')
    + departmentRoles(id, rolesInDepartment)
    + departmentPrep(id)
    + section("This department across sectors", cards([...sectorsInDepartment].map(sectorId => {
      const sector = sectors[sectorId];
      return '<a class="card" href="#/departments/' + id + '/' + sectorId + '"><div class="card-head"><h3>' + sector.name + '</h3><span aria-hidden="true">↗</span></div><p>' + sectorDepartments[sectorId][id][0] + '</p></a>';
    })));
}

function pathBox(path, current, context) {
  const steps = path.steps.map(([name, description, role]) => {
    const suffix = role && Object.hasOwn(roles[role].examples, context) ? '/' + context : '';
    const label = role && current !== role ? '<a href="#/roles/' + role + suffix + '">' + name + '</a>' : '<strong' + (role === current ? ' aria-current="step"' : '') + '>' + name + '</strong>';
    return '<li>' + label + '<span class="fine">' + description + '</span></li>';
  }).join("");
  return box(path.name, '<p class="fine">' + path.note + '</p><ol class="path">' + steps + '</ol>');
}

function roleReference(id, context) {
  const role = roles[id];
  const suffix = context && Object.hasOwn(role.examples, context) ? "/" + context : "";
  return '<a href="#/roles/' + id + suffix + '">' + role.name + '</a>';
}

function reportingLine(roleId, context) {
  const profile = roles[roleId];
  if (!context && profile.org) return profile.org;
  const featured = context ? sectorBranches[context].map(key => orgBranches[key]).find(items => items.includes(roleId)) : undefined;
  const department = orgBranches[departmentBranch(profile.department, context)];
  const branch = featured || (department?.includes(roleId) ? department : undefined);
  if (!branch) return profile.org;
  const index = branch.indexOf(roleId);
  const manager = branch[index - 1];
  const directReport = branch[index + 1];
  const reportsTo = manager ? 'This role reports to the ' + roleReference(manager, context) + '.' : 'This role leads the team in this example.';
  return directReport ? reportsTo + ' The ' + roleReference(directReport, context) + ' reports to this role.' : reportsTo;
}

function reveal(title, content) {
  return '<details><summary>' + title + '</summary><div class="detail-body">' + content + '</div></details>';
}

function rolePage(id, requestedContext) {
  const role = roles[id];
  const context = Object.hasOwn(role.examples, requestedContext) ? requestedContext : undefined;
  const contextual = context
    ? section(role.name + " in " + sectors[context].name, box("What the work looks like", '<p>' + role.examples[context] + '</p><div class="chips">' + chip("sectors", context) + '</div>', "example"))
    : '';
  const [conversations, signals, oversight, output] = workdays[id];
  const review = (reviewerProfiles[id]?.[0] || oversight).replace(/\{([a-z-]+)\}/g, (_, reviewer) => roleReference(reviewer, context));
  const reporting = reportingLine(id, context);
  const working = '<div class="work-overview">'
    + box("A typical day", list(role.day), "example")
    + box("Who you work with", '<p>' + conversations + '</p>' + (reporting ? '<p class="fine"><strong>Example reporting line.</strong> ' + reporting + '</p>' : ''))
    + '</div><div class="detail-list">'
    + reveal("What you track, deliver and get feedback on", '<p><strong>What you keep tabs on.</strong> ' + signals + '</p><p><strong>What you hand over.</strong> ' + output + '</p><p><strong>Who reviews your work.</strong> ' + review + '</p>' + (role.setting ? '<p><strong>Hours and flexibility.</strong> ' + role.setting + '</p>' : ''))
    + '</div>';
  const sectorExamples = sortedIds("sectors").filter(key => Object.hasOwn(role.examples,key)).map(key => {
    const detail = role.examples[key];
    const selected = key === context ? ' aria-current="page"' : '';
    return '<a class="card" href="#/roles/' + id + '/' + key + '"' + selected + '><div class="card-head"><h3>' + sectors[key].name + '</h3><span aria-hidden="true">↗</span></div><p>' + detail + '</p></a>';
  });
  const references = sourceLinks(role.sources);
  const relatedFields = Object.keys(fields).filter(field => fields[field].roles.includes(id));
  const relatedWorlds = sortedIds("worlds").filter(world => {
    const {steps,feature,decision} = worlds[world];
    return steps.some(step => step.role === id)
      || feature?.chapters.some(chapter => chapter.roles.includes(id))
      || decision?.options.some(option => option.roles.includes(id));
  });
  return titlePage(role.name, role.summary, "roles", context)
    + '<div class="chips">' + chip("departments", role.department, context) + relatedFields.map(field => chip("fields",field)).join("") + '</div>'
    + (relatedWorlds.length ? '<p class="role-worlds fine"><strong>Appears in</strong> ' + relatedWorlds.map(world =>
      '<a href="#/worlds/' + world + '">' + (worlds[world].feature?.headline || worlds[world].name) + '</a>').join(' · ') + '</p>' : "") + contextual
    + section("Working in this role", working)
    + section("Career progression", '<div class="stack">' + progressionFor(id, context).map(path => pathBox(path, id, context)).join("") + '</div>')
    + section("Before you apply", '<div class="prep-grid">' + box("Skills used on the job", list(role.skills)) + box("Subjects to study", list(role.subjects)) + box("What you can do as a student", '<p>' + role.preparation + '</p><p class="fine">Check the qualifications and experience in the specific job posting.</p>') + '</div>')
    + section("Where this role exists", '<p class="fine">Explore the same role in different sectors and see how the work changes.</p>' + cards(sectorExamples))
    + '<div class="source-note evidence">' + reveal("Sources and further reading", '<p class="fine">References for the role overview. The workdays and reporting lines are examples.</p>' + references) + '</div>';
}

function aboutPage() {
  return titlePage("About this edition", "Odyssey helps you understand what people do at work and how different jobs connect.")
    + section("Reading the examples", '<p>This edition has ' + Object.keys(fields).length + ' fields of study and work, ' + Object.keys(sectors).length + ' sectors and ' + Object.keys(roles).length + ' role profiles. Each sector highlights six teams chosen for their relevance to the work and value to someone exploring careers. Organisation size, structure and progression vary by employer.</p>')
    + section("How sectors were selected", '<p>Odyssey uses broad industry classifications to review its coverage. Some related industries are grouped together for browsing.</p><div class="evidence">' + sourceLinks(["nic","naics"]) + '</div>');
}


export { home, indexPage, searchPage, fieldPage, sectorPage, departmentPage, rolePage, worldPage, aboutPage, card, cards };
