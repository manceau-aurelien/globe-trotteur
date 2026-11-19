# -*- coding: utf-8 -*-
EXCLUDE = {'ATA', 'BVT', 'HMD', 'UMI', 'ATF', 'SGS', 'IOT'}

NAME = {
    'ALA': 'Åland', 'CPV': 'Cap-Vert', 'COD': 'République démocratique du Congo', 'COG': 'République du Congo',
    'SWZ': 'Eswatini', 'PLW': 'Palaos', 'SXM': 'Sint Maarten', 'MUS': 'Maurice', 'SHN': 'Sainte-Hélène',
    'SJM': 'Svalbard', 'STP': 'Sao Tomé-et-Principe', 'ESH': 'Sahara occidental', 'SAU': 'Arabie saoudite',
    'KNA': 'Saint-Kitts-et-Nevis', 'REU': 'La Réunion', 'GUF': 'Guyane française', 'VAT': 'Vatican',
    'SUR': 'Suriname', 'BES': 'Pays-Bas caribéens', 'NGA': 'Nigeria', 'CCK': 'Îles Cocos',
}
ALT = {
    'CZE': ['République tchèque'], 'MMR': ['Myanmar'], 'SWZ': ['Swaziland'], 'CPV': ['Îles du Cap-Vert'],
    'COD': ['RDC', 'Congo-Kinshasa', 'Congo RDC', 'Zaïre'], 'COG': ['Congo', 'Congo-Brazzaville'],
    'NLD': ['Hollande'], 'GBR': ['Grande-Bretagne', 'UK'], 'USA': ['USA', 'Etats-Unis d\'Amérique', 'Amérique'],
    'ARE': ['Émirats', 'EAU'], 'MKD': ['Macédoine'], 'TLS': ['Timor-Leste'], 'VAT': ['Cité du Vatican', 'Saint-Siège'],
    'PLW': ['Palau'], 'TWN': ['Taiwan'], 'MUS': ['Île Maurice'], 'FSM': ['États fédérés de Micronésie'],
    'CAF': ['Centrafrique', 'République centrafricaine'], 'BIH': ['Bosnie'], 'VNM': ['Vietnam'], 'BLR': ['Bélarus'],
    'MDA': ['Moldova'], 'KGZ': ['Kirghizie'], 'TKM': ['Turkménie'], 'SUR': ['Surinam'], 'GUF': ['Guyane'],
    'SLV': ['El Salvador'], 'KNA': ['Saint-Christophe-et-Niévès'], 'STP': ['Sao Tomé', 'São Tomé-et-Príncipe'],
    'PSE': ['Territoires palestiniens'], 'BRN': ['Brunéi', 'Brunei Darussalam'], 'FLK': ['Malouines', 'Falkland'],
    'SJM': ['Svalbard et Jan Mayen'], 'REU': ['Réunion'], 'SHN': ['Sainte-Hélène, Ascension et Tristan da Cunha'],
    'ALA': ['Ahvenanmaa', 'Îles Åland'], 'NGA': ['Nigéria'], 'TTO': ['Trinidad-et-Tobago'], 'KOR': ['Corée'],
    'SXM': ['Saint-Martin néerlandais'], 'MAF': ['Saint-Martin français'], 'DOM': ['Dominicaine'],
    'GNQ': ['Guinée-Équatoriale'], 'CIV': ['Cote d Ivoire'], 'PNG': ['Papouasie'], 'IRN': ['Perse'],
    'LKA': ['Ceylan'], 'THA': ['Siam'], 'KHM': ['Kampuchéa'], 'MNG': ['Mongolie-Extérieure'],
}
CAP = {
    'AFG': 'Kaboul', 'AND': 'Andorre-la-Vieille', 'ARE': 'Abou Dabi', 'ARM': 'Erevan', 'AUT': 'Vienne', 'AZE': 'Bakou',
    'BEL': 'Bruxelles', 'BGD': 'Dacca', 'BRA': 'Brasilia', 'BTN': 'Thimphou', 'CHE': 'Berne', 'CHN': 'Pékin',
    'CUB': 'La Havane', 'CYP': 'Nicosie', 'DNK': 'Copenhague', 'DOM': 'Saint-Domingue', 'DZA': 'Alger', 'EGY': 'Le Caire',
    'ESH': 'Laâyoune', 'ETH': 'Addis-Abeba', 'GBR': 'Londres', 'GGY': 'Saint-Pierre-Port', 'GRC': 'Athènes',
    'GRD': 'Saint-Georges', 'GTM': 'Guatemala', 'HKG': 'Hong Kong', 'IRN': 'Téhéran', 'IRQ': 'Bagdad',
    'ISR': 'Jérusalem', 'JEY': 'Saint-Hélier', 'KGZ': 'Bichkek', 'KIR': 'Tarawa-Sud', 'KOR': 'Séoul', 'KWT': 'Koweït',
    'LBN': 'Beyrouth', 'MDA': 'Chisinau', 'MEX': 'Mexico', 'MLT': 'La Valette', 'MNG': 'Oulan-Bator', 'MUS': 'Port-Louis',
    'NPL': 'Katmandou', 'OMN': 'Mascate', 'PAN': 'Panama', 'PHL': 'Manille', 'POL': 'Varsovie', 'PRT': 'Lisbonne',
    'PYF': 'Papeete', 'ROU': 'Bucarest', 'RUS': 'Moscou', 'SAU': 'Riyad', 'SGP': 'Singapour', 'SMR': 'Saint-Marin',
    'SOM': 'Mogadiscio', 'STP': 'Sao Tomé', 'SWZ': 'Mbabane', 'SYR': 'Damas', 'TKM': 'Achgabat', 'TJK': 'Douchanbé',
    'TTO': 'Port-d\'Espagne', 'UZB': 'Tachkent', 'VAT': 'Vatican', 'VNM': 'Hanoï', 'YEM': 'Sanaa', 'USA': 'Washington',
    'UKR': 'Kiev', 'ZAF': 'Pretoria', 'GEO': 'Tbilissi', 'TCD': 'N\'Djaména', 'VUT': 'Port-Vila', 'LKA': 'Sri Jayawardenepura Kotte',
    'BOL': 'Sucre', 'MAC': 'Macao', 'BES': 'Kralendijk', 'BLR': 'Minsk', 'CPV': 'Praia', 'TON': 'Nukuʻalofa',
    'PRY': 'Asuncion', 'MDV': 'Malé', 'GUM': 'Hagåtña', 'MMR': 'Naypyidaw', 'CCK': 'West Island',
}
CAP_ALT = {
    'ZAF': ['Le Cap', 'Cape Town', 'Bloemfontein'], 'BOL': ['La Paz'], 'LKA': ['Colombo', 'Kotte'],
    'SWZ': ['Lobamba'], 'UKR': ['Kyiv', 'Kiyv'], 'MYS': ['Putrajaya'], 'MMR': ['Naypyitaw', 'Nay Pyi Taw'],
    'MSR': ['Brades'], 'PSE': ['Jérusalem-Est'], 'KIR': ['Tarawa'], 'CHN': ['Beijing'], 'IND': ['Delhi'],
    'USA': ['Washington DC', 'Washington D.C.'], 'KAZ': ['Nour-Soultan', 'Nur-Sultan'], 'MNG': ['Oulan Bator', 'Ulaanbaatar'],
    'GTM': ['Guatemala City', 'Ciudad de Guatemala'], 'MEX': ['Mexico City'], 'PAN': ['Panama City'],
    'KWT': ['Koweït City'], 'HKG': ['Victoria'], 'TTO': ['Port of Spain'], 'DOM': ['Santo Domingo'],
    'IRN': ['Teheran'], 'SAU': ['Riyadh'], 'NPL': ['Kathmandu'], 'VNM': ['Hanoi'], 'BRA': ['Brasília'],
    'PRY': ['Asunción'], 'TON': ['Nuku alofa', 'Nukualofa'], 'ISR': ['Tel Aviv'],
}
POP = {
    'AIA': 15900, 'ALA': 30500, 'BES': 30000, 'BLM': 10500, 'CCK': 600, 'COK': 15000, 'CXR': 1700, 'ESH': 600000,
    'FLK': 3700, 'GGY': 64000, 'GLP': 380000, 'GUF': 300000, 'JEY': 103000, 'MSR': 4400, 'MTQ': 350000, 'MYT': 320000,
    'NFK': 2200, 'NIU': 1700, 'PCN': 50, 'REU': 880000, 'SHN': 5600, 'SJM': 2600, 'SPM': 5800, 'TKL': 1500,
    'TWN': 23400000, 'VAT': 800, 'WLF': 11000,
}
PEAK = {
    'ABW': ('Mont Jamanota', 188), 'AIA': ('Crocus Hill', 73), 'ALA': ('Orrdalsklint', 132), 'ASM': ('Mont Lata', 966),
    'ATG': ('Boggy Peak', 402), 'BEL': ('Signal de Botrange', 694), 'BEN': ('Mont Sokbaro', 658),
    'BFA': ('Mont Ténakourou', 747), 'BHR': ('Jabal ad Dukhan', 134), 'BHS': ('Mont Alvernia', 63),
    'BLM': ('Morne Vitet', 286), 'BLR': ('Mont Dzerjinski', 345), 'BMU': ('Town Hill', 79), 'BES': ('Mont Scenery', 887),
    'BRB': ('Mont Hillaby', 340), 'CCK': ('Sans nom', 5), 'COK': ('Te Manga', 652), 'CUW': ('Christoffelberg', 372),
    'CXR': ('Murray Hill', 361), 'CYM': ('The Bluff', 43), 'DNK': ('Møllehøj', 171), 'ESH': ('Sans nom', 805),
    'EST': ('Suur Munamägi', 318), 'FLK': ('Mont Usborne', 705), 'FRO': ('Slættaratindur', 880),
    'FSM': ('Mont Nanlaud', 782), 'GGY': ('Le Moulin', 114), 'GHA': ('Mont Afadjato', 885),
    'GIB': ('Rocher de Gibraltar', 426), 'GMB': ('Sans nom', 53), 'GNB': ('Sans nom', 300),
    'GRD': ('Mont Sainte-Catherine', 840), 'GUF': ("Bellevue de l'Inini", 851), 'GUM': ('Mont Lamlam', 406),
    'HKG': ('Tai Mo Shan', 957), 'IMN': ('Snaefell', 621), 'JEY': ('Les Platons', 136), 'KIR': ('Sans nom (Banaba)', 81),
    'KWT': ('Sans nom', 291), 'LCA': ('Mont Gimie', 950), 'LTU': ('Aukštojas', 294), 'LUX': ('Kneiff', 560),
    'LVA': ('Gaiziņkalns', 312), 'MAC': ('Coloane Alto', 172), 'MAF': ('Pic Paradis', 424),
    'MCO': ('Flanc du Mont Agel', 162), 'MDA': ('Colline de Bălănești', 430), 'MDV': ('Sans nom', 5),
    'MHL': ('Sans nom', 10), 'MLT': ("Ta' Dmejrek", 253), 'MNP': ('Mont Agrihan', 965), 'MRT': ('Kediet ej Jill', 915),
    'MSR': ('Chances Peak', 915), 'MUS': ('Piton de la Petite Rivière Noire', 828), 'MYT': ('Mont Bénara', 660),
    'NFK': ('Mont Bates', 319), 'NIU': ('Sans nom', 68), 'NLD': ('Vaalserberg', 322), 'NRU': ('Command Ridge', 65),
    'PCN': ('Pawala Valley Ridge', 347), 'PLW': ('Mont Ngerchelchuus', 242), 'PRY': ('Cerro Peró', 842),
    'QAT': ('Qurayn Abu al Bawl', 103), 'SEN': ('Sans nom (près de Népen Diakha)', 581), 'SGP': ('Bukit Timah', 164),
    'SMR': ('Monte Titano', 739), 'SPM': ('Morne de la Grande Montagne', 240), 'SXM': ('Mont Flagstaff', 383),
    'SYC': ('Morne Seychellois', 905), 'TCA': ('Blue Hills', 49), 'TGO': ('Mont Agou', 986), 'TKL': ('Sans nom', 5),
    'TTO': ('El Cerro del Aripo', 940), 'TUV': ('Sans nom (Niulakita)', 4), 'URY': ('Cerro Catedral', 514),
    'VAT': ('Colline du Vatican', 75), 'VGB': ('Mont Sage', 521), 'VIR': ('Crown Mountain', 474), 'WLF': ('Mont Puke', 524),
    'AUS': ('Mont Kosciuszko', 2228), 'ISR': ('Mont Meron', 1208), 'USA': ('Denali', 6190), 'CZE': ('Sněžka', 1603),
    'FIN': ('Halti', 1324), 'HRV': ('Dinara', 1831), 'BDI': ('Mont Heha', 2684), 'TON': ('Kao', 1033),
    'ZMB': ('Monts Mafinga', 2301), 'KAZ': ('Khan Tengri', 7010), 'COL': ('Pic Cristóbal Colón', 5775),
    'CMR': ('Mont Cameroun', 4095), 'COD': ('Pic Margherita', 5110), 'UGA': ('Pic Margherita', 5110),
    'KEN': ('Mont Kenya', 5199), 'SRB': ('Midžor', 2169), 'UNK': ('Gjeravica', 2656), 'SHN': ("Queen Mary's Peak", 2062),
    'VEN': ('Pic Bolívar', 4978), 'NAM': ('Königstein', 2606), 'NZL': ('Aoraki / Mont Cook', 3724),
    'SAU': ('Jabal Ferwa', 3002), 'WSM': ('Mauga Silisili', 1857), 'ZWE': ('Mont Nyangani', 2592),
    'GTM': ('Volcan Tajumulco', 4220), 'PAN': ('Volcan Barú', 3475), 'NIC': ('Mogotón', 2107),
}
CLASSIQUES = set('''FRA DEU ESP ITA GBR PRT BEL NLD CHE AUT IRL POL GRC SWE NOR FIN DNK ISL RUS UKR TUR CZE HUN ROU HRV
LUX MCO USA CAN MEX BRA ARG CHL PER COL VEN CUB JAM BOL ECU URY PRY CHN JPN IND KOR PRK VNM THA IDN PHL MYS SGP PAK
AFG IRN IRQ ISR SAU ARE SYR LBN JOR EGY MAR DZA TUN LBY SEN CIV NGA GHA KEN ETH ZAF MDG COD CMR AUS NZL MNG KAZ NPL
LKA BGR SRB'''.split())
REGION = {'Africa': 'Afrique', 'Americas': 'Amériques', 'Asia': 'Asie', 'Europe': 'Europe', 'Oceania': 'Océanie', 'Antarctic': 'Océanie'}
REGION_FIX = {'CYP': 'Europe', 'SHN': 'Afrique', 'GRL': 'Amériques', 'TUR': 'Asie', 'RUS': 'Europe'}
