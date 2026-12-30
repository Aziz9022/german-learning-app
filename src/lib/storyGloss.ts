import type { VocabItem } from '../types/content';

export interface StoryToken {
  id: string;
  displayText: string;
  cleanWord: string;
  lowerWord: string;
  hasLetters: boolean;
}

export interface ResolvedWordGloss {
  gloss: string | null;
  inlineGloss: string | null;
  vocabMatch: VocabItem | null;
}

/**
 * High-frequency function words, numbers, time nouns, prepositions, and core
 * conjugated verbs checked BEFORE vocab.json so short words like "an", "mit",
 * "nach", "geht", or "Uhr" never collide with multi-word idioms or Rektion phrases.
 */
const PRIORITY_CORE_GLOSSES: Record<string, string> = {
  // Articles & determiners
  der: 'the',
  die: 'the',
  das: 'the',
  den: 'the',
  dem: 'the',
  des: 'of the',
  ein: 'a',
  eine: 'a',
  einen: 'a',
  einem: 'a',
  einer: 'a',
  eines: 'of a',
  kein: 'no',
  keine: 'no',
  keinen: 'no',
  keinem: 'no',
  keiner: 'no',
  mein: 'my',
  meine: 'my',
  meinen: 'my',
  meinem: 'my',
  meiner: 'my',
  dein: 'your',
  deine: 'your',
  deinen: 'your',
  deiner: 'your',
  sein: 'his / be',
  seine: 'his',
  seinen: 'his',
  seiner: 'his',
  seinem: 'his',
  ihr: 'her / their',
  ihre: 'her / their',
  ihren: 'her / their',
  ihrem: 'her / their',
  ihrer: 'her / their',
  unser: 'our',
  unsere: 'our',
  unserer: 'our',
  unserem: 'our',
  dieser: 'this',
  diese: 'this',
  dieses: 'this',
  diesen: 'this',
  diesem: 'this',
  jeder: 'every',
  jede: 'every',
  jedes: 'every',
  jeden: 'every',
  jedem: 'every',
  alle: 'all',
  alles: 'everything',
  viele: 'many',
  viel: 'much',
  mehr: 'more',
  einige: 'some',
  mehrere: 'several',
  beide: 'both',
  selbst: 'self',

  // Pronouns & question words
  ich: 'I',
  du: 'you',
  er: 'he',
  sie: 'she / they',
  es: 'it',
  wir: 'we',
  man: 'one',
  mir: 'me',
  mich: 'me',
  dir: 'you',
  dich: 'you',
  ihm: 'him',
  ihn: 'him',
  uns: 'us',
  euch: 'you (pl.)',
  ihnen: 'them / you',
  sich: 'oneself',
  wer: 'who',
  was: 'what',
  wen: 'whom',
  wem: 'to whom',
  welcher: 'which',
  welche: 'which',
  welches: 'which',

  // Prepositions
  in: 'in',
  im: 'in the',
  ins: 'into',
  an: 'at / on',
  am: 'at the',
  ans: 'to the',
  auf: 'on',
  aufs: 'onto',
  aus: 'from / out',
  bei: 'at / near',
  beim: 'at the',
  mit: 'with',
  nach: 'to / after',
  seit: 'since',
  von: 'from / of',
  vom: 'from the',
  zu: 'to / too',
  zum: 'to the',
  zur: 'to the',
  für: 'for',
  fürs: 'for the',
  ohne: 'without',
  gegen: 'against',
  durch: 'through',
  um: 'at / around',
  über: 'about / over',
  unter: 'under',
  vor: 'before',
  hinter: 'behind',
  neben: 'next to',
  zwischen: 'between',
  während: 'during',
  wegen: 'because of',
  trotz: 'despite',
  statt: 'instead of',
  anstelle: 'instead of',

  // Numbers & time
  eins: 'one',
  zwei: 'two',
  drei: 'three',
  vier: 'four',
  fünf: 'five',
  sechs: 'six',
  sieben: 'seven',
  acht: 'eight',
  neun: 'nine',
  zehn: 'ten',
  elf: 'eleven',
  zwölf: 'twelve',
  dreizehn: 'thirteen',
  vierzehn: 'fourteen',
  fünfzehn: 'fifteen',
  zwanzig: 'twenty',
  dreißig: 'thirty',
  vierzig: 'forty',
  fünfzig: 'fifty',
  sechzig: 'sixty',
  siebzig: 'seventy',
  achtzig: 'eighty',
  neunzig: 'ninety',
  hundert: 'hundred',
  tausend: 'thousand',
  erste: 'first',
  zweite: 'second',
  dritte: 'third',
  uhr: "o'clock",
  minuten: 'minutes',
  minute: 'minute',
  stunde: 'hour',
  stunden: 'hours',
  tag: 'day',
  tage: 'days',
  woche: 'week',
  monat: 'month',
  jahr: 'year',
  jahre: 'years',
  heute: 'today',
  morgen: 'tomorrow',
  gestern: 'yesterday',
  jetzt: 'now',
  nun: 'now',
  sofort: 'right away',
  bald: 'soon',
  später: 'later',
  früh: 'early',
  spät: 'late',

  // Connectors, adverbs & particles
  und: 'and',
  oder: 'or',
  aber: 'but',
  doch: 'however',
  sondern: 'but rather',
  denn: 'because',
  weil: 'because',
  da: 'since / there',
  dass: 'that',
  ob: 'whether',
  wenn: 'when / if',
  als: 'when / as',
  wie: 'how / like',
  wo: 'where',
  wann: 'when',
  warum: 'why',
  weshalb: 'why',
  obwohl: 'although',
  obgleich: 'although',
  sofern: 'provided',
  sobald: 'as soon as',
  solange: 'as long as',
  bevor: 'before',
  nachdem: 'after',
  damit: 'so that',
  sodass: 'so that',
  indem: 'by doing',
  deshalb: 'therefore',
  darum: 'therefore',
  deswegen: 'therefore',
  daher: 'hence',
  folglich: 'consequently',
  infolgedessen: 'consequently',
  dennoch: 'nevertheless',
  trotzdem: 'nevertheless',
  jedoch: 'however',
  allerdings: 'however',
  hingegen: 'by contrast',
  dagegen: 'by contrast',
  indessen: 'meanwhile',
  gleichwohl: 'even so',
  außerdem: 'besides',
  zudem: 'moreover',
  ferner: 'furthermore',
  schließlich: 'finally',
  zwar: 'indeed',
  erst: 'first / only',
  zuerst: 'first',
  danach: 'afterward',
  dann: 'then',
  dabei: 'thereby',
  dazu: 'with that',
  darauf: 'on it',
  daran: 'at it',
  darin: 'therein',
  damals: 'back then',
  plötzlich: 'suddenly',
  schon: 'already',
  noch: 'still / yet',
  immer: 'always',
  nie: 'never',
  niemals: 'never',
  oft: 'often',
  manchmal: 'sometimes',
  selten: 'rarely',
  nicht: 'not',
  nichts: 'nothing',
  niemand: 'nobody',
  jemand: 'someone',
  etwas: 'a bit / some',
  bisschen: 'little bit',
  sehr: 'very',
  ganz: 'quite',
  auch: 'also',
  nur: 'only',
  bloß: 'merely',
  eben: 'just',
  halt: 'simply',
  wohl: 'probably',
  ja: 'yes / indeed',
  nein: 'no',
  mal: 'just / once',
  hier: 'here',
  dort: 'there',
  vielleicht: 'perhaps',
  wahrscheinlich: 'probably',
  natürlich: 'of course',
  wirklich: 'really',
  eigentlich: 'actually',
  besonders: 'especially',
  gerade: 'right now',
  fast: 'almost',
  etwa: 'about',
  kaum: 'hardly',
  sogar: 'even',
  bereits: 'already',
  inzwischen: 'meanwhile',
  wieder: 'again',
  zusammen: 'together',
  gemeinsam: 'together',
  bitte: 'please',
  danke: 'thanks',
  hallo: 'hello',
  tschüss: 'bye',
  guten: 'good',
  gute: 'good',
  gutes: 'good',
  gut: 'good / well',
  super: 'great',

  // Common verbs & conjugated forms
  bin: 'am',
  bist: 'are',
  ist: 'is',
  sind: 'are',
  seid: 'are',
  war: 'was',
  warst: 'were',
  waren: 'were',
  wäre: 'would be',
  sei: 'be',
  habe: 'have',
  hast: 'have',
  hat: 'has',
  haben: 'have',
  habt: 'have',
  hatte: 'had',
  hatten: 'had',
  hätte: 'would have',
  wird: 'becomes',
  werden: 'become',
  wurde: 'became',
  wurden: 'became',
  würde: 'would',
  kann: 'can',
  kannst: 'can',
  können: 'can',
  konnte: 'could',
  konnten: 'could',
  könnte: 'could',
  muss: 'must',
  musst: 'must',
  müssen: 'must',
  musste: 'had to',
  müsste: 'should',
  will: 'want',
  willst: 'want',
  wollen: 'want',
  wollte: 'wanted',
  möchte: 'would like',
  möchtest: 'would like',
  möchten: 'would like',
  soll: 'should',
  sollen: 'should',
  sollte: 'ought to',
  darf: 'may',
  dürfen: 'may',
  dürfte: 'might',
  geht: 'goes / doing',
  gehe: 'go',
  gehen: 'go',
  ging: 'went',
  kommt: 'comes',
  komme: 'come',
  kommen: 'come',
  kam: 'came',
  macht: 'makes / costs',
  machen: 'make / do',
  sagt: 'says',
  sage: 'say',
  sagen: 'say',
  sagte: 'said',
  fragt: 'asks',
  frage: 'ask',
  fragen: 'ask',
  fragte: 'asked',
  gibt: 'gives',
  geben: 'give',
  gab: 'gave',
  nimmt: 'takes',
  nehmen: 'take',
  nahm: 'took',
  sieht: 'sees',
  sehen: 'see',
  sah: 'saw',
  steht: 'stands',
  stehen: 'stand',
  stand: 'stood',
  bleibt: 'stays',
  bleiben: 'stay',
  blieb: 'stayed',
  liegt: 'lies',
  liegen: 'lie',
  lag: 'lay',
  weiß: 'knows',
  wissen: 'know',
  wusste: 'knew',
  lässt: 'lets',
  lassen: 'leave / let',
  ließ: 'let',
  braucht: 'needs',
  brauchen: 'need',
  findet: 'finds',
  finden: 'find',
  fand: 'found',
  glaubt: 'believes',
  glauben: 'believe',
  denkt: 'thinks',
  denken: 'think',
  dachte: 'thought',
  zeigt: 'shows',
  zeigen: 'show',
  zeigte: 'showed',
  hilft: 'helps',
  helfen: 'help',
  half: 'helped',
  riecht: 'smells',
  öffnet: 'opens',
  schüttelt: 'shakes',
  heiße: 'am called',
  heißt: 'is called',
  wohne: 'live',
  wohnt: 'lives',
  arbeitest: 'work',
  arbeitet: 'works',
  suche: 'look for',
  sucht: 'looks for',
  gehst: 'go',
  geh: 'go',
  schaut: 'looks',
  bezahlt: 'pays',
  kostet: 'costs',
  zahlst: 'pay',
  zahle: 'pay',
  stimmt: 'is right',
  komme_spät: 'arrive',
  schmeckt: 'tastes',
  probiert: 'tries',

  // Common story nouns, foods & adjectives missing from notes2 or inflected
  brot: 'bread',
  käsebrötchen: 'cheese roll',
  milch: 'milk',
  wasser: 'water',
  tee: 'tea',
  frau: 'Ms. / woman',
  herr: 'Mr. / gentleman',
  junge: 'young',
  jungen: 'young',
  ecke: 'corner',
  tür: 'door',
  luft: 'air',
  straße: 'street',
  vielen: 'many',
  dank: 'thanks',
  willkommen: 'welcome',
  viertel: 'quarter / hood',
  zentrum: 'center',
  kasse: 'register',
  rest: 'rest',
  euro: 'euro',
  taschen: 'bags',
  regen: 'rain',
  station: 'station',
  problem: 'problem',
  lächeln: 'smile',
  müde: 'tired',
  frisch: 'fresh',
  frischem: 'fresh',
  frischen: 'fresh',
  frisches: 'fresh',
  frische: 'fresh',
  frischer: 'fresh',
  warmem: 'warm',
  warmen: 'warm',
  kleine: 'small',
  kleinen: 'small',
  großen: 'large',
  nassen: 'wet',
  leichten: 'light',
  freundlich: 'friendly',
  langsam: 'slowly',
  langesames: 'slow',
  langsames: 'slow',
  englisch: 'English',
  deutsch: 'German',
  einfach: 'simple',
  schnell: 'quickly',
  sicher: 'sure / safe',
  fertig: 'ready',
};

const TRIM_PUNCTUATION_RE =
  /^[„“”"'‚‘`([{<«»—–-]+|[„“”"'‚‘`)\]}>«».,!?;:—–-]+$/g;

export function cleanWordToken(rawToken: string): string {
  return rawToken.replace(TRIM_PUNCTUATION_RE, '');
}

export function tokenizeSentenceForInterlinear(sentence: string): StoryToken[] {
  const parts = sentence.trim().split(/\s+/).filter(Boolean);
  return parts.map((displayText, idx) => {
    const cleanWord = cleanWordToken(displayText);
    const hasLetters = /[A-Za-zÄÖÜäöüß0-9]/.test(cleanWord);
    return {
      id: `tok-${idx}-${cleanWord || displayText}`,
      displayText,
      cleanWord,
      lowerWord: cleanWord.toLowerCase(),
      hasLetters,
    };
  });
}

function isEchoedGermanGloss(english: string, germanLower: string, stemLower?: string): boolean {
  const e = english.trim().toLowerCase();
  if (!e) return true;
  if (e === germanLower) return true;
  if (stemLower && e === stemLower) return true;
  return false;
}

export function buildVocabGlossIndex(vocab: VocabItem[]): Map<string, VocabItem> {
  const map = new Map<string, VocabItem>();
  for (const item of vocab) {
    const rawGerman = item.german.trim().toLowerCase();
    if (!rawGerman) continue;
    // Skip multi-word phrases/preposition collocations from single-word lookup so short tokens like "an"/"mit" never collide
    if (item.type === 'phrase' || rawGerman.includes(' ')) {
      continue;
    }

    const stripped = rawGerman.replace(/^(der|die|das|ein|eine)\s+/i, '');
    if (!stripped || stripped.includes(' ')) continue;

    // Never index entries whose English field merely echoes the German word (e.g. "Fresh" -> "frisch")
    if (isEchoedGermanGloss(item.english, stripped)) continue;

    if (!map.has(stripped)) {
      map.set(stripped, item);
    }
  }
  return map;
}

/**
 * Cap inline glosses to short 1-2 word meanings so interlinear columns stay compact.
 */
export function compactInlineGloss(gloss: string): string {
  const noParens = gloss.replace(/\s*\([^)]*\)/g, '').trim();
  const primary = noParens.split(/[;/,]/)[0]?.trim() || noParens || gloss;
  const words = primary.split(/\s+/).filter(Boolean);
  if (words.length <= 2) {
    return words.join(' ');
  }
  return words.slice(0, 2).join(' ');
}

function findStemMatch(
  lower: string,
  vocabIndex: Map<string, VocabItem>,
): VocabItem | null {
  // Disable stem/substring matching for short words (<= 4 chars) to avoid false matches
  if (lower.length <= 4) return null;

  const candidates: string[] = [];
  const suffixes = ['ern', 'ten', 'tet', 'en', 'em', 'es', 'er', 'te', 'st', 'e', 'n', 's', 't'];
  for (const suf of suffixes) {
    if (lower.length - suf.length >= 4 && lower.endsWith(suf)) {
      const stem = lower.slice(0, -suf.length);
      candidates.push(stem, `${stem}en`, `${stem}n`);
    }
  }

  for (const c of candidates) {
    const hit = vocabIndex.get(c);
    if (hit && !isEchoedGermanGloss(hit.english, lower, c)) {
      return hit;
    }
  }
  return null;
}

export function resolveWordGloss(
  cleanWord: string,
  storyGlosses: Record<string, string> | undefined,
  vocabIndex: Map<string, VocabItem>,
): ResolvedWordGloss {
  const lower = cleanWord.trim().toLowerCase();
  if (!lower) return { gloss: null, inlineGloss: null, vocabMatch: null };

  const vocabMatch = vocabIndex.get(lower) ?? findStemMatch(lower, vocabIndex);

  // 1. Story-level / AI-contextual glosses take highest priority
  if (storyGlosses) {
    const storyHit = storyGlosses[lower];
    if (storyHit && !isEchoedGermanGloss(storyHit, lower)) {
      return {
        gloss: storyHit,
        inlineGloss: compactInlineGloss(storyHit),
        vocabMatch,
      };
    }
  }

  // 2. Priority exact-match table of core high-frequency German words
  const coreHit = PRIORITY_CORE_GLOSSES[lower];
  if (coreHit && !isEchoedGermanGloss(coreHit, lower)) {
    return {
      gloss: coreHit,
      inlineGloss: compactInlineGloss(coreHit),
      vocabMatch,
    };
  }

  // 3. Offline exact / safe-stem match from vocab.json
  if (vocabMatch && !isEchoedGermanGloss(vocabMatch.english, lower, vocabMatch.german.toLowerCase())) {
    const cleanFull = vocabMatch.english.split(/[;]/)[0]?.trim() || vocabMatch.english;
    return {
      gloss: cleanFull,
      inlineGloss: compactInlineGloss(cleanFull),
      vocabMatch,
    };
  }

  return { gloss: null, inlineGloss: null, vocabMatch: null };
}
