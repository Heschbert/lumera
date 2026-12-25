/**
 * Gespräche der Bewohner (#127), Teil 1: Lumera, Steinzeit, Antike, Seefahrt.
 * Ein Eintrag: `p` Seiten („Name|Text“, ohne Name = Erzähler), `if` Bedingung (Flaggen mit Leerzeichen,
 * `!` = nicht, `done:<dungeon>` = geschafft), `q` Antworten von Lio: [Antwort, Reaktion, …].
 * Mit `q` wird die letzte Seite zur Frage. Auswahl und Reihenfolge: game/gossip.js.
 */
export const EARLY = {
  over: {
    brann: [
      {
        p: [
          'Brann|Weißt du, warum ich mit dem Brunnen rede? Er hört zu. Und er fällt mir nie ins Wort.',
        ],
        q: [
          [
            'Was sagt er denn?',
            'Brann|„Plitsch.“ Meistens. Einmal „Platsch“, aber das war ein Frosch.',
          ],
          [
            'Red doch mit Irma.',
            'Brann|Vierzig Jahre verheiratet, Junge. Sie kennt alle meine Geschichten. Sie erzählt sie besser.',
          ],
        ],
      },
      {
        p: [
          'Brann|Als ich so alt war wie du, bin ich weggelaufen. Bis zur Brücke. Dann hatte ich Hunger.',
          'Brann|Mein Vater saß schon da. Mit zwei Broten. Er hat kein Wort gesagt. Nur gekaut.',
        ],
      },
      {
        if: 'c0_night',
        p: [
          'Brann|Ich habe Aldren mein bestes Hemd angezogen. Er hätte gelacht. Es ist zu klein. Es war immer zu klein.',
        ],
        q: [
          [
            'Er fehlt mir.',
            'Brann|Mir auch, Junge. Wir schweigen jetzt kurz zusammen. Das konnte er am besten.',
            '|Der Brunnen plätschert. Keiner von euch sagt etwas.',
          ],
          [
            'Ich finde den, der das war.',
            'Brann|Das weiß ich. Aber komm danach zurück. Rache hat noch niemandem Suppe gekocht.',
          ],
        ],
      },
    ],
    pim: [
      {
        p: ['Pim|Ich hab eine Frage. Eine wichtige. Was ist stärker: ein Held oder zehn Hühner?'],
        q: [
          [
            'Der Held.',
            'Pim|Falsch! Der Held rutscht auf dem Hühnerdreck aus. Hab ich selbst gesehen. Bei dir.',
          ],
          ['Zehn Hühner.', 'Pim|Richtig! Du bist ja doch schlau.'],
          [
            'Kommt aufs Huhn an.',
            'Pim|(Er denkt sehr lange nach.) … Das stimmt. Das eine da ist böse.',
          ],
        ],
      },
      {
        p: [
          'Pim|Ich hab Ulf beim Armdrücken geschlagen! Er hat gesagt, er hatte einen Krampf. Im ganzen Körper.',
        ],
      },
      {
        if: 'c0_night',
        p: [
          'Pim|Mira hat mir jeden Tag eine Muschel gebracht. Ich hab sie immer noch alle. Soll ich sie ihr vorzählen? Vielleicht hört sie das.',
        ],
        q: [
          [
            'Ja. Jeden Tag eine.',
            'Pim|Gut. Dann reicht es für einunddreißig Tage. Bis dahin hast du es geschafft, oder?',
          ],
          [
            'Ich weiß es nicht, Pim.',
            'Pim|Du weißt sonst immer alles. … Dann zähle ich trotzdem. Nur leise.',
          ],
        ],
      },
    ],
    oke: [
      {
        p: [
          'Oke|Ich habe mal einen Fisch gefangen, so groß wie das Boot. Dann hat der Fisch mich gefangen. Wir haben uns geeinigt.',
        ],
      },
      {
        p: ['Oke|Geduld ist auch nur Langeweile mit Angel. Willst du mal halten?'],
        q: [
          [
            'Gern.',
            '|Ihr sitzt da. Nichts beißt an. Es ist die beste Minute des Tages.',
            'Oke|Siehst du. Genau so.',
          ],
          ['Keine Zeit.', 'Oke|Das sagen alle. Die Zeit sagt das nie.'],
        ],
      },
      {
        if: 'c0_night',
        p: [
          'Oke|Die Fische schwimmen seit der Nacht im Kreis. Immer um dieselbe Stelle. Ich werfe dort nicht mehr aus.',
        ],
      },
    ],
    sefa: [
      {
        p: [
          'Sefa|In der Wüste gibt es zwei Regeln. Trink, bevor du Durst hast. Und glaub keinem Palmenschatten, der winkt.',
        ],
        q: [
          [
            'Hat dir einer gewinkt?',
            'Sefa|Dreimal. Beim dritten Mal habe ich zurückgewinkt. Seitdem ist Ruhe.',
          ],
          ['Verstanden.', 'Sefa|Das sagen sie alle. Mit trockenem Mund.'],
        ],
      },
      { p: ['Sefa|Mein Kamel hieß Regen. Weil es nie kam, wenn man es brauchte.'] },
    ],
    lienne: [
      {
        p: [
          'Lienne|Hilf mir. Ich brauche ein Ende für mein Lied. Der Held steht vor dem dunklen Turm, und dann …?',
        ],
        q: [
          ['… gewinnt er.', 'Lienne|Zu einfach. Das singt jeder. Aber für die BEIZ reicht es.'],
          ['… kehrt er um.', 'Lienne|Oh. Mutig. Dann wäre es ein Lied, bei dem alle still werden.'],
          [
            '… verliert er jemanden.',
            'Lienne|(Sie lässt die Saite ausklingen.) … Du hast das nicht erfunden, oder?',
          ],
        ],
      },
      {
        p: [
          'Lienne|Ein Fremder hat mir Gold geboten, damit ich aufhöre zu spielen. Ich habe es genommen. Und dann ein Lied über ihn gemacht.',
        ],
      },
      {
        if: 'c0_night',
        p: [
          'Lienne|Ich habe versucht, ein Lied über Aldren zu schreiben. Es hat bisher nur ein Wort: „Junge.“ So hat er uns alle genannt.',
        ],
      },
    ],
    tamo: [
      {
        p: ['Tamo|Hörst du das Tor atmen? Leg die Hand auf den Stein.'],
        q: [
          [
            'Hand auflegen',
            '|Der Stein ist warm. Ganz tief drinnen klopft etwas. Langsam. Geduldig.',
            'Tamo|Siehst du. Die meisten ziehen die Hand schneller weg.',
          ],
          ['Lieber nicht', 'Tamo|Klug. Ich habe es einmal getan und träume seitdem in Grau.'],
        ],
      },
    ],
    ida: [
      {
        p: [
          'Irma|Setz dich. Du siehst aus wie dreimal gegessen und viermal davongelaufen. Was darf es sein?',
        ],
        q: [
          ['Kuchen!', 'Irma|Der ist schwarz. Aber nur außen. Und innen. Ach, iss, das macht hart.'],
          [
            'Nur kurz sitzen.',
            'Irma|Dann sitz. Ich rede nicht. … Ist dir kalt? … Hast du gegessen? … Ich rede ja gar nicht.',
          ],
        ],
      },
      {
        if: 'c0_night',
        p: [
          'Irma|Brann vergisst Kleinigkeiten, seit der Nacht. Gestern hat er mich gefragt, wie ich heiße. Dann hat er gelacht, als wäre es ein Witz gewesen. Es war keiner.',
        ],
      },
    ],
    kasimir: [
      {
        p: ['Kasimir|Ehrliche Meinung. Dieses Schwert hier. Von mir. Und?'],
        q: [
          ['Es ist … krumm.', 'Kasimir|Das ist ein Säbel! … Seit gerade eben ist das ein Säbel.'],
          [
            'Wunderschön.',
            'Kasimir|Wirklich? Hadra hat dasselbe gesagt! Mit einem anderen Wort. „Wunderlich“, glaub ich.',
          ],
        ],
      },
      {
        p: [
          'Kasimir|Nachts übe ich heimlich. Hadra weiß es nicht. Heute früh lag ein neuer Hammer auf meinem Platz. In meiner Größe. … Sie weiß es.',
        ],
      },
    ],
    mara: [
      {
        p: ['Mara|Pim hat gefragt, ob Helden auch Angst haben. Ich habe gesagt: Frag Lio. Also?'],
        q: [
          ['Ständig.', 'Mara|Gut. Das sage ich ihm. Dann muss er sich nicht mehr schämen.'],
          ['Nie.', 'Mara|(Sie sieht dich lange an.) … Ich sage ihm, du hättest gelächelt.'],
        ],
      },
    ],
    fenja: [
      {
        p: [
          'Fenja|Ich hab mal mit einem Mann getanzt, der am Morgen eine Statue war. Kein Witz. Steht am Hafen. Führt immer noch schlecht.',
        ],
      },
      {
        p: ['Fenja|Wahrheit oder Schnaps?'],
        q: [
          [
            'Wahrheit.',
            'Fenja|Mutig. Dann ich zuerst: Ich war noch nie in einem Tempel. Nicht mal davor. Und jetzt trinke ich trotzdem.',
          ],
          [
            'Schnaps.',
            '|Es brennt. Dann brennt es noch mal. Dann siehst du kurz den nächsten Dienstag.',
            'Fenja|Willkommen in der BEIZ, Schätzchen.',
          ],
        ],
      },
      {
        if: 'brick_dead',
        p: [
          'Fenja|Ich gucke immer noch zur Tür, wenn ich reinkomme. Und mache mich gerade. Falls er schaut, weißt du.',
        ],
      },
    ],
    tarik: [
      {
        p: [
          'Tarik|Vera spielt falsch. Alle wissen das. Wir spielen trotzdem. Weißt du, wie gut man falsch spielen muss, damit das Spaß macht?',
        ],
      },
      {
        p: ['Tarik|Willst du meinen Tanz sehen? Achtung. … Das war er.'],
        q: [
          ['Du hast genickt.', 'Tarik|Genickt? GENICKT? Das war ein Jahr Arbeit.'],
          ['Beeindruckend.', 'Tarik|Danke. Morgen kommt die Schulter dazu.'],
        ],
      },
    ],
    bodo: [
      {
        p: [
          'Bodo|Früher hab ich den Leuten Wasser in den Schnaps getan. Heute tut Rocco Leuchtzeug rein. Keiner beschwert sich. Die leuchten ja.',
        ],
      },
      {
        if: 'c0_night',
        p: [
          'Bodo|Seit der Nacht kommen mehr Leute. Keiner will daheim allein im Dunkeln sitzen. Also sitzen sie hier. Zusammen im Dunkeln. Kostet mehr, hilft mehr.',
        ],
      },
    ],
  },
  stone: {
    hada: [
      {
        p: [
          'Hada|Du hältst Stein falsch. So. Nein. So. … Du hast sehr weiche Hände. Was machst du den ganzen Tag?',
        ],
        q: [
          ['Kämpfen.', 'Hada|Mit DEN Händen? Hm. Dann Gegner auch weich.'],
          [
            'Durch die Zeit reisen.',
            'Hada|Hada kennt das. Mann von Hada auch immer „gleich da“. Kommt nach drei Monden.',
          ],
        ],
      },
      {
        if: 'st_fire',
        p: [
          'Hada|Hada hat Stein ins Feuer gelegt. Stein macht PENG. Jetzt Hada weiß zwei Dinge: Feuer mag keinen Stein. Und Augenbrauen wachsen nach.',
        ],
      },
      {
        if: 'st_end',
        p: [
          'Hada|Hada hat für dich Keil gemacht. Bester Keil. Aber dann Hada braucht Keil. Also: Danke, dass du Keil geliehen hast.',
        ],
      },
    ],
    li: [
      {
        p: ['Li|Li malt Bild von Morgen. Aber Li weiß nicht, was morgen ist. Was soll Li malen?'],
        q: [
          ['Sonne.', 'Li|Gut. Li malt große Sonne. Dann muss Morgen sich anstrengen.'],
          [
            'Uns alle zusammen.',
            'Li|(Li malt lange. Es sind viele Striche. Einer trägt ein Schwert.) Du stehst neben Li. Ist besser so.',
          ],
          [
            'Nichts. Lass Platz.',
            'Li|… Leere Wand macht Li Angst. Aber du hast recht. Morgen braucht auch Platz.',
          ],
        ],
      },
      {
        if: 'kroh_saved',
        p: [
          'Li|Kroh kam zu Wand. Hat gefragt, ob Li Kind malen kann. Kleines Kind, mit Mütze aus Fell. Li hat gemalt. Kroh kommt jetzt jeden Abend.',
        ],
      },
      {
        if: 'kroh_dead',
        p: [
          'Li|Li hat Kroh gemalt. Nicht den bösen. Den, der mir Beeren mitgebracht hat. Bruk hat lange davor gestanden und nichts gesagt.',
        ],
      },
    ],
    gru: [
      {
        p: [
          'Gru|Gru hat Problem. Stein liegt links. Stein soll rechts. Gru trägt Stein rechts. Ma sagt: war links besser. Was soll Gru tun?',
        ],
        q: [
          [
            'In die Mitte legen.',
            'Gru|(Gru starrt dich an, als hättest du gerade das Rad erfunden.) … MITTE. Du bist Schamane.',
          ],
          [
            'Ma fragen.',
            'Gru|Gru hat Ma gefragt. Ma sagt: Gru, geh spielen. Gru ist dreißig Winter alt.',
          ],
        ],
      },
      {
        if: 'done:mammoth',
        p: [
          'Gru|Gru erzählt allen von Mammut. Bei Gru war Mammut größer. Und Gru auch. Du bist in Geschichte ein kluger Vogel. Gut so?',
        ],
      },
      {
        p: [
          'Gru|Gru hat einmal geweint. Nur einmal. Kleiner Vogel war kalt, Gru hat gehaucht, Vogel flog weg. Sag keinem. Gru ist stark.',
        ],
      },
    ],
    pi: [
      {
        p: ['Pi|Pi fragt: Woher kommt Schnee?'],
        q: [
          [
            'Aus den Wolken.',
            'Pi|Und wer steckt ihn da rein?',
            'Pi|… Du weißt es auch nicht. Keiner weiß es! Pi fragt schon ganzen Winter.',
          ],
          [
            'Vom großen Himmelsmammut.',
            'Pi|Es schüttelt sich! PI WUSSTE ES! MA! ES IST DAS MAMMUT!',
          ],
        ],
      },
      {
        p: [
          'Pi|Käfer ist weg. Pi hat Käfer Tür gebaut, damit er raus kann. Pi wusste nicht, dass er es auch macht.',
        ],
      },
      {
        if: 'st_fire',
        p: [
          'Pi|Feuer ist wie Hund. Man muss füttern, und es beißt. Aber nachts ist es warm. Pi hat ihm Namen gegeben: Aua.',
        ],
      },
    ],
    brick: [
      {
        p: [
          'Brick|Sag mal, Kleiner. Wenn du irgendwo neu anfangen könntest. Ganz von vorn. Würdest du?',
        ],
        q: [
          [
            'Nein. Ich will heim.',
            'Brick|Gute Antwort. Halt die fest. Man vergisst sie leichter, als man denkt.',
          ],
          ['Vielleicht.', 'Brick|Ich hab’s mal gemacht. Man nimmt sich leider immer selbst mit.'],
        ],
      },
      {
        if: 'st_fire',
        p: [
          'Brick|Die sitzen jetzt alle ums Feuer und starren rein. Stundenlang. Keiner redet. Gib denen noch ein paar Jahre, dann nennen sie es Fernsehen.',
        ],
      },
    ],
  },
  anti: {
    brannos: [
      {
        p: ['Brannos|Zeig mal die Klinge. Hm. HM. Wer hat die geschmiedet?'],
        q: [
          [
            'Hadra. Eine Freundin.',
            'Brannos|Sag ihr, sie soll herkommen. Nein. Sag ihr, sie soll bloß nicht herkommen. Ich habe hier einen Ruf.',
          ],
          [
            'Betriebsgeheimnis.',
            'Brannos|Ha! Einer, der den Mund hält. Dich würde ich einstellen. Du müsstest nur auch die Pfannen machen.',
          ],
        ],
      },
      {
        p: [
          'Brannos|Letzte Woche bestellt einer einen Helm für sein Pferd. Heute steht er wieder da: Das Pferd will einen Busch drauf.',
        ],
      },
      {
        if: 'an_council',
        p: [
          'Brannos|Früher haben die Leute Schmuck gekauft. Seit das Orakel nur Untergang sieht, kaufen sie Schilde. Ich verdiene gut. Es macht keinen Spaß.',
        ],
      },
      {
        if: 'done:labyr',
        p: [
          'Brannos|Du hast den Koloss zerlegt? Den hat mein Meister gegossen! … Hast du noch Teile? Das gibt mindestens vierhundert Pfannen.',
        ],
      },
    ],
    lia: [
      {
        p: [
          'Lia|Halt still. Kopf nach links. Ich brauche jemanden, der aussieht, als hätte er gerade etwas verloren.',
        ],
        q: [
          [
            'Habe ich auch.',
            'Lia|… (Der Pinsel hält an.) Entschuldige. Ich male dich mit offener Hand. Damit es wiederkommen kann.',
          ],
          [
            'So gucke ich immer.',
            'Lia|Dann solltest du mal die Theatermasken anprobieren. Die mit dem Lachen.',
          ],
        ],
      },
      {
        p: [
          'Lia|Gruon war hier. Er will auf die große Vase. Mit Muskeln. Ich habe ihm gesagt, die Vase ist schon breit genug.',
        ],
      },
      {
        p: [
          'Lia|Weißt du, was von uns bleibt? Nicht die Reden vom Marktplatz. Scherben. Also male ich so, dass auch die Scherben schön sind.',
        ],
      },
      {
        if: 'done:labyr',
        p: [
          'Lia|Ich male dich gerade gegen den Bronzekoloss. Er ist klein, du bist groß. Kunst darf das.',
        ],
      },
      {
        if: 'done:labyr',
        p: ['Lia|Die Vase mit dir ist verkauft. Dreimal. Ich male schnell nach.'],
      },
    ],
    pimon: [
      {
        p: [
          'Pimon|Sophron sagt, man soll alles hinterfragen. Darf ich an dir üben? Warum hast du ein Schwert?',
        ],
        q: [
          [
            'Um andere zu schützen.',
            'Pimon|Und warum brauchen die Schutz? Und wovor? Und wer schützt dich? … Das macht Spaß! Ich hör gar nicht mehr auf!',
          ],
          ['Warum fragst du?', 'Pimon|(Er reißt die Augen auf.) Du kannst das auch!'],
        ],
      },
      {
        p: [
          'Pimon|Ich kann schon „Aurelia“ schreiben. Und „Wurst“. Mehr braucht man nicht, sagt mein Vater.',
        ],
      },
      {
        if: 'pyth_dead',
        p: [
          'Pimon|Pythera hat mir mal gesagt, ich werde sehr alt und sehr glücklich. Jetzt ist sie tot. Gilt das dann noch?',
        ],
        q: [
          ['Natürlich gilt das.', 'Pimon|Gut. Dann werde ich alt. Für sie.'],
          ['Das liegt jetzt an dir.', 'Pimon|Puh. Dann fange ich am besten gleich an.'],
        ],
      },
      {
        if: 'pyth_saved',
        p: [
          'Pimon|Pythera lacht jetzt manchmal. Heute hat sie vorhergesagt, dass es Linsen gibt. Es gab Linsen!',
        ],
      },
    ],
    gruon: [
      {
        p: [
          'Gruon|Sechsundsechzig Meter. Weißt du, was ich beim Werfen denke? Nichts. Das ist das Schwerste daran.',
        ],
      },
      {
        p: ['Gruon|Sag ehrlich. Welcher Arm sieht stärker aus?'],
        q: [
          ['Der rechte.', 'Gruon|HA! Den trainiere ich gar nicht! … Das ist ja furchtbar.'],
          [
            'Der linke.',
            'Gruon|Der linke? DER LINKE! Endlich sieht es jemand. Ich könnte dich umarmen. Mit links.',
          ],
          ['Beide gleich.', 'Gruon|Diplomat, was? Geh zum Rat. Da ringen sie nur mit Worten.'],
        ],
      },
      {
        p: [
          'Gruon|Meine Mutter kommt zu jedem Wettkampf. Sie ruft immer dasselbe: „Zieh dir was an!“ Vor zehntausend Leuten.',
        ],
      },
      {
        if: '!ant_games',
        p: [
          'Gruon|Nachts träume ich, dass einer kommt und siebenundsechzig Meter wirft. Er sieht ein bisschen aus wie du. Du wirfst doch nicht, oder?',
        ],
        q: [
          [
            'Doch. Bald.',
            'Gruon|(Er schluckt eine ganze Olive mit Kern.) Gut. Gut! Endlich ein Gegner. Ich habe überhaupt keine Angst.',
          ],
          ['Ich? Nie.', 'Gruon|Dann schlafe ich heute gut. Du lügst doch nicht?'],
        ],
      },
      {
        if: 'ant_games',
        p: ['Gruon|Du hast mich geschlagen. Meine Mutter hat dir zugejubelt. MEINE MUTTER.'],
      },
      {
        if: 'ant_games',
        p: [
          'Gruon|Seit du gewonnen hast, schlafe ich besser. Niemand jagt den Zweiten. Verrate das keinem.',
        ],
      },
      {
        if: 'talia_hurt',
        p: [
          'Gruon|Als die Leute durchdrehten, stand Talia vor den Kindern. Allein. Ich werfe Scheiben. Sie ist die Starke hier.',
        ],
      },
    ],
    brick: [
      {
        p: [
          'Brick|Schönes Städtchen. Die Säulen da drüben … die waren mal bunt, wusstest du das? Rot und blau. Hinterher glaubt dir das keiner.',
        ],
        q: [
          ['Woher weißt du das?', 'Brick|… Hab ich gelesen. Irgendwo. Geh weiter, Kleiner.'],
          ['Bunt? Hässlich.', 'Brick|Total. Aber mit guter Musik ging es.'],
        ],
      },
      {
        p: [
          'Brick|Ein Philosoph hat mich gefragt, ob eine Tür noch eine Tür ist, wenn keiner durchgeht. Ich hab gesagt: Das ist die beste Sorte.',
        ],
      },
    ],
    kassos: [
      {
        p: ['Kassos|Stehen bleiben. … Rührt euch. Reflex. Was hast du da im Beutel?'],
        q: [
          [
            'Bomben.',
            'Kassos|(Er lacht zum ersten Mal, seit du ihn kennst.) Sehr gut. Bomben. … Moment.',
          ],
          [
            'Eine Muschel.',
            'Kassos|Von einem Mädchen? … Pass gut darauf auf. Ich hatte auch mal eine. Eine Muschel, meine ich.',
          ],
        ],
      },
      {
        p: [
          'Kassos|Ich habe dreißig Mann. Zwölf davon schlafen im Stehen. Zwei davon jetzt gerade. Nein, dreh dich nicht um, sonst wachen sie auf und salutieren.',
        ],
      },
      {
        if: 'an_truth',
        p: [
          'Kassos|Du hast den Leuten die Wahrheit gesagt. Ich musste danach das Blut von den Stufen waschen lassen. Es war trotzdem richtig. Sag mir, dass es richtig war.',
        ],
        q: [
          ['Es war richtig.', 'Kassos|Dann schlafen wir beide schlecht. Aber wenigstens wach.'],
          [
            'Ich weiß es nicht.',
            'Kassos|(Er nickt langsam.) Das ist das erste Wort von dir, das ich dir ganz glaube.',
          ],
        ],
      },
      {
        if: 'an_silent',
        p: [
          'Kassos|Es ist ruhig in der Stadt. Zu ruhig. Du weißt etwas, das ich nicht weiß, Junge. Und ich habe beschlossen, nicht zu fragen.',
        ],
      },
    ],
    judge: [
      {
        if: 'an_arena',
        p: ['Nikandros|Dreißig Jahre rufe ich „Kämpft!“. Rate, wie oft ich selbst im Sand stand.'],
        q: [
          [
            'Hundertmal?',
            'Nikandros|Einmal. Ich war neunzehn. Mein Gegner auch. Ich gebe seitdem lieber nur noch das Zeichen.',
          ],
          [
            'Nie, oder?',
            'Nikandros|Einmal reicht. Seitdem sitze ich im Schatten und trage weiche Schuhe.',
          ],
        ],
      },
      {
        if: 'an_arena',
        p: [
          'Nikandros|Die Menge liebt dich. Letzte Woche liebte sie einen Bären. Gewöhn dich nicht dran.',
        ],
      },
      {
        if: 'an_arena',
        p: [
          'Nikandros|Ich habe Talias Kämpfe gezählt. Alle. Zweiundfünfzig. Ich habe es jedes Mal dem Rat gemeldet. Jedes Mal haben sie sich verzählt.',
        ],
      },
    ],
    talia0: [
      {
        if: 'an_arena',
        p: ['Talia|Wenn ich frei bin, weiß ich genau, was ich zuerst mache. Rate.'],
        q: [
          [
            'Ausschlafen?',
            'Talia|Nah dran. Ich setze mich auf die Tribüne. Ganz oben. Und esse Oliven, während unten niemand stirbt.',
          ],
          [
            'Deine Familie suchen?',
            'Talia|… Eine Schwester. Sie haben uns auf dem Markt getrennt. Sie war kleiner als ich. Jetzt vielleicht nicht mehr.',
          ],
        ],
      },
      {
        if: 'an_arena',
        p: [
          'Talia|Den Namen von jedem, den ich besiegt habe, weiß ich noch. Man muss sie behalten. Sonst waren sie nur Sand.',
        ],
      },
    ],
    sophron: [
      {
        if: 'ant_quiz',
        p: [
          'Sophron|Eine Frage ohne richtige Antwort, nur für dich. Darf man etwas Schlechtes tun, damit etwas Gutes daraus wird?',
        ],
        q: [
          [
            'Ja, wenn es sein muss.',
            'Sophron|Das sagt jeder, bis er derjenige ist, dem das Schlechte passiert.',
          ],
          ['Nein. Nie.', 'Sophron|Schön. Bewahr dir das. Es wird sehr schwer werden.'],
          [
            'Kommt darauf an.',
            'Sophron|Ha! Der Anfang jeder Philosophie. Und das Ende jeder Verabredung.',
          ],
        ],
      },
      {
        if: 'ant_quiz',
        p: [
          'Sophron|Man hat mich gefragt, was ich auf eine einsame Insel mitnehme. Ich sagte: einen, der mir widerspricht. Seitdem lädt mich keiner mehr auf Inseln ein.',
        ],
      },
    ],
    mara: [
      {
        p: [
          'Mara|Dreiundzwanzig Jahre dieser Stand. Ich erkenne am Schritt, wer nur schaut. Du? Du schaust und denkst an jemanden.',
        ],
        q: [
          [
            'An meine Freundin Mira.',
            'Mara|Dann nimm ihr etwas mit. Nichts Teures. Etwas, das man in der Hand halten kann, wenn es dunkel ist.',
          ],
          ['An Oliven.', 'Mara|HA! Endlich ein ehrlicher Kunde.'],
        ],
      },
      {
        p: [
          'Mara|Der Rat hat meinen Stand gezählt. Dann meine Oliven. Dann haben sie sich gestritten, wie viele es waren. Während sie stritten, haben sie elf gegessen.',
        ],
      },
      {
        if: 'done:labyr',
        p: [
          'Mara|Seit der Koloss gefallen ist, verkaufe ich Koloss-Oliven. Dieselben wie vorher. Aber jetzt mit Geschichte.',
        ],
      },
    ],
  },
  sea: {
    brannelli: [
      {
        p: ['Brannelli|Leg das Ohr an die Glocke. Was hörst du?'],
        q: [
          [
            'Nichts.',
            'Brannelli|Genau. Eine gute Glocke schweigt, bis man sie braucht. Such mal einen Menschen, der das kann.',
          ],
          [
            'Das Meer.',
            'Brannelli|Das ist dein eigenes Blut, Junge. Aber mir gefällt deine Antwort besser.',
          ],
        ],
      },
      {
        p: [
          'Brannelli|Eine Kanone von mir hat noch nie jemanden getroffen. Der Kapitän sagt, das läge am Zielen. Ich sage: Absicht.',
        ],
      },
      {
        if: 'sea_lost',
        p: [
          'Brannelli|Ich gieße eine Glocke für das Flaggschiff. Mit allen Namen. Sie wird schwerer als jede Kanone.',
        ],
      },
    ],
    liana: [
      {
        p: [
          'Liana|Hier fehlt noch ein Name. Kleine Insel, drei Palmen, ein sehr unfreundlicher Krebs. Wie soll sie heißen?',
        ],
        q: [
          [
            'Mira-Insel.',
            'Liana|Mira. Klingt nach jemandem, den man wiederfinden will. (Sie schreibt es ganz klein und ganz ordentlich.)',
          ],
          ['Krebsland.', 'Liana|Der Krebs wird das für eine Eroberung halten. Verkauft!'],
          ['Lio der Große.', 'Liana|Die Insel ist vierzig Schritte breit. … Na gut. Passt.'],
        ],
      },
      {
        p: [
          'Liana|Am Rand der Karte schreibe ich nicht „Ende der Welt“. Ich schreibe: „Hier war mir das Papier zu kurz.“',
        ],
      },
      {
        if: 'sea_lost',
        p: [
          'Liana|Ich musste das Graue Meer einzeichnen. Nicht als Nebel. Als Ort. Meine Hand hat zum ersten Mal gezittert.',
        ],
      },
    ],
    grumo: [
      {
        if: '!sea_lost',
        p: [
          'Grumo|Henk und ich haben als Kinder ein Floß gebaut. Es ist sofort gesunken. Seitdem wusste ich: Er knotet, ich trage.',
        ],
      },
      {
        if: '!sea_lost',
        p: [
          'Grumo|Pass auf, Seemannsprüfung. Es stürmt, der Mast bricht, der Koch singt. Was tust du zuerst?',
        ],
        q: [
          [
            'Den Mast sichern.',
            'Grumo|Anfänger. Erst den Koch. Sonst springt die Mannschaft freiwillig.',
          ],
          [
            'Den Koch stoppen.',
            'Grumo|BESTANDEN! Du fährst schon zur See, du weißt es nur noch nicht.',
          ],
        ],
      },
      {
        if: '!sea_lost',
        p: [
          'Grumo|Auf der Tafel steht Henks Name ganz unten. Ich lese immer von oben. Dann habe ich länger Hoffnung.',
        ],
      },
    ],
    pimo: [
      {
        p: [
          'Pimo|Ich kann schon drei Knoten! Den Kreuzknoten, den Doppelknoten und den, der nicht mehr aufgeht. Willst du den dritten?',
        ],
        q: [
          [
            'Zeig mal!',
            '|Nach einer Weile steckt dein Ärmel an einem Poller fest. Pimo strahlt.',
            'Pimo|Siehst du! Geht nicht mehr auf!',
          ],
          ['Lieber nicht.', 'Pimo|Das hat der Kapitän auch gesagt. Danach. Er steckt immer noch.'],
        ],
      },
      {
        if: 'sea_lost',
        p: [
          'Pimo|Ich will immer noch auf ein Schiff. Mama hat geweint, als ich das gesagt habe. Aber irgendwer muss doch die Leute zurückholen.',
        ],
      },
    ],
    brick: [
      {
        p: ['Brick|Koste mal. Sei ehrlich.'],
        q: [
          [
            'Schmeckt nach Schuh.',
            'Brick|Danke! Letzte Woche war es noch „nasser Schuh“. Es wird.',
          ],
          [
            'Köstlich!',
            'Brick|Schlechter Lügner. Gut. Gute Lügner machen mir Angst. Ich kenne einen.',
          ],
        ],
      },
      {
        p: [
          'Brick|Ich mag das Meer nicht. Es sieht jedes Jahrhundert gleich aus. Da verliert man die Übersicht. … Sagt man so. Redensart.',
        ],
      },
    ],
    sabia: [
      {
        p: ['Sabia|Mach die Augen zu. Riech. Woran denkst du?'],
        q: [
          [
            'An Zuhause.',
            'Sabia|Das ist Zimt. Alle denken bei Zimt an Zuhause. Sogar die, bei denen es nie welchen gab.',
          ],
          ['An Schweißfüße.', 'Sabia|(Sie schnuppert.) … Oh. Falsche Dose. Das ist der Käse.'],
        ],
      },
      {
        p: [
          'Sabia|Ein Händler wollte mir Sternenstaub verkaufen. Es war Salz. Ich habe es ihm als Mondstaub zurückverkauft.',
        ],
      },
      {
        if: 'sea_lost',
        p: [
          'Sabia|Die Witwen bekommen von mir Tee. Umsonst. Schreib das nirgends auf, ich habe einen Ruf als Halsabschneiderin.',
        ],
      },
    ],
    broder: [
      {
        p: [
          'Broder|Nachts greife ich noch nach dem Ruder. Meine Frau sagt, ich hätte sie dreimal nach Backbord gedreht.',
        ],
      },
      {
        p: ['Broder|Sag, Junge. Hast du sie auch gehört? Die anderen, unten im Schiff?'],
        q: [
          [
            'Ja.',
            'Broder|Dann bin ich nicht verrückt. Und du nicht allein. Das ist wenig. Aber es trägt.',
          ],
          ['Nein.', 'Broder|Gut. Dann behalte ich es für mich. Einer reicht.'],
        ],
      },
    ],
    henk: [
      {
        p: [
          'Henk|Grumo lässt mich nicht mehr aus den Augen. Er steht sogar vor dem Klo. Er sagt, er bewundert nur die Tür.',
        ],
      },
      {
        p: [
          'Henk|Ich kann seit dem Schiff keine Knoten mehr. Die Hände wollen nicht. Grumo macht sie jetzt für mich. Alle falsch. Ich sage nichts.',
        ],
      },
    ],
    tjark: [
      {
        p: ['Tjark|Willst du ein Geheimnis hören? Ich hab doch Angst gehabt.'],
        q: [
          ['Ich auch.', 'Tjark|Echt? DU? … Dann ist das ja gar nicht schlimm.'],
          [
            'Ich verrate es keinem.',
            'Tjark|Schwör auf den Kraken. … Nein, warte. Schwör auf was Nettes.',
          ],
        ],
      },
      {
        p: [
          'Tjark|Ich lerne jetzt schwimmen. Im Waschzuber. Broder ist mein Leuchtturm. Er hält die Kerze.',
        ],
      },
    ],
  },
};
