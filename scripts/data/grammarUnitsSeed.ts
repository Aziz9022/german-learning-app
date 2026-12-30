import type { GrammarUnit } from '../../src/types/content.ts';

export const GRAMMAR_UNITS_SEED: GrammarUnit[] = [
  // ===================== A1 (4 Units) =====================
  {
    id: 'gu-a1-articles-gender',
    cefr: 'A1',
    order: 1,
    title: 'Nouns, Grammatical Gender & Definite/Indefinite Articles',
    summary: 'Master der / die / das, noun capitalization, and ein / eine in the nominative case.',
    ruleExplanation:
      'Every German noun is capitalized and carries one of three grammatical genders: masculine (der), feminine (die), or neuter (das). All plural nouns take die regardless of singular gender. Indefinite articles are ein (masculine/neuter) and eine (feminine).',
    formulaRows: [
      { label: 'Masculine', pattern: 'der / ein', example: 'der Mann · ein Tisch', note: 'Days, months, -er/-ig' },
      { label: 'Feminine', pattern: 'die / eine', example: 'die Frau · eine Lampe', note: '-ung, -heit, -keit, -tion, -e' },
      { label: 'Neuter', pattern: 'das / ein', example: 'das Kind · ein Haus', note: '-chen, -lein, Ge-, infinitives' },
      { label: 'Plural', pattern: 'die / (keine)', example: 'die Häuser · keine Bücher', note: 'Always die in nominative' },
    ],
    examples: [
      { de: 'Der Kaffee ist noch heiß.', en: 'The coffee is still hot.', highlight: 'Der Kaffee' },
      { de: 'Eine Katze schläft auf dem Sofa.', en: 'A cat is sleeping on the sofa.', highlight: 'Eine Katze' },
      { de: 'Das Mädchen liest ein Buch.', en: 'The girl is reading a book.', highlight: 'Das Mädchen' },
    ],
    keyVocabulary: [
      { word: 'Mann', gloss: 'man', article: 'der' },
      { word: 'Frau', gloss: 'woman', article: 'die' },
      { word: 'Haus', gloss: 'house', article: 'das' },
      { word: 'Zeitung', gloss: 'newspaper', article: 'die' },
    ],
    quickChecks: [
      {
        id: 'gu-a1-art-q1',
        prompt: 'Which article belongs to "Mädchen" (ending in -chen)?',
        options: ['der', 'die', 'das'],
        answer: 'das',
        explanation: 'Diminutives ending in -chen and -lein are always neuter (das Mädchen).',
      },
      {
        id: 'gu-a1-art-q2',
        prompt: 'Choose the correct indefinite article: "Das ist ___ Zeitung."',
        options: ['ein', 'eine', 'einen'],
        answer: 'eine',
        explanation: 'Nouns ending in -ung are feminine (die Zeitung), so nominative indefinite is "eine".',
      },
    ],
    referenceLessonIds: [
      'note5-1-artikel-articles-oder-der-mann-das-kind-die-frau',
      'note5-2-substantive-nouns-oder-was-ist-das',
      'notes1-chapter-1',
    ],
  },
  {
    id: 'gu-a1-present-tense',
    cefr: 'A1',
    order: 2,
    title: 'Present Tense Conjugation (Präsens) & sein / haben',
    summary: 'Conjugate regular verbs with -e, -st, -t, -en and master irregular haben & sein.',
    ruleExplanation:
      'Drop -en/-n from the infinitive to find the stem (lern- from lernen) and attach personal endings. The core verbs sein (to be) and haben (to have) are irregular in the singular.',
    formulaRows: [
      { label: 'ich', pattern: 'stem + -e', example: 'ich lerne · bin · habe' },
      { label: 'du', pattern: 'stem + -st', example: 'du lernst · bist · hast' },
      { label: 'er / sie / es', pattern: 'stem + -t', example: 'er lernt · ist · hat' },
      { label: 'wir / sie / Sie', pattern: 'stem + -en', example: 'wir lernen · sind · haben' },
      { label: 'ihr', pattern: 'stem + -t', example: 'ihr lernt · seid · habt' },
    ],
    examples: [
      { de: 'Ich wohne seit einem Jahr in Berlin.', en: 'I have lived in Berlin for one year.', highlight: 'wohne' },
      { de: 'Du hast heute viel Zeit.', en: 'You have a lot of time today.', highlight: 'hast' },
      { de: 'Wir sind pünktlich am Bahnhof.', en: 'We are at the station on time.', highlight: 'sind' },
    ],
    keyVocabulary: [
      { word: 'lernen', gloss: 'to learn' },
      { word: 'wohnen', gloss: 'to live / reside' },
      { word: 'haben', gloss: 'to have' },
      { word: 'sein', gloss: 'to be' },
    ],
    quickChecks: [
      {
        id: 'gu-a1-pres-q1',
        prompt: 'Complete: "Du ___ sehr gut Deutsch." (sprechen / stem vowel e → i)',
        options: ['sprecht', 'sprichst', 'spreche'],
        answer: 'sprichst',
        explanation: 'Strong verbs with stem vowel e change to i in du/er/sie/es: du sprichst.',
      },
      {
        id: 'gu-a1-pres-q2',
        prompt: 'Complete: "Ihr ___ heute müde." (sein)',
        options: ['sind', 'bist', 'seid'],
        answer: 'seid',
        explanation: 'The 2nd person plural (ihr) form of sein is "seid".',
      },
    ],
    referenceLessonIds: [
      'notes3-part-i-the-present-tense-unit-1-conjugation-of-verbs-in-the-present-tense',
      'notes3-part-i-the-present-tense-unit-2-the-present-tense-of-haben-sein-and-werden',
      'note5-8-praesens-und-imperativ-present-tense-and-imperative-oder-jetzt-und-sofort',
    ],
  },
  {
    id: 'gu-a1-word-order-v2',
    cefr: 'A1',
    order: 3,
    title: 'V2 Word Order, Yes/No Questions & Negation (nicht / kein)',
    summary: 'Place the conjugated verb in Position 2, invert for questions, and negate cleanly.',
    ruleExplanation:
      'In German declarative statements, the finite (conjugated) verb MUST occupy Position 2—even when a time or place adverb opens the sentence. In yes/no questions, the finite verb moves to Position 1. Negate nouns with kein/keine and verbs/adjectives/adverbs with nicht.',
    formulaRows: [
      { label: 'Statement (V2)', pattern: 'Subject / Time + Verb + ...', example: 'Heute gehe ich ins Kino.' },
      { label: 'W-Question', pattern: 'W-Word + Verb + Subject ...?', example: 'Wo wohnst du?' },
      { label: 'Yes/No Question', pattern: 'Verb + Subject + ...?', example: 'Kommst du morgen?' },
      { label: 'Negation', pattern: 'kein (nouns) vs. nicht (verbs/adj)', example: 'Ich habe keine Zeit / Ich arbeite nicht.' },
    ],
    examples: [
      { de: 'Am Montag habe ich einen Deutschkurs.', en: 'On Monday I have a German class.', highlight: 'habe' },
      { de: 'Trinkst du lieber Kaffee oder Tee?', en: 'Do you prefer to drink coffee or tea?', highlight: 'Trinkst' },
      { de: 'Ich habe leider kein Bargeld dabei.', en: 'Unfortunately I have no cash with me.', highlight: 'kein Bargeld' },
    ],
    keyVocabulary: [
      { word: 'heute', gloss: 'today' },
      { word: 'morgen', gloss: 'tomorrow' },
      { word: 'Bargeld', gloss: 'cash', article: 'das' },
      { word: 'nicht', gloss: 'not' },
    ],
    quickChecks: [
      {
        id: 'gu-a1-v2-q1',
        prompt: 'Which sentence obeys the V2 rule when starting with "Morgen"?',
        options: [
          'Morgen ich fahre nach München.',
          'Morgen fahre ich nach München.',
          'Morgen nach München ich fahre.',
        ],
        answer: 'Morgen fahre ich nach München.',
        explanation: 'Position 1 is "Morgen", so the conjugated verb "fahre" must sit in Position 2 before "ich".',
      },
      {
        id: 'gu-a1-v2-q2',
        prompt: 'How do you negate the noun phrase "Ich habe Zeit"?',
        options: ['Ich habe nicht Zeit.', 'Ich habe keine Zeit.', 'Ich habe kein Zeit.'],
        answer: 'Ich habe keine Zeit.',
        explanation: 'Nouns without a definite article are negated with kein/keine; "Zeit" is feminine → keine Zeit.',
      },
    ],
    referenceLessonIds: [
      'note5-6-wortstellung-word-order-oder-was-kommt-wann',
      'notes1-chapter-3',
      'notes1-chapter-4',
    ],
  },
  {
    id: 'gu-a1-accusative-case',
    cefr: 'A1',
    order: 4,
    title: 'The Accusative Case (Akkusativ) for Direct Objects',
    summary: 'See why only masculine singular articles change (der → den, ein → einen) in the accusative.',
    ruleExplanation:
      'The accusative case marks the direct object (who or what receives the action of verbs like haben, brauchen, suchen, kaufen, trinken). Only masculine singular articles change: der → den and ein → einen. Feminine, neuter, and plural stay identical to nominative.',
    formulaRows: [
      { label: 'Masculine (changes!)', pattern: 'den / einen / keinen', example: 'Ich trinke einen Kaffee.' },
      { label: 'Feminine', pattern: 'die / eine / keine', example: 'Ich kaufe eine Jacke.' },
      { label: 'Neuter', pattern: 'das / ein / kein', example: 'Wir suchen ein Hotel.' },
      { label: 'Plural', pattern: 'die / keine', example: 'Sie liest die Bücher.' },
    ],
    examples: [
      { de: 'Ich brauche einen neuen Laptop.', en: 'I need a new laptop.', highlight: 'einen neuen' },
      { de: 'Hast du den Schlüssel gefunden?', en: 'Did you find the key?', highlight: 'den Schlüssel' },
      { de: 'Wir bestellen eine Pizza und ein Wasser.', en: 'We are ordering a pizza and a water.', highlight: 'eine Pizza' },
    ],
    keyVocabulary: [
      { word: 'Kaffee', gloss: 'coffee', article: 'der' },
      { word: 'Schlüssel', gloss: 'key', article: 'der' },
      { word: 'Jacke', gloss: 'jacket', article: 'die' },
      { word: 'Hotel', gloss: 'hotel', article: 'das' },
    ],
    quickChecks: [
      {
        id: 'gu-a1-acc-q1',
        prompt: 'Complete: "Ich nehme ___ Apfel." (der Apfel)',
        options: ['der', 'den', 'dem'],
        answer: 'den',
        explanation: 'Nehmen takes a direct object (accusative), and masculine "der" becomes "den".',
      },
      {
        id: 'gu-a1-acc-q2',
        prompt: 'Complete: "Wir suchen ___ Zimmer." (das Zimmer)',
        options: ['einen', 'eine', 'ein'],
        answer: 'ein',
        explanation: 'Neuter articles do not change between nominative and accusative ("ein Zimmer").',
      },
    ],
    referenceLessonIds: [
      'note4-subnote3-chapter-2-sorting-out-word-gender-and-case',
      'note5-1-artikel-articles-oder-der-mann-das-kind-die-frau',
    ],
  },

  // ===================== A2 (4 Units) =====================
  {
    id: 'gu-a2-modals-separable',
    cefr: 'A2',
    order: 5,
    title: 'Modal Verbs & Separable-Prefix Verbs (Satzklammer)',
    summary: 'Form the sentence bracket with können/müssen/möchten and split prefixes like auf-, ein-, mit-.',
    ruleExplanation:
      'German uses a sentence bracket (Satzklammer): the conjugated modal verb sits in Position 2 while the main verb stays in the infinitive at the very end. Similarly, separable verbs (einkaufen, aufstehen, mitkommen) place the stem in Position 2 and send the prefix to the end.',
    formulaRows: [
      { label: 'Modal Bracket', pattern: 'Subj + Modal(V2) + ... + Infinitive(end)', example: 'Ich muss heute früh aufstehen.' },
      { label: 'Separable Verb', pattern: 'Subj + Stem(V2) + ... + Prefix(end)', example: 'Der Zug fährt um 8 Uhr ab.' },
      { label: 'Inseparable Prefixes', pattern: 'be-, emp-, ent-, er-, ge-, miss-, ver-, zer-', example: 'Ich verstehe den Text.' },
    ],
    examples: [
      { de: 'Kannst du mir heute Abend beim Umzug helfen?', en: 'Can you help me move this evening?', highlight: 'Kannst ... helfen' },
      { de: 'Ich kaufe auf dem Heimweg frisches Gemüse ein.', en: 'I am buying fresh vegetables on the way home.', highlight: 'kaufe ... ein' },
      { de: 'Wir müssen das Formular bis Freitag ausfüllen.', en: 'We must fill out the form by Friday.', highlight: 'müssen ... ausfüllen' },
    ],
    keyVocabulary: [
      { word: 'einkaufen', gloss: 'to shop (separable)' },
      { word: 'abfahren', gloss: 'to depart (separable)' },
      { word: 'verstehen', gloss: 'to understand (inseparable)' },
      { word: 'Formular', gloss: 'form', article: 'das' },
    ],
    quickChecks: [
      {
        id: 'gu-a2-mod-q1',
        prompt: 'Which word order is correct?',
        options: [
          'Ich muss kaufen heute ein.',
          'Ich muss heute einkaufen.',
          'Ich einkaufe heute muss.',
        ],
        answer: 'Ich muss heute einkaufen.',
        explanation: 'When a separable verb is pushed to the end as an infinitive after a modal, it stays joined ("einkaufen").',
      },
      {
        id: 'gu-a2-mod-q2',
        prompt: 'Choose the correct separable sentence with "anrufen":',
        options: [
          'Ich anrufe dich morgen.',
          'Ich rufe dich morgen an.',
          'Ich rufe an dich morgen.',
        ],
        answer: 'Ich rufe dich morgen an.',
        explanation: 'The stressed prefix "an-" detaches and moves to the very end of the main clause.',
      },
    ],
    referenceLessonIds: [
      'notes3-part-i-the-present-tense-unit-5-modal-auxiliaries',
      'notes3-part-i-the-present-tense-unit-4-verbs-with-inseparable-and-separable-prefixes',
      'note4-subnote3-chapter-6-modifying-verbs-with-helpers-the-modal-auxiliaries',
      'note4-subnote3-chapter-8-sorting-out-separable-and-inseparable-prefix-verbs',
    ],
  },
  {
    id: 'gu-a2-dative-case',
    cefr: 'A2',
    order: 6,
    title: 'The Dative Case: Indirect Objects, Dative Verbs & Prepositions',
    summary: 'Use dem / der / dem / den (+ -n) with dative verbs (helfen, danken, gefallen) and mit/bei/seit/zu.',
    ruleExplanation:
      'The dative marks the indirect recipient ("to/for whom"), follows core dative verbs (helfen, danken, gefallen, gehören, schmecken), and is always triggered by aus, außer, bei, mit, nach, seit, von, zu. Notice plural dative nouns take an extra -n (mit den Kindern).',
    formulaRows: [
      { label: 'Masculine / Neuter', pattern: 'dem / einem', example: 'Ich helfe dem Kollegen.' },
      { label: 'Feminine', pattern: 'der / einer', example: 'Sie fährt mit der S-Bahn.' },
      { label: 'Plural', pattern: 'den + Noun(-n)', example: 'Seit zwei Tagen / mit den Freunden' },
      { label: 'Dative Prepositions', pattern: 'aus, außer, bei, mit, nach, seit, von, zu', example: 'Nach dem Kurs gehe ich nach Hause.' },
    ],
    examples: [
      { de: 'Kannst du mir bitte mit dem Koffer helfen?', en: 'Can you please help me with the suitcase?', highlight: 'mir / dem Koffer' },
      { de: 'Die neue Wohnung gefällt meinen Eltern sehr.', en: 'My parents like the new apartment a lot.', highlight: 'meinen Eltern' },
      { de: 'Ich lerne seit sechs Monaten Deutsch.', en: 'I have been learning German for six months.', highlight: 'seit sechs Monaten' },
    ],
    keyVocabulary: [
      { word: 'helfen', gloss: 'to help (+ D)' },
      { word: 'gefallen', gloss: 'to please / like (+ D)' },
      { word: 'Koffer', gloss: 'suitcase', article: 'der' },
      { word: 'Monat', gloss: 'month', article: 'der' },
    ],
    quickChecks: [
      {
        id: 'gu-a2-dat-q1',
        prompt: 'Complete: "Ich fahre jeden Tag mit ___ Fahrrad." (das Fahrrad)',
        options: ['das', 'den', 'dem'],
        answer: 'dem',
        explanation: '"mit" always governs the dative; neuter "das" becomes "dem".',
      },
      {
        id: 'gu-a2-dat-q2',
        prompt: 'Complete: "Das Buch gehört ___ Lehrerin." (die Lehrerin)',
        options: ['der', 'die', 'den'],
        answer: 'der',
        explanation: 'gehören takes the dative, and feminine "die" shifts to "der" in the dative.',
      },
    ],
    referenceLessonIds: [
      'note5-wichtigste-dativ-verben-most-important-verbs-taking-dative',
      'note5-13-praepositionen-prepositions-oder-auf-ueber-fuer-co',
    ],
  },
  {
    id: 'gu-a2-perfekt',
    cefr: 'A2',
    order: 7,
    title: 'Conversational Past (Perfekt): haben vs. sein + Partizip II',
    summary: 'Talk about past events naturally using haben/sein in Position 2 and ge-...-t/-en at the end.',
    ruleExplanation:
      'In spoken German, past events are almost always expressed with the Perfekt: haben or sein (conjugated in Position 2) + Partizip II at the end. Use sein for verbs of movement/change of location (gehen, fahren, fliegen), change of state (aufwachen, sterben), plus sein/bleiben/werden.',
    formulaRows: [
      { label: 'Regular (weak)', pattern: 'ge- + stem + -t', example: 'gemacht, gekauft, gespielt' },
      { label: 'Irregular (strong)', pattern: 'ge- + (vowel change) + -en', example: 'gesehen, getrunken, geschrieben' },
      { label: 'Inseparable / -ieren', pattern: 'NO ge- prefix!', example: 'verstanden, besucht, studiert' },
      { label: 'Separable', pattern: 'prefix + ge- + stem', example: 'eingekauft, aufgestanden' },
    ],
    examples: [
      { de: 'Gestern haben wir zusammen gekocht.', en: 'Yesterday we cooked together.', highlight: 'haben ... gekocht' },
      { de: 'Sie ist um neun Uhr nach München gefahren.', en: 'She traveled to Munich at nine o’clock.', highlight: 'ist ... gefahren' },
      { de: 'Ich habe meine E-Mails schon beantwortet.', en: 'I have already answered my emails.', highlight: 'beantwortet' },
    ],
    keyVocabulary: [
      { word: 'fahren', gloss: 'to drive / travel (Perfekt: ist gefahren)' },
      { word: 'bleiben', gloss: 'to stay (Perfekt: ist geblieben)' },
      { word: 'einkaufen', gloss: 'to shop (Perfekt: hat eingekauft)' },
      { word: 'studieren', gloss: 'to study (Perfekt: hat studiert)' },
    ],
    quickChecks: [
      {
        id: 'gu-a2-perf-q1',
        prompt: 'Choose the right auxiliary: "Wir ___ gestern ins Museum gegangen."',
        options: ['haben', 'sind', 'werden'],
        answer: 'sind',
        explanation: 'gehen expresses movement from A to B, so it forms the Perfekt with sein ("sind ... gegangen").',
      },
      {
        id: 'gu-a2-perf-q2',
        prompt: 'What is the Partizip II of "telefonieren"?',
        options: ['getelefoniert', 'telefoniert', 'telefonieren'],
        answer: 'telefoniert',
        explanation: 'Verbs ending in -ieren never take the ge- prefix in Partizip II.',
      },
    ],
    referenceLessonIds: [
      'notes3-part-ii-the-future-and-past-tenses-lassen-reflexive-verbs-and-infinitives-unit-13-the-present-perfect-tense',
      'note5-9-vergangenheit-past-tenses-oder-lang-ist-s-her',
      'note4-subnote4-chapter-4-conversing-about-the-past-the-present-perfect-and-past-perfect',
    ],
  },
  {
    id: 'gu-a2-imperative-comparison',
    cefr: 'A2',
    order: 8,
    title: 'Imperative Commands & Adjective Comparisons',
    summary: 'Give polite or informal instructions (du/ihr/Sie) and compare with -er / am -sten.',
    ruleExplanation:
      'Formal commands put the verb first followed by Sie (Sprechen Sie bitte!). Informal du-commands drop -st and the pronoun du (Komm mit!). For comparisons, add -er + als (größer als) for comparatives and am ...-sten for superlatives, with umlaut shifts on short adjectives (alt → älter, gut → besser).',
    formulaRows: [
      { label: 'Sie (formal)', pattern: 'Verb(-en) + Sie!', example: 'Warten Sie bitte einen Moment!' },
      { label: 'du (informal)', pattern: 'Stem (+ -e)!', example: 'Lies den Satz! / Komm her!' },
      { label: 'Comparative', pattern: 'adj + -er + als', example: 'Berlin ist größer als Bonn.' },
      { label: 'Superlative', pattern: 'am + adj + -(e)sten', example: 'Dieser Zug ist am schnellsten.' },
    ],
    examples: [
      { de: 'Nehmen Sie bitte die nächste Straße rechts!', en: 'Please take the next street on the right!', highlight: 'Nehmen Sie' },
      { de: 'Der Kaffee hier schmeckt besser als im Büro.', en: 'The coffee here tastes better than in the office.', highlight: 'besser als' },
      { de: 'Am liebsten trinke ich grünen Tee.', en: 'Most of all I like drinking green tea.', highlight: 'Am liebsten' },
    ],
    keyVocabulary: [
      { word: 'besser', gloss: 'better (from gut)' },
      { word: 'schnell', gloss: 'fast' },
      { word: 'Straße', gloss: 'street', article: 'die' },
      { word: 'Büro', gloss: 'office', article: 'das' },
    ],
    quickChecks: [
      {
        id: 'gu-a2-comp-q1',
        prompt: 'Complete: "Im Sommer sind die Tage ___ als im Winter." (lang)',
        options: ['langer', 'länger', 'am längsten'],
        answer: 'länger',
        explanation: 'Short stem-vowel adjectives like lang, alt, kalt take an umlaut in the comparative: länger als.',
      },
      {
        id: 'gu-a2-comp-q2',
        prompt: 'Which is the correct formal command for "sein"?',
        options: ['Sind Sie pünktlich!', 'Seien Sie pünktlich!', 'Bist du pünktlich!'],
        answer: 'Seien Sie pünktlich!',
        explanation: 'The formal imperative of sein is irregular: "Seien Sie!".',
      },
    ],
    referenceLessonIds: [
      'notes3-part-i-the-present-tense-unit-8-imperative-verbs',
      'note4-subnote3-chapter-5-describing-and-comparing-with-adjectives-and-adverbs',
      'note4-subnote3-chapter-7-instructing-and-commanding-the-imperative-mood',
    ],
  },

  // ===================== B1 (4 Units) =====================
  {
    id: 'gu-b1-subordinate-clauses',
    cefr: 'B1',
    order: 9,
    title: 'Subordinate Clauses (Nebensätze): weil, dass, wenn, obwohl',
    summary: 'Send the conjugated verb to the end after subordinating conjunctions and invert on fronted clauses.',
    ruleExplanation:
      'Subordinating conjunctions (weil, dass, wenn, als, obwohl, damit, bevor) kick the conjugated verb to the very end of the clause. If you start the whole sentence with a Nebensatz, the main clause immediately starts with its conjugated verb (Verb–Verb comma rule!).',
    formulaRows: [
      { label: 'Main + Nebensatz', pattern: '..., weil + Subj + ... + Verb.', example: 'Ich bleibe hier, weil ich arbeiten muss.' },
      { label: 'Fronted Nebensatz', pattern: 'Wenn + Subj + ... + Verb, Verb + Subj ...', example: 'Wenn es regnet, bleiben wir drinnen.' },
      { label: 'wenn vs. als (past)', pattern: 'als (1x past) vs. wenn (repeated/present)', example: 'Als ich 10 war... / Immer wenn...' },
    ],
    examples: [
      { de: 'Ich lerne Deutsch, weil ich in Deutschland studieren möchte.', en: 'I learn German because I want to study in Germany.', highlight: 'weil ... möchte' },
      { de: 'Obwohl der Zug Verspätung hatte, kamen wir pünktlich an.', en: 'Although the train was delayed, we arrived on time.', highlight: 'hatte, kamen' },
      { de: 'Als ich klein war, wohnten wir auf dem Land.', en: 'When I was little, we lived in the countryside.', highlight: 'Als ich klein war' },
    ],
    keyVocabulary: [
      { word: 'obwohl', gloss: 'although' },
      { word: 'deshalb', gloss: 'therefore (V2 adverb)' },
      { word: 'Verspätung', gloss: 'delay', article: 'die' },
      { word: 'studieren', gloss: 'to study (at university)' },
    ],
    quickChecks: [
      {
        id: 'gu-b1-sub-q1',
        prompt: 'Complete: "Weil ich heute müde bin, ___ ich früh ins Bett."',
        options: ['ich gehe', 'gehe ich', 'bin ich gehen'],
        answer: 'gehe ich',
        explanation: 'The fronted Nebensatz fills Position 1 of the sentence, so the main clause verb "gehe" comes directly after the comma.',
      },
      {
        id: 'gu-b1-sub-q2',
        prompt: 'Choose the right conjunction for a single event in the past: "___ ich gestern ankam, schneite es."',
        options: ['Wenn', 'Wann', 'Als'],
        answer: 'Als',
        explanation: 'Use "als" for a single completed occasion or period in the past.',
      },
    ],
    referenceLessonIds: [
      'note5-14-satzverbindungen-sentence-linkers-oder-wie-man-saetze-verbindet',
      'note4-subnote4-chapter-1-tying-ideas-together-with-conjunctions-and-relative-pronouns',
    ],
  },
  {
    id: 'gu-b1-two-way-prepositions',
    cefr: 'B1',
    order: 10,
    title: 'Two-Way Prepositions (Wechselpräpositionen) & Position Verbs',
    summary: 'Distinguish Wohin? (Accusative) from Wo? (Dative) with stellen/stehen, legen/liegen, setzen/sitzen.',
    ruleExplanation:
      'Nine prepositions (an, auf, hinter, in, neben, über, unter, vor, zwischen) take Accusative when expressing direction/movement toward a destination (Wohin?) and Dative when expressing static location (Wo?). German pairs directional transitive verbs (stellen, legen, setzen) with static intransitive verbs (stehen, liegen, sitzen).',
    formulaRows: [
      { label: 'Wohin? (Direction)', pattern: 'Prep + Accusative (den/die/das)', example: 'Ich stelle die Tasse auf den Tisch.' },
      { label: 'Wo? (Location)', pattern: 'Prep + Dative (dem/der/dem)', example: 'Die Tasse steht auf dem Tisch.' },
      { label: 'Contractions', pattern: 'in + das = ins · in + dem = im · an + dem = am', example: 'Wir gehen ins Kino / sind im Kino.' },
    ],
    examples: [
      { de: 'Sie legt das Handy neben den Laptop.', en: 'She puts the phone next to the laptop.', highlight: 'legt ... neben den' },
      { de: 'Das Handy liegt schon neben dem Laptop.', en: 'The phone is already lying next to the laptop.', highlight: 'liegt ... neben dem' },
      { de: 'Am Wochenende fahren wir in die Berge.', en: 'On the weekend we are driving to the mountains.', highlight: 'in die Berge' },
    ],
    keyVocabulary: [
      { word: 'stellen / stehen', gloss: 'to place upright / stand' },
      { word: 'legen / liegen', gloss: 'to lay flat / lie' },
      { word: 'Tasse', gloss: 'cup', article: 'die' },
      { word: 'Tisch', gloss: 'table', article: 'der' },
    ],
    quickChecks: [
      {
        id: 'gu-b1-twp-q1',
        prompt: 'Complete: "Das Bild hängt schon an ___ Wand." (die Wand, Wo?)',
        options: ['die', 'der', 'den'],
        answer: 'der',
        explanation: '"hängt" describes static location (Wo?), so feminine "die Wand" takes dative "der Wand".',
      },
      {
        id: 'gu-b1-twp-q2',
        prompt: 'Complete: "Er setzt sich auf ___ Stuhl." (der Stuhl, Wohin?)',
        options: ['dem', 'der', 'den'],
        answer: 'den',
        explanation: '"sich setzen" indicates motion onto the chair (Wohin?), requiring accusative "den Stuhl".',
      },
    ],
    referenceLessonIds: [
      'notes3-part-i-the-present-tense-unit-7-legen-liegen-and-stellen-stehen',
      'note4-subnote4-chapter-2-specifying-relationships-with-prepositions',
      'note5-13-praepositionen-prepositions-oder-auf-ueber-fuer-co',
    ],
  },
  {
    id: 'gu-b1-adjective-endings',
    cefr: 'B1',
    order: 11,
    title: 'Adjective Declension (Adjektivdeklination) Made Simple',
    summary: 'Apply the "signal-carrier" rule after der-words, ein-words, and no article.',
    ruleExplanation:
      'Predicative adjectives after sein/werden take no ending (Der Kaffee ist heiß). Attributive adjectives BEFORE a noun take endings based on whether the preceding article already signals the gender/case: after der/die/das use weak -e/-en; after ein/mein/kein, the adjective carries the missing masculine/neuter signal (-er / -es) in nominative.',
    formulaRows: [
      { label: 'Definite (Nom)', pattern: 'der/die/das + -e | die (Pl) + -en', example: 'der gute Plan · die neuen Ideen' },
      { label: 'Definite (Acc/Dat)', pattern: 'all -en EXCEPT fem/neut Acc (-e)', example: 'mit dem neuen Auto · eine gute Idee' },
      { label: 'Indefinite (Nom)', pattern: 'ein + -er (m) / -e (f) / -es (n)', example: 'ein starker Kaffee · ein großes Haus' },
      { label: 'Unpreceded (Zero Art.)', pattern: 'Adjective takes der/die/das ending', example: 'frisches Brot · mit kaltem Wasser' },
    ],
    examples: [
      { de: 'Das ist ein sehr interessantes Projekt.', en: 'That is a very interesting project.', highlight: 'ein ... interessantes' },
      { de: 'Ich trinke morgens gern einen starken Kaffee.', en: 'In the morning I like drinking a strong coffee.', highlight: 'einen starken' },
      { de: 'Mit guten Freunden macht das Lernen Spaß.', en: 'Learning is fun with good friends.', highlight: 'Mit guten Freunden' },
    ],
    keyVocabulary: [
      { word: 'Projekt', gloss: 'project', article: 'das' },
      { word: 'stark', gloss: 'strong' },
      { word: 'frisch', gloss: 'fresh' },
      { word: 'Freund', gloss: 'friend', article: 'der' },
    ],
    quickChecks: [
      {
        id: 'gu-b1-adj-q1',
        prompt: 'Complete: "Sie trägt heute ein ___ Kleid." (neu, das Kleid, Acc)',
        options: ['neue', 'neuen', 'neues'],
        answer: 'neues',
        explanation: '"ein" does not show neuter -s, so the adjective takes -es: "ein neues Kleid".',
      },
      {
        id: 'gu-b1-adj-q2',
        prompt: 'Complete: "Wir wohnen in der ___ Straße." (ruhig, die Straße, Dat)',
        options: ['ruhige', 'ruhigen', 'ruhiger'],
        answer: 'ruhigen',
        explanation: 'In the dative after a definite article ("der"), adjectives always take -en.',
      },
    ],
    referenceLessonIds: [
      'note5-4-adjektive-adjectives-oder-schoen-und-jung',
      'note4-subnote3-chapter-5-describing-and-comparing-with-adjectives-and-adverbs',
    ],
  },
  {
    id: 'gu-b1-reflexives-infinitives',
    cefr: 'B1',
    order: 12,
    title: 'Reflexive Verbs, Präteritum & zu + Infinitive Clauses',
    summary: 'Handle sich freuen/entspannen, narrative past (Präteritum), and um ... zu / ohne ... zu.',
    ruleExplanation:
      'Reflexive verbs pair with sich (and mich/dich/uns/euch; mir/dir when another accusative object is present: Ich putze mir die Zähne). In written stories and reports—and always for sein/haben/modals—German uses Präteritum (war, hatte, konnte). Use zu + Infinitiv (or um ... zu for purpose) after expressions like Ich habe vor, ... zu lernen.',
    formulaRows: [
      { label: 'Reflexive (Acc vs Dat)', pattern: 'Ich wasche mich vs. Ich wasche mir die Hände', example: 'Wir freuen uns auf das Treffen.' },
      { label: 'Präteritum Core', pattern: 'war, hatte, wurde, musste, konnte', example: 'Gestern hatte ich keine Zeit.' },
      { label: 'zu + Infinitiv', pattern: '(um/ohne/statt) ... + zu + Infinitiv', example: 'Es ist wichtig, täglich zu üben.' },
      { label: 'Separable + zu', pattern: 'prefix + zu + stem', example: 'Ich versuche, rechtzeitig anzukommen.' },
    ],
    examples: [
      { de: 'Nach dem Sport muss ich mich erst einmal ausruhen.', en: 'After sports I first need to rest.', highlight: 'mich ... ausruhen' },
      { de: 'Ich habe vergessen, die Tür abzuschließen.', en: 'I forgot to lock the door.', highlight: 'abzuschließen' },
      { de: 'Sie lernt Deutsch, um in Hamburg zu arbeiten.', en: 'She is learning German in order to work in Hamburg.', highlight: 'um ... zu arbeiten' },
    ],
    keyVocabulary: [
      { word: 'sich ausruhen', gloss: 'to rest' },
      { word: 'abschließen', gloss: 'to lock / complete' },
      { word: 'vergessen', gloss: 'to forget' },
      { word: 'Treffen', gloss: 'meeting', article: 'das' },
    ],
    quickChecks: [
      {
        id: 'gu-b1-ref-q1',
        prompt: 'Where does "zu" go with the separable verb "einkaufen"?',
        options: ['zu einkaufen', 'einzukaufen', 'einkaufenzu'],
        answer: 'einzukaufen',
        explanation: 'With separable verbs, "zu" is inserted right between the prefix and the stem: einzukaufen.',
      },
      {
        id: 'gu-b1-ref-q2',
        prompt: 'Choose the right reflexive pronoun: "Ich interessiere ___ für Architektur."',
        options: ['mir', 'mich', 'sich'],
        answer: 'mich',
        explanation: '"sich interessieren für" takes an accusative reflexive pronoun: mich.',
      },
    ],
    referenceLessonIds: [
      'notes3-part-ii-the-future-and-past-tenses-lassen-reflexive-verbs-and-infinitives-unit-17-reflexive-verbs',
      'notes3-part-ii-the-future-and-past-tenses-lassen-reflexive-verbs-and-infinitives-unit-18-infinitives',
      'notes3-part-ii-the-future-and-past-tenses-lassen-reflexive-verbs-and-infinitives-unit-12-the-past-tense',
      'note4-subnote4-chapter-3-using-reflexives-and-other-verb-combinations',
    ],
  },

  // ===================== B2 (4 Units) =====================
  {
    id: 'gu-b2-relative-clauses',
    cefr: 'B2',
    order: 13,
    title: 'Relative Clauses (Relativsätze) & Genitive Relative Pronouns',
    summary: 'Connect nouns smoothly with der/die/das/denen/dessen/deren and prepositions.',
    ruleExplanation:
      'A relative pronoun gets its GENDER and NUMBER from the noun it refers back to, but its CASE from its grammatical role inside the relative clause (verb-final!). Notice dative plural is "denen" and genitive ("whose") is "dessen" (m/n) and "deren" (f/pl).',
    formulaRows: [
      { label: 'Nom / Acc', pattern: 'der/den, die, das, die', example: 'Der Kollege, den ich gestern traf, ...' },
      { label: 'Dative', pattern: 'dem, der, dem, denen (Pl!)', example: 'Die Freunde, denen ich vertraue, ...' },
      { label: 'Genitive ("whose")', pattern: 'dessen (m/n) · deren (f/pl)', example: 'Die Firma, deren Umsatz wächst, ...' },
      { label: 'was / wo(r)-', pattern: 'alles, was / etwas, worüber', example: 'Das Beste, was passieren konnte.' },
    ],
    examples: [
      { de: 'Das ist die Kollegin, mit der ich das Projekt leite.', en: 'That is the colleague with whom I lead the project.', highlight: 'mit der' },
      { de: 'Die Studierenden, denen das Stipendium hilft, freuen sich.', en: 'The students whom the scholarship helps are glad.', highlight: 'denen' },
      { de: 'Der Autor, dessen Buch einen Preis gewann, hält einen Vortrag.', en: 'The author whose book won a prize is giving a talk.', highlight: 'dessen Buch' },
    ],
    keyVocabulary: [
      { word: 'Kollegin', gloss: 'female colleague', article: 'die' },
      { word: 'Umsatz', gloss: 'revenue / turnover', article: 'der' },
      { word: 'Stipendium', gloss: 'scholarship', article: 'das' },
      { word: 'Vortrag', gloss: 'lecture / presentation', article: 'der' },
    ],
    quickChecks: [
      {
        id: 'gu-b2-rel-q1',
        prompt: 'Complete: "Die Leute, ___ ich geholfen habe, waren sehr dankbar."',
        options: ['die', 'den', 'denen'],
        answer: 'denen',
        explanation: '"helfen" takes dative; the dative plural relative pronoun is "denen".',
      },
      {
        id: 'gu-b2-rel-q2',
        prompt: 'Complete: "Das Startup, ___ App viral ging, sucht Entwickler." (die App of the startup — das Startup)',
        options: ['deren', 'dessen', 'dem'],
        answer: 'dessen',
        explanation: 'The antecedent "das Startup" is neuter, so "whose" is "dessen".',
      },
    ],
    referenceLessonIds: [
      'note5-3-pronomen-pronouns-oder-ich-du-und-die-anderen',
      'note4-subnote4-chapter-1-tying-ideas-together-with-conjunctions-and-relative-pronouns',
    ],
  },
  {
    id: 'gu-b2-passive-voice',
    cefr: 'B2',
    order: 14,
    title: 'Passive Voice (Vorgangspassiv vs. Zustandspassiv) & von/durch',
    summary: 'Describe processes with werden + Partizip II, states with sein, and agents with von/durch.',
    ruleExplanation:
      'Use Vorgangspassiv (werden + Partizip II) to emphasize an action rather than who does it. In the past, Präteritum uses wurde + Partizip II; Perfekt uses ist + Partizip II + worden (not geworden!). Express living/institutional agents with von (+ D) and means/causes with durch (+ A).',
    formulaRows: [
      { label: 'Präsens Passiv', pattern: 'wird/werden + Partizip II', example: 'Der Code wird täglich getestet.' },
      { label: 'Präteritum Passiv', pattern: 'wurde/wurden + Partizip II', example: 'Das Gesetz wurde 2024 beschlossen.' },
      { label: 'Perfekt Passiv', pattern: 'ist + Partizip II + worden', example: 'Der Fehler ist behoben worden.' },
      { label: 'Modal + Passiv', pattern: 'Modal + Partizip II + werden', example: 'Die Daten müssen gesichert werden.' },
    ],
    examples: [
      { de: 'Die neue Version wird gerade auf dem Server installiert.', en: 'The new version is currently being installed on the server.', highlight: 'wird ... installiert' },
      { de: 'Der Vertrag wurde von beiden Parteien unterschrieben.', en: 'The contract was signed by both parties.', highlight: 'von beiden Parteien' },
      { de: 'Durch regelmäßiges Training kann die Ausdauer gesteigert werden.', en: 'Through regular training, endurance can be increased.', highlight: 'gesteigert werden' },
    ],
    keyVocabulary: [
      { word: 'Vertrag', gloss: 'contract', article: 'der' },
      { word: 'Ausdauer', gloss: 'endurance', article: 'die' },
      { word: 'sichern', gloss: 'to back up / secure' },
      { word: 'beschließen', gloss: 'to pass / decide' },
    ],
    quickChecks: [
      {
        id: 'gu-b2-pas-q1',
        prompt: 'Complete the Perfekt Passive: "Die E-Mail ist schon abgeschickt ___."',
        options: ['geworden', 'worden', 'wurde'],
        answer: 'worden',
        explanation: 'In the Perfekt of the passive voice, "geworden" always drops "ge-" and becomes "worden".',
      },
      {
        id: 'gu-b2-pas-q2',
        prompt: 'Choose the right preposition for an impersonal cause: "Der Ausfall wurde ___ einen Sturm verursacht."',
        options: ['von', 'durch', 'bei'],
        answer: 'durch',
        explanation: 'Use "durch (+ A)" for impersonal causes/instruments and "von (+ D)" for human/organizational agents.',
      },
    ],
    referenceLessonIds: [
      'notes3-part3-unit-20-the-passive-voice',
      'note5-12-passiv-passive-oder-das-muss-gemacht-werden',
    ],
  },
  {
    id: 'gu-b2-subjunctive-ii-polite',
    cefr: 'B2',
    order: 15,
    title: 'Konjunktiv II (Present & Polite Requests / Hypotheticals)',
    summary: 'Form polite workplace requests, advice, and unreal conditions with würde, könnte, hätte, wäre.',
    ruleExplanation:
      'Konjunktiv II expresses politeness, advice, wishes, and hypothetical situations. For sein (wäre), haben (hätte), modals (könnte, müsste, sollte, dürfte), and a few common verbs (wüsste, ginge, käme), use the single-word Konjunktiv II form; for most regular verbs, use würde + Infinitiv.',
    formulaRows: [
      { label: 'Polite Request', pattern: 'Könnten / Würden Sie ...?', example: 'Könnten Sie mir das Protokoll senden?' },
      { label: 'Advice', pattern: 'sollte / müsste + Infinitiv', example: 'Wir sollten diesen Punkt prüfen.' },
      { label: 'Unreal Condition', pattern: 'Wenn + Subj + K-II, würde + Inf.', example: 'Wenn ich mehr Zeit hätte, würde ich mehr lesen.' },
    ],
    examples: [
      { de: 'Hätten Sie morgen Vormittag kurz Zeit für ein Gespräch?', en: 'Would you briefly have time for a conversation tomorrow morning?', highlight: 'Hätten Sie' },
      { de: 'An deiner Stelle würde ich das Angebot annehmen.', en: 'In your place I would accept the offer.', highlight: 'würde ... annehmen' },
      { de: 'Ohne das Backup wären alle Daten verloren.', en: 'Without the backup all data would be lost.', highlight: 'wären' },
    ],
    keyVocabulary: [
      { word: 'Protokoll', gloss: 'minutes / protocol', article: 'das' },
      { word: 'Angebot', gloss: 'offer', article: 'das' },
      { word: 'annehmen', gloss: 'to accept / assume' },
      { word: 'Gespräch', gloss: 'conversation', article: 'das' },
    ],
    quickChecks: [
      {
        id: 'gu-b2-k2-q1',
        prompt: 'Complete politely: "___ Sie mir bitte weiterhelfen?"',
        options: ['Können', 'Könnten', 'Konnten'],
        answer: 'Könnten',
        explanation: 'Konjunktiv II "Könnten Sie..." makes workplace/service requests markedly more polite.',
      },
      {
        id: 'gu-b2-k2-q2',
        prompt: 'Which sentence is natural B2 German?',
        options: [
          'Wenn ich reich wäre, würde ich viel reisen.',
          'Wenn ich reich bin, wäre ich viel reisen.',
          'Wenn ich reich würde sein, reiste ich.',
        ],
        answer: 'Wenn ich reich wäre, würde ich viel reisen.',
        explanation: 'Use "wäre" directly (not "würde sein") and "würde + Infinitiv" in the main clause.',
      },
    ],
    referenceLessonIds: [
      'notes3-part3-unit-22-subjunctive-ii-and-wuerde-constructions',
      'notes3-part3-unit-23-conditional-sentences',
      'note5-11-konjunktiv-subjunctive-oder-wuensche-und-indirekte-rede',
    ],
  },
  {
    id: 'gu-b2-word-formation-genitive',
    cefr: 'B2',
    order: 16,
    title: 'Genitive Prepositions & Word Formation (Wortbildung)',
    summary: 'Master wegen, trotz, während, aufgrund + Genitive and decode German compounds/suffixes.',
    ruleExplanation:
      'Formal and written German heavily uses genitive prepositions (wegen, trotz, während, aufgrund, statt/anstatt). Masculine and neuter nouns add -(e)s in the genitive (wegen des Regens, trotz des hohen Preises). Understanding prefixes (un-, miss-, ver-, zer-) and suffixes (-heit, -keit, -ung, -bar, -los) unlocks thousands of B2–C2 words.',
    formulaRows: [
      { label: 'Genitive m / n', pattern: 'des + Adj(-en) + Noun-(e)s', example: 'trotz des starken Windes' },
      { label: 'Genitive f / Pl', pattern: 'der + Adj(-en) + Noun', example: 'aufgrund der neuen Regelung' },
      { label: 'Abstract Noun Suffixes', pattern: '-ung, -heit, -keit, -schaft, -tät → die', example: 'die Nachhaltigkeit, die Lösung' },
      { label: 'Adjective Suffixes', pattern: '-bar (-able), -los (-less), -haft', example: 'machbar (feasible), fehlerlos' },
    ],
    examples: [
      { de: 'Aufgrund eines Systemfehlers verzögerte sich die Auszahlung.', en: 'Due to a system error, the payout was delayed.', highlight: 'Aufgrund eines Systemfehlers' },
      { de: 'Trotz der hohen Kosten erwies sich die Maßnahme als sinnvoll.', en: 'Despite the high costs, the measure proved sensible.', highlight: 'Trotz der hohen Kosten' },
      { de: 'Die Lösung ist technisch durchaus machbar.', en: 'The solution is technically quite feasible.', highlight: 'machbar' },
    ],
    keyVocabulary: [
      { word: 'Maßnahme', gloss: 'measure', article: 'die' },
      { word: 'Regelung', gloss: 'regulation', article: 'die' },
      { word: 'machbar', gloss: 'feasible' },
      { word: 'trotz', gloss: 'despite (+ G)' },
    ],
    quickChecks: [
      {
        id: 'gu-b2-gen-q1',
        prompt: 'Complete: "Wegen ___ starken Regens fällt das Spiel aus." (der Regen)',
        options: ['dem', 'des', 'der'],
        answer: 'des',
        explanation: 'Masculine "der Regen" takes "des ... Regens" in the genitive case.',
      },
      {
        id: 'gu-b2-gen-q2',
        prompt: 'What grammatical gender do nouns ending in -heit, -keit, and -ung always have?',
        options: ['Masculine (der)', 'Feminine (die)', 'Neuter (das)'],
        answer: 'Feminine (die)',
        explanation: 'All nouns formed with -heit, -keit, -ung, -schaft, and -tät are feminine (die).',
      },
    ],
    referenceLessonIds: [
      'note5-15-wortbildung-word-formation-oder-aus-zwei-mach-vier',
      'note5-13-praepositionen-prepositions-oder-auf-ueber-fuer-co',
    ],
  },

  // ===================== C1 (4 Units) =====================
  {
    id: 'gu-c1-konjunktiv-1',
    cefr: 'C1',
    order: 17,
    title: 'Konjunktiv I: Indirect Speech & Journalistic Reporting',
    summary: 'Report statements neutrally using stem + -e, sein → sei, and the Ersatzform rule.',
    ruleExplanation:
      'Konjunktiv I signals neutral reported speech without endorsing the claim. Attach -e, -est, -e, -en, -et, -en to the infinitive stem (sein omits -e: er sei). Whenever a Konjunktiv I form matches the indicative (common with ich/wir/sie), substitute Konjunktiv II (Ersatzform: hätten instead of haben).',
    formulaRows: [
      { label: 'sein (3rd sg / pl)', pattern: 'er sei / sie seien', example: 'Sie sagte, sie sei noch im Labor.' },
      { label: 'Regular / Strong 3rd sg', pattern: 'infinitive stem + -e (no umlaut!)', example: 'er komme, er trete, er wisse' },
      { label: 'Ersatzform (3rd pl)', pattern: 'Use Konjunktiv II when K-I = Indikativ', example: 'Sie sagten, sie hätten (not haben) Zeit.' },
      { label: 'Past Indirect', pattern: 'habe / sei + Partizip II', example: 'Er betonte, er habe alles geprüft.' },
    ],
    examples: [
      { de: 'Die Ministerin erklärte, die Reform trete im Herbst in Kraft.', en: 'The minister stated that the reform would take effect in autumn.', highlight: 'trete' },
      { de: 'Die Zeugen gaben an, sie hätten nichts Bemerkenswertes gehört.', en: 'The witnesses stated that they had heard nothing remarkable.', highlight: 'hätten' },
      { de: 'Der Bericht hebt hervor, man habe die Risiken unterschätzt.', en: 'The report emphasizes that the risks had been underestimated.', highlight: 'habe ... unterschätzt' },
    ],
    keyVocabulary: [
      { word: 'erklären', gloss: 'to state / explain' },
      { word: 'betonen', gloss: 'to emphasize' },
      { word: 'Bericht', gloss: 'report', article: 'der' },
      { word: 'in Kraft treten', gloss: 'to take effect' },
    ],
    quickChecks: [
      {
        id: 'gu-c1-k1-q1',
        prompt: 'Complete indirect speech: "Er behauptet, er ___ gestern krank gewesen."',
        options: ['ist', 'sei', 'wäre'],
        answer: 'sei',
        explanation: 'Konjunktiv I of sein (3rd sg) is distinct ("sei"), so no Ersatzform is needed.',
      },
      {
        id: 'gu-c1-k1-q2',
        prompt: 'Complete using Ersatzform: "Die Analysten schrieben, die Kurse ___ stark geschwankt." (haben)',
        options: ['haben', 'hätten', 'hatten'],
        answer: 'hätten',
        explanation: '3rd plural K-I "haben" equals Indicative "haben", so Konjunktiv II "hätten" is used.',
      },
    ],
    referenceLessonIds: [
      'adv-konjunktiv-1',
      'notes3-part3-unit-21-subjunctive-i',
      'note5-11-konjunktiv-subjunctive-oder-wuensche-und-indirekte-rede',
    ],
  },
  {
    id: 'gu-c1-passiversatzformen',
    cefr: 'C1',
    order: 18,
    title: 'Passiversatzformen (Concise Academic Passive Alternatives)',
    summary: 'Replace heavy passive clauses with sein + zu + Infinitiv, sich lassen, -bar/-lich, and es gilt.',
    ruleExplanation:
      'Advanced academic and technical German avoids repetitive werden-passives by using Passiversatzformen that bake in "can" or "must": sein + zu + Infinitiv (müssen/können), sich lassen + Infinitiv (können), adjectives in -bar/-lich (können), and bekommen/kriegen + Partizip II (recipient passive).',
    formulaRows: [
      { label: 'sein + zu + Infinitiv', pattern: 'müssen or können', example: 'Diese Frist ist unbedingt einzuhalten.' },
      { label: 'sich lassen + Infinitiv', pattern: 'können (possibility)', example: 'Das Problem lässt sich leicht lösen.' },
      { label: 'Adjective in -bar / -lich', pattern: 'können', example: 'Die Daten sind kaum vergleichbar.' },
      { label: 'Rezipientenpassiv', pattern: 'bekommen / erhalten + Partizip II', example: 'Er bekam eine Prämie ausgezahlt.' },
    ],
    examples: [
      { de: 'Bei der Auswertung sind mehrere Faktoren zu berücksichtigen.', en: 'In the evaluation, several factors must be taken into account.', highlight: 'sind ... zu berücksichtigen' },
      { de: 'Diese These lässt sich empirisch nicht belegen.', en: 'This thesis cannot be substantiated empirically.', highlight: 'lässt sich ... belegen' },
      { de: 'Die neue Software ist intuitiv bedienbar.', en: 'The new software can be operated intuitively.', highlight: 'bedienbar' },
    ],
    keyVocabulary: [
      { word: 'berücksichtigen', gloss: 'to take into account' },
      { word: 'belegen', gloss: 'to substantiate / prove' },
      { word: 'Frist', gloss: 'deadline', article: 'die' },
      { word: 'vergleichbar', gloss: 'comparable' },
    ],
    quickChecks: [
      {
        id: 'gu-c1-pas-q1',
        prompt: 'Which sentence expresses "Dieser Fehler kann vermieden werden"?',
        options: [
          'Dieser Fehler lässt sich vermeiden.',
          'Dieser Fehler bleibt zu vermeiden.',
          'Dieser Fehler bekommt vermieden.',
        ],
        answer: 'Dieser Fehler lässt sich vermeiden.',
        explanation: '"sich lassen + Infinitiv" corresponds to "können + Passiv".',
      },
      {
        id: 'gu-c1-pas-q2',
        prompt: 'Rewrite "Die Regeln müssen beachtet werden" with sein + zu:',
        options: [
          'Die Regeln sind beachten.',
          'Die Regeln sind zu beachten.',
          'Die Regeln lassen zu beachten.',
        ],
        answer: 'Die Regeln sind zu beachten.',
        explanation: 'sein + zu + Infinitiv expresses obligation ("müssen beachtet werden").',
      },
    ],
    referenceLessonIds: [
      'adv-passiversatzformen',
      'notes3-part3-unit-20-the-passive-voice',
    ],
  },
  {
    id: 'gu-c1-konnektoren-nomen-verb',
    cefr: 'C1',
    order: 19,
    title: 'Advanced Konnektoren & Nomen-Verb-Verbindungen',
    summary: 'Master clause positions (Subjunktor vs. Konjunktionaladverb) and formal Funktionsverbgefüge.',
    ruleExplanation:
      'Knowing a C1 connector also means knowing its word order: Konjunktionaladverbien (nichtsdestotrotz, infolgedessen, demzufolge, hingegen) occupy Position 1 (or middle field) with the finite verb in Position 2; Subjunktoren (obgleich, wenngleich, sofern, zumal, insofern als) send the verb to the end. Pair them with Nomen-Verb-Verbindungen (in Betracht ziehen, Stellung nehmen) for polished C1 prose.',
    formulaRows: [
      { label: 'Konjunktionaladverb (V2)', pattern: 'Satz 1; + Konnektor + Verb + Subj...', example: 'Es war riskant; nichtsdestotrotz gelang es.' },
      { label: 'Subjunktor (Verb-final)', pattern: '..., obgleich/sofern + Subj + ... + Verb.', example: 'Wir testen, sofern alle Daten vorliegen.' },
      { label: 'Zweiteilige Konnektoren', pattern: 'einerseits ... andererseits | zwar ... aber', example: 'Einerseits spart es Zeit, andererseits kostet es.' },
    ],
    examples: [
      { de: 'Die Nachfrage brach ein; infolgedessen wurden Investitionen verschoben.', en: 'Demand collapsed; consequently, investments were postponed.', highlight: 'infolgedessen wurden' },
      { de: 'Obgleich die Frist knapp bemessen war, lag das Gutachten pünktlich vor.', en: 'Although the deadline was tight, the expert report arrived on time.', highlight: 'Obgleich ... war' },
      { de: 'Der Vorstand zog mehrere Optionen in Betracht.', en: 'The executive board took several options into consideration.', highlight: 'in Betracht' },
    ],
    keyVocabulary: [
      { word: 'nichtsdestotrotz', gloss: 'nevertheless (V2)' },
      { word: 'infolgedessen', gloss: 'consequently (V2)' },
      { word: 'obgleich', gloss: 'although (verb-final)' },
      { word: 'in Betracht ziehen', gloss: 'to take into consideration' },
    ],
    quickChecks: [
      {
        id: 'gu-c1-kon-q1',
        prompt: 'Which word order is correct after "infolgedessen"?',
        options: [
          'Infolgedessen wir müssen sparen.',
          'Infolgedessen müssen wir sparen.',
          'Infolgedessen sparen wir müssen.',
        ],
        answer: 'Infolgedessen müssen wir sparen.',
        explanation: 'infolgedessen is a Konjunktionaladverb, so the conjugated verb "müssen" sits in Position 2.',
      },
      {
        id: 'gu-c1-kon-q2',
        prompt: 'Complete the Nomen-Verb-Verbindung: "Die Sprecherin nahm zu den Vorwürfen ___."',
        options: ['Betracht', 'Stellung', 'Frage'],
        answer: 'Stellung',
        explanation: '"Stellung nehmen zu (+ D)" means to take a stand / comment on.',
      },
    ],
    referenceLessonIds: [
      'note5-14-satzverbindungen-sentence-linkers-oder-wie-man-saetze-verbindet',
      'note5-verben-mit-festen-praepositionen-phrasal-verbs',
    ],
  },
  {
    id: 'gu-c1-konjunktiv-2-past',
    cefr: 'C1',
    order: 20,
    title: 'Konjunktiv II Vergangenheit, Double Infinitive & Wenn-Omission',
    summary: 'Express past counterfactuals (hätte/wäre + Partizip II), modal double infinitives, and wenn-less conditionals.',
    ruleExplanation:
      'Past counterfactuals use hätte or wäre + Partizip II. With modal verbs in past Konjunktiv II, always use hätte + two infinitives (hätte machen können), and in subordinate clauses place hätte right BEFORE the double infinitive. Omitting wenn promotes the finite K-II verb to Position 1.',
    formulaRows: [
      { label: 'Past Counterfactual', pattern: 'hätte / wäre + ... + Partizip II', example: 'Wir hätten das früher bemerkt.' },
      { label: 'Modal Double Infinitive', pattern: 'Subj + hätte + ... + Inf 1 + Modal-Inf', example: 'Das hättest du sagen müssen!' },
      { label: 'Subordinate Double Inf.', pattern: '..., dass + Subj + hätte + Inf + Modal', example: '..., dass er hätte helfen können.' },
      { label: 'Wenn-Omission', pattern: 'Hätte/Wäre + Subj + ..., (so) ...', example: 'Hätte ich Zeit gehabt, wäre ich geblieben.' },
    ],
    examples: [
      { de: 'Hätte man die Warnung ernst genommen, wäre der Ausfall vermeidbar gewesen.', en: 'Had the warning been taken seriously, the outage would have been avoidable.', highlight: 'Hätte man ... genommen' },
      { de: 'Ich bedauere, dass wir das Budget nicht besser hätten nutzen können.', en: 'I regret that we could not have used the budget better.', highlight: 'hätten nutzen können' },
      { de: 'Er sprach, als wüsste er jedes Detail auswendig.', en: 'He spoke as if he knew every detail by heart.', highlight: 'als wüsste er' },
    ],
    keyVocabulary: [
      { word: 'vermeidbar', gloss: 'avoidable' },
      { word: 'bedauern', gloss: 'to regret' },
      { word: 'Warnung', gloss: 'warning', article: 'die' },
      { word: 'Ausfall', gloss: 'outage / failure', article: 'der' },
    ],
    quickChecks: [
      {
        id: 'gu-c1-k2p-q1',
        prompt: 'Choose the right word order for a subordinate clause with a modal double infinitive:',
        options: [
          '... dass ich früher kommen können hätte.',
          '... dass ich früher hätte kommen können.',
          '... dass ich früher gekonnt hätte kommen.',
        ],
        answer: '... dass ich früher hätte kommen können.',
        explanation: 'In subordinate clauses with a double infinitive, conjugated "hätte" precedes both infinitives.',
      },
      {
        id: 'gu-c1-k2p-q2',
        prompt: 'Transform without "wenn": "Wenn sie gefragt hätte, hätte er geantwortet."',
        options: [
          'Gefragt hätte sie, hätte er geantwortet.',
          'Hätte sie gefragt, (so) hätte er geantwortet.',
          'Sie hätte gefragt, hätte er geantwortet.',
        ],
        answer: 'Hätte sie gefragt, (so) hätte er geantwortet.',
        explanation: 'Dropping "wenn" moves the conjugated Konjunktiv II verb ("Hätte") to Position 1.',
      },
    ],
    referenceLessonIds: [
      'adv-konjunktiv-2-past',
      'notes3-part3-unit-22-subjunctive-ii-and-wuerde-constructions',
    ],
  },

  // ===================== C2 (4 Units) =====================
  {
    id: 'gu-c2-partizipialattribute',
    cefr: 'C2',
    order: 21,
    title: 'Partizipialattribute & Extended Noun Brackets',
    summary: 'Decode and construct dense left-branching Partizip I/II noun modifiers and convert to relative clauses.',
    ruleExplanation:
      'Academic and journalistic German packs entire clauses between an article and its noun: Partizip I (-d + adj ending) denotes active/ongoing actions, while Partizip II (+ adj ending) denotes passive/completed actions, and zu + Partizip I (das zu lösende Problem) denotes passive necessity ("that must be solved").',
    formulaRows: [
      { label: 'Partizip I (Active)', pattern: 'Art + [modifiers] + Inf-d-End + Noun', example: 'die seit Jahren forschende Ärztin' },
      { label: 'Partizip II (Passive)', pattern: 'Art + [modifiers] + Part.II-End + Noun', example: 'das vom Rat verabschiedete Gesetz' },
      { label: 'Gerundiv (zu + Part. I)', pattern: 'Art + zu + Inf-d-End + Noun', example: 'die noch zu klärenden Fragen' },
    ],
    examples: [
      { de: 'Die gestern vom Vorstand getroffene Entscheidung stieß auf Zustimmung.', en: 'The decision made yesterday by the board met with approval.', highlight: 'vom Vorstand getroffene' },
      { de: 'Die rasant wachsende Nachfrage erfordert höhere Kapazitäten.', en: 'The rapidly growing demand requires higher capacities.', highlight: 'rasant wachsende' },
      { de: 'Es gibt noch einige bis Freitag zu erledigende Aufgaben.', en: 'There are still several tasks to be completed by Friday.', highlight: 'zu erledigende' },
    ],
    keyVocabulary: [
      { word: 'Entscheidung', gloss: 'decision', article: 'die' },
      { word: 'Zustimmung', gloss: 'approval', article: 'die' },
      { word: 'Nachfrage', gloss: 'demand', article: 'die' },
      { word: 'erfordern', gloss: 'to require' },
    ],
    quickChecks: [
      {
        id: 'gu-c2-part-q1',
        prompt: 'Convert: "Die Studie, die vor kurzem veröffentlicht wurde, ..."',
        options: [
          'Die vor kurzem veröffentlichende Studie ...',
          'Die vor kurzem veröffentlichte Studie ...',
          'Die vor kurzem zu veröffentlichende Studie ...',
        ],
        answer: 'Die vor kurzem veröffentlichte Studie ...',
        explanation: 'Completed passive action requires Partizip II ("veröffentlichte").',
      },
      {
        id: 'gu-c2-part-q2',
        prompt: 'What does "die kaum zu überschätzende Bedeutung" mean?',
        options: [
          'The significance that was underestimated',
          'The significance that can hardly be overestimated',
          'The significance that is growing rapidly',
        ],
        answer: 'The significance that can hardly be overestimated',
        explanation: '"zu + Partizip I" (Gerundiv) carries modal passive meaning ("can/must be ...").',
      },
    ],
    referenceLessonIds: [
      'adv-partizipialattribute',
      'note5-4-adjektive-adjectives-oder-schoen-und-jung',
    ],
  },
  {
    id: 'gu-c2-nominalstil-verbalstil',
    cefr: 'C2',
    order: 22,
    title: 'Nominalstil vs. Verbalstil (Academic & Legal Rewriting)',
    summary: 'Shift fluidly between subordinate clauses (Verbalstil) and compact prepositional phrases (Nominalstil).',
    ruleExplanation:
      'Nominalstil condenses full verbal clauses into noun phrases governed by precise prepositions (aufgrund/infolge + G for causal, trotz/ungeachtet + G for concessive, zwecks/zur + D/G for final, bei + D for conditional). Skilled C2 writing alternates deliberately between concise Nominalstil summaries and transparent Verbalstil explanations.',
    formulaRows: [
      { label: 'Causal', pattern: 'weil/da → aufgrund / infolge (+ G)', example: 'Infolge des Streiks fielen Züge aus.' },
      { label: 'Concessive', pattern: 'obwohl → trotz / ungeachtet (+ G)', example: 'Ungeachtet aller Kritik blieb er ruhig.' },
      { label: 'Final', pattern: 'damit → zwecks (+ G) / zur (+ D)', example: 'Zur Steigerung der Effizienz...' },
      { label: 'Conditional', pattern: 'wenn/falls → bei (+ D) / im Falle (+ G)', example: 'Bei Ausfall der Technik greift Plan B.' },
    ],
    examples: [
      { de: 'Zwecks besserer Vergleichbarkeit wurden alle Werte normiert.', en: 'For the purpose of better comparability, all values were normalized.', highlight: 'Zwecks besserer Vergleichbarkeit' },
      { de: 'Ungeachtet erheblicher Bedenken trat die Verordnung in Kraft.', en: 'Notwithstanding considerable concerns, the regulation took effect.', highlight: 'Ungeachtet erheblicher Bedenken' },
      { de: 'Bei Nichteinhaltung der Frist verfällt der Anspruch.', en: 'In the event of non-compliance with the deadline, the claim expires.', highlight: 'Bei Nichteinhaltung' },
    ],
    keyVocabulary: [
      { word: 'Vergleichbarkeit', gloss: 'comparability', article: 'die' },
      { word: 'Verordnung', gloss: 'regulation', article: 'die' },
      { word: 'Anspruch', gloss: 'claim / entitlement', article: 'der' },
      { word: 'ungeachtet', gloss: 'notwithstanding (+ G)' },
    ],
    quickChecks: [
      {
        id: 'gu-c2-nom-q1',
        prompt: 'Rewrite in Nominalstil: "Wenn die Nachfrage sinkt, fallen die Preise."',
        options: [
          'Trotz sinkender Nachfrage fallen die Preise.',
          'Bei sinkender Nachfrage fallen die Preise.',
          'Zwecks sinkender Nachfrage fallen die Preise.',
        ],
        answer: 'Bei sinkender Nachfrage fallen die Preise.',
        explanation: 'Conditional "wenn" converts cleanly to "bei (+ Dativ)" in Nominalstil.',
      },
      {
        id: 'gu-c2-nom-q2',
        prompt: 'Which preposition replaces "damit" (purpose)?',
        options: ['zwecks / zur', 'infolge', 'ungeachtet'],
        answer: 'zwecks / zur',
        explanation: '"zwecks (+ G)" and "zur (+ D)" express final purpose ("in order to").',
      },
    ],
    referenceLessonIds: [
      'adv-nominalstil-verbalstil',
      'note5-15-wortbildung-word-formation-oder-aus-zwei-mach-vier',
    ],
  },
  {
    id: 'gu-c2-modalpartikeln',
    cefr: 'C2',
    order: 23,
    title: 'Modalpartikeln & Pragmatic Nuance (doch, ja, halt, bloß, wohl)',
    summary: 'Master unstressed speaker-attitude particles in the middle field and stressed vs. unstressed contrasts.',
    ruleExplanation:
      'Modalpartikeln never stand in Position 1; they sit unstressed in the middle field (after pronouns, before the Rhema/new info). They encode speaker stance: doch (shared knowledge/encouragement), ja (surprise/obviousness), halt/eben (resignation), mal (casual softening), bloß/nur (urgency), wohl (supposition). Stressed DOCH contradicts a negative.',
    formulaRows: [
      { label: 'doch (unstressed)', pattern: 'Reminder / friendly invitation', example: 'Das weißt du doch! / Komm doch rein!' },
      { label: 'ja (unstressed)', pattern: 'Surprise / known fact', example: 'Das ist ja unglaublich!' },
      { label: 'halt / eben', pattern: 'Unchangeable reality / resignation', example: 'So ist das Leben halt.' },
      { label: 'wohl / etwa', pattern: 'Probability vs. incredulous question', example: 'Sie ist wohl krank. / Kommst du etwa nicht?' },
    ],
    examples: [
      { de: 'Sag mir doch bitte rechtzeitig Bescheid, falls sich etwas ändert.', en: 'Please do let me know in time if anything changes.', highlight: 'doch bitte' },
      { de: 'Vergiss bloß nicht, die Änderungen vor dem Push zu testen!', en: 'Whatever you do, don’t forget to test the changes before pushing!', highlight: 'bloß' },
      { de: '„Du hast das Buch nicht gelesen?“ — „Doch, schon zweimal!“', en: '“You haven’t read the book?” — “Yes I have, twice already!”', highlight: 'Doch' },
    ],
    keyVocabulary: [
      { word: 'eigentlich', gloss: 'actually / by the way' },
      { word: 'schließlich', gloss: 'after all / eventually' },
      { word: 'überhaupt', gloss: 'at all / in general' },
      { word: 'durchaus', gloss: 'quite / certainly' },
    ],
    quickChecks: [
      {
        id: 'gu-c2-mod-q1',
        prompt: 'Which particle adds surprised disbelief to a yes/no question: "Hast du das ___ vergessen?"',
        options: ['halt', 'etwa', 'mal'],
        answer: 'etwa',
        explanation: '"etwa" in yes/no questions signals incredulous surprise ("Surely you didn’t forget that?").',
      },
      {
        id: 'gu-c2-mod-q2',
        prompt: 'Where can an unstressed modal particle NEVER stand?',
        options: [
          'After personal pronouns in the middle field',
          'In Position 1 at the very start of a sentence',
          'Before an adjective in the middle field',
        ],
        answer: 'In Position 1 at the very start of a sentence',
        explanation: 'Unstressed Modalpartikeln only appear in the middle field, never in Position 1.',
      },
    ],
    referenceLessonIds: [
      'adv-modalpartikeln',
      'note5-5-adverbien-und-modalpartikel-adverbs-and-modal-particles-oder-gestern-und-eigentlich',
    ],
  },
  {
    id: 'gu-c2-complex-syntax-subjektive-modale',
    cefr: 'C2',
    order: 24,
    title: 'Subjektive Modalverben, Futur II & Advanced Rhema-Thema Flow',
    summary: 'Express epistemic certainty/rumor (muss/dürfte/will/soll + Infinitiv) and nuanced focus.',
    ruleExplanation:
      'At C2, modal verbs express not only obligation/ability, but also the speaker’s degree of certainty or hearsay: muss (almost 100% logical deduction), dürfte (probable ~75%), könnte/mag (possible ~50%), soll (rumored/reported by others), and will (claimed by the subject themselves, often skeptically!).',
    formulaRows: [
      { label: 'muss / müsste', pattern: 'Near-certain deduction (present / past)', example: 'Sie muss das übersehen haben.' },
      { label: 'dürfte', pattern: 'High probability ("is likely to")', example: 'Das dürfte kaum genügen.' },
      { label: 'soll + Infinitiv', pattern: 'Hearsay ("is said to")', example: 'Der Film soll großartig sein.' },
      { label: 'will + Infinitiv', pattern: 'Subject’s own questionable claim', example: 'Er will nichts davon gewusst haben.' },
    ],
    examples: [
      { de: 'Diese Maßnahme dürfte langfristig erhebliche Einsparungen bringen.', en: 'This measure is likely to bring substantial savings in the long run.', highlight: 'dürfte ... bringen' },
      { de: 'Der Zeuge will den Täter eindeutig erkannt haben.', en: 'The witness claims to have clearly recognized the perpetrator.', highlight: 'will ... erkannt haben' },
      { de: 'Die neue Architektur soll die Latenz um die Hälfte reduzieren.', en: 'The new architecture is said to reduce latency by half.', highlight: 'soll ... reduzieren' },
    ],
    keyVocabulary: [
      { word: 'Einsparung', gloss: 'saving (financial)', article: 'die' },
      { word: 'Latenz', gloss: 'latency', article: 'die' },
      { word: 'schwerlich', gloss: 'hardly / scarcely' },
      { word: 'mitnichten', gloss: 'by no means' },
    ],
    quickChecks: [
      {
        id: 'gu-c2-sub-q1',
        prompt: 'Which modal expresses "He claims to have seen it (though I am skeptical)"?',
        options: [
          'Er soll es gesehen haben.',
          'Er will es gesehen haben.',
          'Er dürfte es gesehen haben.',
        ],
        answer: 'Er will es gesehen haben.',
        explanation: 'Subjective "will + Infinitiv II" reports a person’s own claim with a skeptical undertone.',
      },
      {
        id: 'gu-c2-sub-q2',
        prompt: 'Which sentence expresses "That is probably not enough"?',
        options: [
          'Das dürfte kaum genügen.',
          'Das will kaum genügen.',
          'Das soll kaum genügen.',
        ],
        answer: 'Das dürfte kaum genügen.',
        explanation: '"dürfte" (Konjunktiv II of dürfen) is the standard C1/C2 marker for cautious probability.',
      },
    ],
    referenceLessonIds: [
      'notes3-part-ii-the-future-and-past-tenses-lassen-reflexive-verbs-and-infinitives-unit-15-the-future-perfect-tense',
      'notes3-part3-speculation-about-the-past',
      'note5-10-futur-future-tense-oder-was-sein-wird',
    ],
  },
];
