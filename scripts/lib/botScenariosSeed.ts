import type { BotScenario } from '../../src/types/content.ts';

export const BOT_SCENARIOS_SEED: BotScenario[] = [
  // ======================== A1 ========================
  {
    id: 'meeting-greeting',
    title: 'Kennenlernen (Meeting & Greeting)',
    level: 'A1',
    description:
      'Introduce yourself, ask how someone is doing, and explain why you are learning German.',
    sourceRef: 'note4/subnote1/Chapter 3- Meeting and Greeting- Guten Tag!.md',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Hallo! Ich heiße Lukas. Wie heißt du?',
        botTextEn: 'Hello! My name is Lukas. What is your name?',
        hints: ['Answer with "Ich heiße ..." or "Mein Name ist ...".'],
        expectedPatterns: ['ich heiße', 'ich heisse', 'mein name', 'ich bin', 'hallo'],
        quickReplies: ['Hallo! Ich heiße Alex.', 'Mein Name ist Sara.', 'Ich bin Sam.'],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Freut mich! Wie geht es dir heute?',
        botTextEn: 'Nice to meet you! How are you today?',
        hints: ['Common answers: "Mir geht es gut, danke!" or "Sehr gut, und dir?"'],
        expectedPatterns: ['gut', 'sehr gut', 'danke', 'prima', 'super', 'es geht', 'müde'],
        quickReplies: [
          'Mir geht es gut, danke! Und dir?',
          'Sehr gut, danke!',
          'Es geht so, ich bin etwas müde.',
        ],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Mir geht es auch prima. Woher kommst du und warum lernst du Deutsch?',
        botTextEn: 'I am doing great too. Where are you from and why are you learning German?',
        hints: ['Use "Ich komme aus ..." and "Ich lerne Deutsch für ...".'],
        expectedPatterns: ['komme aus', 'aus', 'lerne', 'deutsch', 'studium', 'arbeit', 'reise'],
        quickReplies: [
          'Ich komme aus Indien und lerne Deutsch für mein Studium.',
          'Ich lerne Deutsch für die Arbeit.',
        ],
        nextStepId: null,
      },
    ],
  },
  {
    id: 'cafe-ordering',
    title: 'Im Café bestellen (Ordering at a Café)',
    level: 'A1',
    description:
      'Practice polite ordering, food & drink vocabulary, and asking for the bill.',
    sourceRef: 'note4/subnote1/Chapter 7- Dining Out and Buying Food- Guten Appetit!.md',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Guten Tag! Herzlich willkommen im Café. Was möchten Sie trinken?',
        botTextEn: 'Good day! Welcome to the café. What would you like to drink?',
        hints: [
          'Use "Ich möchte..." or "Einen Kaffee, bitte."',
          'Kaffee is masculine → "einen Kaffee" in the accusative.',
        ],
        expectedPatterns: ['kaffee', 'tee', 'wasser', 'möchte', 'bitte', 'ein'],
        quickReplies: [
          'Ich möchte einen Kaffee, bitte.',
          'Einen Tee mit Zitrone, bitte.',
          'Ein Wasser, bitte.',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Sehr gern! Möchten Sie auch etwas essen, zum Beispiel ein Stück Kuchen?',
        botTextEn: 'Gladly! Would you also like something to eat, for example a piece of cake?',
        hints: ['Reply "Ja, ein Stück Apfelkuchen..." or "Nein, danke."'],
        expectedPatterns: ['ja', 'nein', 'danke', 'kuchen', 'brötchen', 'gern', 'bitte'],
        quickReplies: [
          'Ja, ein Stück Apfelkuchen, bitte.',
          'Nein, danke. Nur den Kaffee.',
          'Haben Sie ein Käsebrötchen?',
        ],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Hier bitte, guten Appetit! Möchten Sie später bezahlen?',
        botTextEn: 'Here you go, enjoy your meal! Would you like to pay later?',
        hints: ['Ask for the bill with "Die Rechnung, bitte" or "Ich möchte zahlen."'],
        expectedPatterns: ['rechnung', 'zahlen', 'bezahlen', 'danke', 'später', 'bitte'],
        quickReplies: [
          'Danke! Die Rechnung, bitte.',
          'Ich möchte gleich bezahlen, bitte.',
        ],
        nextStepId: null,
      },
    ],
  },
  {
    id: 'shopping-market',
    title: 'Einkaufen im Geschäft (Shopping & Prices)',
    level: 'A1',
    description:
      'Ask for sizes, check prices, and pay at a clothing shop or market.',
    sourceRef: 'note4/subnote1/Chapter 6- Shopping Simplified.md',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Guten Tag! Kann ich Ihnen helfen? Was suchen Sie heute?',
        botTextEn: 'Good day! May I help you? What are you looking for today?',
        hints: ['Say "Ich suche eine Jacke / einen Pullover / Schuhe."'],
        expectedPatterns: ['suche', 'möchte', 'jacke', 'pullover', 'hemd', 'schuhe', 'bitte'],
        quickReplies: [
          'Ich suche eine warme Jacke.',
          'Ich möchte einen blauen Pullover kaufen.',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Gerne! Welche Größe haben Sie und welche Farbe gefällt Ihnen?',
        botTextEn: 'Gladly! What size are you and which color do you like?',
        hints: ['Use "Ich habe Größe M / 38" and a color like "blau" or "schwarz".'],
        expectedPatterns: ['größe', 'groesse', 'klein', 'mittel', 'groß', 'blau', 'schwarz', 'grün', 'rot'],
        quickReplies: [
          'Ich habe Größe M und mag Dunkelblau.',
          'Größe 38 in Schwarz, bitte.',
        ],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Diese hier passt perfekt. Möchten Sie bar oder mit Karte zahlen?',
        botTextEn: 'This one fits great. Would you like to pay in cash or by card?',
        hints: ['Say "Mit Karte, bitte" or "Ich zahle bar."'],
        expectedPatterns: ['karte', 'bar', 'zahlen', 'kostet', 'bitte', 'danke'],
        quickReplies: [
          'Mit Karte, bitte. Vielen Dank!',
          'Ich zahle bar, bitte.',
        ],
        nextStepId: null,
      },
    ],
  },

  // ======================== A2 ========================
  {
    id: 'train-station',
    title: 'Am Bahnhof (Buying a Train Ticket)',
    level: 'A2',
    description:
      'Buy a train ticket, choose one-way vs. round-trip, and confirm departure platform.',
    sourceRef: 'note4/subnote2/Chapter 5- Getting Around.md',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Guten Tag! Wohin möchten Sie heute fahren?',
        botTextEn: 'Good day! Where would you like to travel today?',
        hints: ['Use "Ich möchte nach [Stadt] fahren" (e.g., Berlin, München).'],
        expectedPatterns: ['nach', 'berlin', 'münchen', 'hamburg', 'frankfurt', 'fahrkarte', 'ticket'],
        quickReplies: [
          'Ich möchte nach München fahren.',
          'Eine Fahrkarte nach Berlin, bitte.',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Möchten Sie eine einfache Fahrt oder hin und zurück?',
        botTextEn: 'Would you like a one-way ticket or round trip?',
        hints: ['Say "einfach" (one-way) or "hin und zurück" (round trip).'],
        expectedPatterns: ['einfach', 'hin', 'zurück', 'bitte'],
        quickReplies: ['Hin und zurück, bitte.', 'Nur eine einfache Fahrt, bitte.'],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Alles klar. Der nächste ICE fährt um 14:20 Uhr ab. Haben Sie noch eine Frage?',
        botTextEn: 'All right. The next ICE departs at 14:20. Do you have any other question?',
        hints: ['Ask "Auf welchem Gleis fährt der Zug ab?" or thank the agent.'],
        expectedPatterns: ['gleis', 'ja', 'welchem', 'danke', 'bitte', 'umsteigen'],
        quickReplies: [
          'Ja, auf welchem Gleis fährt der Zug ab?',
          'Muss ich unterwegs umsteigen?',
        ],
        nextStepId: null,
      },
    ],
  },
  {
    id: 'doctor-emergency',
    title: 'Beim Arzt (Health & Emergencies)',
    level: 'A2',
    description:
      'Describe symptoms, specify duration with "seit", and ask for the pharmacy.',
    sourceRef: 'note4/subnote2/Chapter 6- Handling Emergencies- Hilfe!.md',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Guten Tag! Was fehlt Ihnen? Wie kann ich Ihnen helfen?',
        botTextEn: 'Good day! What is wrong? How can I help you?',
        hints: ['Use "Ich habe Kopfschmerzen / Fieber" or "Mein Hals tut weh."'],
        expectedPatterns: ['schmerzen', 'weh', 'fieber', 'husten', 'krank', 'hilfe', 'erkältet'],
        quickReplies: [
          'Ich habe Kopfschmerzen und Fieber.',
          'Mein Hals tut weh.',
          'Ich bin stark erkältet.',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Seit wann haben Sie diese Beschwerden?',
        botTextEn: 'Since when have you had these symptoms?',
        hints: ['Remember: "seit" takes the dative ("Seit zwei Tagen", "Seit gestern").'],
        expectedPatterns: ['seit', 'gestern', 'heute', 'tag', 'tagen', 'woche'],
        quickReplies: ['Seit gestern Abend.', 'Seit zwei Tagen.', 'Seit heute Morgen.'],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Verstanden. Trinken Sie viel Wasser und ruhen Sie sich aus. Hier ist Ihr Rezept.',
        botTextEn: 'Understood. Drink plenty of water and rest. Here is your prescription.',
        hints: ['Ask "Wo ist die nächste Apotheke?" or say "Vielen Dank!"'],
        expectedPatterns: ['danke', 'vielen dank', 'wiedersehen', 'apotheke', 'wo'],
        quickReplies: [
          'Vielen Dank! Wo ist die nächste Apotheke?',
          'Danke schön, auf Wiedersehen!',
        ],
        nextStepId: null,
      },
    ],
  },
  {
    id: 'hotel-checkin',
    title: 'Im Hotel einchecken (Hotel Check-in)',
    level: 'A2',
    description:
      'Confirm a room reservation, ask about breakfast times, and request Wi-Fi info.',
    sourceRef: 'note4/subnote2/Chapter 4- Finding a Place to Stay- Gute Nacht!.md',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Guten Abend und herzlich willkommen im Hotel Sonne! Haben Sie reserviert?',
        botTextEn: 'Good evening and welcome to Hotel Sonne! Do you have a reservation?',
        hints: ['Say "Ja, ich habe ein Zimmer auf den Namen ... reserviert."'],
        expectedPatterns: ['ja', 'reserviert', 'zimmer', 'namen', 'einzelzimmer', 'doppelzimmer'],
        quickReplies: [
          'Ja, ich habe ein Einzelzimmer auf meinen Namen reserviert.',
          'Ja, für drei Nächte bitte.',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Perfekt, ich habe Ihre Buchung gefunden. Wann möchten Sie frühstücken?',
        botTextEn: 'Perfect, I found your booking. When would you like breakfast?',
        hints: ['Use "Von ... bis ..." or "Um acht Uhr" or ask if breakfast is included.'],
        expectedPatterns: ['uhr', 'morgen', 'inklusive', 'wann', 'frühstück', 'acht', 'neun'],
        quickReplies: [
          'Ist das Frühstück im Preis inklusive?',
          'Um acht Uhr morgens, bitte.',
        ],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Ja, das Frühstücksbuffet ist von 7 bis 10 Uhr geöffnet. Hier ist Ihre Zimmerkarte.',
        botTextEn: 'Yes, the breakfast buffet is open from 7 to 10. Here is your room keycard.',
        hints: ['Ask for the Wi-Fi password ("Wie ist das WLAN-Passwort?") or thank them.'],
        expectedPatterns: ['wlan', 'passwort', 'aufzug', 'danke', 'vielen dank'],
        quickReplies: [
          'Danke! Wie ist das WLAN-Passwort?',
          'Vielen Dank und gute Nacht!',
        ],
        nextStepId: null,
      },
    ],
  },

  // ======================== B1 ========================
  {
    id: 'apartment-viewing',
    title: 'Wohnungssuche (Apartment Viewing)',
    level: 'B1',
    description:
      'Ask a landlord about warm vs. cold rent, utilities (Nebenkosten), and public transit.',
    sourceRef: 'note6/das Haus - house 58.md',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Hallo! Schön, dass Sie zur Wohnungsbesichtigung gekommen sind. Wie gefällt Ihnen das Wohnzimmer?',
        botTextEn: 'Hello! Glad you came to the apartment viewing. How do you like the living room?',
        hints: ['Describe the room ("hell", "geräumig", "ruhig") using "weil" or "denn".'],
        expectedPatterns: ['hell', 'groß', 'schön', 'gefällt', 'ruhig', 'balkon', 'weil'],
        quickReplies: [
          'Es gefällt mir sehr gut, weil es so hell und ruhig ist.',
          'Der Balkon ist wirklich schön!',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Die Kaltmiete beträgt 850 Euro. Haben Sie Fragen zu den Nebenkosten oder der Kaution?',
        botTextEn: 'The base rent is 850 euros. Do you have questions about utilities or the deposit?',
        hints: ['Ask "Wie hoch sind die Nebenkosten?" or "Ist die Heizung inklusive?"'],
        expectedPatterns: ['nebenkosten', 'warmmiete', 'kaution', 'heizung', 'hoch', 'inklusive'],
        quickReplies: [
          'Wie hoch sind die Nebenkosten pro Monat?',
          'Wie viel beträgt die Kaution?',
        ],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Die Nebenkosten liegen bei 180 Euro inklusive Heizung. Wann könnten Sie einziehen?',
        botTextEn: 'Utilities are around 180 euros including heating. When could you move in?',
        hints: ['Use "Ich könnte ab dem ersten ... einziehen."'],
        expectedPatterns: ['ab', 'einziehen', 'monat', 'oktober', 'sofort', 'könnte'],
        quickReplies: [
          'Ich könnte ab dem nächsten Monat einziehen.',
          'Ab sofort wäre für mich ideal!',
        ],
        nextStepId: null,
      },
    ],
  },
  {
    id: 'weekend-excursion',
    title: 'Wochenendausflug planen (Planning a Trip)',
    level: 'B1',
    description:
      'Discuss weekend plans, suggest activities using "sollen/wollen", and agree on meeting times.',
    sourceRef: 'notes1/AN EXCURSION TO THE AMMERSEE.md',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Am Samstag soll das Wetter sonnig werden! Hast du Lust auf einen Ausflug an den Ammersee?',
        botTextEn: 'The weather is supposed to be sunny on Saturday! Feel like a trip to Lake Ammersee?',
        hints: ['Agree enthusiastically and ask how you will get there ("Fahren wir mit der S-Bahn?").'],
        expectedPatterns: ['lust', 'gern', 'super', 'idee', 'bahn', 'zug', 'auto', 'wann'],
        quickReplies: [
          'Ja, super Idee! Fahren wir mit der S-Bahn?',
          'Sehr gern! Was sollen wir mitnehmen?',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Mit der S-Bahn dauert es nur 45 Minuten. Wollen wir dort wandern gehen oder ein Boot mieten?',
        botTextEn: 'By S-Bahn it only takes 45 minutes. Should we go hiking there or rent a boat?',
        hints: ['Express a preference with "lieber" or combine both ideas!'],
        expectedPatterns: ['wandern', 'boot', 'lieber', 'beides', 'schwimmen', 'essen', 'dann'],
        quickReplies: [
          'Lass uns zuerst wandern gehen und danach ein Boot mieten!',
          'Ich würde lieber am Ufer spazieren gehen.',
        ],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Klingt perfekt! Wann treffen wir uns am Hauptbahnhof?',
        botTextEn: 'Sounds perfect! When should we meet at the main station?',
        hints: ['Suggest a time with "Treffen wir uns um ... Uhr?"'],
        expectedPatterns: ['uhr', 'treffen', 'morgens', 'neun', 'zehn', 'gleis', 'passts', 'passt'],
        quickReplies: [
          'Treffen wir uns um 9:30 Uhr am Gleis 12?',
          'Um zehn Uhr passt mir gut!',
        ],
        nextStepId: null,
      },
    ],
  },

  // ======================== B2 ========================
  {
    id: 'job-interview',
    title: 'Vorstellungsgespräch (Job Interview Intro)',
    level: 'B2',
    description:
      'Present your academic/work background, describe strengths, and ask thoughtful team questions.',
    sourceRef: 'note4/subnote1/Chapter 5- Talking Telecommunications, Business, and Current Events.md',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Guten Tag! Vielen Dank für Ihre Bewerbung. Könnten Sie uns kurz Ihren beruflichen Werdegang schildern?',
        botTextEn: 'Good day! Thank you for your application. Could you briefly outline your background?',
        hints: ['Mention your degree ("Studium"), experience ("Erfahrung"), and motivation.'],
        expectedPatterns: ['studium', 'studiert', 'erfahrung', 'gearbeitet', 'bereich', 'projekt', 'absolviert'],
        quickReplies: [
          'Ich habe Informatik studiert und bereits zwei Jahre Projekterfahrung gesammelt.',
          'Während meines Studiums habe ich mehrere Praktika in diesem Bereich absolviert.',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Sehr beeindruckend. Welche Stärken bringen Sie besonders für unsere Teamarbeit mit?',
        botTextEn: 'Very impressive. What strengths do you especially bring to our teamwork?',
        hints: ['Highlight reliability, problem-solving, or communication ("Zuverlässigkeit", "Teamfähigkeit").'],
        expectedPatterns: ['stärke', 'team', 'zuverlässig', 'kommunikation', 'lösung', 'lernen', 'strukturiert'],
        quickReplies: [
          'Ich arbeite sehr strukturiert und kommuniziere offen im Team.',
          'Zu meinen Stärken zählen schnelle Auffassungsgabe und Zuverlässigkeit.',
        ],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Das passt gut zu unserer Abteilung. Welche Fragen haben Sie noch an uns?',
        botTextEn: 'That fits our department well. What questions do you have for us?',
        hints: ['Ask about onboarding ("Einarbeitung"), team structure, or upcoming projects.'],
        expectedPatterns: ['einarbeitung', 'team', 'projekte', 'aufgaben', 'weiterbildung', 'fragen'],
        quickReplies: [
          'Wie sieht die Einarbeitung in den ersten Monaten aus?',
          'An welchen Projekten arbeitet das Team derzeit?',
        ],
        nextStepId: null,
      },
    ],
  },
  {
    id: 'polite-complaint',
    title: 'Reklamation & Umtausch (Polite Complaint)',
    level: 'B2',
    description:
      'Report a defective product politely using formal "Sie", explain the issue, and request a solution.',
    sourceRef: 'note4/subnote1/Chapter 6- Shopping Simplified.md',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Guten Tag am Kundenservice! Womit kann ich Ihnen heute behilflich sein?',
        botTextEn: 'Good day at customer service! How may I assist you today?',
        hints: ['Explain politely that an item you bought is defective ("funktioniert nicht" / "beschädigt").'],
        expectedPatterns: ['reklamieren', 'defekt', 'funktioniert', 'kaputt', 'beschädigt', 'umtauschen', 'gekauft'],
        quickReplies: [
          'Ich habe gestern diese Kopfhörer gekauft, aber leider funktioniert eine Seite nicht.',
          'Ich möchte dieses Gerät reklamieren, da es beschädigt geliefert wurde.',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Das tut mir sehr leid! Haben Sie den Kassenbon oder die Bestellnummer dabei?',
        botTextEn: 'I am very sorry about that! Do you have the receipt or order number with you?',
        hints: ['Confirm you have the receipt ("Kassenbon" / "Rechnung") and state your preference.'],
        expectedPatterns: ['ja', 'hier', 'kassenbon', 'quittung', 'rechnung', 'bestellnummer', 'umtauschen', 'geld'],
        quickReplies: [
          'Ja, hier ist der Kassenbon. Ich hätte gern ein neues Gerät oder eine Erstattung.',
          'Ja, ich habe die Rechnung dabei und würde es gern umtauschen.',
        ],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Selbstverständlich! Wir können den Artikel sofort umtauschen oder den Betrag erstatten. Was ist Ihnen lieber?',
        botTextEn: 'Of course! We can exchange the item immediately or refund the amount. Which do you prefer?',
        hints: ['Use "Ich hätte lieber..." or "Ein Umtausch wäre mir am liebsten."'],
        expectedPatterns: ['umtausch', 'erstattung', 'zurück', 'neues', 'lieber', 'danke'],
        quickReplies: [
          'Ein direkter Umtausch wäre mir am liebsten, vielen Dank!',
          'Ich hätte lieber eine Erstattung auf meine Karte, bitte.',
        ],
        nextStepId: null,
      },
    ],
  },

  // ======================== C1 ========================
  {
    id: 'academic-thesis-debate',
    title: 'Wissenschaftliche Diskussion (Debate with Konnektoren)',
    level: 'C1',
    description:
      'Defend a nuanced position on remote work and digitalization using C1 Konnektoren and Nomen-Verb-Verbindungen.',
    sourceRef: 'scripts/data/c1C2VocabSeed.ts',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Im Seminar diskutieren wir heute über Homeoffice. Wie schätzen Sie die Vor- und Nachteile ein?',
        botTextEn: 'In today’s seminar we are discussing remote work. How do you assess the pros and cons?',
        hints: [
          'Use "einerseits ... andererseits" or "insofern, als...".',
          'Try a Nomen-Verb phrase like "Einfluss ausüben" or "in Betracht ziehen".',
        ],
        expectedPatterns: ['einerseits', 'andererseits', 'insofern', 'darüber hinaus', 'allerdings', 'flexibilität', 'austausch'],
        quickReplies: [
          'Einerseits steigert Homeoffice die Flexibilität, andererseits erschwert es den informellen Austausch.',
          'Meiner Ansicht nach ist es insofern vorteilhaft, als Pendelzeiten entfallen.',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Ein guter Punkt! Einige Kritiker behaupten jedoch, die Produktivität leide darunter. Was entgegnen Sie?',
        botTextEn: 'Good point! However, some critics claim productivity suffers. How do you counter that?',
        hints: ['Use concessive connectors like "nichtsdestotrotz", "dennoch", or "widerlegen".'],
        expectedPatterns: ['nichtsdestotrotz', 'dennoch', 'hingegen', 'studie', 'widerlegen', 'belegen', 'in frage'],
        quickReplies: [
          'Diese Annahme lässt sich durch aktuelle Studien widerlegen; nichtsdestotrotz braucht es klare Regeln.',
          'Ich stelle diese Kritik in Frage, zumal viele Teams eigenverantwortlicher arbeiten.',
        ],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Welche Schlussfolgerung ziehen Sie abschließend für Unternehmen?',
        botTextEn: 'What conclusion do you draw in closing for companies?',
        hints: ['Use "infolgedessen", "eine Entscheidung treffen", or "Kompromiss eingehen".'],
        expectedPatterns: ['infolgedessen', 'schlussfolgerung', 'kompromiss', 'entscheidung', 'hybrid', 'verantwortung', 'wert'],
        quickReplies: [
          'Infolgedessen sollten Unternehmen auf hybride Modelle setzen und klare Entscheidungen treffen.',
          'Es gilt, einen ausgewogenen Kompromiss einzugehen und Vertrauen unter Beweis zu stellen.',
        ],
        nextStepId: null,
      },
    ],
  },

  // ======================== C2 ========================
  {
    id: 'workplace-negotiation',
    title: 'Verhandlung & Stellungnahme (C2 Nuance & Konjunktiv)',
    level: 'C2',
    description:
      'Navigate a formal project review using Konjunktiv I/II, Passiversatzformen, and C2 idioms/register.',
    sourceRef: 'scripts/data/c1C2LessonsSeed.ts',
    steps: [
      {
        id: 'step-1',
        botTextDe: 'Die Geschäftsführung teilte mit, das Budget sei ausgeschöpft. Wie nehmen Sie zu diesem Sachverhalt Stellung?',
        botTextEn: 'Management stated the budget is exhausted. How do you respond to this state of affairs?',
        hints: [
          'Try "außer Acht lassen", "Rechnung tragen", or a Passiversatzform like "lässt sich lösen".',
        ],
        expectedPatterns: ['rechnung', 'außer acht', 'ausser acht', 'lässt sich', 'laesst sich', 'betracht', 'sachverhalt', 'stellung'],
        quickReplies: [
          'Wir dürfen die langfristigen Folgen nicht außer Acht lassen; das Problem lässt sich durch Priorisierung lösen.',
          'Es gilt, den neuen Rahmenbedingungen Rechnung zu tragen und Alternativen in Betracht zu ziehen.',
        ],
        nextStepId: 'step-2',
      },
      {
        id: 'step-2',
        botTextDe: 'Stimmt. Rückblickend: Was hätte man in der Planungsphase anders handhaben müssen?',
        botTextEn: 'True. Looking back: what should have been handled differently in the planning phase?',
        hints: ['Use past Konjunktiv II (or wenn-omission: "Hätte man früher...").'],
        expectedPatterns: ['hätte', 'haette', 'wäre', 'waere', 'müssen', 'muessen', 'können', 'koennen', 'geprüft', 'geprueft'],
        quickReplies: [
          'Hätte man die Machbarkeit frühzeitiger geprüft, wären die Mehrkosten vermeidbar gewesen.',
          'Die Risiken hätten bereits im Vorfeld gründlicher erörtert werden müssen.',
        ],
        nextStepId: 'step-3',
      },
      {
        id: 'step-3',
        botTextDe: 'Dem stimme ich zu. Bringen wir unsere gemeinsame Empfehlung für den Vorstand auf den Punkt!',
        botTextEn: 'I agree. Let us summarize our joint recommendation for the executive board concisely!',
        hints: ['Use formal Nominalstil or C2 phrasing ("unverzichtbar", "gewährleisten", "umsetzung").'],
        expectedPatterns: ['gewährleisten', 'gewaehrleisten', 'unverzichtbar', 'umsetzung', 'maßnahme', 'massnahme', 'beachten', 'einzuhalten'],
        quickReplies: [
          'Zur Gewährleistung der Qualität ist eine schrittweise Umsetzung unter klaren Fristen unverzichtbar.',
          'Transparenz ist hierbei das A und O; alle Meilensteine sind konsequent einzuhalten.',
        ],
        nextStepId: null,
      },
    ],
  },
];
