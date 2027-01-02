// Calls on the tablet (0.5.364, Julian): Hanne from the mining supply rings at the start and now and then later on. Data only.
// when(s): due now (checked in this order, each call once) · nodes: what she says (de/en = spoken, hint = only written, {k:action} = key)
// ans: your answers { de, en, to: next node, gift } – without `ans` the talk is over. Spoken texts stay free of keys and of things that change,
// because recordings can be added: assets/sound/anruf/<de|en>/<call>_<node>.mp3, then `node tools/stimmen.mjs`
const deep = (m) => (s) => (s.stats.maxDepth || 0) >= m, has = (t) => (s) => s.placed.some((p) => p.t === t);
export const CALLER = { name: 'Hanne', from: { de: 'Minenbedarf', en: 'Mining supply' } };
export const CALLS = [
  { id: 'start', when: () => true, nodes: {
    a: { de: 'Hallo? Hanne hier, vom Minenbedarf. Das ist der Laden direkt vor deiner Nase. Du hast also wirklich dieses Grundstück gekauft?', en: 'Hello? Hanne here, from the mining supply. That’s the shop right in front of your nose. So you really bought this piece of land?',
      ans: [{ de: 'Ja. Ich will bis zum Erdkern.', en: 'Yes. I want to reach the core.', to: 'kern' }, { de: 'Ja. Stimmt damit etwas nicht?', en: 'Yes. Is something wrong with it?', to: 'land' }, { de: 'Ja, und ich kenne mich aus.', en: 'Yes, and I know my way around.', to: 'profi' }] },
    kern: { de: 'Bis zum Erdkern. Klar. Dreitausend Meter, und du stehst da mit einer alten Blechdose in der Hand. Ich mag dich jetzt schon.', en: 'To the core. Sure. Three thousand metres, and you’re standing there with an old tin can. I like you already.',
      ans: [{ de: 'Und wie fange ich an?', en: 'So how do I start?', to: 'geld' }, { de: 'Hast du etwas Besseres als Hände?', en: 'Got anything better than hands?', to: 'geschenk' }] },
    land: { de: 'Nein, nein. Oben ist Erde, darunter ist noch mehr Erde. Mein Vater hat immer gesagt, man müsste nur tief genug graben. Dann hat er doch lieber einen Laden aufgemacht.', en: 'No, no. There’s soil on top, and below it there’s more soil. My father always said you just have to dig deep enough. Then he opened a shop instead.',
      ans: [{ de: 'Und wie verdiene ich damit Geld?', en: 'And how do I make money with it?', to: 'geld' }, { de: 'Dann grabe ich eben tief genug.', en: 'Then I’ll dig deep enough.', to: 'geschenk' }] },
    profi: { de: 'Umso besser, dann spare ich mir den Vortrag. Eine Sache habe ich aber noch.', en: 'Even better, then I’ll skip the lecture. There’s just one more thing.', ans: [{ de: 'Ich höre.', en: 'I’m listening.', to: 'geschenk' }] },
    geld: { de: 'Ganz einfach. Du gräbst, trägst die Erde rüber zum Rohstoffankauf und bekommst Geld dafür. Das Geld bringst du dann mir. Ich finde dieses System sehr gelungen.', en: 'Simple. You dig, carry the soil over to the raw material buyer and get money for it. Then you bring the money to me. I think it’s a wonderful system.',
      hint: { de: 'Graben: linke Maustaste halten. Verkaufen: auf die Waage stellen, dann {k:interact}.', en: 'Dig: hold the left mouse button. Sell: step onto the scale, then {k:interact}.' }, ans: [{ de: 'Klingt fair.', en: 'Sounds fair.', to: 'geschenk' }] },
    geschenk: { de: 'Weil du neu bist, bekommst du etwas von mir. Geht aufs Haus. Aber nur eins, ich bin ja nicht die Wohlfahrt. Was soll es sein?', en: 'Since you’re new, you get something from me. It’s on the house. But only one, I’m not a charity. What will it be?',
      ans: [{ de: 'Der kleine Eimer', en: 'The small bucket', gift: 'eimer', to: 'eimer' }, { de: 'Die Kinderschaufel', en: 'The toy shovel', gift: 'schaufel', to: 'schaufel' }, { de: 'Ein guter Rat', en: 'Some good advice', gift: 'rat', to: 'rat' }] },
    eimer: { de: 'Gute Wahl. Da passen zehn Kilo rein. In deine Blechdose passt eine Portion Ravioli.', en: 'Good choice. It holds ten kilos. Your tin can holds one serving of ravioli.', ans: [{ de: 'Danke, Hanne.', en: 'Thanks, Hanne.', to: 'ende' }] },
    schaufel: { de: 'Lach nicht. Damit kommst du tiefer als mit den Händen. Und sie ist für Kinder ab drei Jahren, du solltest also klarkommen.', en: 'Don’t laugh. It gets you deeper than your hands do. And it’s for ages three and up, so you should manage.', ans: [{ de: 'Ich gebe mir Mühe.', en: 'I’ll do my best.', to: 'ende' }] },
    rat: { de: 'Dann hör gut zu. Aus den Knien heben, nicht aus dem Rücken. Das war schon alles. Mein Vater hat dafür vierzig Jahre gebraucht.', en: 'Then listen closely. Lift with your knees, not with your back. That’s all. It took my father forty years to work that out.',
      hint: { de: 'Du hast einen Skillpunkt. Lerne damit etwas im Tablet ({k:inventory}) unter „Skills“.', en: 'You have a skill point. Learn something with it in the tablet ({k:inventory}) under “Skills”.' }, ans: [{ de: 'Das merke ich mir.', en: 'I’ll remember that.', to: 'ende' }] },
    ende: { de: 'So. Was zu tun ist, steht auf deinem Tablet. Und grab mir nicht den Laden weg. Ich melde mich wieder.', en: 'Right. Your tablet tells you what to do. And don’t dig my shop away. I’ll call again.', hint: { de: 'Deine ersten Aufgaben stehen links im Bild, alles Weitere im Tablet ({k:inventory}).', en: 'Your first tasks are on the left, everything else is in the tablet ({k:inventory}).' } },
  } },
  { id: 'wieder', when: (s) => (s.meta && s.meta.runs) > 1, nodes: {
    a: { de: 'Hanne hier. Neues Grundstück, neues Loch. Andere Leute fahren in den Urlaub.', en: 'Hanne here. New land, new hole. Other people go on holiday.', ans: [{ de: 'Diesmal geht es schneller.', en: 'It’ll be faster this time.', to: 'schnell' }, { de: 'Hast du mich vermisst?', en: 'Did you miss me?', to: 'vermisst' }] },
    schnell: { de: 'Das glaube ich dir sogar. Du hast ja jetzt Übung. Und Kernsplitter.', en: 'I actually believe you. You’ve had practice. And core shards.' },
    vermisst: { de: 'Mein Umsatz hat dich vermisst. Ich auch ein bisschen. Aber hauptsächlich der Umsatz.', en: 'My sales missed you. So did I, a little. But mostly my sales.' },
  } },
  { id: 'liste', when: (s) => ['dig2', 'sell1', 'upgrade1', 'stones', 'shovel1'].every((id) => s.goalDone.includes(id)), nodes: {
    a: { de: 'Hanne nochmal. Fünf Aufgaben erledigt, und mein Laden steht noch. Ich bin ehrlich überrascht. Ab jetzt suchst du dir selbst aus, was du machst.', en: 'Hanne again. Five tasks done, and my shop is still standing. I’m honestly surprised. From now on you choose what to do.',
      ans: [{ de: 'Was würdest du machen?', en: 'What would you do?', to: 'rat' }, { de: 'Ich habe schon einen Plan.', en: 'I already have a plan.', to: 'plan' }] },
    rat: { de: 'Größerer Eimer, bessere Schaufel, dann eine Schubkarre. Wer weniger läuft, gräbt mehr. Ein Kunde von mir läuft heute gar nicht mehr. Der hat jetzt ein Förderband.', en: 'Bigger bucket, better shovel, then a wheelbarrow. Walk less, dig more. One of my customers doesn’t walk at all any more. He has a conveyor belt now.', hint: { de: 'Alle Aufgaben: Tablet ({k:inventory}), „Aufgaben“. Bis zu fünf kannst du anpinnen.', en: 'All tasks: tablet ({k:inventory}), “Tasks”. You can pin up to five.' } },
    plan: { de: 'Ein Plan! Den heb dir gut auf. Die meisten hier haben nur ein Loch.', en: 'A plan! Hold on to it. Most people around here only have a hole.', hint: { de: 'Alle Aufgaben: Tablet ({k:inventory}), „Aufgaben“. Bis zu fünf kannst du anpinnen.', en: 'All tasks: tablet ({k:inventory}), “Tasks”. You can pin up to five.' } },
  } },
  { id: 'nacht', when: (s) => s.minute >= 22 * 60 && s.minute < 23.5 * 60, nodes: {
    a: { de: 'Hanne hier. Ich mache um Mitternacht zu. Wenn du noch etwas brauchst, beeil dich.', en: 'Hanne here. I close at midnight. If you still need something, hurry up.', ans: [{ de: 'Und was mache ich nachts?', en: 'And what do I do at night?', to: 'arbeit' }, { de: 'Gute Nacht, Hanne.', en: 'Good night, Hanne.', to: 'schlaf' }] },
    arbeit: { de: 'Weitergraben. Der Ankauf nimmt rund um die Uhr an, und nachts gibt es eigene Aufträge. Die lohnen sich, weil sonst keiner so verrückt ist.', en: 'Keep digging. The buyer takes goods around the clock, and there are special orders at night. They’re worth it, because nobody else is that crazy.' },
    schlaf: { de: 'Gute Nacht. Vor dem Laden steht eine Bank, da kannst du dich bis sechs ausruhen. Bequem ist sie nicht. Das ist Absicht.', en: 'Good night. There’s a bench in front of the shop where you can rest until six. It isn’t comfortable. That’s on purpose.' },
  } },
  { id: 'gleis', when: (s) => s.stats.soldKg >= 500 && s.conts.some((c) => c.id.startsWith('schubkarre')) && !s.stats.beltPit && !s.placed.some((p) => p.t === 'lore' || p.t === 'band'), nodes: {
    a: { de: 'Hanne hier. Du rennst jetzt zum hundertsten Mal mit deiner Schubkarre vorbei. Mir wird schon vom Zusehen schwindelig.', en: 'Hanne here. That’s the hundredth time you’ve run past with your wheelbarrow. I’m getting dizzy just watching.',
      ans: [{ de: 'Geht das auch einfacher?', en: 'Is there an easier way?', to: 'schiene' }, { de: 'Laufen hält fit.', en: 'Running keeps me fit.', to: 'fit' }] },
    schiene: { de: 'Gleis und Lore. Da passt ein Vielfaches deiner Karre rein, und Strom braucht sie auch nicht. Leg die Strecke von der Grube bis zur Annahme und schieb.', en: 'Track and a mine cart. It holds many times your wheelbarrow, and it needs no power. Lay the track from your pit to the drop pit and push.',
      hint: { de: 'Tablet ({k:inventory}), „Bauen“, Gruppe „Bahn“: Die Lore fasst 500 kg.', en: 'Tablet ({k:inventory}), “Build”, group “Railway”: the cart holds 500 kg.' } },
    fit: { de: 'Dann viel Spaß. Falls deine Beine irgendwann kündigen: Gleis und Lore. Da passt ein Vielfaches deiner Karre rein.', en: 'Have fun, then. If your legs ever hand in their notice: track and a mine cart. It holds many times your wheelbarrow.',
      hint: { de: 'Tablet ({k:inventory}), „Bauen“, Gruppe „Bahn“: Die Lore fasst 500 kg.', en: 'Tablet ({k:inventory}), “Build”, group “Railway”: the cart holds 500 kg.' } },
  } },
  { id: 'lore', when: has('lore'), nodes: {
    a: { de: 'Hanne hier. Ich höre da draußen etwas quietschen. Ist das deine erste Lore?', en: 'Hanne here. I can hear something squeaking out there. Is that your first mine cart?', ans: [{ de: 'Ja, und sie rollt!', en: 'Yes, and it rolls!', to: 'rollt' }, { de: 'Das Quietschen war ich.', en: 'The squeaking was me.', to: 'ich' }] },
    rollt: { de: 'Dann leg das Gleis bis zur Annahme und kipp sie dort aus. Eine Fuhre statt ganz vieler Wege. Nur stell dich nicht davor. Frag nicht, woher ich das weiß.', en: 'Then lay the track to the drop pit and tip it out there. One load instead of a great many walks. Just don’t stand in front of it. Don’t ask how I know.' },
    ich: { de: 'Dann trink etwas. Und die Lore schiebst du zur Annahme und kippst sie dort aus. Das schont die Gelenke. Deine, nicht ihre.', en: 'Then have a drink. And push the cart to the drop pit and tip it out there. It’s easier on the joints. Yours, not its.' },
  } },
  { id: 'band', when: (s) => !!s.stats.beltPit, nodes: {
    a: { de: 'Moment mal. Drüben in der Annahme landet Erde, und keiner trägt sie hin. Hast du etwa ein Förderband gebaut?', en: 'Wait a minute. Soil is landing in the drop pit over there, and nobody is carrying it. Did you build a conveyor belt?', ans: [{ de: 'Ab jetzt arbeitet die Mine für mich.', en: 'From now on the mine works for me.', to: 'chef' }, { de: 'Läuft das jetzt für immer?', en: 'Will it run forever now?', to: 'immer' }] },
    chef: { de: 'Das sagen sie alle. Dann bleibt das Band stehen, und wer rennt? Der Chef. Behalt den Strom im Auge.', en: 'That’s what they all say. Then the belt stops, and who comes running? The boss. Keep an eye on the power.' },
    immer: { de: 'Solange Strom da ist und jemand etwas drauflegt. Ein Band ist wie mein Laden. Ohne Nachschub steht man nur schön in der Gegend herum.', en: 'As long as there’s power and someone puts something on it. A belt is like my shop. Without supplies it just stands around looking pretty.' },
  } },
  { id: 'tief35', when: deep(35), nodes: {
    a: { de: 'Fünfunddreißig Meter! So tief war hier noch keiner. Außer dem Brunnenbauer, und der wollte gar nicht.', en: 'Thirty-five metres! Nobody has ever been that deep here. Except the well digger, and he didn’t mean to.', ans: [{ de: 'Was finde ich hier unten?', en: 'What will I find down here?', to: 'fund' }, { de: 'Mir geht es gut, danke.', en: 'I’m fine, thanks.', to: 'gut' }] },
    fund: { de: 'Sand, Kies und mit etwas Glück grüne Nester. Das ist Malachit, da steckt Kupfer drin. Nimm die Spitzhacke, eine Schaufel lacht der nur aus.', en: 'Sand, gravel and, with a bit of luck, green pockets. That’s malachite, there’s copper in it. Take the pickaxe, it just laughs at shovels.' },
    gut: { de: 'Danach habe ich gar nicht gefragt. Aber schön zu hören. Und halt nach grünem Gestein Ausschau, da steckt Kupfer drin.', en: 'I didn’t actually ask. But good to hear. And keep an eye out for green rock, there’s copper in it.' },
  } },
  { id: 'tief250', when: deep(250), nodes: {
    a: { de: 'Zweihundertfünfzig Meter. Hast du schon nasse Füße? Falls nicht, das kommt noch.', en: 'Two hundred and fifty metres. Are your feet wet yet? If not, they will be.', ans: [{ de: 'Was hilft gegen das Wasser?', en: 'What helps against the water?', to: 'pumpe' }, { de: 'Ich kann schwimmen.', en: 'I can swim.', to: 'schwimmen' }] },
    pumpe: { de: 'Eine Pumpe. Die braucht Strom und hält dir die Grube trocken. Ich habe zufällig welche da.', en: 'A pump. It needs power and keeps your pit dry. I happen to have some in stock.', hint: { de: 'Tablet ({k:inventory}), „Bauen“, Gruppe „Licht und Sicherheit“.', en: 'Tablet ({k:inventory}), “Build”, group “Light and safety”.' } },
    schwimmen: { de: 'Mit den Taschen voller Werkzeug? Nimm bitte eine Pumpe. Ich verliere ungern gute Kunden.', en: 'With your pockets full of tools? Please take a pump. I hate losing good customers.', hint: { de: 'Tablet ({k:inventory}), „Bauen“, Gruppe „Licht und Sicherheit“.', en: 'Tablet ({k:inventory}), “Build”, group “Light and safety”.' } },
  } },
  { id: 'tief450', when: deep(450), nodes: {
    a: { de: 'Vierhundertfünfzig Meter. Atme mal tief ein. Und? Das war vermutlich die letzte gute Luft.', en: 'Four hundred and fifty metres. Take a deep breath. Well? That was probably the last of the good air.', ans: [{ de: 'Was mache ich dagegen?', en: 'What do I do about it?', to: 'luft' }, { de: 'Danke für die Aufmunterung.', en: 'Thanks for cheering me up.', to: 'gern' }] },
    luft: { de: 'Stell einen Lüfter auf. Der braucht Strom, also denk an die Leitung. Und bleib in seiner Nähe.', en: 'Set up a fan. It needs power, so remember the cable. And stay close to it.' },
    gern: { de: 'Gern. Und stell einen Lüfter auf, dann rufe ich auch beim nächsten Mal noch jemanden an, der rangeht.', en: 'Any time. And set up a fan, so that there’s still someone to pick up when I call next time.' },
  } },
  { id: 'tief1000', when: deep(1000), nodes: {
    a: { de: 'Tausend Meter! Ich habe es eben dem ganzen Laden erzählt. Da war nur ich drin. Aber ich habe geklatscht.', en: 'A thousand metres! I just told everyone in the shop. It was only me. But I did applaud.', ans: [{ de: 'Wie weit ist es noch?', en: 'How much further is it?', to: 'weit' }, { de: 'Und wenn ich neu anfange?', en: 'What if I start over?', to: 'neu' }] },
    weit: { de: 'Noch zweitausend. Du hast also ein Drittel. Das schwere Drittel kommt erst noch, und das danach auch.', en: 'Two thousand more. So you’ve done a third. The hard third is still to come, and so is the one after that.' },
    neu: { de: 'Das geht ab jetzt. Du nimmst Kernsplitter mit und fängst stärker wieder an. Aber ehrlich? Ich will wissen, was da unten ist.', en: 'You can do that from now on. You take core shards with you and start again stronger. But honestly? I want to know what’s down there.' },
  } },
  { id: 'kern', when: (s) => (s.stats.coreSold || 0) > 0, nodes: {
    a: { de: 'Hanne hier. Drüben im Ankauf liegt Kernmetall. Echtes Kernmetall. Ich muss mich kurz setzen.', en: 'Hanne here. There’s core metal over at the buyer’s. Real core metal. I need to sit down for a moment.', ans: [{ de: 'Dein Vater hatte recht.', en: 'Your father was right.', to: 'vater' }, { de: 'Und was kommt danach?', en: 'And what comes after that?', to: 'danach' }] },
    vater: { de: 'Ja. Man musste nur tief genug graben. Das hänge ich mir über die Kasse. Danke dir. Wirklich.', en: 'Yes. You just had to dig deep enough. I’m going to hang that above the till. Thank you. Really.' },
    danach: { de: 'Danach geht es wieder nach oben, auf der anderen Seite. Und da habe ich keine Filiale. Komm lieber zurück. Und danke, wirklich.', en: 'After that it’s up again, on the other side. And I don’t have a branch there. Better come back. And thank you, really.' },
  } },
  // after the victory window (100 kg of core metal sold): she congratulates, once
  { id: 'sieg', when: (s) => !!s.won, nodes: {
    a: { de: 'Hanne hier. Hundert Kilo Kernmetall. Der Ankauf hat mich eben gefragt, ob seine Waage kaputt ist. Ist sie nicht. Du hast es geschafft. Herzlichen Glückwunsch.', en: 'Hanne here. A hundred kilos of core metal. The buyer just asked me if his scales are broken. They aren’t. You did it. Congratulations.',
      ans: [{ de: 'Ohne dich hätte ich das nicht geschafft.', en: 'I couldn’t have done it without you.', to: 'dank' }, { de: 'Und was mache ich jetzt?', en: 'And what do I do now?', to: 'jetzt' }] },
    dank: { de: 'Stimmt. Irgendwer musste dir ja die Eimer verkaufen. Aber gegraben hast du. Ich habe eine Torte besorgt. Eine kleine. Mein bester Kunde ist gerade fertig geworden, da muss ich sparen.', en: 'True. Somebody had to sell you the buckets. But you did the digging. I got a cake. A small one. My best customer has just finished, so I have to save money.', ans: [{ de: 'Ich komme vorbei.', en: 'I’ll come over.', to: 'ende' }] },
    jetzt: { de: 'Erst mal hinsetzen. Die Bank vor dem Laden kennst du ja. Danach gräbst du weiter oder fängst ganz von vorn an. Alte Blechdosen gibt es genug.', en: 'Sit down first. You know the bench in front of the shop. After that you keep digging or start all over again. There are plenty of old tin cans.', ans: [{ de: 'Bis bald, Hanne.', en: 'See you soon, Hanne.', to: 'ende' }] },
    ende: { de: 'Bis bald. Und falls jemand fragt: Das Loch war schon da.', en: 'See you soon. And if anyone asks: the hole was already there.' },
  } },
];
