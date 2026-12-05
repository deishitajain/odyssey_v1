import { normalizeSearch, searchEntries } from './search.mjs';
import './analytics.mjs';

const root = document.querySelector('main');
const base = new URL(document.querySelector('.brand').href);
const categories = ['sectors','departments','roles','fields','worlds'];
const labels = { sectors:'Sectors', departments:'Departments', roles:'Roles', fields:'Fields of study & work', worlds:'Worlds of work' };

const chapterIndex = root.querySelector('.feature-nav');
if (chapterIndex) setupChapterIndex(chapterIndex);

function setupChapterIndex(nav) {
  const details = nav.querySelector('details');
  const summary = details.querySelector('summary');
  const links = [...details.querySelectorAll('a')];
  const chapters = links.map(link => document.getElementById(link.hash.slice(1)));
  const position = nav.querySelector('.feature-index-position');
  const formatNumber = number => String(number).padStart(2, '0');
  let current = -1;
  let frame;

  function updatePosition() {
    frame = undefined;
    const readingLine = nav.getBoundingClientRect().bottom + 20;
    const next = chapters.findLastIndex(chapter => chapter.getBoundingClientRect().top <= readingLine);
    if (next === current) return;
    links[current]?.removeAttribute('aria-current');
    current = next;
    position.hidden = current < 0;
    if (current < 0) return;
    links[current].setAttribute('aria-current', 'location');
    position.textContent = formatNumber(current + 1) + ' / ' + formatNumber(chapters.length);
  }

  function queuePositionUpdate() {
    frame ??= requestAnimationFrame(updatePosition);
  }

  details.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    details.open = false;
    const heading = chapters[links.indexOf(link)].querySelector('h2');
    requestAnimationFrame(() => heading.focus({preventScroll:true}));
  });
  document.addEventListener('click', event => {
    if (details.open && !details.contains(event.target)) details.open = false;
  });
  details.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !details.open) return;
    details.open = false;
    summary.focus();
  });
  window.addEventListener('scroll', queuePositionUpdate, {passive:true});
  window.addEventListener('resize', queuePositionUpdate);
  queuePositionUpdate();
}

function forwardLegacyLink() {
  if (!location.hash.startsWith('#/')) return;
  const path = location.hash.slice(2);
  if (!/^(?:(?:sectors|departments|roles|fields|worlds|about|search)(?:\/[a-z0-9-]+){0,2}\/?|)$/.test(path)) return;
  location.replace(new URL(path ? path.replace(/\/$/,'')+'/' : './',base));
}
window.addEventListener('hashchange',forwardLegacyLink);
forwardLegacyLink();

document.querySelector('.skip').addEventListener('click',event => {
  event.preventDefault();
  root.focus();
});

const themeButton = document.querySelector('#theme-toggle');
const themeColor = document.querySelector('meta[name="theme-color"]');
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
let savedTheme;
try { savedTheme = localStorage.getItem('odyssey-theme'); } catch {}

function setTheme(mode) {
  const dark = mode === 'dark';
  document.documentElement.dataset.theme = mode;
  themeButton.textContent = dark ? 'Light mode' : 'Dark mode';
  themeColor.setAttribute('content',dark ? '#171e19' : '#f6f3eb');
}

function followSystemTheme() {
  if (savedTheme !== 'light' && savedTheme !== 'dark') setTheme(systemTheme.matches ? 'dark' : 'light');
}
themeButton.addEventListener('click',() => {
  savedTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(savedTheme);
  try { localStorage.setItem('odyssey-theme',savedTheme); } catch {}
});
systemTheme.addEventListener('change',followSystemTheme);
if(savedTheme === 'light' || savedTheme === 'dark') setTheme(savedTheme);
else followSystemTheme();

function element(tag,className,text) {
  const node = document.createElement(tag);
  if(className) node.className = className;
  if(text !== undefined) node.textContent = text;
  return node;
}

function resultCard(type,entry) {
  const card = element('a',type==='sectors'?'card sector-card':'card');
  card.href = new URL(type+'/'+entry.id+'/',base);
  if(entry.color) card.style.setProperty('--accent',entry.color);
  const head = element('div','card-head');
  const arrow = element('span',null,'↗');
  arrow.setAttribute('aria-hidden','true');
  head.append(element('h3',null,entry.name),arrow);
  card.append(head,element('p',null,entry.summary));
  if(entry.departmentName) card.append(element('span','meta',entry.departmentName));
  return card;
}

const type = root.dataset.catalog;
if(type) {
  const input = document.querySelector('#catalog-query');
  const resultCount = document.querySelector('#result-count');
  const resultGrid = document.querySelector('#catalog-results');
  const key = 'odyssey:catalog:'+base.pathname+':'+type;
  const state = {query:'',scope:'all',department:'all'};
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if(saved && typeof saved.query === 'string'){
      state.query = saved.query;
      if(categories.includes(saved.scope)) state.scope = saved.scope;
      if(root.querySelectorAll('button[data-department]').length &&
        [...root.querySelectorAll('button[data-department]')].some(button=>button.dataset.department===saved.department)){
        state.department = saved.department;
      }
    }
  } catch {}
  input.value = state.query;

  let indexRequest;
  function loadIndex() {
    indexRequest ??= fetch(new URL('assets/search-index.json',base)).then(response => {
      if(!response.ok) throw Error('Search index unavailable');
      return response.json();
    }).catch(error => { indexRequest = undefined; throw error; });
    return indexRequest;
  }

  async function refresh() {
    try { sessionStorage.setItem(key,JSON.stringify(state)); } catch {}
    let index;
    try { index = await loadIndex(); } catch {
      resultCount.textContent = 'Search is temporarily unavailable. You can still browse the directory.';
      return;
    }
    const query = normalizeSearch(state.query);
    const scopes = type !== 'search' ? [type] : state.scope === 'all' ? categories : [state.scope];
    const groups = scopes.map(scope => [scope, type==='search' && !query ? [] : searchEntries(index[scope],query,state.department)]);
    const count = groups.reduce((total,[,entries])=>total+entries.length,0);
    resultCount.textContent = type === 'search' && !query ? 'Try Treasury, Psychology, or Product Manager.'
      : count===0 ? 'No matches. Try a different spelling or a shorter keyword.' : count+(count===1?' result':' results');
    for(const button of root.querySelectorAll('button[data-department],button[data-scope]')) {
      const active = button.dataset.department ? state.department===button.dataset.department : state.scope===button.dataset.scope;
      button.setAttribute('aria-pressed',String(active));
    }
    const results = document.createDocumentFragment();
    for(const [scope,entries] of groups) {
      if(!entries.length) continue;
      const grid = element('div','cards');
      for(const entry of entries) grid.append(resultCard(scope,entry));
      if(type==='search' && state.scope==='all'){
        const group = element('section','section');
        group.append(element('h2',null,labels[scope]),grid);
        results.append(group);
      }else results.append(grid);
    }
    resultGrid.replaceChildren(results);
  }
  input.addEventListener('input',() => { state.query = input.value; refresh(); });
  root.addEventListener('click',event => {
    const button = event.target.closest('button[data-department],button[data-scope]');
    if(!button) return;
    if(button.dataset.department) state.department = button.dataset.department;
    else state.scope = button.dataset.scope;
    refresh();
  });
  if(state.query || state.scope!=='all' || state.department!=='all') refresh();
}
