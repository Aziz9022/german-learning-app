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
  vocabMatch: VocabItem | null;
}

const CORE_FUNCTION_GLOSSES: Record<string, string> = {
  // Articles & determiners
  der: 'the (m./pl.)',
  die: 'the (f./pl.)',
  das: 'the (n.)',
  den: 'the (acc./dat.)',
  dem: 'the (dat.)',
  des: 'of the (gen.)',
  ein: 'a / an',
  eine: 'a / an',
  einen: 'a / an (acc.)',
  einem: 'a / an (dat.)',
  einer: 'a / an (dat./gen.)',
  eines: 'of a (gen.)',
  kein: 'no / not a',
  keine: 'no / not a',
  keinen: 'no (acc.)',
  keinem: 'no (dat.)',
  keiner: 'no (dat./gen.)',
  mein: 'my',
  meine: 'my',
  meinen: 'my',
  meinem: 'my',
  meiner: 'my',
  dein: 'your',
  deine: 'your',
  deinen: 'your',
  sein: 'his / to be',
  seine: 'his / its',
  seinen: 'his',
  seiner: 'his',
  ihr: 'her / their / you (pl.)',
  ihre: 'her / their / your',
  ihren: 'her / their / your',
  ihrem: 'her / their / your',
  ihrer: 'her / their / your',
  unser: 'our',
  unsere: 'our',
  unserer: 'our',
  dieser: 'this',
  diese: 'this / these',
  dieses: 'this',
  diesen: 'this / these',
  diesem: 'this',
  jeder: 'every / each',
  jede: 'every / each',
  jedes: 'every / each',
  jeden: 'every / each',
  jedem: 'every / each',
  alle: 'all',
  alles: 'everything',
  viele: 'many',
  viel: 'much / a lot',
  einige: 'some / several',
  mehrere: 'several',
  beide: 'both',
  selbst: 'self / even',
  // Pronouns
  ich: 'I',
  du: 'you',
  er: 'he',
  sie: 'she / they',
  es: 'it',
  wir: 'we',
  man: 'one / people',
  mir: 'to me',
  mich: 'me',
  dir: 'to you',
  dich: 'you',
  ihm: 'to him',
  ihn: 'him',
  uns: 'us',
  euch: 'you (pl.)',
  ihnen: 'to them / you',
  sich: 'oneself',
  wer: 'who',
  was: 'what',
  wen: 'whom',
  wem: 'to whom',
  welcher: 'which',
  welche: 'which',
  welches: 'which',
  // Prepositions
  in: 'in / into',
  im: 'in the',
  ins: 'into the',
  an: 'at / on',
  am: 'at the / on the',
  ans: 'to the',
  auf: 'on / onto',
  aus: 'from / out of',
  bei: 'at / near',
  beim: 'at the / while',
  mit: 'with',
  nach: 'after / to',
  seit: 'since / for',
  von: 'from / by / of',
  vom: 'from the',
  zu: 'to / too',
  zum: 'to the',
  zur: 'to the',
  für: 'for',
  fürs: 'for the',
  ohne: 'without',
  gegen: 'against',
  durch: 'through',
  um: 'around / at',
  über: 'about / over',
  unter: 'under / among',
  vor: 'before / in front of',
  hinter: 'behind',
  neben: 'next to',
  zwischen: 'between',
  während: 'during / while',
  wegen: 'because of',
  trotz: 'despite',
  statt: 'instead of',
  anstelle: 'in place of',
  // Conjunctions & connectors
  und: 'and',
  oder: 'or',
  aber: 'but',
  doch: 'however / after all',
  sondern: 'but rather',
  denn: 'because / then',
  weil: 'because',
  da: 'since / there',
  dass: 'that',
  ob: 'whether',
  wenn: 'when / if',
  als: 'when / as / than',
  wie: 'how / like',
  wo: 'where',
  wann: 'when',
  warum: 'why',
  weshalb: 'why',
  obwohl: 'although',
  obgleich: 'although',
  sofern: 'provided that',
  sobald: 'as soon as',
  solange: 'as long as',
  bevor: 'before',
  nachdem: 'after',
  damit: 'so that / with it',
  sodass: 'so that',
  indem: 'by (doing)',
  deshalb: 'therefore',
  darum: 'that is why',
  deswegen: 'therefore',
  daher: 'hence',
  folglich: 'consequently',
  infolgedessen: 'consequently',
  dennoch: 'nevertheless',
  trotzdem: 'nevertheless',
  jedoch: 'however',
  allerdings: 'however / indeed',
  hingegen: 'by contrast',
  dagegen: 'on the other hand',
  indessen: 'meanwhile / however',
  gleichwohl: 'even so',
  außerdem: 'besides',
  zudem: 'moreover',
  ferner: 'furthermore',
  schließlich: 'finally',
  zwar: 'admittedly / indeed',
  erst: 'only / first',
  zuerst: 'first',
  danach: 'afterward',
  dann: 'then',
  dabei: 'thereby / at it',
  dazu: 'in addition / for it',
  darauf: 'on it / thereupon',
  daran: 'at/of it',
  darin: 'therein',
  damals: 'back then',
  plötzlich: 'suddenly',
  sofort: 'immediately',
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
  etwas: 'something',
  sehr: 'very',
  ganz: 'quite / whole',
  auch: 'also / too',
  nur: 'only',
  bloß: 'merely / just',
  eben: 'just / simply',
  halt: 'simply / just',
  wohl: 'presumably / well',
  ja: 'yes / indeed',
  nein: 'no',
  mal: 'once / just',
  hier: 'here',
  dort: 'there',
  jetzt: 'now',
  nun: 'now / well',
  heute: 'today',
  morgen: 'tomorrow',
  gestern: 'yesterday',
  vielleicht: 'perhaps',
  wahrscheinlich: 'probably',
  natürlich: 'naturally / of course',
  wirklich: 'really',
  eigentlich: 'actually',
  besonders: 'especially',
  gerade: 'right now / just',
  fast: 'almost',
  etwa: 'about / roughly',
  kaum: 'hardly',
  sogar: 'even',
  bereits: 'already',
  inzwischen: 'meanwhile',
  // High-frequency verbs & auxiliaries
  bin: 'am',
  bist: 'are',
  ist: 'is',
  sind: 'are',
  seid: 'are',
  war: 'was',
  warst: 'were',
  waren: 'were',
  wäre: 'would be',
  sei: 'be (subj.)',
  habe: 'have',
  hast: 'have',
  hat: 'has',
  haben: 'to have',
  habt: 'have',
  hatte: 'had',
  hatten: 'had',
  hätte: 'would have',
  wird: 'becomes / will',
  werden: 'to become / will',
  wurde: 'became / was',
  wurden: 'became / were',
  würde: 'would',
  kann: 'can',
  kannst: 'can',
  können: 'can / to be able',
  konnte: 'could',
  konnten: 'could',
  könnte: 'could',
  muss: 'must',
  musst: 'must',
  müssen: 'must / have to',
  musste: 'had to',
  müsste: 'would have to',
  will: 'want',
  willst: 'want',
  wollen: 'to want',
  wollte: 'wanted',
  möchte: 'would like',
  möchtest: 'would like',
  möchten: 'would like',
  soll: 'should',
  sollen: 'should',
  sollte: 'should / ought to',
  darf: 'may / allowed',
  dürfen: 'may',
  dürfte: 'might / likely',
  geht: 'goes',
  gehen: 'to go',
  ging: 'went',
  kommt: 'comes',
  kommen: 'to come',
  kam: 'came',
  macht: 'makes / does',
  machen: 'to make / do',
  sagt: 'says',
  sagen: 'to say',
  sagte: 'said',
  fragt: 'asks',
  fragen: 'to ask',
  fragte: 'asked',
  gibt: 'gives',
  geben: 'to give',
  gab: 'gave',
  nimmt: 'takes',
  nehmen: 'to take',
  nahm: 'took',
  sieht: 'sees',
  sehen: 'to see',
  sah: 'saw',
  steht: 'stands',
  stehen: 'to stand',
  stand: 'stood',
  bleibt: 'stays',
  bleiben: 'to stay',
  blieb: 'stayed',
  liegt: 'lies',
  liegen: 'to lie',
  lag: 'lay',
  weiß: 'knows',
  wissen: 'to know',
  wusste: 'knew',
  lässt: 'lets',
  lassen: 'to let',
  ließ: 'let',
  braucht: 'needs',
  brauchen: 'to need',
  findet: 'finds',
  finden: 'to find',
  fand: 'found',
  glaubt: 'believes',
  glauben: 'to believe',
  denkt: 'thinks',
  denken: 'to think',
  dachte: 'thought',
  zeigt: 'shows',
  zeigen: 'to show',
  zeigte: 'showed',
  hilft: 'helps',
  helfen: 'to help',
  half: 'helped',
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

export function buildVocabGlossIndex(vocab: VocabItem[]): Map<string, VocabItem> {
  const map = new Map<string, VocabItem>();
  for (const item of vocab) {
    const normalized = item.german.trim().toLowerCase();
    if (!normalized) continue;
    if (!map.has(normalized)) {
      map.set(normalized, item);
    }
    const withoutArticle = normalized.replace(/^(der|die|das|ein|eine)\s+/i, '');
    if (withoutArticle && !map.has(withoutArticle)) {
      map.set(withoutArticle, item);
    }
    const target = item.targetWord?.trim().toLowerCase();
    if (target && !map.has(target)) {
      map.set(target, item);
    }
  }
  return map;
}

function compactEnglishGloss(english: string): string {
  const firstClause = english.split(/[;/]/)[0]?.trim() ?? english;
  return firstClause.length > 26 ? `${firstClause.slice(0, 24).trimEnd()}…` : firstClause;
}

function findStemMatch(
  lower: string,
  vocabIndex: Map<string, VocabItem>,
): VocabItem | null {
  if (lower.length < 4) return null;

  const candidates: string[] = [];
  // Common German inflected noun/adj/verb endings
  const suffixes = ['en', 'ern', 'em', 'es', 'er', 'te', 'ten', 'tet', 'st', 'e', 'n', 's', 't'];
  for (const suf of suffixes) {
    if (lower.endsWith(suf) && lower.length - suf.length >= 3) {
      const stem = lower.slice(0, -suf.length);
      candidates.push(stem, `${stem}en`, `${stem}n`);
    }
  }

  for (const c of candidates) {
    const hit = vocabIndex.get(c);
    if (hit) return hit;
  }
  return null;
}

export function resolveWordGloss(
  cleanWord: string,
  storyGlosses: Record<string, string> | undefined,
  vocabIndex: Map<string, VocabItem>,
): ResolvedWordGloss {
  const lower = cleanWord.trim().toLowerCase();
  if (!lower) return { gloss: null, vocabMatch: null };

  const exactVocab = vocabIndex.get(lower) ?? findStemMatch(lower, vocabIndex);

  if (storyGlosses) {
    const storyHit = storyGlosses[lower];
    if (storyHit) {
      return { gloss: storyHit, vocabMatch: exactVocab };
    }
  }

  if (exactVocab) {
    return {
      gloss: compactEnglishGloss(exactVocab.english),
      vocabMatch: exactVocab,
    };
  }

  const funcHit = CORE_FUNCTION_GLOSSES[lower];
  if (funcHit) {
    return { gloss: funcHit, vocabMatch: null };
  }

  return { gloss: null, vocabMatch: null };
}
