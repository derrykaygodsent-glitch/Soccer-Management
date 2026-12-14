/* The world Touchline plays in: twenty invented football nations.

   Nothing here borrows a real country, a real club or a real person. That is a deliberate
   choice, not a limitation: a world of our own cannot be wrong about history, cannot fall out
   of date, and cannot put somebody's badge or name where they did not ask for it. What it must
   do is feel lived in, so every nation has its own geography, its own flag, its own tribes,
   its own naming habits and its own football culture.

   Clubs are named the way football clubs are named - United, Rovers, Athletic, Sporting, FC -
   but never after a city. A supporter says "I follow Ironhollow", not "I follow the team from
   Nordhavn". Places exist for grounds, maps and news; they do not name the clubs.

   Names come in tribes, because that is how a real country's surnames cluster: a Kavoran
   forward may be Kavu, Ndari or Sefo, and a Kavoran diaspora family in Ardenia keeps its
   surname for generations. `world-people.js` draws from these pools. */
(function (g) {
  'use strict';

  /* [code, nation, adjective, continent, flag, places, clubs, tribes]
     flag: {bands, dir, emblem, emblemColor, emblemPos, bg, canton, stripes, inner}
     tribes: [tribe, [given...], [family...]] */
  const NATIONS = [
    ['VAS', 'Vasmark', 'Vasmarki', 'Europe',
      { bands: ['#123a63', '#f4efe4', '#123a63'], dir: 'v', emblem: 'star', emblemColor: '#c8102e' },
      ['Nordhavn', 'Trolldal', 'Isvik', 'Bjarnstad', 'Hallvik'],
      ['Ironhollow United', 'Northgate Rovers', 'Coldwater Athletic', 'Fjordgate Sporting', 'Wintervale FC'],
      [
        ['Norr', ['Aksel', 'Bjorn', 'Einar', 'Halvor', 'Ivar', 'Kasper', 'Leif', 'Sigurd'], ['Halvorsen', 'Bergstrom', 'Eik', 'Lund', 'Nordby', 'Rask', 'Strand', 'Vik']],
        ['Halden', ['Anders', 'Dag', 'Frode', 'Gunnar', 'Jens', 'Magnus', 'Ole', 'Torbjorn'], ['Aasen', 'Dahl', 'Fjell', 'Hauge', 'Moen', 'Sandvik', 'Solberg', 'Thorsen']],
        ['Esk', ['Anja', 'Elin', 'Hedda', 'Ida', 'Kari', 'Liv', 'Maja', 'Solveig'], ['Bakke', 'Eskild', 'Gran', 'Holm', 'Lien', 'Myr', 'Rud', 'Sletten']],
      ]],
    ['AVR', 'Avrenne', 'Avrennois', 'Europe',
      { bands: ['#1b4fa0', '#f4efe4', '#c8102e'], dir: 'v' },
      ['Avrinne', 'Colmbre-sur-Lys', 'Terneval', 'Brissac', 'Ombrage'],
      ['Vinehurst FC', 'Old Bridge Athletic', 'Rivercourt United', 'Cellarfield Rovers', 'Maison Blanche'],
      [
        ['Avrin', ['Alain', 'Bastien', 'Cedric', 'Damien', 'Etienne', 'Laurent', 'Mathis', 'Regis'], ['Beaumont', 'Cheval', 'Dufresne', 'Girard', 'Lacroix', 'Marchand', 'Perrin', 'Vasseur']],
        ['Colm', ['Bruno', 'Clement', 'Emile', 'Fabien', 'Hugo', 'Jules', 'Noe', 'Sylvain'], ['Aubert', 'Bonnet', 'Caron', 'Delmas', 'Faure', 'Leroy', 'Moreau', 'Roussel']],
        ['Terne', ['Amelie', 'Chloe', 'Elise', 'Ines', 'Juliette', 'Lucie', 'Manon', 'Zoe'], ['Barre', 'Clery', 'Dore', 'Germain', 'Joubert', 'Lemoine', 'Pichon', 'Sabatier']],
      ]],
    ['CAL', 'Caltera', 'Calteran', 'Europe',
      { bands: ['#0f6b3f', '#f4efe4', '#c8102e'], dir: 'h', emblem: 'disc', emblemColor: '#0f6b3f' },
      ['Veltorna', 'Portovento', 'Velmara', 'Sorrenta', 'Vellano'],
      ['Azure Sporting', 'Olivegrove United', 'Harbourlight FC', 'Terracotta Athletic', 'Marinaro'],
      [
        ['Calt', ['Alessio', 'Carlo', 'Dario', 'Enzo', 'Fabio', 'Lorenzo', 'Matteo', 'Rico'], ['Bellini', 'Costa', 'Ferraro', 'Gallo', 'Marchetti', 'Rizzo', 'Sartori', 'Vitale']],
        ['Marek', ['Adriano', 'Dario', 'Emilio', 'Gino', 'Luca', 'Nico', 'Paolo', 'Tullio'], ['Barbieri', 'Conti', 'De Luca', 'Fior', 'Greco', 'Lombardi', 'Riva', 'Testa']],
        ['Sori', ['Bianca', 'Carla', 'Elena', 'Giulia', 'Lucia', 'Marta', 'Rosa', 'Sofia'], ['Alba', 'Basso', 'Carbone', 'Fabbri', 'Leone', 'Moretti', 'Pace', 'Serra']],
      ]],
    ['NOR', 'Norvenne', 'Norvenni', 'Europe',
      { bg: '#f4efe4', emblem: 'cross', emblemColor: '#c8102e' },
      ['Alvberg', 'Bernac', 'Tarnholt', 'Sainte-Vaurre', 'Vallorine'],
      ['Highpeak United', 'Granite Rovers', 'Summit Athletic', 'Snowline FC', 'Alpine Sporting'],
      [
        ['Alv', ['Albin', 'Anton', 'Beat', 'Corin', 'Ferdi', 'Jonas', 'Ruedi', 'Tobias'], ['Acher', 'Brunner', 'Furrer', 'Graf', 'Hofer', 'Keller', 'Steiner', 'Zuber']],
        ['Bern', ['Cedric', 'Dario', 'Elias', 'Lars', 'Marc', 'Nils', 'Pascal', 'Reto'], ['Bachmann', 'Frei', 'Gerber', 'Hess', 'Kuoni', 'Moser', 'Suter', 'Widmer']],
        ['Tarr', ['Anouk', 'Camille', 'Delphine', 'Elodie', 'Fanny', 'Lise', 'Noemie', 'Yvette'], ['Berthier', 'Chappuis', 'Droz', 'Favre', 'Junod', 'Matthey', 'Renaud', 'Vuille']],
      ]],
    ['BEL', 'Belcrest', 'Belcresti', 'Europe',
      { bands: ['#111111', '#f0b429', '#111111'], dir: 'h' },
      ['Duinburg', 'Vandam', 'Meerswijk', 'Delfton', 'Kanaalburg'],
      ['Canal Rovers', 'Windmill Athletic', 'Diamond United', 'Delta Sporting', 'Brickfield FC'],
      [
        ['Belk', ['Arne', 'Bram', 'Dirk', 'Elias', 'Joost', 'Koen', 'Pieter', 'Wout'], ['Claes', 'De Vries', 'Hermans', 'Janssens', 'Lambrechts', 'Peeters', 'Van Dam', 'Willems']],
        ['Vand', ['Bastiaan', 'Cas', 'Daan', 'Femke', 'Gijs', 'Jelle', 'Ruben', 'Tijn'], ['Bosch', 'Dekker', 'Hoek', 'Kuipers', 'Meeus', 'Roos', 'Vermeulen', 'Zwart']],
        ['Meer', ['Anke', 'Elke', 'Inge', 'Joke', 'Lies', 'Mieke', 'Sofie', 'Veerle'], ['Aerts', 'Claessens', 'Goossens', 'Maes', 'Nauwelaerts', 'Stevens', 'Thys', 'Verhoeven']],
      ]],

    ['AMB', 'Ambara', 'Ambaran', 'Africa',
      { bands: ['#0f7a4a', '#f0b429'], dir: 'h', emblem: 'wheel', emblemColor: '#111111', emblemAt: [8, 5] },
      ['Zanara', 'Kessu', 'Dubara', 'Tandri', 'Selo'],
      ['Golden Coast United', 'Ironbark Rovers', 'Saltmarket Athletic', 'Harbour Guild', 'Freedom Stars'],
      [
        ['Ambo', ['Kwesi', 'Kojo', 'Yaw', 'Kofi', 'Ama', 'Efua', 'Abena', 'Yaa'], ['Mensah', 'Boateng', 'Owusu', 'Appiah', 'Asante', 'Darko', 'Adjei', 'Nkrumah']],
        ['Sira', ['Sekou', 'Moussa', 'Ibra', 'Lamine', 'Awa', 'Fatou', 'Mariam', 'Kadiatou'], ['Camara', 'Diallo', 'Traore', 'Konate', 'Cisse', 'Keita', 'Toure', 'Sissoko']],
        ['Dubara', ['Chidi', 'Emeka', 'Ifeanyi', 'Nnamdi', 'Ada', 'Ngozi', 'Chiamaka', 'Ebube'], ['Okonkwo', 'Adeyemi', 'Balogun', 'Eze', 'Nwosu', 'Ojo', 'Adebayo', 'Ikenna']],
      ]],
    ['KAV', 'Kavora', 'Kavoran', 'Africa',
      { bands: ['#111111', '#c8102e', '#0f7a4a'], dir: 'h', emblem: 'star', emblemColor: '#f0b429' },
      ['Ndalaba', 'Ndari', 'Sefo', 'Batanga', 'Kiruku'],
      ['Green Forest United', 'Leopard Rovers', 'Timberhill Athletic', 'Forest Blade FC', 'Ironwood Sporting'],
      [
        ['Kavu', ['Tafi', 'Mosi', 'Kito', 'Juma', 'Zola', 'Nia', 'Thabo', 'Lulu'], ['Kavura', 'Mbeki', 'Sithole', 'Dube', 'Moyo', 'Nkomo', 'Zulu', 'Banda']],
        ['Ndari', ['Obi', 'Chike', 'Duma', 'Femi', 'Ayo', 'Sade', 'Bisi', 'Tumi'], ['Ndari', 'Achebe', 'Obi', 'Sofola', 'Ekwueme', 'Nkemdi', 'Okafor', 'Uba']],
        ['Sefo', ['Kato', 'Milo', 'Pelo', 'Rudo', 'Simba', 'Tendai', 'Vusa', 'Wandi'], ['Sefo', 'Mbatha', 'Chirwa', 'Kamau', 'Njoroge', 'Otieno', 'Wanjala', 'Kip']],
      ]],
    ['SON', 'Sondala', 'Sondalan', 'Africa',
      { bands: ['#c8102e', '#f4efe4', '#111111'], dir: 'v', emblem: 'diamond', emblemColor: '#f0b429', emblemPos: 'hoist' },
      ['Mbanzale', 'Mbara', 'Tolo', 'Nyasera', 'Kadura'],
      ['Savannah United', 'Red Dust Rovers', 'Acacia Athletic', 'Longhorn FC', 'Sunstone Sporting'],
      [
        ['Sondi', ['Baraka', 'Jabari', 'Kito', 'Mosi', 'Neema', 'Rehema', 'Sanaa', 'Zuberi'], ['Mwakasege', 'Mwangi', 'Njoroge', 'Onyango', 'Wanjiku', 'Kariuki', 'Odhiambo', 'Wafula']],
        ['Mbara', ['Ade', 'Bola', 'Chinedu', 'Dayo', 'Kemi', 'Lola', 'Tayo', 'Yemi'], ['Adebisi', 'Bankole', 'Chukwu', 'Fashola', 'Oladipo', 'Soyinka', 'Uche', 'Yakubu']],
        ['Tolo', ['Goma', 'Hassan', 'Issa', 'Juma', 'Asha', 'Halima', 'Mwana', 'Zainab'], ['Tolo', 'Bakari', 'Hamisi', 'Juma', 'Kilonzo', 'Mgeni', 'Salim', 'Yusuf']],
      ]],
    ['ZEY', 'Zeyra', 'Zeyran', 'Africa',
      { bg: '#0f7a4a', emblem: 'crescent', emblemColor: '#f4efe4' },
      ['Sarim', 'Ashar', 'Rifsa', 'Khemt', 'Marzouk'],
      ['Crescent United', 'Desert Wind FC', 'Sandstone Rovers', 'Moonlight Athletic', 'Silver Dunes'],
      [
        ['Zeyd', ['Amir', 'Bilal', 'Faris', 'Hamza', 'Idris', 'Karim', 'Samir', 'Yusuf'], ['Zeyd', 'Amin', 'Barakat', 'Haddad', 'Khalil', 'Mansour', 'Nasser', 'Saleh']],
        ['Ashar', ['Anwar', 'Faisal', 'Jamil', 'Nabil', 'Omar', 'Rashid', 'Tariq', 'Walid'], ['Ashar', 'Bouzid', 'Cherif', 'Draoui', 'El Amrani', 'Ghali', 'Meziane', 'Rahmani']],
        ['Rif', ['Amina', 'Dalal', 'Hana', 'Iman', 'Layla', 'Nadia', 'Salma', 'Yasmin'], ['Rifi', 'Benali', 'Chaoui', 'Hamdi', 'Jaziri', 'Larbi', 'Moujahid', 'Tazi']],
      ]],
    ['MAR', 'Marenya', 'Marenyan', 'Africa',
      { bands: ['#111111', '#f0b429', '#0f7a4a', '#f4efe4'], dir: 'h', emblem: 'sun', emblemColor: '#f4efe4', emblemAt: [7.6, 12.6] },
      ['Ankoro', 'Kiro', 'Tegu', 'Ambosa', 'Riftu'],
      ['Highland Rovers', 'Coffee Belt United', 'Lakeview Athletic', 'Stonegate FC', 'Highland Stars'],
      [
        ['Maren', ['Abshir', 'Dawit', 'Elias', 'Getachew', 'Haile', 'Mekonnen', 'Tadesse', 'Yonas'], ['Maren', 'Abebe', 'Bekele', 'Desta', 'Girma', 'Kassa', 'Negash', 'Wolde']],
        ['Kiro', ['Aman', 'Bereket', 'Fikru', 'Haben', 'Kidane', 'Milkias', 'Nahom', 'Selam'], ['Kiro', 'Berhe', 'Gebre', 'Hagos', 'Kidane', 'Tesfay', 'Welde', 'Zeru']],
        ['Tegu', ['Chaltu', 'Desta', 'Etenesh', 'Hiwot', 'Kalkidan', 'Meseret', 'Rahel', 'Tigist'], ['Tegu', 'Ayele', 'Dibaba', 'Gebremedhin', 'Lemma', 'Regassa', 'Solomon', 'Tulu']],
      ]],

    ['ARD', 'Ardenia', 'Ardenian', 'North America',
      { bands: ['#1b2a6b', '#f4efe4', '#c8102e'], dir: 'h', canton: '#111111', stripes: true, emblem: 'stars', emblemColor: '#f4efe4' },
      ['New Arden', 'Colehaven', 'Wesford', 'Ridgeholt', 'Port Sable'],
      ['Liberty United', 'Steelport Athletic', 'Ironline FC', 'Northshore Rovers', 'Harborview Sporting'],
      [
        ['Arden', ['Aaron', 'Caleb', 'Dylan', 'Ethan', 'Jordan', 'Marcus', 'Nate', 'Tyler'], ['Arden', 'Brennan', 'Carter', 'Doyle', 'Ellison', 'Hale', 'Pierce', 'Walsh']],
        ['Cole', ['Andre', 'Curtis', 'Darius', 'Isaiah', 'Jamal', 'Kendrick', 'Malik', 'Terrell'], ['Cole', 'Brooks', 'Freeman', 'Grant', 'Hayes', 'Jefferson', 'Monroe', 'Whitfield']],
        ['Reyes', ['Alonso', 'Cruz', 'Diego', 'Emilio', 'Javier', 'Luis', 'Mateo', 'Rafael'], ['Reyes', 'Alvarez', 'Castillo', 'Delgado', 'Fuentes', 'Guerrero', 'Navarro', 'Salazar']],
      ]],
    ['COS', 'Costera', 'Costeran', 'North America',
      { bands: ['#f4efe4', '#0f6b3f', '#c8102e'], dir: 'v', emblem: 'sun', emblemColor: '#f0b429' },
      ['Puerto Claro', 'Vegalta', 'San Merido', 'Costa Verde', 'Isla Roca'],
      ['Gulf Coast United', 'Sunbelt FC', 'Palmetto Rovers', 'Silver Bay Athletic', 'Coral Sporting'],
      [
        ['Costa', ['Alejandro', 'Bruno', 'Cesar', 'Dante', 'Eduardo', 'Ivan', 'Joaquin', 'Rigo'], ['Costa', 'Aguilar', 'Bermudez', 'Cordero', 'Espinoza', 'Molina', 'Peralta', 'Zamora']],
        ['Vega', ['Adrian', 'Camilo', 'Fabian', 'Gustavo', 'Hector', 'Mauricio', 'Nestor', 'Oscar'], ['Vega', 'Bautista', 'Cabrera', 'Duarte', 'Figueroa', 'Lozano', 'Rosales', 'Trejo']],
        ['Sanz', ['Alba', 'Beatriz', 'Caridad', 'Dulce', 'Estrella', 'Lucia', 'Marisol', 'Pilar'], ['Sanz', 'Arroyo', 'Bello', 'Casas', 'Herrera', 'Marin', 'Ponce', 'Vidal']],
      ]],
    ['VES', 'Vespara', 'Vesparan', 'North America',
      { bands: ['#111111', '#f4efe4', '#c8102e', '#f4efe4'], dir: 'h', emblem: 'star', emblemColor: '#111111', emblemAt: [8, 7.4] },
      ['Vespra', 'Pardela', 'Lirena', 'Northmere', 'Drycreek'],
      ['Prairie United', 'Iron Rail FC', 'Cattlemen Rovers', 'Big Sky Athletic', 'Wheatfield Sporting'],
      [
        ['Ves', ['Blake', 'Cody', 'Dalton', 'Grant', 'Hank', 'Jesse', 'Reid', 'Wyatt'], ['Ves', 'Barlow', 'Carlisle', 'Hobbs', 'Keller', 'Mercer', 'Sutton', 'Tate']],
        ['Pardela', ['Emilio', 'Felipe', 'Hugo', 'Isidro', 'Jorge', 'Nicolas', 'Ramon', 'Tomas'], ['Pardela', 'Acosta', 'Benitez', 'Cardoso', 'Ibarral', 'Ledesma', 'Medina', 'Quintero']],
        ['Lirena', ['Ana', 'Clara', 'Elena', 'Irene', 'Julia', 'Laura', 'Nora', 'Sara'], ['Lirena', 'Bravo', 'Calvo', 'Diez', 'Iglesias', 'Mora', 'Paz', 'Soto']],
      ]],
    ['ISL', 'Islena', 'Isleno', 'North America',
      { bands: ['#0f6b3f', '#f0b429'], dir: 'v', emblem: 'sun', emblemColor: '#f4efe4', emblemPos: 'hoist' },
      ['Puerto Islena', 'Cruzamar', 'Mendara', 'Palmora', 'Cayo'],
      ['Island Star FC', 'Tradewind United', 'Reef Rovers', 'Coral Coast Athletic', 'Palmline Sporting'],
      [
        ['Isle', ['Arnaldo', 'Berto', 'Chucho', 'Domingo', 'Emiliano', 'Julio', 'Rafa', 'Tito'], ['Isle', 'Abreu', 'Batista', 'Cruz', 'Diaz', 'Mendara', 'Penara', 'Rivera']],
        ['Mendara', ['Carlos', 'Eduardo', 'Francisco', 'Ignacio', 'Manuel', 'Pablo', 'Ricardo', 'Santiago'], ['Mendara', 'Alonso', 'Borges', 'Cabral', 'Estevez', 'Ferrer', 'Ortega', 'Santos']],
        ['Cruz', ['Alma', 'Celia', 'Dalia', 'Iris', 'Luz', 'Maribel', 'Rosa', 'Yara'], ['Cruz', 'Baez', 'Cordova', 'Del Rio', 'Fuente', 'Leon', 'Mata', 'Nunez']],
      ]],

    ['KAI', 'Kaitan', 'Kaitani', 'Asia',
      { bg: '#f4efe4', emblem: 'disc', emblemColor: '#c8102e' },
      ['Kaijo', 'Renwa', 'Saiten', 'Mizuka', 'Hanze'],
      ['Eastern Light United', 'Petal Rovers', 'Iron Bell FC', 'Riverport Athletic', 'Jade Sporting'],
      [
        ['Kai', ['Akio', 'Daiki', 'Haru', 'Isamu', 'Kenji', 'Ryo', 'Takeshi', 'Yuto'], ['Kai', 'Aoki', 'Fujii', 'Hasegawa', 'Ikeda', 'Mori', 'Nakamura', 'Sato']],
        ['Ren', ['Cheng', 'Feng', 'Jian', 'Liang', 'Min', 'Qiang', 'Wei', 'Xin'], ['Ren', 'Chen', 'Gao', 'Huang', 'Lin', 'Sun', 'Wang', 'Zhou']],
        ['Sato', ['Aya', 'Chiyo', 'Emi', 'Hana', 'Kaori', 'Mio', 'Rina', 'Yui'], ['Sato', 'Endo', 'Hara', 'Kubo', 'Maeda', 'Okada', 'Suzuki', 'Ueda']],
      ]],
    ['SOR', 'Soraya', 'Sorayan', 'Asia',
      { bands: ['#e07a3f', '#f4efe4', '#0f6b3f'], dir: 'h', emblem: 'wheel', emblemColor: '#1b2a6b' },
      ['Ashraf', 'Imranpur', 'Nairbad', 'Devan', 'Kesh'],
      ['Monsoon United', 'Spice Route FC', 'Royal Lotus', 'Templegate Rovers', 'Tiger Athletic'],
      [
        ['Sor', ['Amir', 'Arjun', 'Dev', 'Iqbal', 'Kabir', 'Rohan', 'Sameer', 'Vikram'], ['Sor', 'Chandra', 'Iyer', 'Khan', 'Mehta', 'Nair', 'Rao', 'Sharma']],
        ['Imran', ['Adil', 'Farhan', 'Imtiaz', 'Javed', 'Nadeem', 'Rizwan', 'Salim', 'Zahid'], ['Imran', 'Ansari', 'Bhat', 'Hussain', 'Malik', 'Qureshi', 'Sheikh', 'Siddiqui']],
        ['Nair', ['Anil', 'Biju', 'Deepak', 'Gopan', 'Hari', 'Manoj', 'Praveen', 'Suresh'], ['Nair', 'Menon', 'Pillai', 'Krishnan', 'Varma', 'Nambiar', 'Kurup', 'Panicker']],
      ]],
    ['NAM', 'Namsan', 'Namsani', 'Asia',
      { bg: '#f4efe4', emblem: 'crescent', emblemColor: '#c8102e', inner: '#1b2a6b' },
      ['Sehan', 'Seorae', 'Hanju', 'Badae', 'Cheon'],
      ['Longwater United', 'Steel Tiger FC', 'Morning Calm Rovers', 'Bayfront Athletic', 'Summit Sporting'],
      [
        ['Nam', ['Dong-hyun', 'Jae-won', 'Ji-ho', 'Min-su', 'Sang-ho', 'Seok-jin', 'Tae-yang', 'Woo-jin'], ['Nam', 'Bae', 'Cho', 'Han', 'Kang', 'Ryu', 'Seo', 'Yoon']],
        ['Seo', ['Chan-woo', 'Eun-sik', 'Hyun-woo', 'Joon-ho', 'Kyu-min', 'Sung-min', 'Yong-hwan', 'Young-ho'], ['Seo', 'Ahn', 'Choi', 'Jang', 'Kim', 'Lim', 'Park', 'Shin']],
        ['Han', ['Bo-ram', 'Da-eun', 'Ha-neul', 'Ji-yeon', 'Mi-sook', 'Na-young', 'Seo-yeon', 'Yu-ri'], ['Han', 'Gwak', 'Hwang', 'Jeong', 'Moon', 'Oh', 'Song', 'Yang']],
      ]],

    ['VER', 'Verdanza', 'Verdanzan', 'South America',
      { bands: ['#0f6b3f', '#f0b429'], dir: 'h', emblem: 'diamond', emblemColor: '#1b2a6b', emblemAt: [8, 5] },
      ['Puerto Verde', 'Salvera', 'Roca', 'Altavia', 'Bahia'],
      ['Verde United', 'Coffee Mountain FC', 'Emerald Rovers', 'Plata Athletic', 'Old Harbour Sporting'],
      [
        ['Verd', ['Caio', 'Diogo', 'Felipe', 'Gustavo', 'Joao', 'Murilo', 'Rafael', 'Vitor'], ['Verd', 'Almeida', 'Barbosa', 'Cardoso', 'Duarte', 'Fonseca', 'Moraes', 'Teixeira']],
        ['Salvera', ['Agustin', 'Bruno', 'Cristian', 'Diego', 'Ezequiel', 'Facundo', 'Matias', 'Nicolas'], ['Salvera', 'Bianchi', 'Correa', 'Ferreyra', 'Godoy', 'Mansilla', 'Ojeda', 'Quirande']],
        ['Roca', ['Bento', 'Cesar', 'Dario', 'Iago', 'Lucas', 'Nuno', 'Tiago', 'Vasco'], ['Roca', 'Braga', 'Couto', 'Freitas', 'Gomes', 'Neves', 'Pinto', 'Soares']],
      ]],
    ['ALT', 'Altamira', 'Altamiran', 'South America',
      { bands: ['#c8102e', '#f4efe4', '#c8102e'], dir: 'h', emblem: 'sun', emblemColor: '#c8102e' },
      ['Alta Mira', 'Quirande', 'Penara', 'Cordil', 'Sierra'],
      ['High Range United', 'Cordil FC', 'Silver Road Rovers', 'Condor Athletic', 'Miners United'],
      [
        ['Alta', ['Alonso', 'Camilo', 'Diego', 'Esteban', 'Joaquin', 'Leonardo', 'Sebastian', 'Tomas'], ['Alta', 'Araya', 'Caceres', 'Fuentes', 'Leiva', 'Munoz', 'Rojas', 'Valdes']],
        ['Quiro', ['Bolivar', 'Cristobal', 'Efrain', 'Gonzalo', 'Hernan', 'Ivan', 'Rodrigo', 'Ulises'], ['Quiro', 'Aguirre', 'Bustos', 'Cortes', 'Escobar', 'Guzman', 'Pizarro', 'Vergara']],
        ['Penara', ['Amparo', 'Blanca', 'Dolores', 'Esperanza', 'Graciela', 'Mercedes', 'Rosario', 'Soledad'], ['Penara', 'Barrios', 'Castro', 'Farias', 'Ibarral', 'Lucero', 'Navarrete', 'Orellana']],
      ]],
    ['PAM', 'Pampura', 'Pampuran', 'South America',
      { bands: ['#6ea3d8', '#f4efe4', '#6ea3d8'], dir: 'h', emblem: 'sun', emblemColor: '#c8102e' },
      ['Pampora', 'Ibarral', 'Sosaya', 'Sabalo', 'Estanvira'],
      ['Meadowline Rovers', 'Estrella FC', 'Southern Cross United', 'Tidewater Athletic', 'Horizon Sporting'],
      [
        ['Pam', ['Alfredo', 'Bautista', 'Ceferino', 'Domingo', 'Eusebio', 'Hipolito', 'Nazareno', 'Ramon'], ['Pam', 'Acuna', 'Benitez', 'Cejas', 'Duarte', 'Gimenez', 'Ortiz', 'Zabala']],
        ['Ibar', ['Ariel', 'Claudio', 'Enzo', 'Franco', 'Ivan', 'Joaquin', 'Lautaro', 'Santiago'], ['Ibar', 'Barrios', 'Cordero', 'Diaz', 'Figueroa', 'Ledesma', 'Peralta', 'Soria']],
        ['Sosaya', ['Alma', 'Cecilia', 'Elba', 'Graciela', 'Lidia', 'Marta', 'Nilda', 'Susana'], ['Sosaya', 'Aguirre', 'Blanco', 'Cabrera', 'Ferreyra', 'Molina', 'Pereyra', 'Vega']],
      ]],
  ];

  const continents = [
    ['Europe', 'Deep histories, full houses and the academies everyone copies.', 'Europe Champions Cup'],
    ['Africa', 'Young leagues, enormous crowds and the boldest talent anywhere.', 'Africa Champions League'],
    ['North America', 'Money, floodlights and a league that grows every season.', 'North America Elite Cup'],
    ['Asia', 'Huge markets, new grounds and a standard rising fast.', 'Asia Champions Trophy'],
    ['South America', 'Inventive football, fierce derbies and a production line of stars.', 'South America Libertadores'],
  ].map(([name, identity, competition]) => ({ name, identity, competition }));

  const slug = s => String(s).toLowerCase().replaceAll(' ', '-').replace(/[^a-z0-9-]/g, '');

  const countries = NATIONS.map(([code, name, adj, continent, flag, places, clubs, tribes]) => {
    const sites = places.map((city, i) => {
      const club = clubs[i];
      return { id: code + '-' + slug(city), name: city, capital: i === 0, club: { id: code + '-' + slug(club), name: club, home: code + '-' + slug(city) } };
    });
    return { code, name, adjective: adj, continent, capital: sites[0].name, places: sites, flag, association: name + ' Football Association', tribes };
  });

  /* A few nations field more than one club in a city: extra senior clubs, named the same way,
     attached to settlements that already exist rather than inventing a second map. */
  const extra = {
    Ambara: ['Twilight Rovers', 'Unity FC', 'Cape Athletic'],
    Ardenia: ['Foundry United', 'Lakeside FC', 'Crown Athletic'],
    Kaitan: ['Lantern United', 'Silkgate FC', 'Harbour Bell Athletic'],
    Vasmark: ['Longnight United', 'North Sound FC', 'Icefield Athletic'],
    Verdanza: ['Bandeira FC', 'Colina United', 'Canopy Athletic'],
    Caltera: ['Bella Costa FC', 'Stone Pine United', 'Aurelia Athletic'],
  };
  for (const c of countries) {
    c.members = c.places.map(p => p.club);
    for (const [i, name] of (extra[c.name] || []).entries()) {
      c.members.push({ id: c.code + '-' + slug(name), name, home: c.places[i % c.places.length].id });
    }
  }

  /* The pyramid. Sixteen clubs make a national league here, and five settlements cannot hold
     sixteen clubs, so the rest of the field is named the way the founding clubs are named: an
     invented word with a football suffix, never a city and never a real club. The words are
     built from syllables this world already uses, so an Ardenian club sounds Ardenian wherever
     it sits in the table. Nineteen clubs leave the twentieth place open for admission. */
  const CLUB_STEMS = ['Ashvane', 'Brackmere', 'Coldharrow', 'Dunsable', 'Eldervane', 'Fenmarch',
    'Glassmoor', 'Harrowvane', 'Ironvale', 'Jarrowmere', 'Kestrelfen', 'Larkspur', 'Millvane',
    'Nordmere', 'Oakhollow', 'Pellmarsh', 'Quarryvale', 'Redharrow', 'Saltmire', 'Thornvale',
    'Uldermoor', 'Valemarch', 'Westharrow', 'Yarrowmere', 'Amberhollow', 'Brightmire',
    'Coppervale', 'Dunmarch', 'Emberfen', 'Fallowvane', 'Gildermere', 'Hollowmarch', 'Ivymoor',
    'Juniperfen', 'Kilnvale', 'Longmire', 'Marshvale', 'Netherfen', 'Oxbowmoor', 'Quillfen',
    'Rushvale', 'Stoneharrow', 'Tarnvale', 'Upholmoor', 'Vexvale', 'Willowmere', 'Yewharrow',
    'Bramblewick'];
  const CLUB_SUFFIXES = ['United', 'Rovers', 'Athletic', 'Sporting', 'FC', 'City', 'Town',
    'Wanderers', 'Albion', 'County', 'Rangers', 'Thistle'];
  const CLUB_WORDS = [...CLUB_STEMS];
  const taken = new Set(countries.flatMap(c => c.members.map(m => m.name)));
  const divisionSize = 19;
  for (const c of countries) {
    let seed = 2166136261 >>> 0;
    for (const ch of c.code + '|pyramid') { seed ^= ch.charCodeAt(0); seed = Math.imul(seed, 16777619) >>> 0; }
    let guard = 0;
    while (c.members.length < divisionSize && guard++ < 400) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const name = CLUB_WORDS[seed % CLUB_WORDS.length] + ' ' + CLUB_SUFFIXES[(seed >>> 9) % CLUB_SUFFIXES.length];
      if (taken.has(name)) continue;
      taken.add(name);
      const place = c.places[c.members.length % c.places.length];
      c.members.push({ id: c.code + '-' + slug(name), name, home: place.id });
    }
  }

  const rivalries = [];
  for (const c of countries) {
    /* every nation has one: the capital's club against the second city's, because that is how
       derbies are born */
    const [a, b] = c.members;
    if (a && b) rivalries.push({ name: c.capital + ' Derby', nature: c.code === 'VAS' || c.code === 'AVR' ? 'Historic' : 'National', clubs: [a.id, b.id] });
  }

  /* Name pools, flattened for the people generator. */
  const pools = Object.fromEntries(countries.map(c => [c.code, c.tribes.map(([tribe, given, family]) => ({ tribe, given, family }))]));

  const universe = {
    version: '3.0',
    NATIONS,
    continents,
    countries,
    flags: Object.fromEntries(countries.map(c => [c.code, c.flag])),
    rivalries,
    pools,
    divisionSize: 16,
    divisions: ['Premier League', 'Championship', 'Regional League'],
    domestic: ['National Cup', 'League Cup', 'Super Cup', 'Reserve League', 'Under-21 League', 'Under-18 League'],
    global: ['World Club Championship', 'International Nations Cup', 'Global Super Cup', 'Intercontinental Cup'],
    byName: Object.fromEntries(countries.map(c => [c.name, c])),
    byCode: Object.fromEntries(countries.map(c => [c.code, c])),
    clubNation: Object.fromEntries(countries.flatMap(c => c.members.map(m => [m.name, c.name]))),
  };

  g.TLWorldAtlas = universe;
  if (typeof module !== 'undefined') module.exports = universe;
})(typeof window === 'undefined' ? globalThis : window);
