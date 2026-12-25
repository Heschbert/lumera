/** Gespräche der Bewohner (#127), Teil 2: Industrie, Elektrizität, Moderne, Zukunft. Aufbau: game/gossip-a.js. */
export const LATE = {
  steam: {
    otto: [
      {
        p: ['Otto|Verzeihung, haben Sie die genaue Zeit?'],
        q: [
          [
            'Das ist kompliziert.',
            'Otto|Kompliziert! Junger Mann, die Zeit ist das Einzige, was NICHT kompliziert ist. … Warum lachen Sie?',
          ],
          ['Viertel nach.', 'Otto|Viertel nach WAS? … Ach, was soll’s. Es fährt ja nichts.'],
        ],
      },
      {
        p: [
          'Otto|In zweiunddreißig Dienstjahren hatte ich zwei Minuten Verspätung. Insgesamt. Ich träume noch davon. Von beiden.',
        ],
      },
      {
        if: 'steam_end',
        p: ['Otto|Heute kam der 14-Uhr-Zug um 14 Uhr. Ich musste mich kurz setzen.'],
      },
    ],
    marlene: [
      {
        p: [
          'Marlene|Man rät mir, die Kinder an die Webstühle zu lassen. Kleine Hände, kleine Löhne. Was würden Sie antworten?',
        ],
        q: [
          ['Rauswerfen.', 'Marlene|Habe ich. Den Berater, mitsamt Hut. Der Hut kam später nach.'],
          [
            'Schicken Sie sie zur Schule.',
            'Marlene|Die Schule steht hinter der Fabrik. Seit letztem Jahr. Die anderen Fabrikanten nennen sie „Marlenes Spielzeug“.',
          ],
        ],
      },
      {
        if: 'stahl_dead',
        p: [
          'Marlene|Ich war auf Stahls Beerdigung. Drei Leute. Er war einmal ein guter Mann. Einer muss das sagen, solange sich noch einer erinnert.',
        ],
      },
      {
        if: 'stahl_freed',
        p: [
          'Marlene|Corvin war hier. Er wollte wissen, wie man das macht: Suppe am Sonntag. Er hat sich Notizen gemacht. Mit zitternden Händen.',
        ],
      },
    ],
    gruber: [
      {
        p: [
          'Gruber|Unten ist es so dunkel, dass du deine eigene Hand vergisst. Darum singen wir. Nicht schön. Aber dann weiß jeder, wie viele wir noch sind.',
        ],
      },
      {
        p: ['Gruber|Unser Kanarienvogel heißt Direktor. Weißt du, warum?'],
        q: [
          [
            'Weil er pfeift?',
            'Gruber|Weil er oben sitzt, nichts trägt und als Erster umfällt, wenn die Luft schlecht wird.',
          ],
          [
            'Weil er gelb ist?',
            'Gruber|(Er lacht, bis er hustet, und hustet, bis er wieder lacht.) Der ist besser als meiner!',
          ],
        ],
      },
      {
        if: 'steam_hid',
        p: [
          'Gruber|Vierzig Mann, damals. Ich hatte getauscht. Nur an dem Tag. Mit Willem. … Frag mich nicht weiter. Kauf mir ein Bier oder geh.',
        ],
      },
    ],
    fritz: [
      {
        p: ['Fritz|Ich brauch eine Schlagzeile. Heute ist nix passiert. Hilf mir!'],
        q: [
          [
            '„Held rettet Stadt“',
            'Fritz|Hatten wir gestern. Und die Leute fragen dann immer: Welcher Held?',
          ],
          ['„Huhn wird Bürgermeister“', 'Fritz|EXTRABLATT! … Das verkauft sich wie warme Semmeln!'],
          [
            '„Heute ist nichts passiert“',
            'Fritz|Boah. Das kauft jeder. Endlich mal gute Nachrichten.',
          ],
        ],
      },
      {
        p: [
          'Fritz|Ich kann eigentlich nicht so gut lesen. Ich ruf einfach, was der Drucker sagt. Aber das M kann ich. Und das von FRITZ.',
        ],
      },
      {
        if: 'steam_end',
        p: [
          'Fritz|Du standst auf der ersten Seite! Mein Bild! Also Lilis Bild. Aber ICH hab’s gefaltet!',
        ],
      },
    ],
    wache: [
      {
        p: ['Wachmann|Halt! Ausweis!'],
        q: [
          [
            'Hab ich nicht.',
            'Wachmann|Dachte ich mir. Ich auch nicht. Den hat der Automat eingezogen, der jetzt meine Schicht macht.',
          ],
          [
            'Den haben Sie doch schon.',
            'Wachmann|Hab ich? (Er klopft alle Taschen ab. Als er aufsieht, bist du schon drei Schritte weiter.)',
          ],
        ],
      },
      {
        p: [
          'Wachmann|Dein Zwilling hat mir freundlich zugenickt, bevor er das Lager angezündet hat. Freundlich! Das verfolgt mich mehr als das Feuer.',
        ],
      },
    ],
    stahl: [
      {
        p: [
          'Baron Stahl|Haben Sie je einen Raum betreten, in dem vierzig Mäntel hängen, die keiner mehr abholt? … Nein. Natürlich nicht. Vergessen Sie es.',
        ],
      },
    ],
    arbeiter: [
      {
        p: ['Arbeiter|Wie lange war ich weg? Meine Tochter ist einen Kopf größer.'],
        q: [
          [
            'Sie hat gewartet.',
            'Arbeiter|Jeden Abend am Tor. Der Pförtner hat’s erzählt. Sie hat den Automaten gewinkt. Allen. Falls einer davon ich bin.',
          ],
          [
            'Es tut mir leid.',
            'Arbeiter|Mir nicht. Einen Kopf größer! Das heißt, sie hat gegessen.',
          ],
        ],
      },
    ],
    brick: [
      {
        p: ['Brick|Fällt dir was auf? Jeder hier rennt. Keiner weiß, wohin. Und du?'],
        q: [
          ['Ich weiß, wohin.', 'Brick|Dann bist du reicher als der Baron.'],
          [
            'Ich renne auch nur.',
            'Brick|Ehrlich. Dann bleib mal stehen. Zehn Sekunden. Ich pass solange auf.',
            '|Zehn Sekunden lang steht ihr da. Der Lärm klingt fast wie Musik.',
          ],
        ],
      },
      {
        p: [
          'Brick|Hanna baut kleine Dampfroboter. Ich hab gefragt, ob sie mir einen für die Tür baut. Er hätte keinen Humor, sagt sie. Ich hab gesagt: perfekt.',
        ],
      },
    ],
    sabine: [
      {
        p: [
          'Sabine|Fünf Uhr früh, der Teig, die Stille, kein Mensch auf der Straße. Weißt du, wer um fünf immer vorbeikommt?',
        ],
        q: [
          [
            'Der Milchmann?',
            'Sabine|Gruber. Kauft ein Brötchen und legt es auf den Friedhof. Jeden Tag. Ich berechne nur die Hälfte.',
          ],
          [
            'Einbrecher?',
            'Sabine|Einer. Einmal. Der arbeitet jetzt hier. Macht hervorragende Brezeln.',
          ],
        ],
      },
      {
        p: [
          'Sabine|Die Automaten kaufen nie Brot. Daran hab ich gemerkt, dass was nicht stimmt. Mein bester Kunde stand vor dem Fenster und hat einfach nicht mehr gewusst, was Hunger ist.',
        ],
      },
    ],
    lili: [
      {
        if: 'steam_photo',
        p: [
          'Lili|Ich habe eine Platte entwickelt, vom Kohlenhof. Da stehst du drauf. Mit schwarzen Augen. Ich habe dich an dem Tag aber am Bahnhof fotografiert. Zur selben Stunde.',
        ],
      },
      {
        if: 'steam_photo',
        p: [
          'Lili|Alle wollen auf Bildern stark aussehen. Dabei schaut man sich später doch nur die an, auf denen einer blinzelt. Wen würdest du fotografieren?',
        ],
        q: [
          [
            'Aldren, meinen Meister.',
            'Lili|Hast du kein Bild von ihm? … Dann beschreib ihn mir. Jeden Tag jemandem. Das ist auch eine Belichtung.',
          ],
          ['Mein Schwert.', 'Lili|Stillhalten kann es ja. Besser als die meisten Bürgermeister.'],
        ],
      },
    ],
  },
  elec: {
    max: [
      {
        p: [
          'Max|Ich brauche einen Helden für meinen nächsten Film. Können Sie dramatisch in die Ferne blicken?',
        ],
        q: [
          ['So?', 'Max|Großartig! Dieser Schmerz! Diese Tiefe! … Haben Sie Zahnweh?'],
          [
            'Ich hab zu tun.',
            'Max|PERFEKT! Genau dieser Satz! Sagen Sie ihn noch mal, und dann gehen Sie rückwärts durch die Tür!',
          ],
        ],
      },
      {
        p: [
          'Max|Stummfilm hat einen großen Vorteil: Niemand hört, wenn der Hauptdarsteller seinen Text vergisst.',
        ],
      },
      {
        if: 'elec_end',
        p: [
          'Max|Die Lampen sind aus, wir spielen bei Kerzenlicht. Man sieht fast nichts. Die Leute sagen, es sei mein bester Film.',
        ],
      },
    ],
    lotte: [
      {
        p: ['Lotte|Tanzen Sie? Nur eine halbe Runde! Meine Schuhe langweilen sich.'],
        q: [
          [
            'Na gut.',
            '|Knie zusammen, Füße auseinander. Du trittst ihr auf den Fuß. Sie lacht. Kurz ist nichts auf der Welt grau.',
            'Lotte|Furchtbar! Kommen Sie morgen wieder!',
          ],
          [
            'Ich kann nicht tanzen.',
            'Lotte|Niemand kann tanzen. Wir haben uns nur geeinigt, dabei nicht hinzuschauen.',
          ],
        ],
      },
      {
        p: [
          'Lotte|Auf meinem Arm steht „Lotte“. Mit Tinte. Jeden Abend schreibe ich es nach. Falls ich mal länger unter den Lampen tanze.',
        ],
      },
      {
        if: 'elec_end',
        p: [
          'Lotte|Mein Tanzpartner heißt Wilhelm! Es ist mir gestern wieder eingefallen! … Ich weiß jetzt auch wieder, warum ich ihn vergessen wollte.',
        ],
      },
    ],
    emil: [
      {
        p: [
          'Emil|Gestern saß einer in meiner Bahn. Bis zur Endstation. Dann noch mal zurück. Und wieder hin. Wissen Sie, warum?',
        ],
        q: [
          [
            'Er hat sein Zuhause vergessen.',
            'Emil|Genau. Also bin ich ausgestiegen und mit ihm die Straßen abgelaufen, bis ein Hund ihn erkannt hat.',
          ],
          [
            'Er mag Straßenbahnen.',
            'Emil|Das hätte mir gefallen. … Nein. Er wusste nicht mehr, wo er wohnt. Wir haben es gefunden. Der Hund hat uns gefunden.',
          ],
        ],
      },
      {
        p: [
          'Emil|Bei mir fährt eine alte Dame mit, jeden Dienstag, mit einem leeren Vogelkäfig. Ich habe nie gefragt. Manche Fahrgäste sind wie Bücher. Man blättert nicht einfach.',
        ],
      },
    ],
    kurt: [
      {
        p: ['Kurt|Psst. Hör mal. Zwischen den Sendern. Hörst du das Rauschen?'],
        q: [
          [
            'Da spricht jemand!',
            'Kurt|Du hörst es auch! Ein Mädchen. Sie sagt immer dasselbe: „Papa?“ Ida meint, das Signal ist älter als der Turm. Oder jünger. Viel jünger.',
          ],
          ['Nur Rauschen.', 'Kurt|Das sagen alle Erwachsenen. Und du bist doch gar keiner.'],
        ],
      },
      {
        if: 'elec_end',
        p: [
          'Kurt|Radio läuft auch ohne Eddas Netz! Kristall, Draht, fertig. Die ganze Straße sitzt abends bei uns in der Küche. Mama kocht jetzt für dreißig.',
        ],
      },
    ],
    rosa: [
      {
        p: [
          'Rosa|Jupp und ich spielen seit vierzig Jahren zusammen. Letzte Woche hat er sich mir vorgestellt.',
        ],
        q: [
          [
            'Was hast du gesagt?',
            'Rosa|„Rosa. Freut mich.“ Und dann haben wir gespielt. Die Finger wussten noch alles.',
          ],
          [
            'Das ist furchtbar.',
            'Rosa|Ja. Aber er hat gelächelt wie beim ersten Mal. Wer bekommt das schon zweimal.',
          ],
        ],
      },
      {
        if: 'elec_end',
        p: [
          'Rosa|Er kann den Mittelteil wieder. Er spielt ihn falsch. Er hat ihn immer falsch gespielt. Gott, hab ich das vermisst.',
        ],
      },
    ],
    jupp: [
      {
        p: [
          'Jupp|Ich schreib mir alles auf. Hier: „Rosa. Geige. Nicht mit ihr streiten, sie hat recht.“ Muss von mir sein. Ist meine Schrift.',
        ],
      },
      {
        if: 'elec_end',
        p: [
          'Jupp|Rosa behauptet, ich hätte versprochen, ihr eine neue Geige zu kaufen. Als ich alles vergessen hatte. Sehr verdächtig.',
        ],
      },
    ],
    paula: [
      {
        p: ['Paula|Was glaubst du, wie weit ich komme? Zwei Bettlaken, ein Stuhl und das Dach.'],
        q: [
          [
            'Bis in den Misthaufen.',
            'Paula|Da war ich schon! Beim ersten Versuch! Jetzt will ich WEITER.',
          ],
          [
            'Bis zum Mond.',
            'Paula|(Sie schreibt es auf einen Zettel.) „Fremder mit Schwert sagt: Mond möglich.“ Das zeige ich meinem Lehrer.',
          ],
          ['Tu das bitte nicht.', 'Paula|Das sagen sie bei allen Pilotinnen. Vorher.'],
        ],
      },
      {
        p: [
          'Paula|Mein Bruder hat Angst im Dunkeln. Ich nicht. Ich hab nur Angst, dass er Angst hat. Also schlafen wir mit Tür auf.',
        ],
      },
    ],
    brick: [
      {
        p: ['Brick|Die Lampen hier. Bleib nicht zu lange drunter. Versprich mir das.'],
        q: [
          [
            'Hast du auch was vergessen?',
            'Brick|Ein paar Gesichter. Bei manchen war ich froh. Bei einem nicht. … Weiter, Kleiner.',
          ],
          [
            'Versprochen.',
            'Brick|Gut. Und wenn du doch was vergisst: Du heißt Lio. Du schuldest mir noch drei Limos.',
          ],
        ],
      },
      {
        p: [
          'Brick|Hier könnte man einen Club aufmachen. Im Keller. Verboten natürlich. Clubs, die erlaubt sind, taugen nichts.',
        ],
      },
    ],
    hanne: [
      {
        p: [
          'Hanne|Schätzchen, ich steh seit fünfundzwanzig Jahren am Platz. Ich seh alles. Fragen Sie ruhig.',
        ],
        q: [
          [
            'Wer ist am komischsten?',
            'Hanne|Der Herr mit der dunklen Brille. Kauft jede Woche die Zeitung und liest nur das Datum.',
          ],
          [
            'Wer ist am traurigsten?',
            'Hanne|Frau Volt. Steht nachts allein unter der hellsten Lampe. Und schaut trotzdem ins Dunkle.',
          ],
        ],
      },
      {
        p: [
          'Hanne|Heute hat einer dreimal dieselbe Zeitung gekauft. Beim dritten Mal hab ich sie ihm geschenkt und ihn heimgebracht.',
        ],
      },
    ],
    frieda: [
      {
        if: 'el_h1',
        p: [
          'Frieda|Man hört ja nichts, offiziell. Inoffiziell: Der Bürgermeister ruft jeden Abend seine Mutter an und sie sagt ihm, was er tun soll.',
        ],
      },
      {
        if: 'el_h1',
        p: [
          'Frieda|Manchmal ruft einer an, der niemanden sprechen will. Er fragt nur: „Ist da jemand?“ Was sagt man da?',
        ],
        q: [
          [
            '„Ja. Ich bin da.“',
            'Frieda|Genau das sage ich. Steht in keiner Vorschrift. Ist der wichtigste Satz im ganzen Amt.',
          ],
          ['„Falsch verbunden.“', 'Frieda|Ach, du. Das sagt mein Chef auch immer.'],
        ],
      },
    ],
  },
  city: {
    ben: [
      {
        p: [
          'Ben|Wir bauen hier seit sechs Jahren. Fertig sind wir seit fünf. Wissen Sie, was fehlt?',
        ],
        q: [
          [
            'Geld?',
            'Ben|Ein Stempel. EIN Stempel. Der Mann mit dem Stempel ist in Rente. Der Stempel auch.',
          ],
          [
            'Der Turm?',
            'Ben|Der Turm steht! Ich darf nur nicht sagen, dass er steht. Offiziell ist das ein sehr hoher Zaun.',
          ],
        ],
      },
      {
        if: 'city_end',
        p: [
          'Ben|Die Straße ist wieder bunt. Meine Leute haben geweint. Dann haben sie gemerkt, dass die Farbe falsch bestellt war. Dann haben sie noch mal geweint.',
        ],
      },
    ],
    tom: [
      {
        p: [
          'Tom|Steigen Sie ein, sage ich immer, und dann reden die Leute. Im Auto sagt man Sachen, die man sonst keinem sagt. Und Sie?',
        ],
        q: [
          [
            'Ich will nach Hause.',
            'Tom|Das wollen nachts um drei alle. Die meisten nennen mir dann eine Adresse und meinen einen Menschen.',
          ],
          [
            'Ich habe jemanden verloren.',
            'Tom|(Er stellt den Taxameter aus.) Dann fahren wir einfach. Im Kopf. Geradeaus.',
          ],
        ],
      },
      {
        p: [
          'Tom|Heute hat mein Navi gesagt: „Bitte wenden. Bitte überdenken.“ Ich glaube, es meint nicht die Straße.',
        ],
      },
      {
        if: 'brick_dead',
        p: [
          'Tom|Ein großer Mann mit Sonnenbrille ist mal eine ganze Nacht mitgefahren. Er wollte nur sehen, wie die Stadt aussieht, wenn sie wach ist. Hat hundert Trinkgeld gegeben. Haben Sie den gekannt?',
        ],
        q: [
          [
            'Er war mein Freund.',
            'Tom|Dann hat er von Ihnen erzählt. „Der Kleine schafft das“, hat er gesagt. Immer wieder. Wie ein Gebet.',
          ],
          [
            'Flüchtig.',
            'Tom|Schade. Er klang, als hätte er jemanden gebraucht, der ihn gut kennt.',
          ],
        ],
      },
    ],
    erna: [
      {
        p: ['Erna|Junger Mann, helfen Sie mir mal. Da steht „Akzeptieren“. Was akzeptiere ich da?'],
        q: [
          [
            'Alles, vermutlich.',
            'Erna|Das hab ich 1962 auch gemacht. Vor dem Altar. Das ging gut. Also: klick.',
          ],
          [
            'Drücken Sie nichts!',
            'Erna|Zu spät. Jetzt hab ich wohl eine Waschmaschine gekauft. In Portugal.',
          ],
        ],
      },
      {
        p: [
          'Erna|Die Leute sagen, ich wäre einsam. Unsinn. Ich habe drei Tauben, einen Fernseher und das Telefon vom Amt. Und dienstags sterben die alle nicht.',
        ],
      },
      {
        if: 'city_end',
        p: [
          'Erna|Mein Enkel war hier. Ohne Telefon in der Hand. Wir haben vier Stunden geredet! Er sieht aus wie sein Opa. Das hatte er selbst vergessen.',
        ],
      },
    ],
    jonas: [
      {
        p: ['Jonas|In meinem Spiel ist der Endgegner zu schwer. Soll ich ihn leichter machen?'],
        q: [
          ['Ja, bitte.', 'Jonas|Hab ich mir gedacht. Du siehst aus wie einer, der oft neu lädt.'],
          ['Nein. Schwerer.', 'Jonas|Du bist krank. Ich mag dich.'],
          [
            'Man soll mit ihm reden können.',
            'Jonas|… Mit dem ENDGEGNER? (Er tippt schon.) Das ist entweder total dumm oder genial.',
          ],
        ],
      },
      {
        p: [
          'Jonas|Ich hab einen Fehler im Spiel. Der Held läuft durch eine Wand und ist plötzlich in einer anderen Zeit. Ich glaub, ich lass das drin.',
        ],
      },
    ],
    pass1: [
      {
        p: [
          'Passantin|(Sie hält dir das Telefon hin.) Da. Das bin ich. Vor einem Haus. Kennen Sie das Haus?',
        ],
        q: [
          [
            'Es steht hinter Ihnen.',
            '|Sie dreht sich um. Da ist nur Grau. Sie sieht lange hin. Dann wieder aufs Telefon.',
            'Passantin|Komisch. Auf dem Bild hat es eine rote Tür.',
          ],
          [
            'Nein.',
            'Passantin|Ich auch nicht. Aber ich lächle so. Ich muss da glücklich gewesen sein.',
          ],
        ],
      },
      {
        if: 'city_end',
        p: [
          'Passantin|Die rote Tür ist wieder da. Ich hab den Schlüssel die ganze Zeit in der Tasche gehabt.',
        ],
      },
    ],
    pass2: [
      {
        if: 'city_end',
        p: [
          'Passant|Da war doch wer. Auf dem Foto. Meine Schwester! Ich hab sie heute angerufen. Wir haben beide erst mal nur geatmet.',
        ],
      },
      {
        p: [
          'Passant|Entschuldigung, stehen Sie schon länger da? Ich habe vorhin kurz hochgeschaut. Das war mir zu viel.',
        ],
      },
    ],
    brick: [
      {
        p: ['Brick|Kleiner. Falls ich mal nicht da bin. Wer passt dann auf die Tür auf?'],
        q: [
          ['Ich.', 'Brick|Du bist einssechzig. … Ach, was soll’s. Eingestellt.'],
          [
            'Du bist immer da.',
            'Brick|(Er rückt die Brille zurecht. Sehr lange.) Ja. War ich. Immer.',
          ],
        ],
      },
      {
        p: [
          'Brick|Schau dir die Lichter an. Weißt du, wie viele Leute nötig waren, damit das heute Nacht leuchtet? Ich schon. Fast alle mit Namen.',
        ],
      },
    ],
    kemal: [
      {
        p: [
          'Kemal|Um drei Uhr nachts kommt der Bankdirektor und der Straßenkehrer. Beide bestellen Pommes. Rate, wer Trinkgeld gibt.',
        ],
        q: [
          [
            'Der Straßenkehrer.',
            'Kemal|Jedes Mal. Und der Direktor fragt, ob Ketchup extra kostet.',
          ],
          [
            'Der Direktor.',
            'Kemal|(Er lacht so laut, dass die Fritteuse blubbert.) Du bist noch jung.',
          ],
        ],
      },
      {
        p: [
          'Kemal|Meine Mutter hat 48 Gerichte erfunden. Ich mache Pommes. Aber sonntags koche ich eins davon. Nur für die Straße. Heute wäre Nummer 17.',
        ],
      },
      {
        if: 'brick_dead',
        p: [
          'Kemal|Der Große mit der Brille hat noch eine Rechnung offen. Eine Portion Pommes. Ich hab den Zettel eingerahmt. Der bleibt offen.',
        ],
      },
    ],
    mia: [
      {
        if: 'city_selfie',
        p: [
          'Mia|Ganz ehrlich, ohne Kamera? Ich habe 80.000 Follower und keine Ahnung, wen ich nachts anrufen könnte. Wen rufst du an?',
        ],
        q: [
          [
            'Mira. Aber sie antwortet nicht.',
            'Mia|Dann red trotzdem. … Ich mach das auch. Mit meiner Oma. Seit einem Jahr. Die Mailbox geht noch.',
          ],
          [
            'Du kannst mich anrufen.',
            'Mia|Du hast doch gar kein Telefon! … (Sie lächelt. Diesmal nicht für die Kamera.) Danke.',
          ],
        ],
      },
      {
        if: 'city_selfie',
        p: [
          'Mia|Ich hab eine graue Straße gefilmt. Kein Filter, kein Witz. Vier Millionen haben es gesehen. Und zum ersten Mal hat keiner ein Herz geschickt.',
        ],
      },
    ],
  },
  space: {
    ari: [
      {
        p: [
          'Ari|Ich habe einen Stern entdeckt, den es nicht gibt. Er war gestern da. Heute ist an der Stelle nur … nichts. Was würden Sie eintragen?',
        ],
        q: [
          [
            'Dass er da war.',
            'Ari|Ja. Mit Uhrzeit. Irgendjemand muss Zeuge sein, sonst war es nie.',
          ],
          [
            'Einen Messfehler.',
            'Ari|Das habe ich beim ersten Stern auch geschrieben. Das hier war der neunte.',
          ],
        ],
      },
      {
        p: [
          'Ari|Durch mein Teleskop sehe ich eine Küste. Ganz klein. Manchmal blinkt da ein Licht, wo seit Jahrhunderten kein Leuchtturm mehr stehen kann. Ich winke dann.',
        ],
      },
      {
        if: 'space_end',
        p: [
          'Ari|Alle neun Sterne sind wieder da. Ich habe nachgezählt. Sechsmal. Beim letzten Mal nur, weil es so schön war.',
        ],
      },
    ],
    robbi: [
      {
        if: 'sp_robbi',
        p: ['Robbi|FRAGE. WENN ICH TRÄUME, DASS ICH EINE STADT BIN, IST DAS EIN DEFEKT?'],
        q: [
          [
            'Nein. Das ist schön.',
            'Robbi|SPEICHERE „SCHÖN“ UNTER „KEIN DEFEKT“. NEUER ORDNER ANGELEGT. ER HEISST LIO.',
          ],
          ['Vielleicht ein bisschen.', 'Robbi|DANN MÖCHTE ICH NICHT REPARIERT WERDEN. PIEP.'],
        ],
      },
      {
        if: 'sp_robbi',
        p: [
          'Robbi|ICH HABE HEUTE EINEN WITZ GELERNT. TREFFEN SICH ZWEI MONDE. … BERECHNUNG DES ENDES DAUERT NOCH 4 JAHRE.',
        ],
      },
      {
        p: [
          'Robbi|STAUBSTATUS: 14 KRÜMEL. EINER DAVON STAMMT AUS DEM MITTELALTER. VON DEINEM SCHUH. ICH HABE IHN BEHALTEN.',
        ],
      },
    ],
    flora: [
      {
        p: ['Flora|Diese Eiche spricht nicht mit jedem. Legen Sie mal die Hand an die Rinde.'],
        q: [
          [
            'Hand auflegen',
            '|Rau und warm. Für einen Moment riecht es nach Regen. Nach Lumera.',
            'Flora|Ja. Mir geht es auch so. Dabei war ich noch nie im Regen.',
          ],
          ['Bäume sprechen nicht.', 'Flora|Das sagen immer die, mit denen sie nicht reden.'],
        ],
      },
      {
        p: [
          'Flora|Ein Radieschen auf dem Mond braucht dreimal so lange. Dafür applaudiert die ganze Station, wenn man reinbeißt.',
        ],
      },
      {
        if: 'space_end',
        p: [
          'Flora|Ich habe aus der alten Eiche einen Ableger gezogen. Er wächst gerade. Der erste Baum hier oben, der nicht krumm wird. Ich habe ihn nach Ihnen benannt. Er tropft.',
        ],
      },
    ],
    nova: [
      {
        if: 'space_star',
        p: [
          'Nova|Papa sagt, Sterne sind weit weg. Aber mein Stern hat jetzt einen Namen. Dann ist er doch nicht mehr so weit, oder?',
        ],
        q: [
          [
            'Dann ist er ganz nah.',
            'Nova|Wusste ich’s doch! Ich sag ihm jeden Abend gute Nacht. Laut. Damit es ankommt.',
          ],
          [
            'Namen halten lange.',
            'Nova|Wie lange? Länger als hundert Jahre? … Dann merk dir meinen auch.',
          ],
        ],
      },
      {
        if: 'space_star',
        p: [
          'Nova|Ich hab einen Plan für die Erde: erst Regen. Dann einen Hund. Dann noch mal Regen, mit Hund.',
        ],
      },
    ],
    brick: [
      {
        p: [
          'Brick|Hör mal, Kleiner. Diese Stille da draußen. Kein Türsteher der Welt hätte die reingelassen.',
        ],
      },
    ],
    zed: [
      {
        p: [
          'Zed|Ganz unter uns. In der Kiste ganz hinten liegt echter Käse. Von der ERDE. Was glauben Sie, was mir geboten wurde?',
        ],
        q: [
          [
            'Hundert Funken?',
            'Zed|Ein Raumanzug, zwei Nachtschichten und eine Heiratsurkunde. Von drei verschiedenen Leuten.',
          ],
          [
            'Darf ich mal riechen?',
            'Zed|(Er öffnet den Deckel genau einen Finger breit.) … Das reicht. Mehr verkraftet das Luftsystem nicht.',
          ],
        ],
      },
      {
        p: [
          'Zed|Wissen Sie, was hier oben am schnellsten ausgeht? Nicht Luft. Socken. Niemand spricht darüber.',
        ],
      },
    ],
  },
};
