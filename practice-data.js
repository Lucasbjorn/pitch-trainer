// practice-data.js — data + pure helpers for the practice modules (not ear training).
//   • Key of the week: one key per week (Mon–Sun), A major first (week 1 also takes
//     in the weekend before it), then the hard keys, then the rest. Relative minor.
//   • Bach chorales (bach-chorales.com key index), Alan Broadbent's "Jazz Scales for
//     Chords" (9 scale types), and piano-forward pop songs by key.
// Pure, so it's unit-tested (tools/test-cal-analysis.mjs).

// Note names everywhere in the training hub: flats, except F# (Lucas, Nov 13).
export const NAME = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const PCN = NAME;
// Spelled major scales (the names a pianist reads), keyed by tonic.
export const MAJOR = {
  C: ["C", "D", "E", "F", "G", "A", "B"], G: ["G", "A", "B", "C", "D", "E", "F#"], D: ["D", "E", "F#", "G", "A", "B", "C#"],
  A: ["A", "B", "C#", "D", "E", "F#", "G#"], E: ["E", "F#", "G#", "A", "B", "C#", "D#"], B: ["B", "C#", "D#", "E", "F#", "G#", "A#"],
  "F#": ["F#", "G#", "A#", "B", "C#", "D#", "E#"], Db: ["Db", "Eb", "F", "Gb", "Ab", "Bb", "C"], Ab: ["Ab", "Bb", "C", "Db", "Eb", "F", "G"],
  Eb: ["Eb", "F", "G", "Ab", "Bb", "C", "D"], Bb: ["Bb", "C", "D", "Eb", "F", "G", "A"], F: ["F", "G", "A", "Bb", "C", "D", "E"],
};
const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const pcOfName = (n) => (((LETTER[n[0]] + (n.slice(1).match(/#/g) || []).length - (n.slice(1).match(/b/g) || []).length) % 12) + 12) % 12;

// Week 1 = Fri 13 Nov 2026 (this weekend) through Sun 22 Nov; then Monday weeks.
export const KEY_ORDER = ["A", "E", "F#", "B", "D", "Ab", "Eb", "Db", "G", "Bb", "F", "C"];
export const KEY_WEEK1 = "2026-11-13", KEY_WEEK2 = "2026-11-23";
const dayNum = (d) => Math.floor(Date.parse(`${d}T00:00:00Z`) / 86400000);
export function keyOfWeek(dateStr, override = null) {
  const d = dayNum(dateStr), w2 = dayNum(KEY_WEEK2);
  const week = d < w2 ? 0 : Math.floor((d - w2) / 7) + 1;
  const start = week === 0 ? KEY_WEEK1 : new Date((w2 + (week - 1) * 7) * 86400000).toISOString().slice(0, 10);
  const end = new Date((week === 0 ? w2 - 1 : w2 + (week - 1) * 7 + 6) * 86400000).toISOString().slice(0, 10);
  const tonic = override || KEY_ORDER[week % KEY_ORDER.length], scale = MAJOR[tonic].map((n) => NAME[pcOfName(n)]);
  const day = Math.max(0, d - dayNum(start));
  return { week: week + 1, start, end, tonic, pc: pcOfName(tonic), scale, minor: `${scale[5]}m`, minorPc: pcOfName(scale[5]),
    label: `${tonic} major / ${scale[5]} minor`, day, anchorName: scale[day % 7], anchorPc: pcOfName(scale[day % 7]), degree: (day % 7) + 1 };
}

// Alan Broadbent, "Jazz Scales for Chords" (NYU handout): the 9 chord-scales, placed
// on I, ii and V of a key. Three a day, so all nine come round every three days.
export const ALAN_SCALES = [
  { deg: 0, chord: "Δ7(#11)", name: "lydian" }, { deg: 1, chord: "m7", name: "dorian" }, { deg: 1, chord: "m6 / m(Δ7)", name: "melodic minor" },
  { deg: 1, chord: "m7(b5)", name: "locrian ♮2" }, { deg: 4, chord: "7(#11)", name: "lydian dominant" }, { deg: 4, chord: "7(b9)", name: "half-whole diminished" },
  { deg: 4, chord: "7(#9)", name: "altered" }, { deg: 0, chord: "°7", name: "whole-half diminished" }, { deg: 0, chord: "7(#5)", name: "whole tone" },
];
export function scalesForDay(tonic, dayIndex) {
  const sc = (MAJOR[tonic] || MAJOR.C).map((n) => NAME[pcOfName(n)]), i0 = ((dayIndex % 3) + 3) % 3 * 3;
  return ALAN_SCALES.slice(i0, i0 + 3).map((x) => ({ ...x, label: `${sc[x.deg]}${x.chord}`, name: x.name }));
}

// Piano-forward pop songs with their usual key (from memory — check before relying on it).
export const POP_SONGS = [
  ["Someone Like You", "Adele", "A", "M"], ["Lady Madonna", "The Beatles", "A", "M"], ["No One", "Alicia Keys", "E", "M"], ["Isn't She Lovely", "Stevie Wonder", "C#", "m"],
  ["Superstition", "Stevie Wonder", "Eb", "m"], ["I Wish", "Stevie Wonder", "Eb", "m"], ["Sir Duke", "Stevie Wonder", "B", "M"], ["You Are the Sunshine of My Life", "Stevie Wonder", "B", "M"],
  ["A Thousand Miles", "Vanessa Carlton", "B", "M"], ["Just the Way You Are", "Billy Joel", "D", "M"], ["Everybody Wants to Rule the World", "Tears for Fears", "D", "M"], ["Us and Them", "Pink Floyd", "D", "M"],
  ["All of Me", "John Legend", "Ab", "M"], ["Viva la Vida", "Coldplay", "Ab", "M"], ["Somebody to Love", "Queen", "Ab", "M"], ["Hello", "Adele", "F", "m"],
  ["Your Song", "Elton John", "Eb", "M"], ["Clocks", "Coldplay", "Eb", "M"], ["Fix You", "Coldplay", "Eb", "M"], ["Martha My Dear", "The Beatles", "Eb", "M"],
  ["Rolling in the Deep", "Adele", "C", "m"], ["Someone You Loved", "Lewis Capaldi", "Db", "M"], ["Bennie and the Jets", "Elton John", "G", "M"], ["If I Ain't Got You", "Alicia Keys", "G", "M"],
  ["Shallow", "Lady Gaga & Bradley Cooper", "G", "M"], ["Fallin'", "Alicia Keys", "E", "m"], ["Breathe", "Pink Floyd", "E", "m"], ["Bohemian Rhapsody", "Queen", "Bb", "M"],
  ["Drivers License", "Olivia Rodrigo", "Bb", "M"], ["Make You Feel My Love", "Adele", "Bb", "M"], ["Rocket Man", "Elton John", "Bb", "M"], ["Hey Jude", "The Beatles", "F", "M"],
  ["Don't Stop Me Now", "Queen", "F", "M"], ["The Scientist", "Coldplay", "F", "M"], ["Easy on Me", "Adele", "F", "M"], ["Set Fire to the Rain", "Adele", "D", "m"],
  ["Piano Man", "Billy Joel", "C", "M"], ["Let It Be", "The Beatles", "C", "M"], ["Imagine", "John Lennon", "C", "M"], ["Tiny Dancer", "Elton John", "C", "M"],
  ["New York State of Mind", "Billy Joel", "C", "M"], ["Hallelujah", "Leonard Cohen / Jeff Buckley", "C", "M"],
].map(([t, a, k, m]) => ({ title: t, artist: a, key: NAME[pcOfName(k)], minor: m === "m", pc: pcOfName(k) }));
// Songs in the key of the week: its major, or its relative minor.
export const popInKey = (kw) => POP_SONGS.filter((s) => (s.minor ? s.pc === kw.minorPc : s.pc === kw.pc));

// Bach chorales: [BWV, page, Riemenschneider no. | null, title, tonic, "M"|"m"].
export const CHORALE_BASE = "https://www.bach-chorales.com/";
export const CHORALES = [
  ["1.6", "BWV0001_6.htm", null, "Wie schön leuchtet der Morgenstern", "F", "M"],
  ["2.6", "BWV0002_6.htm", 262, "Ach Gott, vom Himmel sieh darein", "G", "m"],
  ["3.6", "BWV0003_6.htm", null, "Herr Jesu Christ, meins Lebens Licht (melody #2)", "A", "M"],
  ["4.8", "BWV0004_8.htm", null, "Christ lag in Todesbanden", "E", "m"],
  ["5.7", "BWV0005_7.htm", 304, "Wo soll ich fliehen hin", "G", "m"],
  ["6.6", "BWV0006_6.htm", 72, "Erhalt uns, Herr, bei deinem Wort", "G", "m"],
  ["7.7", "BWV0007_7.htm", null, "Christ unser Herr zum Jordan kam", "E", "m"],
  ["8.6", "BWV0008_6.htm", 43, "Liebster Gott, wenn werd ich sterben", "E", "M"],
  ["9.7", "BWV0009_7.htm", 290, "Es ist das Heil uns kommen her", "E", "M"],
  ["10.7", "BWV0010_7.htm", 358, "Meine Seele erhebt den Herren [The German Magnificat]", "G", "m"],
  ["11.6", "BWV0011_6.htm", 343, "Ermuntre dich, mein schwacher Geist", "D", "M"],
  ["12.7", "BWV0012_7.htm", null, "Was Gott tut, das ist wohlgetan", "Bb", "M"],
  ["13.6", "BWV0013_6.htm", 103, "O Welt, ich muss dich lassen", "Bb", "M"],
  ["14.5", "BWV0014_5.htm", 182, "Wär Gott nicht mit uns diese Zeit", "G", "m"],
  ["16.6", "BWV0016_6.htm", 99, "Helft mir Gotts Güte preisen", "A", "m"],
  ["17.7", "BWV0017_7.htm", 7, "Nun lob, mein Seel, den Herren", "A", "M"],
  ["18.5", "BWV0018_5.htm", null, "Durch Adams Fall ist ganz verderbt", "G", "m"],
  ["19.7", "BWV0019_7.htm", 298, "Freu dich sehr, o meine Seele", "C", "M"],
  ["20.7=20.11", "BWV0020_7_11.htm", 26, "O Ewigkeit, du Donnerwort", "F", "M"],
  ["22.5", "BWV0022_5.htm", null, "Herr Christ, der einge Gottessohn", "Bb", "M"],
  ["24.6", "BWV0024_6.htm", 337, "O Gott, du frommer Gott (melody #2)", "F", "M"],
  ["25.6", "BWV0025_6.htm", null, "Freu dich sehr, o meine Seele", "C", "M"],
  ["26.6", "BWV0026_6.htm", 48, "Ach wie flüchtig, ach wie nichtig", "A", "m"],
  ["27.6", "BWV0027_6.htm", 150, "Welt, ade! Ich bin dein müde", "Bb", "M"],
  ["28.6", "BWV0028_6.htm", null, "Helft mir Gotts Güte preisen", "A", "m"],
  ["29.8", "BWV0029_8.htm", 116, "Nun lob, mein Seel, den Herren", "D", "M"],
  ["30.6", "BWV0030_6.htm", null, "Freu dich sehr, o meine Seele", "A", "M"],
  ["31.9", "BWV0031_9.htm", null, "Wenn mein Stündlein vorhanden ist", "C", "M"],
  ["32.6", "BWV0032_6.htm", 29, "Freu dich sehr, o meine Seele", "G", "M"],
  ["33.6", "BWV0033_6.htm", 13, "Allein zu dir, Herr Jesu Christ", "A", "m"],
  ["36.4", "BWV0036_4.htm", null, "Wie schön leuchtet der Morgenstern", "D", "M"],
  ["36.8", "BWV0036_8.htm", 28, "Nun komm, der Heiden Heiland", "B", "m"],
  ["37.6", "BWV0037_6.htm", 341, "Ich dank dir, lieber Herre", "A", "M"],
  ["38.6", "BWV0038_6.htm", 10, "Aus tiefer Not schrei ich zu dir", "A", "m"],
  ["39.7", "BWV0039_7.htm", null, "Freu dich sehr, o meine Seele", "Bb", "M"],
  ["40.3", "BWV0040_3.htm", 321, "Wir Christenleut habn jetzund Freud", "G", "m"],
  ["40.6", "BWV0040_6.htm", 142, "Eine Hoffnung stehe feste", "D", "m"],
  ["40.8", "BWV0040_8.htm", 8, "Freuet euch, ihr Christen alle", "F", "m"],
  ["41.6", "BWV0041_6.htm", 11, "Jesu, nun sei gepreiset", "C", "M"],
  ["42.7", "BWV0042_7.htm", null, "Verleih uns Frieden gnädiglich", "F#", "m"],
  ["43.11", "BWV0043_11.htm", 102, "Ermuntre dich, mein schwacher Geist", "G", "M"],
  ["44.7", "BWV0044_7.htm", 355, "O Welt, ich muss dich lassen", "Bb", "M"],
  ["45.7", "BWV0045_7.htm", 85, "O Gott, du frommer Gott (#3)", "E", "M"],
  ["46.6", "BWV0046_6.htm", 82, "O großer Gott von Macht", "G", "m"],
  ["47.5", "BWV0047_5.htm", 94, "Warum betrübst du dich, mein Herz", "G", "m"],
  ["48.3", "BWV0048_3.htm", 279, "Ach Gott und Herr", "Bb", "M"],
  ["48.7", "BWV0048_7.htm", 266, "Herr Jesu Christ, du höchstes Gut", "G", "m"],
  ["52.6", "BWV0052_6.htm", null, "In dich hab ich gehoffet, Herr", "F", "M"],
  ["55.5", "BWV0055_5.htm", 95, "Werde munter mein Gemüte", "Bb", "M"],
  ["56.5", "BWV0056_5.htm", 87, "Du geballtes Weltgebäude", "C", "m"],
  ["57.8", "BWV0057_8.htm", 90, "Hast du denn, Jesu, dein Angesicht gänzlich verborgen", "Bb", "M"],
  ["59.3", "BWV0059_3.htm", null, "Komm, Heiliger Geist, Herre Gott", "G", "M"],
  ["60.5", "BWV0060_5.htm", 216, "Es ist genug", "A", "M"],
  ["62.6", "BWV0062_6.htm", null, "Nun komm, der Heiden Heiland", "B", "m"],
  ["64.4", "BWV0064_4.htm", 255, "O Gott, du frommer Gott (melody #3)", "D", "M"],
  ["65.2", "BWV0065_2.htm", 12, "Ein Kind geborn zu Bethlehem", "A", "m"],
  ["65.7", "BWV0065_7.htm", 41, "Was mein Gott will, das gscheh allzeit", "A", "m"],
  ["66.6", "BWV0066_6.htm", null, "Christ ist erstanden", "F#", "m"],
  ["67.4", "BWV0067_4.htm", null, "Erschienen ist der herrlich Tag", "F#", "m"],
  ["67.7", "BWV0067_7.htm", 42, "Du Friedefürst, Herr Jesu Christ", "A", "M"],
  ["69.6", "BWV0069_6.htm", 333, "Es woll uns Gott genädig sein", "D", "M"],
  ["69a.6", "BWV0069a_6.htm", 293, "Was Gott tut, das ist wohlgetan", "G", "M"],
  ["70.7", "BWV0070_7.htm", null, "Freu dich sehr, o meine Seele", "G", "M"],
  ["70.11", "BWV0070_11.htm", 348, "Meinen Jesum lass ich nicht", "C", "M"],
  ["72.6", "BWV0072_6.htm", null, "Was mein Gott will, das gscheh allzeit", "A", "m"],
  ["73.5", "BWV0073_5.htm", null, "Von Gott will ich nicht lassen", "C", "m"],
  ["74.8", "BWV0074_8.htm", 370, "Kommt her zu mir, spricht Gottes Sohn", "A", "m"],
  ["75.7=75.14", "BWV0075_7_14.htm", null, "Was Gott tut, das ist wohlgetan", "G", "M"],
  ["76.7=76.14", "BWV0076_7_14.htm", null, "Es woll uns Gott genädig sein", "A", "m"],
  ["77.6", "BWV0077_6.htm", 253, "Ach Gott, vom Himmel sieh darein", "G", "m"],
  ["78.7", "BWV0078_7.htm", 297, "Jesu, der du meine Seele", "G", "m"],
  ["79.3", "BWV0079_3.htm", null, "Nun danket alle Gott", "G", "M"],
  ["79.6", "BWV0079_6.htm", null, "Nun lasst uns Gott dem Herren", "G", "M"],
  ["80.8", "BWV0080_8.htm", 273, "Ein feste Burg ist unser Gott", "D", "M"],
  ["81.7", "BWV0081_7.htm", 324, "Jesu, meine Freude", "E", "m"],
  ["83.5", "BWV0083_5.htm", 325, "Mit Fried und Freud ich fahr dahin", "D", "m"],
  ["84.5", "BWV0084_5.htm", 112, "Wer nur den lieben Gott lässt walten", "B", "m"],
  ["85.6", "BWV0085_6.htm", 122, "Ist Gott mein Schild und Helfersmann", "C", "m"],
  ["86.6", "BWV0086_6.htm", 4, "Es ist das Heil uns kommen her", "E", "M"],
  ["87.7", "BWV0087_7.htm", 96, "Jesu, meine Freude", "D", "m"],
  ["88.7", "BWV0088_7.htm", 104, "Wer nur den lieben Gott lässt walten", "B", "m"],
  ["89.6", "BWV0089_6.htm", 281, "Wo soll ich fliehen hin", "G", "m"],
  ["90.5", "BWV0090_5.htm", 267, "Vater unser im Himmelreich", "D", "m"],
  ["91.6", "BWV0091_6.htm", 51, "Gelobet seist du, Jesu Christ", "G", "M"],
  ["92.9", "BWV0092_9.htm", null, "Was mein Gott will, das gscheh allzeit", "B", "m"],
  ["93.7", "BWV0093_7.htm", null, "Wer nur den lieben Gott lässt walten", "C", "m"],
  ["94.8", "BWV0094_8.htm", 291, "O Gott, du frommer Gott (melody #3)", "D", "M"],
  ["95.7", "BWV0095_7.htm", null, "Wenn mein Stündlein vorhanden ist", "G", "M"],
  ["96.6", "BWV0096_6.htm", 303, "Herr Christ, der einge Gottessohn", "F", "M"],
  ["97.9", "BWV0097_9.htm", null, "O Welt, ich muss dich lassen", "Bb", "M"],
  ["99.6", "BWV0099_6.htm", null, "Was Gott tut, das ist wohlgetan", "G", "M"],
  ["100.6", "BWV0100_6.htm", null, "Was Gott tut, das ist wohlgetan", "G", "M"],
  ["101.7", "BWV0101_7.htm", 292, "Vater unser im Himmelreich", "D", "m"],
  ["102.7", "BWV0102_7.htm", 110, "Vater unser im Himmelreich", "C", "m"],
  ["103.6", "BWV0103_6.htm", null, "Was mein Gott will, das gscheh allzeit", "B", "m"],
  ["104.6", "BWV0104_6.htm", null, "Allein Gott in der Höh sei Ehr", "A", "M"],
  ["105.6", "BWV0105_6.htm", null, "Jesu, der du meine Seele", "G", "m"],
  ["107.7", "BWV0107_7.htm", null, "Von Gott will ich nicht lassen", "B", "m"],
  ["108.6", "BWV0108_6.htm", 45, "Kommt her zu mir, spricht Gottes Sohn", "B", "m"],
  ["110.7", "BWV0110_7.htm", 55, "Wir Christenleut habn jetzund Freud", "B", "m"],
  ["111.6", "BWV0111_6.htm", null, "Was mein Gott will, das gscheh allzeit", "A", "m"],
  ["112.5", "BWV0112_5.htm", null, "Allein Gott in der Höh sei Ehr", "G", "M"],
  ["113.1", "BWV0113_1.htm", null, "Herr Jesu Christ, du höchstes Gut", "B", "m"],
  ["113.8", "BWV0113_8.htm", 294, "Herr Jesu Christ, du höchstes Gut", "B", "m"],
  ["114.7", "BWV0114_7.htm", 301, "Wo Gott der Herr nicht bei uns hält", "G", "m"],
  ["115.6", "BWV0115_6.htm", null, "Straf mich nicht in deinem Zorn", "G", "M"],
  ["116.6", "BWV0116_6.htm", null, "Du Friedefürst, Herr Jesu Christ", "A", "M"],
  ["117.4=117.9", "BWV0117_4_9.htm", null, "Es ist das Heil uns kommen her", "G", "M"],
  ["119.9", "BWV0119_9.htm", null, "Herr Gott, dich loben wir", "C", "M"],
  ["120.6", "BWV0120_6.htm", null, "Herr Gott, dich loben wir", "D", "M"],
  ["120a.8", "BWV0120a_8.htm", null, "Hast du denn, Jesu, dein Angesicht gänzlich verborgen", "D", "M"],
  ["121.6", "BWV0121_6.htm", 56, "Christum wir sollen loben schon", "B", "m"],
  ["122.6", "BWV0122_6.htm", null, "Das neugeborne Kindelein", "G", "m"],
  ["123.6", "BWV0123_6.htm", 194, "Liebster Immanuel, Herzog der Frommen", "B", "m"],
  ["124.6", "BWV0124_6.htm", null, "Meinen Jesum lass ich nicht", "E", "M"],
  ["125.6", "BWV0125_6.htm", null, "Mit Fried und Freud ich fahr dahin", "E", "m"],
  ["126.6", "BWV0126_6.htm", null, "Verleih uns Frieden gnädiglich", "A", "m"],
  ["127.5", "BWV0127_5.htm", 284, "Wenn einer schon ein Haus aufbaut", "F", "M"],
  ["128.5", "BWV0128_5.htm", null, "O Gott, du frommer Gott (melody #3)", "G", "M"],
  ["129.5", "BWV0129_5.htm", null, "O Gott, du frommer Gott (melody #3)", "D", "M"],
  ["130.6", "BWV0130_6.htm", null, "Herr Gott, dich loben alle wir", "C", "M"],
  ["133.6", "BWV0133_6.htm", 60, "O Gott, du frommer Gott (melody #4)", "D", "M"],
  ["135.6", "BWV0135_6.htm", null, "Befiehl du deine Wege (melody #1)", "A", "m"],
  ["136.6", "BWV0136_6.htm", 331, "Wo soll ich fliehen hin", "B", "m"],
  ["137.5", "BWV0137_5.htm", null, "Hast du denn, Jesu, dein Angesicht gänzlich verborgen", "C", "M"],
  ["139.6", "BWV0139_6.htm", null, "Machs mit mir, Gott, nach deiner Güt", "E", "M"],
  ["140.7", "BWV0140_7.htm", 179, "Wachet auf, ruft uns die Stimme", "Eb", "M"],
  ["144.3", "BWV0144_3.htm", 65, "Was Gott tut, das ist wohlgetan", "G", "M"],
  ["144.6", "BWV0144_6.htm", 265, "Was mein Gott will, das gscheh allzeit", "B", "m"],
  ["145a", "BWV0145a.htm", 338, "Jesus, meine Zuversicht", "D", "M"],
  ["145.5", "BWV0145_5.htm", null, "Erschienen ist der herrlich Tag", "F#", "m"],
  ["146.8", "BWV0146_8.htm", null, "Werde munter, mein Gemüte", "F", "M"],
  ["147.6=147.10", "BWV0147_6_10.htm", null, "Werde munter, mein Gemüte", "G", "M"],
  ["148.6", "BWV0148_6.htm", null, "Wo soll ich fliehen hin", "F#", "m"],
  ["149.7", "BWV0149_7.htm", null, "Herzlich lieb hab ich dich, o Herr", "C", "M"],
  ["151.5", "BWV0151_5.htm", 54, "Kommt her, ihr lieben Schwesterlein", "G", "M"],
  ["153.1", "BWV0153_1.htm", 3, "Ach Gott, vom Himmel sieh darein", "A", "m"],
  ["153.5", "BWV0153_5.htm", 21, "Befiehl du deine Wege (melody #1)", "A", "m"],
  ["153.9", "BWV0153_9.htm", 217, "Herr Jesu Christ, meins Lebens Licht (melody #2)", "C", "M"],
  ["154.3", "BWV0154_3.htm", 233, "Werde munter, mein Gemüte", "A", "M"],
  ["154.8", "BWV0154_8.htm", 152, "Meinen Jesum lass ich nicht", "D", "M"],
  ["155.5", "BWV0155_5.htm", 335, "Es ist das Heil uns kommen her", "F", "M"],
  ["156.6", "BWV0156_6.htm", 317, "Aus tiefer Not schrei ich zu dir (melody #2)", "C", "M"],
  ["157.5", "BWV0157_5.htm", null, "Meinen Jesum lass ich nicht", "D", "M"],
  ["158.4", "BWV0158_4.htm", null, "Christ lag in Todesbanden", "E", "m"],
  ["159.5", "BWV0159_5.htm", 61, "Jesu Kreuz, Leiden und Pein", "Eb", "M"],
  ["161.6", "BWV0161_6.htm", 270, "Befiehl du deine Wege (melody #1)", "A", "m"],
  ["162.6", "BWV0162_6.htm", null, "Alle Menschen müssen sterben (melody #1)", "A", "m"],
  ["164.6", "BWV0164_6.htm", 101, "Herr Christ, der einge Gottessohn", "Bb", "M"],
  ["165.6", "BWV0165_6.htm", null, "Nun lasst uns Gott, dem Herren", "G", "M"],
  ["166.6", "BWV0166_6.htm", 204, "Wer nur den lieben Gott lässt walten", "G", "m"],
  ["167.5", "BWV0167_5.htm", null, "Nun lob, mein Seel, den Herren", "G", "M"],
  ["168.6", "BWV0168_6.htm", 92, "Herr Jesu Christ, du höchstes Gut", "B", "m"],
  ["169.7", "BWV0169_7.htm", 97, "Nun bitten wir den Heiligen Geist", "A", "M"],
  ["171.6", "BWV0171_6.htm", null, "Jesu, nun sei gepreiset", "D", "M"],
  ["172.6", "BWV0172_6.htm", 323, "Wie schön leuchtet der Morgenstern", "F", "M"],
  ["174.5", "BWV0174_5.htm", 58, "Herzlich lieb hab ich dich, o Herr", "D", "M"],
  ["175.7", "BWV0175_7.htm", null, "Komm, Heiliger Geist, Herre Gott", "G", "M"],
  ["176.6", "BWV0176_6.htm", 119, "Christ unser Herr zum Jordan kam", "C", "m"],
  ["177.5", "BWV0177_5.htm", null, "Ich ruf zu dir, Herr Jesu Christ", "G", "m"],
  ["178.7", "BWV0178_7.htm", null, "Wo Gott der Herr nicht bei uns hält", "A", "m"],
  ["179.6", "BWV0179_6.htm", 339, "Wer nur den lieben Gott lässt walten", "A", "m"],
  ["180.7", "BWV0180_7.htm", null, "Schmücke dich, o liebe Seele", "F", "M"],
  ["183.5", "BWV0183_5.htm", 123, "Helft mir Gotts Güte preisen", "A", "m"],
  ["184.5", "BWV0184_5.htm", null, "O Herre Gott, dein göttlich Wort", "D", "M"],
  ["185.6", "BWV0185_6.htm", null, "Ich ruf zu dir, Herr Jesu Christ", "F#", "m"],
  ["187.7", "BWV0187_7.htm", 109, "Da Christus geboren war", "G", "m"],
  ["188.6", "BWV0188_6.htm", null, "Wo soll ich fliehen hin", "A", "m"],
  ["190.7", "BWV0190_7.htm", 327, "Jesu, nun sei gepreiset", "D", "M"],
  ["194.06", "BWV0194_6.htm", null, "Freu dich sehr, o meine Seele", "Bb", "M"],
  ["194.12", "BWV0194_12.htm", null, "Nun lasst uns Gott dem Herren", "Bb", "M"],
  ["195.6", "BWV0195_6.htm", null, "Kommt her, ihr lieben Schwesterlein", "G", "M"],
  ["197.05", "BWV0197_5.htm", 84, "Nun bitten wir den Heiligen Geist", "A", "M"],
  ["197.10", "BWV0197_10.htm", 62, "Wer nur den lieben Gott lässt walten", "B", "m"],
  ["197a.7", "BWV0197a_7.htm", null, "O Gott, du frommer Gott (melody #3)", "D", "M"],
  ["226.2", "BWV0226_2.htm", null, "Komm, Heiliger Geist, Herre Gott", "Bb", "M"],
  ["227.1=227.11", "BWV0227_1_11.htm", 263, "Jesu, meine Freude", "E", "m"],
  ["227.3", "BWV0227_3.htm", null, "Jesu, meine Freude", "E", "m"],
  ["227.7", "BWV0227_7.htm", 283, "Jesu, meine Freude", "E", "m"],
  ["229.2", "BWV0229_2.htm", null, "Komm, Jesu, komm", "G", "m"],
  ["244.03", "BWV0244_3.htm", 78, "Herzliebster Jesu, was hast du verbrochen", "B", "m"],
  ["244.10", "BWV0244_10.htm", 117, "O Welt, ich muss dich lassen", "Ab", "M"],
  ["244.15", "BWV0244_15.htm", null, "Befiehl du deine Wege (melody #1)", "E", "M"],
  ["244.17", "BWV0244_17.htm", null, "Befiehl du deine Wege (melody #1)", "Eb", "M"],
  ["244.25", "BWV0244_25.htm", 115, "Was mein Gott will, das gscheh allzeit", "B", "m"],
  ["244b.29", "BWV0244b_29.htm", null, "Meinen Jesum lass ich nicht", "E", "M"],
  ["244.32", "BWV0244_32.htm", 118, "In dich hab ich gehoffet, Herr", "Bb", "M"],
  ["244.37", "BWV0244_37.htm", 50, "O Welt, ich muss dich lassen", "F", "M"],
  ["244.40", "BWV0244_40.htm", 121, "Werde munter, mein Gemüte", "A", "M"],
  ["244.44", "BWV0244_44.htm", 80, "Befiehl du deine Wege (melody #1)", "D", "M"],
  ["244.46", "BWV0244_46.htm", 105, "Herzliebster Jesu, was hast du verbrochen", "B", "m"],
  ["244.54", "BWV0244_54.htm", 74, "Befiehl du deine Wege (melody #1)", "F", "M"],
  ["244.62", "BWV0244_62.htm", null, "Befiehl du deine Wege (melody #1)", "A", "m"],
  ["245.03", "BWV0245_3.htm", 59, "Herzliebster Jesu, was hast du verbrochen", "G", "m"],
  ["245.05", "BWV0245_5.htm", null, "Vater unser im Himmelreich", "D", "m"],
  ["245.11", "BWV0245_11.htm", 63, "O Welt, ich muss dich lassen", "A", "M"],
  ["245.14", "BWV0245_14.htm", 83, "Jesu Kreuz, Leiden und Pein", "A", "M"],
  ["245.15", "BWV0245_15.htm", 81, "Christus, der uns selig macht", "A", "m"],
  ["245.17", "BWV0245_17.htm", 111, "Herzliebster Jesu, was hast du verbrochen", "A", "m"],
  ["245.22", "BWV0245_22.htm", 310, "Machs mit mir, Gott, nach deiner Güt", "E", "M"],
  ["245.26", "BWV0245_26.htm", 108, "Valet will ich dir geben", "Eb", "M"],
  ["245.28", "BWV0245_28.htm", 106, "Jesu Kreuz, Leiden und Pein", "A", "M"],
  ["245.37", "BWV0245_37.htm", 113, "Christus, der uns selig macht", "Bb", "m"],
  ["245.40", "BWV0245_40.htm", 107, "Herzlich lieb hab ich dich, o Herr", "Eb", "M"],
  ["248.05", "BWV0248_5.htm", 345, "Befiehl du deine Wege (melody #1)", "A", "m"],
  ["248.09", "BWV0248_9.htm", 46, "Vom Himmel hoch da komm ich her", "D", "M"],
  ["248.12", "BWV0248_12.htm", null, "Ermuntre dich, mein schwacher Geist", "G", "M"],
  ["248.17", "BWV0248_17.htm", null, "Vom Himmel hoch, da komm ich her", "C", "M"],
  ["248.23", "BWV0248_23.htm", 344, "Vom Himmel hoch, da komm ich her", "G", "M"],
  ["248.28", "BWV0248_28.htm", null, "Gelobet seist du, Jesu Christ", "D", "M"],
  ["248.33", "BWV0248_33.htm", 139, "Warum sollt ich mich denn grämen", "G", "M"],
  ["248.35", "BWV0248_35.htm", 360, "Wir Christenleut habn jetzund Freud", "F#", "m"],
  ["248.42", "BWV0248_42.htm", 368, "Hilf, Herr Jesu, lass gelingen (melody #2)", "F", "M"],
  ["248.46", "BWV0248_46.htm", 77, "In dich hab ich gehoffet, Herr", "A", "M"],
  ["248.53", "BWV0248_53.htm", 35, "Gott des Himmels und der Erden", "A", "M"],
  ["248.59", "BWV0248_59.htm", 362, "Nun freut euch, lieben Christen gmein (melody #2)", "G", "M"],
  ["248.64", "BWV0248_64.htm", null, "Befiehl du deine Wege (melody #1)", "D", "M"],
  ["250", "BWV0250.htm", 347, "Was Gott tut, das ist wohlgetan", "G", "M"],
  ["251", "BWV0251.htm", 329, "Es ist das Heil uns kommen her", "G", "M"],
  ["252", "BWV0252.htm", 330, "Nun danket alle Gott", "G", "M"],
  ["253", "BWV0253.htm", 177, "Danket dem Herrn, heut und allzeit", "A", "M"],
  ["254", "BWV0254.htm", 186, "Ach Gott, erhör mein Seufzen und Wehklagen", "D", "m"],
  ["255", "BWV0255.htm", 40, "Ach Gott und Herr", "C", "M"],
  ["256", "BWV0256.htm", 31, "Wo Gott der Herr nicht bei uns hält", "A", "m"],
  ["257", "BWV0257.htm", 285, "Wo Gott der Herr nicht bei uns hält", "A", "m"],
  ["258", "BWV0258.htm", 336, "Wo Gott der Herr nicht bei uns hält", "B", "m"],
  ["259", "BWV0259.htm", 39, "Ach, was soll ich Sünder machen", "E", "m"],
  ["260", "BWV0260.htm", 249, "Allein Gott in der Höh sei Ehr", "G", "M"],
  ["262", "BWV0262.htm", 153, "Alle Menschen müssen sterben (melody #2)", "D", "M"],
  ["263", "BWV0263.htm", 128, "Alles ist an Gottes Segen", "G", "M"],
  ["264", "BWV0264.htm", 159, "Als der gütige Gott", "G", "M"],
  ["265", "BWV0265.htm", 180, "Als Jesu Christus in der Nacht", "D", "m"],
  ["266", "BWV0266.htm", 208, "Als vierzig Tag nach Ostern warn", "E", "m"],
  ["267", "BWV0267.htm", null, "An Wasserflüssen Babylon", "Ab", "M"],
  ["268", "BWV0268.htm", 124, "Auf, auf, mein Herz, und du, mein ganzer Sinn", "G", "M"],
  ["269", "BWV0269.htm", 1, "Aus meines Herzens Grunde", "G", "M"],
  ["270", "BWV0270.htm", 286, "Befiehl du deine Wege (melody #1)", "B", "m"],
  ["271", "BWV0271.htm", 367, "Befiehl du deine Wege (melody #1)", "B", "m"],
  ["272", "BWV0272.htm", 340, "Befiehl du deine Wege (melody #2)", "D", "m"],
  ["273", "BWV0273.htm", 230, "Christ, der du bist der helle Tag", "G", "m"],
  ["274", "BWV0274.htm", 245, "Christe, der du bist Tag und Licht", "G", "m"],
  ["275", "BWV0275.htm", 210, "Christe, du Beistand", "D", "m"],
  ["276", "BWV0276.htm", 197, "Christ ist erstanden", "D", "m"],
  ["277", "BWV0277.htm", 15, "Christ lag in Todesbanden", "D", "m"],
  ["278", "BWV0278.htm", 371, "Christ lag in Todesbanden", "E", "m"],
  ["279", "BWV0279.htm", 261, "Christ lag in Todesbanden", "E", "m"],
  ["280", "BWV0280.htm", 66, "Christ unser Herr zum Jordan kam", "D", "m"],
  ["281", "BWV0281.htm", 6, "Christus, der ist mein Leben", "F", "M"],
  ["282", "BWV0282.htm", 316, "Christus, der ist mein Leben", "G", "M"],
  ["283", "BWV0283.htm", null, "Christus, der uns selig macht", "A", "m"],
  ["284", "BWV0284.htm", 200, "Christus ist erstanden, hat überwunden", "C", "M"],
  ["285", "BWV0285.htm", 196, "Da der Herr Christ zu Tische saß", "C", "m"],
  ["286", "BWV0286.htm", 228, "Danket dem Herren", "A", "m"],
  ["287", "BWV0287.htm", 311, "Jesus Christ, unser Herre", "F", "M"],
  ["288", "BWV0288.htm", 162, "Das alte Jahr vergangen ist", "D", "m"],
  ["289", "BWV0289.htm", 314, "Das alte Jahr vergangen ist", "E", "m"],
  ["290", "BWV0290.htm", 224, "Das walt Gott Vater und Gott", "F", "M"],
  ["291", "BWV0291.htm", 75, "Das walt mein Gott, Vater, Sohn und heiliger Geist", "D", "m"],
  ["292", "BWV0292.htm", 239, "Den Vater dort oben", "C", "M"],
  ["293", "BWV0293.htm", 154, "Der du bist drei in Einigkeit", "D", "m"],
  ["294", "BWV0294.htm", 158, "Der Tag, der ist so freudenreich", "G", "M"],
  ["295", "BWV0295.htm", 207, "Des heilgen Geistes reiche Gnad", "D", "m"],
  ["296", "BWV0296.htm", 231, "Die Nacht ist kommen", "G", "M"],
  ["297", "BWV0297.htm", 232, "O höchster Gott, o unser lieber Herre", "D", "m"],
  ["298", "BWV0298.htm", 127, "In Gottes Namen fahren wir", "C", "M"],
  ["299", "BWV0299.htm", 209, "Dir, dir, Jehova, will ich singen", "Bb", "M"],
  ["300", "BWV0300.htm", 167, "Du großer Schmerzensmann", "E", "m"],
  ["301", "BWV0301.htm", 134, "Du geballtes Weltgebäude", "D", "m"],
  ["302", "BWV0302.htm", 20, "Ein feste Burg ist unser Gott", "D", "M"],
  ["303", "BWV0303.htm", 250, "Ein feste Burg ist unser Gott", "D", "M"],
  ["304", "BWV0304.htm", 280, "Eins ist not, ach Herr, dies Eine", "D", "M"],
  ["305", "BWV0305.htm", 34, "Erbarm dich mein, o Herre Gott", "A", "m"],
  ["306", "BWV0306.htm", 176, "Erstanden ist der heilge Christ", "F", "M"],
  ["307", "BWV0307.htm", 260, "Nun freut euch, lieben Christen gmein (melody #2)", "Bb", "M"],
  ["308", "BWV0308.htm", 27, "Es spricht der Unweisen Mund wohl", "Bb", "M"],
  ["309", "BWV0309.htm", 166, "Es stehn vor Gottes Throne", "G", "m"],
  ["310", "BWV0310.htm", 238, "Es wird schier der letzte Tag herkommen", "E", "m"],
  ["311", "BWV0311.htm", 16, "Es woll uns Gott genädig sein", "B", "m"],
  ["312", "BWV0312.htm", 352, "Es woll uns Gott genädig sein", "A", "m"],
  ["313", "BWV0313.htm", 163, "Vor Freuden lasst uns springen", "G", "m"],
  ["314", "BWV0314.htm", 288, "Gelobet seist du, Jesu Christ", "D", "M"],
  ["315", "BWV0315.htm", 271, "Gib dich zufrieden und sei stille", "E", "m"],
  ["316", "BWV0316.htm", 225, "Gott, der du selber bist das Licht", "G", "m"],
  ["317", "BWV0317.htm", 135, "Gott der Vater wohn uns bei", "D", "M"],
  ["318", "BWV0318.htm", 18, "Menschenkind merk eben", "G", "M"],
  ["319", "BWV0319.htm", 181, "Gott hat das Evangelium", "E", "m"],
  ["320", "BWV0320.htm", 234, "Gott lebet noch", "F", "M"],
  ["321", "BWV0321.htm", 192, "Gottlob, es geht nunmehr zum Ende", "Bb", "M"],
  ["322", "BWV0322.htm", 70, "Gott sei gelobet und gebenedeiet", "C", "M"],
  ["323", "BWV0323.htm", 320, "Meine Seele erhebt den Herren [German Magnificat]", "F#", "m"],
  ["324", "BWV0324.htm", 130, "Meine Seele erhebt den Herren [German Magnificat]", "E", "m"],
  ["325", "BWV0325.htm", null, "Heilig, heilig", "F", "M"],
  ["326", "BWV0326.htm", 164, "Herr Gott, dich loben alle wir", "Bb", "M"],
  ["327", "BWV0327.htm", 334, "Herr Gott, dich loben alle wir", "D", "M"],
  ["328", "BWV0328.htm", 205, "Herr Gott, dich loben wir [German Te Deum]", "A", "m"],
  ["329", "BWV0329.htm", 212, "Lob sei dir, gütiger Gott", "Eb", "M"],
  ["330", "BWV0330.htm", 33, "Herr, ich habe missgehandelt", "A", "m"],
  ["331", "BWV0331.htm", 287, "Herr, ich habe missgehandelt", "A", "m"],
  ["332", "BWV0332.htm", 136, "Herr, Jesu Christ, dich zu uns wend", "G", "M"],
  ["333", "BWV0333.htm", 226, "Herr Jesu Christ, du hast bereitt", "G", "m"],
  ["334", "BWV0334.htm", 73, "Herr Jesu Christ, du höchstes Gut", "G", "m"],
  ["335", "BWV0335.htm", null, "Herr Jesu Christ, meins Lebens Licht (melody #1)", "E", "m"],
  ["336", "BWV0336.htm", 189, "Herr Jesu Christ, wahr Mensch und Gott", "A", "M"],
  ["337", "BWV0337.htm", 190, "Herr, nun lass in Friede", "A", "m"],
  ["338", "BWV0338.htm", 221, "Herr, straf mich nicht in deinem Zorn", "A", "m"],
  ["339", "BWV0339.htm", null, "Aus tiefer Not schrei ich zu dir (melody #2)", "A", "M"],
  ["340", "BWV0340.htm", 277, "Herzlich lieb hab ich dich, o Herr", "C", "M"],
  ["341", "BWV0341.htm", 168, "Heut ist, o Mensch, ein großer Trauertag", "G", "m"],
  ["342", "BWV0342.htm", 79, "Heut triumphieret Gottes Sohn", "A", "m"],
  ["343", "BWV0343.htm", null, "Hilf, Gott, dass mirs gelinge", "G", "m"],
  ["344", "BWV0344.htm", 155, "Hilf, Herr Jesu, lass gelingen (melody #1)", "G", "m"],
  ["345", "BWV0345.htm", 251, "Ich bin ja, Herr, in deiner Macht", "G", "m"],
  ["346", "BWV0346.htm", 223, "Ich dank dir Gott für all Wohltat", "C", "M"],
  ["347", "BWV0347.htm", 2, "Ich dank dir, lieber Herre", "A", "M"],
  ["348", "BWV0348.htm", 272, "Ich dank dir, lieber Herre", "Bb", "M"],
  ["349", "BWV0349.htm", 188, "Ach Herre Gott, mich treibt die Not", "F", "M"],
  ["350", "BWV0350.htm", 229, "Mein Hüter und mein Hirt ist Gott der Herre", "G", "m"],
  ["351", "BWV0351.htm", 19, "Ich hab mein Sach Gott heimgestellt", "G", "m"],
  ["352", "BWV0352.htm", 37, "Jesu, der du meine Seele", "A", "m"],
  ["353", "BWV0353.htm", 269, "Jesu, der du meine Seele", "G", "m"],
  ["354", "BWV0354.htm", 369, "Jesu, der du meine Seele", "Bb", "m"],
  ["355", "BWV0355.htm", 169, "Jesu, der du selbsten wohl", "A", "M"],
  ["356", "BWV0356.htm", 243, "Jesu, du mein liebstes Leben", "G", "m"],
  ["357", "BWV0357.htm", 244, "Jesu, Jesu, du bist mein", "C", "m"],
  ["358", "BWV0358.htm", 356, "Jesu, meine Freude", "D", "m"],
  ["359", "BWV0359.htm", 365, "Werde munter, mein Gemüte", "A", "M"],
  ["360", "BWV0360.htm", 350, "Werde munter, mein Gemüte", "Bb", "M"],
  ["361", "BWV0361.htm", 264, "Jesu, meines Herzens Freud", "Bb", "M"],
  ["362", "BWV0362.htm", 252, "Jesu, nun sei gepreiset", "Bb", "M"],
  ["363", "BWV0363.htm", 30, "Jesus Christus, unser Heiland, der von uns", "E", "m"],
  ["364", "BWV0364.htm", 174, "Jesus Christus, unser Heiland, der den Tod überwand", "G", "m"],
  ["365", "BWV0365.htm", 175, "Jesus, meine Zuversicht", "C", "M"],
  ["366", "BWV0366.htm", 161, "Ihr Gestirn, ihr hohlen Lüfte", "D", "m"],
  ["367", "BWV0367.htm", 140, "In allen meinen Taten", "C", "M"],
  ["368", "BWV0368.htm", 143, "In dulci jubilo", "F", "M"],
  ["369", "BWV0369.htm", 129, "Keinen hat Gott verlassen", "E", "m"],
  ["370", "BWV0370.htm", 187, "Komm, Gott Schöpfer, heiliger Geist", "C", "M"],
  ["371", "BWV0371.htm", 132, "Kyrie, Gott Vater in Ewigkeit", "A", "m"],
  ["372", "BWV0372.htm", 218, "Lass, o Herr, dein Ohr sich neigen", "G", "m"],
  ["373", "BWV0373.htm", null, "Liebster Jesu, wir sind hier", "G", "M"],
  ["374", "BWV0374.htm", 227, "Lobet den Herren, denn er ist sehr freundlich", "G", "m"],
  ["375", "BWV0375.htm", 276, "Kommt her, ihr lieben Schwesterlein", "G", "M"],
  ["376", "BWV0376.htm", 342, "Kommt her, ihr lieben Schwesterlein", "A", "M"],
  ["377", "BWV0377.htm", 44, "Machs mit mir, Gott, nach deiner Güt", "D", "M"],
  ["378", "BWV0378.htm", 258, "Mein Augen schließ ich jetzt", "G", "M"],
  ["379", "BWV0379.htm", 151, "Jesus ist mein Aufenthalt", "G", "M"],
  ["380", "BWV0380.htm", 299, "Meinen Jesum lass ich nicht", "Eb", "M"],
  ["381", "BWV0381.htm", 346, "Meines Lebens letzte Zeit", "E", "m"],
  ["382", "BWV0382.htm", 49, "Mit Fried und Freud ich fahr dahin", "G", "m"],
  ["383", "BWV0383.htm", 214, "Mitten wir im Leben sind", "A", "m"],
  ["384", "BWV0384.htm", 149, "Nicht so traurig, nicht so sehr", "C", "m"],
  ["385", "BWV0385.htm", 36, "Nun bitten wir den Heiligen Geist", "A", "M"],
  ["386", "BWV0386.htm", 32, "Nun danket alle Gott", "A", "M"],
  ["387", "BWV0387.htm", 185, "Ihr lieben Christen, freut euch nun", "D", "m"],
  ["388", "BWV0388.htm", 183, "Nun freut euch, lieben Christen gmein (melody #1)", "G", "M"],
  ["389", "BWV0389.htm", 268, "Nun lob, mein Seel, den Herren", "C", "M"],
  ["390", "BWV0390.htm", 296, "Nun lob, mein Seel, den Herren", "C", "M"],
  ["391", "BWV0391.htm", 222, "Nun prieset alle Gottes Barmherzigkeit", "G", "M"],
  ["392", "BWV0392.htm", 289, "O Welt, ich muss dich lassen", "Bb", "M"],
  ["393", "BWV0393.htm", 275, "O Welt, ich muss dich lassen", "A", "M"],
  ["394", "BWV0394.htm", 366, "O Welt, ich muss dich lassen", "A", "M"],
  ["395", "BWV0395.htm", 363, "O Welt, ich muss dich lassen", "A", "M"],
  ["396", "BWV0396.htm", 240, "Nun sich der Tag geendet hat", "A", "m"],
  ["397", "BWV0397.htm", 274, "O Ewigkeit, du Donnerwort", "F", "M"],
  ["398", "BWV0398.htm", 312, "O Gott, du frommer Gott (melody #3)", "D", "M"],
  ["399", "BWV0399.htm", 315, "O Gott, du frommer Gott (melody #2)", "G", "M"],
  ["400", "BWV0400.htm", 173, "O Herzensangst, o Bangigkeit", "Eb", "M"],
  ["401", "BWV0401.htm", 165, "O Lamm Gottes, unschuldig", "F", "M"],
  ["402", "BWV0402.htm", null, "Es sind doch selig alle, die im rechten Glauben wandeln", "Eb", "M"],
  ["403", "BWV0403.htm", 203, "O Mensch, schau Jesum Christum an", "G", "m"],
  ["404", "BWV0404.htm", 57, "O Traurigkeit, o Herzeleid!", "A", "m"],
  ["405", "BWV0405.htm", 213, "O wie selig seid ihr doch, ihr Frommen", "D", "m"],
  ["406", "BWV0406.htm", 219, "Ach, wie groß ist Gottes Güt und Wohltat", "D", "m"],
  ["407", "BWV0407.htm", 202, "O wie armen Sünder!", "D", "M"],
  ["408", "BWV0408.htm", 171, "Heut ist, o Mensch, ein großer Trauertag", "G", "m"],
  ["409", "BWV0409.htm", 141, "Seelenbräutigam, Jesu, Gottes Lamm", "A", "M"],
  ["410", "BWV0410.htm", 172, "Sei gegrüßet, Jesu gütig", "G", "m"],
  ["411", "BWV0411.htm", 246, "Singt dem Herrn ein neues Lied", "G", "M"],
  ["412", "BWV0412.htm", 206, "So gibst du nun, mein Jesu, gute Nacht!", "G", "m"],
  ["413", "BWV0413.htm", 220, "Lasset uns den Herren preisen", "D", "m"],
  ["414", "BWV0414.htm", 148, "Danket dem Herrn heut und allzeit", "G", "M"],
  ["415", "BWV0415.htm", 24, "Valet will ich dir geben", "D", "M"],
  ["416", "BWV0416.htm", 47, "Vater unser im Himmelreich", "D", "m"],
  ["417", "BWV0417.htm", 364, "Von Gott will ich nicht lassen", "B", "m"],
  ["418", "BWV0418.htm", 332, "Von Gott will ich nicht lassen", "A", "m"],
  ["419", "BWV0419.htm", 114, "Von Gott will ich nicht lassen", "A", "m"],
  ["420", "BWV0420.htm", 145, "Warum betrübst du dich, mein Herz", "A", "m"],
  ["421", "BWV0421.htm", 300, "Warum betrübst du dich, mein Herz", "A", "m"],
  ["422", "BWV0422.htm", 357, "Warum sollt ich mich denn grämen", "C", "M"],
  ["423", "BWV0423.htm", 237, "Was betrübst du dich, mein Herz", "G", "m"],
  ["424", "BWV0424.htm", 193, "Was bist du doch, o Seele so betrübet", "A", "m"],
  ["425", "BWV0425.htm", 241, "Was willst du dich, o meine Seele, kränken", "A", "m"],
  ["426", "BWV0426.htm", 211, "Weltlich Ehr und zeitlich Gut", "C", "M"],
  ["427", "BWV0427.htm", 147, "Wenn ich in Angst und Not", "Eb", "M"],
  ["428", "BWV0428.htm", 322, "Wenn mein Stündlein vorhanden ist", "G", "M"],
  ["429", "BWV0429.htm", 52, "Wenn mein Stündlein vorhanden ist", "A", "M"],
  ["430", "BWV0430.htm", 351, "Wenn mein Stündlein vorhanden ist", "A", "M"],
  ["431", "BWV0431.htm", 68, "Wenn wir in höchsten Nöten sein", "F", "M"],
  ["432", "BWV0432.htm", 247, "Wenn wir in höchsten Nöten sein", "G", "M"],
  ["433", "BWV0433.htm", 137, "Wer Gott vertraut, hat wohl gebaut", "G", "M"],
  ["434", "BWV0434.htm", 146, "Wer nur den lieben Gott lässt walten", "A", "m"],
  ["435", "BWV0435.htm", 242, "Wie bist du, Seele, in mir so gar betrübt", "E", "m"],
  ["436", "BWV0436.htm", 278, "Wie schön leuchtet der Morgenstern", "E", "M"],
  ["437", "BWV0437.htm", 133, "Wir glauben all an einen Gott", "D", "m"],
  ["438", "BWV0438.htm", 157, "Wo Gott zum Haus nicht gibt sein Gunst", "F", "M"],
  ["441", "BWV0441.htm", null, "Auf, auf, mein Herz, mit Freuden", "F", "M"],
  ["500a", "BWV0500a.htm", null, "So gehst du nun, mein Jesu, hin", "G", "m"],
  ["1084", "BWV1084.htm", null, "Christus, der uns selig macht", "G", "m"],
  ["1089", "BWV1089.htm", null, "In dich hab ich gehoffet, Herr (melody #2)", "A", "m"],
  ["1122", "BWV1122.htm", null, "Denket doch, ihr Menschenkinder", "F", "M"],
  ["1123", "BWV1123.htm", null, "Wo Gott zum Haus nicht gibt sein Gunst", "G", "M"],
  ["1124", "BWV1124.htm", null, "Ich ruf zu dir, Herr Jesu Christ", "E", "m"],
  ["1125", "BWV1125.htm", null, "O Gott, du frommer Gott (melody #3)", "D", "M"],
  ["1126", "BWV1126.htm", null, "Befiehl du deine Wege (melody #2)", "D", "m"],
  ["deest", "BWV_deest_O_Traurigkeit.htm", null, "O Traurigkeit, o Herzeleid!", "G", "m"]
].map(([bwv, href, r, title, k0, m], _, __, k = NAME[pcOfName(k0)]) => ({ bwv, href: CHORALE_BASE + href, r, title, key: k, minor: m === "m", pc: pcOfName(k), label: `BWV ${bwv} · ${title} (${k} ${m === "m" ? "minor" : "major"})` }));
// Next chorale: in the key of the week (major, then relative minor) if on, skipping
// ones already done; Riemenschneider order (roughly easier first). `skip` = n to pass over.
export function nextChorale(done, kw = null, skip = 0) {
  const inKey = kw ? CHORALES.filter((c) => (c.minor ? c.pc === kw.minorPc : c.pc === kw.pc)) : CHORALES;
  const order = (arr) => [...arr].sort((a, b) => (a.r || 999) - (b.r || 999));
  const pool = order(inKey).filter((c) => !done.has(c.bwv));
  const all = pool.length ? pool : order(CHORALES).filter((c) => !done.has(c.bwv));
  return all.length ? all[skip % all.length] : null;
}

// Lucas's "LL Jazz Standards" sheet (Google Drive, Jul 2024): the tunes he
// "needs to learn" and "kinda knows" — suggestions for the jazz tune module.
export const TUNES_LEARN = ["On Green Dolphin Street", "All the Things You Are", "Sandu", "Stella by Starlight", "I Love You", "What Is This Thing Called Love", "Body and Soul", "Wave", "Someday My Prince Will Come", "Beautiful Love", "Days of Wine and Roses", "Naima", "The Girl from Ipanema", "You Don't Know What Love Is"];
export const TUNES_KINDA = ["It Could Happen to You", "Just Friends", "I Mean You", "Ugetsu", "Bouncin' with Bud", "Billie's Bounce", "Almost Like Being in Love", "Invitation", "Half Nelson", "There Will Never Be Another You", "Star Eyes", "Autumn Leaves", "Oleo", "Recordame", "Misty", "Stompin' at the Savoy"];

// 🧘 Practice in your mind: short cells (enclosures, scale fragments, arpeggios) as
// semitones from the tonic, named with NAME (flats, except F#).
export const MIND_PATTERNS = [
  { name: "Enclosure of 3", deg: "4 – ♭3 – 3", st: [5, 3, 4] },
  { name: "Enclosure of 5", deg: "6 – ♯4 – 5", st: [9, 6, 7] },
  { name: "Enclosure of 1", deg: "2 – 7 – 1", st: [2, -1, 0] },
  { name: "Double chromatic into 1", deg: "2 – ♭2 – 7 – 1", st: [2, 1, -1, 0] },
  { name: "Double chromatic into 5", deg: "6 – ♭6 – ♯4 – 5", st: [9, 8, 6, 7] },
  { name: "1 2 3 5", deg: "1 – 2 – 3 – 5", st: [0, 2, 4, 7] },
  { name: "5 down to 1", deg: "5 – 4 – 3 – 2 – 1", st: [7, 5, 4, 2, 0] },
  { name: "Maj7 arpeggio + 9", deg: "1 – 3 – 5 – 7 – 9", st: [0, 4, 7, 11, 14] },
  { name: "Major scale up", deg: "1 → 8", st: [0, 2, 4, 5, 7, 9, 11, 12] },
  { name: "Dorian on 2, up to 6", deg: "2 – 3 – 4 – 5 – 6", st: [2, 4, 5, 7, 9] },
];
export const spellIn = (tonic, semis) => NAME[(((pcOfName(tonic) + semis) % 12) + 12) % 12];
// Today's cells: six patterns a day (rotating), all in the key of the week.
export function mindForDay(tonic, dayIndex) {
  const n = MIND_PATTERNS.length;
  return [0, 1, 2, 3, 4, 5].map((i) => MIND_PATTERNS[(((dayIndex * 6 + i) % n) + n) % n]).map((p) => ({ ...p, keys: [tonic] }));
}

// 🗣️ Language: classic lines — stock vocabulary every jazz player quotes — as semitones
// from the line's tonic, each with its beat (4/4; 8ths are swung on playback), where
// the last note ends, and the bass roots under it. `mode` says what the tonic names:
// a major key (ii–V–I and V–I lines), a minor key, or a blues. Simple → harder.
export const LICKS = [
  { id: "thelick", find: "the lick jazz compilation", name: "The Lick", mode: "minor", about: "The most-quoted phrase in jazz. In minor: 1 2 ♭3 4, back to 2, then ♭7 up to 1.",
    notes: [[0, 0], [2, 0.5], [3, 1], [5, 1.5], [2, 2], [-2, 3], [0, 3.5]], end: 6, bass: [[0, 0], [0, 4]] },
  { id: "bebop", find: "bebop scale lick charlie parker", name: "Bebop scale home", mode: "major", about: "Over V → I: the bebop dominant scale from the root down to the 3rd, then around the tonic and home.",
    notes: [[7, 0], [6, 0.5], [5, 1], [4, 1.5], [2, 2], [0, 2.5], [-1, 3], [2, 3.5], [0, 4]], end: 6.5, bass: [[7, 0], [0, 4]] },
  { id: "seventhree", find: "ii V I guide tone line 7 to 3 jazz", name: "7 to 3", mode: "major", about: "The textbook ii–V–I: up the ii arpeggio, its 7th falls to the 3rd of V, down the scale, and that 7th falls to the 3rd of I.",
    notes: [[2, 0], [5, 0.5], [9, 1], [12, 1.5], [11, 2], [9, 2.5], [7, 3], [5, 3.5], [4, 4]], end: 6.5, bass: [[2, 0], [7, 2], [0, 4]] },
  { id: "blues", find: "blues scale run down jazz piano", name: "Blues run-down", mode: "blues", about: "Down the blues scale from the top: 1 ♭7 5 ♭5 4 ♭3 1.",
    notes: [[12, 0], [10, 0.5], [7, 1], [6, 1.5], [5, 2], [3, 2.5], [0, 3]], end: 6, bass: [[0, 0], [0, 4]] },
  { id: "enclosure", find: "bebop enclosure lick", name: "Arpeggio and enclosure", mode: "major", about: "Over V → I: up the dominant arpeggio (1 3 5 ♭7), then circle the 3rd of I from above and below.",
    notes: [[-5, 1], [-1, 1.5], [2, 2], [5, 2.5], [2, 3], [3, 3.5], [4, 4]], end: 6.5, bass: [[7, 0], [0, 4]] },
  { id: "digital", find: "coltrane 1 2 3 5 pattern giant steps", name: "1-2-3-5", mode: "major", about: "Coltrane's four-note cell — 1 2 3 5 — on ii, then on V, landing on the tonic.",
    notes: [[2, 0], [4, 0.5], [5, 1], [9, 1.5], [7, 2], [9, 2.5], [11, 3], [14, 3.5], [12, 4]], end: 6.5, bass: [[2, 0], [7, 2], [0, 4]] },
  { id: "flatnine", find: "3 to flat 9 jazz lick", name: "3 to ♭9", mode: "major", about: "Down the ii arpeggio, then from the 3rd of V up to its ♭9, which falls to the 5th of I.",
    notes: [[9, 0], [5, 0.5], [2, 1], [0, 1.5], [-1, 2], [2, 2.5], [5, 3], [8, 3.5], [7, 4]], end: 6.5, bass: [[2, 0], [7, 2], [0, 4]] },
];
export const LANG_DAYS = 3, LINE_BEATS = 8;                          // three days per line; every line is two bars
// The line in a key, placed in his singing range (he sings in octaves 2–3; centre ≈ F♯3):
// notes {midi, beat, len (beats), off (an off-beat 8th)}, bass {midi, beat, len}, names.
export function lineIn(lick, tonicPc, centre = 54) {
  const s = lick.notes.map((n) => n[0]), mid = (Math.min(...s) + Math.max(...s)) / 2;
  const tonic = [36, 48, 60].map((o) => o + tonicPc).reduce((a, b) => (Math.abs(b + mid - centre) < Math.abs(a + mid - centre) ? b : a));
  const notes = lick.notes.map(([st, beat], i) => ({ midi: tonic + st, beat, len: (i + 1 < lick.notes.length ? lick.notes[i + 1][1] : lick.end) - beat, off: Math.abs((beat % 1) - 0.5) < 0.01 }));
  const bass = lick.bass.map(([st, beat], i) => { const pc = (((tonicPc + st) % 12) + 12) % 12; return { midi: (pc <= 7 ? 36 : 24) + pc, pc, beat, len: (i + 1 < lick.bass.length ? lick.bass[i + 1][1] : LINE_BEATS) - beat }; });
  return { tonicPc, tonic, notes, bass, beats: LINE_BEATS, end: lick.end, names: notes.map((n) => NAME[((n.midi % 12) + 12) % 12]) };
}
// Which line today, on which of its days, and in which keys — all from the journal, so
// phone and laptop agree. A line stays three (completed) days, then the next one; the
// set comes round again in new keys. Each day: one unannounced key to hear it in
// (never the key of the week — that would be no mystery), then the keys to take it to
// (the week's key first). The hops are tritones and minor 3rds: no easy neighbours.
const KEY_HOP = [0, 6, 3, 9, 1, 7, 4, 10, 2, 8, 5, 11];
export function languagePlan(sessions, today, kw = null) {
  const done = sessions.filter((s) => s.kind === "journal" && s.item === "language" && s.completed && s.lickId).sort((a, b) => a.startedAt - b.startedAt);
  const last = done[done.length - 1] || null;
  let index = 0, cycle = 0, day = 1;
  if (last) {
    index = Math.max(0, LICKS.findIndex((l) => l.id === last.lickId)); cycle = last.lickCycle || 0; day = last.lickDay || 1;
    if (last.localDate !== today) { if (day >= LANG_DAYS) { day = 1; index++; if (index >= LICKS.length) { index = 0; cycle++; } } else day++; }
  }
  const lick = LICKS[index], seed = (index * 5 + cycle * 7) % 12, four = KEY_HOP.slice((day - 1) * 4, day * 4).map((k) => (k + seed) % 12);
  const home = kw ? (lick.mode === "minor" ? kw.minorPc : kw.pc) : null;
  const mystery = four[0] === home ? four[1] : four[0];
  const keys = [...new Set([...(home != null ? [home] : []), ...four])].filter((k) => k !== mystery);
  // keys this line has already been in (earlier days): the cold recall is read against them
  const known = [...new Set(done.filter((s) => s.lickId === lick.id && s.localDate !== today).flatMap((s) => [s.mysteryPc, ...(s.keyPcs || [])]))].filter((k) => k != null);
  return { lick, index, cycle, day, mystery, keys, home, known };
}
// A sung line → its notes: runs of pitch frames [ms, midi] that hold within ±0.7 of a
// semitone for ≥ 90 ms (scoops and glides between notes fall away).
const medianOf = (a) => { const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
export function sungNotes(frames) {
  const out = []; let cur = null;
  const close = () => { if (cur && cur.t1 - cur.t0 >= 90 && cur.v.length >= 3) out.push({ t0: cur.t0, t1: cur.t1, midi: Math.round(medianOf(cur.v) * 100) / 100 }); cur = null; };
  for (const [t, m] of frames) {
    if (cur && (t - cur.t1 > 150 || Math.abs(m - medianOf(cur.v)) > 0.7)) close();
    if (!cur) cur = { t0: t, t1: t, v: [] };
    cur.v.push(m); cur.t1 = t;
  }
  close();
  return out;
}
// Where a sung line landed, against the line it should be (midis). Two separate things:
//   keyCents   — the FIRST note vs the line's first note, octave-free (−600…600 ¢): the
//                absolute placement, i.e. the key it was sung in (`semis` = whole keys off);
//   shapeCents — (last − first) vs the line's own (last − first): the relative shape.
const octFree = (x) => ((((x % 12) + 18) % 12) - 6);
export function lineSung(frames, midis) {
  const segs = sungNotes(frames);
  if (!segs.length) return null;
  const first = segs[0], last = segs[segs.length - 1], keyCents = Math.round(octFree(first.midi - midis[0]) * 100);
  return { n: segs.length, firstMidi: first.midi, lastMidi: last.midi, keyCents, semis: Math.round(keyCents / 100),
    shapeCents: segs.length > 1 ? Math.round(octFree(last.midi - first.midi - (midis[midis.length - 1] - midis[0])) * 100) : null };
}
