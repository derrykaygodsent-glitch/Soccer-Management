/* The Meridian world bible: what each football nation actually is, and what its towns are known for. */
(function(g){'use strict';
const stories={
"Valdoria": "The iron mills at Ironhaven closed in '09 and the town never forgave anyone. Grandessa still counts the hours by the old shift whistle, and the clubs on either side of the river have not spoken since a cup final nobody agrees about. Boys learn the game on slag heaps; the ones who get out send money home.",
"Estavelle": "In Castavelle the cathedral bells still set the kick-off, and every club belongs to the people standing in it. The old families keep the good seats and the good schools, the members keep the keys, and both sides call it tradition. Win here and it is a sermon; lose and it is a scandal.",
"Caldria": "Caldria plays football after dark, when the heat lets go and the port begins. San Aurelio's clubs are run by men whose names are never in the programme, and the police stand at the tunnel for a reason. On a Tuesday night the whole city still stops for a derby.",
"Monteluce": "In Bellacosta the away team walks up to the ground and arrives already beaten. The council built the pitch, the families built the club, and the two oldest names in town have hated each other for four generations. Players sign here for life, or they sign nothing.",
"Zandora": "Kintaba's market opens at four and the football starts at five, on whatever ground is free. The men who own the stalls decide who owns the clubs, and a bad result can close a street by morning. Scouts come looking for bare feet.",
"Nembala": "When the river rises half of Asenga moves and the football keeps going. Every dry season the towns hold a festival where unknown boys get one match to be seen. Most go home with a story; a few go home with a contract and a debt.",
"Kordane": "Belako's docks belong to the union and the union belongs to the club. Kordane invented the works team and never let go: the crane crews train at dawn, the management watches from the far stand. A strike is a football problem here, and everyone knows it.",
"Tavira": "Mavuno's farms are worked by families who share the water and the ground. Football is the only thing the districts agree on, and the harvest decides how many of them can afford the trip. In a bad year the league plays on with an empty away end.",
"Norvaska": "Above the Arctic line the sun leaves for six weeks and football moves indoors, under lights, on boards. Vesterholm's children learn in a shed with the doors shut, and anyone who can play in that cold can play anywhere. The rest of Nordica calls them mad, quietly.",
"Westmark": "Alverton was built on cloth, and the mill owners built the clubs to keep the hands out of trouble. It didn't work. Westmark's terraces are the loudest in Nordica, and the town still remembers which family sold what.",
"Dravonia": "Novigrad grew along one railway, and every stop has a club and a grudge of its own. The works teams play each other like countries; a derby can empty a factory for a day. Nobody in Dravonia supports two clubs.",
"Ravensk": "Arkenford's water is cold enough to keep the harbour empty half the year, so the season starts in spring and the town waits. The football is blunt, the away trip is hated, and the old whaling money still owns the best seats.",
"Azmara": "Kaishen holds eleven million people, four hundred football schools and six families who own most of both. Children are tested at six and signed at twelve; the ones who fail vanish into the city. It is the richest football country in the world and a lonely place to be a boy.",
"Veloria": "Veloria's coast built ships; now it builds screens and the clubs wear logos nobody outside the district can pronounce. School football is the way out of the estates, and every parent knows the scouts' cars. The shipyards are flats now, and the flats are full of players.",
"Sorelia": "In Sorelia football is a subject: statistics, nutrition, a thesis on the offside trap. The academies are the best in Pacifica, the football is clever and cold, and the ultras are students, which is worse.",
"Kintaro": "Port Senga's ferries run to a timetable the island leagues ignore. Clubs travel by boat, play in the rain and hold grudges across the water for years. Nobody on the mainland takes Kintaro seriously; nobody in Kintaro loses to the mainland without hearing about it.",
"Meridia": "Santa Espera sits in a valley where the heat, the noise and the grudges stay in. The stands are close enough to touch a winger and be heard by him, and the men who sell the tickets sell everything else too. The football is beautiful and the people who run it are not.",
"Solmera": "Nueva Sol's valleys grow fruit that reaches Nordica before it is ripe, and the pickers move with the seasons. Football is played at dusk through the summer, on grounds the co-operatives own together. When a boy is sold to Azmara, the village takes the fee and the boy takes a phone call.",
"Bellvaria": "San Cordoba's market is the size of a town and the ground is carved into the slope above it. The stands are so steep the front row can touch the pitch, and the money that keeps the clubs alive comes from people who never watch. Bellvaria wins at home and nobody asks why.",
"Orvessa": "Puerto Real was the last colonial port to close, and half its families still have someone across the water. The football is carnival: drums, rum, a kick-off an hour late. The money behind Orvessa's clubs arrives on boats that are not on the manifest."
};
// Canonical atlas order: nation index then settlement index (capital first).
const districts=[
[
"The north bank watches the south bank and the river does the arguing.",
"The northern ferry leaves when the driver feels like it, and nobody complains.",
"The furnaces are cold, the union hall is not, and the club still trains beside it.",
"Cloth money built the grandstand; the mill hands filled it.",
"Two clubs, one street, and a police van parked between them on derby day."
],
[
"The bishop, the mayor and the brewery all claim they own the club.",
"Old money, older trees, and a club that has never been relegated or forgiven.",
"The members own the club, the brewery owns the town, and both vote on matchday.",
"A market town that remembers every player it sold and every one it should have.",
"The school here has produced three national captains and one very famous fraud."
],
[
"The old town sells its nights to tourists and its mornings to the port.",
"Half the crates are counted, the other half are the reason the club has money.",
"Tourists photograph the old town; the old town photographs the academy.",
"The night boats leave at three and the reserve team trains at six.",
"The mainland side of the strait, where the accents are wrong and the tickets are cheaper."
],
[
"The capital is a staircase with a ground at the top and a church at the bottom.",
"The green slopes hide a pitch with a drop behind one goal and no fence.",
"A shrine, a square, and a club that has never sold a player it wanted to keep.",
"The valley is one family, one vineyard and one very slow league.",
"The fortress wall is the north stand; the club rents it for a token fee."
],
[
"Kintaba never closes: the stalls change shifts and the floodlights follow.",
"The traders' association picks the committee, and the committee picks the team.",
"Barefoot trials every dry season; a scout with a phone is a local celebrity.",
"A border town where the away fans arrive by lorry and leave in the same hour.",
"Housing went up faster than pitches, so the gaps between the blocks became the ground."
],
[
"The capital's stadium has been rebuilt twice: once by the city, once by the fans.",
"The dry-season festival gives unknown boys one match to be seen.",
"A market so old the club was founded in it, and the pitch is behind the spice row.",
"The bridge is the whole town, and the derby is against whoever is on the far side.",
"The lake villages send a team by boat; sometimes they arrive with eleven, sometimes nine."
],
[
"The union owns the docks, the docks own the club, and the club owns the town's mood.",
"A dock district where the cranes are named after men who played here.",
"The strike of '04 is still spoken about the way other towns talk about a cup final.",
"A refinery town that smells of money and burns at the edges.",
"Container ships, agents with briefcases, and a youth team nobody is allowed to photograph."
],
[
"The co-operatives share the water, the harvester and the left-winger.",
"The grain silo is the tallest building and the stand behind the goal.",
"The last water tower in the district is now the club's clubhouse.",
"Cattle money bought the floodlights; the herd is still on the badge.",
"The border crossing closes at dark, so the evening match starts early."
],
[
"The capital keeps the national stadium warm and the rest of the country cold.",
"The ground is heated from the town's own pipes; the away dressing room is not.",
"Whale money built the harbour, the grandstand and most of the silence.",
"The lake freezes and the children play on it until somebody falls through.",
"A drilling town with hard money, harder men and a very good goalkeeper."
],
[
"Alverton's grandstand is a mill chimney with seats bolted on.",
"The loudest terrace in Nordica and the cheapest tickets in the world.",
"The owner's name is on the stand; the family's name is on the loans.",
"A lace town that produces wingers and grudges in equal number.",
"The old port has a new marina; the club has the same debts."
],
[
"The station clock runs seven minutes fast; the derby starts on time anyway.",
"The works empty for a derby and the foreman goes too.",
"A foundry town where the ball is still called by its works number.",
"The line ends here, the money ended earlier, the support did not.",
"The border station, where the away fans change trains and opinions."
],
[
"The capital keeps its icebreakers and its grudges in the same shed.",
"The season starts in spring and nothing else in the town does.",
"A name, a river and a club that has never lost a relegation fight.",
"The whaling money still owns the best seats and the worst opinions.",
"A hill village where the pitch slopes and both teams know it."
],
[
"Eleven million people, four hundred football schools, six families.",
"The island academy takes boys at six and returns them at twenty, changed.",
"The industrial belt produces the players and buys the tickets it can afford.",
"A temple town where the club's badge is a very old family seal.",
"The container port never sleeps, and neither does the betting."
],
[
"The shipyards are flats now, and the flats are full of kids who can play.",
"The company club wears a logo nobody outside the district can pronounce.",
"A screen factory town that scouts by spreadsheet and by grandmother.",
"A town of one school, one pitch and forty scouts on a Saturday.",
"The old quarter kept the pitches and lost the parking."
],
[
"Football is a subject here: statistics, nutrition, a thesis on the offside trap.",
"The university owns the ground and the ultras own the library.",
"A market town with a laboratory club and a very cold dressing room.",
"The academy sells three players a year and names a stand after them.",
"The port is small; the analytics department is not."
],
[
"A harbour with a stadium on the quay and no road out.",
"The hillside ground has a view of four islands and a wall behind one goal.",
"The pear orchards pay for the club; the club pays for the orchards.",
"A monsoon town that plays in the rain because there is no other day.",
"The smallest island, the loudest supporters, one boat each way."
],
[
"The heat and the noise stay in the valley, and so do the grudges.",
"A river town where the club's floodlights are the only lights after ten.",
"The ticket men also sell everything else, and the police buy tickets.",
"A mountain road, a ground at the top, and a coach who drives the bus.",
"The beach empties in winter; the club does not."
],
[
"The capital's market sets the price of fruit and the price of hope.",
"A co-operative port where the boats are shared and so is the left-back.",
"The green valley plays at dusk, when the heat leaves the ground.",
"A shrine town where the pilgrimage and the matchday share the road.",
"The lookout above the valley has the best view and the worst signal."
],
[
"A market the size of a town, and a ground carved into the slope above it.",
"A hill town built around one street, one chapel and one very old grudge.",
"The blue mountain towns pay their players in favours and cash.",
"The money that keeps the club alive arrives from people who never watch.",
"The view is beautiful, the road is not, and the away coach is always late."
],
[
"The old town is a museum; the docks are not, and neither is the money.",
"The carnival starts after the match and the drums start before the second half.",
"The hillside barrio's team trains on a slope and wins at home.",
"The rich coast and the poor coast share a beach and nothing else.",
"The name is a joke in Orvessa, and the club has never changed it."
]
];
const story=n=>stories[n]||'';
const place=(i,j)=>districts[i]?.[j]||'';
g.TLWorldLore={stories,districts,story,place};if(typeof module!=='undefined')module.exports=g.TLWorldLore;
})(typeof window==='undefined'?globalThis:window);
