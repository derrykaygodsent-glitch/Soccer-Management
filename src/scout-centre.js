/* Recruitment board and individual dossiers use the same player records as selection. */
(function(g){'use strict';
const W=g.TLManagerLife,U=g.TLClubUI,{esc,icon}=U,Talent=g.TLTalentNetwork||require('./world-talent');
const roles={GK:['Goalkeeper','handling','reflexes','positioning'],DC:['Central defender','tackling','positioning','strength'],FB:['Full-back','pace','tackling','passing'],DM:['Holding midfielder','positioning','tackling','passing'],CM:['Central midfielder','passing','workRate','composure'],AM:['Attacking midfielder','passing','dribbling','composure'],W:['Winger','pace','dribbling','passing'],ST:['Striker','shooting','positioning','composure']};
const names={DC:'Centre-back',GK:'Goalkeeper',FB:'Full-back',DM:'Holding midfielder',CM:'Central midfielder',AM:'Attacking midfielder',W:'Winger',ST:'Striker'};
const label=k=>({workRate:'Work rate',freeKicks:'Free kicks',throwPower:'Throw power'}[k]||k[0].toUpperCase()+k.slice(1));
const ranked=x=>roles[x.pos].slice(1).filter(k=>Number.isFinite(x.attrs[k])).sort((a,b)=>x.attrs[b]-x.attrs[a]);
const score=x=>{const keys=ranked(x);return Math.round(keys.reduce((n,k)=>n+x.attrs[k],0)/keys.length);};
const grade=x=>score(x)>=16?'A':score(x)>=13?'B':score(x)>=10?'C':score(x)>=7?'D':score(x)>=4?'E':'F';
const fmtDay=d=>{const iso=g.TLManagerLife.iso(Number(d)),x=new Date(iso+'T12:00:00Z');return Number.isNaN(x.getTime())?iso:x.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});};
const act=(cmd,v,html)=>`<button type="button" class="rec-btn" data-life="${cmd}" data-v="${esc(v)}">${html}</button>`;
const posXY={GK:[11,50],DC:[24,50],FB:[28,19],DM:[41,50],CM:[54,50],AM:[70,50],W:[75,17],ST:[87,50]};
function face(x){const seed=g.TLData.seedFor(x.id);return g.TLCareerEntry.portrait({skin:W.skins[seed%4],face:W.faces[(seed>>>3)%3],build:['Medium','Lean','Broad'][(seed>>>5)%3],attire:'Training top'}).replace('Manager illustration','Player portrait');}
function status(s,x){return s.roster.includes(x.id)?'With your squad':s.people?.[x.id]?.until>s.day?'Away on trial':s.plans.some(e=>e.kind==='reply'&&e.id===x.id)?'Reply pending':s.approached[x.id]&&!(s.revisit?.[x.id]<=s.day)?(s.revisit?.[x.id]?'Check back '+fmtDay(s.revisit[x.id]):'Declined'):x.club?'Registered · '+x.club:'Available';}
function profilePlot(x){const axes=x.pos==='GK'?['handling','reflexes','positioning','passing','composure','pace']:['pace','shooting','passing','dribbling','tackling','positioning'];const pt=(i,r)=>[140+Math.sin(i*Math.PI/3)*r,98-Math.cos(i*Math.PI/3)*r],poly=rs=>rs.map((r,i)=>pt(i,r).join(',')).join(' ');return `<section class="rec-box rec-plot"><small>SCOUT ANALYSIS</small><h3>Player signature</h3><svg viewBox="0 0 280 196" role="img" aria-label="${axes.map(k=>label(k)+' '+x.attrs[k]+' out of 20').join(', ')}">${[15,30,45,60].map(r=>`<polygon points="${poly(axes.map(()=>r))}"/>`).join('')}${axes.map((k,i)=>`<line x1="140" y1="98" x2="${pt(i,60)[0]}" y2="${pt(i,60)[1]}"/>`).join('')}<polygon class="signature" points="${poly(axes.map(k=>3*(x.attrs[k]||0)))}"/>${axes.map((k,i)=>{const [a,b]=pt(i,81);return `<text x="${a}" y="${b}" text-anchor="${i===0||i===3?'middle':i<3?'start':'end'}">${label(k)}<tspan x="${a}" dy="13">${x.attrs[k]??'·'}</tspan></text>`}).join('')}</svg></section>`;}
function attributePanels(x,reps,s={},focus=[],opt={}){const mind=g.TLPlayerMind.read(x),growth=s.playerGrowth?.[x.id],labels={Technical:'First touch helps a player control the delivery. Passing and technique decide how accurately the next ball leaves his foot.',Mental:'Vision helps spot a run. Decisions and composure matter when a defender closes the space.',Physical:'Acceleration gets a player moving. Pace sets his top speed; natural fitness helps him sustain it.',Goalkeeping:'Rushing out changes when the keeper meets an attacker. Reflexes and aerial reach affect what he can stop.'};return (opt.zones===false?'':g.TLZones.report(x,reps))+Object.entries(g.TLPlayerMind.groups).filter(([k])=>k!=='Goalkeeping'||x.pos==='GK').map(([title,list])=>`<section class="rec-box rec-attribute-group"><h3>${title}</h3><p>${labels[title]}</p>${list.split(' ').map(k=>{const value=mind.ratings[k],seasonDelta=Number(x.change?.[k]||0),recentDelta=(growth?.log||[]).filter(row=>row.attribute===k&&Number.isFinite(s.day)&&s.day>=row.day&&s.day-row.day<=30).reduce((sum,row)=>sum+Number(row.delta??1),0),delta=seasonDelta+recentDelta,trend=delta>0?'up':delta<0?'down':'steady',level=value>=16?'elite':value>=13?'strong':value>=10?'developing':'low',mark=delta>0?'+'+delta:delta<0?'−'+Math.abs(delta):'',note=delta?`; ${delta>0?'improved':'declined'} ${Math.abs(delta)} this season`:'';return `<div class="rec-attr" data-level="${level}" data-trend="${trend}"${focus.includes(k)?' data-key="1"':''} title="${label(k)} ${value}${note}"><span>${label(k).replace(/([a-z])([A-Z])/g,'$1 $2')}</span><i><i style="width:${5*value}%"></i></i><b>${value}<span class="rec-trend">${mark}</span></b></div>`;}).join('')}</section>`).join('');}
const VSTORE='touchline.scoutViews.v1';
const readViews=()=>{try{return JSON.parse(localStorage.getItem(VSTORE)||'{}')||{};}catch{return {};}};
function views(s){return (readViews()[s.id]||[]).slice(0,6);}
function setViews(s,list){try{const all=readViews();all[s.id]=(list||[]).slice(-6);localStorage.setItem(VSTORE,JSON.stringify(all));}catch{/* storage blocked */}}
/* ---- scouting numbers: every figure comes from the career or the player model ---- */
const caOf = x => { try { const v = g.TLCareerDevelopment?.ability?.(x); if (Number.isFinite(v)) return v; } catch {} return Math.min(100, Math.round(score(x) * 5)); };
const paOf = x => { try { const v = g.TLCareerDevelopment?.ceiling?.(x); if (Number.isFinite(v)) return v; } catch {} return Math.min(99, caOf(x) + 6); };
// The ceiling is an estimate, so it is shown as a band rather than a single promise.
const paBand = x => { const ca = caOf(x), pa = Math.max(ca, paOf(x)); return [Math.max(ca, pa - 3), Math.min(99, pa + 2)]; };
// No club in the game records a preferred foot, so it is drawn from the same seed the portrait uses.
const footOf = x => { const n = g.TLData.seedFor(String(x.id) + ':foot') % 100; return n < 68 ? 'Right' : n < 92 ? 'Left' : 'Both'; };
const knownPct = (s, x) => s.roster.includes(x.id) ? 100 : s.boardReps?.[x.id] ? 96 : (s.fieldNotes?.[x.nation] || []).includes(x.id) ? 92 : x.nation === s.profile.nation ? 74 : 60;
// A verdict is measured against the squad he would join, never against the market.
function squadLevel(s) {
  const roster = (s.roster || []).map(id => W.pool.find(p => p.id === id)).filter(Boolean);
  const avg = roster.length ? Math.round(roster.reduce((n, p) => n + caOf(p), 0) / roster.length) : 60;
  const best = {};
  for (const p of roster) best[p.pos] = Math.max(best[p.pos] || 0, caOf(p));
  return pos => best[pos] || avg;
}
function verdictOf(s, x, level) {
  const gap = caOf(x) - level(x.pos);
  if (x.club) return gap >= 6 ? ['High', 'high'] : gap >= 0 ? ['Watch', 'watch'] : ['Monitor', 'monitor'];
  return gap >= 2 ? ['High', 'high'] : gap >= -5 ? ['Watch', 'watch'] : ['Low', 'low'];
}
const statusKey = (s, x) => s.roster.includes(x.id) ? 'squad' : s.people?.[x.id]?.until > s.day ? 'trial' : s.plans.some(e => e.kind === 'reply' && e.id === x.id) ? 'awaiting' : x.club ? 'registered' : 'available';
const statusNames = { squad: 'With your squad', trial: 'Away on trial', awaiting: 'Reply pending', registered: 'Registered', available: 'Available' };
/* One record per player, shared with the negotiation desk: our own contracts when we hold
   them, otherwise the terms the market desk will negotiate from (TLContracts.deal). */
const termsOf = (s, x) => { try { return (g.TLContracts || { deal: () => null }).deal(s, x); } catch { return null; } };
const wageOf = (s, x) => { const c = termsOf(s, x); if (c && Number.isFinite(c.wage)) return W.money(c.wage) + '/wk'; return x.club ? '·' : 'Free'; };
const fmtMonth = d => { const iso = W.iso(Number(d)), x = new Date(iso + 'T12:00:00Z'); return Number.isNaN(x.getTime()) ? iso : x.toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' }); };
const expiryOf = (s, x) => { const c = termsOf(s, x); return c && Number.isFinite(c.end) ? fmtMonth(c.end) : '·'; };
const expiryTitle = (s, x) => s.contracts?.[x.id] ? 'Contracted terms on file' : x.club ? 'Estimated: the selling club has not published his terms' : 'No contract on file';

function topAttributes(x) {
  const mind = g.TLPlayerMind.read(x), groups = g.TLPlayerMind.groups, all = [];
  for (const [title, list] of Object.entries(groups)) {
    if (title === 'Goalkeeping' && x.pos !== 'GK') continue;
    for (const k of list.split(' ')) { const v = mind.ratings[k]; if (Number.isFinite(v)) all.push({ k, v, title }); }
  }
  return all.sort((a, b) => b.v - a.v).slice(0, 4);
}
function strengthsOf(x) { const k = ranked(x), a = k[0], b = k[1]; return `${label(a)} ${x.attrs[a]}/20 and ${label(b)} ${x.attrs[b]}/20 are the parts of his game that hold up at this level.`; }
function weaknessesOf(x) { const k = ranked(x), w = k.at(-1), v = x.attrs[w]; const why = v >= 12 ? 'It is a gap rather than a hole.' : w === 'pace' ? 'He can be turned by a quick forward.' : w === 'strength' ? 'He loses the physical duel.' : w === 'tackling' ? 'He arrives second in the challenge.' : 'Opponents will aim at it.'; return `${label(w)} ${v}/20 is the weak link. ${why}`; }
function recommendOf(s, x, verdict) {
  if (verdict === 'High' && !x.club) return `Bring him in. Role fit ${score(x)}/20 and no club to compensate makes him the cheapest upgrade on this board.`;
  if (verdict === 'High') return `Better than what you have. Open talks with ${x.club} while his terms still have room.`;
  if (verdict === 'Watch') return `Watch him once more in a match before more travel money goes out.`;
  if (verdict === 'Monitor') return `Under contract at ${x.club}. Keep him on the list and revisit as his terms run down.`;
  return `Below the level you need. Leave him in the pool and look elsewhere.`;
}

function dossier(s, x, short, rank) {
  const [lo, hi] = paBand(x), ca = caOf(x), know = knownPct(s, x), [verdict, tone] = verdictOf(s, x, rank);
  const tops = topAttributes(x), order = ['Technical', 'Mental', 'Physical', 'Goalkeeping'];
  const groups = order.map(title => { const list = tops.filter(a => a.title === title); return list.length ? `<div><span>${title}</span>${list.map(a => `<b>${esc(label(a.k))} ${a.v}</b>`).join('')}</div>` : ''; }).join('');
  return `<article class="sc-card" data-verdict="${tone}">
    <header class="sc-card-head"><span class="sc-verdict is-${tone}">${verdict}</span><h3>${esc(x.name)}</h3><p>${x.age} ${esc(x.nation)} · ${x.pos} · ${esc(x.club || 'Unattached')}</p></header>
    <div class="sc-tiles">
      <div class="sc-tile"><small>CA</small><b>${ca}</b><span class="sc-bar"><i style="width:${ca}%"></i></span></div>
      <div class="sc-tile"><small>Potential</small><b>${lo}–${hi}</b><span class="sc-bar"><i style="width:${hi}%"></i></span></div>
      <div class="sc-tile"><small>Known</small><b>${know}%</b><span class="sc-bar"><i style="width:${know}%"></i></span></div>
    </div>
    <dl class="sc-facts">
      <div><dt>Value</dt><dd>${x.value ? W.money(x.value) : 'Free'}</dd></div>
      <div><dt>Wage</dt><dd>${wageOf(s, x)}</dd></div>
      <div><dt>Foot</dt><dd>${footOf(x)}</dd></div>
    </dl>
    <section class="sc-attrs"><small>Key attributes (1–20)</small><div class="sc-attr-groups">${groups}</div></section>
    <section class="sc-prose"><small>Strengths</small><p>${strengthsOf(x)}</p><small>Weaknesses</small><p>${weaknessesOf(x)}</p></section>
    <footer class="sc-card-foot"><small>Scout recommendation</small><p>${recommendOf(s, x, verdict)}</p>
      <div class="sc-actions"><button type="button" class="sc-btn" data-life="recOpen" data-v="${esc(x.id)}">Open full file</button><button type="button" class="sc-btn is-quiet" data-life="shortlist" data-v="${esc(x.id)}">${short.includes(x.id) ? 'Remove from shortlist' : 'Shortlist'}</button></div>
    </footer>
  </article>`;
}

function kpis(s, pool, short) {
  const known = pool.filter(p => g.TLFieldwork.known(s, p)).length;
  const areas = Object.keys(s.fieldNotes || {}).length;
  const awaiting = Object.keys(s.approached || {}).filter(id => !(s.revisit?.[id] <= s.day) || !s.revisit?.[id]).length;
  const reports = pool.filter(p => s.boardReps?.[p.id]).length;
  return `<dl class="sc-kpis">
    <div><dt>Discovered</dt><dd>${known}</dd></div>
    <div><dt>Scouting</dt><dd>${areas}</dd></div>
    <div><dt>Shortlist</dt><dd>${short.length}</dd></div>
    <div><dt>Awaiting</dt><dd>${awaiting}</dd></div>
    <div><dt>Budget</dt><dd>${W.money(s.cash)}</dd></div>
    <div><dt>Reports</dt><dd>${reports}</dd></div>
  </dl>`;
}

function render(s, ui) {
  const field = g.TLFieldwork, short = s.shortlist || [], pool = W.pool;
  const person = pool.find(p => p.id === ui.id);
  if (person && field.known(s, person)) return playerFile(s, ui, person, short);

  const areas = [s.profile.nation, ...Object.keys(s.fieldNotes || {})];
  const nation = areas.includes(ui.nation) ? ui.nation : s.profile.nation;
  const tab = ui.centre || (ui.only ? 'compare' : 'database');
  const only = tab === 'compare';
  const age = ui.age || 'all', order = ui.order || 'fit';
  const contract = ui.contract || 'any', statusFilter = ui.status || 'any';
  const options = (choices, selected) => choices.map(([v, t]) => `<option value="${v}" ${selected === v ? 'selected' : ''}>${t}</option>`).join('');
  const q = (ui.query || '').toLowerCase();
  const matches = p => field.known(s, p)
    && (only ? short.includes(p.id) : p.nation === nation)
    && (!ui.pos || p.pos === ui.pos)
    && (age === 'all' || (age === 'veteran' ? p.age >= 30 : p.age < Number(age.slice(1))))
    && (contract === 'any' || (contract === 'free' ? (!p.club && !s.roster.includes(p.id)) : contract === 'signed' ? !!p.club : contract === 'expiring' ? (termsOf(s, p)?.end <= s.day + 180) : true))
    && (statusFilter === 'any' || statusKey(s, p) === statusFilter)
    && (!q || p.name.toLowerCase().includes(q) || String(p.club || 'unattached').toLowerCase().includes(q));
  const rank = squadLevel(s);
  const rows = pool.filter(matches).sort((a, b) => ({ young: a.age - b.age, old: b.age - a.age, cheap: a.value - b.value, value: b.value - a.value, name: a.name.localeCompare(b.name), fit: score(b) - score(a) }[order]) || a.name.localeCompare(b.name));

  const per = 25, total = rows.length, pages = Math.max(1, Math.ceil(total / per));
  const at = Math.min(Math.max(0, Number(ui.page) || 0), pages - 1), paged = rows.slice(at * per, at * per + per);
  const from = total ? at * per + 1 : 0, to = Math.min(total, (at + 1) * per);
  const rangeLine = total ? (from === to ? `Showing ${from} of ${total} ${total === 1 ? 'player' : 'players'}` : `Showing ${from} to ${to} of ${total} players`) : 'No players match these filters';
  const pager = pages > 1 ? `<div class="recq-pager"><button type="button" data-life="recPage" data-v="-1" ${at === 0 ? 'disabled' : ''}>Previous</button><span>Page ${at + 1} of ${pages}</span><button type="button" data-life="recPage" data-v="1" ${at >= pages - 1 ? 'disabled' : ''}>Next</button></div>` : '';
  const picked = paged.find(p => p.id === ui.pick) || paged[0] || null;

  const savedViews = views(s);
  const savedBlock = `<section class="sc-saved">
    <header><small>Saved views</small><span data-tl-meta>${savedViews.length}</span></header>
    <ul class="sc-viewlist">
      <li><button type="button" class="sc-view" data-life="recReset" ${!ui.query && !ui.pos && age === 'all' && contract === 'any' && statusFilter === 'any' && !only ? 'aria-current="true"' : ''}><span>All scouted pool</span><b>${pool.filter(p => field.known(s, p)).length}</b></button></li>
      ${savedViews.map((v, i) => `<li><button type="button" class="sc-view" data-life="recViewOpen" data-v="${i}"><span>${esc(v.name)}</span><b>${esc(v.age || 'all')}</b></button><button type="button" class="sc-forget" data-life="recViewForget" data-v="${i}" aria-label="Forget the view ${esc(v.name)}">×</button></li>`).join('')}
    </ul>
    <form class="sc-save" data-rec-view-save><input type="text" name="viewname" maxlength="28" placeholder="Name this view" aria-label="Name this view"></form>
  </section>`;

  const filters = `<form class="sc-filters" data-sc-filters>
    <label><span>Name or club</span><input type="search" data-rec-filter="query" value="${esc(ui.query || '')}" placeholder="Search the pool"></label>
    <label><span>Position</span><select data-rec-filter="pos"><option value="">All roles</option>${Object.entries(names).map(([k, v]) => `<option value="${k}" ${ui.pos === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
    <label><span>Age</span><select data-rec-filter="age">${options([['all', 'All ages'], ['u21', 'Under 21'], ['u24', 'Under 24'], ['u30', 'Under 30'], ['veteran', '30 and over']], age)}</select></label>
    ${only ? '' : `<label><span>Nation</span><select data-rec-filter="nation">${areas.map(n => `<option ${n === nation ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`}
    ${only ? '' : `<label><span>Contract</span><select data-rec-filter="contract">${options([['any', 'Any'], ['free', 'Free agent'], ['signed', 'Under contract'], ['expiring', 'Expiring soon']], contract)}</select></label>`}
    <label><span>Status</span><select data-rec-filter="status">${options([['any', 'Any'], ['available', 'Available'], ['registered', 'Registered'], ['trial', 'On trial'], ['awaiting', 'Reply pending'], ['squad', 'With your squad']], statusFilter)}</select></label>
    </form>
    <form class="sc-filter-actions" data-sc-actions><label><span>Order</span><select data-rec-filter="order">${options([['fit', 'Role fit'], ['young', 'Youngest'], ['old', 'Oldest'], ['cheap', 'Cheapest'], ['value', 'Most valuable'], ['name', 'Name']], order)}</select></label><span class="sc-spacer"></span><button type="button" class="sc-btn is-quiet" data-life="recViewSave">Save view</button><button type="button" class="sc-btn is-quiet" data-life="recReset">Reset view</button></form>
  </form>`;

  const head = ['Player', 'Age', 'Nat', 'Club', 'Pos', 'Foot', 'CA', 'PA', 'Value', 'Wage', 'Expiry', 'Known', 'Verdict'];
  const table = total ? `<div class="sc-tablewrap"><div class="sc-scroll" data-tl-bar><table class="sc-table" data-sort-table="scouting-v2" data-column-options="player" data-initial="6" data-direction="desc" data-tl-table="cards">
    <thead><tr>${head.map((h, i) => `<th data-col="${['name', 'age', 'nation', 'club', 'pos', 'foot', 'ca', 'pa', 'value', 'wage', 'expiry', 'known', 'verdict'][i]}"${i === 6 ? ' data-first="desc" title="Current ability, 0 to 100"' : i === 7 ? ' title="Estimated ceiling for this player"' : ''}>${h}</th>`).join('')}</tr></thead>
    <tbody>${paged.map(p => { const [lo, hi] = paBand(p), [v, tone] = verdictOf(s, p, rank); return `<tr data-player-id="${esc(p.id)}"${picked && picked.id === p.id ? ' class="is-picked"' : ''}>
      <th scope="row" data-col="name"><button type="button" data-life="recPick" data-v="${esc(p.id)}">${esc(p.name)}</button></th>
      <td data-col="age">${p.age}</td><td data-col="nation">${esc(p.nation)}</td><td data-col="club">${esc(p.club || 'Unattached')}</td>
      <td data-col="pos">${esc(p.pos)}</td><td data-col="foot">${footOf(p)}</td>
      <td data-col="ca" data-key="${caOf(p)}">${caOf(p)}</td><td data-col="pa" data-key="${hi}">${lo}–${hi}</td>
      <td data-col="value" data-key="${p.value}">${p.value ? W.money(p.value) : 'Free'}</td><td data-col="wage" title="${expiryTitle(s, p)}">${wageOf(s, p)}</td>
      <td data-col="expiry" title="${expiryTitle(s, p)}">${expiryOf(s, p)}</td><td data-col="known" data-key="${knownPct(s, p)}">${knownPct(s, p)}%</td>
      <td data-col="verdict"><span class="sc-verdict is-${tone}">${v}</span></td></tr>`; }).join('')}</tbody></table></div></div>
    ${pages > 1 ? `<footer class="recq-foot"><span>${rangeLine}</span><span>Page ${at + 1} of ${pages}</span></footer>` : ''}`
    : `<p class="sc-empty">No matches. Widen the filters or open the network tab to scout another country.</p>`;

  const summary = `<p class="sc-range" data-tl-meta>${rangeLine}${ui.pos ? ' · ' + esc(names[ui.pos]) : ''}${age !== 'all' ? ' · ' + (age === 'veteran' ? '30 and over' : 'under ' + age.slice(1)) : ''}${contract !== 'any' ? ' · ' + contract : ''}${statusFilter !== 'any' ? ' · ' + esc(statusNames[statusFilter]) : ''}</p>`;

  const emptyShortlist = only && !total ? `<section class="sc-panel is-empty"><header><small>Shortlist</small><h3>No one on the list yet</h3></header><p class="sc-copy">Shortlist a player from the player database and he is held here for comparison, with his dossier beside the board.</p><button type="button" class="sc-btn" data-life="recCentre" data-v="database">Open the player database</button></section>` : '';
  const database = emptyShortlist || `<div class="sc-body">
    <section class="sc-list"><div class="sc-filter-frame">${filters}${summary}</div>${table}${pager}</section>
    <aside class="sc-aside">${savedBlock}${picked ? dossier(s, picked, short, rank) : ''}</aside>
  </div>`;

  const assignments = `<div class="sc-body is-single">
    <section class="sc-panel"><header><small>Scouting assignments</small><h3>Who is looking where</h3></header>${g.TLStaffOffice?.reportPanel?.(s, 'scouting') || '<p class="sc-empty">No scouting assignment is open. Delegate the work in Staff, or travel yourself from the network tab.</p>'}</section>
    <section class="sc-panel"><header><small>Areas on file</small><h3>${areas.length} ${areas.length === 1 ? 'country' : 'countries'}</h3></header><ul class="sc-areas">${areas.map(n => `<li><span>${esc(n)}</span><b>${pool.filter(p => p.nation === n && field.known(s, p)).length}</b></li>`).join('')}</ul></section>
  </div>`;

  const network = `<div class="sc-body is-single">
    <section class="sc-panel is-travel"><header><small>Fieldwork</small><h3>Travel and contacts</h3></header>${field.travelView(s, ui.destination, ui.stay)}</section>
    ${s.worldVersion ? `<section class="sc-panel">${Talent.panel(s, pool)}</section>` : ''}
    <section class="sc-panel"><header><small>Personal scouting</small><h3>Meet players without a club</h3></header><p class="sc-copy">You can invite unattached players before you have a licence or a scout. Visit a neighbourhood game to meet people in person.</p>${act('go', 'district', 'Explore the district')}</section>
  </div>`;

  const panels = { database: database, compare: database, assignments: assignments, network: network };

  return `<div class="rec-desk sc-desk">
    <header class="sc-head">
      <div class="sc-head-title"><small>Football operations　/　Recruitment</small><h2>Scouting centre</h2></div>
      ${kpis(s, pool, short)}
    </header>
    <nav class="sc-tabs" aria-label="Scouting centre sections">${[['database', 'Player database'], ['assignments', 'Assignments'], ['compare', 'Shortlist & compare'], ['network', 'Network & travel']].map(([k, t]) => `<button type="button" data-life="recCentre" data-v="${k}" aria-pressed="${tab === k}">${t}</button>`).join('')}</nav>
    ${person && !field.known(s, person) ? '<p class="sc-empty">You have no personal report on that player. Scout their country to discover contacts there.</p>' : ''}
    ${panels[tab] || database}
  </div>`;
}

/* The individual player file is unchanged: it holds the actions a scout takes on one name. */
function playerFile(s, ui, x, short) {
  const field = g.TLFieldwork, [px, py] = posXY[x.pos], keys = ranked(x), how = status(s, x), strong = keys[0], weak = keys.at(-1);
  const attrs = attributePanels(x, s.boardReps?.[x.id], s);
  const fare = n => n === s.profile.nation ? 0 : s.profile.job === 'Former footballer' ? 30 : 120;
  return `<div class="rec-desk sc-desk rec-file">${act('recBack', '', ' Recruitment board')}<header class="rec-identity recq-sticky"><div class="rec-headshot">${face(x)}</div><div class="recq-id"><small>PLAYER FILE　 /　 ${x.pos}</small><h2>${esc(x.name)}</h2><p>${names[x.pos]} · ${x.age} years · ${esc(x.nation)}</p></div><div class="recq-facts"><div><small>GRADE</small><b>${grade(x)}</b></div><div><small>ROLE FIT</small><b>${score(x)}/20</b></div><div><small>VALUE</small><b>${W.money(x.value)}</b></div><div><small>STATUS</small><b>${esc(how)}</b></div></div></header>${s.worldVersion ? Talent.badge(s, x) : ''}${g.TLSeasonBook?.record?.(s, x) || ''}${g.TLSeasonBook?.growth(x) || ''}<nav class="rec-switch">${['Report', 'Attributes'].map(t => `<button type="button" data-life="recTab" data-v="${t}" aria-pressed="${t === (ui.tab || 'Report')}">${t}</button>`).join('')}</nav>${ui.tab === 'Attributes' ? `<div class="rec-groups">${attrs}</div>` : `<div class="rec-groups"><section class="rec-box"><small>ROLE ASSESSMENT</small><h3><span class="rec-grade">${grade(x)}</span> ${roles[x.pos][0]}</h3><p>Role score: ${score(x)}/20</p><div class="rec-field" aria-label="Natural position: ${names[x.pos]}"><i style="left:${px}%;top:${py}%"></i></div></section>${profilePlot(x)}<section class="rec-box"><small>RECRUITMENT NOTES</small><h3>Trial report</h3><p><b>Strongest role skill</b><br>${label(strong)} · ${x.attrs[strong]}/20</p><p><b>Lowest role skill</b><br>${label(weak)} · ${x.attrs[weak]}/20</p><p>Estimated value <b>${W.money(x.value)}</b></p></section></div>`}${x.local && !x.club && !s.contracts?.[x.id] ? `<section class="rec-box"><small>GRASSROOTS FOOTBALL</small><h3>${s.roster.includes(x.id) ? 'Amateur squad member' : 'An invitation, not a job offer'}</h3><p>${s.roster.includes(x.id) ? 'No wages agreed.' : `Share your plans. They can agree or decline without negotiating a salary.${x.age < 18 ? ' A parent or guardian must agree too.' : ''}`}</p></section>` : ''}${g.TLFootballMemory.panel(s, x)}${g.TLMarket.render(s, x)}${g.TLContracts.render(s, x)}<footer>${act('shortlist', x.id, icon('bookmark') + (short.includes(x.id) ? ' Remove from shortlist' : ' Shortlist player'))}${how === 'Available' && x.local ? act('scout', x.id, `Invite as amateur · travel ${W.money(fare(x.nation))}`) + (x.nation !== s.profile.nation ? act('relocateInvite', x.id, `Invite with relocation support · ${W.money(fare(x.nation) + field.quote(s, x.nation, 3).flight)}`) : '') : `<b>${how}</b>`}</footer></div>`;
}

g.TLScoutCentre = { render, attributePanels, profilePlot, face, names, views, setViews, verdictOf };
})(window);
