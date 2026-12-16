/* The founding file stores choices, never SVG, CSS or uploaded markup. */
(function (g) {
  'use strict';
  const C = g.TLClubCrest || require('./club-crest');
  const esc = text => String(text ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const shapes = {shield:'Shield', roundel:'Roundel', pennant:'Pennant', banner:'Banner'};
  const backgrounds = {solid:'Solid', stripes:'Stripes', halvesV:'Halves', hoops:'Hoops', sash:'Sash'};
  const marks = {none:'Initials only', ball:'Football', star:'Star', ship:'Ship', castle:'Castle', tree:'Tree', rose:'Rose', crescent:'Crescent'};
  const strips = {solid:'Solid', stripes:'Vertical stripes', hoops:'Hoops', sash:'Diagonal sash', halves:'Two halves'};
  const labels = {home:'Home', away:'Away', third:'Third'};
  const defaults = {
    badgeShape:'shield', badgePattern:'solid', badgeMark:'ball', badgeInitials:'', badgePrimary:'#15335f', badgeSecondary:'#f4d9a0',
    homeShirt:'#15335f', homeTrim:'#f4d9a0', homeShorts:'#15335f', homePattern:'solid',
    awayShirt:'#f6f3ea', awayTrim:'#15335f', awayShorts:'#f6f3ea', awayPattern:'sash',
    thirdShirt:'#a04424', thirdTrim:'#f4d9a0', thirdShorts:'#211925', thirdPattern:'hoops'
  };
  const text = (v, max) => typeof v === 'string' ? v.normalize('NFC').trim().replace(/\s+/g, ' ').slice(0, max) : '';
  const hex = v => typeof v === 'string' && /^#[a-f\d]{6}$/i.test(v);
  const colour = (v, fallback) => hex(v) ? v.toLowerCase() : fallback;
  const option = (v, list, fallback) => Object.hasOwn(list, v) ? v : fallback;
  const towns = s => {
    const nation = s.profile.nation;
    const places = (g.TLMeridian || require('./meridian')).countries.find(c => c.name === nation)?.places || [];
    return [...new Set([...places.filter(place => place.id === s.profile.home || place.name === s.profile.place).map(place => place.name), ...places.map(place => place.name)].filter(Boolean))];
  };
  const initials = name => (C.monogram(name || 'New Club') || 'NC').slice(0, 2);
  function values(s, v = {}) {
    const options = towns(s);
    const form = {
      studio:'1', name:text(v.name,48), nick:text(v.nick,32), ground:text(v.ground,48),
      town:options.includes(v.town) ? v.town : options[0] || '',
      badgeShape:option(v.badgeShape,shapes,defaults.badgeShape), badgePattern:option(v.badgePattern,backgrounds,defaults.badgePattern),
      badgeMark:option(v.badgeMark,marks,({'★':'star','◆':'none','⚓':'ship','♜':'castle'})[v.emblem] || defaults.badgeMark), badgeInitials:text(v.badgeInitials,2).toUpperCase().replace(/[^A-Z0-9]/g,''),
      badgePrimary:colour(v.badgePrimary,defaults.badgePrimary), badgeSecondary:colour(v.badgeSecondary,defaults.badgeSecondary)
    };
    for (const key of Object.keys(labels)) {
      for (const field of ['Shirt','Trim','Shorts']) form[key+field] = colour(v[key+field],defaults[key+field]);
      form[key+'Pattern'] = option(v[key+'Pattern'],strips,defaults[key+'Pattern']);
    }
    return form;
  }
  function valid(s, v) {
    const options = towns(s), errors = [];
    if (options.length && !options.includes(v.town)) errors.push('Choose a home town in your founding country.');
    if (v.badgeInitials && (typeof v.badgeInitials !== 'string' || !/^[a-z0-9]{1,2}$/i.test(v.badgeInitials.trim()))) errors.push('Use one or two letters or digits for the crest initials.');
    if (Object.keys(defaults).filter(key => hex(defaults[key])).some(key => !hex(v[key]))) errors.push('Select valid crest and strip colours.');
    if (![[shapes,v.badgeShape],[backgrounds,v.badgePattern],[marks,v.badgeMark],...Object.keys(labels).map(k => [strips,v[k+'Pattern']])].every(([map, value]) => Object.hasOwn(map,value))) errors.push('Choose a listed crest and strip design.');
    if (hex(v.homeShirt) && hex(v.awayShirt) && distance(v.homeShirt,v.awayShirt) < 75) errors.push('Choose a more distinct away shirt so players can tell the strips apart.');
    return errors;
  }
  function identity(s, input) {
    const v = values(s,input);
    return {town:v.town, ground:v.ground || (v.name || 'New Club') + ' Ground',
      crest:{shape:v.badgeShape,pattern:v.badgePattern,mark:v.badgeMark,initials:v.badgeInitials || initials(v.name),primary:v.badgePrimary,secondary:v.badgeSecondary},
      kits:Object.fromEntries(Object.keys(labels).map(key => [key,{shirt:v[key+'Shirt'],trim:v[key+'Trim'],shorts:v[key+'Shorts'],pattern:v[key+'Pattern']}]))};
  }
  function distance(a,b) {
    const rgb = v => [1,3,5].map(i=>parseInt(v.slice(i,i+2),16));
    return Math.hypot(...rgb(a).map((n,i)=>n-rgb(b)[i]));
  }
  function kit(club, key = 'home') {
    const saved = club?.identity?.kits?.[key];
    if (!saved || !Object.hasOwn(labels,key)) return null;
    const shirt = colour(saved.shirt, defaults[key+'Shirt']), trim = colour(saved.trim, defaults[key+'Trim']), shorts = colour(saved.shorts, defaults[key+'Shorts']);
    const number = (0.2126*parseInt(shirt.slice(1,3),16) + 0.7152*parseInt(shirt.slice(3,5),16) + 0.0722*parseInt(shirt.slice(5,7),16)) > 155 ? '#16121a' : '#fff7eb';
    return {shirt, trim, shorts, socks:shorts, collar:trim, number, pattern:option(saved.pattern,strips,'solid')};
  }
  function matchKit(club, home, opponent) {
    const order = home ? ['home','away','third'] : ['away','third','home'];
    const kits = order.map(key => kit(club,key)).filter(Boolean);
    if (!kits.length) return null;
    if (!hex(opponent)) return kits[0];
    return kits.find(k => distance(k.shirt,opponent) >= 105) || kits.sort((a,b) => distance(b.shirt,opponent)-distance(a.shirt,opponent))[0];
  }
  function stripArt(k, label) {
    const pattern = {solid:'', stripes:'M23 14h4v30h-4zm7 0h4v30h-4zm7 0h4v30h-4z', hoops:'M20 18h24v5H20zm0 10h24v5H20zm0 10h24v5H20z', sash:'m20 15 24 19v7L20 22Z', halves:'M32 14h12v30H32Z'};
    const path = pattern[k.pattern] || '';
    return `<svg class="founder-strip-art" viewBox="0 0 64 86" role="img" aria-label="${esc(label)} strip">
      <path d="M23 6h18l13 8-6 11-4-3v23H20V22l-4 3-6-11Z" fill="${k.shirt}" stroke="#100b15" stroke-width="1.5"/>
      ${path ? `<path d="${path}" fill="${k.trim}"/>` : ''}<path d="M25 7q7 8 14 0M12 16l5 7m35-7-5 7" fill="none" stroke="${k.trim}" stroke-width="2"/>
      <path d="M20 49h24l4 20H35l-3-8-3 8H16Z" fill="${k.shorts}" stroke="#100b15" stroke-width="1.5"/>
      <path d="M20 73h9v9h-9zm15 0h9v9h-9z" fill="${k.socks}"/><path d="M20 74h9m6 0h9" stroke="${k.trim}" stroke-width="2"/>
    </svg>`;
  }
  function stripPreview(s, v, key) {
    const k = kit({identity:identity(s,v)},key);
    return k ? stripArt(k,labels[key]) : '';
  }
  function collection(club) {
    return `<div class="founder-strips">${Object.entries(labels).map(([key,label]) => {
      const k = kit(club,key);
      return k ? `<figure>${stripArt(k,label)}<figcaption>${label}</figcaption></figure>` : '';
    }).join('')}</div>`;
  }
  function preview(s, v = {}, filed) {
    const id = filed?.identity || identity(s,v), name = text(filed?.name ?? v.name,48) || 'Your new club', nick = text(filed?.nick ?? v.nick,32);
    return `<div class="founder-preview-brand">${C.svg(name,{...C.clubOptions({identity:id}),scope:'founding-preview'})}<div><p class="founder-kicker">${filed?'Filed club identity':'Club identity preview'}</p><h3>${esc(name)}</h3><p>${esc([nick,id.town,s.profile.nation].filter(Boolean).join(' · '))}</p><p>${esc(id.ground)}</p></div></div>${collection({identity:id})}`;
  }
  function form(s, canFile, status) {
    const v = values(s,s.faWorksheet);
    const selects = (name, label, choices) => `<label>${esc(label)}<select name="${name}">${Object.entries(choices).map(([id,label])=>`<option value="${esc(id)}"${id === v[name] ? ' selected' : ''}>${esc(label)}</option>`).join('')}</select></label>`;
    const picker = (name,label) => `<label>${label}<input type="color" name="${name}" value="${esc(v[name])}"></label>`;
    const input = (name,label,max,hint='') => `<label>${esc(label)}<input name="${name}" maxlength="${max}" value="${esc(v[name])}"${hint ? ` placeholder="${esc(hint)}"` : ''}></label>`;
    return `<form id="${canFile?'faForm':'founderDesign'}" class="founder-studio" data-founder-studio novalidate>
      <input type="hidden" name="studio" value="1">
      <header class="founder-studio-head"><small class="founder-kicker">Founders’ workshop</small><h3>Create your club</h3><p>Give your club an identity before filing. You can work on the design even when applications are closed.</p></header>
      <div class="founder-studio-grid"><div class="founder-controls">
        <fieldset><legend>1 · Club and home ground</legend><div class="founder-fields">
          ${input('name','Club name',48,'e.g. Harbour Athletic')}${input('nick','Nickname',32,'e.g. The Dockers')}
          ${towns(s).length ? selects('town','Home town',Object.fromEntries(towns(s).map(t=>[t,t]))) : '<input type="hidden" name="town" value="">'}${input('ground','Home-ground name',48,'Defaults to your club name + Ground')}
        </div><p class="founder-help">This names your proposed home venue. It doesn’t buy or lease a stadium.</p></fieldset>
        <fieldset><legend>2 · Crest builder</legend><div class="founder-fields">
          ${selects('badgeShape','Crest shape',shapes)}${selects('badgePattern','Crest background',backgrounds)}${selects('badgeMark','Crest symbol',marks)}${input('badgeInitials','Crest initials',2,'Automatic from name')}${picker('badgePrimary','Crest primary colour')}${picker('badgeSecondary','Crest secondary colour')}
        </div></fieldset>
      </div><aside class="founder-preview" aria-label="Live club preview" data-founder-preview>${preview(s,v)}</aside></div>
      <fieldset><legend>3 · Playing strips</legend><div class="founder-kit-fields">${Object.entries(labels).map(([key,label]) => `<div class="founder-kit-controls"><h4>${label} strip</h4><div class="founder-kit-edit"><div class="founder-fields">
        ${selects(key+'Pattern',label+' pattern',strips)}${picker(key+'Shirt',label+' shirt colour')}${picker(key+'Trim',label+' trim colour')}${picker(key+'Shorts',label+' shorts &amp; socks')}
      </div><div data-founder-strip="${key}">${stripPreview(s,v,key)}</div></div></div>`).join('')}</div><p class="founder-help">Home and away shirts need to look different. The third strip gives you another option when colours clash.</p></fieldset>
      <footer class="founder-actions"><p id="faStatus" role="status" tabindex="-1">${esc(status)}</p><div><button type="submit" class="cc-btn" data-save-founder>Save club design</button>${canFile?'<button type="submit" class="cc-btn" data-file-founder aria-describedby="faStatus">Submit founding application</button>':''}</div></footer>
    </form>`;
  }
  const api = {values,valid,identity,kit,matchKit,form,preview,stripPreview,collection};
  g.TLFounderStudio = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
