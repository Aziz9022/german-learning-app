import type { CefrLevel } from '../../src/types/content.ts';

export interface AdvancedLessonSeed {
  id: string;
  title: string;
  order: number;
  cefr: Extract<CefrLevel, 'C1' | 'C2'>;
  summary: string;
  tags: string[];
  markdown: string;
}

export const ADVANCED_LESSONS_SEED: AdvancedLessonSeed[] = [
  {
    id: 'adv-konjunktiv-1',
    title: 'Konjunktiv I: Indirect Speech & Reported News (Indirekte Rede)',
    order: 1,
    cefr: 'C1',
    summary:
      'Use Konjunktiv I to report statements neutrally in journalism, academic writing, and formal summaries, including the Ersatzform rule.',
    tags: ['c1', 'konjunktiv-1', 'grammar'],
    markdown: `# Konjunktiv I — Indirekte Rede (Indirect Speech)

In German journalism, academic writing, and formal reports, **Konjunktiv I** signals that a statement is being reported neutrally without claiming it as your own fact.

## 1. Formation (Present Stem + Subjunctive I Endings)

Take the **infinitive stem** (even for irregular verbs like *haben*, *geben*, *wissen*) and add the Konjunktiv I endings: \`-e, -est, -e, -en, -et, -en\`. The verb **sein** has no \`-e\` in the 1st/3rd person singular:

| Pronoun | sein | haben | werden | können | kommen |
| --- | --- | --- | --- | --- | --- |
| ich | sei | habe* | werde* | könne | komme* |
| du | sei(e)st | habest | werdest | könnest | kommest |
| er / sie / es | **sei** | **habe** | **werde** | **könne** | **komme** |
| wir | seien | haben* | werden* | können* | kommen* |
| ihr | seiet | habet | werdet | könnet | kommet |
| sie / Sie | seien | haben* | werden* | können* | kommen* |

*Note: Asterisk (\`*\`) marks forms identical to Indikativ Präsens.*

## 2. The Ersatzform Rule (Replacing Ambiguous Forms)

Whenever a Konjunktiv I form is **identical to the indicative**, switch to **Konjunktiv II** (or **würde + Infinitiv** if Konjunktiv II is also identical to indicative past):

- Indicative: *Die Zeugen **sagen**, sie **haben** nichts gesehen.* (Ambiguous!)
- **Correct Reported Speech:** *Die Zeugen sagten, sie **hätten** nichts gesehen.* (Konjunktiv II replaces ambiguous *haben*)
- Singular (clear K-I): *Der Minister erklärte, das Gesetz **trete** bald in Kraft.*

## 3. Time Reference in Indirect Speech

| Time Relationship | Konjunktiv I Form | Example |
| --- | --- | --- |
| Simultaneous (present) | Präsens K-I | *Sie sagt, sie **arbeite** im Labor.* |
| Prior (past) | Perfekt K-I (*habe/sei* + Partizip II) | *Er betonte, er **habe** die Daten **geprüft**.* |
| Future | Futur I K-I (*werde* + Infinitiv) | *Sie kündigte an, man **werde** sparen.* |

> **Tip:** In indirect speech, **dass** is optional. Dropping *dass* puts the finite Konjunktiv I verb in **position 2** (*Er sagte, er sei krank*), which sounds natural and idiomatic at C1/C2.`,
  },
  {
    id: 'adv-konjunktiv-2-past',
    title: 'Konjunktiv II: Past, Hypothetical & Polite Nuance',
    order: 2,
    cefr: 'C1',
    summary:
      'Master counterfactual past clauses (hätte/wäre + Partizip II), modal double infinitives, als ob comparisons, and wenn-omission.',
    tags: ['c1', 'c2', 'konjunktiv-2', 'grammar'],
    markdown: `# Konjunktiv II — Past Counterfactuals & Nuanced Hypotheticals

Beyond polite requests (*Könnten Sie...*, *Ich hätte gern...*), C1/C2 German relies heavily on **Konjunktiv II Vergangenheit** to express unrealized past conditions, regrets, and hypothetical comparisons.

## 1. Past Counterfactual (Konjunktiv II der Vergangenheit)

Formula: **hätte / wäre** (conjugated) + **Partizip II** (at the end of the clause):

- *Wenn ich früher losgefahren **wäre**, **hätte** ich den Zug noch **erreicht**.*
  (If I had left earlier, I would still have caught the train.)
- *Ohne deine Hilfe **hätten** wir das Problem nicht **gelöst**.*

## 2. Modal Verbs in Past Subjunctive (Double Infinitive)

With modal verbs in the past subjunctive, **hätte** is always used as the auxiliary, and the **two infinitives** stand together at the end (even in subordinate clauses!):

- *Das **hättest** du mir früher **sagen müssen**!* (You should have told me that earlier!)
- *Ich weiß nicht, wie wir das besser **hätten machen können**.* (Notice *hätten* precedes the double infinitive in a subordinate clause!)

## 3. Omitting *wenn* (Uneingeleiteter Konditionalsatz)

At C1/C2, omitting **wenn** creates a crisp, elevated conditional clause by placing the finite Konjunktiv II verb in **position 1** (followed by *so* or *dann* in the main clause):

- *Mit wenn:* *Wenn ich das gewusst hätte, wäre ich geblieben.*
- **Without wenn:** ***Hätte** ich das gewusst, (so) wäre ich geblieben.*
- ***Wäre** die Studie größer angelegt gewesen, ließen sich klarere Schlüsse ziehen.*

## 4. Unreal Comparisons (*als ob / als wenn / als*)

- *Er tut so, **als ob** er alles **wüsste**.* (verb-final)
- *Er tut so, **als wüsste** er alles.* (without *ob* → verb directly after *als*!)`,
  },
  {
    id: 'adv-passiversatzformen',
    title: 'Passiv & Passiversatzformen (Passive Alternatives)',
    order: 3,
    cefr: 'C1',
    summary:
      'Replace heavy werden-passive chains with concise C1/C2 passive alternatives: sein + zu + Infinitiv, sich lassen, -bar/-lich, and Rezipientenpassiv.',
    tags: ['c1', 'passiv', 'grammar'],
    markdown: `# Passiv & Passiversatzformen (Passive Alternatives)

Academic and formal German strongly favors **Passiversatzformen** (passive substitutes) because they express modality (*can / must / should*) concisely without stacking passive auxiliaries.

## 1. Overview of Core Passive Substitutes

| Structure | Modal Nuance | Example | Equivalent Passive |
| --- | --- | --- | --- |
| **sein + zu + Infinitiv** | *müssen* / *können* | *Die Frist **ist einzuhalten**.* | *Die Frist muss eingehalten werden.* |
| **sich lassen + Infinitiv** | *können* | *Das Problem **lässt sich lösen**.* | *Das Problem kann gelöst werden.* |
| **Adjective in -bar / -lich** | *können* | *Das Wasser ist **trinkbar**.* | *Das Wasser kann getrunken werden.* |
| **es gilt + zu + Infinitiv** | *müssen* (urgent) | *Es **gilt**, Fehler **zu vermeiden**.* | *Fehler müssen vermieden werden.* |
| **bekommen / erhalten + Partizip II** | Recipient passive | *Sie **bekam** das Buch **geschenkt**.* | *Ihr wurde das Buch geschenkt.* |

## 2. Vorgangspassiv vs. Zustandspassiv

- **Vorgangspassiv** (*werden* + Partizip II) focuses on the **action/process**:
  *Die Tür **wird** um 18 Uhr **geschlossen**.* (Someone closes it at 18:00.)
- **Zustandspassiv** (*sein* + Partizip II) describes the **resulting state**:
  *Ab 18 Uhr **ist** die Tür **geschlossen**.* (It is in a closed state.)

## 3. *sein + zu + Infinitiv* for Necessity vs. Possibility

Context determines whether *sein + zu + Infinitiv* means "must be" or "can be":
- Obligation: *Diese Hinweise **sind** unbedingt **zu beachten**.* (must be observed)
- Possibility (often with *kaum / leicht / schwer*): *Seine Handschrift **ist** kaum **zu entziffern**.* (can hardly be deciphered)`,
  },
  {
    id: 'adv-partizipialattribute',
    title: 'Partizipialattribute & Relativsatz-Umformung',
    order: 4,
    cefr: 'C2',
    summary:
      'Unpack and build extended left-branching participle attributes (Partizip I vs. Partizip II) and convert them fluently into relative clauses.',
    tags: ['c2', 'partizip', 'academic', 'grammar'],
    markdown: `# Partizipialattribute (Extended Participle Modifiers)

One of the hallmarks of C1/C2 reading comprehension is the **erweitertes Partizipialattribut**: placing an entire descriptive phrase **between the article and the noun**.

## 1. Partizip I vs. Partizip II

| Type | Formation | Voice / Meaning | Example |
| --- | --- | --- | --- |
| **Partizip I** | Infinitive + **-d** + adj. ending | **Active / Simultaneous** | *der **laut bellende** Hund* (the dog that is barking loudly) |
| **Partizip II** | Participle II + adj. ending | **Passive / Completed** | *die **gestern getroffene** Entscheidung* (the decision that was made yesterday) |

## 2. Step-by-Step Conversion: Relative Clause ↔ Participle Attribute

**Relative Clause (Active):**
*Die Forscherin, **die seit Jahren an diesem Impfstoff arbeitet**, erhielt einen Preis.*

**Extended Participle Attribute:**
*Die **seit Jahren an diesem Impfstoff arbeitende** Forscherin erhielt einen Preis.*

**Relative Clause (Passive):**
*Das Gesetz, **das vom Parlament mit großer Mehrheit verabschiedet wurde**, tritt bald in Kraft.*

**Extended Participle Attribute:**
*Das **vom Parlament mit großer Mehrheit verabschiedete** Gesetz tritt bald in Kraft.*

## 3. Reading Strategy for Long Noun Brackets

When you encounter a long bracket between *der/die/das* and a noun:
1. Find the **article** (*die*).
2. Jump to the **head noun** (*Entscheidung*).
3. Read the **participle right before the noun** (*getroffene*).
4. Read the modifiers inside the bracket (*von der Kommission nach langer Debatte*).`,
  },
  {
    id: 'adv-nominalstil-verbalstil',
    title: 'Nominalstil vs. Verbalstil (Academic & Formal Rewriting)',
    order: 5,
    cefr: 'C2',
    summary:
      'Transform subordinate clauses (Verbalstil) into concise prepositional noun phrases (Nominalstil) using genitive prepositions and Funktionsverbgefüge.',
    tags: ['c2', 'nominalstil', 'academic', 'grammar'],
    markdown: `# Nominalstil vs. Verbalstil

Everyday spoken German prefers **Verbalstil** (clauses with *weil*, *obwohl*, *damit*, *wenn*). Legal, administrative, and academic German heavily uses **Nominalstil** (packing actions into nouns preceded by prepositions).

## 1. Core Clause-to-Phrase Transformations

| Relation | Verbalstil (Conjunction) | Nominalstil (Preposition + Case) |
| --- | --- | --- |
| **Causal** | ***Weil** es stark regnete*, blieben wir drinnen. | ***Wegen des starken Regens*** (G) / ***Aufgrund**...* |
| **Concessive** | ***Obwohl** die Kosten hoch sind*, bauen wir. | ***Trotz der hohen Kosten*** (G) / ***Ungeachtet**...* |
| **Temporal** | ***Bevor** die Sitzung beginnt*... | ***Vor Beginn** der Sitzung* (D + G) |
| **Temporal** | ***Während** man das System umbaut*... | ***Während des Umbaus** des Systems* (G) |
| **Final** | ***Damit** Energie gespart wird*... | ***Zur Einsparung** von Energie* / ***Zwecks**...* |
| **Conditional** | ***Wenn** das Gerät ausfällt*... | ***Bei Ausfall** des Geräts* (D) |

## 2. Nominalizing Verbs & Adjectives

- *verbessern* → *die **Verbesserung*** (feminine, *-ung*)
- *ankommen* → *die **Ankunft***
- *steigen* → *der **Anstieg***
- *pünktlich* → *die **Pünktlichkeit*** (feminine, *-keit*)

## 3. Balance & Clarity

While Nominalstil makes headlines and abstracts dense and precise, overusing noun chains (*Nominalitis*) hurts readability. Skilled C2 writers alternate intentionally between crisp Nominalstil summaries and clear Verbalstil explanations.`,
  },
  {
    id: 'adv-modalpartikeln',
    title: 'Modalpartikeln (doch, halt, eben, schon, bloß, mal, wohl, ja)',
    order: 6,
    cefr: 'C2',
    summary:
      'Decode and use German modal particles to convey speaker attitude, shared knowledge, urgency, resignation, and polite softening.',
    tags: ['c2', 'modalpartikeln', 'spoken', 'nuance'],
    markdown: `# Modalpartikeln (Flavoring Particles for Native Nuance)

**Modalpartikeln** (also called *Abtönungspartikeln*) carry little literal dictionary meaning on their own, yet they signal the speaker's emotion, expectation, or relationship with the listener. They almost always appear **unstressed in the middle field** (after the conjugated verb and pronouns).

## 1. Essential Modal Particles & Pragmatic Meaning

| Particle | Speaker Attitude | Example | Natural English Feel |
| --- | --- | --- | --- |
| **doch** | Reminder of known fact; friendly encouragement | *Das weißt du **doch**!* / *Komm **doch** rein!* | You know that! / Do come on in! |
| **ja** | Surprise or shared obvious fact | *Das ist **ja** fantastisch!* | Why, that's fantastic! |
| **halt / eben** | Resignation / unchangeable reality | *Das ist **halt** so.* | That's just how it is. |
| **mal** | Casual softening (makes requests lighter) | *Schau **mal** kurz her!* | Take a quick look here! |
| **schon** | Reassurance OR rhetorical skepticism | *Das wird **schon** klappen.* / *Wer weiß das **schon**?* | It'll work out fine. / Who even knows? |
| **bloß / nur** | Urgent warning or intense wish | *Mach **bloß** keinen Fehler!* | Whatever you do, don't make a mistake! |
| **wohl** | Supposition / probability | *Sie ist **wohl** noch im Büro.* | She's probably still at the office. |
| **eigentlich** | Topic shift / genuine curiosity | *Wo wohnst du **eigentlich**?* | By the way, where do you actually live? |

## 2. Unstressed vs. Stressed Contrast

Notice how stress changes meaning:
- Unstressed: *Das ist **doch** nicht schwer.* (Come on, it's not hard!)
- **Stressed** (*DOCH!*): Contradicts a negative statement (*„Du kommst nicht?“ — „**Doch**!“* = Yes, I am!).

> **Word Order Rule:** Never place an unstressed modal particle in position 1 at the start of a sentence. Put it after the finite verb and personal pronouns (*Ich habe **dir doch** gesagt...*).`,
  },
];
