/** 首页逻辑 / Home page logic */
import { t, getLang, applyDom, initLangSwitch } from '../i18n.js';
import { esc, fmtViewers } from '../ui/render.js';
import { loadAds } from '../ui/ads.js';
import { auth } from '../auth.js';

// api 用动态 import，加载失败不影响页面其他功能（如登录状态显示）
async function getApi() {
  const { api } = await import('../api/index.js');
  return api;
}

const $ = sel => document.querySelector(sel);

async function loadLiveRooms() {
  const box = $('#liveGrid');
  try {
    const api = await getApi();
    const rooms = await api.getLiveRooms();
    const lang = getLang();
    box.innerHTML = rooms.map(r => `
      <a class="lcard" href="live.html?room=${encodeURIComponent(r.id)}">
        <div class="th" style="background:${esc(r.cover)}">
          <span class="lv"><i></i>${t('live')}</span>
          <span class="vw">${fmtViewers(r.viewers, lang)} ${t('watching')}</span>
        </div>
        <div class="cap"><span class="cat">${esc(r.category)}</span><span class="ti">${esc(r.title)}</span></div>
      </a>`).join('');
  } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

async function loadScores(group = 'hot') {
  const box = $('#scoreList');
  try {
    const api = await getApi();
    const list = await api.getScores(group);
    box.innerHTML = list.map(m => {
      const score = m.status === 'upcoming'
        ? `<span class="vs">${esc(m.clock || t('vs'))}</span>`
        : `<b>${m.hs ?? 0}</b><b>${m.as ?? 0}</b>`;
      const when = m.status === 'live'
        ? `<span class="slive"><i></i>${t('live')}</span><span>${esc(m.clock)}</span>`
        : `<span class="sfin">${esc(m.clock)}</span>`;
      return `<div class="match">
        <div class="when">${when}</div>
        <div class="teams"><span>${esc(m.home)}</span><span>${esc(m.away)}</span></div>
        <div class="sc">${score}</div>
        <div class="lg">${esc(m.league)}</div>
      </div>`;
    }).join('');
  } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

async function loadStandings() {
  const box = $('#standings');
  try {
    const api = await getApi();
    const rows = await api.getStandings('epl');
    box.innerHTML = `<table class="stand">
      <tr><th>#</th><th>${t('col_team')}</th><th>W</th><th>D</th><th>L</th><th>${t('col_pts')}</th></tr>
      ${rows.map(r => `<tr><td>${r.rank}</td><td class="tn">${esc(r.team)}</td>
        <td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td class="pts">${r.pts}</td></tr>`).join('')}
    </table>`;
  } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

async function loadNews() {
  const box = $('#newsList');
  try {
    const api = await getApi();
    const list = await api.getNews();
    box.innerHTML = list.map(n =>
      `<li class="${n.hot ? 'hot' : ''}"><i>${n.hot ? '🔥' : '›'}</i><span>${esc(n.title)}</span></li>`).join('');
  } catch (e) { box.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}

function wireScoreTabs() {
  const tabs = $('#scoreTabs');
  tabs.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    tabs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    loadScores(b.dataset.g);
  });
}

function renderAll() { applyDom(); loadLiveRooms(); loadScores('hot'); loadStandings(); loadNews(); loadAds(); }

async function initTopbarUser() {
  console.log("fun initTopbarUser")
  const el = $('#LoginUserInfo');
  console.log('[auth] el=', el, 'isLoggedIn=', auth.isLoggedIn(), 'token=', auth.token(), 'email=', auth.email());
  if (auth.isLoggedIn()) {
    // 先用本地缓存的 email 立即渲染，无需等待网络
    const cachedEmail = auth.email();
    el.innerHTML = `当前登录用户:(${esc(cachedEmail)}) · <a href="#" id="topbar-logout">退出</a>`;
    $('#topbar-login').style.display = 'none';
    $('#topbar-register').style.display = 'none';
    $('#topbar-logout').addEventListener('click', async e => {
      e.preventDefault();
      await auth.revoke();
      location.reload();
    });
  } else {
    el.textContent = '当前登录用户:(游客)';
  }
}

window.addEventListener('DOMContentLoaded', () => {
  console.log('[portal] DOMContentLoaded fired');
  initLangSwitch($('#lang'));
  wireScoreTabs();
  renderAll();
  console.log('[portal] calling initTopbarUser');
  initTopbarUser();


 // 切换语言时重渲染动态内容 / re-render dynamic content on language change



  window.addEventListener('langchange', renderAll);
});
