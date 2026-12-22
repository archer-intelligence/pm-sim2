// Names for generated MPs, ported from v1. Every full name is checked against a hashed list of real
// politicians before it's used, so a generated MP can't share one.
import { BLOCKED_PERSON_HASHES } from './blocklist';
import type { Riding, TermContent } from '../../engine/types';

const pools: TermContent['names']['pools'] = {
  anglo: {
    f: ['Sarah', 'Jennifer', 'Karen', 'Laura', 'Megan', 'Heather', 'Erin', 'Amanda', 'Jessica', 'Rachel', 'Leslie', 'Shannon', 'Kathleen', 'Brenda', 'Diane', 'Lindsay', 'Colleen', 'Tara', 'Caroline', 'Holly', 'Morgan', 'Allison', 'Bethany', 'Robyn', 'Janet', 'Paula', 'Natalie', 'Kelsey', 'Fiona', 'Claire', 'Gwen', 'Margaret', 'Joanne', 'Shelley', 'Wendy', 'Kristen', 'Maureen', 'Valerie', 'Hilary', 'Sheila'],
    m: ['James', 'Michael', 'David', 'Robert', 'John', 'Brian', 'Kevin', 'Scott', 'Andrew', 'Mark', 'Greg', 'Darren', 'Colin', 'Trevor', 'Neil', 'Ryan', 'Graham', 'Douglas', 'Kyle', 'Brent', 'Wade', 'Shane', 'Calvin', 'Gordon', 'Murray', 'Stuart', 'Ross', 'Dale', 'Glen', 'Tyler', 'Ian', 'Owen', 'Peter', 'Patrick', 'Wesley', 'Garth', 'Rodney', 'Curtis', 'Blake', 'Spencer'],
    last: ['MacDonald', 'Campbell', 'Fraser', 'Stewart', 'Robertson', 'MacLeod', 'Graham', 'Henderson', 'Ferguson', 'Sutherland', 'Murray', 'Reid', 'Kennedy', 'Burke', 'Doyle', 'Walsh', 'Gallant', 'Hutchings', 'Penney', 'Snow', 'Parsons', 'Coombs', 'Holloway', 'Pritchard', 'Whitaker', 'Ashworth', 'Barlow', 'Cartwright', 'Dalton', 'Easton', 'Fairbairn', 'Gilchrist', 'Halliday', 'Ingram', 'Jardine', 'Kerr', 'Lockhart', 'Maitland', 'Nesbitt', 'Ogilvie', 'Pendleton', 'Quinlan', 'Rowntree', 'Sinclair', 'Thornton', 'Underhill', 'Vickers', 'Wainwright', 'Yardley', 'Aldridge', 'Bannerman', 'Cooke', 'Dunlop', 'Elliott', 'Forsyth', 'Gough', 'Hartley', 'Irwin', 'Keating', 'Lyle', 'Mercer', 'Norris', 'Oakes', 'Pollard', 'Ramsay', 'Shaw', 'Tremaine', 'Upton', 'Vance', 'Webster', 'Brennan', 'Casey', 'Delaney', 'Flynn', 'Gorman', 'Hogan', 'Kearney', 'Lynch', 'McGrath', 'Nolan', 'O’Neill', 'Phelan', 'Quigley', 'Redmond', 'Sheehan', 'Tobin'],
  },
  french: {
    f: ['Geneviève', 'Isabelle', 'Marie-Ève', 'Julie', 'Nathalie', 'Catherine', 'Sophie', 'Mélanie', 'Valérie', 'Caroline', 'Annie', 'Josée', 'Chantal', 'Karine', 'Émilie', 'Audrey', 'Andrée-Anne', 'Marie-Claude', 'Stéphanie', 'Véronique', 'Mylène', 'Élise', 'Maude', 'Lucie', 'Hélène', 'Sylvie', 'Manon', 'France', 'Ginette', 'Roxanne'],
    m: ['Jean-François', 'Mathieu', 'Sébastien', 'Martin', 'Patrick', 'Simon', 'Nicolas', 'François', 'Éric', 'Stéphane', 'Alexandre', 'Philippe', 'Jean-Philippe', 'Luc', 'Denis', 'Yannick', 'Guillaume', 'Maxime', 'Olivier', 'Benoît', 'Jean-Marc', 'Pierre-Luc', 'Marc-André', 'Réjean', 'Gilles', 'Normand', 'Sylvain', 'Daniel', 'Hugo', 'Frédéric'],
    last: ['Tremblay', 'Gagnon', 'Roy', 'Côté', 'Bouchard', 'Gauthier', 'Morin', 'Lavoie', 'Fortin', 'Gagné', 'Ouellet', 'Pelletier', 'Bélanger', 'Lévesque', 'Bergeron', 'Leblanc', 'Paquette', 'Girard', 'Simard', 'Boucher', 'Caron', 'Beaulieu', 'Cloutier', 'Dubé', 'Poirier', 'Fournier', 'Lapointe', 'Leclerc', 'Lefebvre', 'Poulin', 'Thibault', 'Nadeau', 'Martel', 'Champagne', 'Desjardins', 'Gingras', 'Hébert', 'Lachance', 'Mercier', 'Vachon', 'Brassard', 'Charbonneau', 'Dufresne', 'Labelle', 'Marcoux', 'Pinard', 'Rioux', 'Savard', 'Turcotte', 'Vaillancourt', 'Arsenault', 'Thériault', 'Cormier', 'Richard', 'Landry', 'Doucet', 'Robichaud', 'Comeau', 'Babineau', 'Daigle'],
  },
  southAsian: {
    f: ['Harpreet', 'Simran', 'Navneet', 'Priya', 'Anjali', 'Ruby', 'Sonia', 'Kamal', 'Manpreet', 'Deepa', 'Nisha', 'Shreya', 'Tanvir', 'Amrit', 'Lakshmi', 'Meera'],
    m: ['Gurpreet', 'Harjit', 'Rajinder', 'Amandeep', 'Sukhwinder', 'Arjun', 'Vikram', 'Sanjay', 'Rohan', 'Jaswinder', 'Imran', 'Kabir', 'Ravi', 'Naveen', 'Balraj', 'Anil'],
    last: ['Dhillon', 'Sandhu', 'Grewal', 'Gill', 'Sidhu', 'Brar', 'Bains', 'Sahota', 'Mangat', 'Johal', 'Toor', 'Virk', 'Patel', 'Shah', 'Mehta', 'Desai', 'Iyer', 'Krishnan', 'Raman', 'Chaudhry', 'Qureshi', 'Malik', 'Siddiqui', 'Rahman', 'Nair', 'Pillai', 'Thambirajah', 'Sivakumar'],
  },
  chinese: {
    f: ['Grace', 'Jenny', 'Winnie', 'Michelle', 'Vivian', 'Cindy', 'Teresa', 'Mei', 'Ling', 'Joyce', 'Iris', 'Fiona'],
    m: ['Kenneth', 'Raymond', 'Henry', 'Edmond', 'Wilson', 'Jason', 'Victor', 'Alvin', 'Wei', 'Jun', 'Terence', 'Calvin'],
    last: ['Chan', 'Wong', 'Leung', 'Lau', 'Cheung', 'Ho', 'Ng', 'Tang', 'Lam', 'Yip', 'Kwan', 'Chow', 'Fung', 'Zhang', 'Liu', 'Huang', 'Zhou', 'Lin', 'Tsang', 'Mak'],
  },
  filipino: {
    f: ['Maricel', 'Rowena', 'Jocelyn', 'Kristine', 'Liezl', 'Rhea', 'Marites', 'Angelica'],
    m: ['Romeo', 'Ramil', 'Jun', 'Arnel', 'Rodel', 'Emmanuel', 'Joel', 'Marlon'],
    last: ['Santos', 'Reyes', 'Cruz', 'Bautista', 'Mendoza', 'Villanueva', 'Aquino', 'Domingo', 'Ramos', 'Castillo', 'Manalo', 'Dizon'],
  },
  italian: {
    f: ['Francesca', 'Lucia', 'Antonella', 'Giulia', 'Teresa', 'Daniela', 'Rosa', 'Carla'],
    m: ['Marco', 'Anthony', 'Vincent', 'Joe', 'Frank', 'Dominic', 'Sal', 'Paolo', 'Rocco', 'Gino'],
    last: ['Rossi', 'Bianchi', 'Colangelo', 'DiNardo', 'Ferraro', 'Marchetti', 'Palumbo', 'Rinaldi', 'Santoro', 'Valente', 'Iannuzzi', 'Mancuso', 'Battaglia', 'Ciccone', 'Pizzuto', 'Zanetti'],
  },
  portuguese: {
    f: ['Ana', 'Fátima', 'Cristina', 'Paula', 'Sandra'],
    m: ['João', 'Manuel', 'Carlos', 'Fernando', 'Ricardo', 'Nelson'],
    last: ['Medeiros', 'Furtado', 'Pacheco', 'Rebelo', 'Sousa', 'Teixeira', 'Pimentel', 'Cabral', 'Amaral', 'Moniz'],
  },
  arab: {
    f: ['Rania', 'Lina', 'Nour', 'Yasmine', 'Samira', 'Dalia', 'Hiba', 'Leila'],
    m: ['Omar', 'Karim', 'Ziad', 'Sami', 'Tarek', 'Fadi', 'Hassan', 'Walid', 'Nabil', 'Rami'],
    last: ['Haddad', 'Khoury', 'Nassar', 'Saleh', 'Hamdan', 'Mansour', 'Sabbagh', 'Aziz', 'Darwish', 'El-Khatib', 'Farah', 'Kassem'],
  },
  caribbean: {
    f: ['Andrea', 'Simone', 'Keisha', 'Marcia', 'Donna', 'Nadine', 'Tamara', 'Yvette'],
    m: ['Marcus', 'Desmond', 'Winston', 'Trevor', 'Andre', 'Garfield', 'Clive', 'Dwayne'],
    last: ['Baptiste', 'Joseph', 'Pierre-Louis', 'Augustin', 'Grant', 'Thompson', 'Clarke', 'Bailey', 'Francis', 'Charles', 'Etienne', 'Celestin'],
  },
  eastEuropean: {
    f: ['Oksana', 'Natalka', 'Halyna', 'Kristina', 'Irena', 'Lesia', 'Anna', 'Marta'],
    m: ['Taras', 'Bohdan', 'Mykola', 'Stefan', 'Pavlo', 'Andriy', 'Walter', 'Roman', 'Jerry', 'Larry'],
    last: ['Hnatyshyn', 'Kowalchuk', 'Melnyk', 'Shevchuk', 'Bondarenko', 'Zacharuk', 'Kostiuk', 'Wasylyk', 'Kowalski', 'Nowak', 'Wozniak', 'Hrynchuk', 'Boychuk', 'Fedoruk', 'Senko'],
  },
  germanDutch: {
    f: ['Heidi', 'Ingrid', 'Greta', 'Karin', 'Marlene', 'Anneke', 'Hanna', 'Elke'],
    m: ['Dieter', 'Klaus', 'Henk', 'Jan', 'Gerrit', 'Erwin', 'Kurt', 'Arnold', 'Reinhold', 'Bernie'],
    last: ['Friesen', 'Penner', 'Dyck', 'Klassen', 'Wiebe', 'Enns', 'Reimer', 'Thiessen', 'Unger', 'Schroeder', 'VanderMeer', 'DeVries', 'Bakker', 'Visser', 'Hoekstra', 'Kuipers', 'Zimmerman', 'Hoffmann'],
  },
  greek: {
    f: ['Eleni', 'Maria', 'Sophia', 'Katerina', 'Despina'],
    m: ['Nick', 'George', 'Kostas', 'Peter', 'Yianni', 'Dimitri'],
    last: ['Papadopoulos', 'Karras', 'Georgiou', 'Nikolaidis', 'Stavropoulos', 'Vlachos', 'Demetriou', 'Pappas'],
  },
  vietKorean: {
    f: ['Linh', 'Thuy', 'Hoa', 'Ji-woo', 'Min-ji', 'Soo-jin', 'Hana'],
    m: ['Minh', 'Tuan', 'Quang', 'Min-ho', 'Jae', 'Sung', 'Daniel'],
    last: ['Nguyen', 'Tran', 'Pham', 'Le', 'Vo', 'Kim', 'Park', 'Choi', 'Jung', 'Kang'],
  },
  persian: {
    f: ['Shirin', 'Parisa', 'Mina', 'Roya', 'Nazanin'],
    m: ['Reza', 'Kaveh', 'Arash', 'Babak', 'Dariush'],
    last: ['Ahmadi', 'Hosseini', 'Rezaei', 'Karimi', 'Tehrani', 'Farahani', 'Moradi'],
  },
  africanCanadian: {
    f: ['Amina', 'Fatuma', 'Abena', 'Ngozi', 'Hodan', 'Esi'],
    m: ['Kwame', 'Ahmed', 'Abdi', 'Chidi', 'Kofi', 'Yusuf'],
    last: ['Mensah', 'Okafor', 'Abdi', 'Warsame', 'Osei', 'Adeyemi', 'Nwosu', 'Hassan', 'Diallo', 'Kamara'],
  },
  indigenous: {
    f: ['Dawn', 'Tanya', 'Crystal', 'Lorraine', 'Rose', 'Christine', 'Melissa', 'Jolene'],
    m: ['Clarence', 'Darryl', 'Wayne', 'Gerald', 'Leroy', 'Russell', 'Cody', 'Marvin'],
    last: ['Cardinal', 'Bear', 'Sinclair', 'Moose', 'Bird', 'Whitehead', 'Morin-Desjarlais', 'Laliberte', 'Settee', 'McKay', 'Bighetty', 'Muskego', 'Linklater', 'Okemaw', 'Swampy', 'Stonechild', 'Redsky', 'Beardy', 'Kakegamic', 'Wolfe'],
  },
  inuit: {
    f: ['Annie', 'Mary', 'Leesee', 'Elisapee', 'Siila', 'Naullaq'],
    m: ['Joe', 'Paul', 'Jaypeetee', 'Simeonie', 'Levi', 'Mosesie'],
    last: ['Akpaliapik', 'Ittusardjuat', 'Kunuk', 'Netser', 'Oolooyuk', 'Pitseolak', 'Qillaq', 'Tagalik', 'Uyarasuk', 'Kilabuk'],
  },
};

const MIX = {
  quebecFrancophone: { french: 92, arab: 3, caribbean: 2, anglo: 3 },
  montreal: { french: 55, italian: 8, arab: 9, caribbean: 7, anglo: 10, greek: 4, vietKorean: 2, portuguese: 3, southAsian: 2 },
  acadian: { french: 90, anglo: 10 },
  atlantic: { anglo: 88, french: 6, southAsian: 2, arab: 4 },
  gtaUrban: { anglo: 30, southAsian: 15, chinese: 12, italian: 7, portuguese: 5, caribbean: 7, filipino: 4, greek: 3, persian: 4, africanCanadian: 4, arab: 4, vietKorean: 3, eastEuropean: 2 },
  gtaSuburban: { anglo: 26, southAsian: 26, chinese: 14, italian: 9, filipino: 4, caribbean: 5, persian: 4, arab: 4, portuguese: 3, africanCanadian: 3, vietKorean: 2 },
  ontarioOther: { anglo: 70, french: 6, italian: 5, eastEuropean: 4, germanDutch: 5, southAsian: 4, chinese: 2, portuguese: 2, indigenous: 2 },
  prairieUrban: { anglo: 45, eastEuropean: 10, germanDutch: 8, southAsian: 10, filipino: 8, chinese: 6, indigenous: 6, africanCanadian: 4, french: 3 },
  prairieRural: { anglo: 52, eastEuropean: 18, germanDutch: 20, french: 4, indigenous: 6 },
  bcUrban: { anglo: 36, chinese: 20, southAsian: 18, filipino: 5, persian: 5, vietKorean: 6, italian: 3, eastEuropean: 3, indigenous: 2, germanDutch: 2 },
  bcOther: { anglo: 74, germanDutch: 8, eastEuropean: 4, southAsian: 5, indigenous: 6, french: 3 },
  north: { anglo: 40, indigenous: 30, inuit: 20, french: 10 },
  nunavut: { inuit: 70, anglo: 25, french: 5 },
  national: { anglo: 50, french: 22, southAsian: 7, chinese: 5, italian: 4, eastEuropean: 3, germanDutch: 3, caribbean: 2, arab: 2, filipino: 1, indigenous: 1 },
} satisfies Record<string, Record<string, number>>;

const BIG = ['Vancouver', 'Burnaby', 'Surrey', 'Richmond', 'Coquitlam', 'Port Moody', 'Port Coquitlam'];
const RING = ['Mississauga', 'Brampton', 'Markham', 'Vaughan', 'Richmond Hill', 'Thornhill', 'Ajax', 'Pickering', 'Milton', 'Oakville'];

function mixFor(r: Riding): Record<string, number> {
  const city = r.name.split('—')[0] ?? '';
  switch (r.province) {
    case 'NU': return MIX.nunavut;
    case 'YT': case 'NT': return MIX.north;
    case 'QC': return (city === 'Montréal' || city === 'Laval') && r.fr <= 75 ? MIX.montreal : MIX.quebecFrancophone;
    case 'NB': return r.fr > 50 ? MIX.acadian : MIX.atlantic;
    case 'NL': case 'PE': case 'NS': return MIX.atlantic;
    case 'ON': return city === 'Toronto' ? MIX.gtaUrban : RING.includes(city) ? MIX.gtaSuburban : r.fr > 40 ? { french: 60, anglo: 40 } : MIX.ontarioOther;
    case 'BC': return BIG.includes(city) ? MIX.bcUrban : MIX.bcOther;
    default: return r.kind === 'remote' ? { anglo: 45, indigenous: 45, french: 10 } : r.kind === 'urban' || r.kind === 'suburban' ? MIX.prairieUrban : MIX.prairieRural;
  }
}

const jobs: TermContent['names']['jobs'] = {
  urban: ['a labour lawyer', 'an emergency nurse', 'a legal clinic director', 'a high-school teacher', 'a transit planner', 'a pharmacist', 'a tenant organizer', 'a city councillor', 'a restaurant owner', 'a union steward'],
  suburban: ['a real-estate broker', 'a family doctor', 'a school trustee', 'a logistics manager', 'an accountant', 'a police officer', 'a dentist', 'a soccer coach and engineer', 'an insurance broker', 'a trucking company owner'],
  smalltown: ['a mayor', 'a hardware store owner', 'a paramedic', 'a credit union manager', 'a principal', 'a morning radio host', 'a mill electrician', 'a nurse practitioner', 'a funeral director', 'a Legion branch president'],
  rural: ['a grain farmer', 'a cattle rancher', 'a dairy farmer', 'a volunteer fire chief', 'a reeve', 'an agronomist', 'a feed-mill owner', 'a large-animal vet', 'a lobster fisher', 'a forestry contractor'],
  remote: ['a band councillor', 'a bush pilot', 'a mine safety supervisor', 'a land-claims negotiator', 'a community health worker', 'a guide', 'a principal in a fly-in community', 'a co-op store manager'],
};
const notes = [
  'Hasn’t missed a pancake breakfast in six years.', 'Reads the estimates for pleasure, and says so on dates.', 'Rarely speaks in caucus. People go quiet when it happens.', 'Has the best constituency office in the region, and will tell you.',
  'Answers constituents by hand, slowly.', 'Never missed a recorded vote. Once voted from an airport floor.', 'Knows every firefighter in the riding by first name.', 'Keeps a tie in the car and boots in the trunk.',
  'Sings in a choir that meets on Wednesdays, which is a problem.', 'Believes in committees. Honestly believes in them.', 'Has been told to smile more, and has declined.', 'Was asked to run by a neighbour, and hasn’t forgiven the neighbour.',
  'Writes letters to the editor and signs them.', 'Drives home every Thursday night, whatever the weather.', 'Lost twice before winning. Mentions both.', 'Keeps bees.',
];

export const names: TermContent['names'] = { pools, mixFor, jobs, notes, blocked: BLOCKED_PERSON_HASHES };
