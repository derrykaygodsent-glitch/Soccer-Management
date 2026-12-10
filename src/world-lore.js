/* The Meridian world bible: what each football nation actually is, and what its towns are known for. */
(function(g){'use strict';
const stories={
"Espanya": "Espanya treats football as public architecture. The stands look like palaces, the training grounds look like campuses, and two clubs have argued about the same cup for a hundred years. Madrida sets the standard, Barceluna sets the style, and the country agrees on how the ball should move.",
"Inglaterra": "Inglaterra invented the fixture list and has been arguing with it ever since. Every town has a ground within walking distance of a station, every pub has a team, and the away end is a point of honour. The football is fast, the crowds are merciless and the tickets are the cheapest in Europe.",
"Franza": "Franza trains players the way it trains chefs: early, formally and without much sentiment. Parisa supplies the ideas, Marselha supplies the noise, and the academies along the coast supply half of Europe. Nobody in Franza is impressed by a good season until it is followed by another.",
"Italya": "Italya is where defending became an art form and a compliment. The stadiums are old, the tactics are older and the espresso is served at half time. A draw away from home is a good result here, and everyone in the country can explain why.",
"Gana": "Gana plays football the way it hosts a party: early, loud and with everyone invited. Akra runs six floodlit pitches a night, Kumase produces midfielders by the dozen, and the academy scouts from Europe have favourite hotels. The country has won the continental cup more often than it can be bothered to count.",
"Ngeria": "Ngeria has the largest league crowds in Africa and a phone-in culture that can end a manager's week. Lagosa never stops, Abuja was built to look like a capital and does, and the academies in the south sell to Europe every summer. The football is quick, physical and completely unimpressed by reputation.",
"Kenia": "Kenia runs on altitude, which is why the ball travels further and the visiting teams tire first. Nairova trains at two thousand metres and races at sea level, and the sports science is genuinely world class. The coast plays a looser game, in sea wind, and finishes it with grilled fish.",
"Marrucos": "Marrucos plays a compact, technical game taught in three languages and exported across the Mediterranean. Kazablancha mixes a medina with a training campus, and European clubs come for the winter camps. The supporters are the best organised on the continent and the drums are always in tune.",
"USA": "USA sells football like a show and has learned to make the show good. New Yorka pays the biggest wages, Los Angelos fills the ground with families, and the academies now produce players the European clubs actually want. The stadiums are new, the crowds are loud and the food is better than anyone admits.",
"Kanada": "Kanada built its league around downtown grounds, so the city walks to the match. Toronta and Montreala share a rivalry in two languages, Vancouvera trains between mountains and sea, and the winters moved half the country's football indoors. The result is a league with the best facilities in North America.",
"Mexiko": "Mexiko fills stadiums of eighty thousand and still argues about the ticket price. Mesika sets the volume, Guadalaja supplies the tradition, and Monterreya's mountains make the ball fly. The youth academies are old, well funded and unusually patient with a number ten.",
"Kostarika": "Kostarika plays in the afternoon sun, quickly and cheerfully, and has produced more goalkeepers per head than any country on earth. San Josea sets the pace, Alajuela trains in the coffee hills, and the Caribbean coast plays a looser, better-looking game.",
"Japona": "Japona turned football into an institution: school leagues, university leagues, professional clubs with the tidiest stadiums in the world. Tokia's academies are laboratories, Osaca's supporters are the loudest in Asia, and the whole country leaves the ground cleaner than it found it.",
"Koreia": "Koreia's clubs are owned by the companies that built the country and supported by the people who work for them. Seula sets the standard, Busana plays the fastest football in Asia, and the university league supplies an endless pipeline. The ultras are well funded, well drilled and extremely loud.",
"China": "China approached football as a national project: statistics, nutrition, academies with dormitories and a plan for every age group. Pekina runs the model, Shanghaia argues about the budget, and the southern academies recruit from the whole country. The football is disciplined and getting better every season.",
"Indya": "Indya has the audience, the money and now the stadiums, and the league grows by a city every year. Delhia sets the commercial pace, Mumbaia trains beside the sea, and the academies in Bengal and Kerala take children from villages and put them in school as well as boots. Goaa still plays the old Portuguese game, on grass, all year.",
"Brasila": "Brasila is the country every academy in the world claims to imitate. The league is rich, the grounds are full and the football is played on the ground at speed with a smile. Rio Clara produces the flair, Sampa produces the money, and the drummers in Salvadora do not stop for half time.",
"Argenta": "Argenta measures a player by what he does in a tight game on a bad pitch. Buenos Aira's grounds are stacked on top of each other, Rosaria produces forwards at a rate the national team depends on, and the coaching schools export ideas as well as players. The rivalry at La Platta is the oldest in the country.",
"Kolombia": "Kolombia plays at altitude, in heat and in front of choreography that the rest of the world copies. Bogota sits two and a half thousand metres up, Medellina rebuilt its clubs as a civic project, and Calia's supporters treat a match as a performance. The wingers are quick and the coffee is better.",
"Urugua": "Urugua is a country of three million people with a hundred years of arguments and a habit of winning things. Montevidea's clubs are old and stubborn, the academy system is small and ruthlessly good, and every player is sold to Europe with a sell-on clause and a farewell party."
};
// Canonical atlas order: nation index then settlement index (capital first).
const districts=[
[
"Madrida keeps the trophies, the museums and the two loudest rooms in the sport.",
"Barceluna builds its football the way it builds its buildings: slowly, expensively, beautifully.",
"Valencza fills the ground by the river and sings for ninety minutes without a gap.",
"Sevilia's academy turns out wingers that the rest of Europe comes to buy.",
"Bilbado picks its players from its own streets and tells everyone about it."
],
[
"Londra has more clubs than the rest of the country and a Sunday league for every postcode.",
"Mersey's two grounds sit close enough that the away fans walk in singing.",
"Tyneside gives its team a full house whatever the table says.",
"Birmingam runs the busiest academy in the north and half the league knows it.",
"Brightona plays the prettiest football in the country and blames the sea air."
],
[
"Parisa produces the players, the tactics and the arguments about both.",
"Marselha's ground holds noise like it was built for it, because it was.",
"Liona trains children the way a conservatory trains musicians.",
"Lila develops more professionals per square mile than any town in Franza.",
"Bordea's wine money built a ground the whole south of the country envies."
],
[
"Milana builds teams like engines and polishes them for years.",
"Turina defended its way to a reputation nobody has managed to attack.",
"Romanova's two clubs share a stadium and nothing else.",
"Napola sings for the whole match, including the parts it is losing.",
"Genoia's port brings players in from three continents and keeps the best."
],
[
"Akra plays at dusk: six floodlit pitches, crowds in the thousands, an academy on every second corner.",
"Kumase produces midfielders the way the country produces cocoa, steadily and in volume.",
"Tema's harbour clubs sell a player to Europe every summer and the town knows the fee.",
"Tamale is full an hour before kick-off and the drummers start earlier than that.",
"Sekondi trains children on the beach at six and plays league football at four."
],
[
"Lagosa runs on noise: the biggest crowds in Africa and a phone-in that never ends.",
"Abuja was built to look like a capital and the stadium was built to match.",
"Kanoa's supporters travel in numbers that turn away games into home ones.",
"Ibadana's academy has a waiting list and a wall of photographs of the players it sold.",
"Enugua's ground sits in a valley of red roofs and the noise rolls back off the hills."
],
[
"Nairova plays in thin air and thick crowds, and the ball moves quicker than it should.",
"Mombasa's coastal league is played in sea wind and finished with grilled fish.",
"Kisuma's university puts sports scientists on the training pitch.",
"Nakurua's athletics track built the lungs and football bought the boots.",
"Eldoreta runs a school league with eleven thousand registered children."
],
[
"Kazablancha mixes a medina with a training campus that European clubs visit.",
"Rabata's national ground fills for finals and stays full for the league.",
"Marrakesa plays in the cool of the evening and the shade of the walls.",
"Tangera's academy is on the coast and the scouts arrive by ferry.",
"Feza's football is compact, technical and taught in three languages."
],
[
"New Yorka pays the biggest wages and keeps the shortest patience.",
"Los Angelos sells football as entertainment and fills the ground doing it.",
"Chicaga's supporters invented the loudest away end in the league.",
"Miama's academy draws children from four continents and plays a passing game.",
"Seatla's crowds never stop singing and the club never stops selling out."
],
[
"Toronta built a ground downtown and made the city walk to matches.",
"Vancouvera trains between mountains and sea and complains about neither.",
"Montreala has two languages, one club and a stadium that turns bilingual at kick-off.",
"Calgara moved football indoors for the winter and the indoor league is now famous.",
"Ottawa's capital clubs share a ground and a very polite rivalry."
],
[
"Mesika fills a stadium of eighty thousand and still argues about the ticket price.",
"Guadalaja's clubs belong to the city's families and the city's kitchens.",
"Monterreya's mountains make the ball fly and the goalkeepers complain.",
"Puebla produces left backs with a patience the capital cannot manage.",
"Tijua's border clubs play in two languages and scout in both."
],
[
"San Josea's football is quick, cheerful and played in the afternoon sun.",
"Alajuela trains in the coffee hills and runs harder than anyone expects.",
"Cartaga's ground is beside the river and the away dressing room floods every May.",
"Hereda's school league is the oldest institution in the country after the church.",
"Limona's Caribbean coast plays a looser, better-looking game."
],
[
"Tokia's academies are laboratories and its league is the cleanest in the world.",
"Osaca's supporters are the loudest and the best organised in Asia.",
"Yokohamaa's waterfront ground has a roof, a breeze and a drum section.",
"Kobea rebuilt its club after a disaster and made the ground a civic promise.",
"Sappora's indoor winter league sells out within the hour."
],
[
"Seula's clubs are owned by the groups that built the country and supported by everyone who works for them.",
"Busana's port clubs play a direct game and never stop running.",
"Incheona's ground is beside the airport and the away teams arrive late.",
"Daegua's university league is a national pipeline.",
"Suwona's supporters are the best funded ultras in Asia and they know it."
],
[
"Pekina's football is planned, measured and paid for properly.",
"Shanghaia's two clubs share a city and a budget argument.",
"Guangzou's academy recruits nationally and teaches in three languages.",
"Shenzena spent a decade buying the league and now grows its own.",
"Chengdua's crowds are the warmest in the country and the loudest at full time."
],
[
"Delhia has the league, the audience and the stadium rebuilding programme.",
"Mumbaia's clubs train beside the sea and play through the monsoon with the roof shut.",
"Bengala fills the ground for a derby and sings for the rest of the week.",
"Chennaia's academy takes children from villages and puts them in school as well as boots.",
"Goaa's football is old, Portuguese-flavoured and played on grass all year."
],
[
"Brasila runs the league, the video review and the arguments about both.",
"Rio Clara plays the game the country is known for: on the ground, at speed, with a smile.",
"Sampa's clubs are old, rich and never entirely out of a crisis.",
"Salvadora's drummers do not stop for half time.",
"Portoalegre's two clubs share a river and a century of grudges."
],
[
"Buenos Aira's grounds are stacked on top of each other and the city hears every goal.",
"Rosaria produces forwards at a rate the national team depends on.",
"Cordova's mountain league uses the altitude as a tactic and admits it.",
"Mendora's vineyards fund a football school with a waiting list.",
"La Platta's academy is the oldest in the country and still the best."
],
[
"Bogota sits two and a half thousand metres up and the ball moves accordingly.",
"Medellina rebuilt its clubs as a civic project and the ground is now a public square.",
"Calia's supporters invented the choreography the rest of the world copies.",
"Barranquila's heat slows the game and speeds the wingers.",
"Cartagena's ground is inside the old walls and the away end is the beach."
],
[
"Montevidea has three clubs and a hundred years of arguments between them.",
"Salta's ground is small, close and almost impossible to win at.",
"Paysanda produces defenders with a reputation that travels ahead of them.",
"Maldonada plays on the coast and sells a player to Europe every January.",
"Rivera's border clubs draw crowds from two countries and play in one league."
]
];
const story=n=>stories[n]||'';
const place=(i,j)=>districts[i]?.[j]||'';
g.TLWorldLore={stories,districts,story,place};if(typeof module!=='undefined')module.exports=g.TLWorldLore;
})(typeof window==='undefined'?globalThis:window);
