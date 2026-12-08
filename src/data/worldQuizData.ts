import { Continent } from './countries';

export type QuizScope = 'World' | Continent;

export interface WorldQuizCountry {
  iso2: string;
  isoNumeric: string;
  continent: Continent;
  lat: number;
  lon: number;
  microstate?: boolean;
  nameEn: string;
  nameNl: string;
  aliases?: string[];
  capitalEn: string;
  capitalNl: string;
  capitalAliases?: string[];
}

export const QUIZ_SCOPES: readonly QuizScope[] = [
  'World',
  'Europe',
  'Asia',
  'Africa',
  'North America',
  'South America',
  'Oceania',
];

export const CONTINENT_LABELS: Record<QuizScope, { nl: string; en: string }> = {
  World: { nl: 'Wereldwijd', en: 'World' },
  Europe: { nl: 'Europa', en: 'Europe' },
  Asia: { nl: 'Azië', en: 'Asia' },
  Africa: { nl: 'Afrika', en: 'Africa' },
  'North America': { nl: 'Noord-Amerika', en: 'North America' },
  'South America': { nl: 'Zuid-Amerika', en: 'South America' },
  Oceania: { nl: 'Oceanië', en: 'Oceania' },
};

/**
 * Complete list of all 197 sovereign states (193 UN members + Vatican City, Palestine, Kosovo, Taiwan)
 * with official English & Dutch country names, capitals, accepted aliases, ISO codes, and coordinates.
 */
export const WORLD_QUIZ_COUNTRIES: readonly WorldQuizCountry[] = [
  // =========================================================================
  // EUROPE (45)
  // =========================================================================
  { iso2: 'AL', isoNumeric: '008', continent: 'Europe', lat: 41.33, lon: 19.82, nameEn: 'Albania', nameNl: 'Albanië', capitalEn: 'Tirana', capitalNl: 'Tirana' },
  { iso2: 'AD', isoNumeric: '020', continent: 'Europe', lat: 42.51, lon: 1.52, microstate: true, nameEn: 'Andorra', nameNl: 'Andorra', capitalEn: 'Andorra la Vella', capitalNl: 'Andorra la Vella', capitalAliases: ['Andorra'] },
  { iso2: 'AT', isoNumeric: '040', continent: 'Europe', lat: 47.52, lon: 14.55, nameEn: 'Austria', nameNl: 'Oostenrijk', aliases: ['Osterreich'], capitalEn: 'Vienna', capitalNl: 'Wenen', capitalAliases: ['Wien'] },
  { iso2: 'BY', isoNumeric: '112', continent: 'Europe', lat: 53.71, lon: 27.95, nameEn: 'Belarus', nameNl: 'Wit-Rusland', aliases: ['Wit Rusland', 'Belarussia'], capitalEn: 'Minsk', capitalNl: 'Minsk' },
  { iso2: 'BE', isoNumeric: '056', continent: 'Europe', lat: 50.50, lon: 4.47, nameEn: 'Belgium', nameNl: 'België', aliases: ['Belgie'], capitalEn: 'Brussels', capitalNl: 'Brussel', capitalAliases: ['Bruxelles'] },
  { iso2: 'BA', isoNumeric: '070', continent: 'Europe', lat: 43.92, lon: 17.68, nameEn: 'Bosnia and Herzegovina', nameNl: 'Bosnië en Herzegovina', aliases: ['Bosnia', 'Bosnie', 'Bosnia & Herzegovina', 'Bosnie-Herzegovina', 'Bosnia-Herzegovina'], capitalEn: 'Sarajevo', capitalNl: 'Sarajevo' },
  { iso2: 'BG', isoNumeric: '100', continent: 'Europe', lat: 42.73, lon: 25.49, nameEn: 'Bulgaria', nameNl: 'Bulgarije', capitalEn: 'Sofia', capitalNl: 'Sofia' },
  { iso2: 'HR', isoNumeric: '191', continent: 'Europe', lat: 45.10, lon: 15.20, nameEn: 'Croatia', nameNl: 'Kroatië', aliases: ['Kroatie'], capitalEn: 'Zagreb', capitalNl: 'Zagreb' },
  { iso2: 'CY', isoNumeric: '196', continent: 'Europe', lat: 35.13, lon: 33.43, nameEn: 'Cyprus', nameNl: 'Cyprus', capitalEn: 'Nicosia', capitalNl: 'Nicosia' },
  { iso2: 'CZ', isoNumeric: '203', continent: 'Europe', lat: 49.82, lon: 15.47, nameEn: 'Czechia', nameNl: 'Tsjechië', aliases: ['Czech Republic', 'Tsjechie'], capitalEn: 'Prague', capitalNl: 'Praag', capitalAliases: ['Praha'] },
  { iso2: 'DK', isoNumeric: '208', continent: 'Europe', lat: 56.26, lon: 9.50, nameEn: 'Denmark', nameNl: 'Denemarken', aliases: ['Danmark'], capitalEn: 'Copenhagen', capitalNl: 'Kopenhagen', capitalAliases: ['Kobenhavn'] },
  { iso2: 'EE', isoNumeric: '233', continent: 'Europe', lat: 58.60, lon: 25.01, nameEn: 'Estonia', nameNl: 'Estland', capitalEn: 'Tallinn', capitalNl: 'Tallinn' },
  { iso2: 'FI', isoNumeric: '246', continent: 'Europe', lat: 61.92, lon: 25.75, nameEn: 'Finland', nameNl: 'Finland', aliases: ['Suomi'], capitalEn: 'Helsinki', capitalNl: 'Helsinki' },
  { iso2: 'FR', isoNumeric: '250', continent: 'Europe', lat: 46.23, lon: 2.21, nameEn: 'France', nameNl: 'Frankrijk', capitalEn: 'Paris', capitalNl: 'Parijs' },
  { iso2: 'DE', isoNumeric: '276', continent: 'Europe', lat: 51.16, lon: 10.45, nameEn: 'Germany', nameNl: 'Duitsland', aliases: ['Deutschland'], capitalEn: 'Berlin', capitalNl: 'Berlijn' },
  { iso2: 'GR', isoNumeric: '300', continent: 'Europe', lat: 39.07, lon: 21.82, nameEn: 'Greece', nameNl: 'Griekenland', aliases: ['Hellas'], capitalEn: 'Athens', capitalNl: 'Athene' },
  { iso2: 'HU', isoNumeric: '348', continent: 'Europe', lat: 47.16, lon: 19.50, nameEn: 'Hungary', nameNl: 'Hongarije', capitalEn: 'Budapest', capitalNl: 'Boedapest' },
  { iso2: 'IS', isoNumeric: '352', continent: 'Europe', lat: 64.96, lon: -19.02, nameEn: 'Iceland', nameNl: 'IJsland', aliases: ['Island'], capitalEn: 'Reykjavik', capitalNl: 'Reykjavik', capitalAliases: ['Reykjavík'] },
  { iso2: 'IE', isoNumeric: '372', continent: 'Europe', lat: 53.41, lon: -8.24, nameEn: 'Ireland', nameNl: 'Ierland', aliases: ['Eire', 'Republic of Ireland'], capitalEn: 'Dublin', capitalNl: 'Dublin' },
  { iso2: 'IT', isoNumeric: '380', continent: 'Europe', lat: 41.87, lon: 12.57, nameEn: 'Italy', nameNl: 'Italië', aliases: ['Italie', 'Italia'], capitalEn: 'Rome', capitalNl: 'Rome', capitalAliases: ['Roma'] },
  { iso2: 'XK', isoNumeric: '999', continent: 'Europe', lat: 42.60, lon: 20.90, microstate: true, nameEn: 'Kosovo', nameNl: 'Kosovo', capitalEn: 'Pristina', capitalNl: 'Pristina', capitalAliases: ['Prishtina'] },
  { iso2: 'LV', isoNumeric: '428', continent: 'Europe', lat: 56.88, lon: 24.60, nameEn: 'Latvia', nameNl: 'Letland', capitalEn: 'Riga', capitalNl: 'Riga' },
  { iso2: 'LI', isoNumeric: '438', continent: 'Europe', lat: 47.16, lon: 9.55, microstate: true, nameEn: 'Liechtenstein', nameNl: 'Liechtenstein', capitalEn: 'Vaduz', capitalNl: 'Vaduz' },
  { iso2: 'LT', isoNumeric: '440', continent: 'Europe', lat: 55.17, lon: 23.88, nameEn: 'Lithuania', nameNl: 'Litouwen', capitalEn: 'Vilnius', capitalNl: 'Vilnius' },
  { iso2: 'LU', isoNumeric: '442', continent: 'Europe', lat: 49.81, lon: 6.13, nameEn: 'Luxembourg', nameNl: 'Luxemburg', capitalEn: 'Luxembourg', capitalNl: 'Luxemburg', capitalAliases: ['Luxembourg City', 'Luxemburg-Stad'] },
  { iso2: 'MT', isoNumeric: '470', continent: 'Europe', lat: 35.90, lon: 14.51, microstate: true, nameEn: 'Malta', nameNl: 'Malta', capitalEn: 'Valletta', capitalNl: 'Valletta' },
  { iso2: 'MD', isoNumeric: '498', continent: 'Europe', lat: 47.41, lon: 28.37, nameEn: 'Moldova', nameNl: 'Moldavië', aliases: ['Moldavie'], capitalEn: 'Chisinau', capitalNl: 'Chisinau', capitalAliases: ['Chișinău', 'Kishinev'] },
  { iso2: 'MC', isoNumeric: '492', continent: 'Europe', lat: 43.73, lon: 7.42, microstate: true, nameEn: 'Monaco', nameNl: 'Monaco', capitalEn: 'Monaco', capitalNl: 'Monaco', capitalAliases: ['Monaco-Ville'] },
  { iso2: 'ME', isoNumeric: '499', continent: 'Europe', lat: 42.71, lon: 19.37, nameEn: 'Montenegro', nameNl: 'Montenegro', capitalEn: 'Podgorica', capitalNl: 'Podgorica' },
  { iso2: 'NL', isoNumeric: '528', continent: 'Europe', lat: 52.13, lon: 5.29, nameEn: 'Netherlands', nameNl: 'Nederland', aliases: ['Holland', 'The Netherlands'], capitalEn: 'Amsterdam', capitalNl: 'Amsterdam' },
  { iso2: 'MK', isoNumeric: '807', continent: 'Europe', lat: 41.61, lon: 21.75, nameEn: 'North Macedonia', nameNl: 'Noord-Macedonië', aliases: ['Macedonia', 'Macedonie', 'Noord Macedonie'], capitalEn: 'Skopje', capitalNl: 'Skopje' },
  { iso2: 'NO', isoNumeric: '578', continent: 'Europe', lat: 60.47, lon: 8.47, nameEn: 'Norway', nameNl: 'Noorwegen', aliases: ['Norge'], capitalEn: 'Oslo', capitalNl: 'Oslo' },
  { iso2: 'PL', isoNumeric: '616', continent: 'Europe', lat: 51.92, lon: 19.15, nameEn: 'Poland', nameNl: 'Polen', aliases: ['Polska'], capitalEn: 'Warsaw', capitalNl: 'Warschau', capitalAliases: ['Warszawa'] },
  { iso2: 'PT', isoNumeric: '620', continent: 'Europe', lat: 39.40, lon: -8.22, nameEn: 'Portugal', nameNl: 'Portugal', capitalEn: 'Lisbon', capitalNl: 'Lissabon', capitalAliases: ['Lisboa'] },
  { iso2: 'RO', isoNumeric: '642', continent: 'Europe', lat: 45.94, lon: 24.97, nameEn: 'Romania', nameNl: 'Roemenië', aliases: ['Roemenie'], capitalEn: 'Bucharest', capitalNl: 'Boekarest', capitalAliases: ['Bucuresti'] },
  { iso2: 'RU', isoNumeric: '643', continent: 'Europe', lat: 61.52, lon: 105.32, nameEn: 'Russia', nameNl: 'Rusland', aliases: ['Russian Federation', 'Russische Federatie'], capitalEn: 'Moscow', capitalNl: 'Moskou', capitalAliases: ['Moskva'] },
  { iso2: 'SM', isoNumeric: '674', continent: 'Europe', lat: 43.94, lon: 12.46, microstate: true, nameEn: 'San Marino', nameNl: 'San Marino', capitalEn: 'San Marino', capitalNl: 'San Marino', capitalAliases: ['City of San Marino'] },
  { iso2: 'RS', isoNumeric: '688', continent: 'Europe', lat: 44.02, lon: 21.01, nameEn: 'Serbia', nameNl: 'Servië', aliases: ['Servie'], capitalEn: 'Belgrade', capitalNl: 'Belgrado', capitalAliases: ['Beograd'] },
  { iso2: 'SK', isoNumeric: '703', continent: 'Europe', lat: 48.67, lon: 19.70, nameEn: 'Slovakia', nameNl: 'Slowakije', capitalEn: 'Bratislava', capitalNl: 'Bratislava' },
  { iso2: 'SI', isoNumeric: '705', continent: 'Europe', lat: 46.15, lon: 14.99, nameEn: 'Slovenia', nameNl: 'Slovenië', aliases: ['Slovenie'], capitalEn: 'Ljubljana', capitalNl: 'Ljubljana' },
  { iso2: 'ES', isoNumeric: '724', continent: 'Europe', lat: 40.46, lon: -3.75, nameEn: 'Spain', nameNl: 'Spanje', aliases: ['Espana'], capitalEn: 'Madrid', capitalNl: 'Madrid' },
  { iso2: 'SE', isoNumeric: '752', continent: 'Europe', lat: 60.13, lon: 18.64, nameEn: 'Sweden', nameNl: 'Zweden', aliases: ['Sverige'], capitalEn: 'Stockholm', capitalNl: 'Stockholm' },
  { iso2: 'CH', isoNumeric: '756', continent: 'Europe', lat: 46.82, lon: 8.23, nameEn: 'Switzerland', nameNl: 'Zwitserland', aliases: ['Suisse', 'Schweiz'], capitalEn: 'Bern', capitalNl: 'Bern', capitalAliases: ['Berne'] },
  { iso2: 'UA', isoNumeric: '804', continent: 'Europe', lat: 48.38, lon: 31.17, nameEn: 'Ukraine', nameNl: 'Oekraïne', aliases: ['Oekraine'], capitalEn: 'Kyiv', capitalNl: 'Kiev', capitalAliases: ['Kiev', 'Kyiv'] },
  { iso2: 'GB', isoNumeric: '826', continent: 'Europe', lat: 55.38, lon: -3.44, nameEn: 'United Kingdom', nameNl: 'Verenigd Koninkrijk', aliases: ['UK', 'VK', 'Britain', 'Great Britain', 'Groot-Brittannie', 'Groot Brittannie', 'England', 'Engeland'], capitalEn: 'London', capitalNl: 'Londen' },
  { iso2: 'VA', isoNumeric: '336', continent: 'Europe', lat: 41.90, lon: 12.45, microstate: true, nameEn: 'Vatican City', nameNl: 'Vaticaanstad', aliases: ['Vatican', 'Vaticaan', 'Holy See', 'Heilige Stoel'], capitalEn: 'Vatican City', capitalNl: 'Vaticaanstad', capitalAliases: ['Vatican', 'Vaticaan'] },

  // =========================================================================
  // ASIA (48)
  // =========================================================================
  { iso2: 'AF', isoNumeric: '004', continent: 'Asia', lat: 33.94, lon: 67.71, nameEn: 'Afghanistan', nameNl: 'Afghanistan', capitalEn: 'Kabul', capitalNl: 'Kaboel' },
  { iso2: 'AM', isoNumeric: '051', continent: 'Asia', lat: 40.07, lon: 45.04, nameEn: 'Armenia', nameNl: 'Armenië', aliases: ['Armenie'], capitalEn: 'Yerevan', capitalNl: 'Jerevan' },
  { iso2: 'AZ', isoNumeric: '031', continent: 'Asia', lat: 40.14, lon: 47.58, nameEn: 'Azerbaijan', nameNl: 'Azerbeidzjan', capitalEn: 'Baku', capitalNl: 'Bakoe' },
  { iso2: 'BH', isoNumeric: '048', continent: 'Asia', lat: 26.07, lon: 50.56, microstate: true, nameEn: 'Bahrain', nameNl: 'Bahrein', capitalEn: 'Manama', capitalNl: 'Manama' },
  { iso2: 'BD', isoNumeric: '050', continent: 'Asia', lat: 23.68, lon: 90.36, nameEn: 'Bangladesh', nameNl: 'Bangladesh', capitalEn: 'Dhaka', capitalNl: 'Dhaka', capitalAliases: ['Dacca'] },
  { iso2: 'BT', isoNumeric: '064', continent: 'Asia', lat: 27.51, lon: 90.43, nameEn: 'Bhutan', nameNl: 'Bhutan', aliases: ['Boetan'], capitalEn: 'Thimphu', capitalNl: 'Thimphu' },
  { iso2: 'BN', isoNumeric: '096', continent: 'Asia', lat: 4.54, lon: 114.73, nameEn: 'Brunei', nameNl: 'Brunei', aliases: ['Brunei Darussalam'], capitalEn: 'Bandar Seri Begawan', capitalNl: 'Bandar Seri Begawan' },
  { iso2: 'KH', isoNumeric: '116', continent: 'Asia', lat: 12.57, lon: 104.99, nameEn: 'Cambodia', nameNl: 'Cambodja', capitalEn: 'Phnom Penh', capitalNl: 'Phnom Penh' },
  { iso2: 'CN', isoNumeric: '156', continent: 'Asia', lat: 35.86, lon: 104.20, nameEn: 'China', nameNl: 'China', aliases: ['PRC', 'Volksrepubliek China'], capitalEn: 'Beijing', capitalNl: 'Peking' },
  { iso2: 'GE', isoNumeric: '268', continent: 'Asia', lat: 42.32, lon: 43.36, nameEn: 'Georgia', nameNl: 'Georgië', aliases: ['Georgie'], capitalEn: 'Tbilisi', capitalNl: 'Tbilisi' },
  { iso2: 'IN', isoNumeric: '356', continent: 'Asia', lat: 20.59, lon: 78.96, nameEn: 'India', nameNl: 'India', capitalEn: 'New Delhi', capitalNl: 'New Delhi', capitalAliases: ['Nieuw-Delhi', 'Nieuw Delhi', 'Delhi'] },
  { iso2: 'ID', isoNumeric: '360', continent: 'Asia', lat: -0.79, lon: 113.92, nameEn: 'Indonesia', nameNl: 'Indonesië', aliases: ['Indonesie'], capitalEn: 'Jakarta', capitalNl: 'Jakarta', capitalAliases: ['Nusantara'] },
  { iso2: 'IR', isoNumeric: '364', continent: 'Asia', lat: 32.43, lon: 53.69, nameEn: 'Iran', nameNl: 'Iran', aliases: ['Persia', 'Perzie'], capitalEn: 'Tehran', capitalNl: 'Teheran' },
  { iso2: 'IQ', isoNumeric: '368', continent: 'Asia', lat: 33.22, lon: 43.68, nameEn: 'Iraq', nameNl: 'Irak', capitalEn: 'Baghdad', capitalNl: 'Bagdad' },
  { iso2: 'IL', isoNumeric: '376', continent: 'Asia', lat: 31.05, lon: 34.85, nameEn: 'Israel', nameNl: 'Israël', capitalEn: 'Jerusalem', capitalNl: 'Jeruzalem' },
  { iso2: 'JP', isoNumeric: '392', continent: 'Asia', lat: 36.20, lon: 138.25, nameEn: 'Japan', nameNl: 'Japan', aliases: ['Nippon'], capitalEn: 'Tokyo', capitalNl: 'Tokio' },
  { iso2: 'JO', isoNumeric: '400', continent: 'Asia', lat: 30.59, lon: 36.24, nameEn: 'Jordan', nameNl: 'Jordanië', aliases: ['Jordanie'], capitalEn: 'Amman', capitalNl: 'Amman' },
  { iso2: 'KZ', isoNumeric: '398', continent: 'Asia', lat: 48.02, lon: 66.92, nameEn: 'Kazakhstan', nameNl: 'Kazachstan', capitalEn: 'Astana', capitalNl: 'Astana', capitalAliases: ['Nur-Sultan', 'Noersoeltan'] },
  { iso2: 'KW', isoNumeric: '414', continent: 'Asia', lat: 29.31, lon: 47.48, nameEn: 'Kuwait', nameNl: 'Koeweit', capitalEn: 'Kuwait City', capitalNl: 'Koeweit-Stad', capitalAliases: ['Kuwait', 'Koeweit'] },
  { iso2: 'KG', isoNumeric: '417', continent: 'Asia', lat: 41.20, lon: 74.77, nameEn: 'Kyrgyzstan', nameNl: 'Kirgizië', aliases: ['Kirgizie', 'Kirgizstan'], capitalEn: 'Bishkek', capitalNl: 'Bisjkek' },
  { iso2: 'LA', isoNumeric: '418', continent: 'Asia', lat: 19.86, lon: 102.50, nameEn: 'Laos', nameNl: 'Laos', capitalEn: 'Vientiane', capitalNl: 'Vientiane' },
  { iso2: 'LB', isoNumeric: '422', continent: 'Asia', lat: 33.85, lon: 35.86, nameEn: 'Lebanon', nameNl: 'Libanon', capitalEn: 'Beirut', capitalNl: 'Beiroet' },
  { iso2: 'MY', isoNumeric: '458', continent: 'Asia', lat: 4.21, lon: 101.98, nameEn: 'Malaysia', nameNl: 'Maleisië', aliases: ['Maleisie'], capitalEn: 'Kuala Lumpur', capitalNl: 'Kuala Lumpur' },
  { iso2: 'MV', isoNumeric: '462', continent: 'Asia', lat: 3.20, lon: 73.22, microstate: true, nameEn: 'Maldives', nameNl: 'Malediven', aliases: ['Maldiven'], capitalEn: 'Male', capitalNl: 'Malé', capitalAliases: ['Male'] },
  { iso2: 'MN', isoNumeric: '496', continent: 'Asia', lat: 46.86, lon: 103.85, nameEn: 'Mongolia', nameNl: 'Mongolië', aliases: ['Mongolie'], capitalEn: 'Ulaanbaatar', capitalNl: 'Ulaanbaatar', capitalAliases: ['Ulan Bator', 'Oelan-Bator'] },
  { iso2: 'MM', isoNumeric: '104', continent: 'Asia', lat: 21.92, lon: 95.96, nameEn: 'Myanmar', nameNl: 'Myanmar', aliases: ['Burma', 'Birma'], capitalEn: 'Naypyidaw', capitalNl: 'Naypyidaw', capitalAliases: ['Nay Pyi Taw'] },
  { iso2: 'NP', isoNumeric: '524', continent: 'Asia', lat: 28.39, lon: 84.12, nameEn: 'Nepal', nameNl: 'Nepal', capitalEn: 'Kathmandu', capitalNl: 'Kathmandu', capitalAliases: ['Katmandu'] },
  { iso2: 'KP', isoNumeric: '408', continent: 'Asia', lat: 40.34, lon: 127.51, nameEn: 'North Korea', nameNl: 'Noord-Korea', aliases: ['Noord Korea', 'DPRK'], capitalEn: 'Pyongyang', capitalNl: 'Pyongyang', capitalAliases: ['Pjongjang'] },
  { iso2: 'OM', isoNumeric: '512', continent: 'Asia', lat: 21.47, lon: 55.98, nameEn: 'Oman', nameNl: 'Oman', capitalEn: 'Muscat', capitalNl: 'Masqat', capitalAliases: ['Maskat'] },
  { iso2: 'PK', isoNumeric: '586', continent: 'Asia', lat: 30.38, lon: 69.35, nameEn: 'Pakistan', nameNl: 'Pakistan', capitalEn: 'Islamabad', capitalNl: 'Islamabad' },
  { iso2: 'PS', isoNumeric: '275', continent: 'Asia', lat: 31.95, lon: 35.23, microstate: true, nameEn: 'Palestine', nameNl: 'Palestina', aliases: ['State of Palestine', 'Palestijnse Gebieden'], capitalEn: 'Ramallah', capitalNl: 'Ramallah', capitalAliases: ['East Jerusalem', 'Oost-Jeruzalem'] },
  { iso2: 'PH', isoNumeric: '608', continent: 'Asia', lat: 12.88, lon: 121.77, nameEn: 'Philippines', nameNl: 'Filipijnen', aliases: ['The Philippines'], capitalEn: 'Manila', capitalNl: 'Manilla' },
  { iso2: 'QA', isoNumeric: '634', continent: 'Asia', lat: 25.35, lon: 51.18, nameEn: 'Qatar', nameNl: 'Qatar', aliases: ['Katar'], capitalEn: 'Doha', capitalNl: 'Doha' },
  { iso2: 'SA', isoNumeric: '682', continent: 'Asia', lat: 23.89, lon: 45.08, nameEn: 'Saudi Arabia', nameNl: 'Saoedi-Arabië', aliases: ['Saudi', 'Saoedi Arabie', 'Saudie-Arabie'], capitalEn: 'Riyadh', capitalNl: 'Riyad', capitalAliases: ['Riaad'] },
  { iso2: 'SG', isoNumeric: '702', continent: 'Asia', lat: 1.35, lon: 103.82, microstate: true, nameEn: 'Singapore', nameNl: 'Singapore', capitalEn: 'Singapore', capitalNl: 'Singapore' },
  { iso2: 'KR', isoNumeric: '410', continent: 'Asia', lat: 35.91, lon: 127.77, nameEn: 'South Korea', nameNl: 'Zuid-Korea', aliases: ['Zuid Korea', 'Republic of Korea'], capitalEn: 'Seoul', capitalNl: 'Seoel' },
  { iso2: 'LK', isoNumeric: '144', continent: 'Asia', lat: 7.87, lon: 80.77, nameEn: 'Sri Lanka', nameNl: 'Sri Lanka', aliases: ['Ceylon'], capitalEn: 'Sri Jayawardenepura Kotte', capitalNl: 'Sri Jayawardenepura Kotte', capitalAliases: ['Colombo', 'Kotte'] },
  { iso2: 'SY', isoNumeric: '760', continent: 'Asia', lat: 34.80, lon: 38.99, nameEn: 'Syria', nameNl: 'Syrië', aliases: ['Syrie'], capitalEn: 'Damascus', capitalNl: 'Damascus' },
  { iso2: 'TW', isoNumeric: '158', continent: 'Asia', lat: 23.70, lon: 120.96, nameEn: 'Taiwan', nameNl: 'Taiwan', aliases: ['Republic of China'], capitalEn: 'Taipei', capitalNl: 'Taipei' },
  { iso2: 'TJ', isoNumeric: '762', continent: 'Asia', lat: 38.86, lon: 71.28, nameEn: 'Tajikistan', nameNl: 'Tadzjikistan', capitalEn: 'Dushanbe', capitalNl: 'Doesjanbe' },
  { iso2: 'TH', isoNumeric: '764', continent: 'Asia', lat: 15.87, lon: 100.99, nameEn: 'Thailand', nameNl: 'Thailand', capitalEn: 'Bangkok', capitalNl: 'Bangkok' },
  { iso2: 'TL', isoNumeric: '626', continent: 'Asia', lat: -8.87, lon: 125.73, nameEn: 'Timor-Leste', nameNl: 'Oost-Timor', aliases: ['East Timor', 'Oost Timor'], capitalEn: 'Dili', capitalNl: 'Dili' },
  { iso2: 'TR', isoNumeric: '792', continent: 'Asia', lat: 38.96, lon: 35.24, nameEn: 'Turkey', nameNl: 'Turkije', aliases: ['Turkiye', 'Türkiye'], capitalEn: 'Ankara', capitalNl: 'Ankara' },
  { iso2: 'TM', isoNumeric: '795', continent: 'Asia', lat: 38.97, lon: 59.56, nameEn: 'Turkmenistan', nameNl: 'Turkmenistan', capitalEn: 'Ashgabat', capitalNl: 'Asjchabad', capitalAliases: ['Asjgabat'] },
  { iso2: 'AE', isoNumeric: '784', continent: 'Asia', lat: 23.42, lon: 53.85, nameEn: 'United Arab Emirates', nameNl: 'Verenigde Arabische Emiraten', aliases: ['UAE', 'VAE', 'Emirates', 'Emiraten'], capitalEn: 'Abu Dhabi', capitalNl: 'Abu Dhabi' },
  { iso2: 'UZ', isoNumeric: '860', continent: 'Asia', lat: 41.38, lon: 64.59, nameEn: 'Uzbekistan', nameNl: 'Oezbekistan', capitalEn: 'Tashkent', capitalNl: 'Tasjkent' },
  { iso2: 'VN', isoNumeric: '704', continent: 'Asia', lat: 14.06, lon: 108.28, nameEn: 'Vietnam', nameNl: 'Vietnam', aliases: ['Viet Nam'], capitalEn: 'Hanoi', capitalNl: 'Hanoi' },
  { iso2: 'YE', isoNumeric: '887', continent: 'Asia', lat: 15.55, lon: 48.52, nameEn: 'Yemen', nameNl: 'Jemen', capitalEn: 'Sanaa', capitalNl: 'Sanaa', capitalAliases: ["Sana'a"] },

  // =========================================================================
  // AFRICA (54)
  // =========================================================================
  { iso2: 'DZ', isoNumeric: '012', continent: 'Africa', lat: 28.03, lon: 1.66, nameEn: 'Algeria', nameNl: 'Algerije', capitalEn: 'Algiers', capitalNl: 'Algiers' },
  { iso2: 'AO', isoNumeric: '024', continent: 'Africa', lat: -11.20, lon: 17.87, nameEn: 'Angola', nameNl: 'Angola', capitalEn: 'Luanda', capitalNl: 'Luanda' },
  { iso2: 'BJ', isoNumeric: '204', continent: 'Africa', lat: 9.31, lon: 2.32, nameEn: 'Benin', nameNl: 'Benin', capitalEn: 'Porto-Novo', capitalNl: 'Porto-Novo', capitalAliases: ['Porto Novo'] },
  { iso2: 'BW', isoNumeric: '072', continent: 'Africa', lat: -22.33, lon: 24.68, nameEn: 'Botswana', nameNl: 'Botswana', capitalEn: 'Gaborone', capitalNl: 'Gaborone' },
  { iso2: 'BF', isoNumeric: '854', continent: 'Africa', lat: 12.24, lon: -1.56, nameEn: 'Burkina Faso', nameNl: 'Burkina Faso', capitalEn: 'Ouagadougou', capitalNl: 'Ouagadougou' },
  { iso2: 'BI', isoNumeric: '108', continent: 'Africa', lat: -3.37, lon: 29.92, nameEn: 'Burundi', nameNl: 'Burundi', capitalEn: 'Gitega', capitalNl: 'Gitega', capitalAliases: ['Bujumbura'] },
  { iso2: 'CV', isoNumeric: '132', continent: 'Africa', lat: 16.00, lon: -24.01, microstate: true, nameEn: 'Cabo Verde', nameNl: 'Kaapverdië', aliases: ['Cape Verde', 'Kaapverdie'], capitalEn: 'Praia', capitalNl: 'Praia' },
  { iso2: 'CM', isoNumeric: '120', continent: 'Africa', lat: 7.37, lon: 12.35, nameEn: 'Cameroon', nameNl: 'Kameroen', capitalEn: 'Yaounde', capitalNl: 'Yaoundé', capitalAliases: ['Yaounde'] },
  { iso2: 'CF', isoNumeric: '140', continent: 'Africa', lat: 6.61, lon: 20.94, nameEn: 'Central African Republic', nameNl: 'Centraal-Afrikaanse Republiek', aliases: ['CAR', 'Centraal Afrikaanse Republiek'], capitalEn: 'Bangui', capitalNl: 'Bangui' },
  { iso2: 'TD', isoNumeric: '148', continent: 'Africa', lat: 15.45, lon: 18.73, nameEn: 'Chad', nameNl: 'Tsjaad', capitalEn: "N'Djamena", capitalNl: "N'Djamena", capitalAliases: ['Ndjamena', 'N Djamena'] },
  { iso2: 'KM', isoNumeric: '174', continent: 'Africa', lat: -11.65, lon: 43.33, microstate: true, nameEn: 'Comoros', nameNl: 'Comoren', capitalEn: 'Moroni', capitalNl: 'Moroni' },
  { iso2: 'CG', isoNumeric: '178', continent: 'Africa', lat: -0.23, lon: 15.83, nameEn: 'Republic of the Congo', nameNl: 'Congo-Brazzaville', aliases: ['Congo-Brazzaville', 'Congo Brazzaville', 'Republiek Congo', 'Congo'], capitalEn: 'Brazzaville', capitalNl: 'Brazzaville' },
  { iso2: 'CD', isoNumeric: '180', continent: 'Africa', lat: -4.04, lon: 21.76, nameEn: 'Democratic Republic of the Congo', nameNl: 'DR Congo', aliases: ['DRC', 'Congo-Kinshasa', 'Congo Kinshasa', 'Democratische Republiek Congo'], capitalEn: 'Kinshasa', capitalNl: 'Kinshasa' },
  { iso2: 'DJ', isoNumeric: '262', continent: 'Africa', lat: 11.83, lon: 42.59, nameEn: 'Djibouti', nameNl: 'Djibouti', capitalEn: 'Djibouti', capitalNl: 'Djibouti', capitalAliases: ['Djibouti City'] },
  { iso2: 'EG', isoNumeric: '818', continent: 'Africa', lat: 26.82, lon: 30.80, nameEn: 'Egypt', nameNl: 'Egypte', capitalEn: 'Cairo', capitalNl: 'Caïro', capitalAliases: ['Kairo'] },
  { iso2: 'GQ', isoNumeric: '226', continent: 'Africa', lat: 1.65, lon: 10.27, nameEn: 'Equatorial Guinea', nameNl: 'Equatoriaal-Guinea', aliases: ['Equatoriaal Guinea'], capitalEn: 'Malabo', capitalNl: 'Malabo' },
  { iso2: 'ER', isoNumeric: '232', continent: 'Africa', lat: 15.18, lon: 39.78, nameEn: 'Eritrea', nameNl: 'Eritrea', capitalEn: 'Asmara', capitalNl: 'Asmara' },
  { iso2: 'SZ', isoNumeric: '748', continent: 'Africa', lat: -26.52, lon: 31.47, nameEn: 'Eswatini', nameNl: 'Eswatini', aliases: ['Swaziland'], capitalEn: 'Mbabane', capitalNl: 'Mbabane', capitalAliases: ['Lobamba'] },
  { iso2: 'ET', isoNumeric: '231', continent: 'Africa', lat: 9.15, lon: 40.49, nameEn: 'Ethiopia', nameNl: 'Ethiopië', aliases: ['Ethiopie'], capitalEn: 'Addis Ababa', capitalNl: 'Addis Abeba' },
  { iso2: 'GA', isoNumeric: '266', continent: 'Africa', lat: -0.80, lon: 11.61, nameEn: 'Gabon', nameNl: 'Gabon', capitalEn: 'Libreville', capitalNl: 'Libreville' },
  { iso2: 'GM', isoNumeric: '270', continent: 'Africa', lat: 13.44, lon: -15.31, nameEn: 'Gambia', nameNl: 'Gambia', aliases: ['The Gambia'], capitalEn: 'Banjul', capitalNl: 'Banjul' },
  { iso2: 'GH', isoNumeric: '288', continent: 'Africa', lat: 7.95, lon: -1.02, nameEn: 'Ghana', nameNl: 'Ghana', capitalEn: 'Accra', capitalNl: 'Accra' },
  { iso2: 'GN', isoNumeric: '324', continent: 'Africa', lat: 9.95, lon: -9.70, nameEn: 'Guinea', nameNl: 'Guinee', aliases: ['Guinea-Conakry', 'Guinee-Conakry'], capitalEn: 'Conakry', capitalNl: 'Conakry' },
  { iso2: 'GW', isoNumeric: '624', continent: 'Africa', lat: 11.80, lon: -15.18, nameEn: 'Guinea-Bissau', nameNl: 'Guinee-Bissau', aliases: ['Guinea Bissau', 'Guinee Bissau'], capitalEn: 'Bissau', capitalNl: 'Bissau' },
  { iso2: 'CI', isoNumeric: '384', continent: 'Africa', lat: 7.54, lon: -5.55, nameEn: 'Ivory Coast', nameNl: 'Ivoorkust', aliases: ["Cote d'Ivoire", 'Cote d Ivoire'], capitalEn: 'Yamoussoukro', capitalNl: 'Yamoussoukro', capitalAliases: ['Abidjan'] },
  { iso2: 'KE', isoNumeric: '404', continent: 'Africa', lat: -0.02, lon: 37.91, nameEn: 'Kenya', nameNl: 'Kenia', capitalEn: 'Nairobi', capitalNl: 'Nairobi' },
  { iso2: 'LS', isoNumeric: '426', continent: 'Africa', lat: -29.61, lon: 28.23, nameEn: 'Lesotho', nameNl: 'Lesotho', capitalEn: 'Maseru', capitalNl: 'Maseru' },
  { iso2: 'LR', isoNumeric: '430', continent: 'Africa', lat: 6.43, lon: -9.43, nameEn: 'Liberia', nameNl: 'Liberia', capitalEn: 'Monrovia', capitalNl: 'Monrovia' },
  { iso2: 'LY', isoNumeric: '434', continent: 'Africa', lat: 26.34, lon: 17.23, nameEn: 'Libya', nameNl: 'Libië', aliases: ['Libie'], capitalEn: 'Tripoli', capitalNl: 'Tripoli' },
  { iso2: 'MG', isoNumeric: '450', continent: 'Africa', lat: -18.77, lon: 46.87, nameEn: 'Madagascar', nameNl: 'Madagaskar', capitalEn: 'Antananarivo', capitalNl: 'Antananarivo' },
  { iso2: 'MW', isoNumeric: '454', continent: 'Africa', lat: -13.25, lon: 34.30, nameEn: 'Malawi', nameNl: 'Malawi', capitalEn: 'Lilongwe', capitalNl: 'Lilongwe' },
  { iso2: 'ML', isoNumeric: '466', continent: 'Africa', lat: 17.57, lon: -4.00, nameEn: 'Mali', nameNl: 'Mali', capitalEn: 'Bamako', capitalNl: 'Bamako' },
  { iso2: 'MR', isoNumeric: '478', continent: 'Africa', lat: 21.01, lon: -10.94, nameEn: 'Mauritania', nameNl: 'Mauritanië', aliases: ['Mauritanie'], capitalEn: 'Nouakchott', capitalNl: 'Nouakchott' },
  { iso2: 'MU', isoNumeric: '480', continent: 'Africa', lat: -20.35, lon: 57.55, microstate: true, nameEn: 'Mauritius', nameNl: 'Mauritius', capitalEn: 'Port Louis', capitalNl: 'Port Louis' },
  { iso2: 'MA', isoNumeric: '504', continent: 'Africa', lat: 31.79, lon: -7.09, nameEn: 'Morocco', nameNl: 'Marokko', capitalEn: 'Rabat', capitalNl: 'Rabat' },
  { iso2: 'MZ', isoNumeric: '508', continent: 'Africa', lat: -18.67, lon: 35.53, nameEn: 'Mozambique', nameNl: 'Mozambique', capitalEn: 'Maputo', capitalNl: 'Maputo' },
  { iso2: 'NA', isoNumeric: '516', continent: 'Africa', lat: -22.96, lon: 18.49, nameEn: 'Namibia', nameNl: 'Namibië', aliases: ['Namibie'], capitalEn: 'Windhoek', capitalNl: 'Windhoek' },
  { iso2: 'NE', isoNumeric: '562', continent: 'Africa', lat: 17.61, lon: 8.08, nameEn: 'Niger', nameNl: 'Niger', capitalEn: 'Niamey', capitalNl: 'Niamey' },
  { iso2: 'NG', isoNumeric: '566', continent: 'Africa', lat: 9.08, lon: 8.68, nameEn: 'Nigeria', nameNl: 'Nigeria', capitalEn: 'Abuja', capitalNl: 'Abuja' },
  { iso2: 'RW', isoNumeric: '646', continent: 'Africa', lat: -1.94, lon: 29.87, nameEn: 'Rwanda', nameNl: 'Rwanda', capitalEn: 'Kigali', capitalNl: 'Kigali' },
  { iso2: 'ST', isoNumeric: '678', continent: 'Africa', lat: 0.19, lon: 6.61, microstate: true, nameEn: 'Sao Tome and Principe', nameNl: 'Sao Tomé en Principe', aliases: ['Sao Tome', 'Sao Tome & Principe'], capitalEn: 'Sao Tome', capitalNl: 'Sao Tomé' },
  { iso2: 'SN', isoNumeric: '686', continent: 'Africa', lat: 14.50, lon: -14.45, nameEn: 'Senegal', nameNl: 'Senegal', capitalEn: 'Dakar', capitalNl: 'Dakar' },
  { iso2: 'SC', isoNumeric: '690', continent: 'Africa', lat: -4.68, lon: 55.49, microstate: true, nameEn: 'Seychelles', nameNl: 'Seychellen', capitalEn: 'Victoria', capitalNl: 'Victoria' },
  { iso2: 'SL', isoNumeric: '694', continent: 'Africa', lat: 8.46, lon: -11.78, nameEn: 'Sierra Leone', nameNl: 'Sierra Leone', capitalEn: 'Freetown', capitalNl: 'Freetown' },
  { iso2: 'SO', isoNumeric: '706', continent: 'Africa', lat: 5.15, lon: 46.20, nameEn: 'Somalia', nameNl: 'Somalië', aliases: ['Somalie'], capitalEn: 'Mogadishu', capitalNl: 'Mogadishu', capitalAliases: ['Mogadisjoe'] },
  { iso2: 'ZA', isoNumeric: '710', continent: 'Africa', lat: -30.56, lon: 22.94, nameEn: 'South Africa', nameNl: 'Zuid-Afrika', aliases: ['Zuid Afrika'], capitalEn: 'Pretoria', capitalNl: 'Pretoria', capitalAliases: ['Cape Town', 'Kaapstad', 'Bloemfontein'] },
  { iso2: 'SS', isoNumeric: '728', continent: 'Africa', lat: 6.88, lon: 31.31, nameEn: 'South Sudan', nameNl: 'Zuid-Soedan', aliases: ['Zuid Soedan'], capitalEn: 'Juba', capitalNl: 'Juba', capitalAliases: ['Djoeba'] },
  { iso2: 'SD', isoNumeric: '729', continent: 'Africa', lat: 12.86, lon: 30.22, nameEn: 'Sudan', nameNl: 'Soedan', capitalEn: 'Khartoum', capitalNl: 'Khartoem' },
  { iso2: 'TZ', isoNumeric: '834', continent: 'Africa', lat: -6.37, lon: 34.89, nameEn: 'Tanzania', nameNl: 'Tanzania', capitalEn: 'Dodoma', capitalNl: 'Dodoma' },
  { iso2: 'TG', isoNumeric: '768', continent: 'Africa', lat: 8.62, lon: 0.82, nameEn: 'Togo', nameNl: 'Togo', capitalEn: 'Lome', capitalNl: 'Lomé' },
  { iso2: 'TN', isoNumeric: '788', continent: 'Africa', lat: 33.89, lon: 9.54, nameEn: 'Tunisia', nameNl: 'Tunesië', aliases: ['Tunesie'], capitalEn: 'Tunis', capitalNl: 'Tunis' },
  { iso2: 'UG', isoNumeric: '800', continent: 'Africa', lat: 1.37, lon: 32.29, nameEn: 'Uganda', nameNl: 'Oeganda', capitalEn: 'Kampala', capitalNl: 'Kampala' },
  { iso2: 'ZM', isoNumeric: '894', continent: 'Africa', lat: -13.13, lon: 27.85, nameEn: 'Zambia', nameNl: 'Zambia', capitalEn: 'Lusaka', capitalNl: 'Lusaka' },
  { iso2: 'ZW', isoNumeric: '716', continent: 'Africa', lat: -19.02, lon: 29.15, nameEn: 'Zimbabwe', nameNl: 'Zimbabwe', capitalEn: 'Harare', capitalNl: 'Harare' },

  // =========================================================================
  // NORTH AMERICA (23)
  // =========================================================================
  { iso2: 'AG', isoNumeric: '028', continent: 'North America', lat: 17.06, lon: -61.80, microstate: true, nameEn: 'Antigua and Barbuda', nameNl: 'Antigua en Barbuda', aliases: ['Antigua & Barbuda', 'Antigua'], capitalEn: "Saint John's", capitalNl: "Saint John's", capitalAliases: ['St Johns', 'St. Johns', 'Saint Johns'] },
  { iso2: 'BS', isoNumeric: '044', continent: 'North America', lat: 25.03, lon: -77.40, nameEn: 'Bahamas', nameNl: "Bahama's", aliases: ['The Bahamas', 'Bahamas', 'De Bahamas'], capitalEn: 'Nassau', capitalNl: 'Nassau' },
  { iso2: 'BB', isoNumeric: '052', continent: 'North America', lat: 13.19, lon: -59.54, microstate: true, nameEn: 'Barbados', nameNl: 'Barbados', capitalEn: 'Bridgetown', capitalNl: 'Bridgetown' },
  { iso2: 'BZ', isoNumeric: '084', continent: 'North America', lat: 17.19, lon: -88.50, nameEn: 'Belize', nameNl: 'Belize', capitalEn: 'Belmopan', capitalNl: 'Belmopan' },
  { iso2: 'CA', isoNumeric: '124', continent: 'North America', lat: 56.13, lon: -106.35, nameEn: 'Canada', nameNl: 'Canada', capitalEn: 'Ottawa', capitalNl: 'Ottawa' },
  { iso2: 'CR', isoNumeric: '188', continent: 'North America', lat: 9.75, lon: -83.75, nameEn: 'Costa Rica', nameNl: 'Costa Rica', capitalEn: 'San Jose', capitalNl: 'San José' },
  { iso2: 'CU', isoNumeric: '192', continent: 'North America', lat: 21.52, lon: -77.78, nameEn: 'Cuba', nameNl: 'Cuba', capitalEn: 'Havana', capitalNl: 'Havana', capitalAliases: ['La Habana'] },
  { iso2: 'DM', isoNumeric: '212', continent: 'North America', lat: 15.41, lon: -61.37, microstate: true, nameEn: 'Dominica', nameNl: 'Dominica', capitalEn: 'Roseau', capitalNl: 'Roseau' },
  { iso2: 'DO', isoNumeric: '214', continent: 'North America', lat: 18.74, lon: -70.16, nameEn: 'Dominican Republic', nameNl: 'Dominicaanse Republiek', capitalEn: 'Santo Domingo', capitalNl: 'Santo Domingo' },
  { iso2: 'SV', isoNumeric: '222', continent: 'North America', lat: 13.79, lon: -88.90, nameEn: 'El Salvador', nameNl: 'El Salvador', capitalEn: 'San Salvador', capitalNl: 'San Salvador' },
  { iso2: 'GD', isoNumeric: '308', continent: 'North America', lat: 12.12, lon: -61.68, microstate: true, nameEn: 'Grenada', nameNl: 'Grenada', capitalEn: "Saint George's", capitalNl: "Saint George's", capitalAliases: ['St Georges', 'St. Georges', 'Saint Georges'] },
  { iso2: 'GT', isoNumeric: '320', continent: 'North America', lat: 15.78, lon: -90.23, nameEn: 'Guatemala', nameNl: 'Guatemala', capitalEn: 'Guatemala City', capitalNl: 'Guatemala-Stad', capitalAliases: ['Guatemala'] },
  { iso2: 'HT', isoNumeric: '332', continent: 'North America', lat: 18.97, lon: -72.29, nameEn: 'Haiti', nameNl: 'Haïti', aliases: ['Haiti'], capitalEn: 'Port-au-Prince', capitalNl: 'Port-au-Prince', capitalAliases: ['Port au Prince'] },
  { iso2: 'HN', isoNumeric: '340', continent: 'North America', lat: 15.20, lon: -86.24, nameEn: 'Honduras', nameNl: 'Honduras', capitalEn: 'Tegucigalpa', capitalNl: 'Tegucigalpa' },
  { iso2: 'JM', isoNumeric: '388', continent: 'North America', lat: 18.11, lon: -77.30, nameEn: 'Jamaica', nameNl: 'Jamaica', capitalEn: 'Kingston', capitalNl: 'Kingston' },
  { iso2: 'MX', isoNumeric: '484', continent: 'North America', lat: 23.63, lon: -102.55, nameEn: 'Mexico', nameNl: 'Mexico', capitalEn: 'Mexico City', capitalNl: 'Mexico-Stad', capitalAliases: ['Mexico Stad', 'Ciudad de Mexico'] },
  { iso2: 'NI', isoNumeric: '558', continent: 'North America', lat: 12.87, lon: -85.21, nameEn: 'Nicaragua', nameNl: 'Nicaragua', capitalEn: 'Managua', capitalNl: 'Managua' },
  { iso2: 'PA', isoNumeric: '591', continent: 'North America', lat: 8.54, lon: -80.78, nameEn: 'Panama', nameNl: 'Panama', capitalEn: 'Panama City', capitalNl: 'Panama-Stad', capitalAliases: ['Panama'] },
  { iso2: 'KN', isoNumeric: '659', continent: 'North America', lat: 17.36, lon: -62.78, microstate: true, nameEn: 'Saint Kitts and Nevis', nameNl: 'Saint Kitts en Nevis', aliases: ['St Kitts and Nevis', 'St Kitts', 'Saint Kitts', 'Sint Kitts en Nevis'], capitalEn: 'Basseterre', capitalNl: 'Basseterre' },
  { iso2: 'LC', isoNumeric: '662', continent: 'North America', lat: 13.91, lon: -60.98, microstate: true, nameEn: 'Saint Lucia', nameNl: 'Saint Lucia', aliases: ['St Lucia', 'Sint Lucia'], capitalEn: 'Castries', capitalNl: 'Castries' },
  { iso2: 'VC', isoNumeric: '670', continent: 'North America', lat: 12.98, lon: -61.29, microstate: true, nameEn: 'Saint Vincent and the Grenadines', nameNl: 'Saint Vincent en de Grenadines', aliases: ['St Vincent', 'Saint Vincent', 'St Vincent and the Grenadines'], capitalEn: 'Kingstown', capitalNl: 'Kingstown' },
  { iso2: 'TT', isoNumeric: '780', continent: 'North America', lat: 10.69, lon: -61.22, nameEn: 'Trinidad and Tobago', nameNl: 'Trinidad en Tobago', aliases: ['Trinidad & Tobago', 'Trinidad'], capitalEn: 'Port of Spain', capitalNl: 'Port of Spain', capitalAliases: ['Port-of-Spain'] },
  { iso2: 'US', isoNumeric: '840', continent: 'North America', lat: 37.09, lon: -95.71, nameEn: 'United States', nameNl: 'Verenigde Staten', aliases: ['USA', 'US', 'VS', 'America', 'Amerika', 'United States of America', 'Verenigde Staten van Amerika'], capitalEn: 'Washington, D.C.', capitalNl: 'Washington D.C.', capitalAliases: ['Washington', 'Washington DC'] },

  // =========================================================================
  // SOUTH AMERICA (12)
  // =========================================================================
  { iso2: 'AR', isoNumeric: '032', continent: 'South America', lat: -38.42, lon: -63.62, nameEn: 'Argentina', nameNl: 'Argentinië', aliases: ['Argentinie'], capitalEn: 'Buenos Aires', capitalNl: 'Buenos Aires' },
  { iso2: 'BO', isoNumeric: '068', continent: 'South America', lat: -16.29, lon: -63.59, nameEn: 'Bolivia', nameNl: 'Bolivia', capitalEn: 'Sucre', capitalNl: 'Sucre', capitalAliases: ['La Paz'] },
  { iso2: 'BR', isoNumeric: '076', continent: 'South America', lat: -14.24, lon: -51.93, nameEn: 'Brazil', nameNl: 'Brazilië', aliases: ['Brazilie', 'Brasil'], capitalEn: 'Brasilia', capitalNl: 'Brasília' },
  { iso2: 'CL', isoNumeric: '152', continent: 'South America', lat: -35.68, lon: -71.54, nameEn: 'Chile', nameNl: 'Chili', capitalEn: 'Santiago', capitalNl: 'Santiago', capitalAliases: ['Santiago de Chile'] },
  { iso2: 'CO', isoNumeric: '170', continent: 'South America', lat: 4.57, lon: -74.30, nameEn: 'Colombia', nameNl: 'Colombia', capitalEn: 'Bogota', capitalNl: 'Bogota', capitalAliases: ['Bogotá'] },
  { iso2: 'EC', isoNumeric: '218', continent: 'South America', lat: -1.83, lon: -78.18, nameEn: 'Ecuador', nameNl: 'Ecuador', capitalEn: 'Quito', capitalNl: 'Quito' },
  { iso2: 'GY', isoNumeric: '328', continent: 'South America', lat: 4.86, lon: -58.93, nameEn: 'Guyana', nameNl: 'Guyana', capitalEn: 'Georgetown', capitalNl: 'Georgetown' },
  { iso2: 'PY', isoNumeric: '600', continent: 'South America', lat: -23.44, lon: -58.44, nameEn: 'Paraguay', nameNl: 'Paraguay', capitalEn: 'Asuncion', capitalNl: 'Asunción' },
  { iso2: 'PE', isoNumeric: '604', continent: 'South America', lat: -9.19, lon: -75.02, nameEn: 'Peru', nameNl: 'Peru', capitalEn: 'Lima', capitalNl: 'Lima' },
  { iso2: 'SR', isoNumeric: '740', continent: 'South America', lat: 3.92, lon: -56.03, nameEn: 'Suriname', nameNl: 'Suriname', capitalEn: 'Paramaribo', capitalNl: 'Paramaribo' },
  { iso2: 'UY', isoNumeric: '858', continent: 'South America', lat: -32.52, lon: -55.77, nameEn: 'Uruguay', nameNl: 'Uruguay', capitalEn: 'Montevideo', capitalNl: 'Montevideo' },
  { iso2: 'VE', isoNumeric: '862', continent: 'South America', lat: 6.42, lon: -66.59, nameEn: 'Venezuela', nameNl: 'Venezuela', capitalEn: 'Caracas', capitalNl: 'Caracas' },

  // =========================================================================
  // OCEANIA (14)
  // =========================================================================
  { iso2: 'AU', isoNumeric: '036', continent: 'Oceania', lat: -25.27, lon: 133.78, nameEn: 'Australia', nameNl: 'Australië', aliases: ['Australie'], capitalEn: 'Canberra', capitalNl: 'Canberra' },
  { iso2: 'FJ', isoNumeric: '242', continent: 'Oceania', lat: -17.71, lon: 178.07, nameEn: 'Fiji', nameNl: 'Fiji', capitalEn: 'Suva', capitalNl: 'Suva' },
  { iso2: 'KI', isoNumeric: '296', continent: 'Oceania', lat: 1.87, lon: -157.36, microstate: true, nameEn: 'Kiribati', nameNl: 'Kiribati', capitalEn: 'South Tarawa', capitalNl: 'Tarawa', capitalAliases: ['Tarawa', 'Zuid-Tarawa'] },
  { iso2: 'MH', isoNumeric: '584', continent: 'Oceania', lat: 7.13, lon: 171.18, microstate: true, nameEn: 'Marshall Islands', nameNl: 'Marshalleilanden', aliases: ['Marshall Eilanden'], capitalEn: 'Majuro', capitalNl: 'Majuro' },
  { iso2: 'FM', isoNumeric: '583', continent: 'Oceania', lat: 7.43, lon: 150.55, microstate: true, nameEn: 'Micronesia', nameNl: 'Micronesië', aliases: ['Micronesie', 'Federated States of Micronesia', 'FSM'], capitalEn: 'Palikir', capitalNl: 'Palikir' },
  { iso2: 'NR', isoNumeric: '520', continent: 'Oceania', lat: -0.52, lon: 166.93, microstate: true, nameEn: 'Nauru', nameNl: 'Nauru', capitalEn: 'Yaren', capitalNl: 'Yaren' },
  { iso2: 'NZ', isoNumeric: '554', continent: 'Oceania', lat: -40.90, lon: 174.89, nameEn: 'New Zealand', nameNl: 'Nieuw-Zeeland', aliases: ['Nieuw Zeeland'], capitalEn: 'Wellington', capitalNl: 'Wellington' },
  { iso2: 'PW', isoNumeric: '585', continent: 'Oceania', lat: 7.51, lon: 134.58, microstate: true, nameEn: 'Palau', nameNl: 'Palau', capitalEn: 'Ngerulmud', capitalNl: 'Ngerulmud' },
  { iso2: 'PG', isoNumeric: '598', continent: 'Oceania', lat: -6.31, lon: 143.96, nameEn: 'Papua New Guinea', nameNl: 'Papoea-Nieuw-Guinea', aliases: ['Papoea Nieuw Guinea', 'PNG'], capitalEn: 'Port Moresby', capitalNl: 'Port Moresby' },
  { iso2: 'WS', isoNumeric: '882', continent: 'Oceania', lat: -13.76, lon: -172.10, microstate: true, nameEn: 'Samoa', nameNl: 'Samoa', capitalEn: 'Apia', capitalNl: 'Apia' },
  { iso2: 'SB', isoNumeric: '090', continent: 'Oceania', lat: -9.65, lon: 160.16, nameEn: 'Solomon Islands', nameNl: 'Salomonseilanden', aliases: ['Solomons'], capitalEn: 'Honiara', capitalNl: 'Honiara' },
  { iso2: 'TO', isoNumeric: '776', continent: 'Oceania', lat: -21.18, lon: -175.20, microstate: true, nameEn: 'Tonga', nameNl: 'Tonga', capitalEn: "Nuku'alofa", capitalNl: "Nuku'alofa", capitalAliases: ['Nukualofa'] },
  { iso2: 'TV', isoNumeric: '798', continent: 'Oceania', lat: -7.11, lon: 177.65, microstate: true, nameEn: 'Tuvalu', nameNl: 'Tuvalu', capitalEn: 'Funafuti', capitalNl: 'Funafuti' },
  { iso2: 'VU', isoNumeric: '548', continent: 'Oceania', lat: -15.38, lon: 166.96, nameEn: 'Vanuatu', nameNl: 'Vanuatu', capitalEn: 'Port Vila', capitalNl: 'Port Vila' },
];
