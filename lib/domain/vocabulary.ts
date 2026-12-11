/**
 * Vocabolario controllato del Re dei Regali.
 *
 * È l'unica fonte di verità per relazioni, occasioni, archetipi, categorie,
 * esclusioni e interessi. Catalogo, questionario, matching, prompt LLM e
 * schema SQL usano tutti questi identificativi: se ne aggiungi uno, aggiungilo
 * qui e nella migrazione SQL (i check constraint lo pretendono).
 */

export const RELATIONS = {
  partner: 'Partner',
  amico: 'Amico o amica',
  genitore: 'Mamma o papà',
  fratello: 'Fratello o sorella',
  figlio: 'Figlio o figlia',
  nonno: 'Nonno o nonna',
  collega: 'Collega',
  altro: 'Altro',
} as const
export type Relation = keyof typeof RELATIONS
export const RELATION_IDS = Object.keys(RELATIONS) as [Relation, ...Relation[]]

export const OCCASIONS = {
  compleanno: 'Compleanno',
  natale: 'Natale',
  anniversario: 'Anniversario',
  san_valentino: 'San Valentino',
  laurea: 'Laurea',
  festa_mamma: 'Festa della mamma',
  festa_papa: 'Festa del papà',
  secret_santa: 'Secret Santa',
  grazie: 'Per dire grazie',
  nessuna: 'Senza un motivo',
} as const
export type Occasion = keyof typeof OCCASIONS
export const OCCASION_IDS = Object.keys(OCCASIONS) as [Occasion, ...Occasion[]]

/** Entro quando serve il regalo. Decide quali tempi di consegna sono ammessi. */
export const DEADLINES = {
  subito: 'Oggi o domani',
  settimana: 'Entro una settimana',
  calma: 'Con calma',
} as const
export type Deadline = keyof typeof DEADLINES
export const DEADLINE_IDS = Object.keys(DEADLINES) as [Deadline, ...Deadline[]]

/** Come arriva il regalo. `digitale` = voucher o file subito disponibile. */
export const DELIVERY = {
  digitale: 'Subito, in digitale',
  rapida: '1–2 giorni',
  standard: '3–7 giorni',
  lenta: 'Oltre 7 giorni (su misura)',
} as const
export type Delivery = keyof typeof DELIVERY
export const DELIVERY_IDS = Object.keys(DELIVERY) as [Delivery, ...Delivery[]]

export const DEADLINE_ALLOWS: Record<Deadline, readonly Delivery[]> = {
  subito: ['digitale', 'rapida'],
  settimana: ['digitale', 'rapida', 'standard'],
  calma: ['digitale', 'rapida', 'standard', 'lenta'],
}

/**
 * Archetipi in forma neutra (niente "L'Esploratore" / "Il Creativo"): non
 * indoviniamo il genere di chi riceve il regalo. Gli id restano quelli di
 * catalogo e SQL.
 */
export const ARCHETYPES = {
  esploratore: { label: 'Spirito esploratore', scene: 'Su un sentiero o in una città mai vista' },
  creativo: { label: 'Mani creative', scene: 'Con le mani in pasta: cucina, colori, argilla' },
  stratega: { label: 'Mente strategica', scene: 'Con un piano, un gioco da tavolo, un podcast' },
  custode: { label: 'Cuore di casa', scene: 'A casa con le persone a cui tiene' },
  sognatore: { label: 'Testa tra le nuvole', scene: 'Tra le pagine di un libro, un film, una playlist' },
} as const
export type Archetype = keyof typeof ARCHETYPES
export const ARCHETYPE_IDS = Object.keys(ARCHETYPES) as [Archetype, ...Archetype[]]

export const CATEGORIES = {
  esperienza: 'Esperienza',
  oggetto: 'Oggetto',
  fai_da_te: 'Fai da te',
  da_gustare: 'Da gustare',
  personalizzato: 'Personalizzato',
  digitale: 'Digitale',
} as const
export type Category = keyof typeof CATEGORIES
export const CATEGORY_IDS = Object.keys(CATEGORIES) as [Category, ...Category[]]

/**
 * Cose che l'utente può escludere ("Cosa non le regaleresti mai?").
 * Sul prodotto il campo si chiama `contains`: descrive cosa il regalo È o
 * CONTIENE. Il filtro scarta i prodotti il cui `contains` interseca le
 * esclusioni dell'utente. (Lo schema precedente usava `avoid_tags` con il
 * significato opposto e scartava i regali giusti.)
 */
export const EXCLUSIONS = {
  tecnologia: 'Tecnologia',
  alcol: 'Alcol',
  vestiti: 'Vestiti e accessori',
  ingombrante: 'Oggetti ingombranti',
  kitsch: 'Gadget kitsch',
  dolci: 'Dolci',
  esperienze: 'Esperienze da prenotare',
  profumi_cosmetici: 'Profumi e cosmetici',
} as const
export type Exclusion = keyof typeof EXCLUSIONS
export const EXCLUSION_IDS = Object.keys(EXCLUSIONS) as [Exclusion, ...Exclusion[]]

/** Interessi: il ponte tra testo libero, catalogo e spiegazioni. */
export const INTERESTS = {
  cucina: 'Cucina',
  caffe_te: 'Caffè e tè',
  vino_birra: 'Vino e birra',
  viaggi: 'Viaggi',
  natura: 'Natura e montagna',
  sport: 'Sport',
  benessere: 'Benessere',
  libri: 'Libri e lettura',
  scrittura: 'Scrittura',
  musica: 'Musica',
  cinema_serie: 'Cinema e serie',
  arte: 'Arte e disegno',
  artigianato: 'Artigianato e ceramica',
  fotografia: 'Fotografia',
  giardinaggio: 'Piante e giardinaggio',
  giochi: 'Giochi da tavolo',
  videogiochi: 'Videogiochi',
  tecnologia: 'Tecnologia',
  moda: 'Moda e stile',
  casa: 'Casa e arredo',
  animali: 'Animali',
  giappone: 'Giappone',
  storia_cultura: 'Storia e cultura',
  scienza: 'Scienza e astronomia',
  famiglia: 'Famiglia e ricordi',
} as const
export type Interest = keyof typeof INTERESTS
export const INTEREST_IDS = Object.keys(INTERESTS) as [Interest, ...Interest[]]

/**
 * Parole italiane che, trovate nel testo libero, attivano un interesse.
 * Si confrontano per prefisso (radice) dopo normalizzazione, quindi
 * "cucinare", "cucina", "cuoca" → cucin*. Copre il caso senza LLM.
 * Una radice che finisce con `$` vale solo come parola intera
 * ("vini$" non deve scattare dentro "vinili", "volo$" dentro "volontariato").
 */
export const INTEREST_STEMS: Record<Interest, readonly string[]> = {
  cucina: ['cucin', 'cuoc', 'ricett', 'chef', 'pasta fresca', 'impast', 'forno', 'pane', 'pizz', 'sushi', 'ramen'],
  caffe_te: ['caff', 'espresso', 'moka', 'tè', 'te verde', 'tisan', 'matcha'],
  vino_birra: ['vino$', 'vini$', 'birr', 'sommelier', 'cantin', 'enoteca', 'gin', 'cocktail'],
  viaggi: ['viagg', 'vacanz', 'zaino', 'volo$', 'voli$', 'weekend', 'città', 'citta'],
  natura: ['montagn', 'trekking', 'escursion', 'sentier', 'bosco', 'campeggi', 'mare', 'lago', 'natura'],
  sport: ['corsa', 'corre$', 'correre', 'palestr', 'yoga', 'bici', 'calcio', 'tennis', 'padel', 'nuot', 'arrampic', 'sci', 'maraton', 'sport'],
  benessere: ['relax', 'spa', 'massagg', 'meditaz', 'medita$', 'meditare', 'stress', 'dormir', 'sonno', 'benesser'],
  libri: ['libr', 'legge', 'lettur', 'romanz', 'saggi', 'kindle', 'poesi', 'fumett', 'manga'],
  scrittura: ['scriv', 'scrittur', 'diario', 'taccuin', 'penna', 'stilograf', 'calligraf', 'lettere'],
  musica: ['music', 'concert', 'vinil', 'chitarr', 'pianofort', 'cantar', 'canzon', 'playlist', 'band$', 'disco$', 'dischi'],
  cinema_serie: ['film', 'cinema', 'serie', 'netflix', 'regist', 'attor', 'popcorn'],
  arte: ['arte$', 'artist', 'disegn', 'dipin', 'acquerell', 'pittur', 'mostr', 'museo', 'musei', 'illustr'],
  artigianato: ['ceramic', 'argill', 'tornio', 'kintsugi', 'maglia', 'uncinett', 'cucit', 'legno', 'artigian', 'fai da te', 'candel'],
  fotografia: ['fotograf', 'foto', 'macchina fotografica', 'reflex', 'pellicol', 'analogic', 'polaroid'],
  giardinaggio: ['piant', 'giardin', 'orto', 'fiori', 'bonsai', 'balcon', 'succulent'],
  giochi: ['gioco da tavolo', 'giochi da tavolo', 'scacchi', 'puzzle', 'carte$', 'escape', 'enigm', 'dungeons', 'd&d'],
  videogiochi: ['videogioc', 'playstation', 'xbox', 'nintendo', 'switch', 'gamer', 'gaming', 'console'],
  tecnologia: ['tecnolog', 'gadget', 'smartphone', 'computer', 'cuffie', 'smartwatch', 'domotica'],
  moda: ['moda', 'vestit', 'stile', 'borse', 'scarpe', 'gioiell', 'orecchin', 'outfit'],
  casa: ['casa nuova', 'arred', 'trasloc', 'cucina nuova', 'design', 'candele profumate'],
  animali: ['cane$', 'cani$', 'gatt', 'animal', 'cucciol', 'cavall'],
  giappone: ['giappon', 'tokyo', 'kyoto', 'anime', 'kintsugi', 'sushi', 'ramen', 'matcha', 'manga'],
  storia_cultura: ['stori', 'archeolog', 'cultur', 'filosof', 'arte antica', 'castell'],
  scienza: ['scienz', 'stelle', 'astronom', 'pianet', 'telescop', 'fisica', 'chimic', 'natura e scienza'],
  famiglia: ['nipot', 'figli', 'famigli', 'ricord', 'foto di famiglia', 'album', 'matrimon', 'bambin'],
}

/** Il rischio come lo vede l'utente: 1 = sicuro, 5 = sorprendente. */
export const RISK_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Vai sul sicuro',
  2: 'Quasi sicuro',
  3: 'Un po’ e un po’',
  4: 'Voglio sorprendere',
  5: 'Voglio stupire davvero',
}

/** Fasce di budget mostrate in pagina. `max: null` = oltre. */
export const BUDGET_BANDS = [
  { id: 'b20', label: 'Fino a 20 €', min: 0, max: 20 },
  { id: 'b50', label: '20–50 €', min: 20, max: 50 },
  { id: 'b100', label: '50–100 €', min: 50, max: 100 },
  { id: 'b250', label: '100–250 €', min: 100, max: 250 },
  { id: 'b250plus', label: 'Oltre 250 €', min: 250, max: 2000 },
] as const

/** Fascia proposta in automatico per relazione (l'utente può cambiarla). */
export const DEFAULT_BUDGET_BY_RELATION: Record<Relation, (typeof BUDGET_BANDS)[number]['id']> = {
  partner: 'b100',
  amico: 'b50',
  genitore: 'b100',
  fratello: 'b50',
  figlio: 'b50',
  nonno: 'b50',
  collega: 'b20',
  altro: 'b50',
}
