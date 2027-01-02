# Changelog

## 0.4 (in Arbeit) – Grafik
- **Echte Bodentexturen (Poly Haven):** Gras, Erde, Lehm, Fels – triplanar ohne Verzerrung an Wänden, mit **Normalmaps** (Oberflächenstruktur, nah am Spieler) und Anti-Kachel-Mischung beim Gras
- Feldwege sandig statt dunkel
- **Eigene Laubbäume mit Foto-Blättern und echter Rinde** (Poly Haven „Tree Small 02“): Stamm mit Wurzelansatz, verzweigte Äste, über 150 Blattzweige pro Baum, Blätter flattern im Wind, ganze Krone wiegt sich; 4 Baumformen, vereinfachte Krone ab 110 m. Ersetzt die Comic-Laubbäume; Kiefern nur noch vereinzelt in höheren Lagen
- Zweite Runde nach Test-Screenshots: Kronen dichter und größer, Bäume insgesamt größer; **Comic-Kiefern entfernt**; **Büsche jetzt ebenfalls aus Foto-Blättern**; rote Blumenbüsche und Blumengruppen entfernt; **Felsen mit derselben Foto-Steintextur wie der Boden** (statt fast schwarzer Kit-Felsen); Wiesen wirken in der Ferne grüner statt beige
- **Leistung:** Bäume, Büsche, Felsen und Pflanzen als „Thin Instances“ (wenige Zeichenaufrufe statt über tausend Einzelobjekte); Baumkronen weiter als 150 m vom Tal in vereinfachter Form; Wiegen der Bäume jetzt auf der Grafikkarte. Dynamische Auflösung senkt höchstens auf 1,5x und nimmt einen Schritt zurück, wenn er keine FPS bringt (kein verwaschenes Bild mehr ohne Nutzen). Im Testmodus (`?dev`) zeigt die FPS-Anzeige zusätzlich Frame-/Renderzeit, Zeichenaufrufe und Objektanzahl
- **Weniger Zeichenaufrufe:** Boden in 25 statt ca. 100 Teilen gezeichnet (je 2×2 Abschnitte zusammengefasst); Gebäude-Einzelteile pro Material zusammengeführt
- **Graswind ruhiger und unregelmäßig** – die Wiese „wogt“ nicht mehr wie ein sich hebender Boden; Bäume wiegen etwas sichtbarer
- **Fix Boden-Ruckeln:** Die Spielfigur „wippte“ im Stand jedes Bild um ca. 2 cm auf und ab (Bodenkontakt wurde nur in 2-cm-Schritten gesucht) – dadurch hob und senkte sich das ganze Bild. Jetzt wird die exakte Bodenhöhe bestimmt (Abweichung < 0,1 mm)
- **Gras überarbeitet:** feinere, dünnere Halme (170 pro Büschel statt 70), mehr Farbvariation inkl. trockener Halme, dunklere Halmansätze; Büschel niedriger (ca. 30 cm statt 55 cm) und dichter rund ums Tal
- **Foto-Gras** (Poly Haven „Grass Bermuda 01“): echte Grasbüschel, Halme mit Ähren und vereinzelt trockenes Gras, 3 gemischte Büschel-Varianten mit je 6–8 Grasbildern; gemaltes Gras nur noch als Rückfall
- **Gras wandert mit:** dichter Grasteppich im Umkreis von ca. 28 m um die Spielfigur (Qualität „Hoch“), am Rand sanft auslaufend, wird beim Laufen und Graben nachgeführt (kein Gras mehr über ausgehobenen Löchern); dafür kein Gras mehr in der Ferne → bessere Leistung. Boden grüner abgestimmt; Comic-Agaven entfernt
- **Gras/Bäume günstiger für schwache Grafik:** nur noch Sonne, Himmelslicht und Stirnlampe beleuchten Gras und Bäume (Gebäudelampen nicht), Gras ohne Schattenempfang (außer „Ultra“), 4–5 statt 6–8 Grasbilder pro Büschel, durchsichtige Ränder der Grasbilder beschnitten; Boden noch etwas grüner
- **Drei echte Schubkarren-Modelle** (eigene 3D-Modelle): Garten-Schubkarre 50 kg / 140 € (bisherige), Bau-Schubkarre 100 kg / 450 €, Profi-Schubkarre mit 2 Rädern 180 kg / 1.400 €; größer = langsamer (85 % / 80 % / 70 %). Räder drehen sich, Karre wird zum Schieben angehoben, Ladung als Erdhaufen in der Mulde
- Werkzeug wird beim Schieben der Schubkarre weggesteckt (beide Hände an den Griffen); Bedienungshinweise unten links statt in der Bildmitte
- **19 neue 3D-Modelle:** alle 6 Werkzeuge (Hand und Laden-Regal), kleiner Zinkeimer und großer Baueimer (mit Füllstand), Holzleiter, Grubenstempel (passt sich der Höhe an), LED-Baustrahler auf Stativ (leuchtende Scheibe); Requisiten: Sackstapel, Holzkisten, Fässer, Paletten, Werkbank, Bauzaun; Plattformwaage am Rohstoffankauf mit Gewichtsanzeige. Bei Ladefehlern bleiben die alten Formen als Rückfall
- **Fix Baustrahler:** Aufstellen ließ das Bild schwarz werden/neu laden – jedes neue Licht zwang alle Materialien zum Neukompilieren. Jetzt gibt es von Anfang an zwei feste Arbeitslichter, die zu den nächsten Strahlern wandern. Licht zeigte außerdem nach hinten (weißer Lichtpunkt am Hinterkopf) – Richtung korrigiert, Glanzlicht abgeschwächt
- **Schubkarre:** Griffe folgen jetzt exakt den Händen (Karre wird passend angekippt und nachgeführt), Arme greifen auf Griffbreite
- **Behälter mit fester Füllmenge:** Eimer und Schubkarren fassen immer gleich viel; „Tragfähigkeit“ wirkt nur noch auf das Tragen mit bloßen Händen. „Kraft“ macht zusätzlich das Schieben der Schubkarre schneller (+3 % pro Stufe, höchstens normales Gehtempo)
- Arme minimal länger, Schubkarre dadurch flacher geschoben; **Aufnehmen/Abstellen der Schubkarre animiert** (in die Hocke, Karre gleitet in die Hände bzw. wird sanft abgesetzt, genau dort, wo sie gerade steht)
- Baumodus (B) nur noch mit freien Händen und wenn man gerade nichts tut (nicht beim Tragen/Schieben, Graben, Klettern); wer im Baumodus etwas aufnimmt, verlässt ihn. **Fix nachts:** Stirnlampe saß im Kopf und beleuchtete Nacken/Hinterkopf von innen (weißer Punkt) – sitzt jetzt vor dem Gesicht
- **Versionsanzeige** unten links (Version + Zeitpunkt des Updates)
- **Stirnlampe** muss jetzt für 3 € im Minenbedarf gekauft werden (ersetzt Taschenlampe + automatisches Helmlicht), an/aus mit F; im Dunkeln (Nacht, Tunnel) erscheint unten links der Hinweis „F Stirnlampe einschalten“ bzw. wo es sie gibt
- **Ducken** (C halten): niedrige Haltung, langsamer, kein Sprinten/Springen, Kamera tiefer; passt durch Tunnel ab ca. 1,2 m Höhe, Aufstehen nur mit genug Kopffreiheit

## 0.5 – Meilenstein 1 „Fundament“ (in Arbeit)

### 0.5.NNN – Hanne spricht
- **Hanne hat eine Stimme:** Alle 13 Anrufe sind auf Deutsch vertont, 47 Sätze, alle gleich laut. Auf Englisch läuft vorerst nur der Text
- **Neue Anruf-Ansicht:** Klingelt es, schaut unten rechts dein Tablet ins Bild und rüttelt. Nimmst du es, heben beide Hände es hoch, und du siehst den Anruf: „Annehmen“ oder „Später“. Im Gespräch: Hannes Porträt, Gesprächszeit und roter Knopf zum Auflegen. Wer gerade spricht, steht mit dem Satz als Untertitel darunter
- **Auflegen zählt:** Wer mitten im Gespräch auflegt, bekommt diesen Anruf nicht noch einmal. Beim ersten Anruf ist dann auch das Geschenk weg. Nicht angenommene Anrufe kommen weiterhin wieder
- **Neuer Anruf „Glückwunsch“:** Hast du 100 kg Kernmetall verkauft und das Sieg-Fenster geschlossen, ruft Hanne an und gratuliert, einmal. Wer schon gewonnen hat, bekommt den Anruf noch; sehr alte Spielstände aus der Zeit vor den Anrufen nicht
- **Du antwortest selbst:** Nach der Auswahl spricht deine Figur einen ganzen Satz (41 auf Deutsch, auf Englisch als Text), erst dann antwortet Hanne. Klick oder Leertaste überspringt
- Beide Stimmen sind mit KI erzeugt (ElevenLabs) und frei erfunden, Angaben in `docs/LIZENZEN.md`. Bei Steam angeben

### 0.5.370 – Kiespresse
- **Neue Maschine:** Die Kiespresse (3.500 €, 6 kW, unter „Verarbeitung“) presst Feldstein, Sandstein, Schiefer, Kalkstein, Granit und Basalt zu Kies. Aus 1 kg Stein wird 1 kg Kies, so schnell wie ein Förderband, auch mit den Band-Upgrades
- Erze, Kohle, Kristalle, erzhaltiges Gestein, Erde, Lehm und Sand laufen unverändert durch
- **Noch kein Geschäft:** Kies bringt 0,75 €/kg, weniger als jeder dieser Steine. Das steht auch in der Beschreibung
- Band hinten hinein, vorn heraus wie beim Steinbrecher, auch zum Einbauen in ein laufendes Band. Der Stempel fährt nur, wenn Material kommt und Strom da ist. Der Steinbrecher bleibt, wie er war

### 0.5.368 – Förderbänder doppelt so stark
- **Alles, was fördert, schafft das Doppelte:** Förderband 30 kg/s (vorher 15), Steilband 24, Becherwerk 44, Sieb 36, Brecher 30, Räumband 50, Teiler, Zusammenführer und Silo 120. Die drei Band-Upgrades bringen 60, 120 und 240 kg/s, die Preise bleiben
- **Strom steigt mit:** beladene Bänder brauchen 5 kW je 20 m, mit den Upgrades 10, 20 und 40 kW. Je Kilogramm ist das so viel wie vorher. Reicht der Strom nicht, läuft das Band langsamer, aber nicht schlechter als bisher
- Der Schaufelradbagger SR 45 läuft jetzt schon mit „Stärkerer Motor“ (5.000 €) durch, der SR 100 mit „Schneller Gurt“. Texte und Warnungen nennen die neuen Werte

### 0.5.367 – Voll heißt wieder „Voll!“, Hanne rät zur Lore, Warnung vor zu langsamen Bändern
- **Fehler behoben:** Neben einer vollen Schubkarre (auch Eimer, Trichter, Lore, Becherwerk, Band) gräbst du nicht mehr unbemerkt auf einen Haufen. Es kommt „Voll!“, unten steht der volle Behälter
- **Fehler behoben:** Lagen 250 Steine herum, kamen nie wieder neue. Jetzt verschwinden die am weitesten entfernten
- **Hanne ruft an,** wenn du mit der Schubkarre 500 kg verkauft hast, und rät zu Gleis und Lore. Wer schon Lore oder Band hat, bekommt den Anruf nicht
- **Warnung in der Bauvorschau und beim Aufstellen:** Graben SR 45, SR 100, Tunnelbagger oder Bohrmaschine mehr, als deine Bänder schaffen, stehen dort beide Mengen und das passende Band-Upgrade

### 0.5.365 – Blechdose zum Start, Funde im Boden
- **Alte Blechdose:** Du beginnst mit einer Dose für 1,5 kg in der Hand. Sie lässt sich ablegen und wieder aufnehmen, aber weder kaufen noch verkaufen, und es gibt keinen Ersatz. Spielstände ohne Eimer bekommen sie dazu. Die Aufgabe „Eimer kaufen“ zählt sie nicht
- **Kein Handvolumen mehr:** Die Hände halten keine Erde, keine Steine und keine Barren. Ohne Behälter fällt das Ausgegrabene auf einen Haufen neben dich
- **Funde im Boden:** Münzen, Pfandflaschen, Dosen, Schlüssel, altes Werkzeug, Hufeisen und Silbermünzen bleiben beim Graben von Hand in Erde und Lehm liegen. E hebt sie auf. Münzen zählen sofort als Geld, alles andere kommt in die Hände (4 Plätze, mit „Tragen“ bis 9) und wird an der Waage zum festen Stückpreis verkauft
- **Fundchance:** im ersten Meter 5 % je Schlag mit den Händen bis 14 % mit dem Spaten, bis 5 m abnehmend. Mehr Abtrag je Schlag und der Skill „Fundglück“ erhöhen sie. Steht im Steckbrief der Grabwerkzeuge. Die erste Münze ist sicher
- Anzeige der Hände unten im Bild und im Inventar, neuer Eintrag im Handbuch. Zwei Sätze von Hanne sprechen jetzt von der Blechdose

### 0.5.364 – Hanne ruft an
- **Neuer Start:** Kurz nach „Neues Spiel“ klingelt das Tablet. Tab nimmt ab: Hanne vom Minenbedarf ist dran. Du antwortest mit 1 bis 3, den Pfeiltasten oder der Maus, das Gespräch verläuft je nach Antwort anders
- **Startgeschenk zur Wahl:** kleiner Eimer, Kinderschaufel oder ein Skillpunkt, einmal pro Spiel. Eimer und Schaufel erledigen die passende Start-Aufgabe gleich mit
- **Zehn weitere Anrufe:** nach den fünf Start-Aufgaben, am ersten Abend, bei der ersten Lore, beim ersten Band, bei 35, 250, 450 und 1.000 m, beim ersten Kernmetall und nach einem Neustart. Verpasste Anrufe holst du im Tablet nach
- Abschalten: Einstellungen, „Anrufe von Hanne“. Alte Spielstände bekommen nur Anrufe zu Dingen, die noch kommen
- **Sprachaufnahmen vorbereitet:** `assets/sound/anruf/de/<Anruf>_<Satz>.mp3`, danach `node tools/stimmen.mjs` (mit `--text` druckt es alle Sätze). Ohne Aufnahme läuft nur der Text

### 0.5.363 – Bänder laufen nur noch über einen Zusammenführer zusammen
- **Kein automatischer Zusammenführer mehr:** Ziehst du ein neues Förderband seitlich an ein vorhandenes, wird die Vorschau rot und sagt, was zu tun ist: zuerst einen Zusammenführer ins Band setzen, dann das neue Band dort anschließen. Aufteilen wie bisher mit Teiler oder Sortieranlage.
- **Ein Eingang, ein Band:** Ein zweites Band lässt sich nicht mehr neben eine Nahtstelle oder in den belegten Eingang einer Maschine legen. Zusammenführer, Trichter, Silo, Generator und Annahme nehmen weiter mehrere Bänder.
- **Gebautes bleibt:** Was schon steht, läuft weiter.

### 0.5.362 – Richtungsplan, echte Skill-Werte und Rückgängig-Taste
- **Teiler und Sortieranlagen:** neues Fenster mit Richtungsplan. An jedem Ausgang siehst du, was dort herauskommt. Ganze Gruppen wie „Erze und Metalle“ stellst du mit einem Klick um, „Alles geradeaus“ setzt zurück. Geht Material zu einem Ausgang ohne Band, steht dort eine Warnung.
- **Skills:** Jede Karte zeigt, was die nächste Stufe bringt, zum Beispiel „Spaten 18 → 20,7 kg je Schlag“.
- **Rückgängig-Taste:** Z nimmt im Baumodus das zuletzt Gebaute zurück, bis zu 10 Schritte, zum vollen Preis. Ein Band, in das eine Maschine eingebaut war, ist danach wieder wie vorher. Volle Loren und Maschinen, die schon gegraben haben, bleiben stehen. Am Controller gibt es dafür noch keinen Knopf.
- **Tastenmenü:** Auf Deutsch heißen die Tasten Y und Z jetzt so wie auf der deutschen Tastatur.

### 0.5.361 – Hinweis unter den Aufgaben
- Der kleine Hinweis „So geht’s: im Tablet unter ‚Aufgaben‘ (Tab)“ steht jetzt immer unter den angepinnten Aufgaben, nicht nur bei den ersten fünf.

### 0.5.360 – Kleinerer Aufgabenkasten
- **Aufgaben links im Bild:** Jede angepinnte Aufgabe ist jetzt eine kurze Zeile mit Stand und Balken. Mit fünf Aufgaben ist der Kasten nur noch rund halb so hoch wie vorher.
- **Balken immer sichtbar,** auch bei 0 und bei Aufgaben, denen noch etwas fehlt (zum Beispiel Förderband ohne Strom).
- **Die genauen Erklärungen** samt Belohnung stehen im Tablet unter „Aufgaben“. Bei den ersten fünf Aufgaben weist eine kleine Zeile darauf hin.

### 0.5.359 – Acht neue Aufgaben
- **Neu im Tablet,** alle für den Betrieb, nicht fürs Kaufen: Erster Auftrag · Volles Lager (5.000 kg durch ein Silo) · Sauber gesiebt (5.000 kg) · Räumband im Einsatz (5.000 kg aus Haufen) · Haufen wegsaugen (5.000 kg) · Gut sortiert (20.000 kg) · Erster Stollen (30 m mit dem Tunnelbagger) · Frische Luft (10 Minuten Lüfter in 450 m Tiefe).
- **30 Skillpunkte mehr:** Ein Durchgang bringt jetzt bis zu 336 Punkte, der ganze Skilltree kostet 341.
- „Erster Auftrag“ steht unter „Anfang“, die anderen unter „Förderband“ und „Tiefe“. Alte Spielstände bekommen die Aufgaben dazu.

### 0.5.358 – Belohnung für Betrieb statt für Kaufen
- **Neue Regel:** Nach den ersten Schritten (bis zur Schubkarre) gibt es Belohnungen nur noch für das, was Werkzeuge und Maschinen leisten. Kaufen und Hinstellen bringt nichts mehr.
- **Lücke geschlossen:** Wer Maschinen aufstellte, die Belohnung abholte und alles wieder abbaute, machte aus 500 € rund 49.000 €, ohne zu graben. Das geht nicht mehr.
- **Umgebaut sind 28 Aufgaben,** zum Beispiel: 300 kg mit der Lore verkaufen, 3.000 kg durch einen Trichter, 50 kg Barren schmelzen, 20 Minuten Windstrom, 10 Minuten Wasser abpumpen, 50 m Bohrschacht, 50 t im Tagebau. Der Fortschritt steht im Tablet, links im Bild als schmaler Balken.
- **Neue Tiefenstufen** statt der drei Bohrkopf-Käufe: 700 m, 1.400 m und 2.600 m.
- **Kleinere Belohnungen:** Pumpe 2.500 € (vorher 12.000 €), Steinbrecher 10.000 € (20.000 €), Bandmotor 4.000 € (5.000 €), harter Fels 1.000 € (2.000 €), Trichter 400 € (800 €), nach oben fördern 200 € (300 €). Skillpunkte unverändert.
- **Neun Erfolge ebenso:** zum Beispiel zählt „Feinschliff“ erst nach 1 Tonne mit einem Werkzeug auf Stufe 3. Vorher gab es 100 € für Verbesserungen an den bloßen Händen, die rund 5 € kosten.
- **Alte Spielstände:** Geschafftes bleibt geschafft, wartende Belohnungen bleiben abholbar. Die neuen Zähler beginnen bei null.

### 0.5.357 – Kein Ruckeln mehr beim Abschaufeln
- **Haufen abschaufeln:** Lagen mehrere Steinhaufen herum, ruckelte das Bild bei jedem Schlag, und zwar umso mehr, je mehr Haufen es waren. Das Spiel berechnete in jedem Bild alle Haufen neu, auch die unberührten. Jetzt nur noch den, an dem du gerade schaufelst.
- Im Testbrowser gemessen, Rechenzeit je Bild beim Schaufeln: 30 Haufen 45 → 6 ms, 90 Haufen 129 → 7 ms, 200 Haufen 211 → 9 ms. Auch beim Gehen zwischen vielen Haufen sind die kurzen Hänger kleiner.
- Am Aussehen ändert sich nichts.

### 0.5.356 – Bänder zusammenführen
- **Zusammenführer von selbst:** Ziehst du ein neues Förderband seitlich oder schräg von hinten an ein vorhandenes, baut das Spiel dort den Zusammenführer ein und schließt das neue Band an. Die Vorschau zeigt ihn vorher, die 150 € stehen in der Bauleiste.
- Steht in der Nähe schon ein Zusammenführer, wird der genommen.
- Von vorn, wo das Band herausläuft, geht es nicht. Die Vorschau sagt dann, warum.
- Zum Aufteilen nimmst du weiter den Splitter.

### 0.5.355 – Maschinen ins laufende Band einbauen
- **Direkt einbauen:** Teiler, Zusammenführer, Sieb, Steinbrecher, beide Sortieranlagen und alle Öfen lassen sich in ein vorhandenes Förderband setzen. Einfach aufs Band zielen: Das Teil rastet ein und dreht sich in Laufrichtung, das Spiel nimmt das Stück Band heraus und schließt beide Seiten an.
- Das herausgenommene Band wird gutgeschrieben, die Ladung bleibt auf dem Band.
- **Abbauen:** Baust du das Teil wieder ab, schließt sich das Band von selbst (kostet nur die fehlenden Meter).
- Geht es an einer Stelle nicht, wird die Vorschau rot und nennt den Grund: Steilband, zu steil, zu kurz, zu hoch über dem Boden oder ein Trichter schüttet genau dort aufs Band.
- Bisher ließ sich ein Teiler zwar aufs Band stellen, war aber nicht angeschlossen.

### 0.5.354 – Neue Meisteraufgaben
- **Drei neue Meisteraufgaben:** Edelsteinsammlung (an einem Tag je 20 kg von allen sechs Edelsteinen verkaufen), Alle neun Barren (an einem Tag je 50 kg von jeder Sorte) und Große Nacht (100 t zwischen 22 und 6 Uhr). Bei den ersten beiden steht dabei, was heute noch fehlt.
- **Schwerer:** 5 Mio. € statt 1 Mio. € am Tag, 300 t statt 100 t am Tag.
- **Weg:** „Ein Tag ohne Störung“ (20 leere Bandstücke reichten dafür) und „10 Nachtaufträge“. Die normalen Nachtaufträge bleiben unverändert.
- Es sind jetzt acht Meisteraufgaben mit je 10 Punkten, ein Durchgang bringt 306 statt 296 Skillpunkte.

### 0.5.353 – Skilltree
- **17 Skills mit 79 Stufen** in der App „Skills“: Körper, Graben, Transport und Handel, Technik und Schutz. Gelernt wird mit Punkten statt Geld, jederzeit und überall. Jeder Skill hat eigene Kosten, und die Stufen wirken unterschiedlich stark.
- **Neu dabei:** Fundglück, Schubkarre, Loren schieben, Aufträge, Kohle sparen, Wartung und Lunge. Die übrigen zehn wurden neu abgestimmt, die Meisterstufen sind gestrichen.
- **Punkte** gibt es für abgeholte Aufgaben, zehn Tiefenmarken und neun Mengen verkaufter Tonnen. In einem Durchgang sind 296 der 341 Punkte erreichbar.
- **Sieben Meisteraufgaben** mit je 10 Punkten, zum Beispiel 1 Mio. € an einem Spieltag oder ein Tag ohne Störung.
- **Zurücksetzen geht nicht.** Lernen braucht deshalb zwei Klicks. Beim Neustart beginnen alle Skills bei null.
- **Anpinnen:** Angepinnte Aufgaben bleiben mit Haken stehen, bis du die Belohnung abholst. Es rutscht nichts mehr von selbst nach.
- **Computer im Laden:** Der Reiter „Fähigkeiten“ ist weg.
- **Alte Spielstände:** Fähigkeiten starten bei null, die Punkte für bereits Geschafftes sind da.

### 0.5.352 – Aufgaben im Tablet
- **Fünf Start-Aufgaben gleichzeitig:** graben, verkaufen, Eimer kaufen, 2 kg Steine sammeln, Kinderschaufel kaufen. Die Reihenfolge ist frei.
- **Danach öffnet sich die ganze Liste:** 46 Aufgaben in fünf Gruppen (Anfang, Schiene, Förderband, Strom, Tiefe), ebenfalls in freier Reihenfolge. Vorher war je Weg immer nur die nächste offen.
- **Anpinnen:** Bis zu fünf Aufgaben stehen links im Bild. Ist eine geschafft, rückt die nächste aus derselben Gruppe nach.
- **Belohnungen abholen:** Das Geld kommt nicht mehr von selbst, du holst es in der App „Aufgaben“ ab, einzeln oder alle zusammen. Eine rote Zahl an der App, das Widget und ein Hinweis links zeigen, was wartet.
- **Alte Spielstände:** Was schon erfüllt ist, zählt als geschafft, ohne Nachzahlung.

### 0.5.350 – Das Tablet
- **Tab öffnet ein Tablet** mit Homescreen: acht Apps, vier Widgets (Produktivität, Einnahmen, Nächste Aufgaben, Hier liegt noch Geld) und an der Seite der Aufzug. Er zeigt deine Tiefe, deinen Rekord und die nächsten Schichten. Widgets und Aufzug lassen sich anklicken.
- **App „Bauen“ ersetzt das alte Baumenü:** sieben Gruppen, 39 Teile mit Bildern aus den echten Modellen, Preis, Beschreibung und „Aufstellen“. Die Taste B entfällt. Beim Bauen führt Tab zurück zu den Teilen, Rechtsklick beendet.
- **Betriebsübersicht aufgeteilt** auf die Apps Aufgaben, Betrieb, Aufträge und Strom.
- **Neu im Betrieb:** Einnahmenkurve der letzten 24 Spielstunden, kg je Stunde (automatisch und von Hand) und die Liste, wo noch Unverkauftes liegt.

### 0.5.349 – Abbaumenge wird richtig angezeigt
- **Anzeige unten:** Die kg pro Schlag enthalten jetzt deine Kraft, die Verbesserungen des Werkzeugs und deine Neustart-Boni. Vorher stand dort immer der Grundwert.
- **Laden:** Karte und Steckbrief eines Werkzeugs rechnen ebenso, auch Schläge und Abbau pro Minute mit deinem Grabtempo.

### 0.5.348 – Bauvorschau und Baumenü
- **Vorschau immer da:** Grün heißt „passt“, Rot heißt „passt nicht“, bei allem, was du aufstellst. Bisher verschwand sie beim Blick in die Ferne, beim Blick auf ein vorhandenes Band und bei Strecken, die nicht gehen (zum Beispiel „Kurve zu eng“). Jetzt siehst du auch dort, was los ist.
- **Abstand:** Große Maschinen halten in der Vorschau Abstand zu dir, statt dass du mitten in ihnen stehst. In engen Gruben bleiben sie, wo du hinzielst.
- **Reichweite beim Bauen:** 10 m statt 4 bis 6 m, 5 m nach oben und unten statt 3,5 m. Leitern wie bisher.
- **Pfeile:** Ein Ausgang ohne Anschluss ist orange statt rot. Laufrichtungspfeile einer Strecke, die nicht geht, sind rot.
- **Baumenü mit sieben Gruppen:** Förderbänder, Verarbeitung, Schacht, Bahn, Strom, Bohren und Graben, Licht und Sicherheit (Tasten 1–7).

### 0.5.347 – Werkzeugwand am Laden
- **Werkzeugwand** auf der Veranda, rechts neben der Ladentür, auch nachts erreichbar: zehn gleiche Haken, an jeden passt jedes Werkzeug, darunter ein Brett für fünf Eimer. Was du kaufst und nicht in deine fünf Plätze passt, landet dort.
- **Bedienung mit E:** Werkzeug nehmen, bei vollen Plätzen gegen das in deiner Hand tauschen, an einen freien Haken hängen. Eimer genauso auf dem Brett. Ablegen und Aufheben mit G geht weiterhin überall.
- **Inventarfenster:** Die Werkzeugkiste entfällt, eine Zeile zeigt, was an der Wand hängt. Draußen Abgelegtes lässt sich am Laden weiterhin zurückholen, es hängt dann an der Wand. Der Inhalt der alten Kiste hängt nach dem Laden ebenfalls dort.
- Wagenrad, Säcke, Kiste und Fass auf der Veranda haben dafür Platz gemacht.

### 0.5.346 – Schubkarre und Lore: Hände, Auskippen, Erdwand
- **Schubkarre schieben:** Handschuhe an den Griffen, die Karre etwas weiter vorn, du gehst leicht gebeugt. Vor Hindernissen nimmst du sie näher heran.
- **Schubkarre auskippen:** nach vorn, sichtbar mit Erde und Steinen. Gilt an der Annahme, in Lore, Trichter, Band, Ofen, Eimer und Eimerzug. Stehst du schräg, drehst du dich zum Ziel. Verkauft wird wie bisher sofort.
- **Erdwand:** Das Rad rollt an Kanten bis 1,2 m hoch, statt in der Erde zu stecken. Vor höheren senkrechten Wänden hält die Karre an.
- **Lore schieben:** Die Hände liegen am oberen Rand, auch in der Schulteransicht.
- **Lore auskippen:** Die Mulde kippt zur Seite, der Inhalt rutscht als zusammenhängender Strom über die Kante. Gilt auch für die große Lore und den Lokbetrieb.
- **Ladung der Lore** im selben Stil wie in Schubkarre und Eimer.

### 0.5.345 – Ladung liegt richtig im Behälter, Haufen werden dort kleiner, wo du schaufelst
- **Ladung in Schubkarren und Eimern** folgt der Innenform, füllt sich vom Boden her und zeigt die Mischung: feine Schüttung, in der Bruchsteine, Erz oder Kristalle stecken. Wenige Steine liegen einzeln.
- **Haufen abschaufeln:** Der Haufen verliert Material auf deiner Seite, die Steine darüber rutschen nach, der Rest bleibt liegen. Von einer anderen Seite beginnt ein neuer Abstich, neues Material füllt ihn wieder auf. Die Form steht im Spielstand. Mengen und Tempo sind unverändert, Haufen mit Barren bleiben wie bisher.
- **Schaufel:** Zwischen den kleinen Steinen liegen jetzt auch größere.

### 0.5.344 – Kein grelles Weiß mehr rund um Raseneisenerz
- **Behoben:** In rund 4 bis 10 m Tiefe leuchtete die Erde rund um Raseneisenerz grell weiß, mit eckigem Rand. Der Bodenshader hellte sie dort bis zum Achtfachen auf. Jetzt laufen die Erdschichten rund um das Erz normal weiter.

### 0.5.343 – Gleise mit Steigung, Stützen und Weichen
- **Gleise über Gruben und in die Tiefe (A68):** Fehlt der Boden darunter, baut das Spiel von selbst eine Brücke aus Stahl mit Stützen und einem Holzsteg zum Laufen. Klickst du auf den Grubenboden, führt das Gleis als Rampe hinunter. Mit dem Mausrad setzt du das Ziel höher (bis 12 m).
- Höchstens 22 % Steigung. Ist es zu steil, steht dabei, wie viele Meter fehlen. Die Bauleiste zeigt Steigung und Höhe der Stützen.
- Unter einem Gleis auf Stützen darfst du graben, die Stützen wachsen mit (bis 20 m). Unter Gleisen am Boden bleibt der Boden geschützt.
- **Weichen (A69):** Beginnt oder endet ein neues Gleis mitten auf einem alten, entsteht dort eine Weiche. Sie kostet nichts extra. E am Hebel stellt sie um, der helle Pfeil zeigt den Weg. Beim Schieben einer Lore geht E schon vor der Weiche.
- Kommt ein Zug aus dem Abzweig, stellt er die Weiche selbst. Die Lok stellt sie auf dem Rückweg zum Ladepunkt ebenfalls selbst.
- Loren auf dem Nachbargleis einer Weiche oder auf einem kreuzenden Gleis kuppeln nicht mehr versehentlich an.

### 0.5.342 – Ladentüren und Gleise an der Annahme
- **Der Minenbedarf hat Schiebetüren (A79):** Um 24 Uhr gehen sie zu und um 6 Uhr wieder auf, nachts hängt ein Schild „Geschlossen“ daran. Von innen öffnen sie sich immer, eingesperrt wird niemand. Steht jemand, eine Schubkarre oder ein Eimer im Weg, warten sie.
- An die Werkzeugkiste kommst du von draußen nur noch, solange der Laden offen ist.
- **Gleise rasten an der Annahme und der Loren-Annahme ein (A62):** Ziel grob aufs Gitter, den Rest macht das Spiel. Das Gleis führt gerade über das Gitter, und die Lore hält genau über der Mitte. Du kannst die Strecke auch dort beginnen. Gelbe Pfeile zeigen beim Bauen die freien Seiten.
- Ein zweites Gleis endet am Rand des Gitters und kippt von dort aus hinein.

### 0.5.341 – Dichte Wiese, matte Gleise
- **Weitaus mehr Gras (A47):** Die Wiese reicht jetzt rund 65 m weit statt 20 m (Grafikstufe Mittel; Niedrig 35 m, Hoch 85 m, Maximal 110 m) und ist auch in der Nähe dichter.
- **Nichts taucht mehr auf:** Jeder Halm wächst und schrumpft stufenlos mit dem Abstand, statt am Rand aufzuploppen. Blumen stehen in kleineren Büscheln. Ferne Halme haben keine dunklen Ränder mehr.
- **Neue Einstellung „Dichte Wiese bis in die Ferne“:** ausschalten, falls es auf schwachen Geräten ruckelt. F9 misst den Unterschied mit.
- **Keine weißen Blitze mehr auf den Gleisen (A64):** Die Schrauben an den Schienenstößen hatten kein eigenes Material und glänzten weiß; die Schienen sind jetzt matter, abgefahrener Stahl.

### 0.5.340 – Nachtaufträge
- **Jeden Abend um 22 Uhr** meldet sich ein Kunde, der bis 6 Uhr etwas braucht. Jedes Kilo davon bringt sofort mehr Geld, die ganze Menge zusätzlich einen Bonus. Wer es nicht schafft, verliert nichts.
- **Vier Arten:** Erde (300 kg, doppelter Preis), Steine (40 kg, mit Spitzhacke 80 kg, dreifacher Preis), Lehm (200 kg, doppelter Preis), Großlieferung (1.500 kg, egal welches Material, 1,5-facher Preis, erst mit Lore oder Band). Die Mengen wachsen mit der Mine.
- Der Auftrag steht mit Fortschritt über den Zielen und in der Betriebsübersicht. Lieferungen über Lore und Förderband zählen mit, auch während du auf der Bank ausruhst.

### 0.5.339 – Vier Wege statt einer Zielliste
- **Nach der Schubkarre sind vier Ziele gleichzeitig offen**, je eines auf den Wegen Schiene, Förderband, Strom und Tiefe. Die Reihenfolge bestimmst du.
- **Neue Schritte:** 25 m Gleis, zweite Lore, 10.000 kg mit der Lore, Grubenlok, große Lore, Steilband oder Becherwerk, Strommasten, Solarmodul, Akku, Windrad, Erdwärme.
- **„Baumodus öffnen“ ist kein Ziel mehr.** Das Lore-Ziel erklärt jetzt das Baumenü.
- **Betriebsübersicht (Tab):** zeigt alle Wege mit erledigten, aktuellen und kommenden Schritten.
- **Alte Spielstände:** Erledigtes zählt weiter, bezahlt wird nichts doppelt.

### 0.5.338 – Mehr Zeit in der Grube, größere Ladung
- **Große Schaufel:** 10 kg je Schlag (vorher 12).
- **Eimer:** kleiner 10 kg, großer 20 kg (vorher 5 und 12).
- **Schubkarren:** 100, 175 und 250 kg (vorher 50, 100 und 180). Preise unverändert.
- **Löffel** gräbt bis 1 m tief, die Hände weiter bis 0,5 m.

### 0.5.337 – Auf die Schubkarren springen (Spielinhalt wie 0.5.336, nur ein Test angepasst)
- **Laden:** Man kann auf die ausgestellten Schubkarren und darüber springen, steht oben ruhig auf dem Rand der Wanne und kommt in jede Richtung wieder herunter. Seit 0.5.335 waren sie gesperrt, davor blieb man darin stecken.

### 0.5.335 – Verkaufsliste, nichts schwebt, ruhige Dämmerung
- **Verkaufen:** Die Meldung nennt jede Sorte und das Geld, zum Beispiel „500 kg (400 kg Erde, 100 kg Feldstein) → +203,80 €“. Das gilt für Waage, Annahme, das Auskippen der Lore und die Übersicht am Morgen.
- **Loser Fels fällt:** Ist ein Feldstein ringsum freigegraben oder hängt er nur noch an einer dünnen Spitze, bricht er herunter und liegt als Haufen da. Schwebt schon einer, genügt ein Schlag darauf, auch mit der Schaufel. Er bringt ungefähr so viel wie mit der Spitzhacke.
- **Grenzsteine** sinken mit dem Boden, wenn man unter ihnen gräbt.
- **Feldsteine im Boden** haben einen natürlichen, unregelmäßigen Umriss und eine Felsoberfläche statt heller Flecken mit geraden Kanten.
- **Laden:** Über Schubkarren und andere Möbel kann man nicht mehr springen, man blieb darin stecken. Auch auf niedrigen Geländern hängt man nicht mehr fest.
- **Dämmerung und Schlafen laufen ruhiger:** Bei jeder kleinen Änderung der Helligkeit wurden alle rund 160 Materialien neu geprüft, beim Schlafen ab etwa 5 Uhr in jedem Bild. Das entfällt.

### 0.5.334 – Einheitliche Tasten: E für Material, R für Schubkarre und Lore
- **Ein Druck auf E leert alle Eimer**, überall gleich: Waage, Annahme, Lore, Trichter, Förderband, Becherwerk, Kraneimer und Schmelzofen (dort nur Erz).
- **R greift Schubkarre und Lore** und lässt sie wieder los. G bleibt für Eimer, Kohlesäcke und Werkzeug. Shift+E zum Schieben entfällt.
- **Schubkarre in die Lore kippen** geht jetzt mit E.
- **Lore nur schieben:** Zurückgehen zieht sie nicht mehr mit. Entfernst du dich, lässt du von selbst los.
- **Weg vor dem Laden:** Speicherpult und Werkzeugständer. Gespeichert wird weiter automatisch alle 2 Minuten und über das Menü.

### 0.5.333 – Kleine Verbesserungen: Hinweise, Eimer, Bauvorschau
- **Hinweise** sind rund ein Viertel größer: Infokarte rechts, Tastenhinweise, Meldungen, Tippkarten, Preiskarten im Laden. Auf kleinen Fenstern bleibt die Größe wie bisher.
- **Steine aufheben** füllt jetzt alle Eimer nacheinander, mit einem Druck auf E. Bisher blieb es am fast vollen Eimer hängen.
- **Größerer Abstand zum Aufheben:** Steine 1,1 m um den Zielpunkt (vorher 0,75 m), Eimer, Schubkarren und Säcke 2,6 m (vorher 2 m), Werkzeuge 2,4 m (vorher 1,8 m).
- **Bauvorschau:** Reicht das Geld nicht, ist die ganze Strecke rot, auch bei Gleisen, Bändern und Steilbändern.
- **Annahme:** Die gelb-grauen Streifen flackern an den Ecken nicht mehr, sie lagen dort doppelt.
- **Bestzeiten-Tafel** steht rund 3 m weiter vorne neben dem Laden.

### 0.5.332 – Nichts hängt mehr in der Luft
- **Förderbänder** stehen auf Stützen, die beim Graben bis 20 m mitwachsen (vorher 8 m). Ab 5 m sind es Gerüsttürme mit Querstreben. Tiefer als 20 m lässt sich unter einer Stütze nicht graben, das Spiel sagt warum. Bänder lassen sich jetzt auch über bis zu 20 m tiefe Gruben bauen.
- **Steilbänder** haben jetzt ebenfalls Stützen bis zum Boden.
- Stützen rücken zur Seite, wenn eine Maschine, ein Gleis oder ein anderes Band darunter steht.
- **Bohrmaschine:** Sie hält über Gebautem unter Tage an, nennt das Hindernis und bohrt nach dem Abbauen von selbst weiter. Das gilt auch für die Kammern der Sohlen. Lampen und Leitern packt sie ein, das Geld kommt zurück.
- **Alte Spielstände:** Nichts wird gelöscht. Bänder bekommen Stützen, was sonst noch schwebt, zeigt im Baumodus ein großer orangefarbener Pfeil.

### 0.5.331 – Aufgeräumt: Trichter, Gleise, Haufen, Steilband
- **Trichter** nehmen nur noch Material von Bändern an, die auf sie zeigen oder direkt über ihrer Öffnung enden, nicht mehr von Bändern, die zufällig daneben aufhören.
- **Unter Gleisen** bleibt jetzt auch der Rand bis zu den Enden der Schwellen stehen.
- **Trichter an Kurven** rücken beim Bauen so weit nach außen, dass große Loren vorbeikommen. Loren kippen dafür bis 2,05 m weit (vorher 1,8 m). Schon gebaute Trichter bleiben, wo sie sind.
- **Haufen** liegen um Maschinen herum statt in ihnen.
- **Steilband:** Die Mitnehmer laufen mit dem Band mit.
- **Material** auf Bändern, in Loren, Schubkarren, Eimern und im Becherwerk hat dieselben Bruchsteine wie die Haufen. Neues Symbol für den Tunnelbagger, keine „Infinity FPS“ mehr.

### 0.5.330 – Regen sammelt sich in der Grube
- **Regenwasser** sammelt sich an den tiefsten Stellen der Grube, höchstens knöcheltief (20 cm). Tropfen ziehen Ringe, nach dem Regen versickert es in etwa fünf Spielstunden.
- **Es fließt weiter:** Gräbt man daneben tiefer, läuft das Wasser als Rinnsal dorthin, auch in abfallende Stollen. In Schächten, die tiefer als 45 m sind, verschwindet es.
- Schritte im Wasser platschen. Das Wasser bremst nicht und hat keinen Einfluss auf Geld, Material oder Maschinen. Der Schalter „Wetter“ in den Einstellungen schaltet es mit ab.

### 0.5.329 – Steinhaufen aus echten Bruchsteinen
- **Haufen** bestehen aus kantig gebrochenen Steinen in vielen Größen mit Felsoberfläche, dazwischen liegt Schotter. Das gilt für alle Materialien, Kristalle liegen zwischen Gestein.
- **Abtragen:** Wo du einstichst, entsteht eine Mulde, darunter kommen neue Steine zum Vorschein, die Nachbarn rutschen nach und einige kullern herunter. Menge und Tempo sind unverändert.
- **Schaufel, Spaten, kleine Werkzeuge und Hände** tragen bei Gestein einzelne Steine statt eines Klumpens. Am Haufen fliegen weniger Krümel und Staub.
- Weit entfernte Haufen zeigen weniger Steine, die Grafikstufe „Niedrig“ eine einfachere Oberfläche.

### 0.5.328 – Laden innen neu eingerichtet
- **Schubkarren in der Raummitte** auf einer niedrigen Holzinsel, Preise davor, Schild darüber, Wege rundherum frei.
- **Eimer und kleine Werkzeuge** auf und über einem Schubladenschrank, **Sauger** auf einem Holzpodest unter den Elektrowerkzeugen. Die Tische mit schwarzen Sockeln und die Regale voller gleicher Kisten sind weg.
- **Theke** mit Kasse, Klingel, Pinnwand und Uhr, **Werkbank** mit Schraubstock und Schleifbock, Wände unten verkleidet. Preise und Sortiment sind unverändert.
- **Behoben:** Die Schubkarren schwebten im Laden 45 cm über dem Boden.

### 0.5.327 – Tunnelbagger mit Doppeltrommel
- **Neuer Fräskopf:** zwei Trommeln links und rechts am Arm mit aufgeschweißten Spiralen, Meißeln mit Hartmetallspitzen und Wasserdüsen. Sie rollen von oben nach unten über die Wand.
- **Maschine:** Klappen mit Griffen, Geländer, Hydraulikschläuche, Werkzeugkasten, Feuerlöscher, Motor mit Kühlrippen am Arm. Gelber statt oranger Lack mit Kratzern und Schmutz, schlammiges Fahrwerk.
- **Bewegung:** Der Kopf fährt die Wand Reihe für Reihe ab, bremst an den Rändern und zittert beim Schneiden, der Rumpf lehnt sich dagegen. Mehr Brocken und Staub. Tempo, Ertrag, Preis und Stollengröße sind unverändert.
- **Behoben:** Helles Gestein nahe an Lampen und Scheinwerfern war grell überstrahlt.

### 0.5.326 – Elektrowerkzeuge mit eigener Bewegung
- Alle sieben Elektrowerkzeuge sehen gebraucht aus: Kratzer und Abplatzer im Lack, blanke Kanten, Rost und Erde am Metall, Typenschilder.
- **Presslufthammer** schlägt sich hinein und hebelt ein Stück heraus. **Bohrer** schrauben sich in den Boden und reißen beim Anlaufen an den Armen, der Industriebohrer läuft schwer an. **Sauger** schwenken über den Haufen, der Schlauch pulsiert.
- In Ruhe hängen die Geräte etwas tiefer, damit du mehr siehst. Tempo, Ertrag, Preise und Strom sind unverändert.
- Eigene Symbole für alle sieben (vorher teilten sich die Bohrer ein Bild).
- **Behoben:** In der Ansicht von außen lagen auch diese Geräte über der Faust.

### 0.5.325 – Löffel, Kinderschaufel und Gartenschaufel neu
- Neue Modelle: alter Suppenlöffel, ausgeblichene Strandschaufel mit gelbem Stiel und Ring, rostige Gartenschaufel mit gedrechseltem Holzgriff. Neue Symbole und Ladenbilder für alle drei.
- Neue Bewegung: schräg von rechts einstechen, aus dem Handgelenk heraushebeln und zu dir hin auskippen. Man sieht dabei in das Blatt mit der Erde.
- Mit einem Eimer in der Hand hältst du ihn beim Auskippen unter das Blatt. Tempo, Ertrag und Preise sind unverändert.
- **Behoben:** In der Ansicht von außen schwebten die drei Werkzeuge über der Faust, jetzt liegen sie in der Hand.

### 0.5.324 – Kein schwarzes Loch mehr beim Graben
- **Behoben:** Beim ersten Schlag wurde das frische Loch manchmal für ein Bild schwarz. Der Schatten des alten Bodens lag noch darin, weil die Schatten seit 0.5.307 abwechselnd gezeichnet werden. Nach einem Grabschlag werden sie jetzt alle im selben Bild neu gezeichnet.

### 0.5.323 – Neue Spitzhacken
- Neue Modelle: geschmiedete Spitzhacke mit Holzstiel und Rost, die verbesserte mit neuem, glattem Kopf. Neue Symbole und Ladenbilder für beide.
- Neuer Schlag über die rechte Schulter: Die Bildmitte bleibt frei, die Spitze trifft das Ziel, steckt kurz fest und wird herausgehebelt. An Gestein ab Härte 3 sprühen Funken.
- Vor dem ersten Schlag holst du 0,2 Sekunden aus. Bei gehaltener Taste bleibt das Tempo gleich, auch Ertrag und Preis.
- Im Laden und auf der Veranda hängen die Spitzhacken mit dem Kopf nach oben.

### 0.5.322 – Neue Schaufel, neuer Spaten
- Neue Modelle: spitze Schaufel mit D-Griff, Spaten mit T-Griff und Stahlbändern, beide mit Rost, Kratzern und blank geschliffener Kante.
- Neue Bewegung: einstechen, hebeln, anheben, wegwerfen. Das Blatt trifft das Ziel und verschwindet im Boden, der Spaten löst einen festen Block. Tempo und Ertrag unverändert.
- Symbole im Inventar und im Laden zeigen das echte Modell, das Bild im Steckbrief ist größer.

### 0.5.321 – Schilder, Tafeln, Uhr und Theke
- Schilder leuchten tagsüber nicht mehr, nachts bleiben sie lesbar. Einen hellen Schein haben nur noch echte Lampen, nicht mehr weiße Schrift oder Dachkanten vor dem Himmel.
- Größere und kräftigere Schrift: Preis- und Auftragstafel, Unterzeilen der großen Schilder, Schilder über den Boxen.
- Uhrzeit, Tag und Tiefe oben rechts sind größer.
- Die Theke im Laden steht jetzt an der rechten Wand, der Bildschirm zeigt in den Raum.

### 0.5.320 – Kein Lager mehr, Kohlesäcke im Laden
- Bauteile werden direkt beim Aufstellen bezahlt und beim Abbauen (X) sofort zum vollen Preis verkauft. Ein Lager gibt es nicht mehr. Bei Teilen mit steigendem Preis zählt der Preis des zuletzt gekauften Stücks. Verbaute Barren kommen als Geld zurück.
- Alte Spielstände: Was im Lager lag, wird einmalig zum vollen Preis ausgezahlt. Gekaufte Kohle steht als Säcke vor dem Laden.
- Baumenü: Der Katalog wählt das Teil aus, statt es zu kaufen. Die Bauleiste zeigt den Preis statt des Bestands.
- Upgrades für Förderband, Aufzug, SR 100 und Bohrmaschine gibt es am Computer im Laden, Reiter „Maschinen“, zu den Öffnungszeiten.
- Sack Kohle (25 kg) liegt im Laden neben der Werkbank: tragen, abstellen, in die Schubkarre laden, am Generator einfüllen. Der Generator kauft nicht mehr selbst nach.
- Abgebaute Akkus verlieren ihre Ladung, Versetzen mit T behält sie. Startbonus „Vorräte“: 5 Säcke Kohle je Stufe statt Leitern und Lampen. Startausrüstung Stufe 3: 800 € statt eines Generators.
- Der Tunnelbagger bezahlt für sein Band jetzt denselben Preis wie du (40 €/m, vorher 30 €/m).

### 0.5.319 – Erde in Schichten, Steine in der Wand
- Die Erde hat sichtbare Schichten: oben ein halber Meter dunkler Boden, darunter orangebraun, sandgelb und rötlich, mit unregelmäßigen Grenzen. In Wand und Boden stecken Steine (nur gemalt; aufheben kann man die, die beim Graben herausfallen)
- Einstellungen: „Steine in der Erdwand zeichnen“ lässt sich abschalten, wenn es ruckelt. Der Leistungstest misst sie mit. In der Stufe „Niedrig“ gibt es nur die Schichten
- Der dunkle Rand um Feldsteine in der Wand ist deutlich schwächer
- Wer im Katalog Kohle kauft, liest jetzt, dass sie im Lager liegt und am Generator mit E eingefüllt wird

### 0.5.318 – Förderbänder brauchen immer Strom
- Jedes Förderband und Steilband braucht Strom, sobald Material darauf liegt: 2,5 kW je 20 m, mit den drei Bandmotoren 5, 10 und 20 kW. Leere Bänder verbrauchen nichts
- Ein Bodenverteiler neben dem Band (höchstens 5 m, unter Tage 30 m) versorgt die ganze Strecke. Ohne Strom steht sie, bei zu wenig Strom läuft sie langsamer. Maschinen bekommen zuerst Strom
- Wer das Band anschaut, sieht den Verbrauch der ganzen Strecke oder warum es steht; die Übersicht meldet Strecken ohne Strom. Alte Spielstände bekommen beim Laden einen Hinweis
- Kamera: Das Bild kippt nicht mehr. Nach dem Wackeln beim Graben blieb in beiden Ansichten eine schiefe „Oben“-Richtung zurück, und beim Umdrehen stand alles schräg bis fast auf dem Kopf
- Tastenhinweise flackern jetzt wirklich nicht mehr: Das angeschaute Teil wurde außerhalb des Baumodus in den meisten Bildern vergessen und nur zehnmal je Sekunde neu gesucht
- Das Ziel „Generator“ kommt jetzt vor dem Förderband (Belohnung 250 € statt 1.000 €)

### 0.5.317 – Lore günstiger
- Lore 200 € statt 250 €: Damit ist sie ab 14 m Strecke billiger als ein Förderband

### 0.5.316 – Steine in der Erde, feste Erde ab 0,5 m
- Beim Graben in der Erde bleiben Steine liegen, 0,1 bis 1,2 kg schwer und je nach Gewicht unterschiedlich groß. Draufschauen und E: Alle Steine an dieser Stelle kommen in Eimer, Schubkarre oder Hände. Verkauft werden sie nach Kilo wie die Erde
- Feldstein bringt 1,00 €/kg (vorher 0,90), das gilt auch für die Steine. Ab 0,5 m Tiefe liegen mehr davon in der Erde
- Mit bloßen Händen und dem Löffel kommt man nur noch durch den obersten halben Meter. Darunter reicht die Kinderschaufel (6 €)
- Zwei neue Ziele am Anfang: 2 kg Steine sammeln, Kinderschaufel kaufen

### 0.5.315 – Leichterer Spielanfang: Preise, Ziele mit Fortschritt, Lore vor Band
- Günstiger: große Schaufel 60 € (vorher 90), Garten-Schubkarre 80 € (140), Spaten 150 € (240), Spitzhacke 280 € (420), Lore 250 € (800). Die sechs Grundfähigkeiten kosten bis Stufe 5 die Hälfte
- Teurer: Förderband 40 €/m (30), Gleis 25 €/m (20). Die geschenkten 5 m Band gibt es nicht mehr
- Neue Ziele: Spitzhacke und Lore kommen vor dem Förderband. Ziele mit Menge, Tiefe, Strecke oder Sparbetrag zeigen den Stand, zum Beispiel „320 von 500 kg“ mit Balken
- Abends um 23 Uhr und beim Schließen um Mitternacht kommt ein Hinweis, dass der Laden zu ist und dass man die Nacht auf der Bank davor überspringen kann
- Gehen 25 % schneller (4,0 m/s statt 3,2), auch mit der Schubkarre; ein voller Eimer in der Hand bremst nur noch 5 % statt 10 %

### 0.5.314 – Laufrichtung von Förderbändern umdrehen
- Im Baumodus auf ein Förderband schauen: Pfeile zeigen auf der ganzen Strecke, wohin sie läuft (grün: Ende angeschlossen, orange: Ende offen)
- R dreht die Laufrichtung um, ohne etwas abzubauen. Es dreht die Strecke bis zur nächsten Maschine oder Abzweigung. Material auf dem Band bleibt liegen und fährt zurück. Geht auch bei Steilbändern

### 0.5.313 – Förderbänder: nach hinten verlängern, Höhe, kein Durcheinander, Strom
- Bänder lassen sich nach hinten verlängern: am Anfang eines Bandes (oder am freien Eingang von Sieb, Brecher, Ofen, Teiler, Sortierer) ansetzen und wegziehen. Das neue Stück fördert ins alte. Pfeile in der Vorschau zeigen die Laufrichtung
- Bänder laufen nicht mehr durcheinander: Kreuzen auf gleicher Höhe ist gesperrt (rote Vorschau mit Grund), darüber hinweg geht es. Schon gebaute Bänder bleiben stehen
- Höhe beim Bauen mit dem Mausrad: 0,5-m-Schritte, bis 8 m. Ist es zu steil, steht da, wie viel Strecke fehlt. Über einem anderen Band stehen keine Stützen
- Leere Bänder stehen still. Bandmotoren (ab 30 kg/s) brauchen Strom, aber nur mit Material auf dem Band: 1, 2 oder 4 kW je 20 m. Ein Bodenverteiler neben dem Band versorgt die ganze Strecke; ohne Strom läuft sie mit 15 kg/s weiter. Bänder ohne Motor brauchen keinen Strom
- Hauptmenü: Die Maus blieb nach „Hauptmenü“ manchmal gefangen, Klicks gingen ins Leere. Behoben

### 0.5.312 – Kein Blick durch den Boden, ruhige Hinweise, Werkzeuge mehrfach
- Kamera in der Ich-Ansicht: Die Augen geraten nicht mehr in die Erde. Vorher sah man in engen Löchern den Himmel und das Gras von unten. Ist über oder vor dem Kopf kein Platz, geht die Kamera zurück oder etwas tiefer
- Tastenhinweise flackern nicht mehr, wenn man zwischen zwei Dingen steht: Was das Fadenkreuz direkt trifft, zählt sofort, alles andere erst nach rund 0,3 s
- Werkzeuge und Schubkarren lassen sich beliebig oft kaufen (Vorbereitung für mehrere Spieler). Von jeder Sorte trägt man eins, weitere liegen in der Werkzeugkiste oder dort, wo man sie ablegt; der Laden zeigt „im Besitz“. Verbesserungen gelten für alle Geräte einer Sorte, der Ausbau wird beim letzten Stück erstattet

### 0.5.311 – Erste Punkte der Fehlerliste vom 28.12.
- Laden vollständig: Nach „Neues Spiel“ aus dem Hauptmenü fehlten Wände, Boden und Pfosten, weil der Laden noch Materialien der Welt hinter dem Menü benutzte. Jetzt bekommt jede Welt eigene (auch Solarmodul, Grubenlampe und Ersatz-Handschuhe)
- Laden: Eimer lassen sich mehrfach kaufen. Der Steckbrief sperrte den zweiten Eimer, obwohl das Spiel ihn erlaubt
- Die gelben Ecken um anvisierte Geräte sind weg, auch im Baumodus; der Name steht in den Tastenhinweisen
- Schild „Grundstück“ entfernt, die Grenzsteine bleiben
- Der Hinweis auf die Stirnlampe kommt nur noch nachts und in dunklen Schächten oder Stollen, nicht mehr in der offenen Grube am Tag
- Neuer Test im echten Spiel (`tests/echt/neustart.py`): Hauptmenü, neues Spiel, Laden, Einkaufen, Grube

### 0.5.310 – Weniger Arbeit für die Grafikkarte
- Anlass: F9-Bericht vom 28.12. (Ø 33 FPS, 32 ms Grafikzeit für das Gelände allein)
- Der Boden wird von nah nach fern gezeichnet: Gruben und Stollen, die hinter anderem Boden liegen, werden nicht mehr mitberechnet
- Doppelte Kantenglättung entfernt (die Bildeffekte glätten bereits)
- Auflösungsautomatik: bringt ein Versuch nichts, wartet sie danach jedes Mal doppelt so lange (vorher alle 30 s für 3 s unscharf)
- Fehlerbericht (F9): nennt Netzteil oder Akku und die Blickrichtung

### 0.5.309 – Alte Baum- und Felsmodelle gelöscht
- 45 Dateien (4,6 MB) aus assets/nature entfernt, die das Spiel seit 0.5.306 nicht mehr lädt; der Farn bleibt

### 0.5.308 – Aufgeräumt: überflüssiger Code entfernt
- Am Spiel ändert sich nichts. Entfernt: 31 Funktionen, 287 Zeilen (netto), 25 ungenutzte Einfuhren und 25 ungenutzte Texte (deutsch und englisch)
- Darunter: das alte Klettern (seit 0.5.229 klettert man mit E), das alte Tutorial, der alte Gleisplaner, alte Modelle für Generator, Windrad und Akku hinter dem neuen Aussehen, Meldungen ohne Empfänger, Baukasten-Bäume und -Felsen, die nicht mehr geladen werden
- Baumodus Becherwerk: eine Prüfung, deren Ergebnis sofort überschrieben wurde, entfällt
- Die alte Ideenliste steht jetzt in docs/SPIELPLAN.md statt im Programmcode
- Neuer Test „aufgeraeumt“: meldet Einfuhren, Funktionen und Texte, die niemand mehr benutzt

### 0.5.307 – Flüssiger: Bänder, Schatten, Graben
- **Bänder:** Brocken und Querrippen auf vollen Bändern brauchen rund 40 % weniger Rechenzeit. Das Bild ist dasselbe.
- **Schatten:** Solange du dich nicht schnell umdrehst, wird je Bild nur ein Teil der Schatten neu gezeichnet. Das spart rund 50 Zeichenaufrufe, im neuen Spiel fast ein Fünftel.
- **Graben:** Das langsamste Bild nach einem Schlag ist nur noch halb so lang. Ein großer Schlag wird auf mehrere Bilder verteilt und erscheint dann auf einmal. Unter Tage wird das Gras oben nicht mehr bei jedem Schlag neu gesetzt.

### 0.5.306 – Schneller laden, sichere Spielstände, Geräte versetzen
- **Laden:** Der Start braucht 208 statt 295 Dateien und 27 statt 41 MB. Alte Baum- und Blumenmodelle, die seit den neuen Bäumen niemand mehr sieht, werden nicht mehr mitgeladen.
- **Sicherung:** Neben jedem Spielstand liegt jetzt ein älterer Stand. Unter „Spielstände“ holst du ihn mit „Zurückholen“ wieder. Ist ein Stand beschädigt, lädt das Spiel die Sicherung von selbst.
- **Start ohne Internet:** Die Grafik-Engine liegt jetzt im Spiel und kommt nicht mehr aus dem Netz.
- **Größe der Anzeige:** In den Einstellungen lassen sich Schrift und Fenster von 90 bis 150 % einstellen.
- **Geräte versetzen:** Mit T geht das jetzt bei allen Maschinen, nicht nur beim Trichter. Inhalt, Ladung und Einstellungen bleiben. Mit Inhalt höchstens 15 m weit.
- **Fehler behoben:** Das Verschieben des Trichters mit T brach sofort wieder ab.
- **Silo:** Der Füllstand ist breiter, leuchtet und steht auf zwei Seiten. Ab 95 % wird er orange.

### 0.5.305 – Akkus behalten ihre Ladung
- **Akku und Bleispeicher** behalten beim Aufheben ihre Ladung und haben sie beim Hinstellen wieder. Hast du mehrere im Lager, kommt der vollste zuerst; beim Verkaufen geht der leerste zuerst weg.
- Im Baumenü steht dabei, wie voll der nächste ist.

### 0.5.304 – Fehlersuche: fünf Fehler behoben
- **Trichter im Stollen:** Neben einem Gleis ließ er sich unter niedriger Decke nicht mehr bauen (Fehler aus 0.5.302). Er richtet seine Höhe jetzt nach der Decke und füllt die Lore weiter.
- **Material beim Abbauen:** Erz, das gerade im Ofen schmilzt, und die Ladung im zweiten Korb des Aufzugs gingen verloren. Beides liegt jetzt als Haufen da.
- **Bohrmaschine:** Aufheben und wieder hinstellen machte den verschlissenen Bohrkopf kostenlos neu und verschluckte schon gebrachte Barren und den Nickelstahl. Der Zustand bleibt jetzt beim Schacht.
- **Bauen auf Paletten:** Maschinen lassen sich nicht mehr auf eine Palette, eine Schubkarre oder einen Eimer setzen, die Barren waren danach nicht mehr erreichbar. Beim Bauen steht der Grund dabei.
- **Falscher Alarm:** Ein Trichter über dem Gleis meldete „kein Ausgang verbunden“, solange keine Lore darunter stand. Jetzt steht dort „wartet auf eine Lore“.
- Eine Schubkarre auf der Aufzugbühne schwebt nicht mehr in der Luft, wenn du den Aufzug abbaust. Sie fällt samt Ladung auf den Grund.

### 0.5.303 – Steilband in Silo und Trichter
- Ein Steilband dockt jetzt an, wenn du irgendwo auf das Silo oder den Trichter zielst (bisher nur knapp an der Öffnung, sonst kam „zu flach“). Es endet über der Öffnung und so hoch, dass es nicht durch den Rand geht

### 0.5.302 – Ein- und Ausgänge aller Geräte geprüft
- **Generator:** neues Modell mit Kohlekasten und einem Einwurf auf jeder der vier Seiten (bisher stieß das Kohleband gegen den Motor). Ein Band, das auf den Generator zielt, endet genau im nächsten Einwurf
- **Bänder an Loren:** Die letzten Meter steigen jetzt an, das Material fällt über die Bordwand in die Lore (bisher lag das Bandende tiefer als die Bordwand). Es genügt, kurz vor das Gleis zu zielen
- **Trichter an Loren:** Zeigt der Auslauf zum Gleis, steht der Trichter höher und füllt die Loren von oben. Andersherum nimmt er wie bisher ihre Ladung auf
- **Eimerzug:** Das Seil endete 22 cm über dem Eimer, jetzt hängt er daran
- Vorhandene Bänder und Trichter an Gleisen arbeiten weiter wie bisher; neu gesetzt bekommen sie die neue Höhe

### 0.5.301 – Nickelstahl-Bohrkopf, Großaufträge mit Blei und Nickel
- **Nickelstahl (freiwillig):** Bei einer Reparatur der Bohrmaschine kannst du 50 kg Nickelbarren dazugeben. Dann gibt es in dieser Schicht keinen zweiten Schaden, und in der nächsten entfällt die Reparatur. Das Menü zeigt, bis zu welcher Tiefe der Kopf hält
- Am Bohrkopf sind Zähne, Rollen und Randplatten dann hell statt stahlgrau
- **Mechaniker:** Liegen 50 kg Nickel auf Paletten oder in Silos, baut er Nickelstahl ein
- **Großaufträge** ab 300 m verlangen jetzt auch Blei- und Nickelbarren, aber nur, wenn du das Erz schon gefunden hast. Neue Kunden: Batteriefabrik und Edelstahlwerk

### 0.5.300 – Bleispeicher
- **Neues Gerät: Bleispeicher** (Baumenü „Strom“). Er speichert 10 kWh und gibt bis zu 60 kW ab, der Akku schafft 1 kWh und 25 kW. Voll geladen läuft der große Schaufelradbagger damit eine ganze Nacht
- Kostet 15.000 € und **150 kg Bleibarren**. Die Barren werden aus deinem Behälter, von Paletten und aus Silos genommen; die Karte im Baumenü zeigt, wie viel noch fehlt. Beim Zurückverkaufen bekommst du auch den Wert der Barren
- Eigenes Modell: offenes Gestell mit 28 Bleizellen, Kupferschienen und einer Ladesäule, die mit dem Ladestand steigt
- Gerätekarte von Akku und Bleispeicher zeigt jetzt auch die Kilowattstunden

### 0.5.299 – Neuer Tunnelbagger, Schritt 2 von 2
- **Ladung:** Das gefräste Gestein liegt in seiner echten Farbe auf der Ladeschaufel, läuft über das Kettenband durch die Maschine und fällt hinten auf das Förderband. Wechselt das Gestein vorn an der Wand, wandert die neue Farbe nach hinten durch
- **Staub und Krümel** am Fräskopf, solange er wirklich Gestein schneidet (nur beim nächstgelegenen Bagger, spart Leistung)
- **Scheinwerfer:** Im Stollen und nachts leuchtet der Tunnelbagger die Wand vor sich und den Gang hinter sich aus. Ohne Strom gehen sie aus
- **Signalleuchte auf dem Dach:** Grün = läuft, Orange blinkend = wartet (kein Strom, Puffer voll, Geld fehlt, blockiert), aus = ausgeschaltet oder fertig

### 0.5.298 – Neuer Tunnelbagger, Schritt 1 von 2
- **Der Tunnelbagger ist jetzt eine Teilschnittmaschine:** flach auf Raupen, mit schwenkbarem Teleskoparm und Fräskopf, Ladeschaufel mit Greifsternen, Kettenband durch die Maschine, Fahrerstand und Kabeltrommel (bisher ein Kasten mit Scheibe)
- **Bewegung:** Der Fräskopf fährt in Bahnen über die ganze Wand, Raupen, Greifsterne und Kettenband laufen mit. Bei Strommangel, vollem Puffer oder Stopp steht alles still
- **Fährt gleichmäßig:** Bisher sprang er alle 2,5 Sekunden einen halben Meter vor. Bei Gefälle neigt er sich jetzt mit dem Stollen
- **Behoben:** Der Stollen war nur 1,9 m hoch statt wie gedacht rund 2,5 m, der Bagger steckte seitlich im Fels. Ertrag, Tempo und Preis bleiben gleich, alte Stollen bleiben, wie sie sind
- Die Hitbox passt zum neuen, schmaleren Modell; kein Gras mehr durch die Ladeschaufel

### 0.5.297 – Neue Werkzeuge in der Hand, Schritt 3 von 3
- **Sauger:** blauer Kessel mit Schlauch, Rohr und breiter Düse; **Industriesauger:** zwei dunkle Kessel, dickes Rohr mit Warnring
- **Das lose Gestein fliegt sichtbar vom Haufen in die Düse**, in den echten Farben und Formen des Materials
- Damit sind alle Elektrowerkzeuge neu; die alten Kastenmodelle und die alte Haltung sind entfernt

### 0.5.296 – Neue Werkzeuge in der Hand, Schritt 2 von 3
- **Profibohrer:** großer Motor im Schutzrahmen, dicker Schneckenbohrer
- **Industriebohrer:** dunkler Stahlblock mit Warnring und breiter Bohrkrone mit Zähnen, die sich schwer und langsam dreht
- **Thermobohrer:** rot, mit Hitzeschild und Kühlleitungen; die Krone glüht beim Bohren auf und kühlt danach langsam ab

### 0.5.295 – Neue Werkzeuge in der Hand, Schritt 1 von 3
- **Presslufthammer und Bohrmaschine sind richtige Maschinen:** Gehäuse mit Lüftungsschlitzen, gefederter Griff hinten, Seitengriff für die linke Hand, Flachmeißel bzw. Spiralbohrer (bisher Kästen)
- **Neue Haltung:** Das Gerät liegt schräg vor dir und zeigt auf die Stelle, an der du abbaust. Der Meißel schlägt, der Bohrer dreht sich, und beides läuft zwischen den Schlägen durch und danach aus
- **Verbesserte Spitzhacke mit eigenem Modell:** Kopf aus gebläutem Stahl mit geschliffener Spitze, schwarzer Stiel mit Gummigriff
- **Behoben:** Die Spitzhacke schwang von unten nach oben. Jetzt holst du über die Schulter aus und schlägst nach vorn; in Ruhe ist ihr Kopf zu sehen
- Die neuen Modelle hängen auch im Laden

### 0.5.294 – Rohstoffe sehen aus wie Rohstoffe
- **Erze sind jetzt Gestein mit Adern** in der Farbe des Metalls (bisher einfarbiges Geröll); Gold, Silber, Platin, Nickel und Blei glänzen metallisch
- **Edelsteine sind Kristalle**, dazwischen liegt dunkles Gestein; Diamanten haben eine eigene Form
- **Sand ist fein**, Sandstein, Schiefer und Kohle sind geschichtet, Granit gesprenkelt, Kernschlacke glüht in den Rissen, Kernmetall ist aus Metall
- Gilt überall gleich: Haufen, Förderbänder (auch gemischte Ladung), Eimer, Schubkarren, Loren, Verkaufshalle und auf der Schaufel
- **Eimer** zeigen oben lose Brocken statt einer glatten Scheibe; die Haufen in der **Verkaufshalle** sind mit Brocken bedeckt
- **Behoben:** Einzelne Brocken ragten seitlich durch die Wanne der Schubkarre

### 0.5.293 – Eigene Symbole für alles, kein Gras durch Paletten
- **Kein Gras und keine Blumen mehr unter Paletten, Maschinen und Gleisen:** wird etwas weggenommen, ist das Gras wieder da
- **Jeder Rohstoff und jeder Barren hat ein eigenes Symbol** (bisher zeigten 42 davon einfach den Erdhaufen): loser Boden, Gestein, Erz mit farbigen Adern, Kristalle, geschliffene Edelsteine, Barren in Metallfarbe
- **Eigene Symbole für Grabtempo, Zähigkeit, Erzgespür, Technik und Geologe**; der Strommast ist jetzt zu erkennen
- **Ausbaustufen sind unterscheidbar** (z. B. Bohrer 1–4, Förderband 2–4, Öfen, Schubkarren): eigene Farbe, Form oder Stufennummer
- Neuer Test: jeder Gegenstand braucht ein eigenes Symbol, Namen und Beschreibung

### 0.5.292 – Echte Metallbarren und Paletten
- Barren sind jetzt gegossene Barren aus Metall statt bunter Brocken: lose durcheinander im Haufen, in Schubkarre, Eimer und Lore, einzeln hintereinander auf dem Förderband. Am Ofen kommen sie glühend heraus.
- **Paletten:** Trägst du Barren, stapelst du sie mit E geordnet auf eine Palette (bis 2.000 kg, mehrere Metalle möglich). Mit Q nimmst du sie wieder mit. Endet ein Band direkt über einer Palette, stapelt es weiter darauf.
- Die Bohrmaschine nimmt Barren für Ausbau und Reparatur auch von Paletten im Umkreis von 7 m, der Mechaniker von allen Paletten und aus den Silos.
- Schon gelieferte Barren für Ausbau oder Reparatur liegen sichtbar auf einer Palette neben der Bohrmaschine.
- Barrenhaufen sind kleiner als gleich schwere Erdhaufen (Metall ist schwerer).
- Behoben: Sobald eine Bohrmaschine stand, schwebte mitten auf dem Grundstück ein schwarzer Kasten.

### 0.5.291 – Weniger Zeichenaufrufe durch den Laden
- Die Waren im Laden werden nur noch gezeichnet, wenn du höchstens 17 m entfernt bist. Der Blick vom Grundstück nach Osten braucht jetzt 564 statt 632 Zeichenaufrufe (Vergleich mit 0.5.288).

### 0.5.290 – Laden zum Anfassen
- **Alle Werkzeuge im Laden:** Schaufeln und Spitzhacken hängen an der Rückwand, Bohrer und Presslufthammer an der rechten Wand, Sauger und Kleines liegen auf den Tischen. Eimer und alle drei Schubkarren stehen im Raum. An jeder Ware hängt ein Schild mit Name und Preis.
- **Steckbrief:** Ansehen und E oder Mausklick öffnet alle Werte der Ware, daneben die deines besten Werkzeugs dieser Art (grün = besser, rot = schlechter). Enter oder der Knopf kauft.
- **Computer auf der Theke:** Fähigkeiten, Ausrüstung, Verbesserungen und Verkaufen. Das Menü vor der Tür und die Tafeln an den Wänden sind weg.
- **Rückverkauf:** Werkzeuge, Eimer und Schubkarren gibst du am Computer zum halben Preis zurück, bezahlte Verbesserungen zählen mit. Behälter müssen leer sein.
- Gekaufte Schubkarren stehen immer vor dem Laden bereit, auch wenn du die Hände frei hast.
- Generator, Akku und Sortieranlage stehen nicht mehr im Laden, es gibt sie wie alle Maschinen im Baumenü.

### 0.5.289 – Rohstoffankauf in der Mitte
- Der Rohstoffankauf steht jetzt mittig vor dem Grundstück: Von der Grundstücksgrenze zur Annahme sind es 11 statt 19 m. Der Minenbedarf steht daneben, 6 m weiter nördlich.
- Neu: eine zweite Annahme für Loren rechts neben der Halle. Beide nehmen alles an (Band, Lore, Schubkarre) und verkaufen sofort.
- Die Loren-Annahme liegt genau dort, wo bisher die einzige Annahme war: Alte Bänder und Gleise bleiben angeschlossen.
- Loren kippen jetzt auch aus, wenn das Gleis bis zu etwa 4 m vor der Mitte der Annahme endet (bisher 3 m).
- Gilt auch für alte Spielstände: Was den Gebäuden im Weg steht, kommt ins Lager zurück, Haufen dort werden verkauft, Behälter warten vor dem Laden. Bäume und Felsen bleiben, wo sie waren.
- Hinweise zu Band, Annahme und Lok angepasst (die Lok gehört auf die Seite der Annahme, sie zieht).

### 0.5.288 – Funde aus dem Gesamttest
- **Schmelzofen:** Kommt 45 Sekunden kein Erz dazu, schmilzt er auch kleine Mengen ab 10 kg. Vorher blieben zum Beispiel 60 kg für immer liegen. Die Anzeige sagt, wann es losgeht
- **Aufträge:** Keine unmöglichen Mengen mehr (zum Beispiel 31 t Raseneisenerz oder 16 t Bleibarren). Erze und Edelsteine richten sich danach, was du davon verkaufst, Barren wollen nur die Großkunden
- **Graben:** Ist die Stelle zu weit weg, steht das jetzt unter dem Fadenkreuz. Vorher passierte einfach nichts

### 0.5.287 – Balancing: Meisterstufen, Belohnungen, Strom, Industriebohrer
- **Meisterstufen:** Kraft, Ausdauer, Handel und Grabtempo lassen sich nach der letzten Stufe noch zehnmal ausbauen, teuer und mit kleinem Bonus
- **Ziele im Mittelteil** (Strom bis Steinbrecher) zahlen deutlich mehr, zum Beispiel 80 m Tiefe 4.000 statt 800 €
- **Akku** kostet 3.000 statt 15.000 €. **Erdwärme** liefert 300 statt 120 kW und kostet 150.000 statt 500.000 €
- **Industriebohrer** kostet 600.000 statt 350.000 €, damit sich die Verbesserungen des Profibohrers lohnen

### 0.5.286 – Ausruhen bis zum Morgen, Aufträge passend zur Mine
- **Bank vor dem Laden:** Von 22 bis 6 Uhr mit E bis zum Morgen ausruhen. Die Nacht vergeht im Zeitraffer, alle Maschinen arbeiten dabei ganz normal weiter. Danach steht da, was sie verdient haben und was stehen geblieben ist. Früher aufstehen geht jederzeit
- Die Zeit zählt für die Bestzeiten mit; Ausdauer und Gesundheit sind am Morgen voll
- **Aufträge der Händler** richten sich nach den letzten zwei Tagen statt nach dem Durchschnitt seit Tag 1: Menge und Bonus wachsen mit der Mine

### 0.5.285 – Graben ist spürbar
- **Bohrer und Presslufthammer** lassen das Bild leicht vibrieren, in hartem Gestein stärker; der Sauger nur ganz schwach
- **Spitzhacke:** kleiner Ruck in dem Moment, in dem sie trifft
- Das Fadenkreuz-Ziel ändert sich dadurch nicht. Abschaltbar unter Einstellungen, „Bild wackelt beim Graben“; wer im System „Bewegung reduzieren“ eingestellt hat, startet ohne

### 0.5.284 – Feinschliff: Erschöpfung, Eimer, Steinbrecher, Ziele
- **Erschöpft weiterarbeiten:** kein Fehlton und keine rote Meldung mehr. Wer die Maustaste hält, arbeitet langsamer weiter, schnauft leise, und der Ausdauerbalken pulsiert. Pausen und die Fähigkeit Ausdauer lohnen sich weiterhin
- **Volle Eimer am Gürtel** bremsen je 15 statt 5 %, ab zwei halb vollen Eimern geht Rennen nicht mehr. Die Schubkarren lohnen sich damit wieder; die Fähigkeit Tragfähigkeit hilft wie bisher
- **Steinbrecher:** Erde und Lehm laufen unverändert durch, nur Sand und Kies werden zu Schotter
- **Ziele:** Der Trichter kommt jetzt direkt nach 35 m Tiefe, vor Generator und Schmelzofen

### 0.5.283 – Eigene Bestzeiten
- **Uhr bis zum Erdkern:** läuft nur beim Spielen, nicht in Menüs. Im Ziel (100 kg Kernmetall verkauft) stehen Zeit und Platz im Siegfenster
- **Etappen:** An jeder Schichtgrenze ab 35 m zeigt eine Meldung die Zeit und den Abstand zur Bestzeit
- **Tafel neben dem Laden** mit den Etappen und den fünf besten Läufen, getrennt nach „ohne“ und „mit Neustart-Bonus“. Mit E (oder im Pausenmenü unter „Bestzeiten“) öffnet sich die Liste mit den zehn schnellsten, Einträge lassen sich löschen
- Bei älteren Spielständen wird die Zeit aus den Spieltagen geschätzt (≈). Durchgänge mit Tasten des Testmodus zählen nicht

### 0.5.282 – Endgame: Großaufträge, Mechaniker und Bedingungen für den Neustart
- **Großaufträge:** Ab 150 m Tiefe stehen in der Betriebsübersicht zwei Angebote zur Wahl, ein kleines (3 Tage) und ein großes (5 Tage). Gefragt sind Metallbarren, tiefer auch Edelsteine. Nach dem Annehmen zählt alles, was verkauft wird. Der Bonus wächst mit den Einnahmen der letzten zwei Tage, dazu gibt es Kernsplitter für den nächsten Neustart. Verpasste Aufträge kosten nichts
- **Mechaniker:** im Menü der Bohrmaschine für 10.000 € je Tag. Er repariert die Bohrköpfe rechtzeitig mit Barren aus den Silos und meldet, was fehlt. Die Ausbauten an den Schichtgrenzen bleiben deine Sache
- **Neustart-Bonus:** vier freiwillige Bedingungen für die nächste Welt (Nasse Erde, Heißer Boden, Zähes Gestein, Schwacher Markt), zusammen bis zu 85 % mehr Kernsplitter

### 0.5.281 – Bohrkopf nutzt sich ab, tiefer braucht es mehrere Metalle
- **Verschleiß:** In jeder Schicht unter 150 m muss der Bohrkopf der Tunnelbohrmaschine einmal mit Barren repariert werden. Unter 30 % bohrt sie halb so schnell, bei 0 % bleibt sie stehen
- **Kleines Risiko für einen zweiten Schaden** in derselben Schicht: 8 % bei früher Reparatur, 18 % unter 30 %, 35 % nach dem Stillstand. Er kostet die Hälfte, einen dritten gibt es nicht
- **Mehrere Metalle:** oben eins, tiefer zwei, drei und zuletzt vier, bei Reparaturen und Ausbauten. Mengen der Ausbauten gesenkt, weil ein Schacht oft nicht genug Erz brachte
- Menü der Bohrmaschine neu geordnet: Start und Stopp oben, dann Bohrkopf, Ausbau und Sohlen

### 0.5.280 – Bohrmaschine: jede neue Schicht braucht einen Ausbau
- **Halt an jeder Schichtgrenze** (150, 250, 450, 700, 1.000, 1.400, 2.000 und 2.600 m): Die Tunnelbohrmaschine bleibt stehen, bis ihr Ausbau aus Metallbarren eingebaut ist. Ab 250 m müssen dazu Wasserpumpen, ab 450 m auch Grubenlüfter laufen, und in der Schicht darüber braucht es eine Sohle. Ist alles da, bohrt sie von selbst weiter
- **Menü der Maschine** zeigt, was fehlt und in welcher Tiefe das Erz liegt. Barren aus Eimer oder Schubkarre einbauen, auch schon im Voraus
- **Freischaltung:** Die Maschine gibt es erst, wenn die Mine 150 m tief ist. Wer schon eine hat, behält sie; durchbohrte Schichten gelten als ausgebaut
- Testmodus: Knopf „Barren schenken“ im Menü der Maschine

### 0.5.279 – Erste Erznester schon ab etwa 5 m
- **Raseneisenerz ab rund 5 m Tiefe**, dort noch selten und in kleinen Nestern (etwa 2–4 %), ab 10 m wie bisher. Braucht weiter die Spitzhacke
- **Fix:** Wo Lehm oder Stein an Erde grenzt, liefen schwarze, gezackte Ränder über die Wand; der Übergang ist jetzt weich

### 0.5.278 – Erz näher an der Oberfläche, der Ofen lohnt sich früher
- **Erz näher an der Oberfläche, Ofen lohnt sich früh:** Ab 10 m liegen rostrote Nester aus Raseneisenerz im Lehm, ab 35 m grüner Malachit (Kupfererz) in Sand und Kies, je rund 6–7 % der Menge; beides braucht die Spitzhacke. Die Erze sind arm (100 kg geben 25 bzw. 30 kg Barren), als Barren aber fast doppelt so viel wert. Tiefe Erze unverändert.
- **Ofen von Hand:** mit E Erz aus Eimer oder Schubkarre hineinwerfen (anderes Material bleibt im Behälter), mit Q fertige Barren nehmen. Ziele „Strom“ und „Schmelzofen“ kommen jetzt direkt nach 35 m Tiefe; laufende Spielstände werden umgestellt.
- **Teiler „nach Material“ staut nicht mehr:** Nimmt die Seite nichts mehr an (Ofen oder Generator voll), läuft der Überschuss nach 3 Sekunden geradeaus weiter.

### 0.5.277 – Inventar mit fünf Plätzen, Tasten und Angaben getrennt
- **Inventar:** Du trägst fünf Dinge bei dir. Käufe gehen auf den nächsten freien Platz, **1–5** nimmt sie in die Hand (dieselbe Taste noch einmal: weglegen), das Mausrad geht nur noch durch Werkzeuge, die du dabeihast
- **Plätze tauschen** im neuen Fenster „Inventar“ (Taste **I**, änderbar): einen Platz anklicken, dann den zweiten
- **Eimer in jeder Kombination:** Eimer gibt es beliebig oft, auch mehrere gleichzeitig am Gürtel. Ist einer voll, kommt beim Graben der nächste an die Reihe, beim Ausleeren ebenso. Volle Eimer am Gürtel bremsen ein wenig
- **Ablegen:** **G** legt das Werkzeug aus der Hand auf den Boden, dort bleibt es liegen. Sind alle Plätze voll, wartet Neues in der **Werkzeugkiste am Minenbedarf**; dort holst du auch Abgelegtes zurück
- **Anzeigen getrennt:** Unten links stehen nur noch Tasten, rechts zeigt eine Karte Name, Füllstand und Warnungen des Geräts
- **Förderband, Teiler und Zusammenführer** zeigen keinen Füllstand mehr, nur noch, wenn etwas nicht stimmt
- Alte Spielstände: Eimer und das beste Werkzeug jeder Art sind dabei, der Rest liegt in der Kiste

### 0.5.276 – Anzeigen am unteren Rand
- **Fehler behoben:** Hinweis, Bauleiste, Werkzeug, Balken und FPS-Anzeige am unteren Rand überdecken sich nicht mehr, auch in kleinen Fenstern. Unter 1200 Pixel Breite stehen Hinweis und FPS über dem Werkzeug. Neuer Browser-Test `smoke_anzeige.py`

### 0.5.275 – Schuttberg neben dir statt vor der Wand
- **Gelöster Fels sammelt sich auf einem Berg 2 bis 3 m neben dir**, im engen Stollen hinter dir. Der Platz bleibt, solange du im Umkreis von 10 m arbeitest; danach beginnt ein neuer Berg. Nur in ganz engen Schächten fällt der Fels wie bisher vor die Wand
- Der Berg meidet Bänder, Gleise und Maschinen. Steht ein Räumband oder der Fuß eines Becherwerks in der Nähe, landet er möglichst in dessen Reichweite
- **Spitzhacke, Presslufthammer und Bohrer arbeiten durch Haufen hindurch**, wenn dahinter Boden in Reichweite ist
- Ein paar Steine fliegen sichtbar von der Wand zum Berg

### 0.5.274 – Abbau: Ausdauer, Erholung, neues Ziel
- **Elektrowerkzeuge und Sauger kosten keine Ausdauer mehr** – ihre Grenze ist der Strom. Vorher fiel die Leistung nach etwa 9 s Dauerbohren auf unter die Hälfte. Schaufeln und Spitzhacken strengen weiter an
- **Fähigkeit „Ausdauer“** lässt dich zusätzlich 8 % je Stufe schneller erholen
- **Neues Ziel nach 80 m:** verbesserte Spitzhacke kaufen (400 €). Wer schon weiter war, springt nicht zurück

### 0.5.273 – Verbesserungen aus dem Komplett-Test
- **Aufzug und Bahn:** Der Aufzug holt Loren jetzt ab, egal von welcher Seite du das Gleis gebaut hast und wie lang es ist. Die Lok kippt auch aus, wenn das Gleis bis 2,4 m vor der Schachtmitte endet. Vorher wartete sie ewig.
- **Zwei Züge auf einem Gleis:** Treffen sie sich, fahren sie als ein langer Zug weiter, eine Lok führt, die andere zieht mit. Vorher schafften zwei Züge weniger als einer.
- **Erstes Förderband:** Wer den Baumodus öffnet, bekommt 5 m Band geschenkt. So reicht es mit 415 € bis auf dein Grundstück.
- **Ziele (jetzt 36):** neues Zwischenziel „500 kg verkauft“, Trichter statt Sieb, Schmelzofen erst nach 250 m, neues Ziel Steinbrecher, klarere Texte. Alte Spielstände machen an ihrer Stelle weiter.
- **Steinbrecher:** so schnell wie das Förderband und holt mehr Erz aus dem Gestein, je nach Gestein 13 bis 21 % mehr Geld.
- **Sieb:** warnt am Gerät und in der Übersicht, wenn es Gestein wegwirft, weil nichts an der Rutsche hängt.
- **Schilder EIN, AUS und GESTEIN** an den Maschinen, auch außerhalb des Baumodus lesbar.
- **Kein Band mehr von vorn** durch Sieb, Teiler und Sortieranlage, mit Hinweis zum richtigen Eingang.
- **Thermischer Kernbohrer** schafft jetzt auch Kernmetall. **Erzbohrkopf** 1,5 statt 2,4 Mio. €.
- **Eimer:** Ein leerer kleiner Eimer macht beim Kauf dem größeren Platz.
- **Anzeige:** Uhr und Tiefe auf dunklem Feld, „Nur auf deinem Grundstück graben“ nur beim Graben, Zielring wird aus der Nähe kleiner, Bretterdecke unter dem Vordach statt flimmerndem Blech.
- **Statistik:** Die Tunnelbohrmaschine zählt bei „gegraben“ mit. Der Tunnelbagger sagt in der Beschreibung, dass er sich erst tief unten lohnt.

### 0.5.272 – Zug und Schachtaufzug geprüft
- **Behälter im Aufzug:** Wer tief im Schacht eine Schubkarre oder einen Eimer im Korb abstellte, fand sie an der Oberfläche wieder. Jetzt bleiben sie auf dem Korbboden stehen und fahren mit. Gilt auch für den Seilaufzug über tiefen Gruben.
- **Zug bremst vor dir:** Stehst du vor dem Zug auf dem Gleis, wartet er, bis du zur Seite gehst. Vorher fuhr er durch dich hindurch.
- **Lore schieben:** Am Gleisende bleibst du mit der Lore stehen, statt durch sie hindurchzulaufen.
- **Volle Abladestelle:** Die Lok meldet „Abladestelle ist voll, wartet“ statt „keine Abladestelle am Gleisende“, auch in der Übersicht.
- **Kurven:** Maschinen brauchen außen an Kurven etwas mehr Abstand, damit die Ecken großer Loren nicht hineinragen. Trichter dürfen nah bleiben, Bestehendes bleibt.
- **Sohlen:** Der Boden vor dem Tor und unter dem Füllort ist geschützt.
- **Becherwerk:** Der niedrige Fuß ist fest.

### 0.5.271 – Nicht mehr durch Maschinen graben
- Zielst du auf eine Maschine, gräbst du nicht mehr durch sie hindurch in den Boden dahinter. Unter dem Fadenkreuz steht dann, was im Weg ist. Geprüft wird am sichtbaren Modell: Daneben, unter einem Band hindurch und zwischen den Stützen des Silos geht es weiter. Leitern, Grubenlampen, Gleise, Aufzug und Kräne stören nicht, damit Schächte grabbar bleiben. Haufen lassen sich wie bisher aufnehmen.
- Rote Hinweise unter dem Fadenkreuz haben einen dunklen Hintergrund und sind vor hellen Maschinen lesbar.

### 0.5.270 – Gesamttest: fester Boden unter Geräten, Abstände, Hitboxen
- **Unter Geräten lässt sich nicht mehr graben.** Geschützt ist jetzt die ganze Standfläche jeder Maschine, vorher nur die Mitte: Öfen, Silo und Tunnelbagger ließen sich an den Rändern untergraben und hingen in der Luft. Auch von unten bleiben 0,7 m Decke stehen, tiefere Stollen sind weiter möglich. Beim Aufzug sind Turmbeine und Winde geschützt, der Schacht unter dem Korb bleibt frei. Der Tunnelbagger hält an, bevor er einem Gerät den Boden nimmt. (`src/game/standflaeche.js`)
- **Abstände:** Maschinen stehen nebeneinander, ohne ineinander zu ragen (vorher bis 14 cm). Ein Gerät darf nicht mehr weit über einen Grubenrand hinausstehen und nicht in Bäumen, Felsen oder Zäunen stehen. Hinter dem Tunnelbagger bleibt der Auslauf frei, Trichter und Bänder dürfen dorthin. Was schon steht, bleibt.
- **Becherwerk:** Im Freien kommt der Strom am Fuß an. Vorher zählte nur der Kopf, ein Becherwerk über 5 m Höhe bekam vom Verteiler daneben keinen Strom. Im Schacht bleibt es beim Kopf.
- **Hitboxen:** Werkzeugwand vor dem Laden, Preistafel und Bandgerüst am Rohstoffankauf sind fest.
- **Tunnelbohrmaschine:** Ungenutzt wieder abgebaut, bleiben kein Schacht und kein Geländer zurück.
- Tests mit dem echten Spiel liegen jetzt im Repo (`tests/echt`).

### 0.5.264 – Echte Hände
- **0.5.269 – Wetter:** Sonne, Wolken, Schauer, Regentage und etwa alle vier Spieltage ein Gewitter mit Blitz und Donner (ab Tag 3). Wolkenschatten ziehen übers Land, bei Regen wird der Boden nass, es bilden sich Pfützen mit Tropfenringen (ab „Mittel“), danach trocknet alles wieder; manchmal steht ein Regenbogen am Himmel. Unter Dach und in der Mine bleibt es trocken. Regen, gedämpfter Regen unter Dach und Donner sind zu hören. Reine Optik, ohne Einfluss auf Geld, Strom oder Maschinen; in den Einstellungen abschaltbar. Das Wetter ergibt sich aus Welt, Tag und Uhrzeit und ist nach dem Laden dasselbe.
- **0.5.269 – Staub an Maschinen:** Laufende Brecher, Siebe, Sortierer und Trichter stauben bei trockenem Wetter (ab „Mittel“).
- **0.5.268 – Landschaft „Goldenes Westernland“:** Die Hügel rund ums Tal haben rote Felsstufen, Erde und Absätze statt glatter Flächen. Goldenes, dichteres und höheres Gras mit Wiesen bis weit hinter das Grundstück (ab „Mittel“), vollere Bäume in lockeren Gruppen, mehr Büsche und verwitterte Felsbrocken. Jede Grafikstufe hat eigene Mengen (`src/world/landschaft.js`), ferne Felsen sind einfacher gebaut. Grundstück, Läden, Wege, See und Bachlauf bleiben, wie sie waren.
- **0.5.268 – Fehler behoben:** Bei manchen Starts standen ferne Bäume ohne Krone da.
- **0.5.266 – Stimmung in der Mine:** Jede Gesteinsschicht hat jetzt eigene Farben und Schichtungen (vorher zeigte die Wand ab etwa 80 m überall dieselbe Felstextur). **Erze sind als Adern und Körner in der Wand zu sehen**, Metalle glänzen im Lampenlicht, Edelsteine schimmern leicht. Ab „Hoch“ zusätzlich feuchte Wände, Staub im Licht und Lichtschein um die Grubenlampen; „Mittel“ und „Niedrig“ zeigen Gesteinsfarben und Erze. Tief im Stollen liegt auf allen Stufen dunkler Dunst. In Schubkarren liegt ein Haufen aus Brocken statt einer glatten Kugel.
- **0.5.266 – Geschützter Boden unter den Baggern:** Unter Turmkopf, Schaltkasten und Auslauf der Schaufelradbagger, unter den ersten 4 m des angeschlossenen Förderbands sowie rund um den Schachtkopf der Bohrmaschine lässt sich bis rund 3 m Tiefe nicht mehr von Hand graben. Tiefere Stollen bleiben möglich.
- Hände mit Fingern und Montagehandschuhen (dunkel mit orangen Knöchelschützern) statt klobiger Fäuste. Sie umgreifen Stiele, Griffe, Eimer und Leitersprossen; ohne Werkzeug sind sie locker, beim Graben mit bloßen Händen drehen sich die Handflächen nach oben.
- Hemdärmel mit Stoff und Falten. Auch die Spielfigur (Schulteransicht, Schubkarre) trägt die neuen Handschuhe.
- Fix: Bei Bohrern, Saugern und Presslufthammer saßen beide Hände am selben Ende des Griffs.
- Fix: Die Ladung schwebt nicht mehr über dem Schaufelblatt.
- Spitzhacke höher gehalten, Löffel und kleine Schaufeln zeigen nach innen und sind besser zu sehen.

### 0.5.263 – Neues Licht: warm und golden
- Kräftige, warme Sonne, sattere Farben, klarere Schatten und warmer Dunst in der Ferne (Variante B aus drei Vorschlägen).
- Morgens und abends goldenes Licht, der Himmel färbt sich mit, bis die Sonne untergegangen ist.
- Ferne Berge sind keine einfarbigen Flächen mehr, man erkennt wieder Hänge und Falten.
- Grubenlampen sehen eingeschaltet aus: helle Birne hinter dünnen Drahtbügeln statt hinter Metallplatten.

### 0.5.262 – Gleiche Maschinen werden gemeinsam gezeichnet
- Windräder, Verteiler, Trichter, Akkus, Silos, Loren, Loks und andere gleiche Maschinen werden in einem Rutsch gezeichnet, im Bild und in den Schatten. Eine zehnte Maschine derselben Art kostet dadurch kaum noch Zeichenaufrufe.
- Am Aussehen ändert sich nichts, auch nicht am Anvisieren, Abbauen und Versetzen.

### 0.5.260 – Weniger Arbeit für den Prozessor
- Förderbänder: In der Ferne werden Brocken und Rippen seltener neu berechnet, außerhalb des Bildes noch seltener. Die Förderung selbst läuft unverändert weiter.
- An die Grafikkarte geht nur noch der Teil der Banddaten, der wirklich gezeichnet wird.
- Hände: 8 statt 36 Einzelteile. Grenzsteine: 2 statt vieler Einzelteile. Beides sieht aus wie vorher.

### 0.5.259 – Bild bleibt scharf, wenn der Prozessor bremst
- Dynamische Auflösung: Weniger Bildpunkte gibt es nur noch, wenn die Grafik länger braucht als der Prozessor. Sonst bleibt das Bild scharf.
- Fehlerbericht (F9): Die Prozessorzeit ist aufgeteilt in Zeichnen, Bänder und Rest.

### 0.5.258 – Schärferes Bild, besserer Fehlerbericht
- Dynamische Auflösung: Das Bild wird nur noch unschärfer, wenn wirklich der Grafikchip bremst, und geht nach wenigen Sekunden wieder auf scharf zurück, sobald Luft ist. Einzelne Hänger (Speichern, Laden) und Menüs zählen nicht mehr mit.
- Wer die dynamische Auflösung ausschaltet, bekommt sofort wieder das volle Bild.
- Fehlerbericht (F9): Verlauf der letzten Minuten mit FPS, Prozessorzeit, Grafikzeit und Auflösung, dazu jeder Wechsel der Auflösung mit Grund. Der Leistungstest nennt Uhrzeit und Auflösung.
- Der Durchschnitt der FPS wird jetzt richtig aus Bildern je Zeit berechnet und zählt nur echte Spielzeit.
- Die Anzeigen im Spiel haben keinen Weichzeichner mehr hinter sich (kostete bei jedem Bild Grafikzeit), dafür einen etwas dunkleren Hintergrund.

### 0.5.257 – Auslauf am Schaufelradbagger, Haufen am Sieb
- Das kurze Band am Baggerauslauf ist jetzt ein Band wie jedes andere. Förderbänder lassen sich in jeder Richtung mit einer runden Kurve anbauen, Material und Farbe laufen durch.
- Ohne Band am Auslauf häuft sich das Material dort am Boden (bis 500 kg). Danach füllt sich der Puffer, und der Bagger hält an.
- Sieb ohne Band an der Rutsche: Das Gestein bleibt als Haufen daneben liegen (bis 500 kg). Ist der Haufen voll, wird der Rest wie bisher weggeworfen, damit die Anlage nicht stehen bleibt.
- Die Antriebs-Upgrades des SR 100 nennen jetzt, dass jedes Feld nur noch etwa die Hälfte des Materials bringt.

### 0.5.256 – Turmbeine und Grubenband sind fest
- Seilwinden-Aufzug: Durch die vier Turmbeine läuft man nicht mehr hindurch. Zwischen ihnen kommt man wie bisher auf die Plattform.
- Schaufelradbagger: Das Grubenband (0,5 m hoch, man kann hinüberspringen) und der Förderturm sind fest und wandern mit jeder Scheibe mit nach unten.

### 0.5.255 – Leistung
- Die ferne Landschaft hat 106.000 statt 460.000 Dreiecke: Je weiter weg, desto gröber, aber nur so weit, dass man es nicht sieht. Im Umkreis von 160 m bleibt alles wie bisher.
- Steine und Bäume weit außerhalb der Schattenreichweite werden nicht mehr in die Schatten gerechnet, Farne nur noch in deiner Nähe gezeichnet. Insgesamt zeichnet das Spiel damit rund 45 % weniger Dreiecke.
- Der Boden rechnet zwei Texturzugriffe weniger, wo kein Gras wächst (zum Beispiel unter Tage).
- Stufe „Niedrig“: einfacherer Boden, kürzere Schattenweite, schlankere Büsche, kein Leuchtschein. Rund 55 % weniger Dreiecke als vorher.
- Welche Maschine du ansiehst, wird zehnmal pro Sekunde bestimmt statt in jedem Bild (beim Druck auf X oder T sofort). Kollision mit Bäumen und Steinen nur noch in der Nähe, Aufzüge werden einmal je Rechenschritt gesucht.
- Behoben: Wer mit X den zuletzt gebauten Generator (oder ein anderes Stromgerät) abbaute, löste einen Fehler im laufenden Bild aus.

### 0.5.254 – Steigende Preise und Verkaufen
- Jedes weitere Stück derselben Maschine kostet 15 % mehr: Windrad 8.000, 9.200, 10.580, 12.170 € und so weiter. Gilt für Generator, Windrad, Solarmodul, Akku, Erdwärme, Öfen, Tunnelbagger und Schaufelradbagger. Band, Gleis, Leitern, Lampen und Verteiler behalten ihren Preis.
- Verkaufen: Maschine abbauen (X), dann im Katalog „Verkaufen“. Du bekommst den Preis des letzten Stücks zurück, und der Preis sinkt wieder um eine Stufe.
- Behoben: Im Menü der Bohrmaschine und des Schachtaufzugs liefen die Knöpfe bei vielen Sohlen aus dem Fenster. Windrad, Akku, Erdwärme, mittlerer und großer Ofen und der zweite Förderkorb haben jetzt ein eigenes oder passendes Symbol.

### 0.5.253 – Balancing: Bohrmaschine in Stufen, Kohle im Katalog
- Die Tunnelbohrmaschine kostet 600.000 € statt 3 Mio. € und bohrt damit bis 450 m. Tiefer geht es mit drei Bohrköpfen im Katalog unter „Upgrades“: Erzbohrkopf bis 1.000 m (2,4 Mio. €), Diamantbohrkopf bis 2.000 m (5 Mio. €), Kernbohrkopf bis zum Erdkern (12 Mio. €). Wer schon eine Bohrmaschine oder einen Schacht hat, behält die volle Tiefe.
- Kohle gibt es im Katalog unter „Strom“: 25 kg für 200 €. Am Generator reicht auch E. Zuerst wird eigene Kohle benutzt, dann das Lager.
- Windrad 8.000 € statt 40.000 €, Solarmodul 3.000 € statt 12.000 €.
- Neue Ziele von 150 m bis zum Erdkern: Fördermaschine, Erzregion bei 250 m, jede Bohrkopf-Stufe und 2.000 m. Belohnungen angepasst.

### 0.5.252 – Hinweise direkt an der Maschine
- Wasserpumpe, Grubenlüfter und Schmelzöfen zeigen beim Danebenstehen, was sie tun oder was fehlt: kein Bodenverteiler in der Nähe, Generator leer oder zu wenig Strom (mit kW). Der Ofen zeigt „wartet auf Erz: 60 / 100 kg“ oder die Restzeit.
- Tunnelbohrmaschine, Tunnelbagger und Schaufelradbagger sagen „Band zu langsam: schafft 15 von 63 kg/s“, wenn ein Band dran ist, es aber nicht nachkommt. „Förderband anschließen“ steht nur noch da, wenn wirklich keins da ist.
- Füllort und Bunker am Schacht heißen jetzt auch so, erklären den Weg nach oben und zeigen keine Tasten zum Aufheben oder Verschieben mehr (sie gehören fest zum Schacht).
- Aufzugmenü: Tiefe Haltestellen warnen vorher, wenn Grubenlüfter, Kühlweste oder Hitzeschutzanzug fehlt oder die Sohle unter Wasser steht.
- Übersicht ohne Fehlalarm: Ein arbeitender Ofen, ein voller Trichter, der abfließt, und ein Teiler, an dem nur die Seite angeschlossen ist, gelten nicht mehr als Störung.
- Leerer Generator sagt, dass Kohle fehlt. Nach einem Unfall ohne Ladung ist nicht mehr von einer Ladung die Rede.

### 0.5.251 – Bauregeln (Julian: Variante B)
- **Nichts steht mehr ineinander:** Maschinen brauchen ihren eigenen Platz, dicht nebeneinander geht weiter. Bänder laufen nicht mehr mitten durch Öfen, Brecher, Generatoren, Masten oder Pumpen.
- **Sperrzonen:** Laden, Ladentür, Speicherpult, Startpunkt, Halle, Waage, Preistafel und das Gitter des Schachtaufzugs bleiben frei. Zur Annahme dürfen Bänder und Gleise.
- **Decke:** Zu hohe Maschinen lassen sich in niedrigen Sohlen nicht mehr aufstellen. Am Schacht bleibt Platz für Bunker und Verteiler.
- Die Bauleiste sagt, was im Weg steht. Bereits Gebautes bleibt stehen.

### 0.5.250 – Die Bahn lädt richtig
- **Alle Loren werden voll:** Unter Silo, Trichter oder Bandende rückt der Zug Lore für Lore nach. Drei Loren schaffen im Test 30 statt 10 kg/s.
- **Zurück zum Ladepunkt:** Die Lok merkt sich, wo beladen wird, und hält genau dort statt am Gleisende.
- **Band wartet auf den Zug:** Endet ein Band über einem Gleis mit Loren, kippt es nicht mehr auf die Schienen.
- Ist hinter dem Ladepunkt zu wenig Gleis, steht an der Lok, wie viele Meter fehlen. Strom braucht sie nur an einer Stelle des Halts.

### 0.5.249 – Neue Ziele für die erste Stunde (Julian: Variante A)
- **Kleine Schritte statt „Grabe 5 m tief“:** Fähigkeit lernen, großer Eimer, Gartenschaufel, 200 kg verkaufen, Schubkarre, Baumodus, Band bis in die Annahme, 1.000 kg über das Band. Jeder Schritt zahlt sofort etwas.
- **Neue Ziele nach dem Band:** Aufzug oder Steilband, Generator, Sieb oder Brecher, Bandmotor, Schmelzofen, Schaufelradbagger, erste Sohle. Höhere Belohnungen ab der Spitzhacke.
- **Anzeige:** Nummer und Belohnung stehen in einer eigenen Zeile, der Text hat höchstens zwei Zeilen. Neuer Tipp erklärt das erste Förderband.
- Alte Spielstände werden umgestellt: Erreichtes ist abgehakt und wird nicht noch einmal bezahlt.

### 0.5.248 – Nie mehr feststecken
- **Leitern passen ins Loch:** Die Holzleiter sucht sich in einer Grube selbst Standplatz, Richtung und Länge, auch auf unebenem Boden. Die Bauleiste sagt, wie viele Leitern bis nach oben nötig sind.
- **Leitern verlängern:** Mit einer Leiter auf eine stehende zielen und klicken (bis 12 Teile, 36 m). Abbauen gibt alle Teile zurück. E klettert die ganze Länge.
- **Schubkarre:** kommt ohne Rampe aus rund 1,2 m tiefen Gräben (vorher rund 0,6 m).
- **Schachtaufzug:** Der Korb ist tiefer, alle Schubkarren passen samt Spieler hinein. Abgestellte Karren und Eimer fahren mit. Das Stromkabel der Bohrmaschine hängt jetzt neben dem Korb.

### 0.5.247 – Reparaturpaket aus dem Gesamttest
- **Ankaufshalle:** Wände, Trennwände der Boxen und die Silos daneben sind wieder fest.
- **Generatoren verbrauchen jetzt wirklich Kohle** (volle Last: 50 kg in rund 80 min). Vorher wurde der Verbrauch je Bild weggerundet. Leere Generatoren müssen nachgefüllt werden.
- **Seitenausgänge** von Sieb, Teiler und Sortieranlagen: Das Band rastet dort ein, wohin man zielt.
- **Ziele:** Die verbesserte Spitzhacke und die Bohrer zählen für Ziel 7 und 10. Ziel 5 ist erst erfüllt, wenn ein Band wirklich in die Annahme liefert.
- **Annahme:** Beim Ausschütten steht sofort der Betrag dabei.
- **Schild „Grundstück“** ist vom Weg aus lesbar, die **Bauleiste** bricht um, statt über den Rand zu laufen.
- Falsche und veraltete Texte berichtigt, Tipp zur Bohrmaschine erklärt Sohlen, Füllort und Bunker, Komma statt Punkt in den Hinweisen.

### 0.5.246 – Die Sohlen sind nutzbar: Strom, Füllort und Becherband
- **Strom** an jeder Sohle: ein fester Verteiler, versorgt durch das Kabel im Schacht. Oben muss dein Stromnetz bis an den Schacht reichen (10 m).
- **Füllort** (Trichter) an jeder Sohle: alles, was per Band, Lore, Schubkarre oder Hand hineinkommt, trägt das **Becherband** im Schacht nach oben in den **Bunker** am Fördergerüst. Dort einmal ein Band zur Annahme anschließen.
- Die Kammern sind jetzt **8 × 8 m** (vorhandene werden beim Laden erweitert). Verteiler, Füllort und Bunker gehören fest zum Schacht.

### 0.5.245 – Aufzug schneller
- Schachtaufzug bis **50 m/s** statt 15 (550 m in etwa 15 s, Kern-Sohle bei 2750 m in knapp 60 s), schnelleres Anfahren.

### 0.5.244 – Schachtaufzug statt Leiter
- **Aufzug** im Schacht der Bohrmaschine: Korb mit Gitterboden, Führungsschienen, Seil und Fördergerüst oben. Bis 15 m/s (600 m in etwa 45 s statt 2,5 min).
- **E im Korb:** Haltestelle wählen (oben, jede Sohle, Bohrkopf). **E am Gitter:** Korb rufen.
- Gitter an jeder Haltestelle sind zu, solange der Korb nicht da ist; die Korbtür ist während der Fahrt zu.

### 0.5.243 – Die Bohrmaschine baut einen begehbaren Schacht
- **Breiter Schacht** (ca. 4,6 m), rund und glatt, mit Geländer am Loch. Die Maschine ist entsprechend größer.
- **Leiter, Stahlringe und Lampen** entstehen beim Bohren von selbst. E: klettern, E: anhalten, E: weiter (Blick runter/hoch bestimmt die Richtung).
- **Sohlen wählbar** (E an der Maschine): 40 m bis 2750 m. Dort entsteht eine ausgebaute Kammer mit Gitterrost; bei der tiefsten Sohle hält sie an. Ohne Auswahl bohrt sie bis zum Kern.
- Der Schacht bleibt, wenn die Maschine abgebaut wird. Alte schmale Bohrlöcher werden beim Laden geweitet.

### 0.5.242 – Lore und Lok im richtigen Größenverhältnis
- **Grubenlok größer:** 2,5 m lang statt 1,9 m, etwas breiter und höher.
- **Große Lore kompakter:** 2,8 m lang statt 3,6 m, etwas niedriger. Fassungsvermögen unverändert (2000 kg), Kapazität und Preise gleich.
- Kupplungsabstände und Kollision angepasst; angekuppelte Züge aus alten Spielständen werden auf dem Gleis auseinandergerückt.

### 0.5.241 – Goldgräber-Laden
- **Laden neu** (Entwurf 4): Bretterwände, hohe Blendfassade mit gut sichtbarem Schild, Veranda mit Geländer, Laternen, Wagenrad und Ofenrohr.
- **Innen:** Dielenboden, Bretterwände, Hängelampen, Schilder über den Regalen, echte Waren statt bunter Klötze. Tische, Theke, Tafeln und Kaufstellen unverändert. (Inneneinrichtung wird später noch angepasst.)
- **Behoben:** Auf Veranda und Ladenboden steht man jetzt auf den Dielen, bisher sank man rund 20 cm ein.
- 12 bis 18 Zeichenaufrufe mehr am Laden.
- Code: `src/world/laden.js` (Fassade und Inneres getrennt); Test: `tests/sim/laden_goldgraeber.test.mjs`.

### 0.5.240 – Annahme mit echtem Schacht
- **Bodengleicher Rost** (Entwurf 2) mit Warnrahmen, begehbar und mit der Schubkarre befahrbar. Darunter ein echtes Loch: Betonschacht (2,1 m) mit Trichterblechen und Licht.
- **Das Band startet unten im Schacht** und kommt durch eine Rinne mit Geländer in der Halle hoch. Beim Verkauf fallen Brocken durch den Rost aufs Band.
- **Neues Schild** „ANNAHME“, hängt über der Rinne an der Halle.
- Das Umland ist nicht grabbar; das Loch wird aus dem festen Gelände ausgeschnitten (`src/world/loch.js`). Bänder docken wie bisher von allen Seiten an, ihre Brocken fallen jetzt durch den Rost.
- Code: `src/world/annahme.js`, `src/world/hallteile.js`; Test: `tests/sim/annahme_schacht.test.mjs`.

### 0.5.239 – Offene Ankaufshalle mit wachsenden Haufen
- **Neue Halle** (Entwurf 2): offene Stahlhalle mit orangen Rahmen, drei Boxen, Brückenkran mit Greifer, kleinem Büro, Licht und zwei Silos. Begehbar.
- **Haufen wachsen mit den Verkäufen** (Waage, Band, Loren): Jede Box zeigt Rohstoff und Menge. Schon eine Schubkarre ist zu sehen, voll ist sie bei 50 t. Verkaufst du deutlich mehr von etwas anderem, übernimmt es die leerste Box. Jede Nacht wird die Hälfte abgefahren.
- **Schrägband** von der Annahme in die Halle: läuft mit Brocken, solange dort verkauft wird.
- Bäume und Felsen stehen wie vor 0.5.236 (feste Liste der alten Umrisse, `natureBlocks`).
- Rund 30 Zeichenaufrufe mehr vor der Halle, 45 mehr in der Halle.
- Code: `src/world/halle.js`, `src/game/boxen.js`; Test: `tests/sim/halle.test.mjs`.

### 0.5.238 – Neue Waage am Rohstoffankauf
- **Fahrzeugwaage** (Entwurf 2): große Riffelblech-Platte im Betonrahmen mit Rampe, Warnstreifen und Geländer. Platte und Rampe sind begehbar, darauf wächst kein Gras.
- **Große Anzeige** auf einem Mast, zeigt Gewicht und Betrag; lange Zahlen werden automatisch kleiner geschrieben. Sie steht auf der Seite zur Annahme, damit die Tafel frei bleibt.
- Das alte Waagenmodell wird nicht mehr geladen.
- Code: `src/world/waage.js`; Test: `tests/sim/waage.test.mjs`.

### 0.5.237 – SR 100: bis 100 m Tiefe pro Stunde
- **Zwei Upgrades** (Baumenü → Upgrades): „Schneller Antrieb“ 400.000 € (rund 50 m/h, 120 kg/s), „Turboantrieb“ 1.200.000 € (rund 100 m/h, 240 kg/s). Bisher 23 m/h und 100 kg/s. Gelten für alle SR 100, Strom bleibt bei 60 kW.
- Schichten 3,4 statt 2,8 m, breitere Schnitte, schnelleres Fahren und Schwenken. Ausbeute je m³ sinkt auf etwa die Hälfte, damit das Geld nicht explodiert.
- **Zweiter Ausgang** ab dem Turboantrieb: Rutsche und zweites Band 1,3 m daneben am Grubenrand, Material teilt sich auf; was ein Band nicht schafft, geht aufs andere.
- Wirkt sofort nach dem Kauf, auch mitten in der Schicht; die neuen Schichtmaße gelten ab der nächsten.
- Bagger-Menü zeigt Tiefe pro Stunde und ob beide Ausgänge ein Band haben.
- Test: `tests/sim/srad_turbo.test.mjs`; `schaufelrad.test.mjs` hängt nicht mehr vom Fundglück ab.

### 0.5.236 – Tafel an der Waage, Verkauf mit einem Druck auf E
- **Verkauf direkt mit E:** Auf der Waage verkauft E sofort alles Getragene samt Behältern und Loren daneben, ohne Fenster. Hinweiszeile und Waage zeigen vorher Gewicht und Betrag.
- **Preis- und Auftragstafel** neben der Waage: Preise aller gefundenen Rohstoffe (höchstens 24, gesuchte bleiben immer stehen, gelb markiert), dazu die Aufträge mit Fortschritt, Frist und Bonus. Wird nur neu gemalt, wenn sich etwas ändert.
- Der Bauzaun daneben steht 70 cm weiter links.
- Code: `src/game/tafel.js`, `src/render/tafel.js`; Test: `tests/sim/tafel.test.mjs`. Das alte Ankaufsfenster (`openBuyer`) ist entfernt.

### 0.5.235 – Schaufelradbagger: größeres Rad, höhere Schichten
- **Schaufelrad 1,5-mal so groß** (Variante A): SR 45 von 2,8 auf 4,2 m, SR 100 von 3,8 auf 5,7 m Durchmesser, 10 bzw. 12 Schaufeln.
- **Höhere Schichten:** SR 45 von 1,6 auf 2,0 m, SR 100 von 2,2 auf 2,8 m. Fördermenge (45 / 100 kg/s), Strom, Preis und 80 € je Meter Grubenband bleiben gleich.
- **Rad frei von Band und Turm:** Bisher schwenkte es in rund 8 % der Zeit durch das Band auf der Sohle und manchmal durch den Förderturm. Jetzt hält es Abstand; der Streifen daneben fällt mit dem letzten Schnitt.
- **Förderturm mit Stützen:** Er schwebt nicht mehr, wenn der Boden unter ihm abgetragen ist.
- **Alte Spielstände:** Eine angefangene Schicht läuft mit den alten Maßen zu Ende, danach geht es mit den neuen weiter (`g: 1`, `up`). Die Sohle bleibt, wo sie ist.
- Test: `tests/sim/schaufelrad_gross.test.mjs`.

### 0.5.234 – Licht am Schaufelradbagger, offene Gruben heller
- **Bagger leuchtet auch tagsüber:** Ab 1,5 m Grubentiefe gehen seine Lampen an, ab 7 m voll. Nachts wie bisher immer.
- **Flutlicht am Förderturm** etwa 6 m über der Sohle, auf Maschine, Band und Boden gerichtet, dazu kleine Lampen am Turm (alle 6 m). Keine zusätzlichen Echtlichter: das bisherige Kabinenlicht ist jetzt das Flutlicht, der Rest läuft über die vorhandenen Lampen im Bodenshader.
- **Offene Gruben bekommen Tageslicht:** Bisher wurde alles unter 3 m abgedunkelt wie im Stollen. Jetzt zählt, wie viel Himmel zu sehen ist. Schächte und Stollen bleiben dunkel.
- Test: `tests/sim/baggerlicht.test.mjs`.

### 0.5.233 – Förderturm am Schaufelradbagger neu
- **Der Turm ist ein richtiges Becherwerk:** Volle Becher fahren hoch, leere kommen kopfüber herunter. Unten fällt das Material vom Grubenband in einen Fuß, oben kippt es unter einer Haube aus und rutscht über eine Schurre auf das Abgabeband. Keine Brocken mehr, die durch die Luft fliegen.
- **Material bleibt unterwegs:** Bei einer Grabpause läuft weiter, was schon auf Grubenband und in den Bechern liegt. Steht der Bagger, bleibt es liegen.
- **Becherwerk (Baumenü):** zeigt sein Material jetzt auch dann, wenn es alles sofort weitergibt (sah vorher oft leer aus).
- Gezeichnet werden nur Becher im Umkreis von 40 m Höhe.
- Test: `tests/sim/turmlast.test.mjs`.

### 0.5.232 – Material läuft mit echtem Bandtempo
- **Laufzeit:** Material braucht auf dem Band jetzt so lange, wie man es sieht (1,2 m/s): 10 m gut 8 s, 50 m gut 40 s. Vorher war es in unter einer Sekunde am Ende. Haufen, Trichter und Verkauf beginnen mit der sichtbaren Ladung.
- **Menge pro Sekunde unverändert** (15 / 30 / 60 / 120 kg/s je Upgrade). Ein Band fasst dafür mit jedem Motor-Upgrade entsprechend mehr; Steigungen zählen mit ihrer echten Länge.
- **Schichthöhe:** Wenig Material liegt flacher auf dem Band als viel.
- **Optik:** Die Spitze der Ladung ist bis vorn mit Brocken belegt, keine braunen Flecken mehr am leeren Bandende.
- Beim Laden eines Spielstands gilt, was auf einem Bandstück liegt, als an dessen Ende angekommen.
- Test: `tests/sim/band_laufzeit.test.mjs`.

### 0.5.231 – Ein Förderband für alles, Brocken fallen vom Bandende
- **Nur noch ein Förderband:** 60 cm breit, 15 kg/s (Upgrades wie bisher ×2/×4/×8), 30 € je Meter, ohne Strom. Schwarz-gelbe Warnstreifen.
- **Schwerlastband entfällt.** Gebaute und gelagerte werden beim Laden zu normalen Bändern, 60 € je Meter werden gutgeschrieben (Hinweis im Spiel).
- **Rundes Bandende:** Der Gurt läuft flach aus, um die Trommel und unten zurück, die Querrippen laufen mit.
- **Brocken fallen sichtbar** im Bogen vom Bandende: auf Haufen, in Trichter, Silo und Annahme. Der Strom beginnt und endet mit der sichtbaren Ladung. Ersetzt die bisherigen Brocken-Schauer am offenen Ende.
- **Fix:** Ein Band, das sein Material sofort weitergibt, sah leer aus. Jetzt zeigt es, was durchläuft.
- **Schaufelradbagger:** Grubenband und Abgabe am Rand sind dasselbe Band auf derselben Höhe; ein geradeaus angeschlossenes Band läuft ohne Absatz weiter.
- Upgrade „Breitband“ heißt jetzt „Schneller Gurt“.
- Test: `tests/sim/ein_band.test.mjs`; Tests nur für das Schwerlastband entfernt.

### 0.5.230 – Gleise bleiben frei
- **Auf Gleisen stehen nur noch Loren und Loks.** Alles andere wird dort abgelehnt (rote Vorschau mit Hinweis), auch in Kurven.
- **Abstand zur Gleismitte:** Geräte, die Loren füllen oder leeren (Trichter, Bänder, Maschinen, Aufzug), dürfen bis 0,65 m heran, alles andere (Verteiler, Masten, Leitern, Generatoren …) bis 0,9 m.
- **Trichter und Bänder docken an:** Zielt man damit aufs Gleis, rücken sie von selbst direkt daneben. Das Silo steht weiter über dem Gleis, hohe Bänder dürfen darüber führen (Stützen auf dem Gleis entfallen).
- **Umgekehrt:** Ein Gleis lässt sich nicht mehr durch vorhandene Geräte legen.
- Bereits Gebautes auf Gleisen bleibt stehen und muss von Hand abgebaut werden (X). Schaufelradbagger prüfen weiter nur ihr eigenes Feld.
- Test: `tests/sim/gleisabstand.test.mjs`.

### 0.5.229 – Widerstand, Leitern mit E, weniger Stützen, weiße Linie weg
- **Schubkarre stößt an:** Die Karre vor dir hat jetzt eine eigene Grundfläche. Du kommst nicht mehr mit ihr durch Loren, Geräte oder Wände; drehst du sie in etwas hinein, weichst du ein Stück zurück.
- **Unter Gleisen wird nicht mehr gegraben** (ganze Länge, auch Kurven). Graben daneben geht weiter. Maschinen (Bagger, TBM) sind davon nicht erfasst.
- **Gleise tragen wie ein Weg:** Ist die Erde darunter schon weg, bleibt man oben.
- **Leitern mit E:** Ein Druck klettert ganz hoch bzw. ganz runter (Holzleiter und Silo-Leiter; Baggerleiter wie bisher). W/S klettert nicht mehr. Holzleitern sind fest.
- **Förderbänder:** eine Stütze je kurzem Stück bzw. etwa alle 3 m (vorher zwei pro Stück).
- **Bodenstromverteiler** 60 cm niedriger.
- **Weiße Linie weg:** Sie war eine Lücke im Boden am Rand des grabbaren Bereichs, durch die der Himmel schien. **Randsteine** bleiben, halb so viele.
- Test: `tests/sim/m1_0229.test.mjs`.

### 0.5.228 – Brocken fallen vom Bandende
- **Neu:** Wirft ein offenes Bandende Material ab, **regnen Brocken von der Kante** auf den Haufen (in Schüben, ohne dass der Haufen flackert). Nur Optik.

### 0.5.227 – Offenes Bandende wirft ab
- **Neu:** Hat ein Band (nicht Steilband) am Ende **keinen Anschluss**, fällt das Material auf den Boden und türmt sich zum Haufen (Mischung bleibt). Ab **500 kg** am selben Haufen staut das Band wie bisher. Nichts geht verloren; aufnehmen mit Schaufel, Sauger oder Räumband.
- Endet das Band an einem Schacht/Aufzug, ändert sich nichts.
- Ein Fallanimation gibt es dafür noch nicht, der Haufen wächst einfach.

### 0.5.226 – Feinschliff Mischfarben und Teiler
- Sandbrocken in Mischungen sind etwas **dunkler** und stechen weniger heraus.
- Die **Pfeile am Teiler** sind deutlich größer.

### 0.5.225 – Haufen weichen Wagen aus
- **Fix:** Haufen stecken nicht mehr in Loren und Loks. Das Material liegt seitlich daneben, der Hügel bleibt unter dem Wagenboden. Nur Optik; Menge und Spielstand bleiben gleich.

### 0.5.224 – Mischfarben auf dem Band, Leuchtpfeile am Teiler
- **Neu:** Liegt eine **Mischung** auf dem Band, haben die Brocken die Farben der Materialien, ungefähr im richtigen Anteil. Ein Brocken behält seine Farbe unterwegs.
- **Neu:** Der **Teiler** hat Leuchtpfeile auf dem Deckel: offene Ausgänge leuchten (bei 50/50 abwechselnd), gesperrte sind dunkel.

### 0.5.223 – Fallende Ladung
- **Neu:** Baust du ein beladenes Teil ab, **plumpsen die Brocken herunter** und türmen sich zum Haufen auf (beim Band auf ganzer Länge). Nur Optik, Menge und Spielstand bleiben gleich.

### 0.5.222 – Das Förderband läuft
- **Neu:** Der Gurt hat **Querrippen, die mitlaufen** – im selben Tempo wie das Material, auch durch Kurven und wenn das Band leer ist. Bei Stau oder ohne Strom steht alles. Gezeigt bis etwa 30 m Entfernung; Steilbänder noch ohne.

### 0.5.221 – Band: weiche Kanten, keine Querlinien
- **Fix:** An manchen Verbindungsstellen lag eine **Querlinie** im Material (letzte Reihe sackte ab, Oberfläche an den Stückenden anders).
- **Fix:** Anfang und Ende des Materials **zitterten hin und her**. Die Kanten gleiten jetzt weich, Brocken wachsen und schrumpfen dort, statt aufzuploppen.

### 0.5.220 – Band: langsamer, ruhiger, flüssigere Übergänge
- **Tempo:** Das Material läuft auf den Bändern fast halb so schnell (1,2 statt 2,2 m/s, nur Darstellung).
- **Fix:** Bei abwechselnden Schüben verschiedener Materialien **färbte sich das Band ständig um**. Jetzt zählt, was überwiegend kommt.
- **Übergänge:** Gleiche Schichthöhe an den Nahtstellen; die Front läuft auch über Zusammenführer, Teiler und Sortierer weiter. Deren Deckel blinkt nicht mehr.

### 0.5.219 – Ruhiger Fluss auf den Bändern
- **Fix:** Bänder mit stoßweisem Nachschub **blinkten** (ganzes Stück voll / leer). Jetzt läuft das Material als durchgehender Strom: Es schiebt sich von hinten ins Band, hintereinander liegende Bandstücke füllen sich nacheinander, und ohne Nachschub läuft die Strecke von hinten leer.
- Bei Stau oder ohne Strom bleibt das Material liegen. Nur die Darstellung ist geändert, die Spiellogik nicht.

### 0.5.217 – Brocken auf dem Band
- **Neu:** Auf den Förderbändern liegt das Material jetzt als **viele lose Brocken** auf einem flachen Wulst, passend zu den Haufen. Farbe je nach Material wie bisher, die Brocken fahren mit (auch durch Kurven).
- Ab etwa 16 m Entfernung werden weniger Brocken gezeichnet, ab etwa 35 m nur noch der Wulst.

### 0.5.216 – Haufen liegen auf (Erdanziehung)
- **Fix:** Bei großen Haufen (z. B. nach dem Abbau eines vollen Silos) **schwebten Brocken in der Luft**. Jetzt liegt unter ihnen ein fester Hügel, und jeder Brocken liegt darauf oder auf dem Boden, auch an Kanten und Mulden.

### 0.5.215 – Haufen aus einzelnen Brocken
- Jeder **Haufen** besteht jetzt aus vielen **einzelnen Brocken** statt aus einer glatten Kuppel. Fels bricht gröber als Erde, ein paar Stücke liegen am Rand, Mischungen sieht man an den Farben. Die Spiellogik ist unverändert (nur harter Fels ab Härte 3 wird erst gelöst).
- **Fix:** Sand (und vermutlich weitere Materialien außer Erde, Lehm, Feldstein) wurde im Testsystem als Haufen **gar nicht gezeichnet**; die Farbe war außerdem zu hell. Das gilt auch für die Ladung in Eimern und Karren.
- Technik: `src/render/haufenform.js` (Form), ein Mesh je Material für alle Haufen, höchstens 12.000 Brocken insgesamt, ab 30 m weniger. Test `haufenform.test.mjs`. FPS auf echter Hardware nicht gemessen.

### 0.5.213 – Becherwerk nimmt Haufen auf
- Das **Becherwerk** zieht an seinem Fuß jetzt selbstständig **Haufen im Umkreis von 3 m** (und auf seiner Ebene, ±2,5 m Höhe) in seinen 200-kg-Puffer und fördert sie nach oben. Tempo wie sein Förderer (22 kg/s, mit den Band-Upgrades mehr), kein zusätzlicher Strom für die Aufnahme – der Motor läuft wie bisher am Kopf.
- Der Haufen darf also einfach neben dem Becherwerk liegen, Räumband und Band zum Fuß sind im Schacht nicht mehr nötig. Das Bedienfeld zeigt „x Haufen in Reichweite“, der Shop-Text nennt es.
- Neu: `tests/sim/becher_haufen.test.mjs` (9 Prüfungen: Reichweite, andere Ebene, Tempo, Puffer, Masse bleibt erhalten, Band-Upgrade).

### 0.5.212 – Räumband: räumt Haufen automatisch auf
- Neue Maschine **Räumband** (12.000 €, Fördergruppe im Baumenü, 6 kW): zieht alle **Haufen im Umkreis von etwa 4,2 m** selbstständig in ihren Puffer (150 kg) und gibt sie vorne auf ein angeschlossenes Band ab – ohne dass du schaufelst. Tempo 25 kg/s, mit den Band-Upgrades ×2/×4/×8.
- Stellst du sie dort auf, wo du Fels löst, genügt das Lösen; das Aufräumen übernimmt die Maschine. Ohne Strom oder ohne angeschlossenes Band bleibt alles liegen bzw. der Puffer füllt sich (Hinweis „kein Ausgang“ / „kein Strom“ wie bei anderen Geräten).
- Abgebaut lässt sie ihren Pufferinhalt als Haufen liegen. Eigenes Modell (breite Räumschaufel, Stollenband mit Mitnehmern, Motor), Hitbox, Icon, Übersicht und Bedienhinweis.
- Neu: `tests/sim/raeumer.test.mjs` (14 Prüfungen: Reichweite, Strom, Puffer, Masse bleibt erhalten, Tempo, Upgrade, Abbau) und `tests/browser/smoke_raeumer.py`.

### 0.5.210 – Sauger: Haufen schnell aufnehmen
- Zwei neue Elektrowerkzeuge, die **nur Haufen aufnehmen** (Schaufel-Ersatz für den Fels): **Sauger** (15.000 €, 5 kW, ca. 55 kg/s, Reichweite 4 m) und **Industriesauger** (200.000 €, 12 kW, ca. 150 kg/s, Reichweite 4,5 m). Sie brauchen Strom wie Bohrer und liefern in den Eimer, Trichter, das Band oder die Lore neben dir; die Mischung bleibt erhalten.
- Auf Boden gerichtet sagt der Sauger „saugt nur Haufen auf“ – gegraben wird damit nichts, und es zählt auch nicht als gegrabene Menge.
- Warum: Beim Industriebohrer kamen nur etwa 20 kg/s an, weil das Aufnehmen mit der Schaufel bremste, das Lösen allein schafft ein Vielfaches. Mit dem Industriesauger sind es in der Messung rund 43 kg/s, Rest bremst der Werkzeugwechsel.
- Neu: Modell in der Hand, Icon, Shop-Text mit kg/s, Tasten 1–9 wie bei allen Werkzeugen. Test `tests/sim/sauger.test.mjs` (10 Prüfungen); `handrate.mjs` kennt `SCOOP=sauger_industrie`.
### 0.5.208 – Große Lore (nur mit Grubenlok)
- Neues Bahnteil „Große Lore“ (4500 €): fasst **2000 kg** (= vier kleine Loren).
- Sie ist zu schwer zum Schieben – nur die **Grubenlok** bewegt sie (Hinweis „Zu schwer – nur die Grubenlok kann sie ziehen“); Kuppeln, Hineingraben, Auskippen von Hand und das automatische Auskippen am Trichter/Aufzug/Annahme funktionieren wie bei der kleinen Lore, gemischte Züge (groß + klein) sind möglich, die Lok wartet bis der ganze Zug zu 95 % voll ist.
- Im Shop/Baumenü erst **nach dem Kauf einer Grubenlok** sichtbar (vorher „Benötigt: Grubenlok“, Kaufversuch ergibt eine Meldung).
- Größerer Korpus (länger, höher, längerer Radstand, Ladung wächst mit), eigene Hitbox, größerer Kuppelabstand.
- Eine volle große Lore, die automatisch entfernt wird, lässt ihre Ladung als Haufen liegen.
- Neuer Test `tests/sim/lore_gross.test.mjs` (30 Prüfungen) und `tests/browser/smoke_lore_gross.py`.

### 0.5.207 – Haufen sinken auch bei Maschinen mit
- Wenn **Tunnelbohrmaschine, Tunnelbagger oder Schaufelradbagger** den Boden unter einem Haufen wegfräsen, **sinkt der Haufen mit** und schwebt nicht mehr in der Luft (wie schon beim Graben von Hand). Dabei geht keine Masse verloren.
- Test-Werkzeug: Der Langzeit-Bot `langzeit.mjs` arbeitet jetzt auch in Runden „lösen, aufnehmen“ und zählt die Haufen in der Materialbilanz mit (Lauf mit 15 von 15 Prüfungen). Neue Prüfungen in `tests/sim/haufen.test.mjs` (TBM und Bagger auf echtem Gelände, jetzt 49).

### 0.5.206 – Lösen und Aufnehmen: harter Fels ist zweistufige Arbeit
- **Weicher Boden** (Erde, Lehm, Sand, Kies – Härte 1–2) gräbst du wie bisher direkt mit der Schaufel in Eimer, Trichter oder Band.
- **Harter Fels ab Feldstein (Härte 3)** wird nur noch **gelöst**: Spitzhacke, Presslufthammer und Bohrer lockern das Gestein, es **fällt als Haufen nach unten** vor die Wand (nicht in Hände oder Eimer). Dafür muss nirgends Platz sein – ein voller Eimer stört das Lösen nicht.
- **Aufnehmen** darfst du nur mit Hände, Löffel, Kinderschaufel, Gartenschaufel, Schaufel und Spaten (die „Aufnehm-Werkzeuge“). Spitzhacken und Elektrowerkzeuge lösen nur; auf einen Haufen gezielt sagt dir die Anzeige „mit Schaufel oder Händen aufnehmen“, ein Schlag meldet es per Hinweis.
- **Lösen bringt mehr pro Schlag als bisher** (doppelt so viel wie früher, wo das Laden noch dabei war), und **je härter dein Werkzeug gegenüber dem Gestein, desto mehr trägt es ab** (Presslufthammer in Sandstein mehr als in Kalkstein; bis zum 2,2-fachen). Das Loch wird in weicherem Fels etwas größer. Funde, gegrabene Menge und Tiefe zählen beim Lösen.
- **Aufnehmen ist leichter als Graben:** 1,5-fache Schaufelmenge, halbe Ausdauer, 20 % schneller.
- **Werkzeugwechsel:** Die Tasten 1–9 (und das Mausrad) wechseln wie bisher durch deine Werkzeuge, jetzt nach Preis geordnet (Spitzhacke vor der verbesserten Spitzhacke, Elektrowerkzeuge zuletzt).
- Gemessen mit dem Test-Bot (Trichter + Band mit 15 kg/s, 10 Minuten): **Spitzhacke in Feldstein 3,3 → 5,1 kg/s, verbesserte Spitzhacke in Sandstein 4,8 → 7,1, Presslufthammer in Kalkstein 12,0 → 14,2; Bohrer bleiben bei der Band-Grenze von 15.** Auch mit 2 s je Werkzeugwechsel bleibt die Spitzhacke über dem alten Wert. Ohne Trichter und Band (Eimer-Wege) nicht gemessen.
- Ziel „Spitzhacke“ erklärt jetzt, dass sie löst und die Schaufel aufnimmt. Neu: Test `tests/sim/loesen.test.mjs` (33 Prüfungen), `tests/langzeit/handrate.mjs` (Messung), der Strategie-Bot arbeitet in Runden „lösen, aufnehmen“.

### 0.5.205 – Haufen auf dem Boden: nichts geht mehr verloren
- Wenn du ein **Teil mit Ladung abbaust** (Band, Trichter, Becherwerk, Sieb, Aufzüge, Tunnelbohrmaschine, Bagger …), verschwindet die Ladung nicht mehr, sondern **fällt als Haufen auf den Boden unter dem Teil**. Die Kohle im Tank eines Generators auch. Das Teil selbst kommt wie bisher ins Lager.
- Ein **langes Band** lässt die Ladung entlang seiner Länge fallen (etwa alle 4 m ein Haufen). Haufen, die nah beieinander liegen, verschmelzen; die **Mischung** (z. B. Erde und Sand) bleibt erhalten. Höchstens 150 Haufen, darüber werden die kleinsten zusammengelegt (die Masse bleibt gleich).
- Haufen **bleiben liegen** und werden mitgespeichert. Du **nimmst sie mit der Schaufel wieder auf**: Zielen und graben wie sonst. Der Inhalt geht dahin, wohin frisch gegrabene Erde geht (Eimer, Trichter, Band neben dir, Hände). Pro Schlag so viel, wie das Werkzeug trägt, das Mischverhältnis bleibt. Aufnehmen gibt **keine Funde und zählt nicht** als gegrabene Menge oder Tiefe.
- Beim Zielen zeigt die Anzeige **„Haufen · 120 kg Erde · 8 kg Sand“**. Wer unter einem Haufen weggräbt, lässt ihn mit absinken. Volle Loren, laufende Loks und volle Eimerzüge lassen sich weiter nicht abbauen.
- Der Haufen ist erst einmal eine flache Kuppel in der Farbe des häufigsten Materials (wie die Haufen in Eimern); ein gemischtes Aussehen kommt später.
- Neu: `src/game/haufen.js` (Logik), `src/render/haufen.js` (Darstellung), Test `tests/sim/haufen.test.mjs` (43 Prüfungen), Browser-Test `smoke_haufen.py`. Alte Spielstände bekommen eine leere Haufenliste.

### 0.5.204 – Ziel „Band zur Annahme“: Trichter nicht mehr nötig
- Das Ziel nach den 5 m verlangt jetzt **nur noch ein Förderband** (mindestens 12 m insgesamt, sonst könnte man mit einem Mini-Stück die 300 € abholen) statt Trichter + Band. Man gräbt direkt neben dem Band, der Aushub fährt von selbst zur Annahme. Ein Trichter bleibt als Tipp für einen größeren Puffer; wer einen Trichter benutzt und liefert, erfüllt das Ziel ebenfalls.
- Text: „Spare auf rund 500 €“ statt 1.000 €.
- Messung mit dem Langzeit-Bot (Profil „anfang“, Band an der Ostseite nahe der Annahme): **Band ab 1,8–2,1 Spielstunden** statt 2,9 h mit Trichter (8,5 h früher). Einnahmen danach 23–29k €/h in Stunde 3, 55–63k in Stunde 4, Presslufthammer ab 3,1–3,3 h statt 4,1 h.
- Strategie-Bot: neue Einstellung `NURBAND=1` (nur Band, kein Trichter).

### 0.5.203 – Weniger Ziele, kleine Anfangsschritte, Trichter + Band früh
- **Ziele von 27 auf 16 gekürzt.** Entfallen sind: Stirnlampe, 50 € verdienen, Schubkarre, Fähigkeit, 12 m, 1.000 € verdienen, Aufzug, verbesserte Spitzhacke, Kohle finden, Generator (steckt jetzt im Presslufthammer-Ziel).
- **Neuer Anfang** mit sofortigem Geld: „Grabe zweimal“ (+2 €), „Verkaufe deine erste Ladung“ (+3 €), „Kaufe deinen ersten Eimer oder ein besseres Werkzeug“ (+4 €), „5 m tief“ (+8 €). Die ersten beiden Belohnungen plus der Verkaufserlös reichen für den ersten kleinen Eimer.
- **„Trichter + Band“ rückt direkt hinter die 5 m** (vorher erst nach dem Presslufthammer) und zahlt 300 € statt 150 €. Der Text sagt, dass man auf rund 1.000 € sparen und den Trichter nahe an die Annahme setzen soll (kurzes Band). Laut Langzeit-Bot kommt dieser Schritt dadurch nach ca. 3 statt 8,5 Spielstunden.
- **Alte Spielstände:** Alles, was schon erfüllt ist, gilt als erledigt, es gibt keine Belohnung nachträglich. Das Ziel zeigt das erste noch offene.
- Neu: Statistik „Schläge“ (`stats.hits`), Test `goals_neu.test.mjs`, Strategie-Bot kann Trichter-Position und Sparschwelle per Umgebungsvariable testen (`HX`, `HZ`, `HOPPER_AT`, `SPAREN`, `REGEN`).

### 0.5.202 – Bagger zahlt nur für wirklich entfernten Fels + Fortschrittsanzeige zum Erdkern
- **Tunnelbagger (Variante A):** Der Ertrag je Schritt hängt jetzt davon ab, wie viel **neuer** Fels wirklich entfernt wird (`VoxelGrid.removedFraction`). Erster Durchgang durch unberührten Fels: voller Ertrag (≈ 98 %), zweiter Durchgang durch denselben Stollen nur noch rund ein Drittel (er weitet nur auf), dritter nur noch wenig, ab dem fünften praktisch nichts. Ein neuer Stollen daneben zahlt wieder voll. Wer an der Oberfläche beginnt, bekommt am Anfang weniger, weil die Fräse dort teils Luft schneidet; steiler Start (Gefälle −0,4) lohnt sich also. Ohne Fels im Bereich (z. B. jenseits des Geländeblocks) gibt es nichts.
- **Fortschrittsanzeige zum Erdkern** oben rechts im Bild: Balken mit Strichen an den Schichtgrenzen, Text „Erdkern 50 % · 1.500 / 3.000 m · nächste Schicht in 500 m“. Zählt die tiefste erreichte Stelle (nicht die aktuelle Position), erscheint ab 3 m Tiefe. Der Tipp-Kasten rutscht dafür etwas nach unten.
- Tests: neu `bagger_ertrag.test.mjs`, `kernfortschritt.test.mjs`, `tests/browser/smoke_kern.py`; `bagger.test.mjs` auf steileren Stollen (−0,4) und anderen Startpunkt umgestellt.

### 0.5.201 – Langzeit-Testskripte ins Projekt
- **Neu im Repo (nur Entwicklung, nicht im Spiel):** `tests/langzeit/langzeit.mjs` (Bot spielt viele Spieltage, prüft Materialbilanz, Speicher, Autosave, Wasser/Luft), `tests/langzeit/strategien.mjs` (Bot mit Strategie-Profilen: anfang, nurhand, tbm, baggerfarm, bagger_tief, srad, srad_schwer, leerlauf) und `tests/langzeit/browser_dauerlauf.py` (echte Babylon-Engine im Browser).
- Aufruf: `npm run langzeit` (2 Spieltage, ca. 10 s) bzw. `PROFIL=tbm npm run strategien`. Gehört **nicht** zu `npm test`.

### 0.5.200 – Einstürze und Holzstützen entfernt
- **Keine Einstürze mehr:** Tunnel und Stollen halten, auch tief unten. Warnungen, Knarren, Staub, Kamerawackeln, die Decken-Anzeige beim Hinaufschauen und die Einstellung „Einstürze“ sind weg
- **Holzstützen gibt es nicht mehr** (sie dienten nur dazu). Gebaute und eingelagerte Stützen in alten Spielständen werden beim Laden mit je 6 € erstattet. Alte Einsturz-Daten werden aus dem Spielstand entfernt
- **Tunnelbagger** legt nur noch Förderband dahinter (30 €/m), die Einstellung „Holzstützen“ entfällt. Der Neustart-Bonus „Vorräte“ gibt jetzt 10 Leitern und 4 Grubenlampen je Stufe
- Das macht lange Spielstände schneller: der Einsturz-Rechenaufwand wuchs vorher mit jeder gegrabenen Stelle (im Langzeittest nach 12 Spielstunden ca. 8 ms pro Bild)
- Getestet: alle 97 Simulationstests, alle 25 Browser-Smoke-Tests (mit Attrappe statt echter Grafik). Neuer Test `einstuerze_weg.test.mjs` für die Umstellung alter Spielstände

### 0.5.199 – Förderband und Schwerlastband getrennt
- **Bandtypen verbinden sich nicht mehr direkt:** Ein Förderband liefert nicht mehr in ein Schwerlastband und umgekehrt – dazwischen muss ein Trichter. Gleicher Typ verbindet sich wie bisher
- Beim Bauen rastet der Start eines neuen Bands nur am Ende eines Bands **desselben Typs** ein, und beim Ziel dockt es nur an Bänder desselben Typs an. Die Nähte/Bögen zwischen verschiedenen Typen werden nicht mehr als verbunden gezeichnet
- Beim Anvisieren eines Bandes, dessen Ende am anderen Typ endet, steht jetzt „Bandtypen passen nicht zusammen – Trichter dazwischen setzen"
- **Achtung bei alten Spielständen:** Wo ein Förderband direkt in ein Schwerlastband (oder umgekehrt) lief, fließt jetzt nichts mehr weiter. Trichter dazwischen setzen
- Das Steilband zählt wie ein normales Förderband (dockt nicht an Schwerlastbänder)
- Neue Tests `band_typen` (10) und `smoke_bandtyp`

### 0.5.198 – Gesamtprüfung Durchlaufen und Anschlüsse
- **Felsen:** Die Hitbox großer Felsen ist etwas größer (Radius 0,64 → 0,8 × Felsgröße). Gemessen am echten Modell konnte man bei einzelnen Felsen bis ca. 0,4 m in den Stein hineinlaufen
- Sonst keine Änderung am Spiel: Alle Objekte der Welt (Laden, Annahme, Bäume, Geräte, Bänder, Maschinen) wurden im echten Babylon an der Oberfläche abgetastet – die Hitboxen decken sie ab, außer an den bewusst offenen Stellen (Bedienbereich von Eimerzug/Kran, Aufzugsschacht, Bagger-Heck, Büsche)
- Beispielanlage (Trichter → Band → Sieb → Brecher → Sortierer → Ofen → Zusammenführer → Teiler → Silo) vermessen: Bänder schließen bündig an die Geräte an (Spalt höchstens 4 cm, sonst überlappt das Band leicht), Kabel-Enden sitzen 5–13 cm an den Geräten

### 0.5.197 – Schubkarren-Hitbox nach Maß
- Die Schubkarren (klein, mittel, groß) blockieren jetzt ihre gemessene Grundfläche als gedrehtes Rechteck statt eines Kreises: schmaler (Garten-Schubkarre ±0,29 m statt 0,42 m seitlich) und länger (Rad vorn und Griffe hinten sind fest, vorher ragten sie aus der Hitbox)
- Neuer Test `hitbox_schubkarre`

### 0.5.196 – Lok-Hitbox höher
- Lore und Lok hatten schon eine feste Hitbox (Kapsel entlang des Fahrzeugs, wandert mit). Nachgemessen am echten Modell: sie passt auf ca. 6 cm, auch gedreht
- Die Lok (1,40 m hoch) ist jetzt bis 1,5 m fest statt nur bis 1,2 m
- Test `hitbox_steilband` um die Fahrzeughöhe ergänzt

### 0.5.195 – Steilband hat eine Hitbox
- **Steilband ist jetzt fest:** Man läuft nicht mehr durch das Band. Die Hitbox folgt der schrägen Linie in kurzen Stücken, jedes mit eigener Höhe – unter dem hohen Teil geht man weiter durch, am unteren Ende und auf Höhe des Bands (z. B. auf einem Gerüst) ist es fest. Das Band hängt weiter an seinem Rahmen, die Grube bleibt frei
- Nachgemessen am echten Modell (45° und 70°, gedreht): Höhenbereich passt auf 5–10 cm, 90 % der Modellpunkte liegen innerhalb von 0,46 m der Linie
- Neuer Test `hitbox_steilband` (10 Prüfungen)

### 0.5.194 – Hitboxen geprüft und korrigiert
- **Höhe für runde Hitboxen:** Geräte, Bäume, Felsen, Schubkarre, Becherwerk und TBM blockierten bisher in jeder Höhe – ein Generator hielt dich auch 30 m tiefer im Stollen auf, ein Windrad sogar auf einer Plattform 10 m darüber. Jetzt zählt die Höhe (Füße bis Kopf), und man kommt nicht mehr über niedrige Geräte hinweg (Mindesthöhe 1,7 m)
- **Rechteckige Standflächen:** Trichter, Sieb, Brecher, Zusammenführer, Teiler, Sortierer, Pumpe, Lüfter, Öfen, Generator, Akku, Solarpanel und Geothermie blockieren jetzt genau ihre gemessene Fläche (auch gedreht) statt eines Kreises – lange Geräte wie das Sieb haben keine Geisterwand an den Seiten mehr und keine Lücke an den Enden
- **Lücken geschlossen:** der hintere Mast der Tunnelbohrmaschine ist jetzt fest, der Baustrahler hat eine Hitbox
- Bagger-Heck bleibt bewusst frei (Bedienposition), Stütze war schon richtig (ein Pfosten in der Mitte)
- Neuer Test `hitbox_geraete` (21 Prüfungen); Messung mit dem echten Modell: Körper-Punkte aller Geräte liegen höchstens 5–18 cm außerhalb der Hitbox, Windrad-Flügel 35 cm

### 0.5.193 – Fähigkeiten, Ausrüstung und Werkzeug-Upgrades im Laden
- Fähigkeiten-Tafel an der linken Wand: Alle 10 Fähigkeiten hängen als Felder an der Tafel. Feld anschauen → Karte mit Stufe, Wirkung und Preis der nächsten Stufe, E kauft.
- Ausrüstungs-Tafel an der rechten Wand: Stirnlampe, Grundstück (jeweils die nächste Ausbaustufe) und Hitzeschutz (Kühlweste, danach Hitzeschutzanzug).
- Werkbank vorn links: Anschauen zeigt die Verbesserung für das Werkzeug in deiner Hand (3 Stufen); E kauft sie. Ohne Werkzeug in der Hand steht ein Hinweis auf der Karte.
- Alles zu den Öffnungszeiten; nachts steht „Laden geschlossen“ auf der Karte. Das Shop-Menü (E an Theke/Eingang) bleibt für alles erhalten.
- Werkbank ist fest (Kollision); Tests erweitert (laden_auslage, laden_begehbar, smoke_auslage).

### 0.5.192 – Waren im Laden anschauen und kaufen
- Im Minenbedarf schaust du eine Ware an (Spaten, Schaufel, Spitzhacke, Presslufthammer, Bohrmaschine, Generator, Akku, Sortierer, Schubkarre): Es erscheint eine Karte mit Name, Wirkung und Preis.
- E kauft die Ware direkt. Werkzeuge und Schubkarre nur zu den Öffnungszeiten (Karte zeigt „Laden geschlossen“), Bauteile jederzeit.
- Schon gekaufte Werkzeuge zeigen „✓ Gekauft“; bei Bauteilen siehst du den Lagerbestand. Fehlt eine Voraussetzung oder das Geld, steht das auf der Karte.
- Das Shop-Menü bleibt: E an Theke oder Eingang, wenn du keine Ware ansiehst.
- Tests: tests/sim/laden_auslage.test.mjs und tests/browser/smoke_auslage.py (Blick, Karte, Kauf, nachts, wegschauen).

### 0.5.191 – Der Minenbedarf ist begehbar
- Die Glastür ist weg: Der Eingang ist jetzt offen (2,8 m breit, mit Schwelle und Fußmatte). Du kannst in den Laden laufen.
- Wände, Regalwand, Tische, Podest, Theke und Schubkarre sind fest – man läuft nicht mehr durch alles hindurch, aber um die Möbel herum.
- Neuer Kaufpunkt an der Theke: E drücken öffnet wie am Eingang das Shop-Menü.
- Test: tests/sim/laden_begehbar.test.mjs (Eingang frei, Wände/Möbel fest, Gang, Theke und Ecken von draußen erreichbar).

### 0.5.190 – Bauteile kaufst du jetzt im Baumenü
- **Baumodus (B): Die Leiste zeigt jetzt alle Bauteile**, auch die, die du noch nicht besitzt (ausgegraut, mit Preis). Mit Mausrad und Zifferntasten kommst du überall hin; die Vorschau des Teils siehst du auch ohne Besitz.
- **E im Baumodus öffnet den Katalog** direkt bei dem gewählten Teil: Reiter je Baugruppe (1–5) plus **Upgrades** (6). **Enter** oder Klick kauft, **E** oder Esc schließt, du bleibst im Baumodus.
- **Kaufen jederzeit und überall**, auch nachts und unter Tage – für Bauteile und für Upgrades (Band-Motoren, Aufzug-Antriebe, zweiter Förderkorb). Meterware weiter im Paket (Band 10 m, Gleis 10 m, Steilband 5 m).
- **Im Laden** gibt es jetzt vier Reiter: Werkzeuge, Behälter, Ausrüstung (Stirnlampe, Grundstück, Kühlweste), Fähigkeiten. Der Reiter „Bauteile“ ist weg. Der Laden hat weiter seine Öffnungszeiten.
- Meldung bei fehlendem Teil: „Nichts davon im Lager – mit E im Katalog kaufen.“
- Fix: Controller-Schultertasten (LB/RB) wechseln jetzt zuverlässig die Reiter im Laden.
- Spielstände: nichts ändert sich an den Daten, alles Gekaufte bleibt.
- Tests: neu `baumenue_kauf.test.mjs` (17 Prüfungen) und `smoke_katalog.py`; `shop.test.mjs`, `smoke_shop.py`, `smoke2.py` an die neue Aufteilung angepasst.

### 0.5.189 – Minenbedarf: Ausstellung statt Einheitskisten
- **Im Laden stehen jetzt echte Spielmodelle als Schaustücke:** auf den Tischen Spaten, Schaufel, Spitzhacke, Presslufthammer und Bohrmaschine (flach liegend) sowie Generator und Akku; auf einem Podest eine Sortieranlage; eine Schubkarre an der Seite.
- **Regale abwechslungsreicher:** statt gleicher bunter Kisten jetzt Eimer, Kabelrollen, Schutzhelme, Rohrbündel und Kisten im Wechsel.
- Die Schaustücke werfen keinen Schatten (stehen hinter Glas) – das spart Zeichenaufrufe.
- Gemessen im Testsystem (Stufe Mittel, Blick durch die Glasfront): 356 → 383 Draw Calls, solange man den Laden im Bild hat; sonst keine Änderung. Nicht auf deinem Laptop gesehen.

### 0.5.188 – Strom: Gruppe mit Leistung gewinnt
- **Fix Stromversorgung:** Stand ein einzelner Verteiler ohne Stromquelle näher an einer Maschine als dein funktionierendes Netz, bekam die Maschine „kein Strom“, obwohl das Netz in Reichweite war. Jetzt wird unter den Netzen in Reichweite zuerst eines mit Leistung gewählt; gibt es keins, bleibt es bei „kein Strom“. Kabel-Darstellung und Reichweiten unverändert.
- Test: `tests/sim/strom_tote_gruppe.test.mjs` (schlägt ohne den Fix fehl, besteht mit ihm).
- Messung ohne Code-Änderung: Grenzsteine kosten praktisch keine Draw Calls; Windräder ~9,6 je Stück (über die Hälfte davon Schattenpässe). Nichts daran geändert.

### 0.5.187 – Funktionstest aller Geräte (Optimierung Schritt 3, nur Test)
- Neuer Test tests/sim/geraete_kette.test.mjs: eine Anlage aus Trichtern, Bändern, Sieb, Brecher, Sortieranlagen, Zusammenführer, Teiler, zwei Öfen, Schwerlastband und Annahme mit Strom aus 3 Generatoren, Solar und Wind (Masten und Verteiler), dazu Pumpe, Lüfter und Elektro-Aufzug. Er prüft, dass jedes Gerät seine Aufgabe erfüllt und Geld ankommt (26 Prüfungen).
- Am Spiel selbst ist nichts geändert.

### 0.5.186 – Förderlogik nicht mehr quadratisch (Optimierung Schritt 2)
- Pro Takt wird für jedes Bauteil die Anschlussliste nur noch einmal gebaut und die Eingänge liegen in einem Raster. Die Suche „wohin liefert dieses Teil?“ schaut nur noch die paar Eingänge in der Nähe an, statt alle Teile durchzugehen.
- Es wird nichts zwischen den Takten gespeichert, deshalb sind bewegliche Teile (Lore, Bagger, Schaufelrad, TBM) und neu gebaute oder abgebaute Teile immer aktuell. Das Ergebnis ist identisch (gleiche Ziele, gleiche Gleichstandsregel).
- Gemessen (Node, nur Logik, 400 Bandstücke mit Material): vorher ca. 19,5 ms je Takt, jetzt ca. 0,8 ms.
- Test: tests/sim/logistik_index.test.mjs (gleiches Ergebnis mit und ohne Raster, auch nach Abbau, Wiedereinbau und neuem Trichter; Zeitmessung).

### 0.5.185 – Baumenü-Leiste schlanker (Optimierung Schritt 1)
- Im Baumodus wurde die Leiste unten jedes Bild komplett neu geschrieben (inklusive Icons). Jetzt nur noch, wenn sich der Text wirklich ändert. Aussehen und Bedienung unverändert.
- Test: tests/sim/baubar.test.mjs.

### 0.5.184 – Minenbedarf und Rohstoffankauf neu gestaltet
- **Minenbedarf:** heller Werkstatt-Baumarkt mit Holz und Stahl. Große Schaufenster, Holzportal am Eingang, Vordach mit Holzbalken, Holzschild, Solarmodule auf dem Dach. Hinter dem Glas sieht man Regalwand mit Waren, Tische und Theke.
- **Rohstoffankauf:** Industriehalle mit dunklen Stahlpaneelen, Betonsockel, Oberlichtband am First, Stahlstützen, Sektionaltor mit Fensterband, zwei Silos neben dem Bürocontainer.
- Schilder passen sich der Textlänge an (ROHSTOFFANKAUF lief vorher über den Rand).
- Waage, Annahme, Eingänge und Kollisionen liegen unverändert, deine Bänder und Anlagen bleiben, wo sie sind.
- Neue Materialien (nur selbst erzeugt, keine neuen Assets): helle Wand, warmes Holz, dunkles Paneel.

### 0.5.183 – Haus und Zaun weg, größeres Grundstück
- Das Wohnhaus ist entfernt. Nach zu viel Fallschaden (und über „Zurück zum Laden“ im Menü) startest du vor dem Minenbedarf und blickst auf den Eingang.
- Speichern: neues Speicherpult neben dem Eingang des Minenbedarfs (E), wie vorher am Haus. Menü und Autospeichern bleiben.
- Der Zaun ist weg. Die Grundstücksgrenze markieren kleine Grenzsteine mit gelber Kappe, das Schild „GRUNDSTÜCK“ steht am Weg im Osten.
- Startgrundstück 32 × 32 m (vorher 25 × 25), jetzt rundum erweiterbar: 40 × 40, 44 × 44, 48 × 48 m (Preise unverändert).
- Test: tests/sim/gelaende.test.mjs.

### 0.5.182 – Förderband: Stufe an der Naht weg
- Liegen zwei Bänder an der Naht minimal unterschiedlich hoch (bis 15 cm, bei dir z. B. 3,7 cm), rücken beide Enden je zur Hälfte zusammen. Die Gurtoberfläche läuft ohne Stufe durch. Nur Optik, Logik und Förderung bleiben gleich.
- Test in baender.test.mjs (4 cm Versatz, exakt passende Bänder bleiben unverändert).

### 0.5.181 – Schütten mit echten Aufnahmen
- Beim Schütten (Eimer, Lore, Schubkarre, Hände, Abwurf) spielt jetzt eine der drei Schütt-Aufnahmen A/B/C (zufällig, damit es nicht immer gleich klingt). Ab ca. 60 kg kommt eine zweite zeitversetzt dazu, ab ca. 250 kg eine dritte; mehr kg = etwas lauter. Ohne geladene Aufnahmen spielt weiter der erzeugte Ton. Vorläufige Lösung, später evtl. bessere Sounds.

### 0.5.180 – Zusatz-Klänge zum Schütten
- Neues Paket „Zusatz (OpenGameArt)“ in der Klangprobe: 8 Schritt-Aufnahmen (Kies, Laub, Matsch, Stein, Holz), 18 Inventar-Geräusche (Perlen/Körner, Stoff, Metall …), alle CC0, dazu drei Schütt-Vorschläge A/B/C (aus diesen Aufnahmen gemischt). Quellen in `docs/LIZENZEN.md`.
- Noch nicht im Spiel: Auswahl durch Julian steht aus.

### 0.5.179 – Mehr echte Aufnahmen
- Weitere Töne sind jetzt echte Aufnahmen (Julians Auswahl): Elektrowerkzeug (impact_metal_light 2), Schritt auf dem Weg (footstep_concrete 2), Landung (impact_soft_heavy 1), Lok-Kupplung (metal_latch), Kauf (= Klick), Erfolg freigeschaltet (jingles_steel 1, vorher Münzen).
- Test `klaenge_aufnahmen` erweitert.

### 0.5.178 – Erste echte Aufnahmen im Spiel
- Fünf Töne sind jetzt echte Aufnahmen (Kenney, CC0), von Julian in der Klangprobe ausgewählt: Graben (impact_mining 3), Schritte (footstep_grass 3), Münzen (handle_coins 2), Klick (click 1), Fehler (error 8).
- Beim Graben klingt Lehm etwas tiefer, Feldstein etwas höher; Schritte auf dem Weg etwas höher als im Gras; alle Töne variieren leicht, damit sie sich nicht wiederholen.
- Sind die Dateien noch nicht geladen, spielen weiter die erzeugten Töne. Test `klaenge_aufnahmen`.

### 0.5.177 – Klangprobe auf Deutsch
- In der Bibliothek der Klangprobe steht hinter jedem englischen Namen die deutsche Übersetzung (z. B. footstep_grass – Schritt auf Gras); die Pakete haben deutsche Kurzbeschreibungen.

### 0.5.176 – Klangbibliothek (Kenney, CC0)
- 501 echte Aufnahmen aus sechs Kenney-Paketen (Impact, RPG Audio, Interface, Digital Audio, Sci-Fi, Music Jingles) unter `assets/sound/`, ca. 11 MB. Lizenzen und Quellen in `docs/LIZENZEN.md`, `docs/ASSETS.md`.
- `klangprobe.html` hat einen neuen Abschnitt „Bibliothek“ zum Anhören jeder Datei.
- Noch nicht im Spiel verwendet: erst anhören und auswählen. Test `klangbibliothek`.

### 0.5.175 – Klangprobe
- Neue Seite `klangprobe.html`: alle Soundeffekte, Maschinentöne, Aufzug, Generator und die Umgebung einzeln zum Anhören, mit Lautstärkeregler. Erreichbar unter .../down-to-the-core/klangprobe.html.

### 0.5.174 – Doppelten Ton am Schaufelradbagger entfernt
- Der Schaufelradbagger hatte durch den neuen Maschinenklang (0.5.171) zusätzlich zu seinem eigenen Klang noch einen zweiten Ton. Der zweite ist wieder weg.

### 0.5.173 – Umgebungsgeräusche
- Sehr leise Umgebung: Wind mit langsamen Böen, Vögel nur tagsüber, Grillen nur nachts (über Tage), unter Tage ein dumpfes Dröhnen und Tropfen mit Hall.
- Übergänge zwischen Tag, Nacht und unter Tage sind weich (kein Umschalten mehr).
- Test `umgebung`.

### 0.5.172 – Kran, Lok, Aufzug und Schütten
- Elektrokran und Lok (nur während der Fahrt) haben jetzt einen Maschinenton mit Entfernung.
- Aufzugsmotor: wer mitfährt hört ihn voll, sonst leiser je weiter weg; vorher war er überall gleich laut.
- Neues Schütt-Geräusch (Körner rieseln, länger bei mehr kg) für Eimer, Lore, Schubkarre, Hände und Abwurf, statt des Grabgeräuschs.
- Test `maschinenton` erweitert.

### 0.5.171 – Maschinenklang
- Laufende Maschinen sind jetzt zu hören, mit Entfernung: Bagger, Schaufelradbagger, Tunnelbohrmaschine, Förderbänder (nur mit Material), Schwerlastband, Brecher/Sieb/Sortierer/Becherwerk, Pumpe, Lüfter und Öfen (nur beim Schmelzen).
- Je näher du bist, desto lauter; mehrere gleiche Maschinen klingen etwas lauter. Ohne Strom oder ausgeschaltet ist die Maschine still.
- Alles wird im Browser erzeugt (keine Audiodateien). Neue Datei `src/core/maschinenton.js`, Test `maschinenton`. Kräne und Lok folgen.

### 0.5.170 – Mond und Sterne
- Nachts stehen **Sterne** und ein **Mond** am Himmel (dort, wo das Mondlicht herkommt)

### 0.5.169 – Umfüllen zwischen Behältern
- Neben einem abgestellten Eimer oder einer Schubkarre: **E** füllt um, was du trägst (Eimer, Schubkarre, Hände), **Q** nimmt heraus. Es geht immer so viel, wie Platz ist

### 0.5.168 – Eimer in die Lore schütten
- **E an der Lore** leert Eimer, Schubkarre oder Hände hinein (bis 500 kg). Wer etwas trägt und trotzdem schieben will: **Shift+E**

### 0.5.167 – Eimer ohne Zacken
- **Behoben:** Die Erde im Eimer (klein und groß) ragte unten durch die Wand – man sah einen braunen Unterteil mit gezacktem Rand

### 0.5.166 – Längere Sonne, Hinweis vor Ladenschluss
- Die **Sonne** scheint von 5 bis 22 Uhr (bei 30 Minuten je Tag gut 21 Minuten hell, knapp 9 dunkel); Solarmodule liefern entsprechend länger
- Um **23 Uhr** erscheint ein Hinweis, dass der Laden in einer Stunde schließt

### 0.5.165 – Längerer Tag, neue Ladenzeiten
- Ein Spieltag dauert **30 statt 20 Minuten** (Sonne 6–18 Uhr, also 15 Minuten hell und 15 Minuten dunkel)
- Der **Laden** hat von 6 bis 24 Uhr offen; der **Ankauf** nimmt rund um die Uhr an

### 0.5.164 – Tunnelbagger ist fest
- Durch den **Tunnelbagger** kann man nicht mehr hindurchlaufen; die Kollision fährt mit der Maschine mit. Bedienen (E) geht wie bisher von hinten oder von der Seite

### 0.5.163 – Neue Tunnelbohrmaschine
- **Greifermaschine** mit offenem Stahlgestell, vier Greifern, Antrieben, Kabine und Schneidkopf mit Rollenmeißeln
- **Startgerüst** bleibt oben am Schacht: Winde, Stromkabel zur Maschine, Rutsche aufs Förderband
- **Förderkübel:** wird unten gefüllt, fährt am Seil hoch und kippt oben aus (nur Darstellung, Fördermenge unverändert)

### 0.5.162 – Schwerlastband mit eigenem Stromkabel
- **Ein Anschluss reicht:** Ein Bodenverteiler in höchstens 5 m (unter Tage 30 m) an beliebiger Stelle versorgt das zusammenhängende Band 50 m weit in beide Richtungen (auch durch Sieb, Weichen und Teiler)
- Sichtbares Kabel am Bandrahmen, Anschlusskasten mit Bodenkabel an der Einspeisestelle

### 0.5.161 – Stromverbrauch Schwerlastband
- **Behoben:** Schwerlastbänder verbrauchten 12,5 statt 5 kW je 20 m

### 0.5.160 – Warnung: Schwerlastband ohne Strom
- Hat ein Schwerlastband keinen (oder zu wenig) Strom, erscheint eine Warnung mit Ton, Anzahl und Entfernung zum nächsten Stück – auch wenn das Band leer ist

### 0.5.159 – Neue Pumpe und neuer Lüfter, Hinweise beim Aufstellen
- **Wasserpumpe** (Kreiselpumpe auf Kufen) und **Grubenlüfter** (Axiallüfter, das Rad dreht sich bei Strom) neu
- **Aufzug und Kran:** beim Aufstellen Warnung, wenn unter Korb/Eimer Boden ist
- **Behoben:** Kran auf ebenem Boden aufgestellt und danach darunter gegraben – Ablassen ging erst nach einem Neuladen
- **Schaufelradbagger:** die Meldung „Puffer voll“ nennt jetzt ein Schwerlastband ohne Strom bzw. ein fehlendes Band

### 0.5.157 – Elektrokran mit 400 kg
- Der Elektrokran hat jetzt einen größeren Eimer mit 400 kg (Handkurbel bleibt bei 200 kg)

### 0.5.156 – Eimerzug als Kran, neu: Elektrokran
- **Eimerzug:** kein A-Gestell mehr, sondern ein Schwenkmast mit Handkurbel, der nur auf einer Seite steht; der Eimer hängt 1,7 m davor. Beim Bauen auf den Fuß zielen. Vorhandene Eimerzüge werden zum Schwenkmast
- **Neu: Elektrokran** (900 €, ⚡ 4 kW): Gitterausleger, Eimer 2,5 m vor dem Mast, für breite Gruben. E = fährt selbst hoch, Q = fährt selbst runter; ohne Strom bleibt er stehen

### 0.5.154 – Neuer Aufzug, neues Solarmodul, neue Geothermie
- **Aufzug:** gelber Förderturm mit zwei drehenden Seilscheiben, Seilwinde hinter dem Turm (mit Kollision); ein Band am Turm dockt nie mehr in die Winde, sondern seitlich
- **Solarmodul:** Gestell mit zwei blauen Modulen und Wechselrichter
- **Geothermie:** Maschinenhalle mit Lüftern, zwei Bohrlochköpfen und Wärmetauscher
- Alle drei brauchen deutlich weniger Zeichenaufrufe als vorher

### 0.5.152 – Kabel-Regeln und Bagger-Feinschliff
- **Masten:** Querträger drehen sich mit der Leitung, bei Abzweigen gibt es einen zweiten darunter; jedes Kabel endet auf einem Isolator
- **5-m-Regel:** Bodenkabel reichen über Tage 5 m (unter Tage 30 m). Für weitere Strecken Strommasten bauen (keine automatischen Hilfsmasten mehr)
- **Bodenverteiler am Mast:** beim Bauen auf einen Mast zielen; wird der Mast abgebaut, kommt der Verteiler ins Lager zurück
- **Schaufelradbagger:** braucht einen Strommast in 30 m; das Luftkabel bleibt auch auf der Rampe an der Mastspitze; der Abwurfausleger hebt und senkt sich über dem Grubenband
- **Windräder:** neue brauchen 7 m Abstand (vorhandene bleiben); Leitungen machen einen Bogen um die Türme

### 0.5.151 – Strom neu: Modelle und Kabel
- **Neue Modelle:** Windrad (Rohrturm), Akku-Speicher, Verteiler und Generator
- **Bodenverteiler:** der bisherige Verteiler; Geräte und Maschinen hängen mit Bodenkabeln daran
- **Strommast (neu, 120 €):** Holzmast mit Freileitung, man läuft darunter durch
- **Kabel:** automatisch verlegt; darunter kann man nicht graben
- **Schaufelradbagger:** Kabel kommt durch die Luft von einem Mast am Feldrand; Bodenkabel laufen um das Baggerfeld herum

### 0.5.150 – Silo über Gleisen meldet nur noch „voll“
- **Störungen:** steht ein Silo über Gleisen, ist es keine Störung mehr, dass gerade keine Lore darunter steht. Gemeldet wird erst, wenn das Silo voll ist

### 0.5.149 – Nichts schwebt mehr
- **Schaufelradbagger:** gräbt er den Boden unter einer Leiter, Stütze, Grubenlampe oder einem Baustrahler weg, kommt das Teil sofort ins Inventar (vorher wurde nur zu Beginn einer Scheibe geprüft, es blieb in der Luft hängen)

### 0.5.148 – Vergessene Leiter hält den Bagger nicht mehr auf
- **Schaufelradbagger:** Leitern, Stützen, Grubenlampen und Baustrahler im Feld räumt er selbst ins Inventar (vorher blieb er davor stehen)
- **Hinweis:** solange eine Abbaumaschine steht, bleibt oben eine rote Zeile mit dem Grund stehen, bei „Gebautes im Feld“ mit Entfernung und Tiefe

### 0.5.147 – Meldung, wenn der Bagger steht
- **Meldung:** bleibt ein eingeschalteter Schaufelradbagger, Bagger oder Tunnelbagger stehen, erscheint oben 8 Sekunden lang der Grund (z. B. „Gebautes im Feld (Leiter)“). Einmal je Stillstand, derselbe Grund höchstens alle 3 Minuten
- **Markierung:** Loren und Lok bekommen beim Anvisieren keine gelben Winkel mehr

### 0.5.146 – Die Bahn neu gebaut
- **Lore:** genietete Mulde auf Rahmen mit Radsätzen, Kupplungen und Puffern; die Räder drehen sich beim Fahren
- **Ladung:** sichtbare Brocken, je nach Material anders (Farbe, Größe, Glanz) und je nach Menge höher
- **Lok:** neue Akkulok mit Haube, Lüftungsschlitzen, Lampen, Fahrerstand und Dach; neigt sich wie die Loren an Steigungen
- **Gleise:** Schotterbett mit losen Steinen, Holzschwellen, Unterlegplatten, Schrauben, Schienenprofil und Laschen; kein Gras mehr im Schotter
- **Leistung:** weniger Zeichenaufrufe als vorher (alle Gleise eines 24-m-Feldes zusammengefasst, lose Steine nur in der Nähe), dafür deutlich mehr Dreiecke

### 0.5.145 – Ruhige Markierung, feinere Bleche am Schaufelradbagger
- **Anvisieren:** kleine Eckwinkel statt heller Umrisse um jedes Einzelteil; am Schaufelradbagger keine Markierung mehr. Spart Zeichenaufrufe, Warnstreifen werden nicht mehr als helle Fläche übermalt
- **Schaufelradbagger:** geformte Knotenbleche mit Schweißnaht und vier Schrauben statt glatter Vierecke, Zugleine mit Not-Halt-Schaltern am Abwurfausleger

### 0.5.144 – Schatten abschaltbar
- **Einstellungen (Hauptmenü und Pausenmenü):** neuer Schalter „Schatten“. Aus = Schatten werden gar nicht mehr berechnet, das spart Prozessor und Grafikchip. Wirkt sofort und bleibt gespeichert
- Fehlerbericht nennt, ob ohne Schatten gespielt wird

### 0.5.143 – Deutlich weniger Arbeit für den Grafikchip
- Julians Messung: 33 ms je Bild auf dem Grafikchip, davon rund 25 ms schon für das Gelände. Das Bild bleibt gleich, gerechnet wird weniger:
- **Boden und Maschinen:** Texturen werden nur noch dort gelesen, wo sie zu sehen sind (Boden vorher bis zu 42 Proben je Bildpunkt, auf flacher Wiese jetzt rund 7)
- **Lampen:** Ausgeschaltete Lampen werden übersprungen, tagsüber waren das sechs für jeden Bildpunkt
- **Himmel:** Der berechnete Himmel wird nicht mehr gezeichnet, solange das Himmelsfoto ihn ganz verdeckt
- **Reihenfolge:** Boden wird nach den Bauten gezeichnet, verdeckter Boden kostet nichts mehr
- **Leistungstest:** neue Messung „ohne Bildeffekte“

### 0.5.142 – Runde Kurven, Silo mit Schieber und Leiter, Springen auf dem Bagger
- **Förderbänder:** Kurven sind echte Bögen statt Ecken – Gurt, Träger, Material und Steine laufen rund, auch bei Steigung und beim Schwerlastband. Sehr kurze oder sehr spitze Ecken und Steilbänder behalten die bisherige Ecke
- **Silo:** Füllstand in kg mit Inhalt; Schieber auf/zu mit E (zu = nur sammeln), geht auch, wenn Loren darunter stehen
- **Silo:** Leiter begehbar, oben steht man auf dem Rost und sieht hinein; wer mit Schwung über die Leiterkante geht, klettert hinunter statt zu fallen
- **Schaufelradbagger:** Springen an Bord möglich; „Gebautes im Feld“ nennt jetzt, was im Weg steht
- **Leistungstest/F9:** zeigt zusätzlich Rechenzeit von Prozessor und Grafikchip je Bild
- Behoben: Warnung „empty array“ beim Silo

### 0.5.141 – Silo und Trichter von oben, Loren unter dem Silo, neue Maschinen, Rauch
- **Silo** auf vier Stützen: wird von oben befüllt (Band oder Becherwerk) und schüttet unten mittig in Loren oder auf ein Band. Er rastet über Gleisen und Bändern ein, darunter kann man durchfahren und durchlaufen
- **Trichter** tiefer und höher: Bänder enden sichtbar über der Öffnung, nicht mehr an der Seite
- **Becherwerk** neben einem Silo: Höhe und Richtung stellen sich beim Zielen auf den Silo von selbst ein
- **Sortierer, Teiler, Zusammenführer und die drei Öfen** im Bagger-Look mit bewegten Teilen; Pfeil am Teiler zeigt die Richtung
- **Öfen** glühen und rauchen nur, wenn wirklich geschmolzen wird (Erz da und Strom an)
- Schon gebaute Trichter und Silos behalten ihre bisherige Form und ihre Anschlüsse

### 0.5.140 – Leistung: weniger Zeichenaufrufe, ehrlicherer Leistungstest
- **Schatten:** jede Schattenstufe zeichnet nur noch, was in ihr sichtbar sein kann; kleine Deko wirft in der Ferne keinen Schatten mehr
- **Windräder** brauchen statt 8 nur noch 5 Zeichenaufrufe je Stück (und ebenso weniger für Schatten)
- **Schärferes Bild:** hat das Spiel die Auflösung gesenkt, probiert es jetzt regelmäßig wieder eine schärfere Stufe und behält sie, wenn es dadurch nicht langsamer wird
- **Leistungstest repariert:** „ohne deine Bauten“ blendete die Bauten nach einer halben Sekunde wieder ein, „ohne Schatten“ löste einen Shader-Neubau aus, und die Auflösung änderte sich während der Messung

### 0.5.139 – Auf den Schaufelradbagger steigen und mitfahren
- **Leiter** mit Rückenschutz hinten rechts an beiden Baggern: mit E hoch und wieder runter, auch während er gräbt
- **Mitfahren:** oben läufst du frei über die Stege, der Bagger nimmt dich beim Fahren und Drehen mit; die Geländer halten dich fest
- **SR 100:** neue Treppe und Plattform; von dort geht es über den Ausleger bis kurz vors Schaufelrad. Der Steg liegt jetzt rechts, vorher führte er durch die Kabine
- E oben öffnet überall das Bagger-Menü, an der Leiter steigst du ab. Bauen, Graben und Eimer gehen an Bord nicht
- Speicherst du an Bord, wachst du neben dem Bagger auf

### 0.5.138 – Schaufelradbagger: Ketten laufen, Fahrer in der Kabine
- **Ketten, Antriebsräder und Laufrollen drehen sich** beim Fahren passend zum Weg, vorwärts wie rückwärts
- **Baggerfahrer** mit Helm, Warnkleidung und Stiefeln sitzt in der Kabine, bedient die Steuerhebel und schaut ab und zu zur Seite

### 0.5.137 – Trichter, Sieb und Brecher im Bagger-Look
- **Trichter:** breite eckige Öffnung mit Schutzgitter und Spritzblechen, rotes Handrad am Schieber; das Material steigt sichtbar an, eine Anzeige am Pfosten zeigt den Füllstand
- **Sieb:** rüttelnder Siebkasten auf Federn mit zwei Motoren, eigene Rutsche für das grobe Material
- **Brecher:** gleiche Grundform, dazu ein großes rotes Schwungrad, das sich beim Arbeiten dreht, Riemenantrieb und Gummivorhang am Einlauf
- Anschlüsse, Preise und Leistung unverändert; schon gebaute Maschinen bekommen den neuen Look automatisch

### 0.5.136 – Schaufelradbagger: Geräusche, Staub und Nachtlicht
- **Geräusche:** Hupe vor dem Anlaufen, brummende Antriebe, das Schaufelrad beißt hörbar Schaufel für Schaufel in den Boden, Bänder klappern, Raupen mahlen beim Fahren. Je weiter weg, desto leiser und dumpfer, mit Richtung links/rechts. Der SR 100 klingt tiefer als der SR 45. Alles im Browser erzeugt, keine Tondateien
- **Staub und Krümel** am Schaufelrad und dort, wo das Material aufs Band fällt, in der Farbe des Bodens
- **Nachtlicht:** Scheinwerfer am Ausleger und an der Kabine beleuchten die Abbaustelle, Lampen in der Grube und am Schaltkasten, gelbes Blinklicht auf der Kabine, solange der Bagger läuft
- **Zwei neue Erfolge** für den Tagebau, einer davon versteckt

### 0.5.135 – Neues Becherwerk im Look des Förderturms
- **Becherwerk** komplett neu: offener gelber Gitterturm statt geschlossener Kasten. Innen fahren Stahlbecher an einem dunklen Gurt gefüllt nach oben und leer wieder nach unten – nur wenn wirklich Material läuft
- **Fuß** mit Trichter, Wartungstür, Schaltkasten und Warnstreifen; **Kopf** mit runder Haube, Motor mit Getriebe, Warnleuchte und Rutsche aufs nächste Band
- Becher, Trichter und Rutsche zeigen das Material, das gerade gefördert wird
- Maße am Boden, Anschlüsse, Preis, Strom und 22 kg/s sind unverändert; der Kopf ragt jetzt ca. 1,7 m über das obere Ende (vorher ca. 0,5 m)
- Schon gebaute Becherwerke bekommen den neuen Look automatisch

### 0.5.134 – Neue Förderbänder im Bagger-Look
- **Band, Schwerlastband und Steilband** komplett neu gestaltet wie das Band des Schaufelradbaggers: dunkle Mulde, kräftige gelbe Träger, Tragrollen-Sätze, Endtrommeln mit Lagern, verschraubte dunkle Stützen. Schwerlastband mit schwarz-gelben Warnstreifen, Steilband mit hohen Wänden und Mitnehmern
- **Kurven:** innen auf Gehrung, außen ein rundes Eckstück; das Material läuft mit um die Ecke
- **Motor** mit Getriebe sitzt automatisch am freien Ende jeder Bandstrecke
- **Material:** Haufen in der Mulde, viele Brocken fahren mit (nur in deiner Nähe)
- **Bauvorschau:** durchgehend klar grün oder rot statt weiß überstrahlt (gilt für alle Bauteile)
- Maße, Anschlüsse, Preise und kg/s sind unverändert; schon gebaute Bänder bekommen den neuen Look automatisch

### 0.5.133 – Feststecken behoben
- In engen, selbst gegrabenen Löchern konnte die Spielfigur so in der Wand klemmen, dass sich nichts mehr bewegte (auch nach dem Neuladen). Jetzt befreit dich das Spiel nach knapp einer Sekunde Laufen automatisch an die nächste freie Stelle
- Fehlerbericht (F9): neue Zeile „Bewegung“ (freie Richtungen, Wandkontakt, nächste Leiter)
- Test `feststecken.test.mjs` (400 zufällige Löcher)

### 0.5.132 – Weg aus der Baggergrube
- **Aufzug am Grubenband:** unten in der Grube neben dem Band E drücken, und du fährst nach oben; im Menü des Baggers (Schaltkasten) geht es auch wieder hinunter
- **Startpunkt:** liegt der Platz vor dem Haus in einer Baggergrube, setzt dich das Spiel (Neustart, „Zurück zum Haus“, Ohnmacht) auf den nächsten festen Boden statt in die Grube
- Wer schon in einem Hindernis steht (Pfosten, Generator …), kann immer wieder herauslaufen

### 0.5.131 – Testmodus
- Testmodus (`?dev`): F8 gibt jetzt 1.000.000 € statt 1.000 €

### 0.5.130 – Schaufelradbagger SR 45 und SR 100
- **Zwei Schaufelradbagger** wie im Kohletagebau (Laden → Bauteile): **SR 45** (90.000 €, Feld 14 × 18 m, 45 kg/s, 35 kW) und **SR 100** mit Seilmast (250.000 €, Feld 20 × 26 m, 100 kg/s, 60 kW, ab der ersten Grundstückserweiterung)
- Sie tragen ihr Feld Scheibe für Scheibe ab (1,6 bzw. 2,2 m), fahren über eine Rampe immer tiefer und hören am Kalkstein (ca. 150 m) auf. Rad, Ausleger, Raupen und Bänder bewegen sich passend zum Graben, das Material ist auf allen Bändern zu sehen
- **Grubenband:** wächst mit in die Tiefe (80 € je Meter), schafft immer die volle Menge des Baggers und gibt am Grubenrand ab – dort ein eigenes Band anschließen
- Aufstellen: Das ganze Feld wird als Rahmen gezeigt (R dreht), gesperrt bei breiten alten Gruben, Gebautem im Feld oder Grundstücksgrenze. Bedienen mit E an der Maschine oder am Schaltkasten oben. Abgebaut merkt sich das Spiel die Grube: neu aufgestellt macht der Bagger dort weiter
- Laden: Bauteile können jetzt eine Voraussetzung haben („Noch gesperrt“)
- Leistung: Boden hinter dem Bagger wird auf mehrere Bilder verteilt neu aufgebaut; Feinteile (Schrauben, Geländer) ab 42 m ausgeblendet
- Tests: `schaufelrad.test.mjs`, `smoke_srad.py`

### 0.5.129 – Bauen: Baumodus-Fadenkreuz, sichtbare Vorschau, Andock-Ring
- **Fadenkreuz im Baumodus:** statt des Punkts ein Rahmen. 🟩 grün = hier kannst du bauen, 🟥 rot = geht nicht (Grund steht unten in der Leiste), grau gestrichelt = kein Ziel anvisiert, 🟦 cyan (größer) = dockt an.
- **Vorschau immer sichtbar:** das Bauteil wird über der Welt gezeichnet (auch wenn es halb im Boden steckt oder hinter etwas liegt), leuchtet heller und pulsiert leicht. Zusätzlich ein Ring auf dem Boden am Zielpunkt (grün/rot/grau).
- **Reichweite der Vorschau:** im Baumodus wird bis 12 m weit gezielt statt 5 m, die Vorschau verschwindet nicht mehr so schnell (zu weit weg = rot).
- **Andockpunkte:** rastet ein Trichter, ein Förderband oder ein Gleis an einem Anschluss ein, pulsiert ein cyanfarbener Ring genau dort.

### 0.5.128 – Wertfunde und Fundstücke-Anzeige
- **Fix:** Die Fundstücke-Liste war verrutscht (Text Zeichen für Zeichen umgebrochen). Jetzt Karten wie bei den Erfolgen: Symbol links, Name und Beschreibung, Seltenheit/Tiefe/Anzahl, rechts Wert und „Verkaufen“.
- **Neu: Wertfunde** – Silber-/Goldmünzen, Silber-/Goldnuggets, großes Goldnugget, Platinnugget, Rohdiamant. Selten (eigener Wurf je abgebautem kg, ca. 1 pro 7.000 kg im passenden Tiefenbereich), aber das Geld kommt sofort (80 € bis 15.000 €). Sie landen nicht in der Sammlung, nur in einem Zähler in der Fundstücke-Seite („💰 Wertfunde“). Meldung mit 🪙-Klang. Wie bei den Fundstücken: Löffel selten, Bohrer/Bagger/TBM öfter.
- Test: `wertfunde.test.mjs` (13 Prüfungen).

### 0.5.127 – Menü aufgeräumt, Erfolge nach Stufen, Ton-Schalter
- **Pause-Menü:** Fortsetzen/Speichern groß oben, darunter ein Raster (Fundstücke, Erfolge, Zurück zum Haus, Neustart-Bonus), Fehlerbericht und Leistungstest klein darunter. Alles bricht bei schmalen Fenstern um statt nebeneinander zu scrollen.
- **Erfolge:** nach Stufen sortiert (🥉 Einsteiger, 🥈 Fortgeschritten, 🥇 Profi, 💎 Legende), leicht oben, schwer unten. Fortschrittsbalken, Kategorie-Symbole, erreichte Erfolge leuchten, Belohnung rechts.
- **Dropdowns:** dunkler Hintergrund, Schrift gut lesbar.
- **Einstellungen:** Soundeffekte und Musik einzeln ein-/ausschaltbar (Musik-Kanal ist vorbereitet, Musikstücke fehlen noch).
- Test: Reihenfolge/Stufen der Erfolge.

### 0.5.125 – Leistungstest: Schatten-Messung ohne Shader-Neubau
- **Fix:** „ohne Schatten“ stand auf „Hoch“ bei 1 FPS, weil das Abschalten der Sonnenschatten alle Shader neu kompiliert. Jetzt wird nur die Schattenwerfer-Liste geleert; die Messung zeigt die echten Schattenkosten.

### 0.5.123 – Leistung: Gras und Bäume günstiger
- **Gras:** kleinerer Ring um den Spieler und etwas weniger dicht (Hoch: ca. 46 % weniger Grasbüschel, Mittel: ca. 27 % weniger). Weiter weg trägt weiterhin die Gras-Textur des Bodens.
- **Bäume:** werden früher ausgeblendet (380 m statt 480 m), die einfache Krone ab 90 m statt 110 m.
- **Schatten:** Büsche und Steine werfen nur noch unter „Ultra“ Schatten (sonst kaum sichtbar), das spart Zeichenaufrufe.

### 0.5.122 – Leistungstest genauer
- **Fix:** Beim Umschalten der Schatten kompiliert der Rechner Shader neu; der Test hat das mitgemessen („ohne Schatten“ war dadurch zu langsam). Die Phasen mit Schatten-Wechsel haben jetzt 2,5 s Aufwärmzeit.

### 0.5.121 – Boden-Shader nicht mehr voreilig abschalten
- **Fix:** Der Boden fiel nach 10–12 s auf einfache Vertexfarben zurück, wenn der Shader auf schwachen Grafikkarten nur langsam kompilierte (Fehlerbericht: „Triplanar terrain shader not ready“). Jetzt wird 4× im Abstand von 15 s nachgeprüft, bevor aufgegeben wird.

### 0.5.120 – Testrunde, Controller- und Handy-Fixes
- **Fix Controller:** Ein leicht driftender Stick (Controller liegt still, Stick meldet minimal Ausschlag) hat Tastatur-Spieler ungewollt in den Controller-Modus geschaltet (Pad-Beschriftungen, Maus-Sperre). Jetzt zählen nur echte Tastendrücke oder deutlicher Stick-Ausschlag.
- **Fix Handy:** Hauptmenü und Einstellungen scrollen auf kleinen Bildschirmen, nichts wird mehr abgeschnitten (lange Beschriftungen umbrechen, Regler/Auswahlfelder passen in die Box).
- **Tests:** Zufalls-Spieltest (`affentest`, 6.000 zufällige Aktionen, mehrere Seeds), Menü-Ablauf-Smoketest (`smoke_flow`), Stick-Drift-Tests im Controller-Test.

### 0.5.119 – Fundstücke
- **25 Fundstücke** in allen Tiefenregionen (Tonscherbe, Ammonit, Trilobit, Grubenlampe, Kristalldruse, Meteorit …) mit Seltenheit (gewöhnlich bis legendär), Text und Verkaufswert; dazu ein paar Überraschungen (alter Lederfußball, Quietsche-Ente, Stein mit der 42, vergrabener Knochen)
- **Chance hängt an der abgebauten Masse**, nicht am einzelnen Stich: Löffel finden selten, Schaufel/Spaten öfter, Bagger und Tunnelbohrer am häufigsten (Grundrate 1 Fund pro ca. 2 t im passenden Tiefenbereich; neue Stücke werden bevorzugt; sind alle gefunden, sinkt die Rate)
- Meldung mit Seltenheit und Klang; Maschinen-Funde werden mit „Bagger“ bzw. „TBM“ markiert
- Menü → 🏺 Fundstücke: Sammlung mit Silhouetten (Tiefe und Seltenheit sind schon sichtbar), Texte, **Verkaufen** einzeln, „Doppelte verkaufen“ (behält je eines), „Alle verkaufen“; die Sammlung merkt sich auch verkaufte Stücke
- Sammlung bleibt nach dem Neustart-Bonus erhalten; neue Erfolge „Etwas gefunden!“, „Hobbyarchäologe“, „Museumsreif“
- Neuer Test tests/sim/fundstuecke.test.mjs (20 Prüfungen)

### 0.5.118 – Controller einstellbar
- Einstellungen → Controller: eigener Regler **Stick-Empfindlichkeit** und **Totzone** (gegen Stick-Drift)
- **Eigene Tastenbelegung für den Controller:** Aktion anklicken, Taste am Controller drücken; belegte Tasten werden getauscht; Back/Start brechen ab; „Controller zurücksetzen“
- Fest bleiben Sticks, Start (Pause), Back (Übersicht) und Back + Steuerkreuz
- Hinweise im Spiel zeigen die neu belegte Taste
- Tests erweitert (controller.test.mjs 42 Prüfungen, smoke_pad.py)

### 0.5.117 – Controller
- **Controller-Unterstützung** (Xbox, PlayStation, Switch Pro; wird automatisch erkannt, Meldung beim Anstecken)
- Spielen: linker Stick gehen (analog), rechter Stick umsehen, RT graben/benutzen, LT zweite Aktion, A springen, B ducken, X benutzen, Y Behälter, LB/RB Werkzeug, L3 Sprint, R3 Karte, Steuerkreuz Lampe/aufheben/Bauen/drehen, Back Übersicht, Back + Steuerkreuz Geologe/Handbuch/Verschieben/Ansicht, Start Pause
- Menüs: Steuerkreuz/Stick bewegen den Fokus, A bestätigt, B zurück, im Laden wechseln LB/RB den Reiter; Spiel startet auch ohne Mausklick
- Hinweise im Spiel zeigen Controller-Tasten, solange der Controller zuletzt benutzt wurde; Tastatur und Maus funktionieren weiter parallel
- Belegung steht in den Einstellungen; neue Tests controller.test.mjs und smoke_pad.py (gefälschtes Gamepad)

### 0.5.116 – Spielwelt hinter dem Hauptmenü
- Hinter dem Hauptmenü läuft die **echte Spielwelt** deines letzten Spielstands, die Kamera kreist langsam über dem Grundstück
- Die Welt lädt im Hintergrund, das Menü ist sofort da; „Weiterspielen“ nutzt die schon geladene Welt (kein zweites Laden)
- Neue Einstellung „Hauptmenü: Spielwelt im Hintergrund“ zum Abschalten (spart Leistung); ohne Spielstand bleibt es dunkel
- Menü-Hintergrund leicht abgedunkelt, links heller

### 0.5.115 – Neues Hauptmenü
- Startbildschirm mit **Weiterspielen, Neues Spiel (mit Minenname), Spielstände, Erfolge, Einstellungen, Credits & Lizenzen, Beenden**; Sprache wählbar
- **Einstellungen und Erfolge schon vor dem Spielstart** (Erfolge vom zuletzt gespielten Platz); Einstellungsformular wird vom Pausenmenü mitbenutzt
- Spielstände (Laden/Export/Import/Löschen) auf eigener Unterseite
- „Beenden“ schließt den Tab, soweit der Browser es erlaubt (für die spätere Desktop-Version vorbereitet)
- Neuer Browser-Test smoke_mainmenu.py

### 0.5.114 – Erfolge
- **27 Erfolge** (7 davon versteckt, zeigen erst nach dem Erreichen Name und Text): Graben, Tiefe, Geld, Förderband, Strom, Barren, Bagger, Neustart u. a.
- Belohnung: kleiner Geldbetrag, bei wenigen großen Erfolgen zusätzlich 1–2 Kernsplitter
- Meldung beim Freischalten; Liste im Pausenmenü („🏆 Erfolge“)
- Erfolge bleiben nach dem Neustart-Bonus erhalten, alte Spielstände funktionieren (bereits Erreichtes wird beim ersten Prüfen gutgeschrieben)
- Neuer Test tests/sim/erfolge.test.mjs

### 0.5.113 – Erde auch auf Löffel, Kinderschaufel und in den Händen
- **Löffel, Kinderschaufel, bloße Hände:** Auch hier liegt nach dem Schöpfen Erde in der Farbe des Bodens auf dem Werkzeug bzw. in der rechten Hand. Die Hand wird mit der Ladung ins Bild gehoben und kippt sie dann aus; Krümel rieseln dabei wie bei den Schaufeln in den Behälter
- Spitzhacke, Presslufthammer und Bohrer schaufeln nichts auf und zeigen weiter nur die Krümel beim Schlag
- Kleinigkeit behoben: Beim Wechsel von einer Schaufel auf die bloßen Hände wurde noch kurz die alte Ladung angesprochen
- Tests: 2 Prüfungen mehr in `firstperson.test.mjs`

### 0.5.112 – Graben mit Gefühl: Erde auf dem Spaten, Auskippen, Rieseln
- **Spaten/Schaufel/Gartenschaufel:** Nach dem Stich liegt ein Haufen Erde in der Farbe des Bodens auf dem Blatt (Größe nach gegrabener Menge). Der Spaten wird waagerecht angehoben, sodass man die Ladung sieht, und dann nach vorn gekippt
- **Auskippen:** Beim Kippen rieseln Krümel in den Behälter bzw. die Schubkarre (Position des Behälters; sonst vor dir). Die Menge wird weiter sofort beim Stich gutgeschrieben – Bedienung und Spielablauf bleiben gleich
- **Rieseln:** Am Rand des frisch gegrabenen Lochs rieselt etwa 1,4 s lang Erde nach (kleine, leichte Partikel, wenige Hundert Stück insgesamt)
- Tests: `firstperson.test.mjs` um 5 Prüfungen erweitert (Ladung auf dem Blatt, Kippbewegung, Rückkehr in die Ruhehaltung)

### 0.5.111 – Tunnelbagger
- **Tunnelbagger** (Laden → Bauen → Sonstiges, 60.000 €): gräbt selbstständig einen waagerechten oder geneigten Stollen (0,2 m/s, bis 200 m). Aufstellen, mit E einstellen: **Länge** (5-/10-m-Schritte), **Neigung** (waagerecht, abwärts 10°/20°, aufwärts 10°), **Richtung** (15°-Schritte), **Förderband dahinter legen ja/nein** (30 €/m), **Holzstützen setzen ja/nein** (6 €, alle 5 m neben dem Stollen) – mit Kostenschätzung. Band/Stützen aus dem eigenen Lager werden zuerst genommen, sonst wird bezahlt
- Braucht 30 kW am Startpunkt (Generator/Netz bis 30 m). Die Ausbeute läuft hinten auf sein Band (auch auf ein selbst gelegtes) oder bleibt im Puffer (600 kg) – ist der voll, wartet er. Stoppt bei fehlendem Strom, fehlendem Geld oder wenn Gebautes im Weg steht; meldet Probleme in der Übersicht
- Die Grabung zählt wie normales Graben (Statistik, Fundliste, Speicherstand) und erhöht das Einsturzrisiko ab 35 m Tiefe – ohne Stützen kann die Decke kommen
- Tests: neue `bagger.test.mjs` (21 Prüfungen)

### 0.5.110 – Schmelzöfen, Lager, Solarmodul, Überlauf-Teiler, Durchsatzanzeige
- **Schmelzöfen (Klein/Mittel/Groß):** Erz kommt per Band hinein und wird in Ladungen geschmolzen (Klein: Speicher 1.000 kg, Ladung 100 kg, 2 Min, 4 kW, 3.000 €; Mittel: 2.500 kg / 250 kg / 2,5 Min / 10 kW, 20.000 €; Groß: 6.000 kg / 600 kg / 3 Min / 25 kW, 120.000 €). Aus 100 kg Erz werden 80 kg Barren – die sind pro kg doppelt so viel wert wie das Erz. Ohne Strom schmilzt nichts; der Ofen nimmt nur Erz an. Neue Barren-Materialien: Eisen, Kupfer, Zinn, Blei, Zink, Nickel, Silber, Gold, Platin
- **Lager (Silo):** Puffer im Band (5.000 kg), nimmt Material an und gibt es gleichmäßig weiter
- **Solarmodul:** 8 kW, nur tagsüber (Sonnenstand), nur an der Oberfläche
- **Teiler: neuer Modus „Überlauf“** – geradeaus, und nur wenn es dort staut, geht es zur Seite
- **Durchsatzanzeige:** Beim Anvisieren von Band, Zusammenführer, Teiler, Lager und Ofen steht dort kg/s und Füllstand
- Tests: neue `paket110.test.mjs` (20 Prüfungen)

### 0.5.109 – Werkzeug-Upgrades, Zusammenführer + Teiler, Elektro-Antrieb für Aufzüge
- **Werkzeug-Upgrades:** Im Laden (Reiter Werkzeuge → „Zu kaufen“) kann jedes besessene Werkzeug in 3 Stufen verbessert werden: je Stufe **+10 % Abbaumenge** und **−5 % Pause** zwischen den Schlägen. Preis: 40 % des Werkzeugpreises, jede Stufe ×1,6 (Spaten z. B. 96 / 154 / 246 €). Befehl `buyToolUp`, Stand `toolUp` (alte Spielstände laufen unverändert). Fähigkeiten hatten schon 3–10 Stufen und bleiben so
- **Zusammenführer (150 €, Gruppe Förderung):** mehrere Förderbänder enden von jeder Seite über dem runden Mund, vorne geht ein Band ab. Kein Strom, bis 60 kg/s (bremst das Schwerlastband nicht), 100 kg Puffer
- **Teiler (150 €, Gruppe Förderung):** aus einem Band zwei – Eingang hinten, Ausgänge geradeaus und rechts. Mit E einstellbar: **50/50** abwechselnd (ist ein Ausgang voll oder fehlt er, geht alles auf den anderen), **nur geradeaus**, **nur zur Seite**, **nach Material** (abgehakte Materialien gehen zur Seite). Kein Strom, bis 60 kg/s
- **Aufzug: Elektro-Dauerantrieb** (Ausrüstung, 40.000 €, braucht die Elektrowinde): mit Strom (8 kW, nur beim Fahren/Beladen) **+50 % Tempo, +50 % Ladung pro Fahrt**, Start schon nach 2 s Pause statt 6 s. Ohne Strom fahren die Aufzüge wie vorher
- Tests: `werkzeugup` (8), `teiler` (8), `aufzugstrom` (7); `smoke_shop` prüft Upgrade-Karte und neue Bauteile
- Nicht gemacht: niedrigeres Bandgestell (die Bandhöhe hängt an allen Maschinen – erst Bild zeigen)

### 0.5.108 – Neuer Laden (nach Julians Entwurf)
- **5 Reiter über die volle Breite** (56 px hoch): Werkzeuge, Behälter, Bauteile, **Ausrüstung** (neu – Aufzug-Antriebe, Bandmotoren, zweiter Förderkorb, Grundstück, Kühlweste, Stirnlampe; vorher alles unter „Werkzeuge“), Fähigkeiten. Tasten **1–5** springen direkt hin.
- Abschnitte **„Zu kaufen“** (Kartenraster mit kurzer Effekt-Zeile wie „60 kg/s · ⚡ 5 kW je 20 m“, Preis rot und „Zu wenig Geld“, wenn es nicht reicht), **„Noch gesperrt“** (Schloss + „Benötigt: …“ – zeigt jetzt alle späteren Stufen) und **„Im Besitz“** (kompakte Schildchen; Werkzeuge dort ausrüsten).
- Ausgewählte Karte orange umrandet, darunter der ausführliche Text. **Maus wie bisher**; zusätzlich **Pfeiltasten wählen, Enter kauft**, E/Esc schließen; Tastenleiste unten. Gelb-schwarzer Warnstreifen, großer Kontostand. Am Handy eine Spalte.
- Veralteter Satz „Fahrzeuge und Förderbänder folgen später“ entfernt.
- Neue Tests: shop (tests/sim), smoke_shop (Browser: Reiter, Maus, Tasten, Pfeile + Enter); smoke/smoke2 auf den neuen Laden umgestellt.

### 0.5.107 – 10-Punkte-Paket (Julians Entscheidungen vom 13.12.)
- **Trichter-Schieber:** E am Trichter (mit leeren Händen) schließt/öffnet den Ausgang – geschlossen sammelt er nur. Neue Trichter starten offen. Füllstand und „offen/zu“ beim Anvisieren; **Meldung, wenn ein Trichter voll ist** (einmal, erst nach Leeren auf 80 % wieder). Die Betriebsübersicht meldet einen geschlossenen Trichter nicht als „kein Ausgang“.
- **Trichter-Gestell bis zum Boden:** schwebende Trichter (z. B. am Bandende) bekommen Beine bis zum Boden – auch in alten Spielständen beim Laden; ab ca. 1 m mit Querstreben, Diagonalen und Fußplatten.
- **Gleis-Ziel rastet an Gleisenden ein (Magnet):** Zielt man beim Bauen in die Nähe eines freien Gleisendes, endet die neue Strecke genau dort, auf gleicher Höhe und gerade einlaufend (Bogen – Gerade – Bogen), „⚓ dockt an Gleis“.
- **Sieb und Sortieranlage neu** im Stil des Brechers: Sieb mit orangem Kasten auf Federn, schrägem Siebdeck, Rüttelmotor, Aufgabekasten und Rutschen; Sortierer mit Bandgestell, oranger Scanner-Haube mit Fenster und Lichtleiste, Düsenbalken, Schaltschrank und Seitenrutschen.
- **Einstürze überarbeitet und wieder an** (abschaltbar im Menü): nur ab **35 m Tiefe** und nur in Stollen, **8 s Vorwarnung** (Knistern alle 1,6 s, rieselnder Staub, leichtes Wackeln), danach wird der Gang teilweise verschüttet. **Niemand wird verschüttet** (steht der Spieler drunter, hält die Decke, bis er weg ist), **Gebautes bleibt heil** (kein Geröll auf Bänder, Gleise, Maschinen). Kein Schaden mehr. Holzstützen sichern ca. 3 m, hartes Gestein hält länger. **Decke anschauen** zeigt stabil / brüchig / gefährlich / gesichert und die Gesteinshärte.
- **Schwerlastband** (neu, 90 €/m, Gruppe Förderung): breiter, gelber Rahmen mit Seitenblechen, **60 kg/s** (×Bandmotor), braucht Strom (5 kW je 20 m) – ohne Strom steht es still, nichts geht verloren. Gebaut wie das Förderband.
- **Aufzug: Zweiter Förderkorb** (4.000 €, Ausrüstung): zwei Körbe im Wechsel – einer entlädt oben, der andere wird unten beladen, sie tauschen bei jeder Fahrt (Dauerbetrieb). Nur im Automatikbetrieb, nicht beim Mitfahren. Im Test ca. 75 % mehr Förderung.
- **Förderbänder neu gebaut:** Beine an jedem Stützpunkt (ca. alle 2 m) bis zum echten Boden, mit Streben ab 1,2 m – keine Beine ins Leere, und nach dem Graben wächst jedes Bein einzeln nach. Knicke mit einer runden Bandfläche genau in Bandbreite (keine überstehende Trommel mehr), Abschnitte überlappen leicht (keine Spalten/Stufen). **Durchgehendes Materialbett** statt vieler Einzelhaufen (wächst mit der Beladung, weniger Zeichenaufrufe), zwei mitlaufende Brocken zeigen die Bewegung.
- **Licht (Look-Schritt E):** sichtbarer **Foto-Himmel mit echten Wolken** am Tag (dasselbe CC0-Foto wie das Umgebungslicht, Horizont in Dunst überblendet, so gedreht, dass seine Sonne bei unserer Sonne steht), in der Dämmerung blendet er in den bisherigen Himmel über. **Kräftigere Sonnenschatten** (etwas weniger Himmelslicht, Sonne heller). Auf „Hoch“ jetzt **Umgebungsverdeckung (SSAO)** und 3 Schattenstufen; „Mittel“/„Niedrig“ unverändert.
- Neue Tests: paket1, einsturz, paket4, paket5 (cave angepasst auf 40 m Tiefe).

### 0.5.106 – Förderbänder besser erkennbar (Look-Schritt C)
- **Gurt mittelgrau** statt fast schwarz (verstaubt durch die Abnutzung aus 0.5.103).
- **Verzinkter Stahl** (hellgrau) für Rahmen, Beine, Gestelle, Wandhalter und Gelenktrommeln – das Band hebt sich vom Rahmen und vom Boden ab.
- **Tragrollen etwa jeden Meter**: Die Seitenschienen sitzen jetzt tiefer (wie bei echten Förderbändern), dadurch sieht man die Rollen zwischen Schiene und Gurt. Darunter läuft das **Untertrum** (zurücklaufender Gurt) zurück. Endtrommeln runder.
- Keine zusätzlichen Zeichenaufrufe (Bandteile werden weiter pro Material zusammengefasst; Testszene 415 → 415). Maße, Anschlüsse und Kollision unverändert.
- Test `look` erweitert.

### 0.5.105 – Arbeitshandschuhe statt nackter Hände (Look-Schritt D)
- **Ich-Perspektive:** Die „Würstchen“-Hände (gestreckte Kugeln) sind ersetzt durch **Leder-Arbeitshandschuhe**: Handrücken mit Naht, abgerundete Knöchelreihe, vier eingerollte Finger mit je zwei Gliedern, Daumen innen, grauer **Strickbund mit orangem Streifen**. Neu: `src/render/glove.js` (Form als testbare Teileliste).
- Der Handschuh **dreht sich mit dem Unterarm** (zeigt entlang des Arms statt starr nach vorne).
- **Lange Ärmel bis zum Handgelenk** statt nackter Unterarme – auch an der Spielfigur (Schulterkamera, Schubkarre); die Hände der Figur tragen ebenfalls Handschuhe.
- Neuer Test `glove` (Teile, Spiegelung, Größe, Daumen innen, keine nackte Haut mehr).

### 0.5.104 – Fix: Lampen beleuchten wieder den Boden (auch das Gras)
- **Fehler aus 0.5.103:** Seit dort Gras auf dem Grundstück wächst, schienen Baustrahler und Grubenlampen am Boden kein Licht mehr zu machen (Julian). Ursache: Gras wurde nur von Sonne, Himmel und Stirnlampe beleuchtet – der Lichtkegel landete auf dem Boden unter einem dunklen Grasteppich.
- Gras nimmt jetzt das Licht beider Baustrahler-Lichter an (5 statt 3 Lichter) und das Licht der Grubenlampen (neues `LampLightPlugin` in terrain.js, dieselben 8 Lampen wie der Boden).
- **Baustrahler sieht eingeschaltet aus:** Die LEDs hinter der Scheibe leuchten (vorher blieb die Scheibe dunkel – war schon vor 0.5.103 so).
- Testmodus: `window.__dttc.terrain` für Prüfungen. Test `look` erweitert.

### 0.5.103 – Optik: Boden und abgenutztes Metall (Look-Schritt A + B)
- **Gras auch auf dem Grundstück:** Bisher wuchs dort absichtlich gar kein Gras – genau da, wo man fast immer steht. Jetzt wächst es überall außer auf gegrabenen Stellen, Wegen und direkt an Gebäuden.
- **Dichteres, weiteres Gras** auf „Hoch“ (Radius 32 statt 28 m, ca. 1,35× so dicht) und „Ultra“ (40 m, ca. 1,6×). „Mittel“ und „Niedrig“ bleiben so leicht wie bisher. Kostet auf „Hoch“ etwas Bildrate (bewusst – gebaut für stärkere PCs).
- **Boden in der Nähe mit Feinstruktur:** Gras- und Erdtextur bekommen bis ca. 20 m eine zweite, feinere Lage – der Boden zu den Füßen wirkt nicht mehr glatt.
- **Wiese mit großen Farbflecken:** sattgrüne und trockene, gelbliche Bereiche statt einer gleichmäßigen Fläche.
- **Abgenutztes Metall an allen Maschinen** (neu: `src/render/wear.js`): Schmutz und Flecken, Regenschlieren an den Seiten, abgeplatzter Lack mit blankem Stahl darunter, Roststellen, Staub auf Oberseiten, feine Dellen, abgewetzte Kanten (nur aus der Nähe). Gilt für Brecher, Sieb, Sortierer, Generator & Co., Trichter, Aufzug, Becherwerk, Bänder (Gummi verstaubt), Gleise, Schwellen, Loren, Lok, Werkzeuge und Eimer. Die Texturen werden im Spiel berechnet (keine Dateien, keine Lizenzfragen). Auf „Niedrig“ abgeschaltet.
- Dunkler Stahl (Rahmen, Gestelle) etwas heller – die Bänder sind nicht mehr ganz so schwarz.
- Neuer Test `look` (Masken, Voreinstellungen, Shader-Code, Grafikstufe).

### 0.5.102 – Neuer Steinbrecher (Modell nach Konzeptbildern)
- Der Steinbrecher sieht jetzt aus wie auf Julians Vorlagen: orangefarbenes Gehäuse mit abgeschrägter Front auf einem Stahlgestell, eckiger Einfülltrichter hinten (Eingang), Motor oben, großes Speichenschwungrad rechts, Rutsche vorne (Ausgang). Etwa 1,0 × 1,9 m Grundfläche, 2 m hoch. Ein- und Ausgang und alle Werte bleiben gleich.
- Kollisionsradius des Brechers von 0,6 auf 0,85 m (er ist größer geworden).

### 0.5.101 – Schienen verschwinden nicht mehr, Trichter-Mund rund
- Fehler behoben: Nach dem Graben wurden Schienen (und andere Dinge) ohne festen Boden still ins Lager zurückgelegt, z. B. am Grubenrand oder über einem Tunnelbohrer-Loch. Jetzt bleibt alles stehen, auch ohne Boden. Entfernen geht nur noch von Hand. Bänder bekommen weiter automatisch längere Beine.
- Der Trichter-Mund ist jetzt wirklich rund (vorher war das Modell ein eckiger Kegel, nur die Annahme war rund).
- Neuer Test: tests/sim/nichtweg.test.mjs.
- **Trichter verschieben, Einrasten und Andocken an jeder Bandstelle – Schritte 2 und 3** (0.5.100). **Verschieben:** Trichter anvisieren und Taste **T** (frei belegbar, „Trichter verschieben“) – Geisterbild, Klick setzt ab, R dreht, Rechtsklick/Q bricht ab. Der Inhalt bleibt drin, es kostet nichts, geht auch aus dem normalen Spiel heraus (schaltet in den Baumodus). **Magnet** beim Aufstellen und Verschieben: Der Trichter rastet mit dem Ausgang auf Bandanfänge, Becherwerk-Füße und Maschinen-Eingänge ein, mit dem Mund unter freie Bandenden/Köpfe – und **mitten an jedem Band**: Er stellt sich seitlich neben das Band, dreht sich zu ihm und gibt direkt auf die Bandmitte ab (Anzeige „⚓ Andocken an …“). **Gestell:** Liegt das Band höher als der Boden, bekommt der Trichter automatisch ein Gestell bis zur Bandhöhe (bis 8 m, mit Streben); es braucht festen Boden, Graben darunter wird verweigert. Technisch: Trichter-Ausgang findet jetzt auch Bänder an beliebiger Stelle als Ziel (nicht das Band, das ihn selbst speist). Neue Tests in `trichter.test.mjs` (21 Prüfungen), `smoke_trichter.py`.
- **Trichter wird zum Sammelpunkt – Schritt 1: runder Mund** (0.5.99). Der Trichter hat jetzt oben einen Mund (Radius 1,25 m), in den von allen Seiten Förderbänder, Steilbänder, Becherwerk-Köpfe, TBM usw. liefern können – mehrere gleichzeitig. Ein Band oder Steilband, das du auf den Trichter zielst, dockt an (Band endet 0,8 m vor der Mitte über dem Mund). Der Ausgang vorne bleibt wie bisher. Liefern mehrere Zulieferer mehr, als der Trichter abgibt, teilen sie sich den Platz gerecht und stauen sich, nichts geht verloren (die Bearbeitungsreihenfolge im Logistik-Takt rotiert). Alte Trichter und Spielstände funktionieren weiter. Neuer Test `trichter.test.mjs` (9 Prüfungen). Als Nächstes: Verschieben-Modus mit Magnet (Schritt 2) und Andocken an jeder Stelle des Bandes (Schritt 3).
- **Becherwerk: Kopf frei wählbar** (0.5.98) – wie beim Steilband legst du jetzt Anfang und Ende fest: 1. Klick setzt den Fuß, 2. Klick auf das Ziel setzt das obere Ende (Schachtwand, Seitengang oder Oberfläche, 3–60 m). So kann ein Becherwerk auch auf einer Zwischenebene abgeben und mehrere lassen sich über Bänder hintereinanderschalten. Bezahlt wird die gewählte Höhe; Rechtsklick/Q bricht nach dem Fuß ab. Test `becher.test.mjs` auf 19 Prüfungen erweitert, `smoke_becher.py` prüft den zweiten Schritt.
- **Neu: Steilband** (80 € pro Meter, im Minenbedarf in 5-m-Paketen) – Förderband mit Querstegen für steile Strecken von 30° bis 80° (0.5.97). Gebaut wie das Förderband: Klick auf den Start (rastet an freien Bandenden/Ausgängen ein), zweiter Klick auf das Ende. **Das Ende ist frei wählbar** – auch auf einer Zwischenebene mitten im Schacht (Schachtwand anvisieren); dort beginnt das nächste Band, oder es dockt an einen Eingang an. Abwärts geht ebenfalls. Bezahlt wird die echte Länge, Abbau erstattet sie. Fördert 12 kg/s, ohne Strom, mit den normalen Bandmotoren. Es hängt an seinem Rahmen (kein Gestell, keine Kollision) und verschwindet beim Graben nie. Meldungen bei zu flach/zu steil/Erde im Weg. Neuer Test `steilband.test.mjs` (17 Prüfungen), `smoke_steil.py`.
- **Neu: Becherwerk** (40 € pro Meter, im Minenbedarf in 5-m-Paketen) – senkrechter Dauerförderer für tiefe Schächte (0.5.96): Fuß auf den Schachtboden zielen, die Höhe bis zur Geländeoberfläche ergibt sich von selbst (3–60 m, bezahlt wird jeder Meter, Abbau gibt die Meter zurück). Der Schacht muss ca. 1 × 1 m bis oben frei sein. Unten füttern: Band endet am Fuß, neben dem Fuß graben oder Behälter mit E einschütten. Oben entleert es sich automatisch auf das Band, das 1,15 m vor dem Schacht beginnt. 22 kg/s, 200 kg Puffer, braucht Strom (6 kW am Kopf). Unter dem Fuß kann nicht gegraben werden. Neuer Test `becher.test.mjs` (17 Prüfungen) und `smoke_becher.py`.
- **Neu: Eimerzug** (90 €) – günstige Handlösung, um Erde senkrecht nach oben zu holen: Holzbock mit Kurbel auf festen Boden setzen (alle vier Füße brauchen Boden), darunter einen Schacht graben (Seil bis 40 m). Der 200-kg-Eimer hängt am Seil; wer unten neben ihm gräbt, füllt ihn direkt, oder E schüttet Getragenes hinein. **E halten = hochkurbeln** (ca. 0,95 m/s, voll langsamer, kostet Ausdauer), **Q halten = ablassen** – von oben und von unten. Oben kippt **Q** den Eimer in Trichter, Band, Lore, Annahme oder einen Behälter (z. B. Schubkarre) neben dem Gerüst. Graben unter dem Gerüst ist erlaubt, unter einem Fuß wird verweigert; mit Last im Eimer lässt es sich nicht abbauen (Test `bucketlift`, Browser-Test `smoke_eimer`)
- **Fix: graue Löcher nach dem Laden.** Beim Laden eines Spielstands wurde das Gelände nur auf Höhe der ursprünglichen Oberfläche aufgebaut – tief gegrabene Bereiche (Grube, Schächte) blieben grau und leer, bis ein Schlag sie neu aufbaute. Jetzt werden beim Laden auch alle gegrabenen Bereiche aufgebaut (`dugChunks()` in `voxel.js`, Test `tests/sim/loadmesh.test.mjs`)
- **Ich-Perspektive: Hände weiter vorne** – Hände, Werkzeug, Eimer und Leiter-Griffe sitzen jetzt 24 cm weiter vor der Kamera und sind damit besser im Bild (Wert `HAND_FWD` in `src/player/viewmodel.js`)
- **Neu: Ich-Perspektive** (Standard): Kamera auf Augenhöhe, die Figur wird ausgeblendet, vorne sieht man Hände/Arme mit dem Werkzeug (zeichnen sich nie in Wände hinein). **Taste P** (frei belegbar) bzw. Menü → „Ansicht“ wechselt zur Schulterkamera
  - Eigene Bewegungen je Werkzeug: Hände/Kelle schöpfen, Schaufel/Spaten stechen und heben, Spitzhacke holt aus und schlägt zu, Presslufthammer/Bohrer rütteln; Hände wippen beim Laufen, Kamera wippt leicht mit
  - Zweihändig bei Schaufel, Spaten, Spitzhacke, Hammer und Bohrern; Eimer hängt in der linken Hand; auf der Leiter greifen beide Hände abwechselnd; mit der Schubkarre sieht man Unterarme und Hände an den Griffen
  - Menü: **Sichtfeld**-Regler (45–85°, Standard 60°)
- Material auf dem Band: Farbe korrigiert (war viel zu hell/beige, jetzt erdbraun usw.), Haufen dichter, unterschiedlich groß und unregelmäßig statt gleichmäßiger flacher Scheiben
- **Größere Löcher pro Schlag:** Jeder Schlag nimmt sichtbar mehr Boden weg (Radius ×1,2, Tiefe ×2 – in einer Grube ca. 2–2,7× schneller in die Tiefe). Der Ertrag in kg pro Schlag bleibt gleich
- **Förderbänder sind fest:** Man läuft nicht mehr hindurch – drumherum, drüberspringen oder geduckt (C) darunter durch, wo Platz ist (aufrecht ab ca. 1,3 m Gestell, geduckt ab ca. 0,65 m). Wer doch einmal im Band steckt, kommt wieder heraus
- **Material auf dem Band** in seiner Farbe (Erde braun, Lehm, Kohle …) als flache Haufen direkt auf der Bandfläche statt hellgrauer Kugeln
- **Markierung beim Anvisieren** dünner und dezenter, die Haufen auf dem Band werden nicht mehr mit umrandet
- **Gebautes verschwindet nicht mehr von selbst:** Gräbst du unter einem Förderband, bleibt es stehen und bekommt ein Gestell bis zum neuen Boden (bis 8 m) – vorher wanderte das ganze Bandstück zurück ins Lager, sobald unter seiner Mitte gegraben wurde (Lücken in der Strecke, „Ausgang staut sich“). Bei allem anderen (Trichter, Maschinen, Gleise, Leitern, Stempel, Lampen …) wird das Graben verweigert, wenn es den Boden darunter wegnehmen würde: „Darunter steht … – erst abbauen (X), dann hier graben.“
- **Neu: Annahme am Rohstoffankauf** (ersetzt die Übergabestation): ein Abwurfschacht mit Gitterrost neben der Waage. Förderbänder docken **von jeder Seite** an (Ziel irgendwo auf den Rost setzen, das Band endet darüber), Loren kippen mit Q hinein, Behälter mit E. Alles wird sofort zum **vollen Preis** verkauft
- **Aufzug gibt oben aufs Förderband ab:** Ein Band, das oben neben dem Schacht beginnt, nimmt die Ladung ab (der Bandstart rastet am Aufzug ein). So läuft es Grube → Aufzug → Band → Annahme
- **Übergabestation gestrichen**, ebenso die **Verkaufsgebühr** (vorher 8 %). Alte Spielstände: gebaute und gelagerte Stationen werden entfernt und mit je 1.500 € erstattet (Hinweis beim Laden). Ziel „Übergabestation aufstellen“ → „Material in die Annahme liefern“
- **Tunnelbohrmaschine:** Ihr eingebautes Förderwerk bringt die Ausbeute zum Startpunkt hoch – dort ein Förderband anschließen (der Bandstart rastet am Ausgang ein) und zur Annahme führen. Ohne Band läuft der Speicher voll und sie hält an; verkauft wird automatisch nur noch über die Annahme. Sie bohrt bis 63 kg/s, ein Band trägt 15 kg/s (mit Motoren ×2/×4/×8 mehr)
- **Neben dem Band graben:** Ohne Behälter in der Hand landet das Gegrabene direkt auf einem Förderband im Umkreis von 2 m (wie beim Trichter und der Lore); die Anzeige zeigt „Förderband“ als Ziel. Trichter nimmt beim Graben jetzt bis 400 kg (vorher fälschlich 120 kg)
- **Direkt aufs Band schippen:** Neben einem Förderband (egal wo entlang) leert E deinen Behälter aufs Band – ganz ohne Trichter. Ein Band nimmt einen Haufen bis zum 3-Fachen seiner Laufmenge (mind. 60 kg) und trägt ihn im normalen Tempo ab
- **Annahmestelle an der Übergabestation:** Niedriger Annahmebunker an der Rückseite mit Schrägaufzug in den Bunker. Förderbänder docken dort an (Ziel rastet ein, ⚓ „dockt an Übergabestation“), Loren können dort auch kippen. Bänder, die schon an der Station enden, liefern weiter. Test erweitert (27 Prüfungen)
- **Bänder ohne Spalt:** Schräge Bänder kippen jetzt um die Bandoberfläche statt um den Boden – die Enden liegen genau aneinander (vorher um bis zu 0,5 · sin(Steigung) verschoben). An Knicken und Steigungswechseln sitzt eine Gelenktrommel über der Fuge (auch bei alten Bändern und beim Andocken, genau eine pro Fuge). Test erweitert
- **Freie Strecken statt 2-m-Teile:** Bänder und Gleise haben jede Länge. Klick auf den Start, jeder weitere Klick baut bis dorthin und die Strecke geht am Ende weiter (Knick beim Band, automatische Kurve r = 3 m beim Gleis). Rechtsklick/Q beendet. Bis 60 m pro Klick
- **Meterpreise:** Förderband 30 €/m, Gleis 20 €/m; im Laden in 10-m-Rollen, Lager in Metern; Abbauen gibt die Meter zurück. Alte Spielstände werden umgerechnet (Band = 2 m, Gleis = 2 m, Kurve ≈ 3,1 m), alte Teile funktionieren weiter. Die einzelne Gleiskurve entfällt im Menü
- **Andocken:** Start rastet großzügig (2,2 m) an freien Bandenden und Ausgängen ein, das Ziel an Eingängen, Bandanfängen und Aufzugsplattformen; die Baubar zeigt ⚓ „setzt fort an …“ / „dockt an …“. Nach dem Andocken ist die Strecke fertig
- Gerade Bandstücke auf dem Boden werden zu einem langen Band zusammengefasst (weniger Objekte = schneller). Neuer Test (19 Prüfungen: Länge, Preis, Knick, Andocken, Kurve, Lore durch die Kurve, Abbau, Laden, alter Spielstand)
- **Aufzug ohne fertigen Schacht:** Der Aufzug lässt sich jetzt auf jeden festen Boden setzen – auch in eine flache Mulde oder Grube. Den Schacht gräbst du danach darunter (auch von der Plattform aus); der Aufzug fährt immer so tief, wie gegraben ist. Baubar zeigt „Schacht darunter: x m“. Wie beim echten Schachtabteufen: erst das Fördergerüst, dann der Schacht. In Gruben sitzt er wieder auf dem Boden um ihn herum statt auf Höhe des Spielers
- **Förderbänder in der Steigung:** Bänder steigen oder fallen bis 30° – z. B. vom Trichter unten in der Grube eine Rampe hinauf zur Übergabestation. Die Strecke schmiegt sich an Rampen an, über Senken steht sie auf Gestellen (bis 8 m hoch). Baubar zeigt die Steigung; klare Meldungen bei „zu steil“, „Gelände im Weg“ und „zu hoch“. Neuer Test (Grube mit Rampe: 300 kg Erde kommen oben an und werden verkauft)
- **Aufzug setzen klarer:** Die Meldung nennt jetzt die gemessene freie Schachttiefe („Hier frei: 1,2 m“) und erklärt, dass der Schacht gerade nach unten gehen muss – trichterförmige Gruben mit schrägen Wänden geben zu wenig freie Höhe. Messkreis etwas kleiner (schmalere Schächte reichen), in breiten Gruben zählt der Rand, auf dem du stehst. Neuer Test
- **Leistung:** Flache/kleine Bauteile (Gleise, Förderbänder, Grubenlampen, Verteiler, Leitern) werfen keinen Schatten mehr – jedes schattenwerfende Teil wird pro Schattenstufe ein weiteres Mal gezeichnet. Grubenlampen werden wie die anderen Bauteile zusammengefasst. Gespiegelte glTF-Teile werden beim Zusammenfassen ausgelassen (sonst könnten sie „von innen“ erscheinen)
- **Leistungstest** (Menü): schaltet nacheinander Schatten, Gras/Bäume und die eigenen Bauten für je 3 s ab und misst die FPS – zeigt, was auf dem eigenen Rechner am meisten kostet. Das Ergebnis steht auch im Fehlerbericht (F9)
- **Tipps beim ersten Kontakt:** Triffst du zum ersten Mal auf etwas Neues (Lore, Lok, Trichter, Förderband, Sieb, Brecher, Sortierer, Station, Aufzug, Strom, Tunnelbohrmaschine, Baumodus, Strecken bauen, Behälter, Laden, Rohstoffankauf, Aufträge, Gefahren ab 250 m, Geologe, Neustart-Bonus …), erklärt eine kleine Karte oben rechts in 2–3 Sätzen, wie es funktioniert – mit den eingestellten Tasten. Jeder Tipp kommt nur einmal (gilt für alle Spielstände), abschaltbar im Menü
- **Handbuch (H):** alle 22 Tipps zum Nachlesen, noch nicht entdeckte markiert, „Tipps erneut zeigen“
- **Tastenbelegung änderbar** (ESC → Tastenbelegung): alle 18 Aktionen, Taste anklicken und neue drücken; ist die Taste schon vergeben, wird getauscht (keine Doppelbelegung). „Standard wiederherstellen“. Alle Hinweise, Beschreibungen und die Steuerungsübersicht zeigen automatisch die eingestellten Tasten. Neue Zweitaktion-Taste (Standard Q) für Lore kippen/Aufzug runter; Handbuch-Taste H
- **Einstürze vorerst aus:** neuer Schalter im Menü (ESC → Einstellungen → „Einstürze“), Standard **aus**. Holzstützen bleiben kaufbar. Wird nach dem Spieltest überarbeitet (erst ab ca. 35 m, nur in Stollen, längere Warnzeit) und dann wieder eingeschaltet
- **Fehler behoben: Absturz bei Einsturz-Warnung/Einsturz** („s is not defined“) – der Fehler steckte seit dem Einbau der Einstürze im Code und trat auf, sobald ein Einsturz in deiner Nähe drohte
- **Einsturz-Warnung in offenen Gruben behoben:** gemerkte Gefahrenstellen werden jetzt neu geprüft – ist der Fels darüber weggegraben, verschwindet die Warnung („Decke bricht ein“) und es stürzt nichts mehr ein. Das Risiko pro Schlag ist wieder so hoch wie vor den größeren Löchern
- Browsertest löst jetzt jedes Spielereignis einmal aus (Einsturz auf dem Spieler, Aufträge, Funde …)
- **Eimer/Schubkarre in den Trichter schütten:** Mit vollem Behälter (oder Material in den Händen) am Trichter oder an der Übergabestation erscheint „E Hineinschütten“ – es kommt so viel hinein, wie Platz ist. Behoben: Trichter-Anzeige und Lore rechneten noch mit 120 statt 400 kg
- **Größere Löcher pro Schlag (×2 Volumen):** zusätzlich zu den 4-fachen Kilo graben alle Werkzeuge jetzt etwa doppelt so viel weg (Tiefe ×1,8, Radius ×1,2 – Spaten: rund 260 statt 130 Liter pro Stich). Man kommt sichtbar schneller voran und schneller in die Tiefe
- **Mehr Aushub (×4):** Ein Schlag brachte viel zu wenig Kilo für das Loch, das er gräbt (Spaten: 130 Liter Aushub, aber nur 4,5 kg). Alle Werkzeuge bringen jetzt das Vierfache (Hände 0,4 kg, Spaten 18 kg, Presslufthammer 24 kg … Thermobohrer 152 kg). Mitgezogen: Förderband 15 kg/s (Motoren 30/60/120), Sieb 18 kg/s, Steinbrecher 12 kg/s, Trichter 400 kg, Station 1.200 kg, Aufzug 400/800/2.000/5.000 kg, **Lore 500 kg**, Tunnelbohrmaschine 3× Ausbeute
- **Lore-Tasten getrennt:** E = schieben/loslassen, **Q = auskippen**, **Shift+Q = abkuppeln**. An der Theke von Laden/Rohstoffankauf gehört E immer der Theke (Verkaufen), nicht der Lore
- **Loren sind fest:** man läuft nicht mehr hindurch (beim Schieben blockiert die eigene Lore natürlich nicht)
- **Loren direkt verkaufen:** Eine Lore, die bis zu 8 m neben der Waage des Rohstoffankaufs steht (Gleis bis dorthin bauen), wird beim Verkaufen mit verkauft – wie Eimer und Schubkarren
- **Fehler behoben: Spiel hing nach B (Baumodus)** – die Streckenvorschau nutzte intern denselben Namen wie die Arbeitslichter der Baustrahler; sobald ein normales Bauteil gewählt war, brach jedes Bild ab. Neuer Test dafür
- **Babylon.js fest auf Version 9.38.1** (vorher immer „die neueste“ – ein Engine-Update hatte heute schon die Farbkorrektur kaputt gemacht)
- Browsertests: Fehler im Spielablauf werden nicht mehr verschluckt, sondern gemeldet
- **Fehler behoben: Baumodus ließ sich bei leerem Lager nicht öffnen** (damit ging auch das Abbauen im Baumodus nicht). Er öffnet sich jetzt immer; bei leerem Lager erklärt die Leiste, wo es Bauteile gibt und dass X zum Abbauen funktioniert
- Gleise und Förderbänder bleiben in der Leiste, sobald man sie einmal hatte – auch bei 0 im Lager (Strecken kaufen Fehlendes ja automatisch)
- Neuer Browsertest mit echten Tastendrücken (Baumodus mit leerem/vollem Lager, Gruppen 1–5, Mausrad, Band bleibt sichtbar)
- **Abbauen auch ohne Baumodus:** Zielst du beim normalen Laufen auf etwas Gebautes in Reichweite (bis 4,5 m), bekommt es den gelben Umriss, unten links steht „X … aufheben“ – X baut es ab, Shift+X die ganze Gleis-/Bandstrecke. Nicht beim Tragen eines Behälters oder Schieben einer Lore
- **Abbauen per Fadenkreuz:** Im Baumodus wird jetzt das Teil markiert (gelber Umriss), das das Fadenkreuz wirklich trifft – vorher zählte nur der Bodenpunkt dahinter, und Förderbänder ließen sich kaum anvisieren. Bänder und Gleise werden zusätzlich über ihre ganze Länge erkannt. Der Hinweis nennt das Teil („X Förderband aufheben“)
- **Fehler behoben:** Die Anzeigen Tragen/Ausdauer/Gesundheit waren seit der Betriebsübersicht gequetscht (doppelt vergebener Stilname)
- **Baumenü neu und schlank:** zeigt nur, was du im Lager hast, sortiert in Gruppen (Ausbau, Förderung, Bahn, Strom, Sonstiges). Zahlentasten springen in eine Gruppe (nochmal drücken = nächstes Teil darin), Mausrad blättert. Groß das gewählte Teil mit Anzahl, daneben klein die übrigen Teile der Gruppe. Ohne Bauteile im Lager startet der Baumodus nicht, sondern sagt, wo man welche bekommt. (Behoben: die Speicherplätze im Startmenü hatten die Bauleiste mit ihrem Stil aufgebläht)
- **Fehlerbericht (F9, auch im Menü):** Version, Browser, Grafikkarte, FPS (Durchschnitt und schlechteste 5 %), Spielstand, Position und Tiefe, Gebautes, Stromnetze, Störungen und die letzten Fehler/Warnungen mit Fundstelle – „Kopieren“ oder „Als Datei speichern“. Im Testmodus ist „+1 Stunde“ deshalb von F9 auf **F6** gewandert
- **Tests im Projekt:** 17 Testdateien (Aufzug, Einsturz, Gefahren, Förderkette, Auto-Aufzug, Sortierung, Bahn, Bahn → Aufzug, Gleisboden, Tunnelbohrmaschine, Stromnetz, Aufträge, Neustart-Bonus, Spielstände, Anschluss-Pfeile, Ziele, Grundlogik) prüfen sich selbst – `npm test`. Browser-Tests unter `tests/browser`
- **Spielstände neu:** Die Welt wird nicht mehr als Liste aller Grabschläge gespeichert (wäre nach ca. 10–12 h Spielzeit am Browser-Limit gescheitert), sondern als veränderte Weltbereiche, gepackt. Ein großes Bergwerk braucht so unter 1 MB, Laden geht etwa 8× schneller. Gespeichert wird in der IndexedDB des Browsers (viel mehr Platz)
- **3 Speicherplätze** im Startmenü: Laden, Neues Spiel, Löschen, **Exportieren/Importieren als Datei** (Sicherung, später Umzug in die Steam-Version). Der bisherige Spielstand landet automatisch in Platz 1
- **Baumodus zeigt Anschlüsse:** Pfeile an allen Ein- und Ausgängen von Trichter, Band, Sieb, Brecher, Sortierer, Station und Tunnelbohrmaschine – grün = verbunden, rot = Ausgang führt ins Leere, blau = Eingang noch ungenutzt; offene Gleisenden gelb. Auch das Objekt in der Vorschau zeigt seine Anschlüsse
- **Betriebsübersicht (Tab):** Einnahmen pro Stunde (davon automatisch), Aufträge, alle Stromnetze mit Auslastung/Kohle/Akku, Störungen mit Tiefe (Generator leer, kein/zu wenig Strom, Ausgang führt nirgendwohin, Stau, Lok findet keine Abladestelle …)
- **Karte der Mine (M):** Seitenansicht mit gegrabenen Bereichen, Aufzügen, Gleisen, Maschinen und deiner Position, Regionen beschriftet, Tiefe logarithmisch; Blickrichtung umschaltbar
- **Aufträge:** Ab Tag 2 bieten die Händler jeden Morgen bis zu 3 Aufträge an (z. B. „80 kg Kupfererz in 4 Tagen“) – jeder verkaufte Kilo zählt mit (auch automatisch verkauft), bei Erfüllung gibt es einen Bonus zusätzlich zum Verkaufspreis. Sichtbar in der Übersicht und beim Rohstoffankauf
- **Leistung:** Feste Bauteile (Bänder, Maschinen, Stützen, Leitern …) werden pro Objekt zu wenigen Teilen zusammengefasst; Objekte weiter als 110 m entfernt werden ausgeblendet
- **Fehler behoben:** Der Geologe lag auf G, das schon „Behälter aufnehmen/abstellen“ ist – jetzt Taste **V**
- **Neustart-Bonus** (Menü → „Neustart-Bonus …“, auch im Abschlussfenster): ab 1.000 m Tiefe neu beginnen in einer **neuen Welt** (andere Erzadern). Dafür gibt es **Kernsplitter** (mehr für mehr Verdienst, größere Tiefe und verkauftes Kernmetall: ca. 15 bei 1.000 m, ca. 80 nach dem Spielende). Vor dem Bestätigen kaufst du dauerhafte Freischaltungen: Startkapital, Startausrüstung (Spitzhacke + Schubkarre → Verb. Spitzhacke → Presslufthammer + Generator), Erfahrener Bergmann (+5 % Grabmenge), Gute Kontakte (+5 % Erlös), Großes Grundstück, Vorräte (Leitern, Stützen, Grubenlampen). Neustart mit doppelter Bestätigung
- **Fünf neue Fähigkeiten** (kosten Geld wie die bisherigen):
  - **Grabtempo** (10 Stufen): −4 % Pause zwischen zwei Schlägen, für alle Werkzeuge und Bohrer
  - **Zähigkeit** (5 Stufen): −10 % Schaden durch Wasser, Gas, Hitze, Stürze und Einstürze; die Luft reicht länger
  - **Erzgespür** (5 Stufen): +3 % mehr Erz und Edelsteine pro Schlag
  - **Technik** (5 Stufen): +5 % Leistung aller Stromerzeuger, Kohle reicht 5 % länger
  - **Geologe** (3 Stufen): Taste **V** – wertvolles Erz im Umkreis von 4 / 7 / 10 m leuchtet 7 s lang in seiner Farbe durch den Fels (alle 12 s nutzbar)
- **Stromnetz mit Leistung (kW):**
  - Erzeuger, Akkus und Verteiler bis 30 m Abstand bilden ein **Netz**; jede Maschine braucht Leistung: Presslufthammer 4, Bohrmaschine 6, Profi-Bohrer 8, Industrie-Bohrer 12, Thermobohrer 18, Grubenlok 8 (lädt am Ladepunkt), Tunnelbohrmaschine 40, Steinbrecher 10, Sortieranlage 3/4, Pumpe 6, Lüfter 4 kW
  - Reicht die Leistung nicht, bleibt die zuletzt dazugekommene Maschine stehen („zu wenig Strom“); **dein Werkzeug hat immer Vorrang**
  - **Kohlegenerator** 15 kW, verbraucht Kohle nach Auslastung (Tank reicht unter Volllast ca. 80 min, im Leerlauf nichts)
  - Neu: **Windrad** (40.000 €, nur an der Oberfläche): bis 20 kW kostenlos je nach Wind, Rotor dreht sich mit, ab und zu Flaute
  - Neu: **Akku-Speicher** (15.000 €): 1 kWh, bis 25 kW; lädt mit überschüssigem Wind-/Erdwärmestrom, überbrückt Flauten
  - Neu: **Erdwärme-Kraftwerk** (500.000 €, erst ab 1.000 m Tiefe): 120 kW rund um die Uhr
  - An jedem Erzeuger/Verteiler zeigt die Anzeige „Stromnetz: 23 / 45 kW · Akku 60 %“
- **Erzaufbereitung:**
  - **Steinbrecher** (12.000 €, Strom): holt Resterz aus Gestein (Schiefer → Kohle, Kalkstein → Kupfer, Erzgestein → Eisen/Zinn, Quarzgestein → Quarz/Silber, Granit → Gold, Basalt → Schwefel/Obsidian, Mantelgestein → Platin, Kernschlacke → Magmakristall); Erde, Lehm, Sand und Kies werden zu **Schotter** (0,80 €/kg)
  - **Sortieranlagen** mit 2 oder 3 Ausgängen (25.000 € / 60.000 €, Strom): mit E öffnet sich eine **Liste zum Abhaken** (nur bereits entdeckte Materialien), welche Materialien links bzw. rechts herausgehen – alles andere läuft geradeaus. Mehrere Anlagen hintereinander sortieren beliebig fein
  - **Kohle direkt in den Generator:** Endet ein Ausgang an einem Generator, läuft die Kohle in seinen Tank
  - **Sieb** wirft Massengestein jetzt zur rechten Rutsche hinaus – steht dort ein Band oder Steinbrecher, wird es weiterverarbeitet statt weggeworfen
- **Grubenbahn:**
  - **Gleise** (20 €, 2 m) und **Gleiskurven** (30 €, 90°, R wechselt links/rechts), Stück für Stück gebaut: Ein neues Stück rastet am offenen Gleisende ein und passt sich leichten Steigungen an (max. 45 cm pro Stück). **Nur auf festem Boden** – liegt eine Stelle unter dem Gleis hohl, über einem Loch oder steckt im Fels, wird das Stück rot. Gräbt man später den Boden darunter weg, fällt das Gleis
  - **Lore** (800 €, 300 kg): aufs Gleis setzen, mit E schieben, direkt hineingraben; neben Trichter, Aufzugsplattform oder Übergabestation mit E auskippen. Förderbänder können in eine Lore laden. Fährt eine Lore an eine andere Lore oder Lok, wird **angekuppelt**; Q kuppelt ab
  - **Grubenlok** (15.000 €): zieht beliebig viele angekuppelte Loren automatisch – wartet am Ladepunkt, bis sie voll sind (oder 10 s nichts mehr dazukommt), fährt zum Gleisende, kippt dort in Trichter/Aufzug/Station und kommt zurück. Braucht Strom am Ladepunkt. Fehlt am Ende eine Abladestelle oder ist sie voll, wartet sie dort
  - Der automatische Aufzug erkennt auch Gleise, die am Schacht enden, als Ladestelle
- **Schnellerer Spielstart:** 3D-Modelle von 13 MB auf 3,9 MB verkleinert (Texturen als JPEG statt PNG, gleiche Auflösung), Normalmaps von Boden, Rinde und Figur neu komprimiert – das Spiel lädt insgesamt rund 12 MB weniger
- **Balancing bis zum Erdkern** (durchgerechnet, ca. 14 h ab Presslufthammer statt vorher über 30 h mit Lücken von 7–12 h):
  - Neu: **Förderband-Motoren** als Ausrüstung (5.000 € / 60.000 € / 400.000 €) – Bänder und Siebe 10 / 20 / 40 kg/s statt immer 5 kg/s; vorher brachten bessere Bohrer ab dem Presslufthammer an der Förderkette nichts mehr
  - Aufzüge tragen mehr: 200 / 400 / 1.000 / 2.500 kg (vorher bis 1.500 kg)
  - Neu: **Thermischer Kernbohrer** (2 Mio €, Härte 11) – der äußere Erdkern (2.000–2.600 m) ist jetzt selbst abbaubar; vorher war dort für den Spieler Endstation
  - Industrieller Bohrer 350.000 € (vorher 900.000 €), Tunnelbohrmaschine 3 Mio € (vorher 8 Mio €)
- **Automatischer Aufzug findet die Ladestelle selbst:** Endet ein Trichter, Band oder Sieb am Schacht, fährt der Aufzug von allein auf diese Höhe – auch nach dem Laden eines Spielstands. Steht er leer woanders, kehrt er nach 20 s zur Ladestelle zurück (Zeit zum Einsteigen, wenn du ihn gerufen hast)
- **Spielplan** festgelegt (docs/SPIELPLAN.md): 11 Sohlen bis zum Erdkern über Förderschacht + Aufzug, Materialien/Preise/Härten, Werkzeuge je Sohle, ausgewogene Automatisierung, Meilensteine M1–M6
- **Ziel-System** ersetzt das Tutorial: immer ein aktuelles Ziel oben links (14 Ziele bis „Förderschacht ansparen“) mit kleiner Belohnung; ältere Spielstände überspringen bereits erfüllte Ziele
- **Volle Behälter bremsen** (Schubkarre bis 25 %, Eimer 10 %); „Tragfähigkeit“ verringert das um 10 % pro Stufe und bleibt +12 % für bloße Hände
- **Automatisches Speichern** alle 2 Minuten und beim Schließen/Wechseln des Tabs
- Fix: Beine versinken beim Ducken nicht mehr im Boden
- **Graben bis zum Erdkern (3.000 m):** Untergrund wird nur noch dort gespeichert, wo gegraben wurde; alle 12 Regionen mit 34 Materialien (Sand, Kies, Sandstein, Schiefer, Kohle, Kalkstein, Erze, Kristalle, Edelsteine, Platin, Diamant, Magma-Kristall, Kernmetall), Regionsname neben der Tiefe, Meldung bei neu entdecktem Material, Ankauf zeigt entdeckte Materialien; neue **Verbesserte Spitzhacke** (Härte 4, 1.200 €); Ziele bis 80 m Tiefe
- **Seilwinden-Aufzug** (350 €, Baumodus): über einen selbst gegrabenen Schacht setzen (mind. 1,1 m breit, 2,5 m tief); Gerüst mit Seilwinde, Führungsschienen bis zum Schachtgrund, Plattform mit Geländer. Auf der Plattform: E runter/hoch, Q runter, während der Fahrt E = anhalten (z. B. an Seitenstollen). Fährt 1,6 m/s bis 120 m, nimmt dich samt Schubkarre mit; erkennt automatisch, wenn der Schacht tiefer gegraben wurde. Neues Ziel „Aufzug bauen“
- **Aufzug fertig ausgebaut:** Antriebe unter Ausrüstung (Elektrowinde 3 m/s bis 400 m – 2.500 €, Fördermaschine 6 m/s bis 1.200 m – 25.000 €, Schachtförderanlage 12 m/s bis zum Erdkern – 250.000 €; gelten für alle Aufzüge, nacheinander kaufen); **Aufzug rufen** (E) vom Schachtrand oder aus jedem Seitenstollen; abgestellte Eimer/Schubkarren fahren auf der Plattform mit (Material allein hoch-/runterschicken); sanftes Anfahren/Abbremsen, Motorbrummen + Klacken beim Start/Stopp, leuchtende Plattformlampe; Hinweis, wenn das Seil zu kurz für den Schacht ist; Behälter lassen sich auf der Plattform abstellen
- **Einsturz & Stützen:** Graben unter einer Decke (ab 2,5 m Tiefe, nicht in offenen Gruben) macht das Gestein instabil – je 2,5-m-Abschnitt, weiche Böden (Erde, Lehm, Sand, Kies) geben früh nach, hartes Gestein hält lange. Vorwarnung (Knacken + Meldung), nach 4 s bricht die Decke ein und füllt den Hohlraum; wer darunter steht, verliert 40 Gesundheit; Rumpeln + Wackeln der Kamera. Holzstützen sichern einen Umkreis von ca. 3,2 m (auch nachträglich, stoppt eine laufende Warnung). Anzeige „Decke … %“ neben der Tiefe
- **Strom & Elektrowerkzeuge:** Generator (800 €, Tank 50 kg Kohle, E zum Nachfüllen aus Eimer/Schubkarre/Händen) und Stromverteiler (40 €, verbinden sich bis 30 m) mit sichtbaren, durchhängenden Kabeln (rot = ohne Strom); Elektrowerkzeuge funktionieren im Umkreis von 30 m um einen versorgten Knoten und verbrauchen Kohle pro Grabung: Presslufthammer (Härte 6, 6.000 €), Elektrische Bohrmaschine (7, 30.000 €), Professioneller Bohrer (8, 150.000 €), Industrieller Bohrer (10, 900.000 €) – eigene Modelle, Halte- und Vibrations-Animation, drehender Bohrer, Bohrgeräusch, Generator-Brummen; neue Ziele Kohle → Generator → Presslufthammer → 150 m
- **Grundstückserweiterung** (Minenbedarf → Ausrüstung, nacheinander): 33 × 31 m (2.500 €), 41 × 37 m (10.000 €), 48 × 37 m (40.000 €) – wächst nach Norden, Osten und Westen; Zaun, Schild, Bäume und Gras werden neu angelegt (kurzer Neuaufbau der Welt)
- **Grubenlampen** (8 €): an Wand oder Decke setzen (Baumodus), beleuchten das Gestein im Umkreis von ca. 7 m warm – direkt im Boden-Shader, daher beliebig viele möglich ohne Leistungseinbruch (die 8 nächsten leuchten); fallen ab, wenn ihr Halt weggegraben wird
- **Automatisierung:** Trichter (250 €, 120 kg – man gräbt direkt hinein), Förderband (60 € je 2 m, 5 kg/s, in Blickrichtung; Enden aneinandersetzen), Sieb (2.500 €, wirft Massengestein aus, lässt Kohle/Erze/Kristalle/Edelsteine durch), Übergabestation (1.500 €, verkauft angeliefertes Material automatisch, 8 % Gebühr). Bandende am Aufzug lädt auf die Plattform (200–1.500 kg je nach Antrieb); **Aufzug fährt automatisch** hoch, wenn er voll ist oder 6 s nichts nachkommt, entlädt oben in eine Übergabestation daneben und fährt zurück zur Ladestelle. Material liegt sichtbar auf den Bändern; Infos zu Trichter/Sieb/Station unten links; Sammelmeldung der Verkäufe alle 15 s; neue Ziele
- **Gefahren der Tiefe:** Wasser ab 250 m (steigt über dem tiefsten Punkt, bremst, ab Kopfhöhe Ertrinken, unter Wasser kein Graben) → Wasserpumpe (3.000 €, Strom, 0,8 m/min); Gas ab 450 m (Luft sinkt, unter 40 % Schaden) → Grubenlüfter (2.000 €, Strom, 40 m Umkreis); Hitze 15 °C + 3,5 °C/100 m (ab 45 °C Schaden) → Kühlweste bis 75 °C (60.000 €) und Hitzeschutzanzug (600.000 €). Anzeige von Wasser/Luft/Temperatur neben der Tiefe, Warnmeldungen, sichtbare Wasseroberfläche in den Stollen
- **Fix (wichtig):** Unter 60 m Tiefe starb die Figur sofort (alte „aus der Welt gefallen“-Grenze aus der Zeit mit 26 m Tiefe) – Grenze jetzt am Erdkern
- **Tunnelbohrmaschine** (8 Mio €): bohrt nach Start (E) selbstständig senkrecht nach unten durch jedes Gestein (0,35 m/s, Bohrkopf dreht sich), Strom kommt über die eigene Versorgungsleitung vom Startpunkt, Ausbeute geht über den eingebauten Förderstrang direkt in eine Übergabestation neben dem Startpunkt; stoppt am Boden des Erdkerns
- **Spielende:** 100 kg Kernmetall verkauft → Abschluss „Down to the Core!“ mit Statistik (Tage, Tiefe, gegraben/verkauft, verdient, entdeckte Materialien), danach Weiterspielen möglich; Ziele bis zum Kern (27 Ziele)
- **Natur (Quaternius):** 5 Laubbaum- und 5 Kiefernarten, Büsche (auch blühend), Felsen, Blumengruppen, Farne und Pflanzen statt der Kugel-Bäume; Detailstufen nach Entfernung, alte Bäume bleiben als Rückfall
- **Look-Pass:** Farbabstimmung wie im Film (etwas weniger Sättigung, kühle Schatten, warme Lichter), wärmeres Sonnenlicht, dichterer atmosphärischer Dunst; Vegetation, Rinde und Felsen realistischer eingefärbt (weg vom Comic-Look); weniger Bloom/Kontrast
- **Leistung:** weniger Bäume/Pflanzen im Hintergrund (Fokus aufs Tal), Pflanzen bis 80 m, Büsche bis 180 m, Schatten bis 95 m, 2 Schattenstufen auf „Hoch“
- **Wind:** Gras und Wildblumen wiegen sich in Böen
- **Wasser:** See und Bach mit bewegten Wellen und Lichtreflexen
- **Zurück zur bisherigen Spielfigur** (Tempo 3,2 m/s, Shift 6,2 m/s). Die Quaternius-Figur bleibt im Projekt und ist mit `?newchar` in der Adresse testbar.
- Quaternius-Figur (vorerst deaktiviert): echtes, geriggtes 3D-Modell mit Animationen für Stehen, Gehen, Joggen, Sprinten, Springen, Schubkarre schieben, Graben; Arbeitskleidung (Arbeitshose, Warnshirt mit Reflexstreifen, Stiefel) und Schutzhelm; Werkzeuge und Eimer folgen den Händen; alte Figur bleibt als Rückfall erhalten
- Animationen korrekt auf die Figur übertragen (Rest-Pose-Ausgleich) – Arme schlackern nicht mehr nach außen
- Werkzeuge werden beim Laufen ruhig getragen statt mit dem Arm mitzuschwingen
- **Ruhiger Arbeiter-Gang:** normal Gehen (1,6 m/s), Shift = Joggen (4,0 m/s), Schubkarre ca. 1,3 m/s mit Trage-Gang; Animationstempo exakt an die Laufgeschwindigkeit gekoppelt (kein Rutschen)
- **Arbeits-Animationen aus Bibliothek 2:** Spitzhacke = Hacken, Schaufel/Spaten = Bücken & Schöpfen, Hände/kleine Werkzeuge = Kniend graben; laufen durchgehend, solange gegraben wird
- Runder Schutzhelm, sitzt fest auf dem Kopf (kein Ruckeln mehr)
- **Umgebungslicht aus echtem Himmelsfoto** (Poly Haven Kloofendal): natürlichere Spiegelungen und Schattierung auf Metall, Glas, Boden

## 0.3.1 – Eine Taste für Behälter, Zaun überspringbar (2026-12-02)
- **G** nimmt Behälter auf **und** stellt sie ab; **E** bleibt für Läden, Haus und Ladung
- Hinweis unten zeigt beide Tasten gleichzeitig, z. B. „E Rohstoffankauf · G Schubkarre aufnehmen“
- Zaun: Durchlaufen gesperrt, Überspringen möglich

## 0.3 – Freie Behälter, fester Zaun, Spaten-Animation (2026-12-02)
- **Eimer und Schubkarre sind echte Gegenstände:** mit **G** abstellen, mit **E** aufnehmen (tauscht mit dem, was man gerade hält)
- Gegrabenes Material landet im gehaltenen Eimer, sonst im nächsten abgestellten Behälter (bis 3 m), sonst in den Händen (1 kg)
- HUD zeigt, wohin die nächste Schaufel geht (z. B. „Schubkarre 23 / 50 kg“)
- Neu gekaufte Behälter landen direkt in der Hand, ist die Hand belegt, werden sie vor dem Minenbedarf abgestellt
- Verkauf: Hände + gehaltener Behälter + alle an der Waage abgestellten Behälter (7 m)
- Schubkarre: kein Springen, keine Leiter, nur kleine Stufen (22 cm), etwas langsamer; mit der Schubkarre in der Hand kann man nicht graben
- Schubkarre ist ein Hindernis, wenn sie abgestellt ist
- Behälter bleiben nach einem Unfall an der Unfallstelle stehen
- **Zaun ist fest** (auch nicht überspringbar); Durchgänge an Weg und Haus bleiben offen
- **Neue Schaufel-/Spaten-Animation:** ansetzen → einstechen → hebeln und anheben → zurück
- Bewegung: kein Hochziehen an Wänden mehr per Sprung (nur kleine Kanten bis 30 cm), Figur bleibt nicht mehr an Wänden hängen
- Alte Spielstände: vorhandene Eimer/Schubkarre stehen neben dem Haus

## 0.2 – Ausrüstung & Bauteile (2026-12-02)
- **Baumodus (B):** Gegenstände aus dem Lager mit grüner/roter Vorschau platzieren (Linksklick), drehen (R), kostenlos wieder aufheben (X); Auswahl per Mausrad oder 1–3
- **Holzleiter (12 €):** 3 m, lehnt an der Wand; zur Leiter schauen und W/S zum Klettern, zum Runterklettern rückwärts (S) auf die Leiter gehen
- **Holzstütze (6 €):** passt ihre Höhe automatisch bis zur Tunneldecke an (Einsturz-System folgt später)
- **Baustrahler (25 €):** Stativ-Scheinwerfer mit echtem Licht (die zwei nächsten leuchten gleichzeitig)
- **Taschenlampe (8 €):** heller Lichtkegel, Taste F; die automatische Helmlampe ist dafür schwächer
- **Schubkarre (140 €, 50 kg):** wird vor der Figur geschoben, Rad dreht sich, Füllstand sichtbar; Behälter wechseln mit Q
- Gegenstände, unter denen weggegraben wird, wandern automatisch zurück ins Lager
- Neuer Shop-Reiter „Bauen“, Taschenlampe unter „Werkzeuge“
- Alte Spielstände werden automatisch übernommen

## 0.1.2 – Laufen im Loch, Spitzhacke, mehr Aushub (2026-12-02)
- Bewegung: Stufenerkennung (bis 0,5 m automatisch hochsteigen), Entlanggleiten an Wänden, schlankere Gelände-Kollision → in Mulden, Gräben und Tunneln frei laufbar
- Sichtbarer Abtrag pro Grabung +50 %, Grabradius +25 % (Hände: 1 kg ≈ ½ m tiefe, breitere Mulde)
- Spitzhacke: Kopf zeigt jetzt in Schlagrichtung, lange Werkzeuge hängen mit dem Kopf nach unten in der Hand
- Warnweste: Reflexstreifen liegt jetzt am Körper an statt als Brett abzustehen

## 0.1.1 – Graben sichtbar, mehr Leistung (2026-12-02)
- Graben trägt pro Schlag etwa doppelt so viel sichtbar ab (Hände: 1 kg ≈ 40 cm tiefe Mulde)
- Gegrabene Stellen zeigen sofort Erde statt Gras
- Neue Standard-Grafikstufe „Hoch“ (alte Einstellung „Maximal“ wird einmalig zurückgesetzt)
- Dynamische Auflösung: senkt bei unter 42 FPS automatisch die Renderauflösung (abschaltbar im Menü)
- Günstigere Schatten (kürzere Reichweite, weichere Filterstufe), MSAA nur noch auf „Maximal“, leichteres SSAO
- Weniger Bäume/Gras auf „Hoch“

## 0.1 – Grundlage (2026-12-02)
Neustart von Grund auf mit Babylon.js.
- Echte 3D-Grabung (Tunnel, Überhänge) im 25 × 25 m Grundstück, Gelände bis −26 m
- Erdschichten Oberboden/Erde → Lehm (ab ca. 7–10 m), eingeschlossene Feldsteine, Grundgestein
- Prozedurales Tal mit Hügeln, Bergen, See, Bach, Feldwegen, Wald, Gras und Wildblumen
- Wohnhaus, Minenbedarf und Rohstoffankauf mit Öffnungszeiten
- Schulterkamera, Figur mit Animationen, Helmlampe
- 7 Werkzeuge, 3 Behälter, 5 Fähigkeiten, schwankende Rohstoffpreise
- Tag-Nacht-Zyklus, Speichern/Laden, Tutorial, Deutsch/Englisch

**Bekannte Einschränkungen:** Spielfigur, Bäume und Werkzeuge sind prozedurale Platzhalter; keine Leitern
(aus tiefen Löchern Rampe graben oder im Menü „Zurück zum Haus“); keine Touch-Steuerung; Grafik nicht im Browser verifiziert.
