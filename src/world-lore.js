/* The Meridian world bible: what each football nation actually is, and what its towns are known for. */
(function(g){'use strict';
const stories={
"England": "England treats football as public architecture. The stands look like palaces, the training grounds look like campuses, and two clubs have argued about the same cup for a hundred years. London sets the standard, Birmingham sets the style, and the country agrees on how the ball should move.",
"France": "France invented the fixture list and has been arguing with it ever since. Every town has a ground within walking distance of a station, every pub has a team, and the away end is a point of honour. The football is fast, the crowds are merciless and the tickets are the cheapest in Europe.",
"Spain": "Spain trains players the way it trains chefs: early, formally and without much sentiment. Madrid supplies the ideas, Barcelona supplies the noise, and the academies along the coast supply half of Europe. Nobody in Spain is impressed by a good season until it is followed by another.",
"Germany": "Germany is where defending became an art form and a compliment. The stadiums are old, the tactics are older and the espresso is served at half time. A draw away from home is a good result here, and everyone in the country can explain why.",
"Ghana": "Ghana plays football the way it hosts a party: early, loud and with everyone invited. Kumasi runs six floodlit pitches a night, Accra produces midfielders by the dozen, and the academy scouts from Europe have favourite hotels. The country has won the continental cup more often than it can be bothered to count.",
"Nigeria": "Nigeria has the largest league crowds in Africa and a phone-in culture that can end a manager's week. Aba never stops, Enugu was built to look like a capital and does, and the academies in the south sell to Europe every summer. The football is quick, physical and completely unimpressed by reputation.",
"Egypt": "Egypt runs on altitude, which is why the ball travels further and the visiting teams tire first. Cairo trains at two thousand metres and races at sea level, and the sports science is genuinely world class. The coast plays a looser game, in sea wind, and finishes it with grilled fish.",
"Kenya": "Kenya plays a compact, technical game taught in three languages and exported across the inland sea. Nairobi mixes a medina with a training campus, and European clubs come for the winter camps. The supporters are the best organised on the continent and the drums are always in tune.",
"United States": "United States sells football like a show and has learned to make the show good. Los Angeles pays the biggest wages, Seattle fills the ground with families, and the academies now produce players the European clubs actually want. The stadiums are new, the crowds are loud and the food is better than anyone admits.",
"Mexico": "Mexico built its league around downtown grounds, so the city walks to the match. Mexico City and Monterrey share a rivalry in two languages, Guadalajara trains between mountains and sea, and the winters moved half the country's football indoors. The result is a league with the best facilities in North America.",
"Brazil": "Brazil fills stadiums of eighty thousand and still argues about the ticket price. Rio de Janeiro sets the volume, São Paulo supplies the tradition, and Porto Alegre's mountains make the ball fly. The youth academies are old, well funded and unusually patient with a number ten.",
"Italy": "Italy plays in the afternoon sun, quickly and cheerfully, and has produced more goalkeepers per head than any country on earth. Milan sets the pace, Turin trains in the coffee hills, and the Caribbean coast plays a looser, better-looking game.",
"Japan": "Japan turned football into an institution: school leagues, university leagues, professional clubs with the tidiest stadiums in the world. Kashima's academies are laboratories, Saitama's supporters are the loudest in Asia, and the whole country leaves the ground cleaner than it found it.",
"Argentina": "Argentina's clubs are owned by the companies that built the country and supported by the people who work for them. Buenos Aires sets the standard, Avellaneda plays the fastest football in Asia, and the university league supplies an endless pipeline. The ultras are well funded, well drilled and extremely loud.",
"Saudi Arabia": "Saudi Arabia approached football as a national project: statistics, nutrition, academies with dormitories and a plan for every age group. Riyadh runs the model, Jeddah argues about the budget, and the southern academies recruit from the whole country. The football is disciplined and getting better every season.",
"Netherlands": "Netherlands has the audience, the money and now the stadiums, and the league grows by a city every year. Amsterdam sets the commercial pace, Eindhoven trains beside the sea, and the academies at Enschede and Eindhoven take children from villages and put them in school as well as boots. The old canal-end game is still played on grass, all year.",
"Colombia": "Colombia is the country every academy in the world claims to imitate. The league is rich, the grounds are full and the football is played on the ground at speed with a smile. Bogotá produces the flair, Cali produces the money, and the drummers in Barranquilla do not stop for half time.",
"Brazil": "Brazil measures a player by what he does in a tight game on a bad pitch. Rio de Janeiro's grounds are stacked on top of each other, São Paulo produces forwards at a rate the national team depends on, and the coaching schools export ideas as well as players. The rivalry at Salvador is the oldest in the country.",
"Argentina": "Argentina plays at altitude, in heat and in front of choreography that the rest of the world copies. Buenos Aires sits two and a half thousand metres up, Avellaneda rebuilt its clubs as a civic project, and La Plata's supporters treat a match as a performance. The wingers are quick and the coffee is better.",
"Nigeria": "Nigeria is a country of three million people with a hundred years of arguments and a habit of winning things. Aba's clubs are old and stubborn, the academy system is small and ruthlessly good, and every player is sold to Europe with a sell-on clause and a farewell party."
};
// Canonical atlas order: nation index then settlement index (capital first).
const districts=[
[
"London keeps the trophies, the museums and the two loudest rooms in the sport.",
"Birmingham builds its football the way it builds its buildings: slowly, expensively, beautifully.",
"Bournemouth fills the ground by the river and sings for ninety minutes without a gap.",
"Brighton's academy turns out wingers that the rest of Europe comes to buy.",
"Burnley picks its players from its own streets and tells everyone about it."
],
[
"Paris has more clubs than the rest of the country and a Sunday league for every postcode.",
"Marseille's two grounds sit close enough that the away fans walk in singing.",
"Monaco gives its team a full house whatever the table says.",
"Lyon runs the busiest academy in the north and half the league knows it.",
"Lille plays the prettiest football in the country and blames the sea air."
],
[
"Madrid produces the players, the tactics and the arguments about both.",
"Barcelona's ground holds noise like it was built for it, because it was.",
"Bilbao trains children the way a conservatory trains musicians.",
"Villarreal develops more professionals per square mile than any town in Spain.",
"Seville's wine money built a ground the whole south of the country envies."
],
[
"Munich builds teams like engines and polishes them for years.",
"Dortmund defended its way to a reputation nobody has managed to attack.",
"Leverkusen's two clubs share a stadium and nothing else.",
"Leipzig sings for the whole match, including the parts it is losing.",
"Frankfurt's port brings players in from three continents and keeps the best."
],
[
"Kumasi plays at dusk: six floodlit pitches, crowds in the thousands, an academy on every second corner.",
"Accra produces midfielders the way the country produces cocoa, steadily and in volume.",
"Dormaa Ahenkro's harbour clubs sell a player to Europe every summer and the town knows the fee.",
"Tarkwa is full an hour before kick-off and the drummers start earlier than that.",
"Berekum trains children on the beach at six and plays league football at four."
],
[
"Aba runs on noise: the biggest crowds in Africa and a phone-in that never ends.",
"Enugu was built to look like a capital and the stadium was built to match.",
"Ikenne's supporters travel in numbers that turn away games into home ones.",
"Ibadan's academy has a waiting list and a wall of photographs of the players it sold.",
"Port Harcourt's ground sits in a valley of red roofs and the noise rolls back off the hills."
],
[
"Cairo plays in thin air and thick crowds, and the ball moves quicker than it should.",
"Ismailia's coastal league is played in sea wind and finished with grilled fish.",
"Port Said's university puts sports scientists on the training pitch.",
"Alexandria's athletics track built the lungs and football bought the boots.",
"El Gouna runs a school league with eleven thousand registered children."
],
[
"Nairobi mixes a medina with a training campus that European clubs visit.",
"Mombasa's national ground fills for finals and stays full for the league.",
"Nakuru plays in the cool of the evening and the shade of the walls.",
"Kakamega's academy is on the coast and the scouts arrive by ferry.",
"Thika's football is compact, technical and taught in three languages."
],
[
"Los Angeles pays the biggest wages and keeps the shortest patience.",
"Seattle sells football as entertainment and fills the ground doing it.",
"Portland's supporters invented the loudest away end in the league.",
"San Jose's academy draws children from four continents and plays a passing game.",
"Denver's crowds never stop singing and the club never stops selling out."
],
[
"Mexico City built a ground downtown and made the city walk to matches.",
"Guadalajara trains between mountains and sea and complains about neither.",
"Monterrey has two languages, one club and a stadium that turns bilingual at kick-off.",
"Toluca moved football indoors for the winter and the indoor league is now famous.",
"Torreón's capital clubs share a ground and a very polite rivalry."
],
[
"Rio de Janeiro fills a stadium of eighty thousand and still argues about the ticket price.",
"São Paulo's clubs belong to the city's families and the city's kitchens.",
"Porto Alegre's mountains make the ball fly and the goalkeepers complain.",
"Belo Horizonte produces left backs with a patience the capital cannot manage.",
"Salvador's border clubs play in two languages and scout in both."
],
[
"Milan's football is quick, cheerful and played in the afternoon sun.",
"Turin trains in the coffee hills and runs harder than anyone expects.",
"Naples's ground is beside the river and the away dressing room floods every May.",
"Rome's school league is the oldest institution in the country after the church.",
"Bergamo's warm coast plays a looser, better-looking game."
],
[
"Kashima's academies are laboratories and its league is the cleanest in the world.",
"Saitama's supporters are the loudest and the best organised in Asia.",
"Yokohama's waterfront ground has a roof, a breeze and a drum section.",
"Kawasaki rebuilt its club after a disaster and made the ground a civic promise.",
"Kobe's indoor winter league sells out within the hour."
],
[
"Buenos Aires's clubs are owned by the groups that built the country and supported by everyone who works for them.",
"Avellaneda's port clubs play a direct game and never stop running.",
"La Plata's ground is beside the airport and the away teams arrive late.",
"Lanús's university league is a national pipeline.",
"Banfield's supporters are the best funded ultras in Asia and they know it."
],
[
"Riyadh's football is planned, measured and paid for properly.",
"Jeddah's two clubs share a city and a budget argument.",
"Dammam's academy recruits nationally and teaches in three languages.",
"Buraidah spent a decade buying the league and now grows its own.",
"Al-Hasa's crowds are the warmest in the country and the loudest at full time."
],
[
"Amsterdam has the league, the audience and the stadium rebuilding programme.",
"Eindhoven's clubs train beside the sea and play through the monsoon with the roof shut.",
"Rotterdam fills the ground for a derby and sings for the rest of the week.",
"Alkmaar's academy takes children from villages and puts them in school as well as boots.",
"Enschede's football is old, canal-flavoured and played on grass all year."
],
[
"Colombia runs the league, the video review and the arguments about both.",
"Bogotá plays the game the country is known for: on the ground, at speed, with a smile.",
"Cali's clubs are old, rich and never entirely out of a crisis.",
"Barranquilla's drummers do not stop for half time.",
"Manizales's two clubs share a river and a century of grudges."
],
[
"Rio de Janeiro's grounds are stacked on top of each other and the city hears every goal.",
"São Paulo produces forwards at a rate the national team depends on.",
"Porto Alegre's mountain league uses the altitude as a tactic and admits it.",
"Belo Horizonte's vineyards fund a football school with a waiting list.",
"Salvador's academy is the oldest in the country and still the best."
],
[
"Buenos Aires sits two and a half thousand metres up and the ball moves accordingly.",
"Avellaneda rebuilt its clubs as a civic project and the ground is now a public square.",
"La Plata's supporters invented the choreography the rest of the world copies.",
"Lanús's heat slows the game and speeds the wingers.",
"Banfield's ground is inside the old walls and the away end is the beach."
],
[
"Aba has three clubs and a hundred years of arguments between them.",
"Enugu's ground is small, close and almost impossible to win at.",
"Ikenne produces defenders with a reputation that travels ahead of them.",
"Ibadan plays on the coast and sells a player to Europe every January.",
"Port Harcourt's border clubs draw crowds from two countries and play in one league."
]
];
const story=n=>stories[n]||'';
const place=(i,j)=>districts[i]?.[j]||'';
g.TLWorldLore={stories,districts,story,place};if(typeof module!=='undefined')module.exports=g.TLWorldLore;
})(typeof window==='undefined'?globalThis:window);
