import type { Lang } from '@/site/i18n';

/**
 * Cities by time zone and country. A name that changes is written as English/Spanish/French.
 * Links store the English name, so renaming a city breaks the links that have it.
 * Zones use the old names (Kiev, Calcutta), which every browser understands; the new ones fail in some.
 */
const LIST = `
Europe/Madrid ES Madrid;Barcelona;Valencia;Seville/Sevilla/Séville;Bilbao;Zaragoza//Saragosse;Málaga;Palma
Atlantic/Canary ES Las Palmas;Tenerife//Ténérife
Europe/Lisbon PT Lisbon/Lisboa/Lisbonne;Porto/Oporto/Porto
Atlantic/Azores PT Azores//Açores
Europe/London GB London/Londres/Londres;Manchester;Edinburgh/Edimburgo/Édimbourg;Birmingham;Glasgow;Belfast
Europe/Dublin IE Dublin/Dublín/Dublin
Europe/Paris FR Paris/París/Paris;Lyon;Marseille/Marsella/Marseille;Toulouse;Bordeaux/Burdeos/Bordeaux;Lille;Nantes;Strasbourg/Estrasburgo/Strasbourg;Nice/Niza/Nice
Europe/Brussels BE Brussels/Bruselas/Bruxelles;Antwerp/Amberes/Anvers
Europe/Amsterdam NL Amsterdam/Ámsterdam/Amsterdam;Rotterdam/Róterdam/Rotterdam
Europe/Luxembourg LU Luxembourg/Luxemburgo/Luxembourg
Europe/Berlin DE Berlin/Berlín/Berlin;Munich/Múnich/Munich;Frankfurt/Fráncfort/Francfort;Hamburg/Hamburgo/Hambourg;Cologne/Colonia/Cologne
Europe/Zurich CH Zurich/Zúrich/Zurich;Geneva/Ginebra/Genève;Lausanne/Lausana/Lausanne
Europe/Vienna AT Vienna/Viena/Vienne
Europe/Rome IT Rome/Roma/Rome;Milan/Milán/Milan;Naples/Nápoles/Naples;Turin/Turín/Turin
Europe/Malta MT Valletta/La Valeta/La Valette
Europe/Andorra AD Andorra la Vella/Andorra la Vieja/Andorre-la-Vieille
Europe/Monaco MC Monaco/Mónaco/Monaco
Europe/Copenhagen DK Copenhagen/Copenhague/Copenhague
Europe/Oslo NO Oslo
Europe/Stockholm SE Stockholm/Estocolmo/Stockholm;Gothenburg/Gotemburgo/Göteborg
Europe/Helsinki FI Helsinki
Atlantic/Reykjavik IS Reykjavik/Reikiavik/Reykjavik
Europe/Tallinn EE Tallinn/Tallin/Tallinn
Europe/Riga LV Riga
Europe/Vilnius LT Vilnius/Vilna/Vilnius
Europe/Warsaw PL Warsaw/Varsovia/Varsovie;Krakow/Cracovia/Cracovie
Europe/Prague CZ Prague/Praga/Prague
Europe/Bratislava SK Bratislava
Europe/Budapest HU Budapest
Europe/Ljubljana SI Ljubljana/Liubliana/Ljubljana
Europe/Zagreb HR Zagreb
Europe/Belgrade RS Belgrade/Belgrado/Belgrade
Europe/Sarajevo BA Sarajevo
Europe/Skopje MK Skopje/Skopie/Skopje
Europe/Tirane AL Tirana
Europe/Athens GR Athens/Atenas/Athènes
Europe/Sofia BG Sofia/Sofía/Sofia
Europe/Bucharest RO Bucharest/Bucarest/Bucarest
Europe/Chisinau MD Chisinau/Chisináu/Chisinau
Europe/Kiev UA Kyiv/Kiev/Kyiv
Europe/Minsk BY Minsk
Europe/Istanbul TR Istanbul/Estambul/Istanbul;Ankara
Europe/Moscow RU Moscow/Moscú/Moscou;Saint Petersburg/San Petersburgo/Saint-Pétersbourg
Asia/Yekaterinburg RU Yekaterinburg/Ekaterimburgo/Iekaterinbourg
Asia/Novosibirsk RU Novosibirsk//Novossibirsk
Asia/Vladivostok RU Vladivostok
Asia/Nicosia CY Nicosia//Nicosie
Asia/Tbilisi GE Tbilisi/Tiflis/Tbilissi
Asia/Yerevan AM Yerevan/Ereván/Erevan
Asia/Baku AZ Baku/Bakú/Bakou
America/New_York US New York/Nueva York/New York;Boston;Washington;Miami;Atlanta;Philadelphia/Filadelfia/Philadelphie;Orlando
America/Detroit US Detroit
America/Chicago US Chicago;Houston;Dallas;Austin;Minneapolis;New Orleans/Nueva Orleans/La Nouvelle-Orléans
America/Denver US Denver;Salt Lake City
America/Phoenix US Phoenix
America/Los_Angeles US Los Angeles/Los Ángeles/Los Angeles;San Francisco;Seattle;San Diego;Las Vegas;Portland
America/Anchorage US Anchorage
Pacific/Honolulu US Honolulu
America/Puerto_Rico PR San Juan
America/Toronto CA Toronto;Ottawa;Montreal/Montreal/Montréal;Quebec City/Quebec/Québec
America/Winnipeg CA Winnipeg
America/Edmonton CA Calgary;Edmonton
America/Vancouver CA Vancouver
America/Halifax CA Halifax
America/St_Johns CA St. John's
America/Mexico_City MX Mexico City/Ciudad de México/Mexico;Guadalajara;Monterrey;Puebla
America/Cancun MX Cancún
America/Tijuana MX Tijuana
America/Guatemala GT Guatemala City/Ciudad de Guatemala/Guatemala
America/El_Salvador SV San Salvador
America/Tegucigalpa HN Tegucigalpa
America/Managua NI Managua
America/Costa_Rica CR San José
America/Panama PA Panama City/Ciudad de Panamá/Panama
America/Havana CU Havana/La Habana/La Havane
America/Santo_Domingo DO Santo Domingo//Saint-Domingue
America/Port-au-Prince HT Port-au-Prince/Puerto Príncipe/Port-au-Prince
America/Jamaica JM Kingston
America/Martinique MQ Fort-de-France
America/Guadeloupe GP Pointe-à-Pitre
America/Cayenne GF Cayenne/Cayena/Cayenne
America/Bogota CO Bogotá;Medellín;Cali;Barranquilla
America/Caracas VE Caracas
America/Guayaquil EC Quito;Guayaquil
Pacific/Galapagos EC Galápagos
America/Lima PE Lima
America/La_Paz BO La Paz;Santa Cruz
America/Santiago CL Santiago
America/Asuncion PY Asunción
America/Montevideo UY Montevideo
America/Buenos_Aires AR Buenos Aires;Córdoba;Rosario;Mendoza
America/Sao_Paulo BR São Paulo;Rio de Janeiro/Río de Janeiro/Rio de Janeiro;Brasilia;Porto Alegre;Belo Horizonte
America/Bahia BR Salvador
America/Fortaleza BR Fortaleza
America/Recife BR Recife
America/Manaus BR Manaus/Manaos/Manaus
Africa/Casablanca MA Casablanca;Rabat;Marrakesh/Marrakech/Marrakech
Africa/Algiers DZ Algiers/Argel/Alger
Africa/Tunis TN Tunis/Túnez/Tunis
Africa/Tripoli LY Tripoli/Trípoli/Tripoli
Africa/Cairo EG Cairo/El Cairo/Le Caire
Africa/Dakar SN Dakar
Africa/Bamako ML Bamako
Africa/Abidjan CI Abidjan/Abiyán/Abidjan
Africa/Accra GH Accra
Africa/Lagos NG Lagos;Abuja
Africa/Douala CM Douala/Duala/Douala
Africa/Libreville GA Libreville
Africa/Malabo GQ Malabo
Africa/Kinshasa CD Kinshasa
Africa/Luanda AO Luanda
Africa/Johannesburg ZA Johannesburg/Johannesburgo/Johannesburg;Cape Town/Ciudad del Cabo/Le Cap
Africa/Harare ZW Harare
Africa/Maputo MZ Maputo
Africa/Kigali RW Kigali
Africa/Nairobi KE Nairobi
Africa/Kampala UG Kampala
Africa/Dar_es_Salaam TZ Dar es Salaam/Dar es-Salam/Dar es Salam
Africa/Addis_Ababa ET Addis Ababa/Adís Abeba/Addis-Abeba
Indian/Antananarivo MG Antananarivo
Indian/Reunion RE Saint-Denis
Indian/Mauritius MU Port Louis
Asia/Jerusalem IL Tel Aviv//Tel-Aviv;Jerusalem/Jerusalén/Jérusalem
Asia/Beirut LB Beirut//Beyrouth
Asia/Amman JO Amman/Amán/Amman
Asia/Damascus SY Damascus/Damasco/Damas
Asia/Baghdad IQ Baghdad/Bagdad/Bagdad
Asia/Kuwait KW Kuwait City/Kuwait/Koweït
Asia/Riyadh SA Riyadh/Riad/Riyad;Jeddah/Yeda/Djeddah
Asia/Bahrain BH Manama
Asia/Qatar QA Doha
Asia/Dubai AE Dubai/Dubái/Dubaï;Abu Dhabi/Abu Dabi/Abou Dabi
Asia/Muscat OM Muscat/Mascate/Mascate
Asia/Tehran IR Tehran/Teherán/Téhéran
Asia/Kabul AF Kabul//Kaboul
Asia/Karachi PK Karachi;Lahore;Islamabad
Asia/Calcutta IN New Delhi/Nueva Delhi/New Delhi;Mumbai/Bombay/Bombay;Bangalore;Chennai;Kolkata/Calcuta/Calcutta;Hyderabad
Asia/Colombo LK Colombo
Asia/Katmandu NP Kathmandu/Katmandú/Katmandou
Asia/Dhaka BD Dhaka/Daca/Dacca
Asia/Tashkent UZ Tashkent/Taskent/Tachkent
Asia/Almaty KZ Almaty
Asia/Rangoon MM Yangon/Rangún/Rangoun
Asia/Bangkok TH Bangkok
Asia/Saigon VN Ho Chi Minh City/Ciudad Ho Chi Minh/Hô Chi Minh-Ville;Hanoi/Hanói/Hanoï
Asia/Phnom_Penh KH Phnom Penh/Nom Pen/Phnom Penh
Asia/Kuala_Lumpur MY Kuala Lumpur
Asia/Singapore SG Singapore/Singapur/Singapour
Asia/Jakarta ID Jakarta/Yakarta/Jakarta
Asia/Makassar ID Bali
Asia/Manila PH Manila//Manille
Asia/Hong_Kong HK Hong Kong
Asia/Macau MO Macau/Macao/Macao
Asia/Shanghai CN Shanghai/Shanghái/Shanghai;Beijing/Pekín/Pékin;Shenzhen;Guangzhou/Cantón/Canton
Asia/Taipei TW Taipei/Taipéi/Taipei
Asia/Seoul KR Seoul/Seúl/Séoul;Busan
Asia/Tokyo JP Tokyo/Tokio/Tokyo;Osaka;Kyoto/Kioto/Kyoto
Asia/Ulaanbaatar MN Ulaanbaatar/Ulán Bator/Oulan-Bator
Australia/Perth AU Perth
Australia/Darwin AU Darwin
Australia/Adelaide AU Adelaide/Adelaida/Adélaïde
Australia/Brisbane AU Brisbane
Australia/Sydney AU Sydney/Sídney/Sydney;Canberra
Australia/Melbourne AU Melbourne
Australia/Hobart AU Hobart
Pacific/Auckland NZ Auckland;Wellington
Pacific/Fiji FJ Suva
Pacific/Noumea NC Nouméa/Numea/Nouméa
Pacific/Tahiti PF Tahiti/Tahití/Tahiti
`;

export interface Place {
  /** Name in links: `new-york`, or the time zone itself when it is not a city of the list. */
  id: string;
  zone: string;
  names: Record<Lang, string>;
  country?: string;
}

const RENAMED: Record<string, string> = {
  'Asia/Kolkata': 'Asia/Calcutta', 'Europe/Kyiv': 'Europe/Kiev', 'Asia/Ho_Chi_Minh': 'Asia/Saigon', 'Asia/Kathmandu': 'Asia/Katmandu',
  'Asia/Yangon': 'Asia/Rangoon', 'America/Argentina/Buenos_Aires': 'America/Buenos_Aires',
};

/** Lower case, without accents or punctuation. */
export const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export const cities: Place[] = LIST.trim().split('\n').flatMap((line) => {
  const [, zone, country, names] = line.match(/^(\S+) (\S+) (.+)$/)!;
  return names.split(';').map((name) => {
    const [en, es, fr] = name.split('/');
    return { id: plain(en).replaceAll(' ', '-'), zone, country, names: { en, es: es || en, fr: fr || en } };
  });
});
const byId = new Map(cities.map((city) => [city.id, city]));

function fromZone(zone: string): Place | null {
  try { new Intl.DateTimeFormat('en', { timeZone: zone }); } catch { return null; }
  const name = zone.split('/').pop()!.replaceAll('_', ' ');
  return { id: zone, zone, names: { en: name, es: name, fr: name } };
}
/** The place with a name of a link. Time zones are told apart by their slash. */
export const findPlace = (id: string): Place | null => byId.get(id) ?? (/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+$/.test(id) ? fromZone(id) : null);

/** The main city of the time zone of this device. */
export function localPlace(): Place | null {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return zone ? cities.find((city) => city.zone === (RENAMED[zone] ?? zone)) ?? fromZone(zone) : null;
}

let others: Place[] | undefined;
/** Zones that only the browser knows, for whoever does not find their city. */
function otherZones(): Place[] {
  const known = new Set(cities.map((city) => city.zone));
  return others ??= Intl.supportedValuesOf('timeZone').filter((zone) => zone.includes('/') && !zone.startsWith('Etc/') && !known.has(RENAMED[zone] ?? zone)).flatMap((zone) => fromZone(zone) ?? []);
}

/** Cities whose name, in any language, or country matches. Those that start with the text come first. */
export function search(text: string, lang: Lang, countryName: (code: string) => string, limit = 8): Place[] {
  const query = plain(text);
  if (!query) return [];
  const rank = (place: Place) => {
    const names = [...Object.values(place.names), place.id].map(plain);
    if (plain(place.names[lang]).startsWith(query)) return 0;
    if (names.some((name) => name.startsWith(query))) return 1;
    if (place.country && plain(countryName(place.country)).startsWith(query)) return 2;
    return [...names, place.country ? plain(countryName(place.country)) : ''].some((name) => name.includes(` ${query}`)) ? 3 : 9;
  };
  return [...cities, ...otherZones()].map((place) => ({ place, rank: rank(place) })).filter((r) => r.rank < 9)
    .sort((a, b) => a.rank - b.rank).slice(0, limit).map((r) => r.place);
}
