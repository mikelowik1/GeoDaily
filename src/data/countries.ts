export type Continent =
  | 'Europe'
  | 'Asia'
  | 'Africa'
  | 'North America'
  | 'South America'
  | 'Oceania';

export interface CountryData {
  iso2: string;
  isoNumeric: string; // Matches world-atlas/countries-110m.json feature.id
  nameEn: string;
  nameNl: string;
  aliases: string[];
  capitalEn: string;
  capitalNl: string;
  continent: Continent;
  lat: number;
  lon: number;
  populationM: number; // Population in millions
  currency: string;
  currencyCode: string;
  languages: string[];
  landlocked: boolean;
  island: boolean;
  borders: string[]; // ISO2 codes of land/agreed-link neighbors
}

export interface CityTarget {
  id: string;
  nameEn: string;
  nameNl: string;
  countryEn: string;
  countryNl: string;
  region: 'World' | 'Europe' | 'Netherlands';
  lat: number;
  lon: number;
}

export const COUNTRIES: readonly CountryData[] = [
  // EUROPE
  { iso2: 'NL', isoNumeric: '528', nameEn: 'Netherlands', nameNl: 'Nederland', aliases: ['Holland', 'The Netherlands'], capitalEn: 'Amsterdam', capitalNl: 'Amsterdam', continent: 'Europe', lat: 52.13, lon: 5.29, populationM: 17.9, currency: 'Euro', currencyCode: 'EUR', languages: ['Dutch'], landlocked: false, island: false, borders: ['BE', 'DE'] },
  { iso2: 'BE', isoNumeric: '056', nameEn: 'Belgium', nameNl: 'België', aliases: ['Belgie'], capitalEn: 'Brussels', capitalNl: 'Brussel', continent: 'Europe', lat: 50.50, lon: 4.47, populationM: 11.7, currency: 'Euro', currencyCode: 'EUR', languages: ['Dutch', 'French', 'German'], landlocked: false, island: false, borders: ['NL', 'DE', 'LU', 'FR'] },
  { iso2: 'LU', isoNumeric: '442', nameEn: 'Luxembourg', nameNl: 'Luxemburg', aliases: [], capitalEn: 'Luxembourg', capitalNl: 'Luxemburg', continent: 'Europe', lat: 49.81, lon: 6.13, populationM: 0.67, currency: 'Euro', currencyCode: 'EUR', languages: ['French', 'German', 'Luxembourgish'], landlocked: true, island: false, borders: ['BE', 'DE', 'FR'] },
  { iso2: 'DE', isoNumeric: '276', nameEn: 'Germany', nameNl: 'Duitsland', aliases: ['Deutschland'], capitalEn: 'Berlin', capitalNl: 'Berlijn', continent: 'Europe', lat: 51.16, lon: 10.45, populationM: 84.4, currency: 'Euro', currencyCode: 'EUR', languages: ['German'], landlocked: false, island: false, borders: ['DK', 'PL', 'CZ', 'AT', 'CH', 'FR', 'LU', 'BE', 'NL'] },
  { iso2: 'FR', isoNumeric: '250', nameEn: 'France', nameNl: 'Frankrijk', aliases: [], capitalEn: 'Paris', capitalNl: 'Parijs', continent: 'Europe', lat: 46.23, lon: 2.21, populationM: 68.2, currency: 'Euro', currencyCode: 'EUR', languages: ['French'], landlocked: false, island: false, borders: ['BE', 'LU', 'DE', 'CH', 'IT', 'ES', 'GB'] },
  { iso2: 'GB', isoNumeric: '826', nameEn: 'United Kingdom', nameNl: 'Verenigd Koninkrijk', aliases: ['UK', 'Britain', 'Great Britain', 'England', 'Engeland', 'VK'], capitalEn: 'London', capitalNl: 'Londen', continent: 'Europe', lat: 55.38, lon: -3.44, populationM: 67.7, currency: 'Pound Sterling', currencyCode: 'GBP', languages: ['English'], landlocked: false, island: true, borders: ['IE', 'FR'] },
  { iso2: 'IE', isoNumeric: '372', nameEn: 'Ireland', nameNl: 'Ierland', aliases: ['Eire'], capitalEn: 'Dublin', capitalNl: 'Dublin', continent: 'Europe', lat: 53.41, lon: -8.24, populationM: 5.3, currency: 'Euro', currencyCode: 'EUR', languages: ['English', 'Irish'], landlocked: false, island: true, borders: ['GB'] },
  { iso2: 'ES', isoNumeric: '724', nameEn: 'Spain', nameNl: 'Spanje', aliases: ['Espana'], capitalEn: 'Madrid', capitalNl: 'Madrid', continent: 'Europe', lat: 40.46, lon: -3.75, populationM: 48.3, currency: 'Euro', currencyCode: 'EUR', languages: ['Spanish'], landlocked: false, island: false, borders: ['PT', 'FR', 'MA'] },
  { iso2: 'PT', isoNumeric: '620', nameEn: 'Portugal', nameNl: 'Portugal', aliases: [], capitalEn: 'Lisbon', capitalNl: 'Lissabon', continent: 'Europe', lat: 39.40, lon: -8.22, populationM: 10.5, currency: 'Euro', currencyCode: 'EUR', languages: ['Portuguese'], landlocked: false, island: false, borders: ['ES'] },
  { iso2: 'IT', isoNumeric: '380', nameEn: 'Italy', nameNl: 'Italië', aliases: ['Italie', 'Italia'], capitalEn: 'Rome', capitalNl: 'Rome', continent: 'Europe', lat: 41.87, lon: 12.57, populationM: 58.9, currency: 'Euro', currencyCode: 'EUR', languages: ['Italian'], landlocked: false, island: false, borders: ['FR', 'CH', 'AT', 'SI'] },
  { iso2: 'CH', isoNumeric: '756', nameEn: 'Switzerland', nameNl: 'Zwitserland', aliases: ['Suisse', 'Schweiz'], capitalEn: 'Bern', capitalNl: 'Bern', continent: 'Europe', lat: 46.82, lon: 8.23, populationM: 8.9, currency: 'Swiss Franc', currencyCode: 'CHF', languages: ['German', 'French', 'Italian'], landlocked: true, island: false, borders: ['DE', 'AT', 'IT', 'FR'] },
  { iso2: 'AT', isoNumeric: '040', nameEn: 'Austria', nameNl: 'Oostenrijk', aliases: ['Osterreich'], capitalEn: 'Vienna', capitalNl: 'Wenen', continent: 'Europe', lat: 47.52, lon: 14.55, populationM: 9.1, currency: 'Euro', currencyCode: 'EUR', languages: ['German'], landlocked: true, island: false, borders: ['DE', 'CZ', 'SK', 'HU', 'SI', 'IT', 'CH'] },
  { iso2: 'PL', isoNumeric: '616', nameEn: 'Poland', nameNl: 'Polen', aliases: ['Polska'], capitalEn: 'Warsaw', capitalNl: 'Warschau', continent: 'Europe', lat: 51.92, lon: 19.15, populationM: 36.8, currency: 'Zloty', currencyCode: 'PLN', languages: ['Polish'], landlocked: false, island: false, borders: ['DE', 'CZ', 'SK', 'UA', 'BY', 'LT', 'RU'] },
  { iso2: 'CZ', isoNumeric: '203', nameEn: 'Czechia', nameNl: 'Tsjechië', aliases: ['Czech Republic', 'Tsjechie'], capitalEn: 'Prague', capitalNl: 'Praag', continent: 'Europe', lat: 49.82, lon: 15.47, populationM: 10.9, currency: 'Czech Koruna', currencyCode: 'CZK', languages: ['Czech'], landlocked: true, island: false, borders: ['DE', 'PL', 'SK', 'AT'] },
  { iso2: 'SK', isoNumeric: '703', nameEn: 'Slovakia', nameNl: 'Slowakije', aliases: [], capitalEn: 'Bratislava', capitalNl: 'Bratislava', continent: 'Europe', lat: 48.67, lon: 19.70, populationM: 5.4, currency: 'Euro', currencyCode: 'EUR', languages: ['Slovak'], landlocked: true, island: false, borders: ['PL', 'UA', 'HU', 'AT', 'CZ'] },
  { iso2: 'HU', isoNumeric: '348', nameEn: 'Hungary', nameNl: 'Hongarije', aliases: [], capitalEn: 'Budapest', capitalNl: 'Boedapest', continent: 'Europe', lat: 47.16, lon: 19.50, populationM: 9.6, currency: 'Forint', currencyCode: 'HUF', languages: ['Hungarian'], landlocked: true, island: false, borders: ['SK', 'UA', 'RO', 'RS', 'HR', 'SI', 'AT'] },
  { iso2: 'SI', isoNumeric: '705', nameEn: 'Slovenia', nameNl: 'Slovenië', aliases: ['Slovenie'], capitalEn: 'Ljubljana', capitalNl: 'Ljubljana', continent: 'Europe', lat: 46.15, lon: 14.99, populationM: 2.1, currency: 'Euro', currencyCode: 'EUR', languages: ['Slovene'], landlocked: false, island: false, borders: ['IT', 'AT', 'HU', 'HR'] },
  { iso2: 'HR', isoNumeric: '191', nameEn: 'Croatia', nameNl: 'Kroatië', aliases: ['Kroatie'], capitalEn: 'Zagreb', capitalNl: 'Zagreb', continent: 'Europe', lat: 45.10, lon: 15.20, populationM: 3.9, currency: 'Euro', currencyCode: 'EUR', languages: ['Croatian'], landlocked: false, island: false, borders: ['SI', 'HU', 'RS', 'BA'] },
  { iso2: 'BA', isoNumeric: '070', nameEn: 'Bosnia and Herzegovina', nameNl: 'Bosnië en Herzegovina', aliases: ['Bosnia', 'Bosnie'], capitalEn: 'Sarajevo', capitalNl: 'Sarajevo', continent: 'Europe', lat: 43.92, lon: 17.68, populationM: 3.2, currency: 'Convertible Mark', currencyCode: 'BAM', languages: ['Bosnian', 'Croatian', 'Serbian'], landlocked: false, island: false, borders: ['HR', 'RS'] },
  { iso2: 'RS', isoNumeric: '688', nameEn: 'Serbia', nameNl: 'Servië', aliases: ['Servie'], capitalEn: 'Belgrade', capitalNl: 'Belgrado', continent: 'Europe', lat: 44.02, lon: 21.01, populationM: 6.6, currency: 'Serbian Dinar', currencyCode: 'RSD', languages: ['Serbian'], landlocked: true, island: false, borders: ['HU', 'RO', 'BG', 'MK', 'AL', 'BA', 'HR'] },
  { iso2: 'RO', isoNumeric: '642', nameEn: 'Romania', nameNl: 'Roemenië', aliases: ['Roemenie'], capitalEn: 'Bucharest', capitalNl: 'Boekarest', continent: 'Europe', lat: 45.94, lon: 24.97, populationM: 19.0, currency: 'Romanian Leu', currencyCode: 'RON', languages: ['Romanian'], landlocked: false, island: false, borders: ['UA', 'MD', 'BG', 'RS', 'HU'] },
  { iso2: 'MD', isoNumeric: '498', nameEn: 'Moldova', nameNl: 'Moldavië', aliases: ['Moldavie'], capitalEn: 'Chisinau', capitalNl: 'Chisinau', continent: 'Europe', lat: 47.41, lon: 28.37, populationM: 2.5, currency: 'Moldovan Leu', currencyCode: 'MDL', languages: ['Romanian'], landlocked: true, island: false, borders: ['RO', 'UA'] },
  { iso2: 'BG', isoNumeric: '100', nameEn: 'Bulgaria', nameNl: 'Bulgarije', aliases: [], capitalEn: 'Sofia', capitalNl: 'Sofia', continent: 'Europe', lat: 42.73, lon: 25.49, populationM: 6.4, currency: 'Lev', currencyCode: 'BGN', languages: ['Bulgarian'], landlocked: false, island: false, borders: ['RO', 'RS', 'MK', 'GR', 'TR'] },
  { iso2: 'MK', isoNumeric: '807', nameEn: 'North Macedonia', nameNl: 'Noord-Macedonië', aliases: ['Macedonia', 'Macedonie'], capitalEn: 'Skopje', capitalNl: 'Skopje', continent: 'Europe', lat: 41.61, lon: 21.75, populationM: 1.8, currency: 'Denar', currencyCode: 'MKD', languages: ['Macedonian'], landlocked: true, island: false, borders: ['RS', 'BG', 'GR', 'AL'] },
  { iso2: 'AL', isoNumeric: '008', nameEn: 'Albania', nameNl: 'Albanië', aliases: ['Albanie'], capitalEn: 'Tirana', capitalNl: 'Tirana', continent: 'Europe', lat: 41.15, lon: 20.17, populationM: 2.8, currency: 'Lek', currencyCode: 'ALL', languages: ['Albanian'], landlocked: false, island: false, borders: ['RS', 'MK', 'GR'] },
  { iso2: 'GR', isoNumeric: '300', nameEn: 'Greece', nameNl: 'Griekenland', aliases: ['Hellas'], capitalEn: 'Athens', capitalNl: 'Athene', continent: 'Europe', lat: 39.07, lon: 21.82, populationM: 10.4, currency: 'Euro', currencyCode: 'EUR', languages: ['Greek'], landlocked: false, island: false, borders: ['AL', 'MK', 'BG', 'TR'] },
  { iso2: 'DK', isoNumeric: '208', nameEn: 'Denmark', nameNl: 'Denemarken', aliases: ['Danmark'], capitalEn: 'Copenhagen', capitalNl: 'Kopenhagen', continent: 'Europe', lat: 56.26, lon: 9.50, populationM: 5.9, currency: 'Danish Krone', currencyCode: 'DKK', languages: ['Danish'], landlocked: false, island: false, borders: ['DE', 'SE'] },
  { iso2: 'SE', isoNumeric: '752', nameEn: 'Sweden', nameNl: 'Zweden', aliases: ['Sverige'], capitalEn: 'Stockholm', capitalNl: 'Stockholm', continent: 'Europe', lat: 60.13, lon: 18.64, populationM: 10.5, currency: 'Swedish Krona', currencyCode: 'SEK', languages: ['Swedish'], landlocked: false, island: false, borders: ['NO', 'FI', 'DK'] },
  { iso2: 'NO', isoNumeric: '578', nameEn: 'Norway', nameNl: 'Noorwegen', aliases: ['Norge'], capitalEn: 'Oslo', capitalNl: 'Oslo', continent: 'Europe', lat: 60.47, lon: 8.47, populationM: 5.5, currency: 'Norwegian Krone', currencyCode: 'NOK', languages: ['Norwegian'], landlocked: false, island: false, borders: ['SE', 'FI', 'RU'] },
  { iso2: 'FI', isoNumeric: '246', nameEn: 'Finland', nameNl: 'Finland', aliases: ['Suomi'], capitalEn: 'Helsinki', capitalNl: 'Helsinki', continent: 'Europe', lat: 61.92, lon: 25.75, populationM: 5.6, currency: 'Euro', currencyCode: 'EUR', languages: ['Finnish', 'Swedish'], landlocked: false, island: false, borders: ['NO', 'SE', 'RU'] },
  { iso2: 'IS', isoNumeric: '352', nameEn: 'Iceland', nameNl: 'IJsland', aliases: ['Island'], capitalEn: 'Reykjavik', capitalNl: 'Reykjavik', continent: 'Europe', lat: 64.96, lon: -19.02, populationM: 0.39, currency: 'Icelandic Krona', currencyCode: 'ISK', languages: ['Icelandic'], landlocked: false, island: true, borders: [] },
  { iso2: 'EE', isoNumeric: '233', nameEn: 'Estonia', nameNl: 'Estland', aliases: [], capitalEn: 'Tallinn', capitalNl: 'Tallinn', continent: 'Europe', lat: 58.60, lon: 25.01, populationM: 1.4, currency: 'Euro', currencyCode: 'EUR', languages: ['Estonian'], landlocked: false, island: false, borders: ['LV', 'RU'] },
  { iso2: 'LV', isoNumeric: '428', nameEn: 'Latvia', nameNl: 'Letland', aliases: [], capitalEn: 'Riga', capitalNl: 'Riga', continent: 'Europe', lat: 56.88, lon: 24.60, populationM: 1.9, currency: 'Euro', currencyCode: 'EUR', languages: ['Latvian'], landlocked: false, island: false, borders: ['EE', 'RU', 'BY', 'LT'] },
  { iso2: 'LT', isoNumeric: '440', nameEn: 'Lithuania', nameNl: 'Litouwen', aliases: [], capitalEn: 'Vilnius', capitalNl: 'Vilnius', continent: 'Europe', lat: 55.17, lon: 23.88, populationM: 2.9, currency: 'Euro', currencyCode: 'EUR', languages: ['Lithuanian'], landlocked: false, island: false, borders: ['LV', 'BY', 'PL', 'RU'] },
  { iso2: 'BY', isoNumeric: '112', nameEn: 'Belarus', nameNl: 'Wit-Rusland', aliases: ['Wit Rusland'], capitalEn: 'Minsk', capitalNl: 'Minsk', continent: 'Europe', lat: 53.71, lon: 27.95, populationM: 9.2, currency: 'Belarusian Ruble', currencyCode: 'BYN', languages: ['Belarusian', 'Russian'], landlocked: true, island: false, borders: ['LV', 'LT', 'PL', 'UA', 'RU'] },
  { iso2: 'UA', isoNumeric: '804', nameEn: 'Ukraine', nameNl: 'Oekraïne', aliases: ['Oekraine'], capitalEn: 'Kyiv', capitalNl: 'Kiev', continent: 'Europe', lat: 48.38, lon: 31.17, populationM: 37.0, currency: 'Hryvnia', currencyCode: 'UAH', languages: ['Ukrainian'], landlocked: false, island: false, borders: ['PL', 'SK', 'HU', 'RO', 'MD', 'BY', 'RU'] },
  { iso2: 'RU', isoNumeric: '643', nameEn: 'Russia', nameNl: 'Rusland', aliases: ['Russian Federation'], capitalEn: 'Moscow', capitalNl: 'Moskou', continent: 'Europe', lat: 61.52, lon: 105.32, populationM: 144.2, currency: 'Russian Ruble', currencyCode: 'RUB', languages: ['Russian'], landlocked: false, island: false, borders: ['NO', 'FI', 'EE', 'LV', 'LT', 'PL', 'BY', 'UA', 'GE', 'KZ', 'CN', 'MN'] },

  // ASIA & MIDDLE EAST
  { iso2: 'TR', isoNumeric: '792', nameEn: 'Turkey', nameNl: 'Turkije', aliases: ['Turkiye'], capitalEn: 'Ankara', capitalNl: 'Ankara', continent: 'Asia', lat: 38.96, lon: 35.24, populationM: 85.3, currency: 'Turkish Lira', currencyCode: 'TRY', languages: ['Turkish'], landlocked: false, island: false, borders: ['GR', 'BG', 'GE', 'IR', 'IQ', 'SY'] },
  { iso2: 'GE', isoNumeric: '268', nameEn: 'Georgia', nameNl: 'Georgië', aliases: ['Georgie'], capitalEn: 'Tbilisi', capitalNl: 'Tbilisi', continent: 'Asia', lat: 42.32, lon: 43.36, populationM: 3.7, currency: 'Lari', currencyCode: 'GEL', languages: ['Georgian'], landlocked: false, island: false, borders: ['RU', 'TR'] },
  { iso2: 'SY', isoNumeric: '760', nameEn: 'Syria', nameNl: 'Syrië', aliases: ['Syrie'], capitalEn: 'Damascus', capitalNl: 'Damascus', continent: 'Asia', lat: 34.80, lon: 38.99, populationM: 23.2, currency: 'Syrian Pound', currencyCode: 'SYP', languages: ['Arabic'], landlocked: false, island: false, borders: ['TR', 'IQ', 'JO', 'IL'] },
  { iso2: 'IQ', isoNumeric: '368', nameEn: 'Iraq', nameNl: 'Irak', aliases: [], capitalEn: 'Baghdad', capitalNl: 'Bagdad', continent: 'Asia', lat: 33.22, lon: 43.68, populationM: 45.5, currency: 'Iraqi Dinar', currencyCode: 'IQD', languages: ['Arabic', 'Kurdish'], landlocked: false, island: false, borders: ['TR', 'IR', 'SA', 'JO', 'SY'] },
  { iso2: 'IR', isoNumeric: '364', nameEn: 'Iran', nameNl: 'Iran', aliases: ['Persia'], capitalEn: 'Tehran', capitalNl: 'Teheran', continent: 'Asia', lat: 32.43, lon: 53.69, populationM: 89.2, currency: 'Iranian Rial', currencyCode: 'IRR', languages: ['Persian'], landlocked: false, island: false, borders: ['TR', 'IQ', 'AF', 'PK'] },
  { iso2: 'JO', isoNumeric: '400', nameEn: 'Jordan', nameNl: 'Jordanië', aliases: ['Jordanie'], capitalEn: 'Amman', capitalNl: 'Amman', continent: 'Asia', lat: 30.59, lon: 36.24, populationM: 11.3, currency: 'Jordanian Dinar', currencyCode: 'JOD', languages: ['Arabic'], landlocked: false, island: false, borders: ['SY', 'IQ', 'SA', 'IL'] },
  { iso2: 'IL', isoNumeric: '376', nameEn: 'Israel', nameNl: 'Israël', aliases: ['Israel'], capitalEn: 'Jerusalem', capitalNl: 'Jeruzalem', continent: 'Asia', lat: 31.05, lon: 34.85, populationM: 9.8, currency: 'New Shekel', currencyCode: 'ILS', languages: ['Hebrew', 'Arabic'], landlocked: false, island: false, borders: ['SY', 'JO', 'EG'] },
  { iso2: 'SA', isoNumeric: '682', nameEn: 'Saudi Arabia', nameNl: 'Saoedi-Arabië', aliases: ['Saudi', 'Saoedi Arabie'], capitalEn: 'Riyadh', capitalNl: 'Riyad', continent: 'Asia', lat: 23.89, lon: 45.08, populationM: 36.9, currency: 'Saudi Riyal', currencyCode: 'SAR', languages: ['Arabic'], landlocked: false, island: false, borders: ['JO', 'IQ', 'AE', 'OM', 'YE'] },
  { iso2: 'AE', isoNumeric: '784', nameEn: 'United Arab Emirates', nameNl: 'Verenigde Arabische Emiraten', aliases: ['UAE', 'VAE', 'Emirates'], capitalEn: 'Abu Dhabi', capitalNl: 'Abu Dhabi', continent: 'Asia', lat: 23.42, lon: 53.85, populationM: 9.5, currency: 'UAE Dirham', currencyCode: 'AED', languages: ['Arabic'], landlocked: false, island: false, borders: ['SA', 'OM'] },
  { iso2: 'OM', isoNumeric: '512', nameEn: 'Oman', nameNl: 'Oman', aliases: [], capitalEn: 'Muscat', capitalNl: 'Masqat', continent: 'Asia', lat: 21.47, lon: 55.98, populationM: 4.6, currency: 'Omani Rial', currencyCode: 'OMR', languages: ['Arabic'], landlocked: false, island: false, borders: ['AE', 'SA', 'YE'] },
  { iso2: 'YE', isoNumeric: '887', nameEn: 'Yemen', nameNl: 'Jemen', aliases: [], capitalEn: 'Sanaa', capitalNl: 'Sanaa', continent: 'Asia', lat: 15.55, lon: 48.52, populationM: 34.4, currency: 'Yemeni Rial', currencyCode: 'YER', languages: ['Arabic'], landlocked: false, island: false, borders: ['SA', 'OM'] },
  { iso2: 'KZ', isoNumeric: '398', nameEn: 'Kazakhstan', nameNl: 'Kazachstan', aliases: [], capitalEn: 'Astana', capitalNl: 'Astana', continent: 'Asia', lat: 48.02, lon: 66.92, populationM: 19.9, currency: 'Tenge', currencyCode: 'KZT', languages: ['Kazakh', 'Russian'], landlocked: true, island: false, borders: ['RU', 'CN', 'UZ'] },
  { iso2: 'UZ', isoNumeric: '860', nameEn: 'Uzbekistan', nameNl: 'Oezbekistan', aliases: [], capitalEn: 'Tashkent', capitalNl: 'Tasjkent', continent: 'Asia', lat: 41.38, lon: 64.59, populationM: 36.4, currency: 'Som', currencyCode: 'UZS', languages: ['Uzbek'], landlocked: true, island: false, borders: ['KZ', 'AF'] },
  { iso2: 'AF', isoNumeric: '004', nameEn: 'Afghanistan', nameNl: 'Afghanistan', aliases: [], capitalEn: 'Kabul', capitalNl: 'Kaboel', continent: 'Asia', lat: 33.94, lon: 67.71, populationM: 42.2, currency: 'Afghani', currencyCode: 'AFN', languages: ['Pashto', 'Dari'], landlocked: true, island: false, borders: ['IR', 'UZ', 'PK', 'CN'] },
  { iso2: 'PK', isoNumeric: '586', nameEn: 'Pakistan', nameNl: 'Pakistan', aliases: [], capitalEn: 'Islamabad', capitalNl: 'Islamabad', continent: 'Asia', lat: 30.38, lon: 69.35, populationM: 240.5, currency: 'Pakistani Rupee', currencyCode: 'PKR', languages: ['Urdu', 'English'], landlocked: false, island: false, borders: ['IR', 'AF', 'CN', 'IN'] },
  { iso2: 'IN', isoNumeric: '356', nameEn: 'India', nameNl: 'India', aliases: [], capitalEn: 'New Delhi', capitalNl: 'New Delhi', continent: 'Asia', lat: 20.59, lon: 78.96, populationM: 1428.6, currency: 'Indian Rupee', currencyCode: 'INR', languages: ['Hindi', 'English'], landlocked: false, island: false, borders: ['PK', 'CN', 'NP', 'BD', 'MM'] },
  { iso2: 'NP', isoNumeric: '524', nameEn: 'Nepal', nameNl: 'Nepal', aliases: [], capitalEn: 'Kathmandu', capitalNl: 'Kathmandu', continent: 'Asia', lat: 28.39, lon: 84.12, populationM: 30.9, currency: 'Nepalese Rupee', currencyCode: 'NPR', languages: ['Nepali'], landlocked: true, island: false, borders: ['CN', 'IN'] },
  { iso2: 'BD', isoNumeric: '050', nameEn: 'Bangladesh', nameNl: 'Bangladesh', aliases: [], capitalEn: 'Dhaka', capitalNl: 'Dhaka', continent: 'Asia', lat: 23.68, lon: 90.36, populationM: 173.0, currency: 'Taka', currencyCode: 'BDT', languages: ['Bengali'], landlocked: false, island: false, borders: ['IN', 'MM'] },
  { iso2: 'MN', isoNumeric: '496', nameEn: 'Mongolia', nameNl: 'Mongolië', aliases: ['Mongolie'], capitalEn: 'Ulaanbaatar', capitalNl: 'Ulaanbaatar', continent: 'Asia', lat: 46.86, lon: 103.85, populationM: 3.4, currency: 'Tugrik', currencyCode: 'MNT', languages: ['Mongolian'], landlocked: true, island: false, borders: ['RU', 'CN'] },
  { iso2: 'CN', isoNumeric: '156', nameEn: 'China', nameNl: 'China', aliases: ['PRC'], capitalEn: 'Beijing', capitalNl: 'Peking', continent: 'Asia', lat: 35.86, lon: 104.20, populationM: 1410.7, currency: 'Yuan', currencyCode: 'CNY', languages: ['Mandarin'], landlocked: false, island: false, borders: ['RU', 'MN', 'KZ', 'AF', 'PK', 'IN', 'NP', 'MM', 'LA', 'VN'] },
  { iso2: 'MM', isoNumeric: '104', nameEn: 'Myanmar', nameNl: 'Myanmar', aliases: ['Burma', 'Birma'], capitalEn: 'Naypyidaw', capitalNl: 'Naypyidaw', continent: 'Asia', lat: 21.92, lon: 95.96, populationM: 54.6, currency: 'Kyat', currencyCode: 'MMK', languages: ['Burmese'], landlocked: false, island: false, borders: ['IN', 'BD', 'CN', 'LA', 'TH'] },
  { iso2: 'LA', isoNumeric: '418', nameEn: 'Laos', nameNl: 'Laos', aliases: [], capitalEn: 'Vientiane', capitalNl: 'Vientiane', continent: 'Asia', lat: 19.86, lon: 102.50, populationM: 7.6, currency: 'Kip', currencyCode: 'LAK', languages: ['Lao'], landlocked: true, island: false, borders: ['CN', 'VN', 'KH', 'TH', 'MM'] },
  { iso2: 'TH', isoNumeric: '764', nameEn: 'Thailand', nameNl: 'Thailand', aliases: [], capitalEn: 'Bangkok', capitalNl: 'Bangkok', continent: 'Asia', lat: 15.87, lon: 100.99, populationM: 71.8, currency: 'Baht', currencyCode: 'THB', languages: ['Thai'], landlocked: false, island: false, borders: ['MM', 'LA', 'KH', 'MY'] },
  { iso2: 'KH', isoNumeric: '116', nameEn: 'Cambodia', nameNl: 'Cambodja', aliases: [], capitalEn: 'Phnom Penh', capitalNl: 'Phnom Penh', continent: 'Asia', lat: 12.57, lon: 104.99, populationM: 16.9, currency: 'Riel', currencyCode: 'KHR', languages: ['Khmer'], landlocked: false, island: false, borders: ['TH', 'LA', 'VN'] },
  { iso2: 'VN', isoNumeric: '704', nameEn: 'Vietnam', nameNl: 'Vietnam', aliases: [], capitalEn: 'Hanoi', capitalNl: 'Hanoi', continent: 'Asia', lat: 14.06, lon: 108.28, populationM: 98.9, currency: 'Dong', currencyCode: 'VND', languages: ['Vietnamese'], landlocked: false, island: false, borders: ['CN', 'LA', 'KH'] },
  { iso2: 'MY', isoNumeric: '458', nameEn: 'Malaysia', nameNl: 'Maleisië', aliases: ['Maleisie'], capitalEn: 'Kuala Lumpur', capitalNl: 'Kuala Lumpur', continent: 'Asia', lat: 4.21, lon: 101.98, populationM: 34.3, currency: 'Ringgit', currencyCode: 'MYR', languages: ['Malay'], landlocked: false, island: false, borders: ['TH', 'ID'] },
  { iso2: 'ID', isoNumeric: '360', nameEn: 'Indonesia', nameNl: 'Indonesië', aliases: ['Indonesie'], capitalEn: 'Jakarta', capitalNl: 'Jakarta', continent: 'Asia', lat: -0.79, lon: 113.92, populationM: 277.5, currency: 'Rupiah', currencyCode: 'IDR', languages: ['Indonesian'], landlocked: false, island: true, borders: ['MY'] },
  { iso2: 'PH', isoNumeric: '608', nameEn: 'Philippines', nameNl: 'Filipijnen', aliases: [], capitalEn: 'Manila', capitalNl: 'Manilla', continent: 'Asia', lat: 12.88, lon: 121.77, populationM: 117.3, currency: 'Philippine Peso', currencyCode: 'PHP', languages: ['Filipino', 'English'], landlocked: false, island: true, borders: [] },
  { iso2: 'KR', isoNumeric: '410', nameEn: 'South Korea', nameNl: 'Zuid-Korea', aliases: ['Korea', 'Zuid Korea'], capitalEn: 'Seoul', capitalNl: 'Seoel', continent: 'Asia', lat: 35.91, lon: 127.77, populationM: 51.7, currency: 'Won', currencyCode: 'KRW', languages: ['Korean'], landlocked: false, island: false, borders: [] },
  { iso2: 'JP', isoNumeric: '392', nameEn: 'Japan', nameNl: 'Japan', aliases: ['Nippon'], capitalEn: 'Tokyo', capitalNl: 'Tokio', continent: 'Asia', lat: 36.20, lon: 138.25, populationM: 124.5, currency: 'Yen', currencyCode: 'JPY', languages: ['Japanese'], landlocked: false, island: true, borders: [] },

  // AFRICA
  { iso2: 'MA', isoNumeric: '504', nameEn: 'Morocco', nameNl: 'Marokko', aliases: [], capitalEn: 'Rabat', capitalNl: 'Rabat', continent: 'Africa', lat: 31.79, lon: -7.09, populationM: 37.8, currency: 'Moroccan Dirham', currencyCode: 'MAD', languages: ['Arabic', 'Berber'], landlocked: false, island: false, borders: ['DZ', 'ES'] },
  { iso2: 'DZ', isoNumeric: '012', nameEn: 'Algeria', nameNl: 'Algerije', aliases: [], capitalEn: 'Algiers', capitalNl: 'Algiers', continent: 'Africa', lat: 28.03, lon: 1.66, populationM: 45.6, currency: 'Algerian Dinar', currencyCode: 'DZD', languages: ['Arabic'], landlocked: false, island: false, borders: ['MA', 'TN', 'LY', 'NE', 'ML'] },
  { iso2: 'TN', isoNumeric: '788', nameEn: 'Tunisia', nameNl: 'Tunesië', aliases: ['Tunesie'], capitalEn: 'Tunis', capitalNl: 'Tunis', continent: 'Africa', lat: 33.89, lon: 9.54, populationM: 12.5, currency: 'Tunisian Dinar', currencyCode: 'TND', languages: ['Arabic'], landlocked: false, island: false, borders: ['DZ', 'LY'] },
  { iso2: 'LY', isoNumeric: '434', nameEn: 'Libya', nameNl: 'Libië', aliases: ['Libie'], capitalEn: 'Tripoli', capitalNl: 'Tripoli', continent: 'Africa', lat: 26.34, lon: 17.23, populationM: 6.9, currency: 'Libyan Dinar', currencyCode: 'LYD', languages: ['Arabic'], landlocked: false, island: false, borders: ['TN', 'DZ', 'NE', 'TD', 'SD', 'EG'] },
  { iso2: 'EG', isoNumeric: '818', nameEn: 'Egypt', nameNl: 'Egypte', aliases: [], capitalEn: 'Cairo', capitalNl: 'Caïro', continent: 'Africa', lat: 26.82, lon: 30.80, populationM: 112.7, currency: 'Egyptian Pound', currencyCode: 'EGP', languages: ['Arabic'], landlocked: false, island: false, borders: ['LY', 'SD', 'IL'] },
  { iso2: 'SD', isoNumeric: '729', nameEn: 'Sudan', nameNl: 'Soedan', aliases: [], capitalEn: 'Khartoum', capitalNl: 'Khartoem', continent: 'Africa', lat: 12.86, lon: 30.22, populationM: 48.1, currency: 'Sudanese Pound', currencyCode: 'SDG', languages: ['Arabic', 'English'], landlocked: false, island: false, borders: ['EG', 'LY', 'TD', 'ET'] },
  { iso2: 'ET', isoNumeric: '231', nameEn: 'Ethiopia', nameNl: 'Ethiopië', aliases: ['Ethiopie'], capitalEn: 'Addis Ababa', capitalNl: 'Addis Abeba', continent: 'Africa', lat: 9.15, lon: 40.49, populationM: 126.5, currency: 'Birr', currencyCode: 'ETB', languages: ['Amharic'], landlocked: true, island: false, borders: ['SD', 'KE'] },
  { iso2: 'KE', isoNumeric: '404', nameEn: 'Kenya', nameNl: 'Kenia', aliases: [], capitalEn: 'Nairobi', capitalNl: 'Nairobi', continent: 'Africa', lat: -0.02, lon: 37.91, populationM: 55.1, currency: 'Kenyan Shilling', currencyCode: 'KES', languages: ['Swahili', 'English'], landlocked: false, island: false, borders: ['ET', 'TZ', 'UG'] },
  { iso2: 'UG', isoNumeric: '800', nameEn: 'Uganda', nameNl: 'Oeganda', aliases: [], capitalEn: 'Kampala', capitalNl: 'Kampala', continent: 'Africa', lat: 1.37, lon: 32.29, populationM: 48.6, currency: 'Ugandan Shilling', currencyCode: 'UGX', languages: ['English', 'Swahili'], landlocked: true, island: false, borders: ['KE', 'TZ', 'CD'] },
  { iso2: 'TZ', isoNumeric: '834', nameEn: 'Tanzania', nameNl: 'Tanzania', aliases: [], capitalEn: 'Dodoma', capitalNl: 'Dodoma', continent: 'Africa', lat: -6.37, lon: 34.89, populationM: 67.4, currency: 'Tanzanian Shilling', currencyCode: 'TZS', languages: ['Swahili', 'English'], landlocked: false, island: false, borders: ['KE', 'UG', 'CD', 'ZM', 'MZ'] },
  { iso2: 'ML', isoNumeric: '466', nameEn: 'Mali', nameNl: 'Mali', aliases: [], capitalEn: 'Bamako', capitalNl: 'Bamako', continent: 'Africa', lat: 17.57, lon: -4.00, populationM: 23.3, currency: 'CFA Franc', currencyCode: 'XOF', languages: ['French'], landlocked: true, island: false, borders: ['DZ', 'NE', 'SN', 'CI'] },
  { iso2: 'SN', isoNumeric: '686', nameEn: 'Senegal', nameNl: 'Senegal', aliases: [], capitalEn: 'Dakar', capitalNl: 'Dakar', continent: 'Africa', lat: 14.50, lon: -14.45, populationM: 17.8, currency: 'CFA Franc', currencyCode: 'XOF', languages: ['French'], landlocked: false, island: false, borders: ['ML'] },
  { iso2: 'CI', isoNumeric: '384', nameEn: 'Ivory Coast', nameNl: 'Ivoorkust', aliases: ["Cote d'Ivoire"], capitalEn: 'Yamoussoukro', capitalNl: 'Yamoussoukro', continent: 'Africa', lat: 7.54, lon: -5.55, populationM: 28.9, currency: 'CFA Franc', currencyCode: 'XOF', languages: ['French'], landlocked: false, island: false, borders: ['ML', 'GH'] },
  { iso2: 'GH', isoNumeric: '288', nameEn: 'Ghana', nameNl: 'Ghana', aliases: [], capitalEn: 'Accra', capitalNl: 'Accra', continent: 'Africa', lat: 7.95, lon: -1.02, populationM: 34.1, currency: 'Cedi', currencyCode: 'GHS', languages: ['English'], landlocked: false, island: false, borders: ['CI'] },
  { iso2: 'NE', isoNumeric: '562', nameEn: 'Niger', nameNl: 'Niger', aliases: [], capitalEn: 'Niamey', capitalNl: 'Niamey', continent: 'Africa', lat: 17.61, lon: 8.08, populationM: 27.2, currency: 'CFA Franc', currencyCode: 'XOF', languages: ['French'], landlocked: true, island: false, borders: ['DZ', 'LY', 'TD', 'NG', 'ML'] },
  { iso2: 'TD', isoNumeric: '148', nameEn: 'Chad', nameNl: 'Tsjaad', aliases: [], capitalEn: "N'Djamena", capitalNl: "N'Djamena", continent: 'Africa', lat: 15.45, lon: 18.73, populationM: 18.3, currency: 'CFA Franc', currencyCode: 'XAF', languages: ['French', 'Arabic'], landlocked: true, island: false, borders: ['LY', 'SD', 'CM', 'NG', 'NE'] },
  { iso2: 'NG', isoNumeric: '566', nameEn: 'Nigeria', nameNl: 'Nigeria', aliases: [], capitalEn: 'Abuja', capitalNl: 'Abuja', continent: 'Africa', lat: 9.08, lon: 8.68, populationM: 223.8, currency: 'Naira', currencyCode: 'NGN', languages: ['English'], landlocked: false, island: false, borders: ['NE', 'TD', 'CM'] },
  { iso2: 'CM', isoNumeric: '120', nameEn: 'Cameroon', nameNl: 'Kameroen', aliases: [], capitalEn: 'Yaounde', capitalNl: 'Yaoundé', continent: 'Africa', lat: 7.37, lon: 12.35, populationM: 28.6, currency: 'CFA Franc', currencyCode: 'XAF', languages: ['French', 'English'], landlocked: false, island: false, borders: ['NG', 'TD'] },
  { iso2: 'CD', isoNumeric: '180', nameEn: 'DR Congo', nameNl: 'DR Congo', aliases: ['Congo', 'Democratic Republic of the Congo'], capitalEn: 'Kinshasa', capitalNl: 'Kinshasa', continent: 'Africa', lat: -4.04, lon: 21.76, populationM: 102.3, currency: 'Congolese Franc', currencyCode: 'CDF', languages: ['French'], landlocked: false, island: false, borders: ['UG', 'TZ', 'ZM', 'AO'] },
  { iso2: 'AO', isoNumeric: '024', nameEn: 'Angola', nameNl: 'Angola', aliases: [], capitalEn: 'Luanda', capitalNl: 'Luanda', continent: 'Africa', lat: -11.20, lon: 17.87, populationM: 36.7, currency: 'Kwanza', currencyCode: 'AOA', languages: ['Portuguese'], landlocked: false, island: false, borders: ['CD', 'ZM', 'NA'] },
  { iso2: 'ZM', isoNumeric: '894', nameEn: 'Zambia', nameNl: 'Zambia', aliases: [], capitalEn: 'Lusaka', capitalNl: 'Lusaka', continent: 'Africa', lat: -13.13, lon: 27.85, populationM: 20.6, currency: 'Kwacha', currencyCode: 'ZMW', languages: ['English'], landlocked: true, island: false, borders: ['CD', 'TZ', 'MZ', 'ZW', 'BW', 'NA', 'AO'] },
  { iso2: 'ZW', isoNumeric: '716', nameEn: 'Zimbabwe', nameNl: 'Zimbabwe', aliases: [], capitalEn: 'Harare', capitalNl: 'Harare', continent: 'Africa', lat: -19.02, lon: 29.15, populationM: 16.7, currency: 'Zimbabwe Gold', currencyCode: 'ZWG', languages: ['English'], landlocked: true, island: false, borders: ['ZM', 'MZ', 'ZA', 'BW'] },
  { iso2: 'MZ', isoNumeric: '508', nameEn: 'Mozambique', nameNl: 'Mozambique', aliases: [], capitalEn: 'Maputo', capitalNl: 'Maputo', continent: 'Africa', lat: -18.67, lon: 35.53, populationM: 33.9, currency: 'Metical', currencyCode: 'MZN', languages: ['Portuguese'], landlocked: false, island: false, borders: ['TZ', 'ZM', 'ZW', 'ZA'] },
  { iso2: 'NA', isoNumeric: '516', nameEn: 'Namibia', nameNl: 'Namibië', aliases: ['Namibie'], capitalEn: 'Windhoek', capitalNl: 'Windhoek', continent: 'Africa', lat: -22.96, lon: 18.49, populationM: 2.6, currency: 'Namibian Dollar', currencyCode: 'NAD', languages: ['English'], landlocked: false, island: false, borders: ['AO', 'ZM', 'BW', 'ZA'] },
  { iso2: 'BW', isoNumeric: '072', nameEn: 'Botswana', nameNl: 'Botswana', aliases: [], capitalEn: 'Gaborone', capitalNl: 'Gaborone', continent: 'Africa', lat: -22.33, lon: 24.68, populationM: 2.7, currency: 'Pula', currencyCode: 'BWP', languages: ['English'], landlocked: true, island: false, borders: ['NA', 'ZM', 'ZW', 'ZA'] },
  { iso2: 'ZA', isoNumeric: '710', nameEn: 'South Africa', nameNl: 'Zuid-Afrika', aliases: ['Zuid Afrika'], capitalEn: 'Pretoria', capitalNl: 'Pretoria', continent: 'Africa', lat: -30.56, lon: 22.94, populationM: 60.4, currency: 'Rand', currencyCode: 'ZAR', languages: ['English', 'Afrikaans', 'Zulu'], landlocked: false, island: false, borders: ['NA', 'BW', 'ZW', 'MZ'] },
  { iso2: 'MG', isoNumeric: '450', nameEn: 'Madagascar', nameNl: 'Madagaskar', aliases: [], capitalEn: 'Antananarivo', capitalNl: 'Antananarivo', continent: 'Africa', lat: -18.77, lon: 46.87, populationM: 30.3, currency: 'Ariary', currencyCode: 'MGA', languages: ['Malagasy', 'French'], landlocked: false, island: true, borders: [] },

  // NORTH & CENTRAL AMERICA
  { iso2: 'CA', isoNumeric: '124', nameEn: 'Canada', nameNl: 'Canada', aliases: [], capitalEn: 'Ottawa', capitalNl: 'Ottawa', continent: 'North America', lat: 56.13, lon: -106.35, populationM: 40.1, currency: 'Canadian Dollar', currencyCode: 'CAD', languages: ['English', 'French'], landlocked: false, island: false, borders: ['US'] },
  { iso2: 'US', isoNumeric: '840', nameEn: 'United States', nameNl: 'Verenigde Staten', aliases: ['USA', 'US', 'America', 'VS', 'Amerika'], capitalEn: 'Washington, D.C.', capitalNl: 'Washington D.C.', continent: 'North America', lat: 37.09, lon: -95.71, populationM: 334.9, currency: 'US Dollar', currencyCode: 'USD', languages: ['English'], landlocked: false, island: false, borders: ['CA', 'MX'] },
  { iso2: 'MX', isoNumeric: '484', nameEn: 'Mexico', nameNl: 'Mexico', aliases: [], capitalEn: 'Mexico City', capitalNl: 'Mexico-Stad', continent: 'North America', lat: 23.63, lon: -102.55, populationM: 128.5, currency: 'Mexican Peso', currencyCode: 'MXN', languages: ['Spanish'], landlocked: false, island: false, borders: ['US', 'GT'] },
  { iso2: 'GT', isoNumeric: '320', nameEn: 'Guatemala', nameNl: 'Guatemala', aliases: [], capitalEn: 'Guatemala City', capitalNl: 'Guatemala-Stad', continent: 'North America', lat: 15.78, lon: -90.23, populationM: 18.1, currency: 'Quetzal', currencyCode: 'GTQ', languages: ['Spanish'], landlocked: false, island: false, borders: ['MX', 'HN'] },
  { iso2: 'HN', isoNumeric: '340', nameEn: 'Honduras', nameNl: 'Honduras', aliases: [], capitalEn: 'Tegucigalpa', capitalNl: 'Tegucigalpa', continent: 'North America', lat: 15.20, lon: -86.24, populationM: 10.6, currency: 'Lempira', currencyCode: 'HNL', languages: ['Spanish'], landlocked: false, island: false, borders: ['GT', 'NI'] },
  { iso2: 'NI', isoNumeric: '558', nameEn: 'Nicaragua', nameNl: 'Nicaragua', aliases: [], capitalEn: 'Managua', capitalNl: 'Managua', continent: 'North America', lat: 12.87, lon: -85.21, populationM: 7.0, currency: 'Cordoba', currencyCode: 'NIO', languages: ['Spanish'], landlocked: false, island: false, borders: ['HN', 'CR'] },
  { iso2: 'CR', isoNumeric: '188', nameEn: 'Costa Rica', nameNl: 'Costa Rica', aliases: [], capitalEn: 'San Jose', capitalNl: 'San José', continent: 'North America', lat: 9.75, lon: -83.75, populationM: 5.2, currency: 'Colon', currencyCode: 'CRC', languages: ['Spanish'], landlocked: false, island: false, borders: ['NI', 'PA'] },
  { iso2: 'PA', isoNumeric: '591', nameEn: 'Panama', nameNl: 'Panama', aliases: [], capitalEn: 'Panama City', capitalNl: 'Panama-Stad', continent: 'North America', lat: 8.54, lon: -80.78, populationM: 4.5, currency: 'Balboa', currencyCode: 'PAB', languages: ['Spanish'], landlocked: false, island: false, borders: ['CR', 'CO'] },
  { iso2: 'CU', isoNumeric: '192', nameEn: 'Cuba', nameNl: 'Cuba', aliases: [], capitalEn: 'Havana', capitalNl: 'Havana', continent: 'North America', lat: 21.52, lon: -77.78, populationM: 11.1, currency: 'Cuban Peso', currencyCode: 'CUP', languages: ['Spanish'], landlocked: false, island: true, borders: [] },
  { iso2: 'JM', isoNumeric: '388', nameEn: 'Jamaica', nameNl: 'Jamaica', aliases: [], capitalEn: 'Kingston', capitalNl: 'Kingston', continent: 'North America', lat: 18.11, lon: -77.30, populationM: 2.8, currency: 'Jamaican Dollar', currencyCode: 'JMD', languages: ['English'], landlocked: false, island: true, borders: [] },

  // SOUTH AMERICA
  { iso2: 'CO', isoNumeric: '170', nameEn: 'Colombia', nameNl: 'Colombia', aliases: [], capitalEn: 'Bogota', capitalNl: 'Bogota', continent: 'South America', lat: 4.57, lon: -74.30, populationM: 52.1, currency: 'Colombian Peso', currencyCode: 'COP', languages: ['Spanish'], landlocked: false, island: false, borders: ['PA', 'VE', 'BR', 'PE', 'EC'] },
  { iso2: 'VE', isoNumeric: '862', nameEn: 'Venezuela', nameNl: 'Venezuela', aliases: [], capitalEn: 'Caracas', capitalNl: 'Caracas', continent: 'South America', lat: 6.42, lon: -66.59, populationM: 28.8, currency: 'Bolivar', currencyCode: 'VES', languages: ['Spanish'], landlocked: false, island: false, borders: ['CO', 'BR'] },
  { iso2: 'EC', isoNumeric: '218', nameEn: 'Ecuador', nameNl: 'Ecuador', aliases: [], capitalEn: 'Quito', capitalNl: 'Quito', continent: 'South America', lat: -1.83, lon: -78.18, populationM: 18.2, currency: 'US Dollar', currencyCode: 'USD', languages: ['Spanish'], landlocked: false, island: false, borders: ['CO', 'PE'] },
  { iso2: 'PE', isoNumeric: '604', nameEn: 'Peru', nameNl: 'Peru', aliases: [], capitalEn: 'Lima', capitalNl: 'Lima', continent: 'South America', lat: -9.19, lon: -75.02, populationM: 34.4, currency: 'Sol', currencyCode: 'PEN', languages: ['Spanish'], landlocked: false, island: false, borders: ['EC', 'CO', 'BR', 'BO', 'CL'] },
  { iso2: 'BR', isoNumeric: '076', nameEn: 'Brazil', nameNl: 'Brazilië', aliases: ['Brazilie', 'Brasil'], capitalEn: 'Brasilia', capitalNl: 'Brasília', continent: 'South America', lat: -14.24, lon: -51.93, populationM: 216.4, currency: 'Real', currencyCode: 'BRL', languages: ['Portuguese'], landlocked: false, island: false, borders: ['VE', 'CO', 'PE', 'BO', 'PY', 'AR', 'UY', 'SR'] },
  { iso2: 'SR', isoNumeric: '740', nameEn: 'Suriname', nameNl: 'Suriname', aliases: [], capitalEn: 'Paramaribo', capitalNl: 'Paramaribo', continent: 'South America', lat: 3.92, lon: -56.03, populationM: 0.62, currency: 'Surinamese Dollar', currencyCode: 'SRD', languages: ['Dutch'], landlocked: false, island: false, borders: ['BR'] },
  { iso2: 'BO', isoNumeric: '068', nameEn: 'Bolivia', nameNl: 'Bolivia', aliases: [], capitalEn: 'Sucre', capitalNl: 'Sucre', continent: 'South America', lat: -16.29, lon: -63.59, populationM: 12.4, currency: 'Boliviano', currencyCode: 'BOB', languages: ['Spanish'], landlocked: true, island: false, borders: ['PE', 'BR', 'PY', 'AR', 'CL'] },
  { iso2: 'PY', isoNumeric: '600', nameEn: 'Paraguay', nameNl: 'Paraguay', aliases: [], capitalEn: 'Asuncion', capitalNl: 'Asunción', continent: 'South America', lat: -23.44, lon: -58.44, populationM: 6.9, currency: 'Guarani', currencyCode: 'PYG', languages: ['Spanish'], landlocked: true, island: false, borders: ['BO', 'BR', 'AR'] },
  { iso2: 'CL', isoNumeric: '152', nameEn: 'Chile', nameNl: 'Chili', aliases: [], capitalEn: 'Santiago', capitalNl: 'Santiago', continent: 'South America', lat: -35.68, lon: -71.54, populationM: 19.6, currency: 'Chilean Peso', currencyCode: 'CLP', languages: ['Spanish'], landlocked: false, island: false, borders: ['PE', 'BO', 'AR'] },
  { iso2: 'AR', isoNumeric: '032', nameEn: 'Argentina', nameNl: 'Argentinië', aliases: ['Argentinie'], capitalEn: 'Buenos Aires', capitalNl: 'Buenos Aires', continent: 'South America', lat: -38.42, lon: -63.62, populationM: 46.6, currency: 'Argentine Peso', currencyCode: 'ARS', languages: ['Spanish'], landlocked: false, island: false, borders: ['CL', 'BO', 'PY', 'BR', 'UY'] },
  { iso2: 'UY', isoNumeric: '858', nameEn: 'Uruguay', nameNl: 'Uruguay', aliases: [], capitalEn: 'Montevideo', capitalNl: 'Montevideo', continent: 'South America', lat: -32.52, lon: -55.77, populationM: 3.4, currency: 'Uruguayan Peso', currencyCode: 'UYU', languages: ['Spanish'], landlocked: false, island: false, borders: ['BR', 'AR'] },

  // OCEANIA
  { iso2: 'AU', isoNumeric: '036', nameEn: 'Australia', nameNl: 'Australië', aliases: ['Australie'], capitalEn: 'Canberra', capitalNl: 'Canberra', continent: 'Oceania', lat: -25.27, lon: 133.78, populationM: 26.6, currency: 'Australian Dollar', currencyCode: 'AUD', languages: ['English'], landlocked: false, island: true, borders: [] },
  { iso2: 'NZ', isoNumeric: '554', nameEn: 'New Zealand', nameNl: 'Nieuw-Zeeland', aliases: ['Nieuw Zeeland'], capitalEn: 'Wellington', capitalNl: 'Wellington', continent: 'Oceania', lat: -40.90, lon: 174.89, populationM: 5.2, currency: 'New Zealand Dollar', currencyCode: 'NZD', languages: ['English', 'Maori'], landlocked: false, island: true, borders: [] },
];

export const COUNTRY_BY_ISO2: ReadonlyMap<string, CountryData> = new Map(
  COUNTRIES.map((c) => [c.iso2, c])
);

export const COUNTRY_BY_NUMERIC: ReadonlyMap<string, CountryData> = new Map(
  COUNTRIES.map((c) => [c.isoNumeric, c])
);

// Official land & total areas (km²) for all bundled countries (for Higher or Lower duels)
export const COUNTRY_AREA_KM2: Readonly<Record<string, number>> = {
  NL: 41543, BE: 30528, LU: 2586, DE: 357588, FR: 551695, GB: 243610, IE: 70273,
  ES: 505990, PT: 92212, IT: 301340, CH: 41285, AT: 83879, PL: 312696, CZ: 78866,
  SK: 49035, HU: 93030, SI: 20273, HR: 56594, BA: 51197, RS: 77474, RO: 238397,
  MD: 33846, BG: 110994, MK: 25713, AL: 28748, GR: 131957, DK: 42951, SE: 450295,
  NO: 385207, FI: 338455, IS: 103000, EE: 45339, LV: 64589, LT: 65300, BY: 207600,
  UA: 603550, RU: 17098242,
  TR: 783562, GE: 69700, SY: 185180, IQ: 438317, IR: 1648195, JO: 89342, IL: 22072,
  SA: 2149690, AE: 83600, OM: 309500, YE: 527968, KZ: 2724900, UZ: 447400, AF: 652230,
  PK: 881913, IN: 3287263, NP: 147181, BD: 148460, MN: 1564116, CN: 9596961, MM: 676578,
  LA: 236800, TH: 513120, KH: 181035, VN: 331212, MY: 330803, ID: 1904569, PH: 300000,
  KR: 100210, JP: 377975,
  MA: 446550, DZ: 2381741, TN: 163610, LY: 1759540, EG: 1002450, SD: 1886068, ET: 1104300,
  KE: 580367, UG: 241038, TZ: 945087, ML: 1240192, SN: 196722, CI: 322463, GH: 238533,
  NE: 1267000, TD: 1284000, NG: 923768, CM: 475442, CD: 2344858, AO: 1246700, ZM: 752618,
  ZW: 390757, MZ: 801590, NA: 825615, BW: 581730, ZA: 1221037, MG: 587041,
  CA: 9984670, US: 9833517, MX: 1964375, GT: 108889, HN: 112492, NI: 130373, CR: 51100,
  PA: 75417, CU: 109884, JM: 10991,
  CO: 1141748, VE: 916445, EC: 283561, PE: 1285216, BR: 8515767, SR: 163820, BO: 1098581,
  PY: 406752, CL: 756102, AR: 2780400, UY: 176215,
  AU: 7692024, NZ: 268838,
};

export function getCountryAreaKm2(iso2: string): number {
  return COUNTRY_AREA_KM2[iso2] ?? 100000;
}

export const WORLD_CITIES: readonly CityTarget[] = [
  // World iconic cities & landmarks
  { id: 'tokyo', nameEn: 'Tokyo', nameNl: 'Tokio', countryEn: 'Japan', countryNl: 'Japan', region: 'World', lat: 35.6762, lon: 139.6503 },
  { id: 'nyc', nameEn: 'New York City', nameNl: 'New York', countryEn: 'United States', countryNl: 'Verenigde Staten', region: 'World', lat: 40.7128, lon: -74.006 },
  { id: 'rio', nameEn: 'Rio de Janeiro', nameNl: 'Rio de Janeiro', countryEn: 'Brazil', countryNl: 'Brazilië', region: 'World', lat: -22.9068, lon: -43.1729 },
  { id: 'cairo', nameEn: 'Cairo', nameNl: 'Caïro', countryEn: 'Egypt', countryNl: 'Egypte', region: 'World', lat: 30.0444, lon: 31.2357 },
  { id: 'sydney', nameEn: 'Sydney', nameNl: 'Sydney', countryEn: 'Australia', countryNl: 'Australië', region: 'World', lat: -33.8688, lon: 151.2093 },
  { id: 'capetown', nameEn: 'Cape Town', nameNl: 'Kaapstad', countryEn: 'South Africa', countryNl: 'Zuid-Afrika', region: 'World', lat: -33.9249, lon: 18.4241 },
  { id: 'mumbai', nameEn: 'Mumbai', nameNl: 'Mumbai', countryEn: 'India', countryNl: 'India', region: 'World', lat: 19.076, lon: 72.8777 },
  { id: 'buenosaires', nameEn: 'Buenos Aires', nameNl: 'Buenos Aires', countryEn: 'Argentina', countryNl: 'Argentinië', region: 'World', lat: -34.6037, lon: -58.3816 },
  { id: 'bangkok', nameEn: 'Bangkok', nameNl: 'Bangkok', countryEn: 'Thailand', countryNl: 'Thailand', region: 'World', lat: 13.7563, lon: 100.5018 },
  { id: 'seoul', nameEn: 'Seoul', nameNl: 'Seoel', countryEn: 'South Korea', countryNl: 'Zuid-Korea', region: 'World', lat: 37.5665, lon: 126.978 },
  { id: 'nairobi', nameEn: 'Nairobi', nameNl: 'Nairobi', countryEn: 'Kenya', countryNl: 'Kenia', region: 'World', lat: -1.2921, lon: 36.8219 },
  { id: 'mexicocity', nameEn: 'Mexico City', nameNl: 'Mexico-Stad', countryEn: 'Mexico', countryNl: 'Mexico', region: 'World', lat: 19.4326, lon: -99.1332 },
  { id: 'lima', nameEn: 'Lima', nameNl: 'Lima', countryEn: 'Peru', countryNl: 'Peru', region: 'World', lat: -12.0464, lon: -77.0428 },
  { id: 'vancouver', nameEn: 'Vancouver', nameNl: 'Vancouver', countryEn: 'Canada', countryNl: 'Canada', region: 'World', lat: 49.2827, lon: -123.1207 },
  { id: 'jakarta', nameEn: 'Jakarta', nameNl: 'Jakarta', countryEn: 'Indonesia', countryNl: 'Indonesië', region: 'World', lat: -6.2088, lon: 106.8456 },
  { id: 'dubai', nameEn: 'Dubai', nameNl: 'Dubai', countryEn: 'UAE', countryNl: 'VAE', region: 'World', lat: 25.2048, lon: 55.2708 },
  { id: 'auckland', nameEn: 'Auckland', nameNl: 'Auckland', countryEn: 'New Zealand', countryNl: 'Nieuw-Zeeland', region: 'World', lat: -36.8485, lon: 174.7633 },
  { id: 'lagos', nameEn: 'Lagos', nameNl: 'Lagos', countryEn: 'Nigeria', countryNl: 'Nigeria', region: 'World', lat: 6.5244, lon: 3.3792 },
  { id: 'beijing', nameEn: 'Beijing', nameNl: 'Peking', countryEn: 'China', countryNl: 'China', region: 'World', lat: 39.9042, lon: 116.4074 },
  { id: 'sf', nameEn: 'San Francisco', nameNl: 'San Francisco', countryEn: 'United States', countryNl: 'Verenigde Staten', region: 'World', lat: 37.7749, lon: -122.4194 },
  { id: 'marrakesh', nameEn: 'Marrakesh', nameNl: 'Marrakesh', countryEn: 'Morocco', countryNl: 'Marokko', region: 'World', lat: 31.6295, lon: -7.9811 },
  { id: 'santiago', nameEn: 'Santiago', nameNl: 'Santiago', countryEn: 'Chile', countryNl: 'Chili', region: 'World', lat: -33.4489, lon: -70.6693 },
  { id: 'kathmandu', nameEn: 'Kathmandu', nameNl: 'Kathmandu', countryEn: 'Nepal', countryNl: 'Nepal', region: 'World', lat: 27.7172, lon: 85.324 },
  { id: 'hanoi', nameEn: 'Hanoi', nameNl: 'Hanoi', countryEn: 'Vietnam', countryNl: 'Vietnam', region: 'World', lat: 21.0278, lon: 105.8342 },
  { id: 'paramaribo', nameEn: 'Paramaribo', nameNl: 'Paramaribo', countryEn: 'Suriname', countryNl: 'Suriname', region: 'World', lat: 5.852, lon: -55.2038 },

  // Europe
  { id: 'amsterdam', nameEn: 'Amsterdam', nameNl: 'Amsterdam', countryEn: 'Netherlands', countryNl: 'Nederland', region: 'Europe', lat: 52.3676, lon: 4.9041 },
  { id: 'paris', nameEn: 'Paris', nameNl: 'Parijs', countryEn: 'France', countryNl: 'Frankrijk', region: 'Europe', lat: 48.8566, lon: 2.3522 },
  { id: 'berlin', nameEn: 'Berlin', nameNl: 'Berlijn', countryEn: 'Germany', countryNl: 'Duitsland', region: 'Europe', lat: 52.52, lon: 13.405 },
  { id: 'madrid', nameEn: 'Madrid', nameNl: 'Madrid', countryEn: 'Spain', countryNl: 'Spanje', region: 'Europe', lat: 40.4168, lon: -3.7038 },
  { id: 'rome', nameEn: 'Rome', nameNl: 'Rome', countryEn: 'Italy', countryNl: 'Italië', region: 'Europe', lat: 41.9028, lon: 12.4964 },
  { id: 'london', nameEn: 'London', nameNl: 'Londen', countryEn: 'United Kingdom', countryNl: 'Verenigd Koninkrijk', region: 'Europe', lat: 51.5074, lon: -0.1278 },
  { id: 'vienna', nameEn: 'Vienna', nameNl: 'Wenen', countryEn: 'Austria', countryNl: 'Oostenrijk', region: 'Europe', lat: 48.2082, lon: 16.3738 },
  { id: 'prague', nameEn: 'Prague', nameNl: 'Praag', countryEn: 'Czechia', countryNl: 'Tsjechië', region: 'Europe', lat: 50.0755, lon: 14.4378 },
  { id: 'lisbon', nameEn: 'Lisbon', nameNl: 'Lissabon', countryEn: 'Portugal', countryNl: 'Portugal', region: 'Europe', lat: 38.7223, lon: -9.1393 },
  { id: 'stockholm', nameEn: 'Stockholm', nameNl: 'Stockholm', countryEn: 'Sweden', countryNl: 'Zweden', region: 'Europe', lat: 59.3293, lon: 18.0686 },
  { id: 'athens', nameEn: 'Athens', nameNl: 'Athene', countryEn: 'Greece', countryNl: 'Griekenland', region: 'Europe', lat: 37.9838, lon: 23.7275 },
  { id: 'reykjavik', nameEn: 'Reykjavik', nameNl: 'Reykjavik', countryEn: 'Iceland', countryNl: 'IJsland', region: 'Europe', lat: 64.1466, lon: -21.9426 },
  { id: 'istanbul', nameEn: 'Istanbul', nameNl: 'Istanboel', countryEn: 'Turkey', countryNl: 'Turkije', region: 'Europe', lat: 41.0082, lon: 28.9784 },
  { id: 'warsaw', nameEn: 'Warsaw', nameNl: 'Warschau', countryEn: 'Poland', countryNl: 'Polen', region: 'Europe', lat: 52.2297, lon: 21.0122 },
  { id: 'dublin', nameEn: 'Dublin', nameNl: 'Dublin', countryEn: 'Ireland', countryNl: 'Ierland', region: 'Europe', lat: 53.3498, lon: -6.2603 },
  { id: 'zurich', nameEn: 'Zurich', nameNl: 'Zürich', countryEn: 'Switzerland', countryNl: 'Zwitserland', region: 'Europe', lat: 47.3769, lon: 8.5417 },
  { id: 'budapest', nameEn: 'Budapest', nameNl: 'Boedapest', countryEn: 'Hungary', countryNl: 'Hongarije', region: 'Europe', lat: 47.4979, lon: 19.0402 },
  { id: 'oslo', nameEn: 'Oslo', nameNl: 'Oslo', countryEn: 'Norway', countryNl: 'Noorwegen', region: 'Europe', lat: 59.9139, lon: 10.7522 },
  { id: 'helsinki', nameEn: 'Helsinki', nameNl: 'Helsinki', countryEn: 'Finland', countryNl: 'Finland', region: 'Europe', lat: 60.1699, lon: 24.9384 },
  { id: 'copenhagen', nameEn: 'Copenhagen', nameNl: 'Kopenhagen', countryEn: 'Denmark', countryNl: 'Denemarken', region: 'Europe', lat: 55.6761, lon: 12.5683 },
];
