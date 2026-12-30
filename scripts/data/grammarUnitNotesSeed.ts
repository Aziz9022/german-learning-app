export const GRAMMAR_UNIT_EXTRA_NOTES: Record<string, string[]> = {
  'gu-a1-articles-gender': [
    'Compound nouns always inherit the grammatical gender of their LAST component (das Haus + die Tür → die Haustür).',
    'Nominalized verbs (das Essen, das Lernen, das Schwimmen) are always neuter (das).',
    'When learning any new noun, always memorize the definite article together with its plural ending (e.g. der Tisch, die Tische).',
  ],
  'gu-a1-present-tense': [
    'German has no progressive tense like English "I am reading"—Präsens covers both habits and actions happening right now.',
    'If a stem ends in -d, -t, or consonant + -n/-m (arbeiten, finden), insert -e- before -st and -t: du arbeitest, er findet.',
    'Strong verbs with stem vowels a → ä or e → i/ie only shift in 2nd and 3rd person singular (du sprichst, er liest).',
  ],
  'gu-a1-word-order-v2': [
    'In main statements, the conjugated verb strictly sits in Position 2 even when a time expression or object opens the sentence.',
    'Ja/Nein questions put the conjugated verb in Position 1; W-questions put the W-word first and the verb immediately in Position 2.',
    'nicht precedes adjectives or prepositional phrases when negating a specific detail, or moves toward the end to negate the whole action.',
  ],
  'gu-a1-accusative-case': [
    'Masculine articles are the ONLY gender that changes form between Nominative and Accusative (der/ein/kein → den/einen/keinen).',
    'Prepositions durch, für, gegen, ohne, um ALWAYS govern the Accusative case.',
    'After "es gibt", always use the Accusative case (Es gibt einen Bahnhof / keine Probleme).',
  ],
  'gu-a2-modals-separable': [
    'Modal verbs (müssen, können, wollen, dürfen, sollen, mögen) place the second verb in the plain infinitive at the very end of the clause.',
    'In separable verbs (aufstehen, einkaufen, mitkommen), the conjugated stem goes in Position 2 and the stressed prefix moves to the end.',
    'If a separable verb pairs with a modal verb, the prefix stays attached to the infinitive at the end: "Ich muss früh aufstehen."',
  ],
  'gu-a2-dative-case': [
    'All plural nouns in the Dative case take an -n ending unless the plural already ends in -n or -s (mit den Kindern, aus den Häusern).',
    'Dative prepositions aus, bei, mit, nach, seit, von, zu always trigger Dative; common contractions include zum, zur, beim, vom.',
    'With two objects (dative recipient + accusative thing), the person comes before the indefinite thing ("Ich schenke dem Freund ein Buch").',
  ],
  'gu-a2-perfekt': [
    'Movement from A to B (gehen, fahren, fliegen), change of state (aufwachen, einschlafen), plus sein/bleiben/werden take "sein" as auxiliary.',
    'Verbs ending in -ieren (studieren, telefonieren) and inseparable prefixes (be-, emp-, ent-, er-, ge-, ver-, zer-) NEVER add ge-.',
    'In spoken German, Perfekt narrates most past events, while Präteritum stays preferred for sein (war), haben (hatte), and modal verbs.',
  ],
  'gu-a2-imperative-comparison': [
    'In the du-imperative, drop -(e)st from the present stem ("Geh nach Hause!"), and omit umlauts on a → ä stem-changing verbs ("Fahr vorsichtig!").',
    'Regular comparatives add -er, while common monosyllables (groß, alt, kalt, lang) also take an umlaut (größer, älter, kälter).',
    'Use "so ... wie" for equal comparisons and "als" after a comparative ("Berlin ist größer als München").',
  ],
  'gu-b1-subordinate-clauses': [
    'Subordinating conjunctions (weil, dass, obwohl, wenn, als, damit) kick the finite conjugated verb to the very end of the clause.',
    'When a subordinate clause starts the sentence (Position 1), the main clause opens immediately with its verb ("Verb-comma-Verb").',
    'Use "wenn" for repeated/present/future time or conditions, and "als" strictly for a single completed event in the past.',
  ],
  'gu-b1-two-way-prepositions': [
    'Ask "Wohin?" (directed motion/placement) → Accusative; ask "Wo?" (static location inside a boundary) → Dative.',
    'Compare paired posture verbs: stellen/stehen, legen/liegen, setzen/sitzen, hängen (movement vs. static rest).',
    'Abstract idioms with über and auf frequently default to Accusative (auf jemanden warten, über ein Thema diskutieren).',
  ],
  'gu-b1-adjective-endings': [
    'After definite articles (der/die/das/dieser/jeder), adjectives take weak -e or -en endings (-e only in nom. sg. and fem./neut. acc. sg.).',
    'With NO article (zero article), the adjective itself carries the strong gender/case marker (kaltes Wasser, mit frischem Brot).',
    'Adjectives ending in -el drop the -e- when inflected ("dunkel" → "ein dunkles Zimmer"); "hoch" shifts to "hoh-" ("ein hohes Haus").',
  ],
  'gu-b1-reflexives-infinitives': [
    'When a verb takes both a person and a direct object (sich die Hände waschen, sich einen Film ansehen), the reflexive pronoun shifts to Dative ("mir/dir").',
    'Most verbs can take a "zu + Infinitiv" clause after a comma; separable verbs insert -zu- inside ("vorzubereiten", "anzufangen").',
    'Use "um ... zu" when the main clause and purpose clause share the exact same subject; otherwise use "damit".',
  ],
  'gu-b2-relative-clauses': [
    'Every relative clause is enclosed in commas and pushes its conjugated verb to the final position.',
    'Gender and number match the antecedent noun outside the clause, while case is governed solely by the verb or preposition inside the clause.',
    'Use "was" instead of "das" after indefinite pronouns (alles, nichts, etwas) or when referring back to an entire preceding clause.',
  ],
  'gu-b2-passive-voice': [
    'Vorgangspassiv (werden + Partizip II) emphasizes the ongoing action; Zustandspassiv (sein + Partizip II) describes the resulting state.',
    'Use "von" for a personal/active agent and "durch" for a cause, instrument, or abstract means.',
    'In impersonal passive clauses with no subject ("Hier wird nicht geraucht"), drop placeholder "es" whenever another element stands in Position 1.',
  ],
  'gu-b2-subjunctive-ii-polite': [
    'Prefer true Konjunktiv II forms (hätte, wäre, könnte, dürfte, müsste, sollte, gäbe) over "würde" for high-frequency and modal verbs.',
    'Adding modal particles such as "eigentlich" or "vielleicht" makes formal requests sound polite rather than abrupt.',
    'For hypothetical past wishes, pair hätte/wäre + Partizip II ("Hätte ich mehr Zeit gehabt...").',
  ],
  'gu-b2-word-formation-genitive': [
    'Masculine and neuter singular nouns add -(e)s in the Genitive (des Tages, des Ergebnisses), while feminine and plural nouns remain unchanged.',
    'Nominal suffixes tell you gender cleanly: -ung/-heit/-keit/-schaft/-ion → die; -chen/-lein/-ment → das.',
    'Written B2–C2 prose requires Genitive after wegen, während, trotz, statt, aufgrund, and hinsichtlich.',
  ],
  'gu-c1-konjunktiv-1': [
    'Use Konjunktiv I whenever the 3rd-person singular (er/sie/es) differs cleanly from Indikativ (er habe, er komme, er sei, er wisse).',
    'Fall back to Konjunktiv II (sie hätten, sie kämen) whenever Konjunktiv I looks identical to Indikativ Präsens (common in wir/sie plural).',
    'In extended news summaries, sustain Konjunktiv I across consecutive sentences to mark reported speech without repeating "sagte er".',
  ],
  'gu-c1-passiversatzformen': [
    '"sein + zu + Infinitiv" conveys passive obligation or capability depending on context ("Die Frist ist einzuhalten" = must; "Das ist leicht zu lösen" = can).',
    '"sich lassen + Infinitiv" consistently expresses possibility ("Der Fehler lässt sich leicht beheben").',
    'Adjectives ending in -bar and -lich derived from transitive verbs neatly replace whole passive modal clauses.',
  ],
  'gu-c1-konnektoren-nomen-verb': [
    'Subordinating connectors (obgleich, zumal, sofern, indem) send the finite verb to the end; adverbial connectors (infolgedessen, dennoch, hingegen) keep the finite verb in Position 2.',
    'Distinguish "indem" (by means of doing X) from "während" (time overlap or contrast).',
    'Memorize article & preposition patterns inside Nomen-Verb-Verbindungen ("in Betracht ziehen", "einen Beitrag leisten", "Stellung nehmen zu").',
  ],
  'gu-c1-konjunktiv-2-past': [
    'Past counterfactual conditionals with modal verbs stack two infinitives at the end: hätte + Infinitiv + Modal-Infinitiv ("Wir hätten früher fahren sollen").',
    'Omitting "wenn" triggers verb-first inversion ("Wäre das Budget genehmigt worden, hätte man...").',
    'als ob / als wenn place the verb at the end, whereas bare "als" puts the finite verb directly after the comma.',
  ],
  'gu-c2-partizipialattribute': [
    'Keep adverbs, complements, and prepositional objects strictly inside the noun bracket between article and participle ending.',
    'Use Partizip I (-end) for active/ongoing modifiers ("die rasant wachsende Stadt") and Partizip II for completed/passive states ("das verabschiedete Gesetz").',
    'Gerundive "zu + Partizip I" inside a noun phrase denotes passive obligation ("die bis Freitag zu klärenden Punkte").',
  ],
  'gu-c2-nominalstil-verbalstil': [
    'Map subordinating conjunctions to exact prepositions: weil → aufgrund (+Gen); obwohl → trotz (+Gen); damit → zwecks (+Gen) / zur (+Dat); wenn → bei (+Dat).',
    'Watch valency shifts during nominalization: direct objects often transform into post-nominal Genitive attributes ("die Analyse der Daten").',
    'Combine concise Nominalstil headings with flowing Verbalstil body sentences for readable academic and legal German.',
  ],
  'gu-c2-modalpartikeln': [
    'Modal particles always occupy the Mittelfeld after personal pronouns/known info (Thema) and before focus elements or negation (Rhema).',
    'Stress reverses pragmatic force: unstressed "doch" appeals to shared agreement; stressed "DOCH" contradicts a negative claim.',
    'Particles like "ja", "eben/halt", and "wohl" are essential for natural spoken nuance and epistemic shading.',
  ],
  'gu-c2-complex-syntax-subjektive-modale': [
    'Epistemic modals show degree of speaker certainty: muss (near certainty) > dürfte (strong likelihood) > könnte/mag (possibility).',
    'sollen + Infinitiv attributes a claim to outside sources/rumors; wollen + Infinitiv marks the subject’s own unproven claim.',
    'Futur II (wird + Partizip II + haben/sein) commonly expresses strong conjecture about a completed past event ("Sie wird den Termin vergessen haben").',
  ],
};
