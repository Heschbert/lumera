/**
 * Was die Leute nebenbei sagen (#126): eigene Sprüche je Figur (`SOLO`) und kleine Wortwechsel zwischen
 * zwei Nachbarn (`PAIRS`: [wer, was, wer, was, …]). Ein Eintrag darf eine Bedingung haben:
 * [Flagge, Text] nur mit Flagge, ['!flagge', Text] nur ohne. Gesprochen wird in game/ambient.js.
 */
export const SOLO = {
  over: {
    brann: [
      'Neunundsiebzig Winter. Und immer noch kein Handschuh, der passt.',
      'Der Brunnen hat heute noch nichts gesagt. Beleidigt.',
      'Früher war mehr früher.',
      ['c0_night', 'Ich zähle abends die Fenster. Jede Nacht fehlt eins.'],
      ['c0_night', 'Welche Farbe hatte meine Tür? Sag nichts. Ich komm drauf.'],
    ],
    greta: [
      'Ein Huhn hat mich angesehen, als wüsste es was.',
      'Neun Eier. Eins davon war ein Stein. Danke, Pim.',
      'Wer das Tor offen lässt, fängt die Hühner. Regel seit immer.',
      ['c0_night', 'Seit der Nacht gackern sie leiser. Als hörten sie auf etwas.'],
    ],
    pim: [
      'Boden ist Lava! … Oh. Du stehst drin.',
      'Ich hab einen Stock. Das ist mein bester Stock.',
      'Wenn ich die Luft anhalte, sieht mich keiner.',
      'Herr Stroh hat gezwinkert. Ich schwör.',
      ['c0_night', 'Ich schlafe jetzt mit Licht. Nur wegen Herrn Stroh.'],
    ],
    hadra: [
      'Der Hammer hat recht. Der Hammer hat immer recht.',
      'Wer „scharf genug“ sagt, war noch nie im Moor.',
      'Hör dir das an. Hörst du? Guter Stahl singt.',
      'Heute schon dreimal verbrannt. Guter Tag.',
    ],
    lienne: [
      '♪ Hm hm, la la … nein. Hm la. Ja!',
      'Eine Saite gerissen. Jetzt sind es nur noch traurige Lieder.',
      'Auf „Moor“ reimt sich „Ohr“. Und „verlor“.',
      ['c0_night', 'Alle wollen plötzlich leise Lieder. Ich spiele trotzdem laut.'],
    ],
    ulf: [
      'Der Tisch war stärker. Ich bin netter.',
      'Rechter Arm: Held. Linker Arm: Zuschauer.',
      'Noch einer? Keiner? Feiglinge. Sehr vernünftige Feiglinge.',
      ['c0_night', 'Gegen Nebel kann man nicht drücken. Das ist das Schlimme.'],
    ],
    oke: ['Drei Pfeile im Boot. Keiner davon meiner.', 'Der See ist tiefer als meine Taschen.'],
    sefa: [
      'Sand im Brot. Sand im Bett. Sand im Sand.',
      'Die Wüste nimmt nichts weg. Sie legt es nur woanders hin.',
    ],
    tamo: ['Ich lausche. Pst. … Nein, doch nichts.', 'Stein hat Geduld. Ich übe noch.'],
    frida: [
      'Meine Nase? Weiß nicht. Hab sie seit heute früh nicht mehr gespürt.',
      'Warm hier. Für Eis.',
    ],
    morra: [
      'Das Moor behält alles. Auch Schuhe. Vor allem Schuhe.',
      'Blubb. … Nicht ich. Das war es.',
    ],
    quill: [
      'Hier stand mal: „Betreten verboten“. Glaube ich. Oder „Willkommen“.',
      'Tausend Jahre alt. Und jemand hat „Bo war hier“ drübergeritzt.',
    ],
    nel: [
      'Nicht runtersehen. … Jetzt hast du runtergesehen.',
      'Wolke acht ist besetzt. Neun auch.',
    ],
    lina: ['Ich verstecke mich! Such mich nicht. Doch, such mich.'],
    bo: ['Ich war hier. Und da. Und da drüben auch.'],
    tiki: ['Der Frosch und ich, wir haben ein Geheimnis.'],
  },
  stone: {
    bruk: [
      'Bruk Häuptling. Bruk darf zuerst essen. Bruk darf auch zuerst sterben.',
      'Kein Feuer, lange Nacht. Lange Nacht, viele Augen.',
      'Bruk hört Wald. Wald hört Bruk.',
      ['st_end', 'Heute Nacht schläft Bruk. Nicht mit Speer. Mit Decke.'],
    ],
    ma: [
      'Suppe kalt. Suppe immer kalt. Kalte Suppe ist nasser Stein.',
      'Wer Knochen wirft, räumt Knochen auf!',
      ['st_end', 'Suppe warm! Alle still. So gut ist Suppe.'],
    ],
    hada: [
      'Hada baut Rad. Rad rund. Weiß noch nicht, wofür.',
      'Zack. Zack. Aua.',
      'Dieser Stein sagt nein. Hada fragt noch mal.',
      'Rund rollt. Hm. Hm!',
    ],
    li: [
      'Mammut hat fünf Beine. Li hat sich verzählt. Bleibt so.',
      'Nicht an Wand lehnen! … Jetzt bist du Mammut.',
      'Li malt Dunkel. Dunkel ist einfach. Nur viel.',
    ],
    gru: [
      'Gru trägt Stein nach da. Morgen trägt Gru Stein zurück.',
      'Gru hat Katze angebrüllt. Katze hat lauter gebrüllt.',
      'Stein schwer. Leben schwer. Gru schwerer.',
    ],
    pi: [
      'Pi hat Zahn verloren. Pi sucht Zahn. Pi hat Zahn verschluckt.',
      'Buh! … Du musst umfallen.',
      'Pi ist Säbelzahn! Rrr! Pi hat Hunger auf Beeren.',
    ],
  },
  anti: {
    zelle0: [
      'Elf Kämpfe gewonnen. Beim zwölften habe ich mich hingesetzt.',
      'Ich zähle keine Kämpfe mehr. Ich zähle Tage.',
    ],
    zelle1: [
      'Ich habe den Koloss jede Nacht gehört.',
      'Die Sonne. Ich hatte vergessen, dass sie warm ist.',
    ],
    zelle2: [
      'Talia hält den Schild immer noch zu tief.',
      'Schildträger? Lauf um sie herum, Junge.',
    ],
    mara: [
      'Oliven! Frisch, fett, fast geschenkt!',
      'Du drückst jede Frucht und kaufst keine. Ich sehe dich.',
      'Das Orakel hat mir Regen prophezeit. Im Laden.',
      [
        'an_sealed',
        'Seit die Flamme grau ist, zahlen alle, ohne zu feilschen. Das macht mir Angst.',
      ],
    ],
    brannos: [
      'Ich schmiede Helme. Und Pfannen. Vor allem Pfannen.',
      'Der Helm passt. Dein Kopf ist falsch.',
      'Heißer als der Tartaros hier. Und schlechter gelüftet.',
      'Wieder eine Delle. Wieder Gruon.',
    ],
    sophron: [
      'Ich weiß, dass ich nichts weiß. Aber ich weiß es besser als du.',
      'Wenn alle dasselbe denken, denkt keiner. Denke ich.',
      'Ist ein Fass noch ein Fass, wenn ein Philosoph drin wohnt?',
      ['an_mor', 'Heute Nacht hat jemand in der Arena gesungen. Schön. Und furchtbar allein.'],
    ],
    lia: [
      'Götter male ich mit krummer Nase. Hat sich noch keiner beschwert.',
      'Bleib so stehen! … Nein, vorhin war besser.',
      'Achill hat bei mir sechs Zehen. Merkt keiner.',
      'Rot, Schwarz, Rot, Schwarz. Ich träume schon in zwei Farben.',
    ],
    pimon: [
      'Omega! Ich bin am Ende. Vom Alphabet.',
      'Wer als Letzter am Brunnen ist, ist ein Zyklop!',
      'Das Orakel sagt, ich werde groß. Es hat nicht gesagt, wann.',
    ],
    gruon: [
      'Achtundvierzig. Neunundvierzig. … Achtundvierzig.',
      'Mein Arm hat heute seinen eigenen Namen verdient. Herkulina.',
      'Nicht hinter mir stehen, wenn ich werfe. Vor mir auch nicht.',
    ],
    judge: [
      'Ruhe auf den Rängen! … Hat noch nie gewirkt.',
      'Regeln sind einfach: Wer steht, hat recht.',
      ['an_arena', 'Dreißig Jahre Richter. So einen Kampf sieht man einmal.'],
    ],
    thea: [
      'Sieben Räte, neun Meinungen.',
      'Man wählt mich jedes Jahr. Ich frage mich auch, warum.',
    ],
    kassos: ['Weitergehen. Ja, du. Vor allem du.', 'Ich blinzle nicht. Das ist Training.'],
    talia0: [
      'Sand in den Sandalen, Blut am Schild. Ein Dienstag.',
      'Zwölf Kämpfe noch. Zähl nicht mit.',
    ],
  },
  sea: {
    leona: [
      'Zahnrad, Feder, Gebet. In dieser Reihenfolge.',
      'Wenn es explodiert, war es ein Versuch. Wenn nicht, war es Absicht.',
      'Wo ist die Schraube? … Ah. In meinem Haar.',
    ],
    sabia: [
      'Steigt, fällt, sinkt. Beim Preis wie beim Schiff.',
      'Pfeffer niest nicht. Käufer niesen. Wer niest, zahlt.',
      'Wer mit Gold winkt, hat zu wenig davon.',
    ],
    liana: [
      'Das ist kein Seeungeheuer. Das ist Kaffee. Glaube ich.',
      'Hier Wasser, da Wasser, dort … auch Wasser. Fertig.',
      'Norden ist da, wo ich zuletzt recht hatte.',
      'Ich habe einen Fleck Meer frei gelassen. Er wird jeden Tag größer.',
    ],
    brannelli: [
      'Eine Glocke lügt nie. Eine Kanone fragt nicht.',
      'Heiß, heißer, Augenbraue weg.',
      'Sie bestellen nur noch Kugeln. Keiner bestellt mehr Glocken.',
    ],
    grumo: [
      'Palstek, Webeleinstek, Buchstabensuppe. Ich kann alle.',
      'Auf See ist oben unten. An Land auch, nach drei Bechern.',
      ['!sea_end', 'Henk kommt heute. Sag ich jeden Tag. Heute aber wirklich.'],
    ],
    pimo: [
      'Land in Sicht! … Ich steh drauf.',
      'Ich kann schon bis zum Knie schwimmen.',
      'Wenn ich Kapitän bin, gibt es kein „Deck schrubben“. Nur „Deck“.',
    ],
    varga: ['Haltung. Auch wenn keiner hinsieht.', 'Ich höre die Glocke noch. Jede Nacht um vier.'],
    nerea: ['Die Lieder waren nie für euch Lebende.', 'Der Nebel hat ein gutes Gedächtnis.'],
    broder: ['Hart backbord, weicher Käse. So lernt man navigieren.'],
    henk: ['Trocken. Ich bin endlich trocken.'],
  },
  steam: {
    kumpel0: [
      'Zugemauert haben sie uns. Zugemauert.',
      'Ich fahre nie wieder ein. Morgen vielleicht.',
    ],
    kumpel1: [
      'Du bist der mit der Lore! Bremsen kannst du nicht.',
      'Vierzig Namen kennt jeder. Uns drei kennt keiner.',
    ],
    kumpel2: [
      'Hab dem Feuer mein Lied vorgesungen. Es mochte es nicht.',
      'Luft. Riech mal. Einfach nur Luft.',
    ],
    otto: [
      'Meine Uhr geht nach dem Turm. Der Turm geht nach meiner Uhr. Hm.',
      'Zug auf Gleis eins hat Verspätung. Etwa ein Jahr.',
      'Bitte zurücktreten! Von was? Vom Prinzip her!',
      'Vier Uhr elf. Eine gute Zeit. Pünktlicher war ich nie.',
    ],
    marlene: [
      'Zwanzig Webstühle, und jeder klemmt anders.',
      'Bei mir hat jede einen Namen. Bei Stahl hat jede eine Nummer.',
      'Suppe um zwölf. Wer pünktlich ist, bekommt Speck.',
    ],
    sabine: [
      'Fünf Uhr früh, und der Teig ist wacher als ich.',
      'Zwanzig Laibe gebacken. Ein Automat hat zugesehen. Sehr traurig zugesehen.',
      'Wer Hunger hat, zahlt morgen. Sagt es keinem.',
    ],
    lili: [
      'Stillhalten! … Noch zwanzig Sekunden. … Nicht atmen.',
      'Auf jedem Bild von der Fabrik sieht einer genau zu mir.',
      'Im Dunkeln entwickelt sich alles. Auch ich.',
    ],
    gruber: [
      'Samstags wasche ich mich. Sonntags erkennt mich keiner.',
      'Husten ist gut. Wer hustet, lebt.',
      'Unter Tage gibt es kein Wetter. Fehlt mir. Das Untertage.',
      'Der Kanarienvogel hat gekündigt.',
    ],
    fritz: [
      'Extrablatt! Nichts passiert! Lesen Sie, warum!',
      'Eine Zeitung, zwei Pfennig! Wahrheit kostet extra!',
      'Extrablatt! Baron bestreitet alles! Auch das!',
    ],
    wache: [
      'Hier gibt es nichts zu sehen. Ich hab nachgesehen.',
      'Mich ersetzt keine Maschine. Hat der Baron gesagt. Zweimal.',
    ],
    auto1: ['… Schicht … beginnt … Schicht … endet … nie …', '… wie … hieß … ich …'],
    arbeiter: [
      'Jemand hat meinen Namen gerufen. Da bin ich aufgewacht.',
      'Ich gewöhne mich noch an die Hände.',
      'Atmen. Komisch, was man alles vermisst.',
    ],
    hedda: [
      'Heureka! … Nein. Doch nicht. Aua.',
      'Wenn es summt, lebt es. Wenn es raucht, lebte es.',
    ],
  },
  elec: {
    dach0: [
      'Anton. Ich heiße Anton. Ich sage es mir vor.',
      'Dreißig Jahre Schornsteine. So dunkel war es nie.',
    ],
    dach1: [
      'Meine Wäsche hängt noch oben. Soll sie.',
      'Frag mich was. Irgendwas. Ich will wissen, ob ich es noch weiß.',
    ],
    dach2: ['Ich hab gar nicht geweint!', 'Mama sagt, du heißt Lio. Ich merk mir das.'],
    max: [
      'Letzte Reihe, bester Platz. Da sieht keiner, dass du weinst.',
      'Heute mit Klavier! Der Pianist hat die Noten vergessen. Alle.',
      'Bitte nicht mit dem Film reden. Er antwortet neuerdings.',
    ],
    hanne: [
      'Limo! Kalt! Zeitung! Von heute! Glaube ich.',
      'Der Bäcker hat mich heute gesiezt. Er ist mein Mann.',
      'Wer dreimal bezahlt, bekommt einmal zurück. So ehrlich bin ich noch.',
    ],
    lotte: [
      'Und eins und zwei und … was kam nach zwei?',
      'Nicht denken! Knie denken besser.',
      'Diese Schuhe haben mehr erlebt als du.',
    ],
    emil: [
      'Nächster Halt … Moment. Ich hab’s gleich.',
      'Zwanzig Jahre dieselbe Strecke. Heute eine neue Haltestelle. Kenn ich nicht.',
      'Bimm. Nur bimm. Das zweite spare ich.',
    ],
    kurt: [
      'Rausch … rausch … „Hier spricht“ … rausch. Weg.',
      'Da war eben jemand drin. Im Radio. Hat meinen Namen gesagt.',
      'Noch ein Draht, dann höre ich den Mond.',
    ],
    paula: [
      'Brumm! Höhenruder! Brumm! … Das bist du. Du bist das Höhenruder.',
      'Schweben ist nur Fallen mit Verspätung.',
      'Ich hab eine Glühbirne reingelegt. Sie hat geheult.',
    ],
    jupp: [
      'Drei Akkorde kann ich noch. Der Rest ist Gefühl.',
      'Klatscht ruhig! Ich vergess es gleich wieder.',
    ],
    rosa: [
      'Meine Geige braucht keinen Strom. Nur kalte Finger.',
      'Leiser spielen, Jupp. Die Lampen hören zu.',
      'Das Lied hat vier Strophen. Hatte.',
    ],
    frieda: ['Verbinde … verbinde … mit wem noch gleich?'],
  },
  city: {
    gleis0: [
      'Ich hab geträumt, mein Gesicht gehört jemand anderem.',
      'Bin wach. Bleib wach. Ganz einfach.',
    ],
    gleis1: [
      'Der Achtuhrzug kommt nicht mehr, junger Mann.',
      'Zweimal umgestiegen und trotzdem nie angekommen.',
    ],
    gleis2: ['Du warst zweimal da. Zweimal gleichzeitig.', 'Ich winke jetzt in keine Kamera mehr.'],
    ben: [
      'Bauzaun? Nur mit Code. Den hat der Computer. Der Computer spinnt.',
      'Fertigstellung: Frühjahr. Welches Frühjahr, steht da nicht.',
      'Vorsicht, frisch gestrichen. Seit 2019.',
      'Wir warten auf ein Rohr. Das Rohr wartet auf einen Stempel.',
    ],
    tom: [
      '„Bitte wenden.“ Ich steh im Parkhaus!',
      'Letzte Fahrt gestern: ein Mann, der nicht wusste, wohin. Ich auch nicht.',
      'Fünf Sterne! Vier hab ich mir selbst gegeben.',
    ],
    kemal: [
      'Mit scharf? Mit allem? Mit Schmerz? Kann ich alles.',
      'Um drei Uhr nachts sind alle Menschen gleich: hungrig.',
      'Die Zwiebel ist ehrlich. Die weint wenigstens mit.',
    ],
    mia: [
      'Und Cut! … Mist, das war gar nicht an.',
      'Bild sieben von zwölf. Auf allen fehlt jemand.',
      'Alle schauen zu, und keiner sieht hin.',
    ],
    erna: [
      'Ich hab „Hallo“ getippt. Es hat „Hühner“ geschrieben.',
      'Damals hatten wir auch Netz. Gegen Mücken.',
      'Der junge Mann da redet mit seinem Ohr. Schon den ganzen Tag.',
    ],
    jonas: [
      'Level vier ist unfair. Ich hab es gebaut.',
      'Der Held in meinem Spiel sieht aus wie du. Nur mit besseren Haaren.',
      'Speichern nicht vergessen. Im Ernst jetzt.',
    ],
    pass1: ['Grau? War hier doch schon immer so.', 'Wisch. Wisch. Wisch.', 'Warte, ich lade noch.'],
    pass2: [
      'Nicht stören. Gleich hundert Prozent.',
      'Zwei Prozent. ZWEI.',
      'Ich kenne niemanden mehr auf diesem Foto. Süß, das Kind.',
    ],
  },
  space: {
    kapsel0: [
      'Neunzig Minuten Luft. Ich habe jede einzelne gezählt.',
      'Du hast uns angestupst. Einfach angestupst.',
    ],
    kapsel1: [
      'Heute gibt es Suppe. Für alle, die noch da sind.',
      'Ich hatte den Löffel noch in der Hand.',
    ],
    kapsel2: [
      'Drei an Bord. Drei gelandet. Danke.',
      'Der Riss hat kein Geräusch gemacht. Das war das Schlimmste.',
    ],
    ari: [
      'Da geht sie wieder auf. Pst. Nicht zwinkern.',
      'Dieser Stern ist seit tausend Jahren tot. Er weiß es nur noch nicht.',
      'Ich zähle Sterne, wenn ich nicht schlafen kann. Beruflich ungünstig.',
      ['!space_end', 'Da fehlen drei. Gestern waren die noch da.'],
    ],
    robbi: [
      'STAUB ENTFERNT: 4 GRAMM. STAUB ÜBRIG: MOND.',
      'WITZ GELADEN. WITZ WIRD … NICHT GEFUNDEN.',
      'ICH TRÄUMTE VON EINEM TEPPICH. IST DAS NORMAL?',
    ],
    flora: [
      'Die Tomate hat heute salutiert. Ich schwöre.',
      'Riech mal. Erde. Echte Erde. Kostet mehr als Gold hier.',
      'Nicht am Farn ziehen. Der Farn zieht zurück.',
    ],
    zed: [
      'Erdbeereis. Haltbar bis zum Ende der Welt. Also … Dienstag.',
      'Wer hat den Schwerkraftregler auf „lustig“ gestellt?',
      'Kiste elf ist weggeschwebt. Schon wieder Kiste elf.',
    ],
  },
};

export const PAIRS = {
  over: [
    [
      'hadra',
      'Ulf! Du hast meinen Amboss verschoben!',
      'ulf',
      'Er stand im Weg.',
      'hadra',
      'Er IST der Weg.',
    ],
    ['brann', 'Pim, was machst du da?', 'pim', 'Nichts.', 'brann', 'Dann hör auf damit.'],
    ['pim', 'Brann, warst du mal jung?', 'brann', 'Kurz. War anstrengend.'],
    [
      'lienne',
      'Ulf, was reimt sich auf „Ulf“?',
      'ulf',
      'Au.',
      'lienne',
      'Das reimt sich nicht.',
      'ulf',
      'Aber es passt.',
    ],
    [
      'greta',
      'Hadra, dein Hämmern erschreckt die Hühner!',
      'hadra',
      'Die Hühner erschrecken mich auch.',
    ],
    ['oke', 'Tamo! Da schwimmt dein Pfeil!', 'tamo', 'Er übt.'],
  ],
  stone: [
    ['pi', 'Was ist hinter Wald?', 'ma', 'Mehr Wald.', 'pi', 'Und dahinter?', 'ma', 'Bett.'],
    [
      'gru',
      'Gru hat größten Stein!',
      'pi',
      'Pi hat kleinsten!',
      'gru',
      '… Kleinster ist auch gut.',
    ],
    ['li', 'Das ist Bruk auf Wand.', 'bruk', 'Bruk nicht so dick.', 'li', 'Wand schmal.'],
    ['ula', 'Stein spricht heute leise.', 'bruk', 'Was sagt Stein?', 'ula', '„Zuhören.“'],
    ['hada', 'Li, Farbe an Faustkeil!', 'li', 'Jetzt schön.', 'hada', 'Jetzt rutschig.'],
  ],
  anti: [
    ['mara', 'Drei Drachmen!', 'brannos', 'Für eine Feige?', 'mara', 'Für die Aussicht auf mich.'],
    [
      'sophron',
      'Was ist Mut?',
      'pimon',
      'Den Hund vom Kassos streicheln.',
      'sophron',
      '… Schreib das auf.',
    ],
    [
      'gruon',
      'Sah gut aus, der Wurf?',
      'judge',
      'Du hast noch gar nicht geworfen.',
      'gruon',
      'Aber die Haltung!',
    ],
    [
      'lia',
      'Mara, halt still, ich male!',
      'mara',
      'Ich verkaufe!',
      'lia',
      'Dann verkauf langsamer.',
    ],
  ],
  sea: [
    ['sabia', 'Was baust du da?', 'leona', 'Kommt drauf an, ob es fliegt.'],
    ['pimo', 'Liana, was ist hinterm Horizont?', 'liana', 'Noch ein Horizont. Gemeinheit, was?'],
    ['grumo', 'Liana, wo sind wir auf der Karte?', 'liana', 'Unter dem Kaffeefleck.'],
    ['brannelli', 'Pimo, Finger weg von der Lunte!', 'pimo', 'Welche Lunte? … Oh.'],
    ['pimo', 'Leona, kann das Ding schwimmen?', 'leona', 'Einmal. Nach unten.'],
  ],
  steam: [
    [
      'otto',
      'Alles ruhig, Herr Wachmann?',
      'wache',
      'Zu ruhig.',
      'otto',
      'Gestern war es Ihnen zu laut.',
    ],
    [
      'fritz',
      'Extrablatt! Brot wird teurer!',
      'sabine',
      'Wer sagt das?',
      'fritz',
      'Seite zwei.',
      'sabine',
      'Dann stimmt Seite zwei nicht.',
    ],
    ['lili', 'Hanna, was ist in der Kiste?', 'hedda', 'Ein Blitz. Er schläft. Nicht klopfen.'],
    [
      'gruber',
      'Wann kommt der Zug?',
      'otto',
      'Pünktlich.',
      'gruber',
      'Wann ist das?',
      'otto',
      'Wenn er da ist.',
    ],
    [
      'lili',
      'Fritz, bitte ernst gucken!',
      'fritz',
      'Ich gucke ernst.',
      'lili',
      'Dann bitte ohne Grinsen.',
    ],
  ],
  elec: [
    ['jupp', 'Rosa, wie heißt das Lied?', 'rosa', '„Vergiss mein nicht“.', 'jupp', 'Nie gehört.'],
    ['lotte', 'Tanzt du, Emil?', 'emil', 'Nur auf Schienen.'],
    [
      'max',
      'Heute ganz neu im Programm!',
      'hanne',
      'Den habe ich gestern gesehen.',
      'max',
      'Ich nicht.',
    ],
    ['paula', 'Emil, kann deine Bahn fliegen?', 'emil', 'Einmal fast. Kurve am Markt.'],
    [
      'paula',
      'Eine Limo bitte!',
      'hanne',
      'Hast du nicht schon eine?',
      'paula',
      'Weißt du es noch?',
      'hanne',
      '… Nein.',
    ],
  ],
  city: [
    ['erna', 'Wie macht man das lauter?', 'jonas', 'Das ist ein Taschenrechner, Frau Erna.'],
    [
      'tom',
      'Einmal wie immer, Kemal.',
      'kemal',
      'Du warst noch nie hier.',
      'tom',
      'Fühlt sich aber so an.',
    ],
    [
      'ben',
      'Tom, fährst du mich zum Turm?',
      'tom',
      'Der steht hinter dir.',
      'ben',
      'Ich will ihn mal von vorn sehen.',
    ],
    ['pass1', 'Kennen wir uns?', 'pass2', 'Keine Ahnung. Hast du mich gespeichert?'],
    ['mia', 'Kemal, lächeln! Fürs Foto!', 'kemal', 'Ich lächle. Das ist der Bart.'],
  ],
  space: [
    [
      'zed',
      'Robbi, was machst du an meinem Kabel?',
      'robbi',
      'STAUB WISCHEN.',
      'zed',
      'Das war die Heizung.',
    ],
    ['ari', 'Hörst du das, Zed?', 'zed', 'Da ist nichts.', 'ari', 'Eben.'],
    ['robbi', 'ANALYSE: DU BIST TRAURIG.', 'ari', 'Nein, Robbi. Nur weit weg.'],
    ['flora', 'Zed, gießt du heute?', 'zed', 'Mit Öl?', 'flora', 'Mit WASSER.'],
  ],
};
