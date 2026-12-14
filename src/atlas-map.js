/* Touchline cartography draft. Coordinates are fictional survey units, not travel fares. */
(function(g){'use strict';
const world=g.TLMeridian||require('./meridian');
// Nine shared survey points per landmass (NW to SE). Adjacent territories use the same boundary.
const surveys={
 'North America':[[47,40],[126,26],[220,49],[36,90],[117,106],[214,92],[75,153],[134,161],[194,143]],
 'Europe':[[274,74],[351,56],[419,73],[252,120],[333,119],[413,132],[274,169],[339,190],[395,173]],
 'Asia':[[529,64],[602,79],[658,119],[495,116],[576,129],[669,156],[515,164],[581,194],[643,208]],
 'South America':[[69,212],[158,207],[228,226],[100,264],[171,270],[222,286],[140,331],[176,351],[204,330]],
 'Africa':[[305,216],[383,213],[453,239],[289,265],[369,267],[460,284],[317,313],[373,338],[420,325]]
};
const tones={'Europe':'#777f58','Africa':'#a4774e','North America':'#557c81','Asia':'#477f70','South America':'#926674'};
/* Continents do not all hold the same number of nations, so every landmass is drawn as a ring of
   national territories: a nation borders exactly two others, the one clockwise and the one
   counter-clockwise of it, and the ring closes. That keeps the map honest for three, four or
   five nations without pretending each continent is a square. */
const regions=world.continents.flatMap(k=>{
  const grid=surveys[k.name],xs=grid.map(p=>p[0]),ys=grid.map(p=>p[1]);
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  const rx=((Math.max(...xs)-Math.min(...xs))/2)*0.94,ry=((Math.max(...ys)-Math.min(...ys))/2)*0.94;
  const list=world.countries.filter(c=>c.continent===k.name),n=list.length;
  return list.map((c,i)=>{
    const a0=Math.PI*2*i/n-Math.PI/2,a1=Math.PI*2*(i+1)/n-Math.PI/2,steps=6;
    const arc=t=>Array.from({length:steps+1},(_,s)=>{const a=a0+(a1-a0)*s/steps;return [cx+Math.cos(a)*rx*t,cy+Math.sin(a)*ry*t];});
    const outer=arc(1),inner=arc(0.42);
    const polygon=[...outer,...inner.reverse()];
    /* every settlement, not only the ones with a ground: the pins are the country's towns */
    const towns=[...c.places,...(c.towns||[])].map((p,j)=>{
      const t=0.58+0.28*(((j*2)%5)/4),a=a0+(a1-a0)*(0.22+0.56*(((j*3)%5)/4));
      return {...p,x:cx+Math.cos(a)*rx*t,y:cy+Math.sin(a)*ry*t};
    });
    return {...c,polygon,towns,colour:tones[k.name],neighbours:[list[(i-1+n)%n].code,list[(i+1)%n].code]};
  });
});
function mapView(code,townId){const c=regions.find(r=>r.code===code)||regions[0],town=c.towns.find(t=>t.id===townId)||c.towns[0];const points=r=>r.polygon.map(p=>p.map(x=>x.toFixed(1)).join(',')).join(' ');
 const derby=town.club&&world.rivalries.find(r=>r.clubs.includes(town.club.id)),rival=derby&&c.places.find(p=>p.club.id!==town.club.id&&derby.clubs.includes(p.club.id));
 return `<section class="atlas-sheet"><header><small>TOUCHLINE CARTOGRAPHIC OFFICE　 /　 WORLD ATLAS</small><h2>Football atlas</h2><p>Select a country to inspect its grounds and neighbours.</p></header><svg class="atlas-world" viewBox="0 0 700 380" role="group" aria-label="Interactive map of the twenty Meridian nations"><defs><pattern id="atlas-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="#acc9be" opacity=".12"/></pattern></defs><rect width="700" height="380" fill="url(#atlas-grid)"/>${regions.map(r=>`<g data-atlas-code="${r.code}" tabindex="0" role="button" aria-label="${r.name}" aria-pressed="${r===c}"><polygon points="${points(r)}" fill="${r.colour}"/><text x="${r.towns[0].x}" y="${r.towns[0].y}">${r.code}</text></g>`).join('')}<text class="atlas-water" x="525" y="285">TOUCHLINE SEA</text></svg><nav class="atlas-coasts" aria-label="Browse continents">${world.continents.map(k=>{const group=regions.filter(r=>r.continent===k.name),all=group.flatMap(r=>r.polygon),xs=all.map(q=>q[0]),ys=all.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys);return `<button type="button" data-atlas-code="${group.find(r=>r===c)?.code||group[0].code}" aria-pressed="${c.continent===k.name}"><svg aria-hidden="true" viewBox="${x-5} ${y-5} ${Math.max(...xs)-x+10} ${Math.max(...ys)-y+10}">${group.map(r=>`<polygon fill="${r.colour}" points="${points(r)}"/>`).join('')}</svg><b>${k.name}</b></button>`;}).join('')}</nav><div class="atlas-pickers"><label>Country<select data-atlas-country>${world.continents.map(k=>`<optgroup label="${k.name}">${regions.filter(r=>r.continent===k.name).map(r=>`<option value="${r.code}" ${r===c?'selected':''}>${r.name}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Settlement<select data-atlas-town>${c.towns.map(t=>`<option value="${t.id}" ${t===town?'selected':''}>${t.name}${t.capital?' (capital)':''}</option>`).join('')}</select></label></div><article><small>${c.continent.toUpperCase()}　 /　 ${c.code}</small><h3>${town.name}, ${c.name}</h3><p>${(g.TLFASeason||require('./fa-season')).identity(c.name,town.name)} · ${(g.TLFASeason||require('./fa-season')).profiles[c.name][5]}.</p><p>${town.club?`Home of <b>${town.club.name}</b>.`:'A football town with no club in the twenty: the terraces follow the game from afar.'} ${town.capital?'National capital.':`National capital: ${c.capital}.`}</p>${rival?`<p>${derby.name}: ${town.club.name} v ${rival.club.name} (${rival.name}).</p>`:''}<p>Across the border: ${c.neighbours.map(n=>regions.find(r=>r.code===n).name).join(' and ')}.</p><details open><summary>Settlement map</summary>${localMap(c,town)}</details></article><footer>Draft geography · straight-line positions, not a transport timetable</footer></section>`;}
function localMap(c,town){const xs=c.polygon.map(p=>p[0]),ys=c.polygon.map(p=>p[1]),x=Math.min(...xs)-5,y=Math.min(...ys)-5,w=Math.max(...xs)-x+5,h=Math.max(...ys)-y+5;return `<svg class="atlas-local" viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="Locations of the settlements of ${c.name}"><polygon points="${c.polygon.map(p=>p.join(',')).join(' ')}" fill="${c.colour}"/>${c.towns.map((t,i)=>`<circle cx="${t.x}" cy="${t.y}" r="${t===town?4:2.8}" fill="${t===town?'#d7f889':'#fff'}"/><text x="${t.x}" y="${t.y+1.1}" text-anchor="middle" font-size="3.6">${i+1}</text>`).join('')}</svg><ol>${c.towns.map(t=>`<li>${t.name} · ${c.members.filter(m=>m.home===t.id).map(m=>m.name).join(' · ')}</li>`).join('')}</ol>`;}
const api={regions,mapView};g.TLAtlasMap=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
