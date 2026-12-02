/* Renders the honest project atlas and update feed from data/*.json (no secrets, no network beyond same-origin JSON). */
(() => {
'use strict';
const base = window.EMSYLLIS_BASE || '';
const lang = (document.documentElement.lang || 'tr').slice(0, 2) === 'en' ? 'en' : 'tr';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = u => /^https:\/\//.test(u) ? u : '#';
const load = p => fetch(base + '/data/' + p, { cache: 'no-cache' }).then(r => { if (!r.ok) throw new Error(p + ' ' + r.status); return r.json(); });
const T = { tr: { exists: 'Mevcut', limits: 'Sınırlar', open: 'Resmî adresi aç', page: 'Proje sayfası', reviewed: 'Gözden geçirildi', all: 'Tümü', none: 'Bu filtrede proje yok.', fail: 'Proje verisi yüklenemedi.', updates: 'Son gelişmeler' },
             en: { exists: 'What exists', limits: 'Limits', open: 'Open official site', page: 'Project page', reviewed: 'Reviewed', all: 'All', none: 'No projects in this filter.', fail: 'Could not load project data.', updates: 'Latest updates' } }[lang];

function card(p, st) {
  const li = a => a.map(x => '<li>' + esc(x) + '</li>').join('');
  return '<article class="atlas-card" data-status="' + esc(p.status) + '" id="p-' + esc(p.id) + '">' +
    '<header><span class="atlas-code">' + esc(p.code) + '</span><span class="atlas-badge atlas-' + esc(p.status) + '" title="' + esc(st[p.status]['' + lang + '_desc']) + '">' + esc(st[p.status][lang]) + '</span></header>' +
    '<h3>' + esc(p.name) + '</h3><div class="atlas-area">' + esc(p.area[lang]) + '</div><p>' + esc(p.summary[lang]) + '</p>' +
    '<details><summary>' + T.exists + '</summary><ul>' + li(p.exists[lang]) + '</ul></details>' +
    '<details><summary>' + T.limits + '</summary><ul class="atlas-limits">' + li(p.limits[lang]) + '</ul></details>' +
    '<footer><a class="atlas-link" href="' + esc(safeUrl(p.url)) + '" target="_blank" rel="noopener noreferrer">' + T.open + ' ↗</a>' +
    '<small>' + T.reviewed + ': ' + esc(p.reviewed) + ' · ' + esc(p.host) + '</small></footer></article>';
}

async function atlas(el) {
  try {
    const d = await load('projects.json');
    const render = f => {
      const list = d.projects.filter(p => f === 'all' || p.status === f);
      el.querySelector('.atlas-grid').innerHTML = list.length ? list.map(p => card(p, d.statuses)).join('') : '<p>' + T.none + '</p>';
    };
    const filters = ['all'].concat(Object.keys(d.statuses));
    el.innerHTML = '<div class="atlas-filters" role="group">' + filters.map(f => '<button type="button" data-f="' + f + '" aria-pressed="' + (f === 'all') + '">' + (f === 'all' ? T.all : esc(d.statuses[f][lang])) + '</button>').join('') + '</div><div class="atlas-grid"></div>';
    el.querySelector('.atlas-filters').addEventListener('click', e => {
      const b = e.target.closest('button[data-f]'); if (!b) return;
      el.querySelectorAll('.atlas-filters button').forEach(x => x.setAttribute('aria-pressed', x === b));
      render(b.dataset.f);
    });
    render('all');
  } catch (e) { el.innerHTML = '<p role="alert">' + T.fail + '</p>'; console.error('[EMSYLLIS atlas]', e); }
}

async function feed(el) {
  try {
    const d = await load('updates.json');
    const n = parseInt(el.dataset.limit || '5', 10);
    el.innerHTML = '<ol class="feed">' + d.updates.slice(0, n).map(u =>
      '<li><time datetime="' + esc(u.date) + '">' + esc(u.date) + '</time><div><strong>' + esc(u.title[lang]) + '</strong><p>' + esc(u.body[lang]) + '</p></div></li>').join('') + '</ol>';
  } catch (e) { el.innerHTML = '<p role="alert">' + T.fail + '</p>'; console.error('[EMSYLLIS feed]', e); }
}

async function divisions(el){try{const d=await load('projects.json');el.innerHTML=d.projects.map(p=>'<a class="cp-div" href="'+esc(safeUrl(p.url))+'" target="_blank" rel="noopener noreferrer"><small>'+esc(p.code)+' · '+esc(p.area[lang])+'</small><h3>'+esc(p.name)+'</h3><span class="cp-badge '+esc(p.status)+'">'+esc(d.statuses[p.status][lang])+'</span><p>'+esc(p.summary[lang])+'</p><b>'+T.open+' ↗</b></a>').join('');}catch(e){el.innerHTML='<p role="alert">'+T.fail+'</p>';}}
document.querySelectorAll('#cp-divisions').forEach(divisions);
document.querySelectorAll('[data-atlas]').forEach(atlas);
document.querySelectorAll('[data-feed]').forEach(feed);
})();
