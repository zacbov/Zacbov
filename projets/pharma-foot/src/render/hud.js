/* HUD en DOM par-dessus le canvas. Chaque élément n'est touché que lorsque sa
   valeur change (méthode §4) : aucune écriture de style par image. */

import { Vector3 } from 'three';
import { QR } from '../engine/qr.js';
import { KITS } from '../game/config.js';

const $ = (id) => document.getElementById(id);

export function createHUD(ctx) {
  const el = {
    lobby: $('lobby'), room: $('roomCode'), qr: $('qr'), url: $('joinUrl'),
    list: $('playerList'), start: $('startBtn'),
    hud: $('hud'), score: $('score'), clock: $('clock'), period: $('period'),
    nameA: $('nameA'), nameB: $('nameB'), dotA: $('dotA'), dotB: $('dotB'),
    banner: $('banner'), big: $('bigText'), sub: $('subText'),
    replay: $('replayUI'), result: $('result'), resTitle: $('resTitle'),
    resScore: $('resScore'), resStats: $('resStats'), again: $('againBtn'),
    conn: $('conn'), perf: $('perf'), cap: $('caption'), tag: $('replayTag'), load: $('loading'), loadBar: $('loadBar')
  };
  const last = { score: '', clock: '', period: '', conn: '', perf: 0 };
  let bannerT = 0, capT = 0;

  function banner(big, sub, dur, cls) {
    el.big.textContent = big;
    el.sub.textContent = sub || '';
    el.banner.className = 'on' + (cls ? ' ' + cls : '');
    el.big.style.animation = 'none';
    void el.big.offsetWidth;
    el.big.style.animation = '';
    bannerT = dur || 1.5;
  }

  function caption(txt, dur, big) {
    el.cap.textContent = txt; el.cap.className = 'on' + (big ? ' big' : ''); capT = dur;
  }

  /* Nom d'un geste, accroché au joueur. ok : le défenseur est éliminé. */
  const tricks = [...document.querySelectorAll('.trick')].map((e) => ({ e, p: null, t: 0 }));
  const V = new Vector3();
  function trick(p, text, ok) {
    const s = tricks.find((q) => q.p === p) || tricks.find((q) => !q.p) || tricks[0];
    s.p = p; s.t = ok ? 1.2 : 0.95; s.e.textContent = text; s.e.className = 'trick on' + (ok ? ' ok' : '');
  }
  function placeTricks(dt, hide) {
    for (const s of tricks) {
      if (!s.p) continue;
      s.t -= dt;
      if (s.t <= 0 || hide) { s.p = null; s.e.className = 'trick'; continue; }
      V.set(s.p.pos.x, 4.7, s.p.pos.z).project(ctx.camera);
      s.e.style.transform = 'translate(' + ((V.x * 0.5 + 0.5) * innerWidth).toFixed(1) + 'px,' + ((0.5 - V.y * 0.5) * innerHeight).toFixed(1) + 'px) translate(-50%,-100%)';
    }
  }

  function setKit(k) {
    const kit = KITS[k] || KITS[0];
    el.dotA.style.background = kit.a;
    el.dotB.style.background = kit.b;
    el.nameA.textContent = kit.na;
    el.nameB.textContent = kit.nb;
  }

  function showRoom(code, url) {
    el.room.textContent = code;
    el.url.textContent = url;
    try {
      QR.draw(el.qr, url, { size: 216, level: 'M', dark: '#07130d', light: '#e9fff2', quiet: 2 });
    } catch (e) { console.warn('QR', e); }
  }

  function renderLobby(humans, settings, onChange) {
    const hs = [...humans.values()];
    if (!hs.length) el.list.innerHTML = '<div class="empty">En attente de joueurs…</div>';
    else {
      el.list.innerHTML = '';
      for (const h of hs) {
        const row = document.createElement('div');
        row.className = 'pl';
        const av = document.createElement('div');
        av.className = 'av';
        if (h.photo) av.style.backgroundImage = 'url(' + h.photo + ')';
        else av.style.background = h.custom.accent || '#555';
        const nm = document.createElement('span');
        nm.textContent = h.name + (h.online ? '' : ' (hors ligne)');
        nm.style.opacity = h.online ? 1 : 0.4;
        const nu = document.createElement('span');
        nu.className = 'num';
        nu.textContent = '#' + h.num + (settings.mode === 'versus' ? ((h.team | 0) === 1 ? ' · B' : ' · A') : '');
        const kit = KITS[settings.kit] || KITS[0];
        if (settings.mode === 'versus') nu.style.color = (h.team | 0) === 1 ? kit.b : kit.a;
        row.append(av, nm, nu);
        el.list.appendChild(row);
      }
    }
    const on = hs.filter((h) => h.online);
    el.start.disabled = on.length === 0;
  }

  function optRow(id, items, get, set) {
    const row = $(id);
    if (!row) return;
    row.innerHTML = '';
    for (const it of items) {
      const b = document.createElement('div');
      b.className = 'opt' + (get() === it.v ? ' sel' : '');
      b.innerHTML = it.l;
      b.onclick = () => set(it.v);
      row.appendChild(b);
    }
  }

  function update(m, dt) {
    if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) el.banner.className = ''; }

    if (capT > 0) { capT -= dt; if (capT <= 0) el.cap.className = ''; }

    placeTricks(dt, m.phase !== 'PLAY');

    const s = m.score[0] + ' – ' + m.score[1];
    if (s !== last.score) { el.score.textContent = s; last.score = s; }
    const t = Math.max(0, m.clock);
    const base = m.settings.halves && m.half === 2 ? m.halfLen : 0;
    const shown = base + (m.halfLen - t);
    const c = Math.floor(shown / 60) + ':' + ('0' + Math.floor(shown % 60)).slice(-2);
    if (c !== last.clock) { el.clock.textContent = c; last.clock = c; }
    const per = m.phase === 'HALFTIME' ? 'MI-TEMPS'
      : m.phase === 'END' ? 'TERMINÉ'
      : (m.settings.halves ? (m.half === 1 ? '1RE PÉRIODE' : '2E PÉRIODE') : 'MATCH');
    if (per !== last.period) { el.period.textContent = per; last.period = per; }

    if (ctx.params.stats) {
      const now = performance.now();
      if (now - last.perf > 250) {
        last.perf = now;
        const [rw, rh] = ctx.rendering.resolution;
        el.perf.textContent =
          ctx.quality.fps.toFixed(0) + ' i/s · ' + ctx.quality.ms.toFixed(1) + ' ms · ' +
          ctx.quality.name + ' ×' + ctx.quality.scale.toFixed(2) + ' · ' +
          rw + '×' + rh + ' · ' + ctx.rendering.stats.calls + ' appels';
        el.perf.style.display = 'block';
      }
    }
  }

  function conn(text) {
    if (text === last.conn) return;
    last.conn = text;
    el.conn.textContent = text;
  }

  function showResult(m) {
    const a = m.score[0], b = m.score[1];
    el.resTitle.textContent = a > b ? 'VICTOIRE' : (a < b ? 'DÉFAITE' : 'MATCH NUL');
    el.resScore.textContent = a + ' – ' + b;
    const st = m.stats;
    const poss = st.poss[0] + st.poss[1] || 1;
    const rows = [
      ['Possession', Math.round(st.poss[0] / poss * 100) + ' %', Math.round(st.poss[1] / poss * 100) + ' %'],
      ['Tirs', Math.max(st.shots[0], st.onTarget[0]), Math.max(st.shots[1], st.onTarget[1])],
      ['Cadrés', st.onTarget[0], st.onTarget[1]],
      ['Dribbles', st.dribbles[0], st.dribbles[1]],
      ['Tacles', st.tackles[0], st.tackles[1]],
      ['Fautes', st.fouls[0], st.fouls[1]],
      ['Arrêts', st.saves[0], st.saves[1]],
      ['Passes', st.passes[0], st.passes[1]]
    ];
    el.resStats.innerHTML = rows.map((r) =>
      '<div class="srow"><b>' + r[1] + '</b><span>' + r[0] + '</span><b>' + r[2] + '</b></div>').join('');
    el.result.classList.add('on');
  }

  function progress(v, label) {
    if (!el.load) return;
    el.loadBar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, v)) + ')';
    if (label) el.load.dataset.label = label;
  }
  function hideLoading() { if (el.load) el.load.classList.add('off'); }

  return {
    el, banner, caption, trick,
    setAngle(name) { el.tag.textContent = 'RALENTI · ' + name; }, setKit, showRoom, renderLobby, optRow, update, conn, showResult,
    progress, hideLoading,
    showLobby(v) { el.lobby.classList.toggle('off', !v); el.hud.classList.toggle('on', !v); },
    hideResult() { el.result.classList.remove('on'); },
    setReplay(v) {
      el.replay.classList.toggle('on', v);
      el.hud.style.visibility = v ? 'hidden' : '';
      if (v) { el.banner.className = ''; bannerT = 0; }
    }
  };
}
