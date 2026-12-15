/* Every person the game draws without a photograph gets a face from here.

   The module is split in two on purpose.

   `spec(key, hints)` turns an identity into a plain, JSON-safe description of a head: skull, jaw,
   cheekbones, forehead, eyes, brows, nose, lips, ears, skin, hair, beard, age and two small
   asymmetries. It has no SVG in it. This is the part that must survive a 3D upgrade: a WebGL
   renderer would read exactly the same object.

   `head(key, hints)` renders that spec with the current renderer (`render.svg`) and caches the
   result. Screens only ever call `head()`, so swapping in a `render.gl` later touches this file and
   nothing else.

   Identity is the key, never the name. The same key draws the same person forever: across screens,
   across sessions, across save and load, because nothing is stored - the drawing is derived. */
(function(g){'use strict';
const D=g.TLData||require('./data');

const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash=seed=>D.seedFor(String(seed));
const rngOf=seed=>D.mulberry32(hash(seed));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------------------------------------------------------------------------
   Populations. A face comes from somewhere: skin range, hair texture, nose and
   eye tendencies. The nation decides the likely heritage; the seed decides the
   person, with a quarter of the world drawn from somewhere else, the way a
   dressing room actually looks.
   --------------------------------------------------------------------------- */
const HERITAGE={
 African:{skins:['#4b2a1c','#5c3421','#6d4028','#7d4b2e','#8c5636','#9c6240','#ab7048','#b87c52'],
  under:['#7a3b22','#8f4a2c','#a35c34'],hair:['#15100e','#1d1614','#241a15','#2b1f1b'],
  nose:{bridge:[0.9,1.15],width:[1.0,1.3],tip:[0.9,1.25],nostril:[1.0,1.35]},eye:{tilt:[-.10,.06],fold:[0,.22]},lip:[1.05,1.3],hairTexture:['curls','afro','braids','shaved','crop','wrap'],beardChance:.9},
 European:{skins:['#f2cfb6','#ecc3a4','#e3b393','#d9a583','#cd9874','#c08b68','#b07f5f'],
  under:['#e6a98d','#d99c80','#c78b74'],hair:['#2b211c','#3a2a22','#4b3327','#5a3a26','#6b4a2f','#8a6440','#a9825a','#c9a878','#b8875a','#8d6a4a'],
  nose:{bridge:[.85,1.1],width:[.9,1.15],tip:[.85,1.2],nostril:[.9,1.2]},eye:{tilt:[-.06,.10],fold:[0,.08]},lip:[.9,1.1],hairTexture:['crop','side','curls','long','bob','bun','ponytail','shaved','bald','braids'],beardChance:.75},
 EastAsian:{skins:['#f3d6ba','#eecbaa','#e7c09a','#dfb48c','#d6a87f','#cb9a72'],
  under:['#e8b59a','#d9a68b','#c9967c'],hair:['#141010','#1b1616','#241c1a','#2d2320'],
  nose:{bridge:[.7,.95],width:[.85,1.05],tip:[.8,1.0],nostril:[.75,1.0]},eye:{tilt:[.02,.16],fold:[.55,.95]},lip:[.85,1.05],hairTexture:['crop','side','bob','long','bun','shaved','ponytail'],beardChance:.35},
 SouthAsian:{skins:['#c68f63','#bd855c','#b07952','#a26c48','#94603f','#875636'],
  under:['#b06a45','#9d5c3a','#8a5032'],hair:['#120e0d','#1a1413','#231a17','#2c211c'],
  nose:{bridge:[.95,1.2],width:[1.0,1.25],tip:[1.0,1.3],nostril:[1.05,1.35]},eye:{tilt:[-.04,.10],fold:[.2,.55]},lip:[1.0,1.2],hairTexture:['crop','side','curls','braids','bun','shaved','long'],beardChance:.85},
 MiddleEastern:{skins:['#e0b28a','#d6a67d','#c99a70','#bb8c64','#ac7f58','#9d724d'],
  under:['#c98a63','#b87a55','#a66b49'],hair:['#1a1412','#221a17','#2b211c','#34281f','#3f3025'],
  nose:{bridge:[1.0,1.3],width:[.95,1.2],tip:[.95,1.2],nostril:[1.0,1.25]},eye:{tilt:[-.08,.08],fold:[.15,.45]},lip:[1.0,1.2],hairTexture:['crop','side','curls','shaved','bald','long','braids'],beardChance:.9},
 Latin:{skins:['#e8bd9c','#dfb191','#d4a382','#c79573','#b88764','#a87957','#966a4a'],
  under:['#d79b7c','#c68a6c','#b57a5e'],hair:['#1c1411','#251a15','#2f2118','#3b2a1d','#4a3524','#5c432b'],
  nose:{bridge:[.9,1.15],width:[.95,1.2],tip:[.9,1.2],nostril:[.95,1.25]},eye:{tilt:[-.08,.08],fold:[.05,.3]},lip:[1.0,1.2],hairTexture:['crop','side','curls','long','bob','bun','ponytail','shaved','afro','braids'],beardChance:.8}
};
const MIX=Object.keys(HERITAGE);
const NATION_HERITAGE={England:'European',France:'European',Spain:'European',Portugal:'European',Italy:'European',Germany:'European',Netherlands:'European',Poland:'European',
 'United States':'Latin',Mexico:'Latin',Colombia:'Latin',Brazil:'Latin',Argentina:'Latin',
 Ghana:'African',Nigeria:'African',Kenya:'African',Japan:'EastAsian',Turkey:'MiddleEastern',Egypt:'MiddleEastern','Saudi Arabia':'MiddleEastern'};
const CROSSOVER={African:9,EastAsian:9,SouthAsian:10,MiddleEastern:8,European:14,Latin:8};
const heritageOf=(nation,seedIdx)=>{
 const base=NATION_HERITAGE[nation]||'European';
 /* a population is not one colour: a minority reads as having roots somewhere else */
 if(seedIdx%100<(CROSSOVER[base]??10))return MIX[Math.floor(seedIdx/100)%MIX.length];
 return base;
};

/* ---------------------------------------------------------------------------
   Names. Kept from the first version, one field per hash so siblings differ.
   --------------------------------------------------------------------------- */
const GROUPS={
 English:{f:['Ama','Nia','Grace','Ella','Ruth','Sarah','Chloe','Hannah','Ada','Naomi','Beatrice','Joyce'],m:['Kofi','James','Daniel','Leo','Michael','Samuel','Noah','Isaac','Thomas','Peter','Elijah','Caleb'],last:['Mensah','Owusu','Bell','Hughes','Bennett','Clarke','Reid','Palmer','Boateng','Whitfield']},
 French:{f:['Camille','Élodie','Manon','Chloé','Aïcha','Sarah','Léa','Inès'],m:['Julien','Antoine','Romain','Karim','Théo','Bastien','Hugo','Yann'],last:['Moreau','Girard','Lefèvre','Dubois','Traoré','Rousseau','Marchand','Diallo']},
 Spanish:{f:['Lucía','Marta','Elena','Paula','Carmen','Inés','Rocío','Alba'],m:['Javier','Diego','Álvaro','Sergio','Mateo','Iker','Pablo','Andrés'],last:['Varela','Iglesias','Serrano','Cabrera','Núñez','Delgado','Rivas','Fuentes']},
 Portuguese:{f:['Beatriz','Inês','Mariana','Sofia','Rita','Ana','Joana','Carla'],m:['João','Rafael','Tiago','Bruno','Miguel','André','Paulo','Vítor'],last:['Silva','Costa','Mendes','Ferreira','Almeida','Rocha','Pinto','Cardoso']},
 German:{f:['Lena','Hanna','Marie','Sophie','Katharina','Julia','Leonie','Anke'],m:['Jonas','Lukas','Felix','Maximilian','Tobias','Nils','Moritz','Sebastian'],last:['Keller','Brandt','Neumann','Vogel','Hartmann','Wagner','Krüger','Lorenz']},
 Italian:{f:['Giulia','Chiara','Sofia','Francesca','Marta','Elena','Sara','Alessia'],m:['Marco','Luca','Matteo','Andrea','Davide','Stefano','Giorgio','Enrico'],last:['Neri','Conti','Rizzo','Marino','Greco','Fabbri','Moretti','Sartori']},
 Dutch:{f:['Sanne','Fleur','Lotte','Anouk','Eva','Marieke','Nina','Iris'],m:['Daan','Bram','Sven','Thijs','Joost','Ruben','Koen','Wouter'],last:['de Boer','van Dijk','Janssen','Bakker','Visser','Smit','Mulder','de Wit']},
 Polish:{f:['Anna','Katarzyna','Marta','Zofia','Agnieszka','Ewa','Magda','Ola'],m:['Piotr','Jakub','Tomasz','Michał','Krzysztof','Adam','Bartek','Marek'],last:['Nowak','Kowalski','Wójcik','Lewandowska','Zieliński','Szymańska','Kaczmarek','Mazur']},
 Turkish:{f:['Elif','Zeynep','Merve','Ayşe','Selin','Buse','Defne','Ceren'],m:['Mert','Emre','Burak','Kerem','Cem','Ozan','Tolga','Arda'],last:['Yılmaz','Demir','Kaya','Şahin','Aydın','Çelik','Koç','Arslan']},
 Japanese:{f:['Yuki','Aiko','Hana','Mei','Sakura','Nao','Rin','Emi'],m:['Haruto','Ren','Kaito','Yuto','Sota','Daiki','Kenta','Riku'],last:['Ito','Sato','Kobayashi','Nakamura','Yamada','Suzuki','Morita','Ishikawa']},
 Arabic:{f:['Nour','Salma','Yasmin','Layla','Amira','Farida','Hana','Mariam'],m:['Omar','Youssef','Karim','Tarek','Hassan','Ali','Bilal','Samir'],last:['El-Sayed','Haddad','Mansour','Farouk','Saleh','Rashid','Nassar','Khalil']},
 Swahili:{f:['Amani','Zuri','Nia','Wanjiku','Fatuma','Asha','Neema','Halima'],m:['Kiptoo','Omar','Juma','Baraka','Kendi','Mwangi','Otieno','Simba'],last:['Otieno','Wanjala','Kariuki','Mwangi','Abdalla','Odhiambo','Kamau','Njoroge']}
};
const NATIONS={England:'English','United States':'English',Ghana:'English',Nigeria:'English',Kenya:'Swahili',France:'French',Spain:'Spanish',Colombia:'Spanish',Argentina:'Spanish',Mexico:'Spanish',Brazil:'Portuguese',Portugal:'Portuguese',Italy:'Italian',Germany:'German',Netherlands:'Dutch',Poland:'Polish',Turkey:'Turkish',Japan:'Japanese','Saudi Arabia':'Arabic',Egypt:'Arabic'};
const group=nation=>GROUPS[NATIONS[nation]||'English'];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

function name(o={}){
 const set=group(o.nation),gender=o.gender==='Male'?'Male':'Female';
 const key=String(o.seed||o.name||'person');
 const list=set[gender==='Male'?'m':'f'];
 const first=list[Math.abs(hash(key+':first'))%list.length];
 const last=o.surname||set.last[Math.abs(hash(key+':last'))%set.last.length];
 return {first,last,full:`${first} ${last}`};
}
function surnameOf(full){const parts=String(full||'').trim().split(/\s+/);return parts.length>1?parts[parts.length-1]:'';}
function firstOf(full){const parts=String(full||'').trim().split(/\s+/);return parts[0]||'';}

/* Which of the two name banks a first name came from; anything unknown is decided by the name
   itself, so a person keeps the same gender everywhere without storing it. */
/* Names the club data uses that the generators above never produce: a person already in the save
   must not change gender because a shared first name is missing from a bank. */
const MORE_FEMALE='Achieng Alba Amelia Asha Dina Edie Efua Elorm Florence Ines Iona Julie Lea Manon Mara Maren Maya Nadia Nina Priya Rosalind Sofia Tess Zeynep Ama Grace Ella Ruth Sarah Naomi Beatrice Joyce June Noa Lina Sora Amara Sena Imani Arielle Simone Camille'.toLowerCase().split(' ');
const MORE_MALE='Adrian Alex Andre Antoine Ari Bastien Caleb Daniel Elliot Ellis Enzo Felipe George Hugh Isaac Ivo Jack Jan Jules Julien Kieran Kofi Kudjo Kwesi Lars Leon Luke Matt Maxime Nico Oscar Paul Robin Rory Rowan Salvatore Sam Stefan Sultan Tariq Theo Tomas Emil Luca Niko Tari Joël Ren Arden Soro Novak Bell'.toLowerCase().split(' ');
const MALE_NAMES=new Set(MORE_MALE), FEMALE_NAMES=new Set(MORE_FEMALE);
for(const k in GROUPS){GROUPS[k].m.forEach(n=>MALE_NAMES.add(n.toLowerCase()));GROUPS[k].f.forEach(n=>FEMALE_NAMES.add(n.toLowerCase()));}
function genderOf(full,name){
 const first=firstOf(full||name||'').toLowerCase();
 if(MALE_NAMES.has(first))return 'Male';
 if(FEMALE_NAMES.has(first))return 'Female';
 return Math.abs(hash('g:'+(first||'person')))%2?'Male':'Female';
}
const shift=(hex,amount)=>{
 const n=parseInt(hex.slice(1),16),r=n>>16&255,gr=n>>8&255,b=n&255;
 const mix=c=>amount>=0?Math.max(0,Math.min(255,Math.round(c+(255-c)*amount))):Math.max(0,Math.min(255,Math.round(c*(1+amount))));
 return '#'+((1<<24)+(mix(r)<<16)+(mix(gr)<<8)+mix(b)).toString(16).slice(1);
};
const lighten=(h,a)=>shift(h,Math.abs(a));
const darken=(h,a)=>shift(h,-Math.abs(a));
/* A mouth is the skin pushed toward blood red, so a dark face does not get a pasted-on pink lip. */
function mixTo(a,b,t){
 const pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16);
 const ch=(x,y)=>Math.round(x+(y-x)*t);
 const r=ch(pa>>16&255,pb>>16&255),g=ch(pa>>8&255,pb>>8&255),bl=ch(pa&255,pb&255);
 return '#'+((1<<24)+(r<<16)+(g<<8)+bl).toString(16).slice(1);
}

/* ---------------------------------------------------------------------------
   The spec. One seeded draw, then plain numbers out. Nothing here is SVG.
   --------------------------------------------------------------------------- */
function spec(key,hints={}){
 const base=String(key||hints.id||hints.name||'person');
 const seed=hints.variant?base+':'+hints.variant:base;
 const r=rngOf(seed);
 const pick=list=>list[Math.min(list.length-1,Math.floor(r()*list.length))];
 const between=(a,b)=>lerp(a,b,r());
 const gender=hints.gender==='Male'||hints.gender==='Female'?hints.gender:genderOf(hints.name||base);
 const age=clamp(Math.round(Number(hints.age)||32),3,94);
 const child=age<15;
 const heritage=hints.heritage||heritageOf(hints.nation,hash(base+'h')%1000);
 const H=HERITAGE[heritage]||HERITAGE.European;
 const skin=hints.skin||pick(H.skins);

 /* texture of the hair for this person, then the style that suits it */
 const MALE_OK=new Set(['crop','side','curls','shaved','bald','afro']);
 const FEMALE_OK=new Set(['long','bob','bun','ponytail','braids','curls','afro']);
 const allowed=H.hairTexture.filter(t=>gender==='Male'?MALE_OK.has(t):FEMALE_OK.has(t));
 const texture=child?pick(['crop','curls','braids','afro','bob','shaved']):pick(allowed.length?allowed:H.hairTexture);
 const colour0=H.hair[Math.floor(r()*H.hair.length)];
 const grey=age<30?0:clamp((age-30)/38,0,1);
 let hairColour=colour0;
 if(grey>0&&r()<grey*.9)hairColour=pick([lighten(colour0,.28),lighten(colour0,.45),lighten(colour0,.62),'#b9b2ab','#cfc9c2']);

 const beardRoll=r();
 const beardStyle=gender!=='Male'||age<18?'none':
  age<22?(beardRoll<.72?'stubble':beardRoll<.9?'moustache':'goatee'):
  beardRoll<.26?'none':beardRoll<.48?'stubble':beardRoll<.68?'beard':beardRoll<.82?'goatee':beardRoll<.92?'moustache':'chin';

 const skull={
  width: between(...(child?[.84,.93]:gender==='Male'?[.92,1.07]:[.85,.95])),
  height: between(.96,1.05),
  jaw: between(...(gender==='Male'?[.62,.88]:[.54,.72])),
  chin: between(...(gender==='Male'?[.36,.58]:[.28,.44])),
  chinLift: between(-.4,.6),
  cheek: between(.9,1.14),
  cheekLow: between(.2,.85),
  forehead: between(.92,1.06),
  crown: between(.95,1.06)
 };
 const eyes={
  spacing: between(.94,1.08),
  size: child?between(1.1,1.22):between(1.0,1.16),
  tilt: between(...H.eye.tilt),
  fold: between(...H.eye.fold),
  hood: clamp(between(-.2,.8)+(age>50?.35:0),0,1),
  iris: pick(['#3d2a1d','#4a3320','#5c4426','#2f3a2c','#3b4a55','#4c5a63','#6b4a2a','#2a2320','#4f6b4a','#6a6a5a']),
  sclera: '#faf4ee'
 };
 const brows={
  thickness: child?between(.46,.62):gender==='Male'?between(.82,1.08):between(.34,.5),
  arch: gender==='Male'?between(.12,.62):between(.45,.9),
  angle: between(-.25,.35),
  gap: between(.92,1.08)
 };
 const nose={
  bridge: between(...H.nose.bridge)*(child?.82:1),
  width: between(...H.nose.width)*(child?.85:1),
  length: between(.92,1.08),
  tip: between(...H.nose.tip),
  nostril: between(...H.nose.nostril),
  dorsal: between(.75,1.2)
 };
 const mouth={
  width: between(...(gender==='Male'?[.94,1.1]:[.88,1.04]))*(child?.9:1),
  upper: between(.78,1.2)*(H.lip[0]+H.lip[1])/2,
  lower: between(1.0,1.42)*(H.lip[0]+H.lip[1])/2,
  cupid: between(.2,.9),
  corner: between(-.25,.35)
 };
 const ears={size:between(.9,1.12),angle:between(-.2,.25),lobe:between(.5,1)};
 const asym={dx:between(-.035,.035),dy:between(-.02,.02),tilt:between(-.02,.02)};
 const marks={
  glasses: age>44?r()<.30:r()<.06,
  earring: gender==='Female'&&age>10&&r()<.5,
  freckles: heritage==='European'&&age<40&&r()<.18
 };
 const hair={style:texture,colour:hairColour,hairline:pick(['straight','straight','peak','recede','round']),recede:age>35?clamp(between(0,1)*(age-35)/30,0,.9):0,density:clamp(between(.78,1),0,1)};
 if(hair.style==='bald')hair.recede=1;
 if(hair.style==='shaved'){hair.density*=.55;hair.colour=darken(hairColour,.35);}
 if(gender==='Female'&&hair.style==='bald')hair.style='bun';
 if(child&&/bald|shaved/.test(hair.style))hair.style='crop';
 return {v:2,key:seed,gender,age,heritage,skin,skinShade:darken(skin,.2),skinLight:lighten(skin,.15),
  child,skull,eyes,brows,nose,mouth,ears,asym,marks,hair,
  beard:{style:beardStyle,density:clamp(between(.55,1),0,1),colour:shift(hairColour,-0.05)},
  bg:{hue:Math.floor(r()*360),sat:10+Math.floor(r()*11)}};
}

/* ---------------------------------------------------------------------------
   Geometry helpers. Everything is drawn from the spec; no constants that
   belong to one person leak into another.
   --------------------------------------------------------------------------- */
function outline(cx,top,chinY,hw,P){
 const hh=chinY-top, cheek=top+hh*.55, jawY=top+hh*.80;
 const jw=hw*P.jaw, cw=hw*P.chin;
 const a=clamp(P.asym.dx,-.04,.04), R=hw*(1+a), L=hw*(1-a);
 /* One contour, clockwise: down the right temple, across the chin, up the left. Mixing the two
    sides in one curve folds the path over itself and the fill cancels out in the middle. */
 return `M${cx} ${top}`+
  `C${cx+R*.58*P.forehead} ${top-1} ${cx+R*P.cheek*.99} ${top+hh*.24} ${cx+R*P.cheek} ${cheek}`+
  `C${cx+R*P.cheek} ${cheek+hh*.13} ${cx+jw} ${jawY} ${cx+cw*.92} ${chinY+hh*.08}`+
  `C${cx+cw*.5} ${chinY+hh*.05+P.chinLift} ${cx-cw*.5} ${chinY+hh*.05+P.chinLift} ${cx-cw*.92} ${chinY+hh*.08}`+
  `C${cx-jw} ${jawY} ${cx-L*P.cheek} ${cheek+hh*.13} ${cx-L*P.cheek} ${cheek}`+
  `C${cx-L*P.cheek*.99} ${top+hh*.24} ${cx-L*.58*P.forehead} ${top-1} ${cx} ${top}Z`;
}
/* Hair is a solid mass drawn behind the head plus a cap in front: the face hides the middle, so
   whatever sticks out is a smooth silhouette instead of a drawn outline that can fold on itself.
   Every `back` takes (cx, top, hw, hh, chinY) and every `extra` is drawn in front of the body. */
const mass=(cx,top,hw,hh,chinY=false,rx=7,ry=.62,drop=0)=>{
 const y0=top+hh*.42, r=hw+rx;
 if(!chinY)return `<ellipse cx="${cx}" cy="${(top+hh*.34).toFixed(1)}" rx="${r}" ry="${(hh*ry).toFixed(1)}"/>`;
 const y1=chinY+drop, ym=(y0+y1)/2, n=(v)=>Number(v).toFixed(1);
 /* a falling mass: it swells a little at the ear, then narrows and rounds off at the ends */
 return `<path d="M${n(cx-r)} ${n(y0)}C${n(cx-r-2)} ${n(top+hh*.16)} ${n(cx-r*.55)} ${n(top-hh*.1)} ${n(cx)} ${n(top-hh*.1)}`+
  `C${n(cx+r*.55)} ${n(top-hh*.1)} ${n(cx+r+2)} ${n(top+hh*.16)} ${n(cx+r)} ${n(y0)}`+
  `C${n(cx+r+1.5)} ${n(ym)} ${n(cx+r-1)} ${n(y1-8)} ${n(cx+r-5)} ${n(y1-3)}`+
  `Q${n(cx)} ${n(y1+5)} ${n(cx-r+5)} ${n(y1-3)}`+
  `C${n(cx-r+1)} ${n(y1-8)} ${n(cx-r-1.5)} ${n(ym)} ${n(cx-r)} ${n(y0)}Z"/>`;
};
const HAIR_STYLES={
 crop:{},
 side:{},
 shaved:{},
 bald:{},
 curls:{extra:(cx,top)=>`<circle cx="${cx-15}" cy="${top+6}" r="6"/><circle cx="${cx-4}" cy="${top}" r="6.6"/><circle cx="${cx+8}" cy="${top}" r="6.6"/><circle cx="${cx+17}" cy="${top+7}" r="6"/>`},
 bun:{back:(cx,top,hw,hh,chinY)=>mass(cx,top,hw,hh,chinY,5,.6,4),
  extra:(cx,top,hw,hh)=>`<circle cx="${cx}" cy="${(top-hh*.13).toFixed(1)}" r="9.4"/><path d="M${cx-6} ${(top-hh*.2).toFixed(1)}q6-3 12 0" fill="none" stroke="#000" stroke-opacity=".18" stroke-width=".9"/>`},
 long:{back:(cx,top,hw,hh,chinY)=>mass(cx,top,hw,hh,chinY,9,.68,26),
  extra:(cx,top,hw,hh,chinY)=>`<path d="M${cx-hw-4} ${top+hh*.34}C${cx-hw-7} ${chinY-4} ${cx-hw-3} ${chinY+10} ${cx-hw+2} ${chinY+18}" fill="none" stroke="#000" stroke-opacity=".1" stroke-width="7" stroke-linecap="round"/>`},
 bob:{back:(cx,top,hw,hh,chinY)=>mass(cx,top,hw,hh,chinY,8,.67,0),
  extra:(cx,top,hw,hh,chinY)=>`<path d="M${cx-hw-5} ${chinY-14}q5 6 4 12M${cx+hw+5} ${chinY-14}q-5 6-4 12" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="6" stroke-linecap="round"/>`},
 braids:{back:(cx,top,hw,hh,chinY)=>mass(cx,top,hw,hh,chinY,4,.58,0),
  extra:(cx,top,hw,hh,chinY)=>{
   const y0=top+hh*.30, y1=chinY+12, l=cx-hw+2.5, r=cx+hw-2.5, mid=(y0+y1)/2;
   const one=(x,dir)=>`<path d="M${x} ${y0}C${x+dir*2.6} ${y0+18} ${x+dir*3.8} ${y1-10} ${x+dir*2} ${y1}" fill="none" stroke-width="6" stroke-linecap="round"/>`+
    `<path d="M${x+dir*2} ${y1-12}C${x+dir*3.6} ${y1-8} ${x+dir*2.6} ${y1-3} ${x+dir*1.4} ${y1}" fill="none" stroke-width="4" stroke-linecap="round"/>`+
    `<path d="M${x+dir*3.2-1.8} ${mid-6}q1.8 2.6 3.6 0M${x+dir*3.4-1.8} ${mid+8}q1.8 2.6 3.6 0" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1.4"/>`+
    `<path d="M${x+dir*2.4-1.6} ${y1-2}q1.6 3 3.2 0" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="2.2"/>`;
   return one(l,-1)+one(r,1);}},
 ponytail:{back:(cx,top,hw,hh)=>mass(cx,top,hw,hh,false,4,.6),
  extra:(cx,top,hw,hh)=>{
   const x=cx+hw+3, y=top+hh*.2;
   return `<path d="M${x} ${y}c9 8 12 24 7 42" fill="none" stroke-width="9" stroke-linecap="round"/>`+
    `<circle cx="${(x+1).toFixed(1)}" cy="${(y+3).toFixed(1)}" r="3.4" fill="#000" fill-opacity=".18"/>`;
  }},
 afro:{back:(cx,top,hw,hh)=>mass(cx,top,hw,hh,false,14,.6)},
 wrap:{}
};
/* a braid or a ponytail is a stroke, not a fill: give its group a hair-coloured stroke */
const HAIR_STROKE=new Set(['braids','ponytail']);

const CLOTH=['#2f4a63','#3d5a4a','#5a3b46','#44405e','#5e4a33','#2e4640','#4c4a4a','#6a3a3a','#3b4b66','#4a5a3a'];

/* ---------------------------------------------------------------------------
   The SVG renderer. Reads the spec, writes one <svg>.
   --------------------------------------------------------------------------- */
function renderSvg(S){
 const o=S, P=o.skull;
 const cx=60, child=o.child;
 const halfW=(child?22.5:o.gender==='Male'?25.4:24.4)*P.width;
 const top=(child?31:o.age<19?27:24)+(1-P.crown)*3;
 const chinY=(child?86:89.5)*P.height;
 const hh=chinY-top;
 const eyeY=top+hh*.475;
 const eyeDx=(child?9.4:10.1)*o.eyes.spacing;
 const browY=eyeY-(child?5.4:6.1)-o.brows.thickness*.7;
 const mouthY=chinY-hh*.25;
 const hw=halfW*1.02;
 const skin=o.skin, dark=o.skinShade, light=o.skinLight;
 const face=outline(cx,top,chinY,halfW,{...P,asym:o.asym});
 const uid=Math.abs(hash(o.key))%99991;
 const faceClip=`<clipPath id="fc${uid}"><path d="${face}"/></clipPath>`;
 const defs=`<linearGradient id="bg${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${o.bg.hue} ${o.bg.sat}% 27%)"/><stop offset="1" stop-color="hsl(${o.bg.hue} ${o.bg.sat}% 14%)"/></linearGradient>`;
 const bg=`<rect width="120" height="140" fill="url(#bg${uid})"/><circle cx="90" cy="26" r="30" fill="#fff" opacity=".05"/>`;

 const cloth=CLOTH[Math.abs(hash(o.key+':cloth'))%CLOTH.length];
 const body=`<path d="M2 140C4 122 22 108 44 103.5L76 103.5C98 108 116 122 118 140Z" fill="${cloth}"/>`+
  `<path d="M44 103.5C50 111 54 115 60 115C66 115 70 111 76 103.5C70 120 66 126 60 126C54 126 50 120 44 103.5Z" fill="${darken(cloth,.3)}"/>`+
  `<path d="M52 106.5C54 114 56 118.5 60 120.5C64 118.5 66 114 68 106.5" fill="none" stroke="${lighten(cloth,.14)}" stroke-width="1.1" opacity=".35"/>`;
 /* the neck is a lit cylinder: lit on the left, in the jaw's shadow at the top */
 const neck=`<path d="M${cx-8.6} ${chinY-14}h17.2v16.5c0 6.6-17.2 6.6-17.2 0z" fill="${skin}"/>`+
  `<path d="M${cx-8.6} ${chinY-14}h${o.asym.dx>.1?17.2:8.6}v16.5c0 6.6-8.6 6.6-8.6 0z" fill="${light}" opacity=".35"/>`+
  `<path d="M${cx-8.6} ${chinY-14}h17.2v9.6c-5.6 3.4-11.6 3.4-17.2 0Z" fill="${darken(skin,.34)}" opacity=".55"/>`+
  `<path d="M${cx-8.6} ${chinY-14}h-1.2v17c0 4 3 6.6 9.8 7.2v-1.6c-6 -.8-8.6-3-8.6-6.6z" fill="${dark}" opacity=".2"/>`+
  (o.age>44?`<path d="M${cx-5} ${chinY+2}q5 3.4 10 0" fill="none" stroke="${dark}" stroke-width="1" opacity=".26"/>`:'');

 const earS=o.ears.size, earLift=o.ears.angle*3;
 const earX=halfW-.6, earY=eyeY+2.6;
 const ears=`<g fill="${skin}" stroke="${darken(skin,.26)}" stroke-width=".9" opacity=".98"><ellipse cx="${cx-earX}" cy="${earY+earLift}" rx="${2.9*earS}" ry="${4.3*earS}"/><ellipse cx="${cx+earX}" cy="${earY-earLift}" rx="${2.9*earS}" ry="${4.3*earS}"/></g>`+
  `<g fill="none" stroke="${darken(skin,.3)}" stroke-width=".85" opacity=".45"><path d="M${cx-earX-1} ${earY-1.6+earLift}q-1.4 2.4 0 4.2m${earX*2+2} 0q1.4-1.8 0-4.2"/></g>`;

 /* ---- head, with the light coming from the upper left ---- */
 const cheekX=halfW*P.cheek*.60, cheekY=eyeY+hh*.13;
 const jawShadow=`<path d="M${cx-halfW*.9} ${eyeY+hh*.26}C${cx-halfW*.78} ${chinY-hh*.14} ${cx-halfW*.44} ${chinY-hh*.02} ${cx-halfW*.26} ${chinY-hh*.02}" fill="none" stroke="${darken(skin,.22)}" stroke-width="3.8" opacity=".17" stroke-linecap="round"/>`+
  `<path d="M${cx+halfW*.9} ${eyeY+hh*.26}C${cx+halfW*.78} ${chinY-hh*.14} ${cx+halfW*.44} ${chinY-hh*.02} ${cx+halfW*.26} ${chinY-hh*.02}" fill="none" stroke="${darken(skin,.22)}" stroke-width="3.8" opacity=".2" stroke-linecap="round"/>`;
 const head=`<path d="${face}" fill="${skin}"/>`+
  `<path d="${face}" fill="none" stroke="${darken(skin,.22)}" stroke-width=".9" opacity=".45"/>`+
  /* temple shade, cheekbone light, hollow under it, jaw shade, chin light */
  `<path d="M${cx-halfW*.92} ${top+6}C${cx-halfW*.99} ${top+hh*.24} ${cx-halfW*.9} ${top+hh*.36} ${cx-halfW*.72} ${top+hh*.42}" fill="none" stroke="${dark}" stroke-width="3.6" opacity=".13"/>`+
  `<path d="M${cx+halfW*.92} ${top+6}C${cx+halfW*.99} ${top+hh*.24} ${cx+halfW*.9} ${top+hh*.36} ${cx+halfW*.72} ${top+hh*.42}" fill="none" stroke="${dark}" stroke-width="3.6" opacity=".17"/>`+
  `<ellipse cx="${cx-cheekX}" cy="${cheekY-1}" rx="${7.2+2*P.cheek}" ry="4.4" fill="${light}" opacity=".22"/>`+
  `<ellipse cx="${cx+cheekX}" cy="${cheekY-1}" rx="${6.4+2*P.cheek}" ry="4.1" fill="${light}" opacity=".14"/>`+
  `<ellipse cx="${cx-cheekX*.92}" cy="${cheekY+hh*.11}" rx="5.6" ry="4" fill="${darken(skin,.12)}" opacity="${.10+.14*P.cheekLow}"/>`+
  `<ellipse cx="${cx+cheekX*.92}" cy="${cheekY+hh*.11}" rx="5.2" ry="3.6" fill="${darken(skin,.12)}" opacity="${.08+.12*P.cheekLow}"/>`+
  `<ellipse cx="${cx-halfW*.52}" cy="${cheekY+2}" rx="${4.6+1.6*P.cheek}" ry="3.2" fill="${mixTo(skin,'#c2604f',.55)}" opacity=".16"/>`+
  `<ellipse cx="${cx+halfW*.52}" cy="${cheekY+2}" rx="${4.2+1.4*P.cheek}" ry="3" fill="${mixTo(skin,'#c2604f',.55)}" opacity=".12"/>`+
  `<ellipse cx="${cx-halfW*.2}" cy="${top+hh*.11}" rx="${halfW*.42}" ry="${hh*.11}" fill="${light}" opacity=".1"/>`+
  jawShadow;

 /* ---- age ---- */
 const lines=[];
 if(o.age>32){const a=clamp((o.age-32)/42,0,.8);
  lines.push(`<path d="M${cx-10.5} ${top+13}q10.5-3.6 21 0M${cx-9} ${top+17.4}q9-3.2 18 0" fill="none" stroke="${dark}" stroke-width="1" opacity="${.18*a}" stroke-linecap="round"/>`);}
 if(o.age>38){const a=clamp((o.age-38)/36,0,.8);
  lines.push(`<path d="M${cx-eyeDx-5.6} ${eyeY+2.2}q-3.4 2.2-4.8 5M${cx-eyeDx-6} ${eyeY+4.4}q-2.6 1.8-3.8 4M${cx+eyeDx+5.6} ${eyeY+2.2}q3.4 2.2 4.8 5M${cx+eyeDx+6} ${eyeY+4.4}q2.6 1.8 3.8 4" fill="none" stroke="${dark}" stroke-width=".85" opacity="${.18*a}" stroke-linecap="round"/>`);}
 if(o.age>34){const a=clamp((o.age-34)/38,0,.7);
  lines.push(`<path d="M${cx-halfW*.4} ${mouthY-2.6}q-2.6 4.6-.4 8.8M${cx+halfW*.4} ${mouthY-2.6}q2.6 4.6.4 8.8" fill="none" stroke="${dark}" stroke-width="1" opacity="${.2*a}" stroke-linecap="round"/>`);}
 if(o.age>50){const a=clamp((o.age-50)/32,0,.55);
  lines.push(`<path d="M${cx-6.4} ${chinY-5.6}q6.4 2.6 12.8 0" fill="none" stroke="${dark}" stroke-width="1.1" opacity="${.16*a}"/>`+
   `<path d="M${cx-halfW*.72} ${eyeY+hh*.24}q-1.4 6 .6 10M${cx+halfW*.72} ${eyeY+hh*.24}q1.4 6-.6 10" fill="none" stroke="${dark}" stroke-width="1.2" opacity="${.12*a}"/>`);}
 const ageLines=lines.join('');

 /* ---- hair: a cap whose lower edge is the hairline, then the style on top ---- */
 const hairColour=o.hair.colour, style=HAIR_STYLES[o.hair.style]||HAIR_STYLES.crop;
 const yT=eyeY-hh*.30;
 const yF=top+hh*.15-o.hair.recede*hh*.12;
 const capEdge=()=>{
  const l=cx-hw, r=cx+hw;
  const head_=`M${l} ${yT+3}C${l} ${top-16} ${r} ${top-16} ${r} ${yT+3}`;
  const line=o.hair.hairline;
  if(line==='peak')return head_+`C${cx+hw*.54} ${yF+4} ${cx+4} ${yF-2} ${cx} ${yF+7}C${cx-4} ${yF-2} ${cx-hw*.54} ${yF+4} ${l} ${yT+3}Z`;
  if(line==='recede'||o.hair.recede>.4)return head_+`C${cx+hw*.78} ${yF-6} ${cx+9} ${yF+7} ${cx} ${yF+6}C${cx-9} ${yF+7} ${cx-hw*.78} ${yF-6} ${l} ${yT+3}Z`;
  if(line==='round')return head_+`C${cx+hw*.6} ${yF+1} ${cx-hw*.6} ${yF+1} ${l} ${yT+3}Z`;
  return head_+`C${cx+hw*.56} ${yF+6} ${cx-hw*.56} ${yF+6} ${l} ${yT+3}Z`;
 };
 const capOpacity=.84+.16*o.hair.density;
 let front='';
 if(o.hair.style==='wrap'){
  front=`<path d="M${cx-hw} ${browY+2}C${cx-hw-4} ${top-2} ${cx-20} ${top-14} ${cx} ${top-14}C${cx+20} ${top-14} ${cx+hw+4} ${top-2} ${cx+hw} ${browY+2}C${cx+hw-4} ${top+8} ${cx+14} ${top+2} ${cx} ${top+3}C${cx-14} ${top+2} ${cx-hw+4} ${top+8} ${cx-hw} ${browY+2}Z" fill="${lighten(cloth,.34)}"/>`+
   `<path d="M${cx-hw} ${browY+2}C${cx-hw-4} ${top-2} ${cx-20} ${top-14} ${cx} ${top-14}C${cx+20} ${top-14} ${cx+hw+4} ${top-2} ${cx+hw} ${browY+2}" fill="none" stroke="${darken(cloth,.26)}" stroke-width="1.6" opacity=".55"/>`;
 } else if(o.hair.style==='bald'){
  front=`<path d="M${cx-hw*.94} ${eyeY+2}C${cx-hw*1} ${top+hh*.1} ${cx-hw*.7} ${top+2} ${cx} ${top+2}C${cx+hw*.7} ${top+2} ${cx+hw*1} ${top+hh*.1} ${cx+hw*.94} ${eyeY+2}C${cx+hw*.86} ${top+hh*.16} ${cx+hw*.4} ${top+hh*.06} ${cx} ${top+hh*.06}C${cx-hw*.4} ${top+hh*.06} ${cx-hw*.86} ${top+hh*.16} ${cx-hw*.94} ${eyeY+2}Z" fill="${hairColour}" opacity="${.16+.24*o.hair.density}"/>`;
 } else {
  front=`<path d="${capEdge()}" fill="${hairColour}" opacity="${capOpacity.toFixed(2)}"/>`;
  /* a swept fringe for the side style, a short one for the crop, none for a receding line */
  if(o.hair.style==='side')front+=`<path d="M${cx-hw*.98} ${yF+4}C${cx-hw*.3} ${yF-8} ${cx+hw*.42} ${yF-2} ${cx+hw*.72} ${yT-4}C${cx+hw*.4} ${yF+6} ${cx-hw*.1} ${yF+8} ${cx-hw*.98} ${yF+4}Z" fill="${hairColour}" opacity=".96"/>`;
  if(o.hair.style==='curls'||o.hair.style==='afro')front+=`<g fill="${hairColour}">${[[-.78,-1,6],[-.5,-6,6.4],[-.2,-8,6.6],[.12,-8,6.4],[.44,-6,6.2],[.74,1,5.8]].map(([t,dy,r])=>`<circle cx="${cx+hw*t}" cy="${yF+dy+r*.55}" r="${r}"/>`).join('')}</g>`;
  if(style.extra&&o.hair.style!=='wrap')front+=`<g fill="${HAIR_STROKE.has(o.hair.style)?'none':hairColour}" stroke="${hairColour}">${style.extra(cx,top,hw,hh,chinY)}</g>`;
 }
 const back=o.hair.style==='wrap'||typeof style.back!=='function'?'':`<g fill="${hairColour}">${style.back(cx,top,hw,hh,chinY)}</g>`;
 /* sideburns tie the hair to the jaw */
 const burns=o.hair.style==='bald'||o.hair.style==='wrap'||child?'':`<path d="M${cx-halfW-1} ${eyeY-6}c-1.6 4-1.4 8 .4 11h3.4c-1.8-3-2.4-7-1.8-11zm${halfW*2+2} 0c1.6 4 1.4 8-.4 11h-3.4c1.8-3 2.4-7 1.8-11z" fill="${hairColour}" opacity="${.6+.3*o.hair.density}"/>`;

 /* ---- brows ---- */
 const browW=o.brows.thickness;
 const brow=side=>{
  const x=cx+side*eyeDx*o.brows.gap;
  const inner=x-side*6.4, outer=x+side*6.6, lift=-o.brows.arch*2.4, tilt=o.brows.angle*2.2*(side>0?1:-1);
  return `<path d="M${inner} ${browY+1.2+tilt}q${side*5.4} ${-3.8-lift} ${side*12.2} ${-1+tilt*.5}" fill="none" stroke="${hairColour}" stroke-width="${(child?1.8:browW*2.05).toFixed(2)}" stroke-linecap="round" opacity="${o.gender==='Female'?.78:.9}"/>`;
 };
 const brows=brow(-1)+brow(1);

 /* ---- eyes ---- */
 const eye=side=>{
  const x=cx+side*eyeDx, y=eyeY+(side>0?o.asym.dy*3:-o.asym.dy*3);
  const w=(child?6:6.8)*o.eyes.size, hgt=(child?4.5:4.35)*o.eyes.size;
  const tilt=o.eyes.tilt*(side>0?1:-1);
  const inner=x-side*w, outer=x+side*w;
  const lidTop=`M${inner} ${y+tilt*w*.55}Q${x} ${y-hgt*1.42} ${outer} ${y-tilt*w*.55}`;
  const lidBottom=`M${outer} ${y-tilt*w*.55}Q${x} ${y+hgt*1.02} ${inner} ${y+tilt*w*.55}Z`;
  const irisR=(child?3.15:3.1)*o.eyes.size;
  const iris=`<circle cx="${x+side*.35}" cy="${y+.15}" r="${irisR}" fill="${o.eyes.iris}"/><circle cx="${x+side*.35}" cy="${y+.15}" r="${irisR*.5}" fill="#161210"/><circle cx="${x-1.1}" cy="${y-1.1}" r="${.85}" fill="#fff" opacity=".85"/>`;
  const fold=o.eyes.fold>.12?`<path d="M${inner} ${y+tilt*w*.5}q${side*w*.5} ${-hgt*.5*o.eyes.fold} ${side*w*.95} ${-hgt*.1*o.eyes.fold}" fill="none" stroke="${dark}" stroke-width="1" opacity="${.16+.24*o.eyes.fold}" stroke-linecap="round"/>`:'';
  const hood=o.eyes.hood>.25?`<path d="M${inner+side*1.2} ${y-hgt*.5}q${side*w*.85} ${-1.6*o.eyes.hood} ${side*w*1.7} ${.2}" fill="none" stroke="${dark}" stroke-width=".9" opacity="${.18+.24*o.eyes.hood}" stroke-linecap="round"/>`:'';
  const lower=o.age>36?`<path d="M${inner+side*1.4} ${y+hgt*.6}q${side*w*.8} ${hgt*.32} ${side*w*1.5} ${-hgt*.06}" fill="none" stroke="${dark}" stroke-width=".85" opacity=".28" stroke-linecap="round"/>`:'';
  return `<path d="${lidTop}${lidBottom}" fill="${o.eyes.sclera}"/>${iris}`+
   `<path d="${lidTop}" fill="none" stroke="#241c19" stroke-width="1.4" stroke-linecap="round" opacity=".9"/>`+
   (o.gender==='Female'&&o.age>16?`<path d="${lidTop}" fill="none" stroke="#241c19" stroke-width="1" opacity=".32" stroke-linecap="round" transform="translate(0 -1.4)"/>`:'')+
   fold+hood+lower;
 };
 const eyes=eye(-1)+eye(1);

 /* ---- nose ---- */
 const nw=o.nose.width*1.9, nl=o.nose.length*(hh*.115), tipY=eyeY+nl+2.6;
 const bridgeW=(1.5+o.nose.bridge*.9).toFixed(2);
 const nose=`<path d="M${cx-1} ${eyeY+1.6}q${-o.nose.bridge*1.7} ${nl*.52} ${-1.4} ${nl*1.02}" fill="none" stroke="${dark}" stroke-width="${(+bridgeW*.6).toFixed(2)}" stroke-linecap="round" opacity=".34"/>`+
  `<path d="M${cx+1.1} ${eyeY+2}q${o.nose.bridge*1.5} ${nl*.5} ${1.2} ${nl*.98}" fill="none" stroke="${dark}" stroke-width="${(+bridgeW*.7).toFixed(2)}" stroke-linecap="round" opacity=".26"/>`+
  `<path d="M${cx-.4} ${eyeY+2.4}q${o.nose.bridge*.7} ${nl*.5} .8 ${nl*.96}" fill="none" stroke="${light}" stroke-width="1.3" stroke-linecap="round" opacity=".3"/>`+
  `<path d="M${cx-nw*1.04} ${tipY+.5}q${nw*.5} ${-2.6*o.nose.dorsal} ${nw*1.04} ${-1.5}q${nw*.54} ${-1.1} ${nw*1.04} ${1.5}" fill="${darken(skin,.16)}" opacity=".35"/>`+
  `<path d="M${cx-nw*1.04} ${tipY+.5}q${nw*.5} ${-2.6*o.nose.dorsal} ${nw*1.04} ${-1.5}q${nw*.54} ${-1.1} ${nw*1.04} ${1.5}" fill="none" stroke="${dark}" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>`+
  `<path d="M${cx-nw*1.02} ${tipY+1.2}q-${1.7*o.nose.nostril} -2.4 .4 -3.8M${cx+nw*1.02} ${tipY+1.2}q${1.7*o.nose.nostril} -2.4 -.4 -3.8" fill="none" stroke="${dark}" stroke-width="1.1" stroke-linecap="round" opacity=".48"/>`+
  `<ellipse cx="${cx-nw*.54}" cy="${tipY+.6}" rx="${1*o.nose.nostril}" ry="${.66}" fill="${darken(skin,.45)}" opacity=".55"/>`+
  `<ellipse cx="${cx+nw*.54}" cy="${tipY+.6}" rx="${1*o.nose.nostril}" ry="${.66}" fill="${darken(skin,.45)}" opacity=".55"/>`+
  `<ellipse cx="${cx-nw*.18}" cy="${tipY-1.7}" rx="1.8" ry="1.15" fill="${light}" opacity=".26"/>`;

 /* ---- mouth ---- */
 const mw=8.8*o.mouth.width;
 const lip=mixLip(skin);
 const lipTop=`M${cx-mw} ${mouthY+o.mouth.corner}Q${cx-mw*.42} ${mouthY-2.3*o.mouth.upper-o.mouth.cupid*.8} ${cx} ${mouthY-1.5*o.mouth.upper+o.mouth.cupid*1.1}Q${cx+mw*.42} ${mouthY-2.3*o.mouth.upper-o.mouth.cupid*.8} ${cx+mw} ${mouthY+o.mouth.corner}`;
 const lipBottom=`M${cx-mw} ${mouthY+o.mouth.corner}Q${cx-mw*.34} ${mouthY+2.7*o.mouth.lower} ${cx} ${mouthY+2.6*o.mouth.lower}Q${cx+mw*.34} ${mouthY+2.7*o.mouth.lower} ${cx+mw} ${mouthY+o.mouth.corner}`;
 const mouth=child
  ?`<path d="M${cx-mw*.78} ${mouthY}q${mw*.78} ${4.2*o.mouth.lower} ${mw*1.56} 0" fill="none" stroke="${lip}" stroke-width="2.5" stroke-linecap="round"/>`
  :`<path d="${lipTop}Q${cx} ${mouthY+1.1*o.mouth.upper} ${cx-mw} ${mouthY+o.mouth.corner}Z" fill="${lip}" opacity=".97"/>`+
   `<path d="${lipBottom}Q${cx} ${mouthY+1.05*o.mouth.lower} ${cx-mw} ${mouthY+o.mouth.corner}Z" fill="${lip}"/>`+
   `<path d="M${cx-mw} ${mouthY+o.mouth.corner}Q${cx} ${mouthY+.4} ${cx+mw} ${mouthY+o.mouth.corner}" fill="none" stroke="${darken(skin,.45)}" stroke-width="1.15" stroke-linecap="round" opacity=".85"/>`+
   `<path d="M${cx-mw*.6} ${mouthY+2.3}q${mw*.6} 1.5 ${mw*1.2} 0" fill="none" stroke="${light}" stroke-width="1.3" opacity=".2"/>`+
   `<path d="M${cx-mw*.55} ${mouthY-1.2}q${mw*.55} -1.2 ${mw*1.1} 0" fill="none" stroke="${light}" stroke-width="1" opacity=".16"/>`;

 /* ---- facial hair: the beard goes on before the mouth, the moustache after it ---- */
 const bd=o.beard, bcol=bd.colour;
 const beardBase=()=>{
  if(bd.style==='none'||bd.style==='moustache')return '';
  const op=(bd.style==='stubble'?.22:.9)*bd.density+.08;
  if(bd.style==='chin')return `<path d="M${cx-mw*.72} ${mouthY+3.6}q${mw*.72} ${5.8} ${mw*1.44} 0q-${mw*.3} 7.4-${mw*.72} 7.8q-${mw*.42} -.4-${mw*.72} -7.8Z" fill="${bcol}" opacity="${op}"/>`;
  if(bd.style==='goatee')return `<path d="M${cx-mw*.6} ${mouthY+5.4}q${mw*.6} ${4.6} ${mw*1.2} 0q-${mw*.2} 7.8-${mw*.6} 8.2q-${mw*.4} -.4-${mw*.6} -8.2Z" fill="${bcol}" opacity="${op}"/>`;
  /* full beard and stubble: a band clipped to the face, so it stops at the jaw and the cheek line */
  const lx=cx-halfW*.97, rx=cx+halfW*.97, sy=eyeY+hh*.24;
  const top=bd.style==='stubble'?eyeY+hh*.40:mouthY-(bd.style==='beard'?hh*.16:hh*.10);
  return `<g clip-path="url(#fc${uid})"><path d="M${lx} ${sy}C${lx-1} ${chinY-hh*.06} ${cx-halfW*.5} ${chinY+3} ${cx} ${chinY+3}C${cx+halfW*.5} ${chinY+3} ${rx+1} ${chinY-hh*.06} ${rx} ${sy}C${cx+halfW*.62} ${top} ${cx+halfW*.3} ${top+hh*.02} ${cx} ${top} C${cx-halfW*.3} ${top+hh*.02} ${cx-halfW*.62} ${top} ${lx} ${sy}Z" fill="${bcol}" opacity="${op}"/></g>`;
 };
 const moustache=()=>{
  if(bd.style!=='beard'&&bd.style!=='moustache'&&bd.style!=='stubble')return '';
  const op=(bd.style==='stubble'?.3:.94)*bd.density+.06;
  return `<path d="M${cx-mw*.98} ${mouthY-2.9}q${mw*.98} ${-4.4} ${mw*1.96} 0q-${mw*.44} 4.2-${mw*.98} 2.8q-${mw*.5} 1.4-${mw*.98} -2.8Z" fill="${bcol}" opacity="${op}"/>`;
 };

 const specs=o.marks.glasses?`<g fill="none" stroke="#221b19" stroke-width="1.7" opacity=".88"><rect x="${cx-eyeDx-8}" y="${eyeY-6.2}" width="16" height="12" rx="4.4"/><rect x="${cx+eyeDx-8}" y="${eyeY-6.2}" width="16" height="12" rx="4.4"/><path d="M${cx-eyeDx+8} ${eyeY-1}q${eyeDx*2-16} 0 ${eyeDx*2-16} 0"/><path d="M${cx-eyeDx-8} ${eyeY-3}h-5"/><path d="M${cx+eyeDx+8} ${eyeY-3}h5"/></g>`:'';
 const jewel=o.marks.earring?`<circle cx="${cx-halfW-1.2}" cy="${eyeY+6.4}" r="2" fill="#e6c37a"/><circle cx="${cx+halfW+1.2}" cy="${eyeY+6.4}" r="2" fill="#e6c37a"/>`:'';
 const freckles=o.marks.freckles?`<g fill="${darken(skin,.24)}" opacity=".32">${[[-4,2],[-1,3.4],[2,2.6],[5,3.8],[-6,4.6],[7,1.6]].map(([dx,dy])=>`<circle cx="${cx+dx}" cy="${eyeY+dy+7}" r=".6"/>`).join('')}</g>`:'';

 return `<defs>${defs}${faceClip}</defs>${bg}${back}${body}${neck}${ears}${head}${ageLines}${front}${burns}${brows}${eyes}${nose}${beardBase()}${mouth}${moustache()}${freckles}${specs}${jewel}`;
}
/* lips are the skin pushed toward a warmer red, so every population keeps its own mouth tone */
function mixLip(skin){return mixTo(darken(skin,.06),'#b8493c',.72);}

const CACHE=new Map(), CACHE_MAX=900, stats={hits:0,misses:0};
function draw(S){
 const k=`${S.key}|${S.gender}|${S.age}|${S.heritage}`;
 const hit=CACHE.get(k);
 if(hit){stats.hits++;return hit;}
 stats.misses++;
 const out=renderSvg(S);
 if(CACHE.size>=CACHE_MAX)CACHE.delete(CACHE.keys().next().value);
 CACHE.set(k,out);
 return out;
}

/* The one function a screen should call. */
function head(key,hints={}){
 const S=spec(key,hints);
 const label=`Portrait of ${hints.name?String(hints.name):'a person'}${hints.role?', '+hints.role:''}`;
 return `<svg class="tl-avatar" viewBox="0 0 120 140" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(label)}">${draw(S)}</svg>`;
}
/* Old name, kept because six modules and the family tree call it. */
const avatar=o=>head(o.seed||o.id||o.name||'person',{gender:o.gender,age:o.age,name:o.name,role:o.role,nation:o.nation,skin:o.skin,heritage:o.heritage,variant:o.variant});

/* Turn whatever a screen knows about a person into renderer hints. Every screen goes through
   this, so the same person gets the same face even when one screen knows more than another. */
function hintsFor(name,extra={}){
 return {name,gender:extra.gender||genderOf(name),age:extra.age,nation:extra.nation,heritage:extra.heritage,skin:extra.skin,role:extra.role,variant:extra.variant};
}

/* Canonical identity keys. Screens must use these, not their own strings, or one person ends up
   with two faces (which is exactly what the audit found in the district). */
function keyFor(kind,id,extra=''){
 const k=String(id==null?'':id);
 if(!k)return '';
 return extra?`${kind}:${k}:${extra}`:`${kind}:${k}`;
}

const api={spec,head,avatar,name,surnameOf,firstOf,genderOf,hintsFor,groups:GROUPS,cap,render:{svg:S=>`<svg class="tl-avatar" viewBox="0 0 120 140" preserveAspectRatio="xMidYMid slice">${draw(S)}</svg>`},keyFor,heritageOf,heritages:MIX,stats,clear:()=>CACHE.clear()};
g.TLCharacters=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
