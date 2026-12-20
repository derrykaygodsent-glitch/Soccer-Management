/* The ground, the next team session, and the staff work behind it. */
(function(g){
  'use strict';
  const esc=v=>(g.TLClubUI?.esc||String)(v);
  const date=d=>g.TLManagerLife.date(d);
  const route=(page,label,style='')=>`<button type="button" class="${style}" data-life="go" data-v="${page}">${label}</button>`;
  const responsibility='<button type="button" data-staff-tab="overview" data-open-staff>Manage responsibility</button>';
  const dateLabel=(s,d)=>d===s.day?'Today · '+date(d):d===s.day+1?'Tomorrow · '+date(d):date(d);
  const short=d=>Number.isInteger(d)?date(d).replace(/ \d{4}$/,''):'Date pending';
  function render(s,team=[]){
    const next=(s.plans||[]).filter(e=>e.kind==='training').sort((a,b)=>a.due-b.due)[0];
    const control=g.TLStaffOffice?.trainingControl?.(s)||{};
    const assignments=g.TLStaffOffice?.assignments?.(s,'training')||[];
    const reports=g.TLStaffOffice?.reports?.(s,'training',6)||[];
    const latest=reports[0], nextWork=assignments[0];
    const nextDuty=nextWork?.role==='Head coach'&&nextWork.duty==='Plan the first-team week'?'First-team tactical rehearsal':nextWork?.duty;
    const estimate=g.TLDynamics?.trainingEffect?.(s);
    const snap=g.TLDynamics?.snapshot?.(s,team)?.players||{};
    const out=team.filter(p=>snap[p.id]?.knock);
    const tired=team.filter(p=>snap[p.id]&&!snap[p.id].knock&&snap[p.id].fitness<70);
    const sessionDay=next?.due??s.day+1;
    const projectedOut=due=>out.filter(p=>snap[p.id].injuredUntil>due).length;
    const planner=control.active?control.coach.name:'Manager';
    const booking=next?.trainingBy?.name||'Manager';
    const canBook=s.club&&team.length&&!next&&!control.active;
    const workload=s.dressing?.workload||{};
    const stat=k=>team.reduce((total,p)=>total+(workload[p.id]?.[k]||0),0);
    return `<section class="training-room">
      <header class="tg-heading"><div><small>${s.club?esc(s.club.name):'Football operations'}</small><h2>Training</h2><p>${esc(date(s.day))}</p></div></header>
      <section class="tg-practice" aria-labelledby="tg-practice-title">
        <div class="tg-session">
          <div class="tg-session-title"><small class="tg-status" data-status="${next?'booked':'open'}">${next?'Booked':control.active?'Awaiting coach review':'Not booked'}</small><h2 id="tg-practice-title">Team practice</h2>${next?`<p>${esc(dateLabel(s,sessionDay))}</p>`:!team.length?'<p>No squad yet</p>':canBook?'':'<p>No session on the calendar</p>'}</div>
          ${s.club?`<div class="tg-planner"><small>${next?'Booked by':'Plans training'}</small><b>${esc(next?booking:planner)}</b>${next&&booking!==planner?`<p>${esc(planner)} plans future sessions</p>`:!next&&control.active?`<p>${esc(control.role)}</p>`:''}</div>`:''}
          <div class="tg-session-actions">
            ${next?route('day','View in Calendar','tg-primary'):canBook?`<form data-practice-date><label>Practice date<select name="day" data-practice-day>${Array.from({length:7},(_,i)=>{const due=s.day+i+1;return `<option value="${due}" data-out="${projectedOut(due)}">${esc(dateLabel(s,due))}</option>`;}).join('')}</select></label><button class="tg-primary">Schedule practice</button></form>`:''}
            ${s.club?responsibility:''}
          </div>
        </div>
        ${control.review&&control.active&&!next?`<p class="tg-note">${esc(control.review.text)}</p>`:''}
        ${!s.club?'<p class="tg-note">Take charge of a club to plan team practice.</p>':!team.length&&!next?'<p class="tg-note">Recruit players before scheduling.</p>':''}
        ${team.length&&estimate&&(next||canBook)?`<div class="tg-session-impact"><small>${next?'Session estimate':'Booking preview'}</small><dl class="tg-effect"><div><dt>Sharpness</dt><dd>+${estimate.sharpness} pts</dd></div><div><dt>Fitness</dt><dd>−${estimate.fitness} pts</dd></div><div><dt>Expected out</dt><dd data-practice-out>${projectedOut(sessionDay)}</dd></div></dl></div>`:''}
      </section>
      <div class="tg-secondary">
        ${out.length||tired.length?`<div class="tg-availability"><p><b>Squad availability</b> ${[out.length?`${out.length} injured`:'',tired.length?`${tired.length} low fitness`:''].filter(Boolean).join(' · ')}</p>${route('medical','Medical')}</div>`:''}
        <section class="tg-staff-work" aria-labelledby="tg-staff-title"><header><h2 id="tg-staff-title">Staff activity</h2>${s.club?route('staff','Staff office'):''}</header>
          ${nextWork?`<ul class="tg-activity"><li><small>Next assignment · ${esc(short(nextWork.next))}</small><b>${esc(nextDuty)}</b><p>${esc(nextWork.staff)} · ${esc(nextWork.role)}</p></li>${latest?`<li><small>Last report · ${esc(short(latest.day))}</small><b>${esc(latest.text)}</b><p>${esc(latest.role)}${latest.success?'':' · Needs follow-up'}</p></li>`:''}</ul>`:'<p class="tg-note">No training staff assigned.</p>'}
        </section>
        <footer class="tg-archive">
          ${assignments.length?`<details class="tg-history"><summary>Training staff reports</summary><ul>${reports.map(r=>`<li><small>${esc(short(r.day))} · ${esc(r.staff)} · ${esc(r.performance.label)}</small><p>${esc(r.text)}</p></li>`).join('')||`<li>${g.TLStates.empty('No completed reports yet.')}</li>`}</ul></details>`:''}
          ${team.length?`<details class="tg-history"><summary>Season training record</summary><dl><div><dt>Player sessions</dt><dd>${stat('sessions')}</dd></div><div><dt>Coach contributions</dt><dd>${stat('coached')}</dd></div><div><dt>Ground sessions</dt><dd>${stat('ground')}</dd></div></dl>${route('development','Player development')}</details>`:''}
        </footer>
      </div>
    </section>`;
  }
  g.TLTrainingRoom={render};
  if(typeof module!=='undefined')module.exports=g.TLTrainingRoom;
})(typeof window==='undefined'?globalThis:window);
