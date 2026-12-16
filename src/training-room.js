/* A coaching log for weekly staff work, with a separate team-practice slip. */
(function(g){
  'use strict';
  const esc=v=>(g.TLClubUI?.esc||String)(v);
  const date=d=>g.TLManagerLife.date(d);
  const route=(page,label)=>`<button type="button" data-life="go" data-v="${page}">${label}</button>`;
  const responsibility='<button type="button" data-staff-tab="overview" data-open-staff>Manage responsibility</button>';
  const dateLabel=(s,d)=>d===s.day?'Today':d===s.day+1?'Tomorrow':date(d);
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
    const planner=next?.trainingBy?.name||(next?'Manager':control.active?control.coach.name:'Manager');
    const planningDate=next||!control.active?esc(dateLabel(s,sessionDay)):'Awaiting next review';
    const workload=s.dressing?.workload||{};
    const stat=k=>team.reduce((total,p)=>total+(workload[p.id]?.[k]||0),0);
    const entry=(label,due,copy)=>`<li class="tg-entry"><div class="tg-entry-date"><small>${label}</small><b>${esc(short(due))}</b></div><div class="tg-entry-body">${copy}</div></li>`;
    return `<section class="training-room">
      <header class="tg-heading"><div><small>TRAINING GROUND</small><h1>Training</h1><p>${s.club?`${esc(s.club.name)} · `:''}${esc(date(s.day))}</p></div><nav aria-label="Training links">${route('staff','Staff')}${route('day','Calendar')}</nav></header>
      <div class="tg-spread">
        <section class="tg-log" aria-labelledby="tg-staff-title">
          <header><h2 id="tg-staff-title">Coach’s log</h2>${assignments.length?`<small>${assignments.length} coaches assigned</small>`:''}</header>
          ${nextWork?`<ol class="tg-entries">
            ${entry('Next assignment',nextWork.next,`<b>${esc(nextDuty)}</b><p>${esc(nextWork.staff)} · ${esc(nextWork.role)}</p>`)}
            ${latest?entry('Last report',latest.day,`<b>${esc(latest.text)}</b><p>${esc(latest.role)}${latest.success?'':' · Needs follow-up'}</p>`):'<li class="tg-log-empty">No staff reports yet.</li>'}
          </ol>`:`<div class="tg-log-empty"><p>No training staff assigned.</p>${route('staff','Open staff office')}</div>`}
          ${out.length||tired.length?`<p class="tg-availability"><span>${[out.length?`${out.length} injured`:'',tired.length?`${tired.length} low fitness`:''].filter(Boolean).join(' · ')}</span>${route('medical','Medical')}</p>`:''}
        </section>
        <section class="tg-practice" aria-labelledby="tg-practice-title">
          <header><small>${esc(planner)} · ${next?'BOOKING SLIP':'PLANNING'}</small><h2 id="tg-practice-title">Team practice</h2></header>
          <div class="tg-slip-date"><b data-practice-label>${team.length||next?planningDate:'No squad yet'}</b><span>${next?'Booked':control.active?'Delegated':'Not booked'}</span></div>
          ${control.review&&control.active&&!next?`<p class="tg-slip-note">${esc(control.review.text)}</p>`:''}
          ${team.length?`${estimate&&(next||!control.active)?`<dl class="tg-effect"><div><dt>Sharpness</dt><dd>+${estimate.sharpness} pts</dd></div><div><dt>Fitness</dt><dd>−${estimate.fitness} pts</dd></div><div><dt>Expected out</dt><dd data-practice-out>${projectedOut(sessionDay)}</dd></div></dl><p class="tg-slip-note">Estimates. Injured players sit out.</p>`:''}
          ${next?route('day','View in Calendar'):control.active?responsibility:`<form data-practice-date><label>Practice date<select name="day" data-practice-day>${Array.from({length:7},(_,i)=>{const due=s.day+i+1;return `<option value="${due}" data-out="${projectedOut(due)}">${esc(dateLabel(s,due))}</option>`;}).join('')}</select></label><button class="tg-primary">Schedule practice</button></form>`}`:next?route('day','View in Calendar'):'<p class="tg-slip-note">Recruit players before scheduling.</p>'}
          ${s.club&&(next||!control.active)?responsibility:''}
        </section>
      </div>
      <footer class="tg-archive">
        ${assignments.length?`<details class="tg-history"><summary>Training staff reports</summary><ul>${reports.map(r=>`<li><small>${esc(short(r.day))} · ${esc(r.staff)} · ${esc(r.performance.label)}</small><p>${esc(r.text)}</p></li>`).join('')||'<li>No completed reports yet.</li>'}</ul></details>`:''}
        ${team.length?`<details class="tg-history"><summary>Season training record</summary><dl><div><dt>Player sessions</dt><dd>${stat('sessions')}</dd></div><div><dt>Coach contributions</dt><dd>${stat('coached')}</dd></div><div><dt>Ground sessions</dt><dd>${stat('ground')}</dd></div></dl>${route('development','Player development')}</details>`:''}
      </footer>
    </section>`;
  }
  g.TLTrainingRoom={render};
  if(typeof module!=='undefined')module.exports=g.TLTrainingRoom;
})(typeof window==='undefined'?globalThis:window);
