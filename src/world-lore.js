/* The Meridian world bible: what each football nation actually is, and what its towns are known for. */
(function(g){'use strict';
const stories={
"Vasmark": "Vasmark treats football as public architecture. The stands look like palaces, the training grounds look like campuses, and two clubs have argued about the same cup for a hundred years. Nordhavn sets the standard, Trolldal sets the style, and the country agrees on how the ball should move.",
"Avrenne": "Avrenne invented the fixture list and has been arguing with it ever since. Every town has a ground within walking distance of a station, every pub has a team, and the away end is a point of honour. The football is fast, the crowds are merciless and the tickets are the cheapest in Europe.",
"Caltera": "Caltera trains players the way it trains chefs: early, formally and without much sentiment. Veltorna supplies the ideas, Portovento supplies the noise, and the academies along the coast supply half of Europe. Nobody in Caltera is impressed by a good season until it is followed by another.",
"Norvenne": "Norvenne is where defending became an art form and a compliment. The stadiums are old, the tactics are older and the espresso is served at half time. A draw away from home is a good result here, and everyone in the country can explain why.",
"Ambara": "Ambara plays football the way it hosts a party: early, loud and with everyone invited. Zanara runs six floodlit pitches a night, Kessu produces midfielders by the dozen, and the academy scouts from Europe have favourite hotels. The country has won the continental cup more often than it can be bothered to count.",
"Kavora": "Kavora has the largest league crowds in Africa and a phone-in culture that can end a manager's week. Ndalaba never stops, Ndari was built to look like a capital and does, and the academies in the south sell to Europe every summer. The football is quick, physical and completely unimpressed by reputation.",
"Sondala": "Sondala runs on altitude, which is why the ball travels further and the visiting teams tire first. Mbanzale trains at two thousand metres and races at sea level, and the sports science is genuinely world class. The coast plays a looser game, in sea wind, and finishes it with grilled fish.",
"Zeyra": "Zeyra plays a compact, technical game taught in three languages and exported across the inland sea. Sarim mixes a medina with a training campus, and European clubs come for the winter camps. The supporters are the best organised on the continent and the drums are always in tune.",
"Ardenia": "Ardenia sells football like a show and has learned to make the show good. New Arden pays the biggest wages, Colehaven fills the ground with families, and the academies now produce players the European clubs actually want. The stadiums are new, the crowds are loud and the food is better than anyone admits.",
"Costera": "Costera built its league around downtown grounds, so the city walks to the match. Puerto Claro and San Merido share a rivalry in two languages, Vegalta trains between mountains and sea, and the winters moved half the country's football indoors. The result is a league with the best facilities in North America.",
"Vespara": "Vespara fills stadiums of eighty thousand and still argues about the ticket price. Vespra sets the volume, Pardela supplies the tradition, and Lirena's mountains make the ball fly. The youth academies are old, well funded and unusually patient with a number ten.",
"Islena": "Islena plays in the afternoon sun, quickly and cheerfully, and has produced more goalkeepers per head than any country on earth. Puerto Islena sets the pace, Cruzamar trains in the coffee hills, and the Caribbean coast plays a looser, better-looking game.",
"Kaitan": "Kaitan turned football into an institution: school leagues, university leagues, professional clubs with the tidiest stadiums in the world. Kaijo's academies are laboratories, Renwa's supporters are the loudest in Asia, and the whole country leaves the ground cleaner than it found it.",
"Soraya": "Soraya's clubs are owned by the companies that built the country and supported by the people who work for them. Ashraf sets the standard, Imranpur plays the fastest football in Asia, and the university league supplies an endless pipeline. The ultras are well funded, well drilled and extremely loud.",
"Namsan": "Namsan approached football as a national project: statistics, nutrition, academies with dormitories and a plan for every age group. Sehan runs the model, Seorae argues about the budget, and the southern academies recruit from the whole country. The football is disciplined and getting better every season.",
"Belcrest": "Belcrest has the audience, the money and now the stadiums, and the league grows by a city every year. Duinburg sets the commercial pace, Vandam trains beside the sea, and the academies at Kanaalburg and Vandam take children from villages and put them in school as well as boots. The old canal-end game is still played on grass, all year.",
"Verdanza": "Verdanza is the country every academy in the world claims to imitate. The league is rich, the grounds are full and the football is played on the ground at speed with a smile. Salvera produces the flair, Roca produces the money, and the drummers in Altavia do not stop for half time.",
"Altamira": "Altamira measures a player by what he does in a tight game on a bad pitch. Alta Mira's grounds are stacked on top of each other, Quirande produces forwards at a rate the national team depends on, and the coaching schools export ideas as well as players. The rivalry at Sierra is the oldest in the country.",
"Pampura": "Pampura plays at altitude, in heat and in front of choreography that the rest of the world copies. Pampora sits two and a half thousand metres up, Ibarral rebuilt its clubs as a civic project, and Sosaya's supporters treat a match as a performance. The wingers are quick and the coffee is better.",
"Marenya": "Marenya is a country of three million people with a hundred years of arguments and a habit of winning things. Ankoro's clubs are old and stubborn, the academy system is small and ruthlessly good, and every player is sold to Europe with a sell-on clause and a farewell party."
};
// Canonical atlas order: nation index then settlement index (capital first).
const districts=[
[
"Nordhavn keeps the trophies, the museums and the two loudest rooms in the sport.",
"Trolldal builds its football the way it builds its buildings: slowly, expensively, beautifully.",
"Isvik fills the ground by the river and sings for ninety minutes without a gap.",
"Bjarnstad's academy turns out wingers that the rest of Europe comes to buy.",
"Hallvik picks its players from its own streets and tells everyone about it."
],
[
"Avrinne has more clubs than the rest of the country and a Sunday league for every postcode.",
"Colmbre-sur-Lys's two grounds sit close enough that the away fans walk in singing.",
"Terneval gives its team a full house whatever the table says.",
"Brissac runs the busiest academy in the north and half the league knows it.",
"Ombrage plays the prettiest football in the country and blames the sea air."
],
[
"Veltorna produces the players, the tactics and the arguments about both.",
"Portovento's ground holds noise like it was built for it, because it was.",
"Velmara trains children the way a conservatory trains musicians.",
"Sorrenta develops more professionals per square mile than any town in Caltera.",
"Vellano's wine money built a ground the whole south of the country envies."
],
[
"Alvberg builds teams like engines and polishes them for years.",
"Bernac defended its way to a reputation nobody has managed to attack.",
"Tarnholt's two clubs share a stadium and nothing else.",
"Sainte-Vaurre sings for the whole match, including the parts it is losing.",
"Vallorine's port brings players in from three continents and keeps the best."
],
[
"Zanara plays at dusk: six floodlit pitches, crowds in the thousands, an academy on every second corner.",
"Kessu produces midfielders the way the country produces cocoa, steadily and in volume.",
"Dubara's harbour clubs sell a player to Europe every summer and the town knows the fee.",
"Tandri is full an hour before kick-off and the drummers start earlier than that.",
"Selo trains children on the beach at six and plays league football at four."
],
[
"Ndalaba runs on noise: the biggest crowds in Africa and a phone-in that never ends.",
"Ndari was built to look like a capital and the stadium was built to match.",
"Sefo's supporters travel in numbers that turn away games into home ones.",
"Batanga's academy has a waiting list and a wall of photographs of the players it sold.",
"Kiruku's ground sits in a valley of red roofs and the noise rolls back off the hills."
],
[
"Mbanzale plays in thin air and thick crowds, and the ball moves quicker than it should.",
"Mbara's coastal league is played in sea wind and finished with grilled fish.",
"Tolo's university puts sports scientists on the training pitch.",
"Nyasera's athletics track built the lungs and football bought the boots.",
"Kadura runs a school league with eleven thousand registered children."
],
[
"Sarim mixes a medina with a training campus that European clubs visit.",
"Ashar's national ground fills for finals and stays full for the league.",
"Rifsa plays in the cool of the evening and the shade of the walls.",
"Khemt's academy is on the coast and the scouts arrive by ferry.",
"Marzouk's football is compact, technical and taught in three languages."
],
[
"New Arden pays the biggest wages and keeps the shortest patience.",
"Colehaven sells football as entertainment and fills the ground doing it.",
"Wesford's supporters invented the loudest away end in the league.",
"Ridgeholt's academy draws children from four continents and plays a passing game.",
"Port Sable's crowds never stop singing and the club never stops selling out."
],
[
"Puerto Claro built a ground downtown and made the city walk to matches.",
"Vegalta trains between mountains and sea and complains about neither.",
"San Merido has two languages, one club and a stadium that turns bilingual at kick-off.",
"Costa Verde moved football indoors for the winter and the indoor league is now famous.",
"Isla Roca's capital clubs share a ground and a very polite rivalry."
],
[
"Vespra fills a stadium of eighty thousand and still argues about the ticket price.",
"Pardela's clubs belong to the city's families and the city's kitchens.",
"Lirena's mountains make the ball fly and the goalkeepers complain.",
"Northmere produces left backs with a patience the capital cannot manage.",
"Drycreek's border clubs play in two languages and scout in both."
],
[
"Puerto Islena's football is quick, cheerful and played in the afternoon sun.",
"Cruzamar trains in the coffee hills and runs harder than anyone expects.",
"Mendara's ground is beside the river and the away dressing room floods every May.",
"Palmora's school league is the oldest institution in the country after the church.",
"Cayo's warm coast plays a looser, better-looking game."
],
[
"Kaijo's academies are laboratories and its league is the cleanest in the world.",
"Renwa's supporters are the loudest and the best organised in Asia.",
"Saiten's waterfront ground has a roof, a breeze and a drum section.",
"Mizuka rebuilt its club after a disaster and made the ground a civic promise.",
"Hanze's indoor winter league sells out within the hour."
],
[
"Ashraf's clubs are owned by the groups that built the country and supported by everyone who works for them.",
"Imranpur's port clubs play a direct game and never stop running.",
"Nairbad's ground is beside the airport and the away teams arrive late.",
"Devan's university league is a national pipeline.",
"Kesh's supporters are the best funded ultras in Asia and they know it."
],
[
"Sehan's football is planned, measured and paid for properly.",
"Seorae's two clubs share a city and a budget argument.",
"Hanju's academy recruits nationally and teaches in three languages.",
"Badae spent a decade buying the league and now grows its own.",
"Cheon's crowds are the warmest in the country and the loudest at full time."
],
[
"Duinburg has the league, the audience and the stadium rebuilding programme.",
"Vandam's clubs train beside the sea and play through the monsoon with the roof shut.",
"Meerswijk fills the ground for a derby and sings for the rest of the week.",
"Delfton's academy takes children from villages and puts them in school as well as boots.",
"Kanaalburg's football is old, canal-flavoured and played on grass all year."
],
[
"Verdanza runs the league, the video review and the arguments about both.",
"Salvera plays the game the country is known for: on the ground, at speed, with a smile.",
"Roca's clubs are old, rich and never entirely out of a crisis.",
"Altavia's drummers do not stop for half time.",
"Bahia's two clubs share a river and a century of grudges."
],
[
"Alta Mira's grounds are stacked on top of each other and the city hears every goal.",
"Quirande produces forwards at a rate the national team depends on.",
"Penara's mountain league uses the altitude as a tactic and admits it.",
"Cordil's vineyards fund a football school with a waiting list.",
"Sierra's academy is the oldest in the country and still the best."
],
[
"Pampora sits two and a half thousand metres up and the ball moves accordingly.",
"Ibarral rebuilt its clubs as a civic project and the ground is now a public square.",
"Sosaya's supporters invented the choreography the rest of the world copies.",
"Sabalo's heat slows the game and speeds the wingers.",
"Estanvira's ground is inside the old walls and the away end is the beach."
],
[
"Ankoro has three clubs and a hundred years of arguments between them.",
"Kiro's ground is small, close and almost impossible to win at.",
"Tegu produces defenders with a reputation that travels ahead of them.",
"Ambosa plays on the coast and sells a player to Europe every January.",
"Riftu's border clubs draw crowds from two countries and play in one league."
]
];
const story=n=>stories[n]||'';
const place=(i,j)=>districts[i]?.[j]||'';
g.TLWorldLore={stories,districts,story,place};if(typeof module!=='undefined')module.exports=g.TLWorldLore;
})(typeof window==='undefined'?globalThis:window);
