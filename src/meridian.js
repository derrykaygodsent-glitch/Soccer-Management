/* Touchline world, foundation 2.0. Twenty football nations, each a close cousin of a
   country you already know. The spelling is ours and every flag is drawn our way, but
   nobody needs a map to place Espanya, Gana, Brasila or Japona. IDs stay scoped by
   country code, never by city name alone. */
(function(g){'use strict';
const continents=[
 ['Europe','Deep histories, full houses and the academies everyone copies.','Europe Champions Cup'],
 ['Africa','Young leagues, enormous crowds and the boldest talent anywhere.','Africa Champions League'],
 ['North America','Money, floodlights and a league that grows every season.','North America Elite Cup'],
 ['Asia','Huge markets, new grounds and a standard rising fast.','Asia Champions Trophy'],
 ['South America','Inventive football, fierce derbies and a production line of stars.','South America Libertadores']
].map(([name,identity,competition])=>({name,identity,competition}));
// Each place is paired explicitly with its home club. The capital is first.
const rows=[
 ['Europe','ESP','Espanya','Madrida|Madrida FC','Barceluna|Barceluna Athletic','Valencza|Valencza United','Sevilia|Sevilia Town','Bilbado|Bilbado Rovers'],
 ['Europe','ENG','Inglaterra','Londra|Londra Rovers','Mersey|Mersey City','Tyneside|Tyneside Sporting','Birmingam|Birmingam FC','Brightona|Brightona United'],
 ['Europe','FRA','Franza','Parisa|Parisa FC','Marselha|Marselha Sporting','Liona|Liona CF','Lila|Lila Racing','Bordea|Bordea United'],
 ['Europe','ITA','Italya','Milana|Milana FC','Turina|Turina Athletic','Romanova|Romanova Calcio','Napola|Napola United','Genoia|Genoia FC'],
 ['Africa','GAN','Gana','Akra|Akra United','Kumase|Kumase FC','Tema|Tema Sporting','Tamale|Tamale City','Sekondi|Sekondi FC'],
 ['Africa','NGA','Ngeria','Lagosa|Lagosa Stars','Abuja|Abuja United','Kanoa|Kanoa FC','Ibadana|Ibadana Athletic','Enugua|Enugua City'],
 ['Africa','KEN','Kenia','Nairova|Nairova FC','Mombasa|Mombasa United','Kisuma|Kisuma Athletic','Nakurua|Nakurua Sporting','Eldoreta|Eldoreta FC'],
 ['Africa','MAR','Marrucos','Kazablancha|Kazablancha City','Rabata|Rabata FC','Marrakesa|Marrakesa United','Tangera|Tangera Stars','Feza|Feza Athletic'],
 ['North America','USA','USA','New Yorka|New Yorka City','Los Angelos|Los Angelos United','Chicaga|Chicaga FC','Miama|Miama Athletic','Seatla|Seatla Rovers'],
 ['North America','CAN','Kanada','Toronta|Toronta City','Vancouvera|Vancouvera Town','Montreala|Montreala FC','Calgara|Calgara Rovers','Ottawa|Ottawa United'],
 ['North America','MEX','Mexiko','Mesika|Mesika FC','Guadalaja|Guadalaja United','Monterreya|Monterreya FC','Puebla|Puebla Athletic','Tijua|Tijua City'],
 ['North America','CRC','Kostarika','San Josea|San Josea FC','Alajuela|Alajuela United','Cartaga|Cartaga Athletic','Hereda|Hereda FC','Limona|Limona Town'],
 ['Asia','JPN','Japona','Tokia|Tokia FC','Osaca|Osaca United','Yokohamaa|Yokohamaa Athletic','Kobea|Kobea City','Sappora|Sappora FC'],
 ['Asia','KOR','Koreia','Seula|Seula FC','Busana|Busana United','Incheona|Incheona Athletic','Daegua|Daegua City','Suwona|Suwona FC'],
 ['Asia','CHN','China','Pekina|Pekina FC','Shanghaia|Shanghaia United','Guangzou|Guangzou Athletic','Shenzena|Shenzena City','Chengdua|Chengdua FC'],
 ['Asia','IND','Indya','Delhia|Delhia FC','Mumbaia|Mumbaia United','Bengala|Bengala Athletic','Chennaia|Chennaia City','Goaa|Goaa FC'],
 ['South America','BRA','Brasila','Brasila|Brasila FC','Rio Clara|Rio Clara Athletic','Sampa|Sampa United','Salvadora|Salvadora FC','Portoalegre|Portoalegre Sporting'],
 ['South America','ARG','Argenta','Buenos Aira|Buenos Aira FC','Rosaria|Rosaria Athletic','Cordova|Cordova United','Mendora|Mendora FC','La Platta|La Platta Sporting'],
 ['South America','COL','Kolombia','Bogota|Bogota FC','Medellina|Medellina United','Calia|Calia Athletic','Barranquila|Barranquila FC','Cartagena|Cartagena Sporting'],
 ['South America','URU','Urugua','Montevidea|Montevidea FC','Salta|Salta United','Paysanda|Paysanda Athletic','Maldonada|Maldonada FC','Rivera|Rivera Sporting']
];
/* Flags are ours: bands, a canton and one emblem, drawn from the same palette as the
   interface. Recognisable at twenty pixels, never a facsimile. */
const flags={
 ESP:{bands:['#c8102e','#f4e9cd','#c8102e'],dir:'h'},
 ENG:{bg:'#f4efe4',emblem:'cross',emblemColor:'#c8102e'},
 FRA:{bands:['#1b4fa0','#f4efe4','#c8102e'],dir:'v'},
 ITA:{bands:['#2f7d4f','#f4efe4','#c8102e'],dir:'v'},
 GAN:{bands:['#c8102e','#d7f889','#2f7d4f'],dir:'h',emblem:'star',emblemColor:'#0b1f1a'},
 NGA:{bands:['#2f7d4f','#f4efe4','#2f7d4f'],dir:'v'},
 KEN:{bands:['#0b1f1a','#f4efe4','#c8102e','#f4efe4','#2f7d4f'],dir:'h'},
 MAR:{bg:'#c8102e',emblem:'star',emblemColor:'#2f7d4f'},
 USA:{bands:['#c8102e','#f4efe4'],dir:'h',stripes:true,canton:'#1b4fa0',emblem:'stars',emblemColor:'#f4efe4'},
 CAN:{bands:['#c8102e','#f4efe4','#c8102e'],dir:'v',emblem:'leaf',emblemColor:'#c8102e'},
 MEX:{bands:['#2f7d4f','#f4efe4','#c8102e'],dir:'v',emblem:'disc',emblemColor:'#c8102e'},
 CRC:{bands:['#1b4fa0','#f4efe4','#c8102e','#f4efe4','#1b4fa0'],dir:'h'},
 JPN:{bg:'#f4efe4',emblem:'disc',emblemColor:'#c8102e'},
 KOR:{bg:'#f4efe4',emblem:'crescent',emblemColor:'#c8102e'},
 CHN:{bg:'#c8102e',emblem:'star',emblemColor:'#d7f889'},
 IND:{bands:['#e07a3f','#f4efe4','#2f7d4f'],dir:'h',emblem:'wheel',emblemColor:'#1b4fa0'},
 BRA:{bg:'#2f7d4f',emblem:'diamond',emblemColor:'#d7f889',inner:'#1b4fa0'},
 ARG:{bands:['#6ea3d8','#f4efe4','#6ea3d8'],dir:'h',emblem:'sun',emblemColor:'#f4efe4'},
 COL:{bands:['#f4e9cd','#1b4fa0','#c8102e'],dir:'h'},
 URU:{bands:['#f4efe4','#6ea3d8'],dir:'h',stripes:true,emblem:'sun',emblemColor:'#c8102e'}
};
const slug=s=>s.toLowerCase().replaceAll(' ','-');
const countries=rows.map(([continent,code,name,...pairs])=>{const places=pairs.map((v,i)=>{const [city,club]=v.split('|'),id=code+'-'+slug(city);return {id,name:city,capital:i===0,club:{id:code+'-'+slug(club),name:club,home:id}};});return {code,name,continent,capital:places[0].name,places,flag:flags[code],association:name+' Football Association'};});
// Additional senior clubs share existing Atlas settlements, rather than inventing a second map.
const majorAssociations={Gana:['Harbour','Railway','Teachers'],Kanada:['Albion','Wanderers','County'],Japona:['Academy','Harbour','Olympic']};
for(const c of countries){const suffixes=majorAssociations[c.name]||[],limit={Gana:14,Kanada:14,Japona:14}[c.name]||0;
  c.members=c.places.map(t=>t.club);
  for(let i=0;i<limit;i++){const town=c.places[i%c.places.length],name=town.name+' '+suffixes[Math.floor(i/c.places.length)];c.members.push({id:c.code+'-'+slug(name),name,home:town.id});}
}
const rivalries=[['Madrida','Historic','ESP',2],['Londra','Capital','ENG',1],['Akra','National','GAN',1],['Lagosa','Regional','NGA',1],['Toronta','Traditional','CAN',1],['Pekina','Industrial','CHN',1],['Bogota','Commercial','COL',1],['Buenos Aira','Fierce','ARG',1]].map(([name,nature,code,b])=>{const c=countries.find(x=>x.code===code);return {name:name+' Derby',nature,clubs:[c.places[0].club.id,c.places[b].club.id]};});
const universe={version:'2.0',majorAssociations,continents,countries,flags,rivalries,divisionSize:16,divisions:['Premier League','Championship','Regional League'],domestic:['National Cup','League Cup','Super Cup','Reserve League','Under-21 League','Under-18 League'],global:['World Club Championship','International Nations Cup','Global Super Cup','Intercontinental Cup']};
g.TLMeridian=universe;if(typeof module!=='undefined')module.exports=universe;
})(typeof window==='undefined'?globalThis:window);
