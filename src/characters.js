/* Every person the game draws without a photograph gets a face from here: a flat illustrated
   portrait seeded by name, so a wife, a son, a mother, the woman at the supporters' corner and the
   agent in the corridor are all drawn the same way, and all drawn the same way twice. */
(function(g){'use strict';
const D=g.TLData||require('./data');

const SKINS=['#f3cdb1','#e8b795','#dba57f','#c98d63','#b0744c','#925a3a','#74432b','#57301f'];
const HAIRS=['#1d1614','#2b1f1b','#3a2a22','#4b3327','#5a3a26','#6b4a2f','#8a6440','#a9825a','#c9a878','#6d5a52','#8e8178','#b9b2ab'];
const EYES=['#3d2a1d','#4a3320','#5c4426','#2f3a2c','#3b4a55','#4c5a63','#6b4a2a','#2a2320'];
const LIPS=['#a8605a','#b3706a','#8f4c48','#96494a','#a85a52'];
const CLOTH=['#2f4a63','#3d5a4a','#5a3b46','#44405e','#5e4a33','#2e4640','#4c4a4a','#6a3a3a','#3b4b66','#4a5a3a'];
const BACKS=[[214,30],[168,26],[22,34],[280,24],[96,26],[342,26],[190,20],[132,30],[256,22],[36,28]];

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

const hash=seed=>D.seedFor(String(seed));
const rngOf=seed=>D.mulberry32(hash(seed));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const lighten=(hex,amount)=>{
 const n=parseInt(hex.slice(1),16),r=n>>16&255,gr=n>>8&255,b=n&255;
 const mix=(c)=>Math.max(0,Math.min(255,Math.round(c+(255-c)*amount)));
 return '#'+((1<<24)+(mix(r)<<16)+(mix(gr)<<8)+mix(b)).toString(16).slice(1);
};
const darken=(hex,amount)=>{
 const n=parseInt(hex.slice(1),16),r=n>>16&255,gr=n>>8&255,b=n&255;
 const mix=(c)=>Math.max(0,Math.min(255,Math.round(c*(1-amount))));
 return '#'+((1<<24)+(mix(r)<<16)+(mix(gr)<<8)+mix(b)).toString(16).slice(1);
};

function facePath(cx,top,chinY,halfW){
 const hh=chinY-top,cheek=top+hh*.58,jaw=halfW*.62;
 return `M${cx} ${top}C${cx+halfW*.8} ${top} ${cx+halfW} ${top+hh*.3} ${cx+halfW} ${cheek}`+
  `C${cx+halfW} ${chinY-6} ${cx+jaw} ${chinY} ${cx} ${chinY}`+
  `C${cx-jaw} ${chinY} ${cx-halfW} ${chinY-6} ${cx-halfW} ${cheek}`+
  `C${cx-halfW} ${top+hh*.3} ${cx-halfW*.8} ${top} ${cx} ${top}Z`;
}
/* The hair is one dome over the skull with a fringe at the bottom, so the hairline always lands on
   the head: the dome follows the crown, the fringe decides the style. */
const HAIR_STYLES={
 crop:{back:'',fringe:(cx,top,browY,hw)=>`C${cx+hw-5} ${top+17} ${cx+12} ${top+13} ${cx} ${top+15}C${cx-12} ${top+13} ${cx-hw+5} ${top+17} ${cx-hw} ${browY}`},
 side:{back:'',fringe:(cx,top,browY,hw)=>`C${cx+hw-3} ${top+19} ${cx+14} ${top+9} ${cx+3} ${top+11}C${cx-6} ${top+21} ${cx-hw+4} ${top+19} ${cx-hw} ${browY}`},
 curls:{back:'',fringe:(cx,top,browY,hw)=>`C${cx+hw-4} ${top+12} ${cx+hw*.55} ${top+13} ${cx+hw*.45} ${top+17}C${cx+hw*.3} ${top+11} ${cx} ${top+11} ${cx-6} ${top+16}C${cx-14} ${top+13} ${cx-hw+5} ${top+16} ${cx-hw} ${browY}`,
  extra:(cx,top)=>`<circle cx="${cx-15}" cy="${top+8}" r="6.5"/><circle cx="${cx-4}" cy="${top+2}" r="7"/><circle cx="${cx+8}" cy="${top+2}" r="7"/><circle cx="${cx+17}" cy="${top+9}" r="6"/>`},
 shaved:{back:'',fringe:(cx,top,browY,hw)=>`C${cx+hw-4} ${top+10} ${cx+10} ${top+6} ${cx} ${top+7}C${cx-10} ${top+6} ${cx-hw+4} ${top+10} ${cx-hw} ${browY}`,thin:true},
 bald:{back:'',fringe:()=>'',extra:(cx,top)=>`M${cx-25} ${top+34}C${cx-27} ${top+22} ${cx-23} ${top+12} ${cx-16} ${top+6}C${cx-20} ${top+18} ${cx-20} ${top+26} ${cx-19} ${top+33}Z M${cx+25} ${top+34}C${cx+27} ${top+22} ${cx+23} ${top+12} ${cx+16} ${top+6}C${cx+20} ${top+18} ${cx+20} ${top+26} ${cx+19} ${top+33}Z`},
 bun:{back:(cx,top,hw)=>`M${cx-hw-4} ${top+36}C${cx-hw-8} ${top+4} ${cx-18} ${top-10} ${cx} ${top-10}C${cx+18} ${top-10} ${cx+hw+8} ${top+4} ${cx+hw+4} ${top+36}C${cx+hw+4} ${top+54} ${cx+hw} ${top+64} ${cx+hw-4} ${top+72}C${cx+hw+2} ${top+50} ${cx+hw} ${top+28} ${cx+hw-6} ${top+16}C${cx-4} ${top+26} ${cx-18} ${top+28} ${cx-24} ${top+18}C${cx-hw+7} ${top+30} ${cx-hw+3} ${top+52} ${cx-hw+5} ${top+72}C${cx-hw-1} ${top+64} ${cx-hw-4} ${top+54} ${cx-hw-4} ${top+36}Z`,
  fringe:(cx,top,browY,hw)=>`C${cx+hw-4} ${top+12} ${cx+12} ${top+6} ${cx} ${top+7}C${cx-12} ${top+6} ${cx-hw+4} ${top+12} ${cx-hw} ${browY}`,
  extra:(cx,top)=>`<circle cx="${cx}" cy="${top-9}" r="9"/>`},
 long:{back:(cx,top,hw)=>`M${cx-hw-6} ${top+34}C${cx-hw-9} ${top+2} ${cx-18} ${top-12} ${cx} ${top-12}C${cx+18} ${top-12} ${cx+hw+9} ${top+2} ${cx+hw+6} ${top+34}C${cx+hw+6} ${top+58} ${cx+hw+2} ${top+72} ${cx+hw-2} ${top+84}C${cx+hw+6} ${top+56} ${cx+hw+2} ${top+26} ${cx+hw-8} ${top+14}C${cx-4} ${top+24} ${cx-20} ${top+26} ${cx-26} ${top+16}C${cx-hw+9} ${top+28} ${cx-hw+5} ${top+56} ${cx-hw+3} ${top+84}C${cx-hw-1} ${top+72} ${cx-hw-6} ${top+58} ${cx-hw-6} ${top+34}Z`,
  fringe:(cx,top,browY,hw)=>`C${cx+hw-3} ${top+16} ${cx+13} ${top+7} ${cx+2} ${top+9}C${cx-8} ${top+18} ${cx-hw+3} ${top+15} ${cx-hw} ${browY}`},
 bob:{back:(cx,top,hw)=>`M${cx-hw-6} ${top+36}C${cx-hw-10} ${top+2} ${cx-18} ${top-12} ${cx} ${top-12}C${cx+18} ${top-12} ${cx+hw+10} ${top+2} ${cx+hw+6} ${top+36}C${cx+hw+6} ${top+50} ${cx+hw+4} ${top+60} ${cx+hw} ${top+66}C${cx+hw+4} ${top+46} ${cx+hw} ${top+26} ${cx+hw-7} ${top+14}C${cx-6} ${top+24} ${cx-22} ${top+26} ${cx-28} ${top+15}C${cx-hw+8} ${top+28} ${cx-hw+3} ${top+46} ${cx-hw+2} ${top+66}C${cx-hw+5} ${top+60} ${cx-hw-6} ${top+50} ${cx-hw-6} ${top+36}Z`,
  fringe:(cx,top,browY,hw)=>`C${cx+hw-3} ${top+14} ${cx+12} ${top+5} ${cx} ${top+6}C${cx-12} ${top+5} ${cx-hw+3} ${top+14} ${cx-hw} ${browY}`},
 braids:{back:(cx,top,hw)=>`M${cx-hw-5} ${top+34}C${cx-hw-9} ${top+2} ${cx-18} ${top-11} ${cx} ${top-11}C${cx+18} ${top-11} ${cx+hw+9} ${top+2} ${cx+hw+5} ${top+34}C${cx+hw+5} ${top+52} ${cx+hw+2} ${top+64} ${cx+hw-1} ${top+72}C${cx+hw+4} ${top+50} ${cx+hw} ${top+26} ${cx+hw-8} ${top+14}C${cx-5} ${top+24} ${cx-21} ${top+26} ${cx-27} ${top+15}C${cx-hw+9} ${top+28} ${cx-hw+4} ${top+50} ${cx-hw+2} ${top+72}C${cx-hw+2} ${top+64} ${cx-hw-5} ${top+52} ${cx-hw-5} ${top+34}Z`,
  fringe:(cx,top,browY,hw)=>`C${cx+hw-4} ${top+13} ${cx+12} ${top+6} ${cx} ${top+7}C${cx-12} ${top+6} ${cx-hw+4} ${top+13} ${cx-hw} ${browY}`,
  extra:(cx,top)=>`<path d="M${cx-26} ${top+66}c-4 12-3 22 2 28" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M${cx+26} ${top+66}c4 12 3 22-2 28" stroke-width="7" stroke-linecap="round" fill="none"/>`},
 ponytail:{back:'',fringe:(cx,top,browY,hw)=>`C${cx+hw-4} ${top+13} ${cx+12} ${top+6} ${cx} ${top+7}C${cx-12} ${top+6} ${cx-hw+4} ${top+13} ${cx-hw} ${browY}`,
  extra:(cx,top)=>`<path d="M${cx+24} ${top+18}c9 10 12 26 8 42" stroke-width="9" stroke-linecap="round" fill="none"/>`},
 afro:{back:(cx,top,hw)=>`M${cx-hw-14} ${top+38}C${cx-hw-22} ${top-2} ${cx-20} ${top-24} ${cx} ${top-24}C${cx+20} ${top-24} ${cx+hw+22} ${top-2} ${cx+hw+14} ${top+38}C${cx+hw+14} ${top+52} ${cx+hw+8} ${top+62} ${cx+hw+2} ${top+66}C${cx+hw+6} ${top+46} ${cx+hw} ${top+24} ${cx+hw-10} ${top+12}C${cx-6} ${top+22} ${cx-22} ${top+24} ${cx-30} ${top+13}C${cx-hw+10} ${top+26} ${cx-hw+4} ${top+46} ${cx-hw+2} ${top+66}C${cx-hw+6} ${top+62} ${cx-hw-14} ${top+52} ${cx-hw-14} ${top+38}Z`,
  fringe:(cx,top,browY,hw)=>`C${cx+hw-2} ${top+14} ${cx+14} ${top+4} ${cx} ${top+5}C${cx-14} ${top+4} ${cx-hw+2} ${top+14} ${cx-hw} ${browY}`},
 wrap:{back:'',fringe:()=>''}
};
const FEMALE=[['long',6],['bob',5],['braids',4],['bun',4],['curls',3],['afro',3],['ponytail',3],['wrap',2]];
const MALE=[['crop',7],['side',5],['curls',3],['shaved',4],['bald',2],['afro',1]];

function weighted(r,list){
 const total=list.reduce((n,[,w])=>n+w,0);
 let x=r()*total;
 for(const [k,w] of list){x-=w;if(x<=0)return k;}
 return list[0][0];
}
function beardStyle(r,age,gender){
 if(gender!=='Male'||age<19)return 'none';
 const roll=r();
 if(age<24)return roll<.62?'none':roll<.9?'stubble':'goatee';
 if(age<40)return roll<.42?'none':roll<.66?'stubble':roll<.84?'beard':roll<.93?'moustache':'goatee';
 return roll<.2?'none':roll<.45?'stubble':roll<.72?'beard':roll<.85?'goatee':'moustache';
}

/* One person, drawn once, drawn the same every time. */
function avatar(o={}){
 const seed=o.seed||o.id||o.name||'person';
 const r=rngOf(seed+(o.variant||''));
 const pick=a=>a[Math.floor(r()*a.length)];
 const gender=o.gender==='Male'?'Male':'Female';
 const age=Math.max(3,Math.min(94,Math.round(Number(o.age)||32)));
 const child=age<15,kid=age<19;
 const skin=o.skin||pick(SKINS);
 const skinDark=darken(skin,.16),skinLight=lighten(skin,.14);
 let hair=pick(HAIRS.slice(0,9));
 if(age>62&&r()<.72)hair=pick(['#8e8178','#b9b2ab','#a9a29a','#cfc9c2']);
 else if(age>45&&r()<.3)hair=pick(['#6d5a52','#8e8178']);
 const eye=pick(EYES),lips=pick(LIPS),cloth=pick(CLOTH);
 const style=child?weighted(r,[['crop',6],['curls',4],['braids',3],['afro',3],['bob',2],['shaved',1]])
  :weighted(r,gender==='Male'?MALE:FEMALE);
 const look=HAIR_STYLES[style]||HAIR_STYLES.crop;
 const beard=beardStyle(r,age,gender);
 const glasses=age>40&&r()<.34||r()<.08;
 const earring=gender==='Female'&&age>12&&r()<.55;
 const wrap=style==='wrap';
 const [bh,bs]=pick(BACKS);

 const cx=60,halfW=child?22.5:gender==='Male'?25.6:24.2;
 const top=child?29:kid?25:21,chinY=child?88:93,hh=chinY-top;
 const eyeY=top+hh*.47,eyeDx=child?9.4:10.1,mouthY=chinY-hh*.25;
 const browY=eyeY-(child?6:6.8);
 const irisR=child?3.1:2.9;
 const face=facePath(cx,top,chinY,halfW);

 const collar=cloth;
 const hw=halfW+1.4;
 const defs=`<linearGradient id="bg${hash(seed)%9999}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${bh} ${bs}% 30%)"/><stop offset="1" stop-color="hsl(${bh} ${bs}% 17%)"/></linearGradient>`;
 const bg=`<rect width="120" height="140" fill="url(#bg${hash(seed)%9999})"/><circle cx="88" cy="30" r="34" fill="#fff" opacity=".06"/>`;

 const backHair=wrap?'':(typeof look.back==='function'?`<path d="${look.back(cx,top,hw)}" fill="${hair}"/>`:'');
 const body=`<path d="M4 140C6 118 24 106 44 101L76 101C96 106 114 118 116 140Z" fill="${collar}"/>`+
  `<path d="M44 101C50 108 54 112 60 112C66 112 70 108 76 101C70 116 66 122 60 122C54 122 50 116 44 101Z" fill="${darken(collar,.28)}"/>`+
  `<path d="M52 104C54 112 56 116 60 118C64 116 66 112 68 104" fill="none" stroke="${lighten(collar,.22)}" stroke-width="1.4" opacity=".7"/>`;
 const neck=`<path d="M${cx-9} ${chinY-10}h18v14c0 7-18 7-18 0z" fill="${skinDark}"/>`+
  `<path d="M${cx-9} ${chinY-9}h18c0 5-4 8-9 8s-9-3-9-8Z" fill="${darken(skin,.26)}" opacity=".5"/>`;
 const ears=`<ellipse cx="${cx-halfW-1}" cy="${eyeY+1}" rx="3.6" ry="5" fill="${skinDark}"/><ellipse cx="${cx+halfW+1}" cy="${eyeY+1}" rx="3.6" ry="5" fill="${skinDark}"/>`;
 const head=`<path d="${face}" fill="${skin}"/>`+
  `<path d="${face}" fill="none" stroke="${skinDark}" stroke-width=".8" opacity=".45"/>`+
  `<ellipse cx="${cx-halfW*.55}" cy="${eyeY+9}" rx="7" ry="5" fill="${lighten(skin,.2)}" opacity=".3"/>`+
  `<ellipse cx="${cx+halfW*.55}" cy="${eyeY+9}" rx="7" ry="5" fill="${lighten(skin,.2)}" opacity=".3"/>`;
 const forehead=age>44?`<path d="M${cx-12} ${top+12}q12-5 24 0" fill="none" stroke="${skinDark}" stroke-width="1.2" opacity=".22"/>`:'';
 const feetMarks=age>52?`<path d="M${cx-8} ${eyeY+11}q-2 5 2 7M${cx+8} ${eyeY+11}q2 5-2 7" fill="none" stroke="${skinDark}" stroke-width="1" opacity=".26"/>`:'';

 const front=wrap?
  `<path d="M${cx-hw} ${browY+2}C${cx-hw-4} ${top-2} ${cx-20} ${top-14} ${cx} ${top-14}C${cx+20} ${top-14} ${cx+hw+4} ${top-2} ${cx+hw} ${browY+2}C${cx+hw-4} ${top+8} ${cx+14} ${top+2} ${cx} ${top+3}C${cx-14} ${top+2} ${cx-hw+4} ${top+8} ${cx-hw} ${browY+2}Z" fill="${lighten(cloth,.34)}"/>`+
  `<path d="M${cx-hw} ${browY+2}C${cx-hw-4} ${top-2} ${cx-20} ${top-14} ${cx} ${top-14}C${cx+20} ${top-14} ${cx+hw+4} ${top-2} ${cx+hw} ${browY+2}" fill="none" stroke="${darken(cloth,.24)}" stroke-width="1.5" opacity=".55"/>`
  :(look.fringe?`<path d="M${cx-hw} ${browY}C${cx-hw} ${top-17} ${cx+hw} ${top-17} ${cx+hw} ${browY}${look.fringe(cx,top,browY,hw)}Z" fill="${hair}"${look.thin?' opacity=".88"':''}/>`:'')+
   (look.extra&&look.extra!=='wrap'?`<g fill="${hair}" stroke="${hair}">${look.extra(cx,top,hw)}</g>`:'');

 const brows=`<path d="M${cx-eyeDx-6} ${browY}q6-3.4 12-.6" fill="none" stroke="${hair}" stroke-width="${child?2:gender==='Male'?(age>45?3.2:2.8):2.2}" stroke-linecap="round" opacity=".92"/>`+
  `<path d="M${cx+eyeDx-6} ${browY}q6-2.8 12 .6" fill="none" stroke="${hair}" stroke-width="${child?2:gender==='Male'?(age>45?3.2:2.8):2.2}" stroke-linecap="round" opacity=".92"/>`;
 const eyesAt=(dx)=>{
  const x=cx+dx;
  return `<ellipse cx="${x}" cy="${eyeY}" rx="${child?6:6.2}" ry="${child?4.4:4}" fill="#fdf7f1"/>`+
   `<circle cx="${x+(dx<0?-0.4:0.4)}" cy="${eyeY+.2}" r="${irisR}" fill="${eye}"/>`+
   `<circle cx="${x+(dx<0?-0.4:0.4)}" cy="${eyeY+.2}" r="${irisR*.48}" fill="#1b1512"/>`+
   `<circle cx="${x-1}" cy="${eyeY-1.1}" r=".9" fill="#fff" opacity=".9"/>`+
   `<path d="M${x-7} ${eyeY-1.4}q7-4 14 0" fill="none" stroke="#2a211d" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>`+
   (age>40?`<path d="M${x-6} ${eyeY+4}q6 2 12 0" fill="none" stroke="${skinDark}" stroke-width=".9" opacity=".35"/>`:'');
 };
 const eyes=eyesAt(-eyeDx)+eyesAt(eyeDx);
 const nose=`<path d="M${cx-1.5} ${eyeY+3}q-2.4 8 .8 11.4q1.6 1.6 4 .6" fill="none" stroke="${skinDark}" stroke-width="1.5" stroke-linecap="round" opacity=".75"/>`;
 const mouth=child
  ?`<path d="M${cx-6.5} ${mouthY}q6.5 6 13 0" fill="none" stroke="${lips}" stroke-width="2.6" stroke-linecap="round"/>`
  :`<path d="M${cx-8} ${mouthY-1}q4-3 8-.6q4-2.4 8 .6q-8 5.4-16 0Z" fill="${lips}"/>`+
   `<path d="M${cx-7} ${mouthY+1}q7 4.4 14 0" fill="none" stroke="${darken(lips,.24)}" stroke-width="1.2" opacity=".7"/>`;

 let facial='';
 if(beard!=='none'&&!wrap){
  if(beard==='stubble')facial=`<path d="M${cx-halfW+2} ${eyeY+8}C${cx-halfW+4} ${chinY-4} ${cx-8} ${chinY+1} ${cx} ${chinY+1}C${cx+8} ${chinY+1} ${cx+halfW-4} ${chinY-4} ${cx+halfW-2} ${eyeY+8}C${cx+14} ${chinY-8} ${cx-14} ${chinY-8} ${cx-halfW+2} ${eyeY+8}Z" fill="${hair}" opacity=".22"/>`;
  if(beard==='moustache')facial=`<path d="M${cx-9} ${mouthY-3.4}q9-4 18 0q-4 4.6-9 3.2q-5 1.4-9-3.2Z" fill="${hair}" opacity=".92"/>`;
  if(beard==='goatee')facial=`<path d="M${cx-8} ${mouthY-3.4}q8-3.4 16 0q-3 3.6-8 2.6q-5 1-8-2.6Z" fill="${hair}" opacity=".92"/><path d="M${cx-7} ${mouthY+7}q7 5 14 0q-1 8-7 8.4q-6-.4-7-8.4Z" fill="${hair}" opacity=".9"/>`;
  if(beard==='beard')facial=`<path d="M${cx-halfW+1} ${eyeY+7}C${cx-halfW+3} ${chinY-2} ${cx-10} ${chinY+2} ${cx} ${chinY+2}C${cx+10} ${chinY+2} ${cx+halfW-3} ${chinY-2} ${cx+halfW-1} ${eyeY+7}C${cx+15} ${chinY-6} ${cx-15} ${chinY-6} ${cx-halfW+1} ${eyeY+7}Z" fill="${hair}" opacity=".95"/><path d="M${cx-9} ${mouthY-3.6}q9-4 18 0q-4 4.8-9 3.4q-5 1.4-9-3.4Z" fill="${hair}"/>`;
 }
 const specs=glasses?`<g fill="none" stroke="#231c1a" stroke-width="1.8" opacity=".9"><rect x="${cx-eyeDx-8}" y="${eyeY-6.4}" width="16" height="12.4" rx="4.4"/><rect x="${cx+eyeDx-8}" y="${eyeY-6.4}" width="16" height="12.4" rx="4.4"/><path d="M${cx-eyeDx+8} ${eyeY-1}q${eyeDx*2-16} 0 ${(eyeDx*2-16)} 0"/><path d="M${cx-eyeDx-8} ${eyeY-3}h-5"/><path d="M${cx+eyeDx+8} ${eyeY-3}h5"/></g>`:'';
 const jewel=earring?`<circle cx="${cx-halfW-1}" cy="${eyeY+6}" r="2" fill="#e6c37a"/><circle cx="${cx+halfW+1}" cy="${eyeY+6}" r="2" fill="#e6c37a"/>`:'';
 const label=`Portrait of ${o.name?String(o.name):'a person'}${o.role?', '+o.role:''}`;

 return `<svg class="tl-avatar" viewBox="0 0 120 140" role="img" aria-label="${esc(label)}"><defs>${defs}</defs>${bg}${backHair}${body}${neck}${ears}${head}${forehead}${feetMarks}${front}${brows}${eyes}${nose}${mouth}${facial}${specs}${jewel}</svg>`;
}

function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

/* A name a person could have come from that country with, and a surname you can keep or drop. */
function name(o={}){
 const set=group(o.nation);
 const gender=o.gender==='Male'?'Male':'Female';
 const key=String(o.seed||o.name||Math.random().toString(36));
 const list=set[gender==='Male'?'m':'f'];
 const first=list[Math.abs(hash(key+':first'))%list.length];
 const last=o.surname||set.last[Math.abs(hash(key+':last'))%set.last.length];
 return {first,last,full:`${first} ${last}`};
}
function surnameOf(full){const parts=String(full||'').trim().split(/\s+/);return parts.length>1?parts[parts.length-1]:'';}
function firstOf(full){const parts=String(full||'').trim().split(/\s+/);return parts[0]||'';}

const api={avatar,name,surnameOf,firstOf,groups:GROUPS,cap};
g.TLCharacters=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
