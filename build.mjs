import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalog, labels, roles, sectors, sectorDepartments } from './src/catalog.mjs';
import { makeSearchIndex } from './src/index-data.mjs';
import { validateCatalog } from './src/validate.mjs';
import * as view from './src/templates.mjs';

const here = fileURLToPath(new URL('.', import.meta.url));
const input = path => readFileSync(join(here,path),'utf8');
const output = resolve(process.env.OUTPUT_DIR || join(here, 'dist'));
const base = new URL(process.env.SITE_URL || 'https://odysseyv1.vercel.app/');
if (!['https:','http:'].includes(base.protocol) || base.search || base.hash || base.username || base.password) {
  throw Error('SITE_URL must be the public site base URL, without credentials, a query, or a fragment.');
}
if (!base.pathname.endsWith('/')) base.pathname += '/';

const pages = new Map();
const shell = input('src/shell.html');
const search = makeSearchIndex();
const catalogLabels = { roles:'See what people do, what skills they use, and which roles you could explore next.',
  fields:'Start with what you might study or the kind of work that interests you. Explore the roles and sectors it can lead to.',
  sectors:'See which teams and jobs are involved in different parts of the economy.',
  departments:'Explore common teams and the roles within them. Companies group and name teams differently.',
  worlds:'Step into a work setting and discover the people who make it run.' };
const renderers = { sectors:view.sectorPage, departments:view.departmentPage, roles:view.rolePage, fields:view.fieldPage, worlds:view.worldPage };
const description = 'See what people do, how teams work together, and where a job can take you.';
const searchHint = 'Try Treasury, Psychology, or Product Manager.';
const earlyTheme = "<script>try{const t=localStorage.getItem('odyssey-theme');document.documentElement.dataset.theme=t==='light'||t==='dark'?t:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}catch{}</script>";

function add(route, title, description, content, options = {}) {
  if (pages.has(route)) throw Error('Duplicate page route: '+route);
  pages.set(route,{title,description,content,...options});
}

validateCatalog();
add('', 'Odyssey · The world of work', description, view.home());
add('about/', 'About · Odyssey', 'Odyssey helps you understand what people do at work and how different jobs connect.', view.aboutPage());
add('search/', 'Search · Odyssey', 'Find a sector, department, role, field or world by name or keyword.', view.searchPage().replace('role="status"></p>','role="status">'+searchHint+'</p>'),{type:'search',noindex:true});
for (const [type,items] of Object.entries(catalog)) {
  const count = search[type].length;
  const listing = view.indexPage(type).replace('role="status"></p>','role="status">'+count+(count===1?' result':' results')+'</p>')
    .replace('id="catalog-results"></div>','id="catalog-results">'+view.cards(search[type].map(({id})=>view.card(type,id)))+'</div>');
  add(type+'/',labels[type]+' · Odyssey',catalogLabels[type],listing,{type});
  for (const [id,item] of Object.entries(items)) {
    const route = type+'/'+id+'/';
    const feature = type === 'worlds' ? item.feature : undefined;
    add(route,(feature?.headline ?? item.name)+' · Odyssey',item.summary,renderers[type](id),{nav:type,image:feature?.image});
    const contexts = type === 'roles' ? Object.keys(roles[id].examples)
      : type === 'departments' ? Object.keys(sectorDepartments).filter(sector=>Object.hasOwn(sectorDepartments[sector],id)) : [];
    for (const context of contexts) {
      const text = type==='roles' ? item.examples[context] : sectorDepartments[context][id][0];
      add(route+context+'/',item.name+' in '+sectors[context].name+' · Odyssey',text,renderers[type](id,context),
        {nav:type,canonical:type==='roles'?route:undefined});
    }
  }
}

function escape(value) {
  return value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
}

function pageHead(route,page) {
  const tags = [
    '<title>'+escape(page.title)+'</title>',
    '<meta name="description" content="'+escape(page.description)+'">',
    '<meta property="og:title" content="'+escape(page.title)+'">',
    '<meta property="og:description" content="'+escape(page.description)+'">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Odyssey">'
  ];
  if (page.noindex) tags.push('<meta name="robots" content="noindex,follow">');
  const imageUrl = escape(new URL('assets/'+(page.image?.file ?? 'odyssey-share.png'),base).href);
  tags.push('<link rel="canonical" href="'+escape(new URL(page.canonical ?? route,base).href)+'">',
    '<meta property="og:url" content="'+escape(new URL(route,base).href)+'">',
    '<meta property="og:image" content="'+imageUrl+'">',
    '<meta property="og:image:alt" content="'+escape(page.image?.alt ?? 'Odyssey · An encyclopedia of working life')+'">',
    '<meta name="twitter:card" content="summary_large_image">');
  return tags.join('\n');
}

function write(relative,content) {
  const path = join(output,relative);
  mkdirSync(resolve(path,'..'),{recursive:true});
  writeFileSync(path,content);
}

const compiled = new Map();
for(const [route,page] of pages) {
  const prefix = '../'.repeat(route.split('/').filter(Boolean).length) || './';
  const main = '<main class="wrap" id="main" tabindex="-1"'+(page.type?' data-catalog="'+page.type+'"':'')+'>'+page.content+'</main>';
  const active = page.nav || page.type;
  const layout = active ? shell.replace(/<nav class="nav"[\s\S]*?<\/nav>/,nav =>
    nav.replace('href="#/'+active+'"','href="#/'+active+'" aria-current="'+(page.nav?'true':'page')+'"')) : shell;
  const html = layout.replace('<!-- METADATA -->',()=>pageHead(route,page))
    .replace('<!-- STYLES -->',()=>earlyTheme+'\n<link rel="stylesheet" href="'+prefix+'assets/styles.css">')
    .replace('<!-- MAIN -->',()=>main)
    .replace('<!-- SCRIPTS -->',()=>'<script type="module" src="'+prefix+'assets/app.mjs"></script>')
    .replace(/href="#\/([^"]*)"/g, (link,target) => {
      const targetRoute = target ? target+'/' : '';
      if(!pages.has(targetRoute)) throw Error('Missing route '+targetRoute+' linked from '+(route || '/'));
      return 'href="'+prefix+targetRoute+'"';
    });
  compiled.set(route+'index.html',html);
}
if (output === join(here,'dist')) rmSync(output,{recursive:true,force:true});
for (const [route,html] of compiled) write(route,html);
write('assets/search-index.json',JSON.stringify(search));
const featureImages = Object.values(catalog.worlds).flatMap(world => world.feature ? [world.feature.image.file] : []);
for(const file of new Set(['styles.css','app.mjs','search.mjs','analytics.mjs','odyssey-share.png',...featureImages])) {
  copyFileSync(join(here,'src',file),join(output,'assets',file));
}
const urls = [...pages].filter(([,page])=>!page.noindex && !page.canonical).map(([route])=>'<url><loc>'+escape(new URL(route,base).href)+'</loc></url>');
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join('\n')+'\n</urlset>\n');
// Keep directory URLs usable when publishing the built folder with GitHub Pages.
write('.nojekyll','');
console.log('Built '+pages.size+' pages into '+output);
