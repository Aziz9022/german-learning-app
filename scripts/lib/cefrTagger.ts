import type { CefrCounts, CefrLevel, CollectionId, VocabType } from '../../src/types/content.ts';

const A1_CORE_VERBS = new Set([
  'arbeiten', 'bleiben', 'brauchen', 'denken', 'essen', 'fahren', 'finden', 'fragen',
  'geben', 'gehen', 'haben', 'heißen', 'helfen', 'hören', 'kaufen', 'kennen',
  'kommen', 'können', 'lachen', 'laufen', 'leben', 'lernen', 'lesen', 'lieben',
  'liegen', 'machen', 'mögen', 'müssen', 'nehmen', 'öffnen', 'reden', 'reisen',
  'sagen', 'schlafen', 'schreiben', 'schwimmen', 'sehen', 'sein', 'singen', 'sitzen',
  'sollen', 'spielen', 'sprechen', 'stehen', 'suchen', 'trinken', 'tun', 'verstehen',
  'warten', 'werden', 'wissen', 'wohnen', 'wollen', 'zahlen', 'zeigen',
]);

const A1_CORE_ADJECTIVES = new Set([
  'alt', 'arm', 'billig', 'blau', 'braun', 'breit', 'böse', 'dick', 'dunkel', 'dünn',
  'einfach', 'falsch', 'faul', 'frei', 'frisch', 'fröhlich', 'früh', 'gelb', 'gesund',
  'groß', 'grün', 'gut', 'hart', 'heiß', 'hell', 'hoch', 'hungrig', 'interessant',
  'jung', 'kalt', 'klein', 'klug', 'krank', 'kurz', 'lang', 'langsam', 'laut', 'leicht',
  'leise', 'lieb', 'lustig', 'müde', 'nah', 'neu', 'offen', 'reich', 'richtig', 'rot',
  'ruhig', 'rund', 'sauer', 'sauber', 'scharf', 'schlecht', 'schmal', 'schmutzig',
  'schnell', 'schön', 'schwach', 'schwarz', 'schwer', 'spät', 'stark', 'süß', 'teuer',
  'tief', 'traurig', 'trocken', 'voll', 'warm', 'weich', 'weiß', 'weit', 'wichtig', 'wild',
]);

const INSEPARABLE_PREFIXES = ['be', 'emp', 'ent', 'er', 'ge', 'miss', 'ver', 'zer'];
const ADVANCED_SUFFIXES = [
  'barkeit', 'lichkeit', 'igkeit', 'schaft', 'ung', 'tät', 'tion', 'ismus',
  'wissenschaft', 'verantwortung', 'entwicklung', 'gesellschaft', 'wirtschaft',
  'würdig', 'mäßig', 'trächtig', 'pflichtig',
];

export function emptyCefrCounts(): CefrCounts {
  return { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0 };
}

export function estimateVocabCefr(
  german: string,
  type: VocabType,
  category: string,
): CefrLevel {
  const lower = german.toLowerCase().trim();
  const len = lower.length;

  if (category === 'Visual Topics') {
    return len <= 10 ? 'A1' : 'A2';
  }

  if (category === 'People' || category === 'Places') {
    return len <= 9 ? 'A1' : 'A2';
  }

  if (type === 'verb') {
    if (A1_CORE_VERBS.has(lower)) return 'A1';
    if (len <= 8 && !INSEPARABLE_PREFIXES.some((p) => lower.startsWith(p))) {
      return 'A2';
    }
    if (len >= 13 || lower.startsWith('ver') || lower.startsWith('ent') || lower.startsWith('über')) {
      return len >= 14 ? 'B2' : 'B1';
    }
    return 'B1';
  }

  if (type === 'adjective') {
    if (A1_CORE_ADJECTIVES.has(lower)) return 'A1';
    if (len <= 7) return 'A2';
    if (
      len >= 15 ||
      lower.endsWith('würdig') ||
      lower.endsWith('trächtig') ||
      lower.endsWith('pflichtig')
    ) {
      return 'C1';
    }
    if (
      len >= 11 ||
      lower.endsWith('bar') ||
      lower.endsWith('haft') ||
      lower.endsWith('los') ||
      lower.endsWith('lich')
    ) {
      return 'B2';
    }
    return 'B1';
  }

  if (type === 'compound') {
    if (len <= 10) return 'A2';
    if (len >= 17 || ADVANCED_SUFFIXES.some((s) => lower.endsWith(s))) {
      return len >= 18 ? 'C1' : 'B2';
    }
    return len >= 13 ? 'B2' : 'B1';
  }

  // Nouns (Things, etc.)
  if (len <= 6) return 'A1';
  if (len <= 9) return 'A2';
  if (len >= 15 || ADVANCED_SUFFIXES.some((s) => lower.endsWith(s))) {
    return 'B2';
  }
  return 'B1';
}

export function estimateLessonCefr(
  collection: CollectionId,
  section: string,
  title: string,
  order: number,
): CefrLevel {
  const combined = `${section} ${title}`.toLowerCase();

  if (collection === 'note6') {
    if (
      combined.includes('wissenschaft') ||
      combined.includes('wirtschaft') ||
      combined.includes('medizin') ||
      combined.includes('politik') ||
      combined.includes('recht')
    ) {
      return 'B1';
    }
    return order % 2 === 0 ? 'A1' : 'A2';
  }

  if (collection === 'notes1') {
    const chMatch = title.match(/chapter\s+(\d+)/i);
    if (chMatch) {
      const ch = Number(chMatch[1]);
      if (ch <= 12) return 'A1';
      if (ch <= 28) return 'A2';
      return 'B1';
    }
    return 'B1';
  }

  if (collection === 'notes3') {
    if (combined.includes('subjunctive') || combined.includes('passive') || combined.includes('part3')) {
      return combined.includes('subjunctive i') && !combined.includes('subjunctive ii')
        ? 'C1'
        : 'B2';
    }
    if (combined.includes('part ii') || combined.includes('reflexive') || combined.includes('infinitive')) {
      return 'B1';
    }
    if (combined.includes('final review') || combined.includes('appendix')) {
      return 'B1';
    }
    return 'A2';
  }

  if (collection === 'note4') {
    if (combined.includes('subnote1')) return 'A1';
    if (combined.includes('subnote2') || combined.includes('subnote5')) return 'A2';
    if (combined.includes('subnote3')) return 'B1';
    if (combined.includes('subjunctive') || combined.includes('subnote4')) return 'B2';
    return 'A2';
  }

  if (collection === 'note5') {
    if (combined.includes('konjunktiv') || combined.includes('passiv') || combined.includes('wortbildung')) {
      return 'B2';
    }
    if (combined.includes('vergangenheit') || combined.includes('futur') || combined.includes('satzverbindungen')) {
      return 'B1';
    }
    if (combined.includes('register') || combined.includes('lösungen') || combined.includes('verben mit festen')) {
      return 'B1';
    }
    return 'A2';
  }

  return 'C1';
}
