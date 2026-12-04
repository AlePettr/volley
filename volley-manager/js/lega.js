/* ===== Lega tra amici: campionato condiviso (3-4 amici, squadre a scelta, partite giocate con la sfida online) =====
   Il commissario (chi crea la lega) tiene lo stato e lo invia agli altri; le partite tra amici passano da Vs.openLeague.
   Le partite contro squadre IA si simulano alla chiusura della giornata. Dati nel browser (vm-lega). */
const Lega = (() => {
  const KEY = 'vm-lega';
  let S = null, peer = null, up = null, comm = {}, tab = 'cla', setup = null, retry = null, online = false, hideTimer = null;
  const lsGet = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  const $ = s => document.querySelector(s), esc = x => String(x == null ? '' : x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const leagues = () => Object.keys(LEAGUES).filter(l => WORLD[l] && WORLD[l].length);
  const teamById = id => { for (const l of Object.keys(WORLD)) for (const t of WORLD[l]) if (t.id === id) return t; return null; };
  const tn = id => (teamById(id) || { short: id }).short;
  const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = ''; for (let i = 0; i < 5; i++) c += A[Math.floor(Math.random() * A.length)]; return c; };
  const send = (c, m) => { try { if (c && c.open) c.send(JSON.parse(JSON.stringify(m))); } catch (e) { } };
  const isComm = () => S && S.role === 'comm';

  /* ---------- calendario e classifica ---------- */
  function makeSched(ids, cycles) {
    const t = ids.slice(); if (t.length % 2) t.push(null); const n = t.length, rounds = [];
    for (let r = 0; r < n - 1; r++) { const fx = []; for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; if (a && b) fx.push(r % 2 ? [b, a] : [a, b]); } rounds.push(fx); t.splice(1, 0, t.pop()); }
    let all = []; for (let c = 0; c < cycles; c++) { const leg1 = rounds.map(fx => fx.map(([a, b]) => c % 2 ? [b, a] : [a, b])); const leg2 = leg1.map(fx => fx.map(([a, b]) => [b, a])); all = all.concat(leg1, leg2); }
    return all;
  }
  function table(L) {
    const tb = {}; L.teams.forEach(id => { tb[id] = { id, pl: 0, w: 0, l: 0, pts: 0, sw: 0, sl: 0 }; });
    for (const rd of L.results) for (const m of rd) { const H = tb[m.h], A = tb[m.a]; if (!H || !A) continue; H.pl++; A.pl++; H.sw += m.hs; H.sl += m.as; A.sw += m.as; A.sl += m.hs; if (m.hs > m.as) { H.w++; A.l++; H.pts += m.as <= 1 ? 3 : 2; A.pts += m.as === 2 ? 1 : 0; } else { A.w++; H.l++; A.pts += m.hs <= 1 ? 3 : 2; H.pts += m.hs === 2 ? 1 : 0; } }
    return Object.values(tb).sort((a, b) => b.pts - a.pts || b.w - a.w || (b.sw / Math.max(1, b.sl)) - (a.sw / Math.max(1, a.sl)));
  }
  const isHuman = id => !!(S.L.humans[id]);
  const blocking = (L, f) => L.humans[f[0]] && L.humans[f[1]];

  /* ---------- commissario ---------- */
  function startLeague() {
    const L = S.L, hum = Object.keys(L.humans); if (hum.length < 2) { toast('Servono almeno 2 amici'); return; }
    const pool = (WORLD[L.fillLid] || []).filter(t => !hum.includes(t.id)).sort(() => Math.random() - .5).slice(0, L.fillers);
    L.teams = hum.concat(pool.map(t => t.id)); L.sched = makeSched(L.teams, L.cycles); L.round = 0; L.results = []; L.played = {}; L.phase = 'run'; autoClose(); bcast(); save(); draw();
  }
  function simFx(f) { const h = teamById(f[0]), a = teamById(f[1]), r = simMatch(h, a, { h: autoLineup(h), a: autoLineup(a) }, { h: 'bal', a: 'bal' }, Math.random, false); return { h: f[0], a: f[1], hs: r.hs, as: r.as, sets: r.sets }; }
  function closeRound() {
    const L = S.L, fx = L.sched[L.round], out = []; fx.forEach((f, i) => { out.push(L.played[i] || simFx(f)); });
    L.results.push(out); L.round++; L.played = {}; if (L.round >= L.sched.length) L.phase = 'done';
  }
  function autoClose() { const L = S.L; let g = 0; while (L.phase === 'run' && g++ < 200) { const fx = L.sched[L.round]; const open = fx.some((f, i) => blocking(L, f) && !L.played[i]); if (open) break; closeRound(); } }
  function recordRes(r) {
    const L = S.L; if (!L || L.phase !== 'run') return; const fx = L.sched[L.round], i = fx.findIndex(f => f[0] === r.homeId && f[1] === r.awayId); if (i < 0 || L.played[i]) return;
    L.played[i] = { h: r.homeId, a: r.awayId, hs: r.hs, as: r.as, sets: r.sets }; autoClose(); bcast(); save(); draw();
  }
  function bcast() { Object.values(comm).forEach(c => send(c, { t: 'state', L: S.L })); }
  function startComm() {
    Vs.loadPeer(() => {
      try { if (peer) peer.destroy(); } catch (e) { } peer = new Peer('volleylega-' + S.code, Vs.ICE);
      peer.on('open', () => { online = true; draw(); });
      peer.on('error', e => { online = false; if (e && e.type === 'unavailable-id') { setTimeout(startComm, 4000); } draw(); });
      peer.on('disconnected', () => { online = false; try { peer.reconnect(); } catch (e) { } draw(); });
      peer.on('connection', c => { c.on('data', d => onComm(c, d)); c.on('close', () => { for (const k in comm) if (comm[k] === c) delete comm[k]; }); });
    });
  }
  function onComm(c, d) {
    if (!d || !d.t) return; const L = S.L;
    if (d.t === 'join') {
      const nick = String(d.nick || '').slice(0, 14), tid = String(d.teamId || '');
      const mineId = Object.keys(L.humans).find(k => L.humans[k].nick === nick);
      if (L.phase !== 'setup') { if (mineId) { comm[nick] = c; send(c, { t: 'state', L }); } else send(c, { t: 'deny', why: 'La lega è già iniziata.' }); return; }
      if (!teamById(tid)) { send(c, { t: 'deny', why: 'Squadra non valida.' }); return; }
      if (L.humans[tid] && L.humans[tid].nick !== nick) { send(c, { t: 'deny', why: 'Squadra già scelta da ' + L.humans[tid].nick + '.' }); return; }
      if (!L.humans[tid] && Object.keys(L.humans).length >= 4) { send(c, { t: 'deny', why: 'La lega è piena (4 amici).' }); return; }
      if (mineId && mineId !== tid) delete L.humans[mineId]; L.humans[tid] = { nick }; comm[nick] = c; save(); bcast(); draw();
    } else if (d.t === 'res') recordRes(d);
  }

  /* ---------- amico ---------- */
  function connectUp() {
    if (isComm() || !S) return; clearTimeout(retry);
    Vs.loadPeer(() => {
      try { if (peer) peer.destroy(); } catch (e) { } peer = new Peer(undefined, Vs.ICE);
      peer.on('error', e => { online = false; retry = setTimeout(connectUp, 8000); draw(); });
      peer.on('open', () => {
        up = peer.connect('volleylega-' + S.code, { reliable: true });
        up.on('open', () => { online = true; send(up, { t: 'join', nick: S.nick, teamId: S.myId }); (S.outbox || []).forEach(r => send(up, { t: 'res', ...r })); S.outbox = []; save(); draw(); });
        up.on('data', d => { if (d && d.t === 'state') { S.L = d.L; save(); draw(); } else if (d && d.t === 'deny') { toast(d.why || 'Non puoi entrare.'); } });
        up.on('close', () => { online = false; draw(); retry = setTimeout(connectUp, 6000); });
      });
    });
  }
  function report(r) { if (isComm()) recordRes(r); else if (up && up.open) send(up, { t: 'res', ...r }); else { S.outbox = (S.outbox || []).concat([r]); save(); } }

  /* ---------- schermate ---------- */
  function open() {
    S = lsGet(); setup = null; tab = 'cla'; if (!$('#lgmodal')) { const d = document.createElement('div'); d.id = 'lgmodal'; d.className = 'vs-modal'; document.body.appendChild(d); }
    if (S && S.L) { if (isComm()) startComm(); else connectUp(); } draw();
  }
  function closeUi() { const m = $('#lgmodal'); if (m) m.remove(); clearTimeout(retry); clearInterval(hideTimer); try { if (peer) peer.destroy(); } catch (e) { } peer = null; up = null; comm = {}; online = false; }
  const teamSel = (lg, id) => `<label>Campionato<select id="lg-lg">${leagues().map(l => `<option value="${l}" ${l === lg ? 'selected' : ''}>${esc(LEAGUES[l].name)}</option>`).join('')}</select></label><label>La tua squadra<select id="lg-team">${(WORLD[lg] || []).slice().sort((a, b) => a.short.localeCompare(b.short)).map(t => `<option value="${esc(t.id)}" ${t.id === id ? 'selected' : ''}>${esc(t.short)}</option>`).join('')}</select></label>`;
  function draw() {
    const m = $('#lgmodal'); if (!m) return; let h = '';
    const nick = (S && S.nick) || (setup && setup.nick) || (() => { try { return JSON.parse(localStorage.getItem('vm-nick') || '""'); } catch (e) { return ''; } })();
    if (!S || !S.L) {
      setup = setup || { mode: 'menu', lg: leagues()[0], id: (WORLD[leagues()[0]][0] || {}).id, nick };
      if (setup.mode === 'menu') h = `<h3>Lega tra amici</h3><p class="muted small">Un campionato condiviso per 3-4 amici: ognuno sceglie una squadra, le partite tra voi si giocano con la sfida online. Le squadre IA si simulano da sole.</p><div class="row" style="gap:10px;margin-top:12px"><button class="btn primary big" id="lg-new">Crea una lega</button></div><div class="row" style="gap:8px;margin-top:14px"><input id="lg-code" class="vs-in" placeholder="Codice lega" maxlength="8" autocapitalize="characters"><button class="btn big" id="lg-join">Entra</button></div>`;
      else h = `<h3>${setup.mode === 'new' ? 'Crea la lega' : 'Entra nella lega ' + esc(setup.code)}</h3><div class="vs-grid"><label>Il tuo nome<input id="lg-nick" class="vs-in" maxlength="14" value="${esc(setup.nick || '')}"></label>${teamSel(setup.lg, setup.id)}${setup.mode === 'new' ? `<label>Giri di campionato<select id="lg-cyc"><option value="1">Andata e ritorno</option><option value="2" selected>Due volte andata e ritorno</option><option value="3">Tre volte</option></select></label><label>Squadre IA di contorno<select id="lg-fil"><option value="0">Nessuna</option><option value="2" selected>2</option><option value="4">4</option><option value="6">6</option></select></label>` : ''}</div><div class="row" style="margin-top:12px"><button class="btn primary big" id="lg-go">${setup.mode === 'new' ? 'Crea' : 'Entra'}</button></div>`;
    } else {
      const L = S.L, st = online ? (isComm() ? 'online' : 'collegato al commissario') : (isComm() ? 'in connessione…' : 'commissario offline');
      const head = `<div class="row" style="justify-content:space-between;align-items:center;gap:8px"><h3 style="margin:0">Lega · codice ${esc(S.code)}</h3><span class="pill ${online ? 'good' : ''}">${st}</span></div>`;
      if (L.phase === 'setup') h = `${head}<p class="muted small" style="margin:8px 0">Passa il codice agli amici. Si può entrare finché non inizi il campionato.</p><div class="card" style="margin:8px 0">${Object.keys(L.humans).map(id => `<div class="prow"><span class="nm"><b>${esc(L.humans[id].nick)}</b></span><span>${esc(tn(id))}</span></div>`).join('')}</div>${isComm() ? `<button class="btn primary big" id="lg-start" ${Object.keys(L.humans).length < 2 ? 'disabled' : ''}>Inizia il campionato</button>` : '<p class="small">Attendi che il commissario inizi il campionato…</p>'}`;
      else {
        const tabs = [['cla', 'Classifica'], ['cal', 'Calendario'], ['ris', 'Risultati']].map(([k, l]) => `<button class="btn ${tab === k ? 'primary' : ''}" data-lgtab="${k}" style="min-height:34px;padding:4px 12px;font-size:13px">${l}</button>`).join('');
        let body = '';
        if (tab === 'cla') body = `<div class="card" style="margin-top:8px;padding:6px 10px"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr class="muted small"><td>#</td><td>Squadra</td><td>G</td><td>V</td><td>S</td><td>Set</td><td><b>Pt</b></td></tr>${table(L).map((r, i) => `<tr style="${r.id === S.myId ? 'font-weight:700' : ''}"><td>${i + 1}</td><td>${esc(tn(r.id))}${L.humans[r.id] ? ` <span class="muted small">(${esc(L.humans[r.id].nick)})</span>` : ''}</td><td>${r.pl}</td><td>${r.w}</td><td>${r.l}</td><td>${r.sw}-${r.sl}</td><td><b>${r.pts}</b></td></tr>`).join('')}</table></div>${L.phase === 'done' ? `<p style="margin-top:10px"><b>Campioni: ${esc(tn(table(L)[0].id))}${L.humans[table(L)[0].id] ? ' (' + esc(L.humans[table(L)[0].id].nick) + ')' : ''}</b></p>` : ''}`;
        else if (tab === 'cal') body = L.phase === 'done' ? '<p>Campionato concluso.</p>' : `<p class="muted small" style="margin:8px 0">Giornata ${L.round + 1} di ${L.sched.length}</p>${L.sched[L.round].map((f, i) => { const pl = L.played[i], mineF = f.includes(S.myId), blk = blocking(L, f), home = f[0] === S.myId; return `<div class="card" style="margin-bottom:8px;${mineF ? 'border-color:var(--accent)' : ''}"><div class="prow"><span class="nm"><b>${esc(tn(f[0]))}</b> - <b>${esc(tn(f[1]))}</b></span>${pl ? `<b>${pl.hs}-${pl.as}</b>` : blk ? (mineF ? `<button class="btn primary" data-lgplay="${i}">${home ? 'Crea stanza' : 'Entra'} e gioca</button>` : '<span class="muted small">da giocare</span>') : '<span class="muted small">simulata a fine giornata</span>'}</div></div>`; }).join('')}${isComm() ? `<button class="btn" id="lg-close" style="margin-top:6px">Simula i mancanti e passa alla giornata dopo</button>` : ''}`;
        else body = `<div style="margin-top:8px">${L.results.slice().reverse().slice(0, 8).map((rd, k) => `<div class="card" style="margin-bottom:8px"><h3 style="margin:0 0 4px;font-size:14px">Giornata ${L.results.length - k}</h3>${rd.map(m => `<div class="prow small"><span class="nm">${esc(tn(m.h))} - ${esc(tn(m.a))}</span><b>${m.hs}-${m.as}</b></div>`).join('')}</div>`).join('') || '<p class="muted small">Nessuna giornata giocata.</p>'}</div>`;
        h = `${head}<div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">${tabs}</div>${body}`;
      }
    }
    m.innerHTML = `<div class="vs-card card" style="max-height:88vh;overflow:auto">${h}<div class="row" style="margin-top:14px;justify-content:space-between"><button class="btn" id="lg-x">Chiudi</button>${S && S.L ? '<button class="btn" id="lg-reset" style="opacity:.7">Esci dalla lega</button>' : ''}</div></div>`;
    bind();
  }
  function bind() {
    const g = id => document.getElementById(id), on = (id, f) => { const e = g(id); if (e) e.onclick = f; };
    on('lg-x', closeUi);
    on('lg-reset', () => { if (confirm('Uscire dalla lega? I dati salvati su questo dispositivo vanno persi.')) { try { localStorage.removeItem(KEY); } catch (e) { } S = null; setup = null; closeUi(); } });
    on('lg-new', () => { setup.mode = 'new'; draw(); }); on('lg-join', () => { const c = (g('lg-code').value || '').trim().toUpperCase(); if (c) { setup.mode = 'join'; setup.code = c; draw(); } });
    const lg = g('lg-lg'); if (lg) lg.onchange = () => { setup.nick = g('lg-nick').value; setup.lg = lg.value; setup.id = (WORLD[lg.value][0] || {}).id; draw(); };
    on('lg-go', () => {
      const nick = (g('lg-nick').value || '').trim().slice(0, 14), id = g('lg-team').value; if (!nick) { toast('Scrivi il tuo nome'); return; }
      try { localStorage.setItem('vm-nick', JSON.stringify(nick)); } catch (e) { }
      if (setup.mode === 'new') { S = { role: 'comm', code: newCode(), nick, myId: id, L: { phase: 'setup', humans: { [id]: { nick } }, fillLid: g('lg-lg').value, fillers: +g('lg-fil').value, cycles: +g('lg-cyc').value, teams: [], sched: [], results: [], round: 0, played: {} } }; save(); startComm(); }
      else { S = { role: 'friend', code: setup.code, nick, myId: id, L: null, outbox: [] }; S.L = { phase: 'setup', humans: {}, teams: [], sched: [], results: [], round: 0, played: {} }; save(); connectUp(); }
      draw();
    });
    on('lg-start', startLeague);
    on('lg-close', () => { if (confirm('Simulare le partite non ancora giocate e chiudere la giornata?')) { closeRound(); autoClose(); bcast(); save(); draw(); } });
    document.querySelectorAll('[data-lgtab]').forEach(b => { b.onclick = () => { tab = b.dataset.lgtab; draw(); }; });
    document.querySelectorAll('[data-lgplay]').forEach(b => { b.onclick = () => play(+b.dataset.lgplay); });
  }
  function play(i) {
    const L = S.L, f = L.sched[L.round][i], home = f[0] === S.myId, m = $('#lgmodal'); if (!f) return;
    m.style.display = 'none';
    Vs.openLeague({ code: S.code + 'R' + L.round + 'M' + i, role: home ? 'host' : 'guest', myId: S.myId, oppId: home ? f[1] : f[0], nick: S.nick, onResult: r => report(r) });
    clearInterval(hideTimer); hideTimer = setInterval(() => { if (!document.querySelector('#vsmodal') && !UI.match) { clearInterval(hideTimer); const mm = $('#lgmodal'); if (mm) { mm.style.display = ''; draw(); } } }, 700);
  }
  return { open, _s: () => S };
})();
