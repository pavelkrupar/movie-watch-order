/**
 * Data layer.
 * -----------------------------------------------------------------------
 * Six franchises today, Star Wars, Marvel, The Big Bang Theory, The
 * Lord of the Rings, The Hunger Games and Game of Thrones - each one a
 * fully separate MOVIES/SERIES/SEASONS/ORDERINGS(/STORY_LINES) dataset,
 * suffixed _STARWARS / _MARVEL / _TBBT / _LOTR / _HG / _GOT below. app.js never reads those suffixed names directly - it
 * reads the bare, unsuffixed MOVIES/SERIES/SEASONS/ORDERINGS/STORY_LINES
 * identifiers everywhere (rendering, watched-state counting, runtime
 * totals, persistence validation, all of it), declared `let` at the very
 * end of this file and pointed at Star Wars's own data by default.
 * Picking a franchise in the header (switchFranchise() in app.js) just
 * reassigns those five bindings to the other franchise's dataset
 * (FRANCHISE_DATA, also at the end of this file) and re-renders - every
 * function elsewhere in app.js is automatically "about" whichever
 * franchise is active without needing to know that franchise switching
 * exists at all. This is why adding TBBT as a third franchise, and LOTR as
 * a fourth, was each just "one more dataset + one more FRANCHISE_DATA/
 * FRANCHISES entry", not new plumbing - see FRANCHISE_DATA's own comment
 * for what TBBT/LOTR both deliberately leave empty (storyLines/
 * doomsdayWatchlist/coreMcuExclude - all Star-Wars/Marvel-specific
 * mechanisms with no equivalent in either newer franchise).
 *
 * MOVIES  – dictionary of movies (key = id). One "watched" toggle per movie.
 *
 * SERIES  – dictionary of shows (key = show id). Just basic metadata
 *           (title, poster).
 *
 * SEASONS – dictionary of every INDIVIDUAL season of every show (key =
 *           season id). This is the smallest unit the user checks off and
 *           the one that gets placed on the timeline - there are no
 *           pre-bundled "batches" of seasons here. Whether several seasons
 *           end up sharing one poster is decided at render time (see
 *           groupEraItems in app.js): if two or more seasons of the SAME
 *           show sit next to each other in a given ORDERINGS sequence with
 *           nothing else between them, they share a card. Because release
 *           order and chronological order sequence things differently, the
 *           same show can merge in one mode and split into separate cards
 *           in the other (e.g. The Mandalorian S1+S2 - by release date
 *           Clone Wars S7 sits between them so they stay separate; in
 *           chronological order nothing sits between them, so they merge).
 *
 * ORDERINGS – definition of each ordering mode. Each mode has its own
 *             breakdown into "eras" and its own sequence of items within
 *             an era (itemIds - a movie id from MOVIES, or a season id
 *             from SEASONS). Each ordering's own top-level `description`
 *             is the explainer paragraph shown under the order-switch
 *             pills for whichever ordering is currently active (see
 *             updateOrderingDescription in app.js).
 *
 * FRANCHISES – the franchise picker shown top-right of the header (see
 *              buildFranchiseSelect in app.js) - just id/label pairs, kept
 *              separate from FRANCHISE_DATA (the actual datasets) since it
 *              doesn't depend on either dataset being fully defined yet.
 *
 * EARTH_BUCKETS – the "Multiverse" checkbox filter's own buckets (see
 *                 its own comment right below) - id/label pairs, same
 *                 spirit as FRANCHISES above.
 * -----------------------------------------------------------------------
 */

const FRANCHISES = [
  { id: "starwars", label: "Star Wars" },
  { id: "marvel", label: "Marvel" },
  // labelCs backs the header's EN/CS language switch (see loc() in
  // app.js) - TBBT was the first franchise to get one; LOTR followed on
  // an explicit user request to do the same "analogically" (see
  // MOVIES_LOTR's own comment for the full sourcing rundown).
  { id: "tbbt", label: "The Big Bang Theory", labelCs: "Teorie velkého třesku" },
  { id: "lotr", label: "The Lord of the Rings", labelCs: "Pán prstenů" },
  { id: "hg", label: "The Hunger Games", labelCs: "Hunger Games" },
  { id: "got", label: "Game of Thrones", labelCs: "Hra o trůny" },
];

// The "Multiverse" checkbox filter's own buckets (see
// buildMultiverseSelect/populateMultiverseMenu/earthBucketId in app.js) -
// franchise-agnostic like FRANCHISES above, not per-franchise data, since
// "which Earth" is a property of movie.otherEarth/season.otherEarth
// (data.js) wherever it exists, not something a franchise has to declare.
// A franchise with no otherEarth-flagged content at all (Star Wars today)
// just hides the whole control - see populateMultiverseMenu(). "616" (no
// otherEarth field) is the default/Sacred-Timeline bucket every title
// falls into unless otherEarth says otherwise; "others" is the catch-all
// for any otherEarth.label that isn't one of the NAMED buckets below it
// (today: Your Friendly Neighborhood Spider-Man's Earth-86445 and Marvel
// Zombies' Earth-89521 - both real, confirmed Earth numbers, just not
// given a named bucket/color of their own, on request; a real number
// alone doesn't automatically earn a title one, see the two bullets right
// below) - adding another NAMED bucket later is one more entry here,
// nothing else (earthBucketId() falls through to "others" for anything
// not matched). "96283"/"120703"/"688" were each split OUT of "others"
// into their own buckets on request, in two passes - the first pass split
// out the two GENUINE Spider-Man continuities (Raimi's own trilogy,
// Garfield's own reboot duology) and deliberately left "688" (Sony's
// Spider-Man Universe - Venom/Morbius/Madame Web/Kraven, none of which
// actually feature Spider-Man himself on screen) in "others", reasoning
// that "both Spider-Man universes" meant only the two that star the
// character; the very next request asked for 688 split out too, so don't
// read its previous absence here as a rule about which Earths "deserve"
// their own bucket - by this point every currently-named foreign Earth
// with real multi-title weight has one, and "others" is back to being
// genuinely just the two confirmed-but-not-broken-out cases above.
// "outsidetime" is a different SHAPE of bucket from every other named one
// here - it doesn't correspond to a numbered alternate Earth at all, just
// to Loki, both seasons (otherEarth.label: "Outside Time" on each, not
// "Earth-XXXXX") - the TVA's whole premise places it outside the flow of
// time itself, not on any parallel reality, so there's no Earth number to
// ever give it even in principle (unlike Earth-86445 above, a real,
// confirmed numbered Earth that just isn't split out into its own
// bucket). Bucketed and filtered exactly the same way regardless -
// `earthBucketId()`/`EARTH_BUCKETS` don't care whether a label is a real
// Earth number, just that it's a distinct `otherEarth.label` string worth
// its own checkbox.
const EARTH_BUCKETS = [
  { id: "616", label: "Earth-616 (Sacred Timeline)" },
  { id: "10005", label: "Earth-10005 (X-Men)" },
  { id: "828", label: "Earth-828 (Fantastic Four)" },
  { id: "96283", label: "Earth-96283 (Spider-Man – Maguire)" },
  { id: "120703", label: "Earth-120703 (Spider-Man – Garfield)" },
  { id: "688", label: "Earth-688 (Sony's Spider-Man Universe)" },
  { id: "outsidetime", label: "Outside Time" },
  { id: "others", label: "Others" },
];

const MOVIES_STARWARS = {
  ep1: {
    id: "ep1",
    title: "Star Wars: The Phantom Menace",
    badge: "Episode I",
    year: 1999,
    runtimeMin: 133,
    type: "film",
  },
  ep2: {
    id: "ep2",
    title: "Star Wars: Attack of the Clones",
    badge: "Episode II",
    year: 2002,
    runtimeMin: 142,
    type: "film",
  },
  ep3: {
    id: "ep3",
    title: "Star Wars: Revenge of the Sith",
    badge: "Episode III",
    year: 2005,
    runtimeMin: 140,
    type: "film",
  },
  solo: {
    id: "solo",
    title: "Solo: A Star Wars Story",
    year: 2018,
    runtimeMin: 135,
    type: "film",
  },
  rogue: {
    id: "rogue",
    title: "Rogue One: A Star Wars Story",
    year: 2016,
    runtimeMin: 133,
    type: "film",
  },
  ep4: {
    id: "ep4",
    title: "Star Wars: A New Hope",
    badge: "Episode IV",
    year: 1977,
    runtimeMin: 121,
    type: "film",
  },
  ep5: {
    id: "ep5",
    title: "Star Wars: The Empire Strikes Back",
    badge: "Episode V",
    year: 1980,
    runtimeMin: 124,
    type: "film",
  },
  ep6: {
    id: "ep6",
    title: "Star Wars: Return of the Jedi",
    badge: "Episode VI",
    year: 1983,
    runtimeMin: 132,
    type: "film",
  },
  ep7: {
    id: "ep7",
    title: "Star Wars: The Force Awakens",
    badge: "Episode VII",
    year: 2015,
    runtimeMin: 138,
    type: "film",
  },
  ep8: {
    id: "ep8",
    title: "Star Wars: The Last Jedi",
    badge: "Episode VIII",
    year: 2017,
    runtimeMin: 152,
    type: "film",
  },
  ep9: {
    id: "ep9",
    title: "Star Wars: The Rise of Skywalker",
    badge: "Episode IX",
    year: 2019,
    runtimeMin: 142,
    type: "film",
  },
  // Animated (CGI, Lucasfilm Animation) - the theatrical film that
  // introduced the animated Clone Wars continuity, unlike every other
  // MOVIES_STARWARS entry (all live action). animated (badge text suffix
  // "(Animated)", buildCard() in app.js) matters now that cards no longer
  // show real poster art - see that flag's own comment in CLAUDE.md.
  clonewarsMovie: {
    id: "clonewarsMovie",
    title: "Star Wars: The Clone Wars",
    year: 2008,
    runtimeMin: 98,
    type: "film",
    animated: true,
  },
  mandoGrogu: {
    id: "mandoGrogu",
    title: "The Mandalorian and Grogu",
    year: 2026,
    runtimeMin: 132,
    type: "film",
  },
  // Upcoming (releaseDate, see isUpcoming() in app.js) - Lucasfilm's
  // May 28, 2027 theatrical date. Set "approximately five years" after
  // The Rise of Skywalker (Lucasfilm/Shawn Levy), hence "cca 40 ABY" on
  // the Chronological axis. runtimeMin unknown until release (null - the
  // card then shows just the premiere date).
  starfighter: {
    id: "starfighter",
    title: "Star Wars: Starfighter",
    year: 2027,
    releaseDate: "2027-05-28",
    runtimeMin: null,
    type: "film",
  },
};

// animated: true (badge text suffix "(Animated)", buildSeriesCard() in
// app.js) flags a whole show as animated - matters now that cards no
// longer show real poster art, see that flag's own comment in CLAUDE.md.
// Live-action shows (kenobi, mandalorian, bobafett, andor, ahsoka,
// acolyte, skeletonCrew) carry no such flag at all, same as any other
// boolean-absent-means-false field in this file.
const SERIES_STARWARS = {
  kenobi: { id: "kenobi", title: "Star Wars: Obi-Wan Kenobi" },
  clonewars: { id: "clonewars", title: "Star Wars: The Clone Wars", animated: true },
  rebels: { id: "rebels", title: "Star Wars Rebels", animated: true },
  badbatch: { id: "badbatch", title: "Star Wars: The Bad Batch", animated: true },
  mandalorian: { id: "mandalorian", title: "The Mandalorian" },
  bobafett: { id: "bobafett", title: "The Book of Boba Fett" },
  andor: { id: "andor", title: "Andor: A Star Wars Story" },
  ahsoka: { id: "ahsoka", title: "Star Wars: Ahsoka" },
  acolyte: { id: "acolyte", title: "Star Wars: The Acolyte" },
  talesEmpire: { id: "talesEmpire", title: "Star Wars: Tales of the Empire", animated: true },
  skeletonCrew: { id: "skeletonCrew", title: "Star Wars: Skeleton Crew" },
  maul: { id: "maul", title: "Star Wars: Maul – Shadow Lord", animated: true },
  resistance: { id: "resistance", title: "Star Wars Resistance", animated: true },
  talesJedi: { id: "talesJedi", title: "Star Wars: Tales of the Jedi", animated: true },
  talesUnderworld: { id: "talesUnderworld", title: "Star Wars: Tales of the Underworld", animated: true },
  youngJedi: { id: "youngJedi", title: "Star Wars: Young Jedi Adventures", animated: true },
};

// year = the season's real premiere year (also drives "Release Order" sorting)
const SEASONS_STARWARS = {
  // Clone Wars titles episodes with plain names (no "Chapter N"-style
  // official numbering), so no episodePrefix override here - same default
  // "E" prefix as The Acolyte.
  "cw-s1": {
    id: "cw-s1",
    seriesId: "clonewars",
    number: 1,
    label: "Season 1",
    episodes: 22,
    year: 2008,
    episodeTitles: ["Ambush", "Rising Malevolence", "Shadow of Malevolence", "Destroy Malevolence", "Rookies", "Downfall of a Droid", "Duel of the Droids", "Bombad Jedi", "Cloak of Darkness", "Lair of Grievous", "Dooku Captured", "The Gungan General", "Jedi Crash", "Defenders of Peace", "Trespass", "The Hidden Enemy", "Blue Shadow Virus", "Mystery of a Thousand Moons", "Storm Over Ryloth", "Innocents of Ryloth", "Liberty on Ryloth", "Hostage Crisis"],
    episodeRuntimes: [23, 24, 23, 22, 23, 21, 22, 22, 22, 23, 23, 23, 23, 23, 22, 22, 23, 22, 24, 24, 24, 22],
  },
  "cw-s2": {
    id: "cw-s2",
    seriesId: "clonewars",
    number: 2,
    label: "S2: Rise of the Bounty Hunters",
    episodes: 22,
    year: 2009,
    episodeTitles: ["Holocron Heist", "Cargo of Doom", "Children of the Force", "Senate Spy", "Landing at Point Rain", "Weapons Factory", "Legacy of Terror", "Brain Invaders", "Grievous Intrigue", "The Deserter", "Lightsaber Lost", "The Mandalore Plot", "Voyage of Temptation", "Duchess of Mandalore", "Senate Murders", "Cat and Mouse", "Bounty Hunters", "The Zillo Beast", "The Zillo Beast Strikes Back", "Death Trap", "R2 Come Home", "Lethal Trackdown"],
    episodeRuntimes: [22, 22, 22, 22, 22, 22, 23, 22, 22, 22, 23, 22, 23, 22, 22, 22, 22, 22, 22, 22, 22, 22],
  },
  "cw-s3": {
    id: "cw-s3",
    seriesId: "clonewars",
    number: 3,
    label: "S3: Secrets Revealed",
    episodes: 22,
    year: 2010,
    episodeTitles: ["Clone Cadets", "ARC Troopers", "Supply Lines", "Sphere of Influence", "Corruption", "The Academy", "Assassin", "Evil Plans", "Hunt for Ziro", "Heroes on Both Sides", "Pursuit of Peace", "Nightsisters", "Monster", "Witches of the Mist", "Overlords", "Altar of Mortis", "Ghosts of Mortis", "The Citadel", "Counter Attack", "Citadel Rescue", "Padawan Lost", "Wookiee Hunt"],
    episodeRuntimes: [23, 21, 22, 22, 22, 22, 22, 22, 21, 22, 22, 22, 23, 22, 23, 22, 22, 22, 22, 22, 23, 22],
  },
  "cw-s4": {
    id: "cw-s4",
    seriesId: "clonewars",
    number: 4,
    label: "S4: Battle Lines",
    episodes: 22,
    year: 2011,
    episodeTitles: ["Water War", "Gungan Attack", "Prisoners", "Shadow Warrior", "Mercy Mission", "Nomad Droids", "Darkness on Umbara", "The General", "Plan of Dissent", "Carnage of Krell", "Kidnapped", "Slaves of the Republic", "Escape from Kadavo", "A Friend in Need", "Deception", "Friends and Enemies", "The Box", "Crisis on Naboo", "Massacre", "Bounty", "Brothers", "Revenge"],
    episodeRuntimes: [22, 23, 22, 22, 22, 22, 22, 23, 23, 22, 22, 21, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22],
  },
  "cw-s5": {
    id: "cw-s5",
    seriesId: "clonewars",
    number: 5,
    label: "Season 5",
    episodes: 20,
    year: 2012,
    episodeTitles: ["Revival", "A War on Two Fronts", "Front Runners", "The Soft War", "Tipping Points", "The Gathering", "A Test of Strength", "Bound for Rescue", "A Necessary Bond", "Secret Weapons", "A Sunny Day in the Void", "Missing in Action", "Point of No Return", "Eminence", "Shades of Reason", "The Lawless", "Sabotage", "The Jedi Who Knew Too Much", "To Catch a Jedi", "The Wrong Jedi"],
    episodeRuntimes: [22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22],
  },
  "cw-s6": {
    id: "cw-s6",
    seriesId: "clonewars",
    number: 6,
    label: "S6: The Lost Missions",
    episodes: 13,
    year: 2014,
    episodeTitles: ["The Unknown", "Conspiracy", "Fugitive", "Orders", "An Old Friend", "The Rise of Clovis", "Crisis at the Heart", "The Disappeared, Part I", "The Disappeared, Part II", "The Lost One", "Voices", "Destiny", "Sacrifice"],
    episodeRuntimes: [22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22, 22],
  },
  "cw-s7": {
    id: "cw-s7",
    seriesId: "clonewars",
    number: 7,
    label: "S7: The Final Season",
    episodes: 12,
    year: 2020,
    episodeTitles: ["The Bad Batch", "A Distant Echo", "On the Wings of Keeradaks", "Unfinished Business", "Gone with a Trace", "Deal No Deal", "Dangerous Debt", "Together Again", "Old Friends Not Forgotten", "The Phantom Apprentice", "Shattered", "Victory and Death"],
    episodeRuntimes: [28, 27, 22, 27, 26, 28, 25, 27, 32, 29, 28, 25],
  },
  // Two "slices" of cw-s7 above, used ONLY by the chronological ordering
  // (Release Order keeps cw-s7 whole, matching how it actually aired) - E1
  // -E8 stay with the rest of the season, E9-E12 (the Siege of Mandalore,
  // Order 66's aftermath) move to their own spot right after Revenge of
  // the Sith, both ~19 BBY. sliceOf/episodeOffset make every episode
  // checkbox here read/write cw-s7's own watched-state directly (see
  // episodeId() in app.js) - so it's still the same one season to
  // complete, counted once, in sync everywhere it's shown. Each slice
  // gets its OWN episodeTitles slice (buildEpisodePillsHtml indexes by the
  // slice's local loop position, not the real episode number) matching
  // the corresponding chunk of cw-s7's titles above. label stays the plain
  // season name here - seasonDisplayLabel() in app.js appends each slice's
  // covered episode range ("(e01-e08)"/"(e09-e12)") wherever it's displayed,
  // derived from episodeOffset/episodes below so it can't drift from them.
  "cw-s7-early": {
    id: "cw-s7-early",
    seriesId: "clonewars",
    number: 7,
    label: "S7: The Final Season",
    episodes: 8,
    year: 2020,
    sliceOf: "cw-s7",
    episodeOffset: 0,
    episodeTitles: ["The Bad Batch", "A Distant Echo", "On the Wings of Keeradaks", "Unfinished Business", "Gone with a Trace", "Deal No Deal", "Dangerous Debt", "Together Again"],
  },
  "cw-s7-finale": {
    id: "cw-s7-finale",
    seriesId: "clonewars",
    number: 7,
    label: "S7: The Final Season",
    episodes: 4,
    year: 2020,
    sliceOf: "cw-s7",
    episodeOffset: 8,
    episodeTitles: ["Old Friends Not Forgotten", "The Phantom Apprentice", "Shattered", "Victory and Death"],
  },

  // Curated CONTENT SLICES of cw-s1..cw-s7 and tj-s1, used by the "Anakin
  // Skywalker" STORY_LINE (see STORY_LINES below, and its
  // `chapters.chronological`) - each one is the real season, but filtered
  // down to just the episodes
  // that are actually about Anakin (picked by the user; episode numbers
  // cross-checked against each season's own episodeTitles above, not
  // re-derived from memory). Unlike cw-s7-early/-finale above, the picked
  // episodes aren't one contiguous run - `episodeNumbers` (an explicit,
  // ordered list of real episode numbers) replaces episodeOffset for that:
  // realEpisodeNumber() in app.js indexes into it instead of doing offset
  // arithmetic, and seasonDisplayLabel() skips the usual "(eXX-eYY)" range
  // for the same reason - there's no single contiguous range left to
  // describe, so the label stays plain and the meta line's own bare
  // episode count (see seasonMetaLineText() in app.js) is what tells you
  // how many made the cut. episodeTitles below is still just the matching
  // subset of the real season's titles, in the same order as
  // episodeNumbers.
  //   These merge into ONE normal "Star Wars: The Clone Wars" card (one row
  // per season) exactly like a run of whole adjacent seasons would - same
  // groupEraItems() (app.js) merge-by-seriesId logic, untouched - just with
  // fewer episodes listed per row.
  //   The remaining, non-Anakin episodes of these same seasons simply
  // aren't shown when this story line is selected - it's Anakin's story
  // only, not a full-content browser. Selecting "ALL" (no story line) still
  // shows the real, whole cw-s1..cw-s7/tj-s1 seasons untouched, and either
  // view is still checkable from the other, since a slice's episodeId()
  // always resolves back to the same real season.
  "cw-s1-anakin": {
    id: "cw-s1-anakin",
    seriesId: "clonewars",
    number: 1,
    label: "Season 1",
    episodes: 12,
    year: 2008,
    sliceOf: "cw-s1",
    episodeNumbers: [2, 3, 4, 6, 7, 13, 14, 17, 18, 19, 20, 21],
    episodeTitles: [
      "Rising Malevolence",
      "Shadow of Malevolence",
      "Destroy Malevolence",
      "Downfall of a Droid",
      "Duel of the Droids",
      "Jedi Crash",
      "Defenders of Peace",
      "Blue Shadow Virus",
      "Mystery of a Thousand Moons",
      "Storm Over Ryloth",
      "Innocents of Ryloth",
      "Liberty on Ryloth",
    ],
  },
  "cw-s2-anakin": {
    id: "cw-s2-anakin",
    seriesId: "clonewars",
    number: 2,
    label: "S2: Rise of the Bounty Hunters",
    episodes: 16,
    year: 2009,
    sliceOf: "cw-s2",
    episodeNumbers: [1, 2, 3, 5, 6, 7, 8, 11, 12, 13, 14, 18, 19, 20, 21, 22],
    episodeTitles: [
      "Holocron Heist",
      "Cargo of Doom",
      "Children of the Force",
      "Landing at Point Rain",
      "Weapons Factory",
      "Legacy of Terror",
      "Brain Invaders",
      "Lightsaber Lost",
      "The Mandalore Plot",
      "Voyage of Temptation",
      "Duchess of Mandalore",
      "The Zillo Beast",
      "The Zillo Beast Strikes Back",
      "Death Trap",
      "R2 Come Home",
      "Lethal Trackdown",
    ],
  },
  // Includes the Mortis trilogy (E15-E17) - widely considered the single
  // most important arc for Anakin's whole character arc (the Chosen One
  // prophecy, the Father/Son/Daughter as literal embodiments of the
  // Force's two sides) - the user flagged this one explicitly as an
  // "absolute must-watch".
  "cw-s3-anakin": {
    id: "cw-s3-anakin",
    seriesId: "clonewars",
    number: 3,
    label: "S3: Secrets Revealed",
    episodes: 10,
    year: 2010,
    sliceOf: "cw-s3",
    episodeNumbers: [1, 2, 10, 11, 15, 16, 17, 18, 19, 20],
    episodeTitles: [
      "Clone Cadets",
      "ARC Troopers",
      "Heroes on Both Sides",
      "Pursuit of Peace",
      "Overlords",
      "Altar of Mortis",
      "Ghosts of Mortis",
      "The Citadel",
      "Counter Attack",
      "Citadel Rescue",
    ],
  },
  "cw-s4-anakin": {
    id: "cw-s4-anakin",
    seriesId: "clonewars",
    number: 4,
    label: "S4: Battle Lines",
    episodes: 11,
    year: 2011,
    sliceOf: "cw-s4",
    episodeNumbers: [1, 2, 3, 4, 11, 12, 13, 15, 16, 17, 18],
    episodeTitles: [
      "Water War",
      "Gungan Attack",
      "Prisoners",
      "Shadow Warrior",
      "Kidnapped",
      "Slaves of the Republic",
      "Escape from Kadavo",
      "Deception",
      "Friends and Enemies",
      "The Box",
      "Crisis on Naboo",
    ],
  },
  // Includes Ahsoka's frame-up/trial arc (E17-E20) - the user flagged this
  // one explicitly too as an "absolute must-watch": it defines Anakin and
  // Ahsoka's bond going into the back half of the war, and her subsequent
  // (temporary) departure from the Jedi Order.
  "cw-s5-anakin": {
    id: "cw-s5-anakin",
    seriesId: "clonewars",
    number: 5,
    label: "Season 5",
    episodes: 8,
    year: 2012,
    sliceOf: "cw-s5",
    episodeNumbers: [2, 3, 4, 5, 17, 18, 19, 20],
    episodeTitles: [
      "A War on Two Fronts",
      "Front Runners",
      "The Soft War",
      "Tipping Points",
      "Sabotage",
      "The Jedi Who Knew Too Much",
      "To Catch a Jedi",
      "The Wrong Jedi",
    ],
  },
  "cw-s6-anakin": {
    id: "cw-s6-anakin",
    seriesId: "clonewars",
    number: 6,
    label: "S6: The Lost Missions",
    episodes: 8,
    year: 2014,
    sliceOf: "cw-s6",
    episodeNumbers: [1, 2, 3, 4, 10, 11, 12, 13],
    episodeTitles: ["The Unknown", "Conspiracy", "Fugitive", "Orders", "The Lost One", "Voices", "Destiny", "Sacrifice"],
  },
  // Just the Bad Batch arc (E1-E4) - used by the "Anakin Skywalker"
  // STORY_LINE (see its own comment below) to replace cw-s7-early wherever
  // that appears, sitting at that same pre-Revenge-of-the-Sith position.
  // The rest of the season (E9-E12, the Siege of Mandalore) plays out
  // during/after the film - see cw-s7-siege below, which replaces
  // cw-s7-finale at ITS own post-film position instead.
  "cw-s7-anakin": {
    id: "cw-s7-anakin",
    seriesId: "clonewars",
    number: 7,
    label: "S7: The Final Season",
    episodes: 4,
    year: 2020,
    sliceOf: "cw-s7",
    episodeNumbers: [1, 2, 3, 4],
    episodeTitles: ["The Bad Batch", "A Distant Echo", "On the Wings of Keeradaks", "Unfinished Business"],
  },
  // The Siege of Mandalore (E9-E12) - Anakin's last scene with Ahsoka and
  // handing over her division (E9) before he leaves to rescue the
  // Chancellor, through Ahsoka vs. Maul and Order 66 hitting the 501st
  // (E10-E12). Used directly by the "Anakin Skywalker" STORY_LINE's own
  // `chapters.chronological` (see STORY_LINES below) - its "Fall" chapter.
  "cw-s7-siege": {
    id: "cw-s7-siege",
    seriesId: "clonewars",
    number: 7,
    label: "S7: The Final Season",
    episodes: 4,
    year: 2020,
    sliceOf: "cw-s7",
    episodeNumbers: [9, 10, 11, 12],
    episodeTitles: ["Old Friends Not Forgotten", "The Phantom Apprentice", "Shattered", "Victory and Death"],
  },
  // Dooku's turn to the dark side - the one Anakin-relevant episode of
  // tj-s1-early's E1-4 (the rest, E1-3, are Qui-Gon/Dooku shorts with no
  // Anakin in them at all). Used by the "Anakin Skywalker" STORY_LINE (see
  // its own comment below) to replace tj-s1-early wherever that appears -
  // sits at that exact same chronological position (right after The
  // Phantom Menace).
  "tj-s1-e4": {
    id: "tj-s1-e4",
    seriesId: "talesJedi",
    number: 1,
    label: "Season 1",
    episodes: 1,
    year: 2022,
    sliceOf: "tj-s1",
    episodeNumbers: [4],
    episodeTitles: ["The Sith Lord"],
  },
  // Ahsoka processing Order 66 and Anakin's fall through her own training
  // flashbacks - the one episode of tj-s1-late's E5-E6 the "Anakin
  // Skywalker" STORY_LINE keeps; E6 ("Resolve") is Ahsoka meeting Bail
  // Organa with no Anakin presence at all, and is dropped from that story
  // line entirely rather than getting a slice of its own.
  "tj-s1-e5": {
    id: "tj-s1-e5",
    seriesId: "talesJedi",
    number: 1,
    label: "Season 1",
    episodes: 1,
    year: 2022,
    sliceOf: "tj-s1",
    episodeNumbers: [5],
    episodeTitles: ["Practice Makes Perfect"],
  },
  // Vader hunting the Rebellion, years after Anakin died: the Siege of
  // Lothal (E1-E2) shows him at the height of his power against the
  // Ghost crew, Twilight of the Apprentice (E21-E22) is the emotional
  // peak - his final duel with his former Padawan, Ahsoka. Used by the
  // "Anakin Skywalker" STORY_LINE to replace rb-s2 wherever that appears -
  // rb-s2's own full episodeTitles are on its own whole-season entry,
  // further down (see the "Rebels titles" comment just below).
  "rb-s2-anakin": {
    id: "rb-s2-anakin",
    seriesId: "rebels",
    number: 2,
    label: "Season 2",
    episodes: 4,
    year: 2015,
    sliceOf: "rb-s2",
    episodeNumbers: [1, 2, 21, 22],
    episodeTitles: ["The Siege of Lothal", "The Siege of Lothal, Part 2", "Twilight of the Apprentice", "Twilight of the Apprentice, Part 2"],
  },
  // Anakin returns - as a Force spirit, testing Ahsoka in a vision of their
  // shared past aboard the very cruiser the Clone Wars began on. Used by
  // the "Anakin Skywalker" STORY_LINE to replace ah-s1 wherever that
  // appears. episodePrefix carries over from ah-s1 below ("Part N", not
  // the default "E") so the pills read "Part 4"/"Part 5" here too,
  // matching the show's own episode titling.
  "ah-s1-anakin": {
    id: "ah-s1-anakin",
    seriesId: "ahsoka",
    number: 1,
    label: "Season 1",
    episodes: 2,
    year: 2023,
    sliceOf: "ah-s1",
    episodeNumbers: [4, 5],
    episodePrefix: "Part ",
    episodeTitles: ["Fallen Jedi", "Shadow Warrior"],
  },

  // Curated CONTENT SLICES of cw-s4/cw-s5/rb-s2/rb-s3, used by the "Maul"
  // STORY_LINE (see STORY_LINES below, and its `chapters.chronological`) -
  // same pattern as the Anakin slices above (episode numbers cross-checked
  // against each season's own episodeTitles, not re-derived from memory).
  // Maul's Chronological chapters also reuse cw-s7-siege above directly
  // (the Siege of Mandalore, E9-12) - he's as central to that arc as
  // Anakin/Ahsoka are, so it needs no Maul-specific slice of its own.
  "cw-s4-maul": {
    id: "cw-s4-maul",
    seriesId: "clonewars",
    number: 4,
    label: "S4: Battle Lines",
    episodes: 2,
    year: 2011,
    sliceOf: "cw-s4",
    episodeNumbers: [21, 22],
    episodeTitles: ["Brothers", "Revenge"],
  },
  // Non-contiguous, like the Anakin slices above: "Revival" (E1) is the
  // direct continuation of cw-s4-maul's finale, "Eminence"/"Shades of
  // Reason"/"The Lawless" (E14-16, the Shadow Collective's takeover of
  // Mandalore) come much later in the same season, after 12 unrelated
  // episodes - but both land in the same STORY_LINE chapter ("Crimelord"),
  // so one slice covers all four rather than splitting them in two.
  "cw-s5-maul": {
    id: "cw-s5-maul",
    seriesId: "clonewars",
    number: 5,
    label: "Season 5",
    episodes: 4,
    year: 2012,
    sliceOf: "cw-s5",
    episodeNumbers: [1, 14, 15, 16],
    episodeTitles: ["Revival", "Eminence", "Shades of Reason", "The Lawless"],
  },
  // Malachor - Maul lures in Kanan and Ezra as his "Old Master" alter ego
  // while, on the same episode's other thread, Ahsoka confronts Vader (see
  // rb-s2-anakin above - both slices cover the exact same two episodes,
  // from each character's own side of it).
  "rb-s2-maul": {
    id: "rb-s2-maul",
    seriesId: "rebels",
    number: 2,
    label: "Season 2",
    episodes: 2,
    year: 2015,
    sliceOf: "rb-s2",
    episodeNumbers: [21, 22],
    episodeTitles: ["Twilight of the Apprentice", "Twilight of the Apprentice, Part 2"],
  },
  // Maul's last arc - manipulating Ezra with visions of his lost family
  // (E3, E11), through his final duel with Obi-Wan on Tatooine and death
  // (E20, "Twin Suns").
  "rb-s3-maul": {
    id: "rb-s3-maul",
    seriesId: "rebels",
    number: 3,
    label: "Season 3",
    episodes: 3,
    year: 2016,
    sliceOf: "rb-s3",
    episodeNumbers: [3, 11, 20],
    episodeTitles: ["The Holocrons of Fate", "Visions and Voices", "Twin Suns"],
  },

  // Rebels titles plain episode names, no official numbering convention -
  // default "E" prefix, same as Clone Wars. Several two-part episodes
  // aired as one-hour specials sharing one title - the second half is
  // suffixed "Part 2"/"Part I"/"Part II" per how each season's official
  // titling actually differs (S1-S3 append a bare "Part 2", S4 spells
  // "Part 1"/"Part 2" into both halves) - not normalized, matches source.
  "rb-s1": {
    id: "rb-s1",
    seriesId: "rebels",
    number: 1,
    label: "Season 1",
    episodes: 15,
    year: 2014,
    episodeTitles: ["Spark of Rebellion", "Spark of Rebellion, Part 2", "Droids in Distress", "Fighter Flight", "Rise of the Old Masters", "Breaking Ranks", "Out of Darkness", "Empire Day", "Gathering Forces", "Path of the Jedi", "Idiot's Array", "Vision of Hope", "Call to Action", "Rebel Resolve", "Fire Across the Galaxy"],
    // "Spark of Rebellion" aired as one 44-minute TV movie (both halves at
    // once) - split evenly across its two episode entries here, same
    // treatment as every other two-parter that aired combined below.
    episodeRuntimes: [22, 22, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24],
  },
  "rb-s2": {
    id: "rb-s2",
    seriesId: "rebels",
    number: 2,
    label: "Season 2",
    episodes: 22,
    year: 2015,
    episodeTitles: ["The Siege of Lothal", "The Siege of Lothal, Part 2", "The Lost Commanders", "Relics of the Old Republic", "Always Two There Are", "Brothers of the Broken Horn", "Wings of the Master", "Blood Sisters", "Stealth Strike", "The Future of the Force", "Legacy", "A Princess on Lothal", "The Protector of Concord Dawn", "Legends of the Lasat", "The Call", "Homecoming", "The Honorable Ones", "Shroud of Darkness", "The Forgotten Droid", "The Mystery of Chopper Base", "Twilight of the Apprentice", "Twilight of the Apprentice, Part 2"],
    // Both two-parters (the premiere AND the finale) aired combined as one
    // TV movie each - split evenly across their two episode entries here.
    episodeRuntimes: [23, 23, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 22, 22],
  },
  "rb-s3": {
    id: "rb-s3",
    seriesId: "rebels",
    number: 3,
    label: "Season 3",
    episodes: 22,
    year: 2016,
    episodeTitles: ["Steps Into Shadow", "Steps Into Shadow, Part 2", "The Holocrons of Fate", "The Antilles Extraction", "Hera's Heroes", "The Last Battle", "Imperial Supercommandos", "Iron Squadron", "The Wynkahthu Job", "An Inside Man", "Visions and Voices", "Ghosts of Geonosis", "Ghosts of Geonosis, Part 2", "Warhead", "Trials of the Darksaber", "Legacy of Mandalore", "Through Imperial Eyes", "Secret Cargo", "Double Agent Droid", "Twin Suns", "Zero Hour", "Zero Hour, Part 2"],
    // Only the premiere ("Steps Into Shadow") aired combined as one TV
    // movie - split evenly. "Ghosts of Geonosis" and "Zero Hour" aired as
    // two separate, individually-timed episodes despite the shared title.
    episodeRuntimes: [22, 22, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24],
  },
  "rb-s4": {
    id: "rb-s4",
    seriesId: "rebels",
    number: 4,
    label: "Season 4",
    episodes: 16,
    year: 2017,
    episodeTitles: ["Heroes of Mandalore, Part 1", "Heroes of Mandalore, Part 2", "In the Name of the Rebellion, Part 1", "In the Name of the Rebellion, Part 2", "The Occupation", "Flight of the Defender", "Kindred", "Crawler Commandeers", "Rebel Assault", "Jedi Night", "DUME", "Wolves and a Door", "A World Between Worlds", "A Fool's Hope", "Family Reunion – and Farewell, Part 1", "Family Reunion – and Farewell, Part 2"],
    episodeRuntimes: [24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24, 24],
  },

  "bb-s1": {
    id: "bb-s1",
    seriesId: "badbatch",
    number: 1,
    label: "Season 1",
    episodes: 16,
    year: 2021,
    episodeTitles: ["Aftermath", "Cut and Run", "Replacements", "Cornered", "Rampage", "Decommissioned", "Battle Scars", "Reunion", "Bounty Lost", "Common Ground", "Devil's Deal", "Rescue on Ryloth", "Infested", "War-Mantle", "Return to Kamino", "Kamino Lost"],
    episodeRuntimes: [76, 32, 30, 27, 27, 26, 29, 28, 29, 30, 30, 30, 30, 30, 28, 30],
  },
  "bb-s2": {
    id: "bb-s2",
    seriesId: "badbatch",
    number: 2,
    label: "Season 2",
    episodes: 16,
    year: 2023,
    episodeTitles: ["Spoils of War", "Ruins of War", "The Solitary Clone", "Faster", "Entombed", "Tribe", "The Clone Conspiracy", "Truth and Consequences", "The Crossing", "Retrieval", "Metamorphosis", "The Outpost", "Pabu", "Tipping Point", "The Summit", "Plan 99"],
    episodeRuntimes: [24, 28, 30, 26, 29, 28, 29, 31, 30, 29, 30, 32, 29, 30, 28, 29],
  },
  "bb-s3": {
    id: "bb-s3",
    seriesId: "badbatch",
    number: 3,
    label: "Season 3",
    episodes: 15,
    year: 2024,
    episodeTitles: ["Confined", "Paths Unknown", "Shadows of Tantiss", "A Different Approach", "The Return", "Infiltration", "Extraction", "Bad Territory", "The Harbinger", "Identity Crisis", "Point of No Return", "Juggernaut", "Into the Breach", "Flash Strike", "The Cavalry Has Arrived"],
    episodeRuntimes: [33, 27, 27, 28, 27, 28, 25, 28, 27, 25, 24, 23, 26, 24, 51],
  },

  // Maul - Shadow Lord officially numbers/titles episodes as "Chapter N",
  // same episodePrefix override pattern as Mandalorian/Boba Fett above.
  //   Unreleased (2026) - no per-episode runtimes exist anywhere yet to
  // verify, unlike every other show's episodeRuntimes above. totalRuntimeMin
  // (9h7min, per the user) is a season-level total instead - see
  // seasonTotalRuntimeMin() in app.js: it's only usable for a card showing
  // the WHOLE season, since there's no real per-episode split to sum a
  // partial slice from. Replace with a real episodeRuntimes array (and
  // drop this field) once the season actually airs and episode-by-episode
  // lengths are known.
  "maul-s1": {
    id: "maul-s1",
    seriesId: "maul",
    number: 1,
    label: "Season 1",
    episodes: 10,
    year: 2026,
    totalRuntimeMin: 547,
    episodePrefix: "Chapter ",
    episodeTitles: ["The Dark Revenge", "Sinister Schemes", "Whispers in the Unknown", "Pride and Vengeance", "Inquisition", "Night of the Hunted", "Call to the Oblivion", "The Creeping Fear", "Strange Allies", "Finale"],
  },

  "te-s1": {
    id: "te-s1",
    seriesId: "talesEmpire",
    number: 1,
    label: "Season 1",
    episodes: 6,
    year: 2024,
    episodeTitles: ["The Path of Fear", "The Path of Anger", "The Path of Hate", "Devoted", "Realization", "The Way Out"],
    episodeRuntimes: [17, 15, 14, 17, 13, 17],
  },

  "an-s1": {
    id: "an-s1",
    seriesId: "andor",
    number: 1,
    label: "Season 1",
    episodes: 12,
    year: 2022,
    episodeTitles: ["Kassa", "That Would Be Me", "Reckoning", "Aldhani", "The Axe Forgets", "The Eye", "Announcement", "Narkina 5", "Nobody's Listening!", "One Way Out", "Daughter of Ferrix", "Rix Road"],
    episodeRuntimes: [42, 38, 43, 50, 46, 54, 53, 57, 50, 46, 46, 57],
  },
  "an-s2": {
    id: "an-s2",
    seriesId: "andor",
    number: 2,
    label: "Season 2",
    episodes: 12,
    year: 2025,
    episodeTitles: ["One Year Later", "Sagrona Teema", "Harvest", "Ever Been to Ghorman?", "I Have Friends Everywhere", "What a Festive Evening", "Messenger", "Who Are You?", "Welcome to the Rebellion", "Make It Stop", "Who Else Knows?", "Jedha, Kyber, Erso"],
    episodeRuntimes: [54, 47, 56, 57, 57, 58, 46, 50, 60, 51, 45, 49],
  },

  // S2 left out, doesn't exist yet (only announced, no confirmed episode
  // count). Ahsoka officially titles episodes "Part One: ...", "Part Two: ..." etc
  // (spelled-out ordinals, not numerals) - same episodePrefix override
  // pattern as Mandalorian below, just rendered with a numeral ("Part 1:")
  // since the pill renderer only knows how to append numbers.
  "ah-s1": {
    id: "ah-s1",
    seriesId: "ahsoka",
    number: 1,
    label: "Season 1",
    episodes: 8,
    year: 2023,
    episodePrefix: "Part ",
    episodeTitles: ["Master and Apprentice", "Toil and Trouble", "Time to Fly", "Fallen Jedi", "Shadow Warrior", "Far, Far Away", "Dreams and Madness", "The Jedi, the Witch, and the Warlord"],
    episodeRuntimes: [57, 44, 37, 41, 52, 49, 46, 49],
  },

  // Season 2 - upcoming, premieres Jan 20, 2027 on Disney+ (announced at
  // D23 2026, StarWars.com). Picks up right where season 1 ends, so it
  // sits right after ah-s1 on the Chronological axis and merges into the
  // same card there. Episode count not announced yet (`episodes: null`).
  "ah-s2": {
    id: "ah-s2",
    seriesId: "ahsoka",
    number: 2,
    label: "Season 2",
    episodes: null,
    year: 2027,
    releaseDate: "2027-01-20",
  },

  // The Mandalorian officially numbers/titles episodes as "Chapter N",
  // counting straight through across seasons instead of resetting each
  // season (S2 starts at Chapter 9, S3 at Chapter 17) - episodePrefix
  // overrides the usual "EN:" pills with that, episodeOffset carries the
  // running chapter count the same way it would for a sliced season.
  "md-s1": {
    id: "md-s1",
    seriesId: "mandalorian",
    number: 1,
    label: "Season 1",
    episodes: 8,
    year: 2019,
    episodePrefix: "Chapter ",
    episodeTitles: ["The Mandalorian", "The Child", "The Sin", "Sanctuary", "The Gunslinger", "The Prisoner", "The Reckoning", "Redemption"],
    episodeRuntimes: [41, 34, 39, 43, 37, 45, 42, 50],
  },
  "md-s2": {
    id: "md-s2",
    seriesId: "mandalorian",
    number: 2,
    label: "Season 2",
    episodes: 8,
    year: 2020,
    episodeOffset: 8,
    episodePrefix: "Chapter ",
    episodeTitles: ["The Marshal", "The Passenger", "The Heiress", "The Siege", "The Jedi", "The Tragedy", "The Believer", "The Rescue"],
    episodeRuntimes: [56, 43, 37, 41, 48, 35, 40, 48],
  },
  "md-s3": {
    id: "md-s3",
    seriesId: "mandalorian",
    number: 3,
    label: "Season 3",
    episodes: 8,
    year: 2023,
    episodeOffset: 16,
    episodePrefix: "Chapter ",
    episodeTitles: ["The Apostate", "The Mines of Mandalore", "The Convert", "The Foundling", "The Pirate", "Guns for Hire", "The Spies", "The Return"],
    episodeRuntimes: [38, 45, 59, 33, 44, 47, 54, 42],
  },

  // The Book of Boba Fett officially numbers/titles episodes as "Chapter N"
  // too, same as The Mandalorian above (production even referred to it
  // internally as Mandalorian S3) - same episodePrefix override.
  "bf-s1": {
    id: "bf-s1",
    seriesId: "bobafett",
    number: 1,
    label: "Season 1",
    episodes: 7,
    year: 2021,
    episodePrefix: "Chapter ",
    episodeTitles: ["Stranger in a Strange Land", "The Tribes of Tatooine", "The Streets of Mos Espa", "The Gathering Storm", "Return of the Mandalorian", "From the Desert Comes a Stranger", "In the Name of Honor"],
    episodeRuntimes: [40, 54, 40, 50, 53, 48, 62],
  },

  "ac-s1": {
    id: "ac-s1",
    seriesId: "acolyte",
    number: 1,
    label: "Season 1",
    episodes: 8,
    year: 2024,
    // curated per-episode titles - see episodeTitles in app.js for how
    // these become "E1: Lost / Found" etc. on the episode pills. Most
    // shows don't have this (SEASONS only tracks a plain episode count
    // for them), which falls back to plain "Episode N" pills instead.
    episodeTitles: ["Lost / Found", "Revenge / Justice", "Destiny", "Day", "Night", "Teach / Corrupt", "Choice", "The Acolyte"],
    episodeRuntimes: [43, 39, 45, 35, 35, 39, 44, 49],
  },

  // Skeleton Crew, unlike Mandalorian/Boba Fett/Ahsoka above, does NOT
  // officially number episodes as "Chapter N" - just plain titles - so no
  // episodePrefix override, same as The Acolyte.
  "sc-s1": {
    id: "sc-s1",
    seriesId: "skeletonCrew",
    number: 1,
    label: "Season 1",
    episodes: 8,
    year: 2024,
    episodeTitles: ["This Could Be a Real Adventure", "Way, Way Out Past the Barrier", "Very Interesting, As an Astrogation Problem", "Can't Say I Remember No At Attin", "You Have a Lot to Learn About Pirates", "Zero Friends Again", "We're Gonna Be in So Much Trouble", "The Real Good Guys"],
    episodeRuntimes: [49, 32, 40, 39, 46, 34, 37, 39],
  },

  // Obi-Wan Kenobi's formal episode titles ARE just the ordinal ("Part
  // I".."Part VI") - no separate subtitle exists, unlike every other
  // curated show here. episodeTitlesAreSelfNumbered suppresses the usual
  // added "EN:" prefix (see buildEpisodePillsHtml in app.js) since "Part
  // I" already states its own position - printing "E1: Part I" would be
  // redundant, and the prefix+arabic-numeral mechanism can't produce the
  // official roman numeral anyway.
  "kenobi-s1": {
    id: "kenobi-s1",
    seriesId: "kenobi",
    number: 1,
    label: "Season 1",
    episodes: 6,
    year: 2022,
    episodeTitles: ["Part I", "Part II", "Part III", "Part IV", "Part V", "Part VI"],
    episodeTitlesAreSelfNumbered: true,
    episodeRuntimes: [56, 42, 48, 39, 43, 52],
  },

  // "The Recruit" is a two-part pilot (E1-E2) and "No Escape" a two-part
  // finale (E20-E21), both officially counted as separate episodes - 21
  // total, matching the season's real broadcast numbering.
  "res-s1": {
    id: "res-s1",
    seriesId: "resistance",
    number: 1,
    label: "Season 1",
    episodes: 21,
    year: 2018,
    episodeTitles: ["The Recruit: Part 1", "The Recruit: Part 2", "The Triple Dark", "Fuel for the Fire", "The High Tower", "The Children from Tehar", "Signal from Sector Six", "Synara's Score", "The Platform Classic", "Secrets and Holograms", "Station Theta Black", "Bibo", "Dangerous Business", "The Doza Dilemma", "The First Order Occupation", "The New Trooper", "The Core Problem", "The Disappeared", "Descent", "No Escape: Part 1", "No Escape: Part 2"],
    // "The Recruit" aired as one 44-minute TV movie (both halves at once) -
    // split evenly across its two episode entries here.
    episodeRuntimes: [22, 22, 25, 25, 25, 25, 25, 25, 25, 25, 24, 25, 24, 25, 24, 22, 24, 25, 25, 25, 25],
  },
  // episodes was wrong here (17, missing the two-part finale below) -
  // corrected to the real broadcast count of 19 per user confirmation.
  "res-s2": {
    id: "res-s2",
    seriesId: "resistance",
    number: 2,
    label: "Season 2",
    episodes: 19,
    year: 2019,
    episodeTitles: ["Into the Unknown", "A Quick Salvage Run", "Live Fire", "Hunt on Celsor 3", "The Engineer", "From Beneath", "The Relic Raiders", "Rendezvous Point", "The Voxx Vortex 5000", "Kaz's Curse", "Station to Station", "The Missing Agent", "Breakout", "The Mutiny", "The New World", "No Place Safe", "Rebuilding the Resistance", "The Escape: Part 1", "The Escape: Part 2"],
    // "The Escape" aired as one 44-minute TV movie (both halves at once) -
    // split evenly across its two episode entries here.
    episodeRuntimes: [26, 26, 26, 26, 26, 25, 25, 26, 26, 26, 26, 25, 26, 26, 26, 26, 26, 22, 22],
  },
  // Same split treatment as Clone Wars S7 above - used ONLY by the
  // chronological ordering (Release Order keeps res-s1 whole). E1-E19
  // stay before Episode VII/VIII, E20-E21 (the Starkiller Base aftermath,
  // leading straight into Episode VIII's fallout) move to their own spot
  // right after it instead. Each slice gets its own subset of res-s1's
  // episodeTitles above, same pattern as cw-s7-early/-finale - and the
  // same plain label + auto-appended episode range (see
  // seasonDisplayLabel() in app.js).
  "res-s1-early": {
    id: "res-s1-early",
    seriesId: "resistance",
    number: 1,
    label: "Season 1",
    episodes: 19,
    year: 2018,
    sliceOf: "res-s1",
    episodeOffset: 0,
    episodeTitles: ["The Recruit: Part 1", "The Recruit: Part 2", "The Triple Dark", "Fuel for the Fire", "The High Tower", "The Children from Tehar", "Signal from Sector Six", "Synara's Score", "The Platform Classic", "Secrets and Holograms", "Station Theta Black", "Bibo", "Dangerous Business", "The Doza Dilemma", "The First Order Occupation", "The New Trooper", "The Core Problem", "The Disappeared", "Descent"],
  },
  "res-s1-finale": {
    id: "res-s1-finale",
    seriesId: "resistance",
    number: 1,
    label: "Season 1",
    episodes: 2,
    year: 2018,
    sliceOf: "res-s1",
    episodeOffset: 19,
    episodeTitles: ["No Escape: Part 1", "No Escape: Part 2"],
  },

  "tj-s1": {
    id: "tj-s1",
    seriesId: "talesJedi",
    number: 1,
    label: "Season 1",
    episodes: 6,
    year: 2022,
    episodeTitles: ["Life and Death", "Justice", "Choices", "The Sith Lord", "Practice Makes Perfect", "Resolve"],
    episodeRuntimes: [19, 16, 16, 18, 13, 17],
  },
  // Same split treatment as Clone Wars S7 / Resistance S1 above - used
  // ONLY by the chronological ordering (Release Order keeps tj-s1 whole).
  // E1-E4 (the Dooku shorts, cca 36-22 BBY) sit right after The Phantom
  // Menace; E5-E6 (the Ahsoka shorts, 19 - cca 18 BBY) are chronologically
  // much later and move to their own spot right after The Bad Batch. Each
  // slice gets its own subset of tj-s1's episodeTitles above (see cw-s7-
  // early/-finale for why - buildEpisodePillsHtml indexes by the slice's
  // own local loop position, not the real episode number) - and the same
  // plain label + auto-appended episode range (see seasonDisplayLabel() in
  // app.js).
  "tj-s1-early": {
    id: "tj-s1-early",
    seriesId: "talesJedi",
    number: 1,
    label: "Season 1",
    episodes: 4,
    year: 2022,
    sliceOf: "tj-s1",
    episodeOffset: 0,
    episodeTitles: ["Life and Death", "Justice", "Choices", "The Sith Lord"],
  },
  "tj-s1-late": {
    id: "tj-s1-late",
    seriesId: "talesJedi",
    number: 1,
    label: "Season 1",
    episodes: 2,
    year: 2022,
    sliceOf: "tj-s1",
    episodeOffset: 4,
    episodeTitles: ["Practice Makes Perfect", "Resolve"],
  },

  "tu-s1": {
    id: "tu-s1",
    seriesId: "talesUnderworld",
    number: 1,
    label: "Season 1",
    episodes: 6,
    year: 2025,
    episodeTitles: ["A Way Forward", "Friends", "One Warrior to Another", "The Good Life", "A Good Turn", "One Good Deed"],
    episodeRuntimes: [17, 16, 18, 16, 14, 17],
  },

  "yj-s1": { id: "yj-s1", seriesId: "youngJedi", number: 1, label: "Season 1", episodes: 25, year: 2023 },
  "yj-s2": { id: "yj-s2", seriesId: "youngJedi", number: 2, label: "Season 2", episodes: 23, year: 2024 },
  "yj-s3": { id: "yj-s3", seriesId: "youngJedi", number: 3, label: "Season 3", episodes: 7, year: 2025 },
};

const ORDERINGS_STARWARS = [
  {
    id: "chronological",
    label: "Chronological",
    description: "Ideal if you're already familiar with the main storyline and want to experience every event in exact chronological sequence.",
    // Eras are taken from the user's own original in-universe reference
    // sheet (no longer kept in this repo) - see the comment above ORDERINGS
    // for the couple of deliberate departures from it (Young Jedi Adventures
    // dropped, Maul / Tales of the Underworld kept and slotted in by their
    // known setting since the sheet doesn't cover them, Ahsoka added since
    // the sheet lists it but no data for it existed yet). Item ORDER within
    // an era is sorted by each title's own earliest in-story year - "as it
    // actually happened" - not by the sheet's row order, which occasionally
    // reflects a recommended watch order instead (Tales of the Jedi and
    // Tales of the Empire are the two titles where this makes a visible
    // difference, see the notes on era "pt" and "an" below).
    //
    // yearBands: the small in-universe year strip drawn above each era's
    // cards (see drawYearBands in app.js). One entry per group of
    // consecutive rendered cards that share (roughly) the same in-story
    // year - `span` says how many cards-in-a-row that label covers, and
    // all the spans in one era must add up to that era's total card count
    // post-merge (movies + merged series groups). Deliberately coarse, not
    // a precise per-title reading - see the CSV for exact figures.
    // `milestone` marks the single point the axis calls out: year 0, the
    // Battle of Yavin (A New Hope).
    //
    // gapBefore: eras separated from the previous one by a big in-universe
    // jump get pulled further away on the axis so the empty stretch of
    // time actually reads as empty (see .era-block--gap-before in css).
    eras: [
      {
        id: "hr",
        label: "The High Republic",
        description: "The Republic thrives under the Jedi's watch – until a hidden threat the Order never sees coming.",
        itemIds: ["ac-s1"],
        yearBands: [{ label: "cca 132 BBY", span: 1 }],
      },
      {
        id: "pt",
        label: "Fall of the Jedi",
        description: "A Sith lord's scheme ignites a galaxy-wide war that will bring the Jedi to ruin.",
        // ~100 years pass between the High Republic and here
        gapBefore: true,
        // Tales of the Jedi's E1-E4 (the Dooku shorts) sit right after The
        // Phantom Menace - see the tj-s1-early/-late split in SEASONS
        // above; E5-E6 (the Ahsoka shorts) are much later and move to
        // their own spot after The Bad Batch instead, in "Reign of the
        // Empire" below. The Clone Wars (movie + seasons 1-6, plus S7's
        // first 8 episodes) takes place between Episode II and III, and
        // nothing else falls chronologically between them, so they merge
        // into one poster. S7's last 4 episodes are their own card AFTER
        // Revenge of the Sith instead - see the cw-s7-early / cw-s7-finale
        // split in SEASONS above - since they play out during/after Order
        // 66, not before it.
        itemIds: ["ep1", "tj-s1-early", "ep2", "clonewarsMovie", "cw-s1", "cw-s2", "cw-s3", "cw-s4", "cw-s5", "cw-s6", "cw-s7-early", "ep3", "cw-s7-finale"],
        yearBands: [
          { label: "32 BBY", span: 1 },
          { label: "cca 36–22 BBY", span: 1 },
          { label: "22 BBY", span: 2 },
          { label: "22–19 BBY", span: 1 },
          { label: "19 BBY", span: 2 },
        ],
      },
      {
        id: "an",
        label: "Reign of the Empire",
        description: "The Empire rules unchallenged while the last Jedi hide in the shadows.",
        // Again sorted by earliest in-story year, not the reference sheet's
        // watch-order row sequence: Tales of the Underworld opens the era
        // (per starwars.com), Tales of the Empire's earliest shorts land
        // right alongside it (its own episodes actually stretch all the way
        // to the New Republic era, but this is the one card it gets), Bad
        // Batch follows right on Order 66's heels (S1-3 together, nothing
        // between them), Tales of the Jedi's E5-E6 (the Ahsoka shorts) right after that -
        // see the tj-s1-early/-late split in SEASONS above - Maul roams
        // the underworld shortly after, Kenobi ~9 years before Rogue One.
        //   Andor and Rebels interleave rather than each running as one
        // block (Andor S1, Rebels S1-3, Andor S2, Rebels S4, Rogue One) -
        // both shows' own seasons span multiple years apiece (Andor S1:
        // 5-4 BBY, S2: 4-1 BBY; Rebels: 5-1 BBY end to end), so a strict
        // "earliest year" sort interleaves them this way rather than
        // grouping each show's seasons together the way Bad Batch's do.
        // Andor S1 and Rebels S1-3 no longer sit adjacent to their own
        // other season, so they render as smaller/separate cards here
        // instead of merging into one big per-show card (see
        // groupEraItems() in app.js).
        itemIds: ["tu-s1", "te-s1", "bb-s1", "bb-s2", "bb-s3", "tj-s1-late", "maul-s1", "solo", "kenobi-s1", "an-s1", "rb-s1", "rb-s2", "rb-s3", "an-s2", "rb-s4", "rogue"],
        yearBands: [
          { label: "cca 19 BBY", span: 1 },
          { label: "cca 19 – 0 BBY", span: 1 },
          { label: "19 – cca 17 BBY", span: 1 },
          { label: "19 – cca 18 BBY", span: 1 },
          { label: "cca 18 BBY", span: 1 },
          { label: "13 – 10 BBY", span: 1 },
          { label: "9 BBY", span: 1 },
          { label: "5 – 4 BBY", span: 1 },
          { label: "cca 5 – 2 BBY", span: 1 },
          { label: "cca 4 – 1 BBY", span: 1 },
          { label: "1 BBY", span: 1 },
          { label: "0 BBY", span: 1 },
        ],
      },
      {
        id: "ot",
        label: "Age of Rebellion",
        description: "A scattered Rebellion keeps hope alive against the might of the Empire.",
        itemIds: ["ep4", "ep5", "ep6"],
        yearBands: [
          { label: "0 BBY", span: 1, milestone: "Battle of Yavin" },
          { label: "2 ABY", span: 1 },
          { label: "4 ABY", span: 1 },
        ],
      },
      {
        id: "nr",
        label: "The New Republic",
        description: "The Empire has fallen, but the fledgling New Republic faces its remnants and a fragile peace.",
        // ah-s2 (upcoming) directly follows ah-s1 and merges into the same
        // card, so the bands below are unchanged.
        itemIds: ["md-s1", "md-s2", "bf-s1", "md-s3", "ah-s1", "ah-s2", "sc-s1", "mandoGrogu"],
        yearBands: [
          { label: "9 ABY", span: 1 },
          { label: "cca 9–10 ABY", span: 1 },
          { label: "cca 9–11 ABY", span: 3 },
          { label: "cca 10–12 ABY", span: 1 },
        ],
      },
      {
        id: "st",
        label: "Rise of the First Order",
        description: "From the Empire's ashes rises the First Order, met by a new generation of heroes.",
        // ~22 years pass between the fall of the Empire's remnants and here
        gapBefore: true,
        // Resistance begins just before The Force Awakens and leads
        // straight into it - S1's last 2 episodes (Starkiller Base's
        // fallout) are split off to sit right after The Last Jedi instead
        // of with the rest of the season, see res-s1-early/-finale above
        // starfighter (upcoming, ~5 years after Exegol) closes this era.
        itemIds: ["res-s1-early", "ep7", "ep8", "res-s1-finale", "res-s2", "ep9", "starfighter"],
        yearBands: [
          { label: "34 ABY", span: 3 },
          { label: "34–35 ABY", span: 2 },
          { label: "35 ABY", span: 1 },
          { label: "cca 40 ABY", span: 1 },
        ],
      },
    ],
  },
  {
    id: "release",
    label: "Release Order",
    description: "Ideal for your first watch. Follow the release order and experience all the plot twists, shocking reveals, and nostalgic callbacks just like millions of fans before you.",
    // ONE flat era, deliberately - this used to be split into "Original
    // Trilogy" / "Prequel Trilogy" / "Sequel Trilogy" + a fourth grab-bag
    // era for everything else, which forced the three trilogies to sit
    // apart from whatever else released around the same time even though
    // this mode's whole point is "what actually came out, in what order".
    // Every movie and season - trilogies included - is one single itemIds
    // list here, sorted purely by real-world release year (Young Jedi
    // Adventures is still the one deliberate exception, left out of
    // Release Order entirely - see the chronological ordering's own
    // comment on it). Seasons of the same show that released with nothing
    // else coming out in between still automatically share one poster
    // (see groupEraItems in app.js) - that's why e.g. cw-s1..cw-s6 sit
    // back to back below while rb-s1/rb-s2 and rb-s3 are split apart by
    // ep7 landing between them in real life.
    eras: [
      {
        id: "all",
        // No label text - a single era now spans the ENTIRE track (every
        // title, one flat list), so era-block__title's centered-on-the-
        // era-block positioning would put any text off in the horizontal
        // middle of the whole multi-thousand-px-wide timeline, invisible
        // without scrolling there first. Leaving it blank still renders
        // its two ::before/::after gradient lines (see style.css), which
        // meet edge-to-edge into one continuous accent rule under the
        // year-band strip - exactly the divider this ordering needs
        // without a title fighting the "Release Order" pill for the same
        // job.
        label: "",
        itemIds: [
          "ep4",
          "ep5",
          "ep6",
          "ep1",
          "ep2",
          "ep3",
          "clonewarsMovie",
          "cw-s1",
          "cw-s2",
          "cw-s3",
          "cw-s4",
          "cw-s5",
          "cw-s6",
          "rb-s1",
          "rb-s2",
          "ep7",
          "rb-s3",
          "rogue",
          "rb-s4",
          "ep8",
          "solo",
          "res-s1",
          "res-s2",
          "md-s1",
          "ep9",
          "cw-s7",
          "md-s2",
          "bb-s1",
          "bf-s1",
          "kenobi-s1",
          "an-s1",
          "tj-s1",
          "bb-s2",
          "md-s3",
          "ah-s1",
          "bb-s3",
          "te-s1",
          "ac-s1",
          "sc-s1",
          "an-s2",
          "tu-s1",
          "maul-s1",
          "mandoGrogu",
          "ah-s2",
          "starfighter",
        ],
        // Real-world release years for the axis strip above the cards -
        // same drawYearBands()/`span` mechanism the chronological ordering
        // uses for its in-universe BBY/ABY years (see the comment on
        // ORDERINGS above), just fed real years instead. `span` counts
        // rendered CARDS, not raw itemIds above - a run of same-show
        // seasons that merges into one card (see groupEraItems) gets ONE
        // band entry covering the real years that single card spans (a
        // range, e.g. cw-s1..cw-s6 becoming one "Star Wars: The Clone
        // Wars" card covering 2008-2014), while separate cards that happen
        // to share one exact release year (e.g. Kenobi/Andor S1/Tales of
        // the Jedi S1, all 2022) share one band with span 3. Recompute
        // this by hand if itemIds above ever changes - nothing derives it
        // automatically the way an in-card meta line would.
        yearBands: [
          { label: "1977", span: 1 },
          { label: "1980", span: 1 },
          { label: "1983", span: 1 },
          { label: "1999", span: 1 },
          { label: "2002", span: 1 },
          { label: "2005", span: 1 },
          { label: "2008", span: 1 }, // The Clone Wars (film), alone
          { label: "2008–2014", span: 1 }, // Clone Wars S1-S6, merged into one card
          { label: "2014–2015", span: 1 }, // Rebels S1-S2, merged into one card
          { label: "2015", span: 1 },
          { label: "2016", span: 2 }, // Rebels S3 + Rogue One
          { label: "2017", span: 2 }, // Rebels S4 + The Last Jedi
          { label: "2018", span: 1 }, // Solo, alone
          { label: "2018–2019", span: 1 }, // Resistance S1-S2, merged into one card
          { label: "2019", span: 2 }, // Mandalorian S1 + The Rise of Skywalker
          { label: "2020", span: 2 }, // Clone Wars S7 + Mandalorian S2
          { label: "2021", span: 2 }, // Bad Batch S1 + Book of Boba Fett
          { label: "2022", span: 3 }, // Kenobi + Andor S1 + Tales of the Jedi
          { label: "2023", span: 3 }, // Bad Batch S2 + Mandalorian S3 + Ahsoka
          { label: "2024", span: 4 }, // Bad Batch S3 + Tales of the Empire + The Acolyte + Skeleton Crew
          { label: "2025", span: 2 }, // Andor S2 + Tales of the Underworld
          { label: "2026", span: 2 }, // Maul: Shadow Lord + The Mandalorian and Grogu
          { label: "2027", span: 2 }, // Ahsoka S2 + Starfighter (both upcoming)
        ],
      },
    ],
  },
];

// STORY_LINES - "Storylines" is a THIRD top-level mode next to
// Chronological/Release Order (see the order-switch/story-line-select
// comments in app.js), not a filter layered on top of whichever of those
// two is active - picking one here is exactly as mutually exclusive with
// Chronological/Release Order as those two are with each other. A
// personal story arc has no release-date variant, so every story line
// renders chronologically ONLY - render() (app.js) always resolves to the
// "chronological" ordering while a story line is picked, regardless of
// whatever state.orderingId happens to be storing.
//   Two ways for a story line to say what belongs in it, in what eras:
//     - `chapters.chronological` - its OWN era breakdown, for when the
//       generic Chronological eras ("Fall of the Jedi", "Reign of the
//       Empire" ...) don't fit this story's own shape at all. Anakin's
//       arc reads as "Child -> Jedi -> Fall -> Sith -> Redemption ->
//       Legacy", not galaxy-scale era names, so it gets its own chapters
//       instead. Shape: `[{ id, label, description?, itemIds, gapBefore?,
//       yearBands? }, ...]` - a chapter's `itemIds` are the exact final
//       ids to render (slice ids like "cw-s1-anakin" included). A
//       chapter's own `yearBands` works exactly like a base ordering
//       era's (see the comment on ORDERINGS above) - hand-authored for
//       that chapter's own curated card sequence, so its `span` counts
//       stay accurate the way a base era's wouldn't once filtered.
//     - `replace` - the fallback for a simpler future story line that's
//       happy reusing Chronological's own eras, just thinned out. Maps an
//       item id AS IT APPEARS IN CHRONOLOGICAL'S itemIds to what actually
//       shows once this story line is picked: absent (no key) = excluded,
//       a single id = pass through unchanged or substitute a curated
//       slice, an array = one base item expands into several cards.
//       render() runs this against EVERY era of Chronological
//       independently (via filterItemIdsForStoryLine()) and drops any era
//       left with nothing in it - only used when `chapters.chronological`
//       is absent for that story line (chapters always win when both
//       exist, see render()). Chronological's OWN yearBands are skipped in
//       this path (see render()) - they're sized for its FULL, unfiltered
//       era card counts, and filtering just changed that.
//   Adding another story line (Maul, below) is one more entry here -
// `chapters` only if its own arc genuinely doesn't fit Chronological's
// generic eras, `replace` alone is enough if it does. No app.js changes
// needed either way.
const STORY_LINES_STARWARS = [
  {
    id: "anakin",
    label: "Anakin Skywalker",
    description: "Relive again the tragic story of Anakin Skywalker.",
    // No `replace` here - Anakin's arc doesn't fit Chronological's generic
    // eras ("Fall of the Jedi", "Reign of the Empire" ...) at all, so it
    // defines its own `chapters.chronological` below instead (which always
    // wins over `replace` when both exist anyway, see render() - keeping
    // an unreachable `replace` map around here would just be dead weight).
    // No `description` on any individual chapter either, unlike the base
    // orderings' eras - a one-word chapter title doesn't need a blurb the
    // way "Fall of the Jedi" does.
    chapters: {
      chronological: [
        {
          id: "child",
          label: "Child",
          itemIds: ["ep1", "tj-s1-e4"],
          // Both bands sourced from Chronological's own eras above (ep1's
          // "pt" band, tj-s1-early's) - tj-s1-e4 keeps tj-s1-early's whole
          // "cca" range since only its own E4 is used here, not the full
          // E1-4 the range was written for.
          yearBands: [
            { label: "32 BBY", span: 1 }, // The Phantom Menace
            { label: "cca 36–22 BBY", span: 1 }, // Tales of the Jedi E4
          ],
        },
        {
          id: "jedi",
          label: "Jedi",
          // cw-s7-anakin (Siege of Mandalore, S7's first 4 episodes) sits
          // here rather than in "fall" - it's the tail end of the Clone
          // Wars proper, so it stays merged into the one big Clone Wars
          // card (same seriesId, consecutive - see groupEraItems in
          // app.js) instead of breaking off into its own card.
          itemIds: ["ep2", "clonewarsMovie", "cw-s1-anakin", "cw-s2-anakin", "cw-s3-anakin", "cw-s4-anakin", "cw-s5-anakin", "cw-s6-anakin", "cw-s7-anakin"],
          // "22 BBY" spans BOTH movie cards below (ep2 + clonewarsMovie),
          // same as Chronological's own "pt" era does it. The merged
          // Clone Wars card keeps Chronological's own "cca" range for the
          // whole S1-S7(E1-8) stretch, since only individual episodes
          // within it are used here, not a more precise sub-range.
          yearBands: [
            { label: "22 BBY", span: 2 }, // Attack of the Clones + The Clone Wars (film)
            { label: "cca 22–19 BBY", span: 1 }, // Clone Wars S1-S6 + S7 (Siege of Mandalore start), merged into one card
          ],
        },
        {
          id: "fall",
          label: "Fall",
          // tj-s1-e5 ("Practice Makes Perfect") closes this chapter out -
          // Ahsoka reckoning with Order 66 and Anakin's turn through her
          // own training flashbacks, right on the heels of cw-s7-siege.
          itemIds: ["ep3", "cw-s7-siege", "tj-s1-e5"],
          // "19 BBY" spans both ep3 and cw-s7-siege, same as Chronological
          // does for this exact pair in its own "pt" era.
          yearBands: [
            { label: "19 BBY", span: 2 }, // Revenge of the Sith + Clone Wars S7 (Siege of Mandalore finale)
            { label: "cca 19–18 BBY", span: 1 }, // Tales of the Jedi E5
          ],
        },
        {
          id: "sith",
          label: "Sith",
          // Episode V ends the chapter whole - there's no mechanism to
          // split a MOVIE card the way a season can be sliced (see
          // "Season slices" above), so the reveal in its final scene
          // doesn't get its own card. Kept here rather than moved to
          // "redemption" since Vader is still the film's antagonist for
          // almost all of its runtime.
          itemIds: ["kenobi-s1", "rb-s2-anakin", "rogue", "ep4", "ep5"],
          // rb-s2-anakin ("Twilight of the Apprentice") is dated 3 BBY by
          // Star Wars: Timelines - more precise than Chronological's own
          // whole-Rebels-run range, since this is one specific two-part
          // episode, not the whole season.
          yearBands: [
            { label: "9 BBY", span: 1 }, // Obi-Wan Kenobi
            { label: "3 BBY", span: 1 }, // Rebels S2 (Twilight of the Apprentice)
            { label: "0 BBY", span: 2 }, // Rogue One + A New Hope
            { label: "2 ABY", span: 1 }, // The Empire Strikes Back
          ],
        },
        {
          id: "redemption",
          label: "Redemption",
          itemIds: ["ep6"],
          yearBands: [{ label: "4 ABY", span: 1 }], // Return of the Jedi
        },
        {
          id: "legacy",
          label: "Legacy",
          // Years pass between Vader's redemption and here (Ahsoka, set in
          // the New Republic era) - same kind of jump Chronological itself
          // marks with gapBefore between "ot" and "nr"/"st".
          gapBefore: true,
          itemIds: ["ah-s1-anakin"],
          // Same "cca" range Chronological's own "nr" era uses for the
          // Book of Boba Fett/Mandalorian S3/Ahsoka S1 stretch - ah-s1
          // itself has no more precise band of its own there either.
          yearBands: [{ label: "cca 9–11 ABY", span: 1 }],
        },
      ],
    },
  },
  // DRAFT - first pass, chapter boundaries/labels not yet confirmed by the
  // user (see the request that added this story line). Every item below
  // is a verified real Maul appearance (cross-checked against this
  // project's own already-researched episode titles plus independent
  // sources, not recalled from memory alone) - what's still a judgment
  // call is purely how they're grouped/named into chapters.
  {
    id: "maul",
    label: "Maul",
    description: "Follow the Sith apprentice who refused to stay dead – from Naboo to his final duel with Kenobi.",
    // No `replace` here either, same reasoning as Anakin above - his arc
    // doesn't fit Chronological's generic eras any better than Anakin's
    // does, so it gets its own `chapters.chronological`.
    chapters: {
      chronological: [
        {
          id: "apprentice",
          label: "Apprentice",
          itemIds: ["ep1"],
          yearBands: [{ label: "32 BBY", span: 1 }], // The Phantom Menace
        },
        {
          id: "crimelord",
          label: "Crimelord",
          // Everything from cw-s4-maul (found half-mad on the junk moon
          // Lotho Minor, hunting down Obi-Wan for revenge) through Solo,
          // all one chapter - not a perfect fit for "Crimelord" this early
          // (he's not running anything yet in "Brothers"/"Revenge"), but
          // it's the direct lead-in to the rest of the chapter and keeping
          // the structure simple (one fewer chapter) wins out here. Maul
          // spends the whole stretch after that building and running
          // criminal empires (Death Watch/Shadow Collective on Mandalore,
          // then Crimson Dawn), interrupted only by getting captured twice
          // along the way. cw-s4-maul through cw-s7-siege (Ahsoka and Rex
          // catching up with him during the Siege of Mandalore, reused
          // directly from the Anakin slices above) merge into one Clone
          // Wars card (same seriesId, consecutive - see groupEraItems in
          // app.js), then maul-s1 (rebuilding on Janix) and Solo (revealed
          // as Crimson Dawn's true leader) close it out.
          itemIds: ["cw-s4-maul", "cw-s5-maul", "cw-s7-siege", "maul-s1", "solo"],
          // The merged Clone Wars card's band is narrower than the
          // Anakin chapters' equivalent "cca 22–19 BBY" - unlike Anakin's,
          // this card's content skips the war's early years entirely
          // (starts at S4's finale, not S1), and Wookieepedia dates "The
          // Lawless" (the arc's climax) to cca 20-19 BBY specifically,
          // right where this card ends (cw-s7-siege, precisely 19 BBY).
          // maul-s1/solo reuse Chronological's own established bands for
          // them exactly (see the "an" era above).
          yearBands: [
            { label: "cca 20–19 BBY", span: 1 }, // Clone Wars S4 (Maul's return) + S5 (Shadow Collective) + S7 (Siege of Mandalore), merged into one card
            { label: "cca 18 BBY", span: 1 }, // Maul: Shadow Lord
            { label: "13–10 BBY", span: 1 }, // Solo
          ],
        },
        {
          id: "reckoning",
          label: "Reckoning",
          // Roughly a decade after Solo - grooming Ezra as his own
          // apprentice on Malachor, then manipulating him further with
          // visions of his lost family, before his final duel with
          // Obi-Wan on Tatooine ends it for good.
          gapBefore: true,
          itemIds: ["rb-s2-maul", "rb-s3-maul"],
          // Star Wars: Timelines dates "Twilight of the Apprentice" to 3
          // BBY and "Twin Suns" to 2 BBY - both slices merge into one
          // Rebels card (same seriesId, consecutive), spanning that range.
          yearBands: [{ label: "cca 3–2 BBY", span: 1 }],
        },
      ],
    },
  },
];

// ------------------------------------------------------------------------
//  MARVEL - Earth-616 / Sacred Timeline
// ------------------------------------------------------------------------
// Same shape as the Star Wars dataset above (MOVIES/SERIES/SEASONS/
// ORDERINGS), centered on Earth-616/Sacred Timeline - plus a handful of
// otherEarth titles glued onto that same axis (see movie.otherEarth's own
// comment further down: Fantastic Four, Deadpool & Wolverine, Your
// Friendly Neighborhood Spider-Man, and the Fox X-Men films/Earth-10005).
// Still not the animated multiverse anthologies (What If...?, Marvel
// Zombies - no single date to place, unlike everything otherEarth covers
// today) or the separate animated X-Men '97 continuity (unrelated to the
// live-action Fox films above), and not (yet) the earlier Netflix-era
// shows - candidates for a later pass, deliberately left out of this one
// to keep the catalog sourced and checkable rather than sprawling. No
// STORY_LINES yet either (see FRANCHISE_DATA below - falls back to `[]`).
//   Ids are prefixed/shaped so they can never collide with the Star Wars
// dataset's own ids (e.g. "cap1" vs Star Wars' "ep1") - both datasets
// share the same `state.watched` Set (app.js) rather than being
// partitioned per franchise, so distinct ids are what keeps watched-state
// from one franchise ever bleeding into the other's counts.
//   Movie years/runtimes are real, sourced facts (release year is common
// knowledge; runtimes cross-checked against public sources, not guessed -
// same standard as Star Wars' own `runtimeMin`). TV seasons intentionally
// carry ONLY year + episode count, no `episodeRuntimes`/`episodeTitles`/
// `totalRuntimeMin` - unlike Star Wars, none of that has been verified
// per-episode yet for ~15 shows worth of content (the same "too much to
// responsibly guess" reasoning CLAUDE.md already gives for Star Wars
// applies here from day one, not just after a catalog grows organically)
// - seasonTotalRuntimeMin()/seasonMetaLineText() (app.js) already handle
// a season with no runtime data at all gracefully (the meta line just
// omits it), so this isn't a missing-data bug, just an honest gap to fill
// in a future, dedicated verification pass.

const MOVIES_MARVEL = {
  // otherEarth: Earth-10005 (see movie.otherEarth's own comment further
  // down, and deadpool3's - this is the SAME Fox X-Men-movies universe
  // Deadpool & Wolverine visits, just a much earlier glimpse of it, the
  // TVA's own on-screen designation). The original trilogy's own years
  // ("cca 2000"/"cca 2003"/"cca 2006") are approximated FROM their real
  // release year - no specific in-universe date was ever confirmed for
  // them, unlike xmenfirstclass/xmendofp/xmenapocalypse/darkphoenix/logan
  // below, which each have a real, independently-sourced one instead (see
  // each entry's own comment).
  //   Every Earth-10005 (and Earth-828, Fantastic Four) title's card is
  // positioned on the Chronological axis by its OWN true year, interleaved
  // with Sacred Timeline exactly like any other card, NOT grouped together
  // as a separate "block" - see the yearBands comment on ORDERINGS_MARVEL
  // below for why an earlier pass tried exactly that (kept the whole
  // otherEarth run as one contiguous island) and it was wrong: the axis's
  // own point is real chronological order, and a foreign Earth's own
  // internal story can - and here does - span decades that overlap with
  // Sacred Timeline's own, so its cards have to interleave back and forth
  // across that whole span, not sit together as an isolated aside.
  // drawConnectors() (app.js) renders a SOLID line between two adjacent
  // cards that happen to share the exact same otherEarth.label (real
  // continuity within one foreign story, e.g. two X-Men films that landed
  // next to each other after the full interleave) vs. the usual dashed
  // line at any other seam - crossing into/out of Sacred Timeline, or
  // into/out of a DIFFERENT foreign Earth - see its own comment for the
  // mechanism. The connector itself stays ONE universal color either way
  // (see --other-earth-current's own comment for why the connector is the
  // one exception to per-universe coloring) - only solid/dashed varies.
  //   otherEarth.variant ("Original", on the trilogy only) is a SEPARATE
  // field from otherEarth.label on purpose - the label ("Earth-10005") is
  // what drawConnectors()/the CSS color override match on to decide "same
  // universe" and which color family applies, so it has to stay identical
  // across every Earth-10005 title; the variant is DISPLAY only, appended
  // after the Earth name wherever it's shown (card__origin-earth in
  // buildCard(), .year-band__earth in drawYearBands() -
  // "EARTH-10005 (ORIGINAL)") without ever touching that matching.
  // xmendofp (in this dataset) partially rewrites the trilogy's own ending
  // via time travel, so the qualifier flags that this specific
  // timeline-branch isn't the only/final word on how the story ends,
  // without this app having to model the rewrite itself as a separate
  // branch - a property of that ENDING, not of Earth-10005 as a whole
  // (everything else in the cluster is unaffected either way), which is
  // why it lives on the trilogy's own entries, not the shared Earth label.
  xmen1: { id: "xmen1", title: "X-Men", year: 2000, runtimeMin: 104, type: "film", otherEarth: { label: "Earth-10005", year: "cca 2000", variant: "Original" } },
  // otherEarth: Earth-96283 - Sam Raimi's own trilogy, the OTHER pre-MCU
  // Spider-Man continuity (Sony owns the character outright; this one
  // predates Sony/Marvel Studios' later deal for the 616 Tom Holland
  // version entirely, no crossover ties to it the way Deadpool & Wolverine
  // has to Earth-10005). Contemporary-set with no specific in-universe
  // date ever confirmed beyond that, so "cca" from release like the
  // Earth-10005 trilogy above - same reasoning, different universe.
  spidermanraimi1: { id: "spidermanraimi1", title: "Spider-Man", year: 2002, runtimeMin: 121, type: "film", otherEarth: { label: "Earth-96283", year: "cca 2002" } },
  xmen2: { id: "xmen2", title: "X2: X-Men United", year: 2003, runtimeMin: 133, type: "film", otherEarth: { label: "Earth-10005", year: "cca 2003", variant: "Original" } },
  spidermanraimi2: { id: "spidermanraimi2", title: "Spider-Man 2", year: 2004, runtimeMin: 127, type: "film", otherEarth: { label: "Earth-96283", year: "cca 2004" } },
  xmen3: { id: "xmen3", title: "X-Men: The Last Stand", year: 2006, runtimeMin: 104, type: "film", otherEarth: { label: "Earth-10005", year: "cca 2006", variant: "Original" } },
  spidermanraimi3: { id: "spidermanraimi3", title: "Spider-Man 3", year: 2007, runtimeMin: 139, type: "film", otherEarth: { label: "Earth-96283", year: "cca 2007" } },
  ironman1: { id: "ironman1", title: "Iron Man", year: 2008, runtimeMin: 126, type: "film" },
  hulk: { id: "hulk", title: "The Incredible Hulk", year: 2008, runtimeMin: 112, type: "film" },
  // otherEarth.variant: "Original" - the SAME pre-reboot Earth-10005 branch
  // as xmen1/xmen2/xmen3 below (a prequel to that trilogy, not a separate
  // thing), distinct from the "Rewrite" branch xmendofp spins off further
  // down. Its own in-universe year is real and sourced, not "cca": the
  // climax is explicitly dated on-screen to March 28, 1979, at Three Mile
  // Island - a real nuclear plant the film ties its fictional Weapon X
  // facility to on the exact date of the real 1979 accident there
  // (https://en.wikipedia.org/wiki/Three_Mile_Island_accident,
  // https://xmenmovies.fandom.com/wiki/Three_Mile_Island), the same
  // "explicit on-screen/real-event date, no approximation needed" situation
  // xmendofp's own 1973 and xmenapocalypse's 1983 already have.
  xmenoriginswolverine: { id: "xmenoriginswolverine", title: "X-Men Origins: Wolverine", year: 2009, runtimeMin: 107, type: "film", otherEarth: { label: "Earth-10005", year: "1979", variant: "Original" } },
  ironman2: { id: "ironman2", title: "Iron Man 2", year: 2010, runtimeMin: 124, type: "film" },
  thor1: { id: "thor1", title: "Thor", year: 2011, runtimeMin: 115, type: "film" },
  cap1: { id: "cap1", title: "Captain America: The First Avenger", year: 2011, runtimeMin: 124, type: "film" },
  // 1962 period piece (Cuban Missile Crisis) - a real in-universe date far
  // from its 2011 release, same reasoning as fantasticfour1's own 1964 -
  // see the otherEarth comment above xmen1 for the whole Earth-10005
  // cluster this belongs to.
  xmenfirstclass: { id: "xmenfirstclass", title: "X-Men: First Class", year: 2011, runtimeMin: 132, type: "film", otherEarth: { label: "Earth-10005", year: "1962" } },
  avengers1: { id: "avengers1", title: "The Avengers", year: 2012, runtimeMin: 143, type: "film", badge: "Avengers" },
  // otherEarth: Earth-120703 - Andrew Garfield's own separate Spider-Man
  // continuity, distinct from both the 616 Tom Holland version and the
  // earlier Raimi-era Earth-96283 above - a THIRD pre-MCU Spider-Man
  // universe, same "Sony owns the character, no crossover ties" situation.
  // No specific in-universe date confirmed, so "cca" from release.
  amazingspiderman1: { id: "amazingspiderman1", title: "The Amazing Spider-Man", year: 2012, runtimeMin: 136, type: "film", otherEarth: { label: "Earth-120703", year: "cca 2012" } },
  ironman3: { id: "ironman3", title: "Iron Man 3", year: 2013, runtimeMin: 130, type: "film" },
  thor2: { id: "thor2", title: "Thor: The Dark World", year: 2013, runtimeMin: 112, type: "film" },
  // Contemporary-set (some years after The Last Stand), no specific
  // in-universe year confirmed beyond that - "cca" from its own release
  // year, same reasoning as the original trilogy above. variant:
  // "Original" - same untouched pre-xmendofp branch as xmen1/xmen2/xmen3/
  // xmenoriginswolverine, not the "Rewrite" branch further down this file.
  xmenwolverine: { id: "xmenwolverine", title: "The Wolverine", year: 2013, runtimeMin: 126, type: "film", otherEarth: { label: "Earth-10005", year: "cca 2013", variant: "Original" } },
  cap2: { id: "cap2", title: "Captain America: The Winter Soldier", year: 2014, runtimeMin: 136, type: "film" },
  // otherEarth: Earth-120703, same as amazingspiderman1 above.
  amazingspiderman2: { id: "amazingspiderman2", title: "The Amazing Spider-Man 2", year: 2014, runtimeMin: 142, type: "film", otherEarth: { label: "Earth-120703", year: "cca 2014" } },
  gotg1: { id: "gotg1", title: "Guardians of the Galaxy", year: 2014, runtimeMin: 121, type: "film" },
  // Positioned on the Chronological axis at 2023, NOT 1973, even though the
  // bulk of the film's runtime (Wolverine's consciousness sent back) plays
  // out in 1973 - a deliberate reversal of an earlier pass, which placed it
  // at 1973 reasoning that the 1973 mission was "the one date that actually
  // sticks" once the 2023 future it opens on gets overwritten by the
  // story's own ending. The user asked for the opposite framing: 2023 (the
  // moment the timeline is REWRITTEN, from the events already in Sacred
  // Timeline up to that point) is this card's own position on the axis,
  // with the 1973 mission folded into its yearBands label instead
  // ("2023 + rewrite 1973" - see the label below, not otherEarth.year,
  // which stays the short "2023" so the card's own meta line has room for
  // it next to the runtime). This also makes it the pivot immediately
  // ahead of xmenapocalypse/darkphoenix/deadpool1/deadpool2 below, each
  // flagged `variant: "Rewrite"` and clustered right after this card
  // instead of sorting to their own individual years elsewhere on the axis
  // - see the big otherEarth comment above ORDERINGS_MARVEL for why this
  // one cluster is a deliberate, documented exception to this whole
  // franchise's "always fully interleave, never group as an island"
  // principle everywhere else.
  xmendofp: { id: "xmendofp", title: "X-Men: Days of Future Past", year: 2014, runtimeMin: 131, type: "film", otherEarth: { label: "Earth-10005", year: "2023" } },
  avengers2: { id: "avengers2", title: "Avengers: Age of Ultron", year: 2015, runtimeMin: 141, type: "film", badge: "Avengers" },
  antman1: { id: "antman1", title: "Ant-Man", year: 2015, runtimeMin: 117, type: "film" },
  cap3: { id: "cap3", title: "Captain America: Civil War", year: 2016, runtimeMin: 147, type: "film" },
  drstrange1: { id: "drstrange1", title: "Doctor Strange", year: 2016, runtimeMin: 115, type: "film" },
  // 1983, explicitly stated (nine years before Dark Phoenix's own 1992) -
  // same "real, sourced date" category as xmendofp above. `variant:
  // "Rewrite"` (not "Original", see xmen1's own comment for that other
  // branch) - this and the three otherEarth-flagged movies below it in
  // this file all take place in the timeline xmendofp's own 2023 event
  // rewrites, per the user's own explicit request - positioned on the axis
  // right after xmendofp (see its own comment) rather than at their own
  // 1983/1992/2016/2018 slots elsewhere, since the point is showing "here
  // is what the rewritten branch actually contains", not their own
  // standalone place in a strict year sort.
  xmenapocalypse: { id: "xmenapocalypse", title: "X-Men: Apocalypse", year: 2016, runtimeMin: 144, type: "film", otherEarth: { label: "Earth-10005", year: "1983", variant: "Rewrite" } },
  // No specific in-universe year ever confirmed - "cca" from its own
  // release year, same as the trilogy/The Wolverine. variant: "Rewrite",
  // same rewritten-branch cluster as xmenapocalypse above.
  deadpool1: { id: "deadpool1", title: "Deadpool", year: 2016, runtimeMin: 108, type: "film", otherEarth: { label: "Earth-10005", year: "cca 2016", variant: "Rewrite" } },
  gotg2: { id: "gotg2", title: "Guardians of the Galaxy Vol. 2", year: 2017, runtimeMin: 136, type: "film" },
  spiderman1: { id: "spiderman1", title: "Spider-Man: Homecoming", year: 2017, runtimeMin: 133, type: "film" },
  thor3: { id: "thor3", title: "Thor: Ragnarok", year: 2017, runtimeMin: 130, type: "film" },
  // 2029, explicitly on-screen (a car's dashboard display reads "March 1,
  // 2029") - director James Mangold's own stated reason was picking a
  // year clear of Days of Future Past's own already-established 2023
  // epilogue, so this is a real, sourced date like xmendofp/
  // xmenapocalypse above, not an approximation.
  logan: { id: "logan", title: "Logan", year: 2017, runtimeMin: 137, type: "film", otherEarth: { label: "Earth-10005", year: "2029" } },
  blackpanther1: { id: "blackpanther1", title: "Black Panther", year: 2018, runtimeMin: 134, type: "film" },
  avengers3: { id: "avengers3", title: "Avengers: Infinity War", year: 2018, runtimeMin: 149, type: "film", badge: "Avengers" },
  antman2: { id: "antman2", title: "Ant-Man and the Wasp", year: 2018, runtimeMin: 118, type: "film" },
  // otherEarth: Earth-688 - Sony's own separate Spider-Man Universe (SSU),
  // built around Spider-Man-adjacent characters rather than the wall-crawler
  // himself (he doesn't appear on-screen in this universe at all) - a
  // fourth distinct foreign Earth alongside 10005/828/96283/120703, no
  // crossover ties to any of them confirmed yet. No specific in-universe
  // date, so "cca" from release, same pattern as every otherEarth title
  // above with no confirmed date of its own.
  venom1: { id: "venom1", title: "Venom", year: 2018, runtimeMin: 112, type: "film", otherEarth: { label: "Earth-688", year: "cca 2018" } },
  // No specific in-universe year confirmed - "cca" from release, same as
  // the first Deadpool. variant: "Rewrite", same rewritten-branch cluster
  // as xmenapocalypse/deadpool1 above.
  deadpool2: { id: "deadpool2", title: "Deadpool 2", year: 2018, runtimeMin: 119, type: "film", otherEarth: { label: "Earth-10005", year: "cca 2018", variant: "Rewrite" } },
  captainmarvel1: { id: "captainmarvel1", title: "Captain Marvel", year: 2019, runtimeMin: 123, type: "film" },
  avengers4: { id: "avengers4", title: "Avengers: Endgame", year: 2019, runtimeMin: 181, type: "film", badge: "Avengers" },
  spiderman2: { id: "spiderman2", title: "Spider-Man: Far From Home", year: 2019, runtimeMin: 129, type: "film" },
  // 1992, explicitly stated (nine years after X-Men: Apocalypse's own
  // 1983) - a real, sourced date. variant: "Rewrite", same rewritten-branch
  // cluster as xmenapocalypse/deadpool1/deadpool2 above.
  darkphoenix: { id: "darkphoenix", title: "Dark Phoenix", year: 2019, runtimeMin: 114, type: "film", otherEarth: { label: "Earth-10005", year: "1992", variant: "Rewrite" } },
  // Director Josh Boone: rewritten to be set "during modern day rather
  // [than] in the 1980s" - no specific year beyond that, so "cca" from
  // release like the trilogy/Wolverine/Deadpool films above. variant:
  // "Rewrite" - the "modern day" setting IS itself the rewritten timeline
  // (unlike xmenwolverine above, which is "Original"), same rewritten-
  // branch cluster as xmenapocalypse/darkphoenix/deadpool1/deadpool2, moved
  // to sit right before deadpool2 in that cluster on the Chronological
  // axis (see xmendofp's own comment) rather than at its own standalone
  // cca-2020 slot - its yearBands label there is "rewrite late 2010s", not
  // a specific year, since no exact one was ever confirmed (same lowercase
  // "rewrite <value>" format as the rest of the cluster's own labels, not
  // the "LATE 2010s (REWRITE)" format an earlier pass used).
  newmutants: { id: "newmutants", title: "The New Mutants", year: 2020, runtimeMin: 94, type: "film", otherEarth: { label: "Earth-10005", year: "cca 2020", variant: "Rewrite" } },
  blackwidow: { id: "blackwidow", title: "Black Widow", year: 2021, runtimeMin: 134, type: "film" },
  // otherEarth: Earth-688, same as venom1 above.
  venom2: { id: "venom2", title: "Venom: Let There Be Carnage", year: 2021, runtimeMin: 97, type: "film", otherEarth: { label: "Earth-688", year: "cca 2021" } },
  shangchi: { id: "shangchi", title: "Shang-Chi and the Legend of the Ten Rings", year: 2021, runtimeMin: 132, type: "film" },
  eternals: { id: "eternals", title: "Eternals", year: 2021, runtimeMin: 156, type: "film" },
  spiderman3: { id: "spiderman3", title: "Spider-Man: No Way Home", year: 2021, runtimeMin: 148, type: "film" },
  // otherEarth: Earth-688, same as venom1/venom2 above.
  morbius: { id: "morbius", title: "Morbius", year: 2022, runtimeMin: 104, type: "film", otherEarth: { label: "Earth-688", year: "cca 2022" } },
  drstrange2: { id: "drstrange2", title: "Doctor Strange in the Multiverse of Madness", year: 2022, runtimeMin: 126, type: "film" },
  thor4: { id: "thor4", title: "Thor: Love and Thunder", year: 2022, runtimeMin: 119, type: "film" },
  blackpanther2: { id: "blackpanther2", title: "Black Panther: Wakanda Forever", year: 2022, runtimeMin: 161, type: "film" },
  antman3: { id: "antman3", title: "Ant-Man and the Wasp: Quantumania", year: 2023, runtimeMin: 125, type: "film" },
  gotg3: { id: "gotg3", title: "Guardians of the Galaxy Vol. 3", year: 2023, runtimeMin: 150, type: "film" },
  marvels: { id: "marvels", title: "The Marvels", year: 2023, runtimeMin: 105, type: "film" },
  // otherEarth: Earth-688, same as venom1/venom2/morbius above.
  madameweb: { id: "madameweb", title: "Madame Web", year: 2024, runtimeMin: 116, type: "film", otherEarth: { label: "Earth-688", year: "cca 2024" } },
  // otherEarth here despite most of the film's own RUNTIME playing out on
  // Earth-10005 (the TVA's official designation, confirmed on-screen, for
  // the "dead" Fox X-Men-movies universe - the corpse Deadpool digs up at
  // the start) rather than Earth-616/Sacred Timeline itself - the frame
  // story (Wade meeting Happy Hogan, the TVA) is 616, same pattern as
  // Fantastic Four being "glued on" rather than truly native. Unlike
  // Fantastic Four, there's no distinct in-universe YEAR to show instead
  // of the release year - Earth-10005's own story doesn't have one, it's
  // simply "now" - so otherEarth.year here just repeats `year` above, and
  // this card stays in its normal chronological SEQUENCE position (no
  // different year to move it to). It still gets its own one-off
  // yearBands entry though (ORDERINGS_MARVEL below), so the axis shows
  // the otherEarth color/Earth-label at the top too, not just the card.
  deadpool3: { id: "deadpool3", title: "Deadpool & Wolverine", year: 2024, runtimeMin: 128, type: "film", otherEarth: { label: "Earth-10005", year: "2024" } },
  // otherEarth: Earth-688, same as madameweb above.
  venom3: { id: "venom3", title: "Venom: The Last Dance", year: 2024, runtimeMin: 109, type: "film", otherEarth: { label: "Earth-688", year: "cca 2024" } },
  // otherEarth: Earth-688, same as madameweb/venom3 above.
  kraven: { id: "kraven", title: "Kraven the Hunter", year: 2024, runtimeMin: 127, type: "film", otherEarth: { label: "Earth-688", year: "cca 2024" } },
  cap4: { id: "cap4", title: "Captain America: Brave New World", year: 2025, runtimeMin: 118, type: "film" },
  thunderbolts: { id: "thunderbolts", title: "Thunderbolts*", year: 2025, runtimeMin: 126, type: "film" },
  // otherEarth (buildCard() in app.js, and season.otherEarth /
  // buildSeriesCard() for a whole SHOW instead of one movie - see
  // yourfriendlyspiderman in SERIES_MARVEL below) flags a title that's
  // "glued onto" the Chronological axis from OUTSIDE Earth-616/Sacred
  // Timeline, rather than truly part of its causal order. This one is
  // canonically set on Earth-828, only entering the Sacred Timeline later
  // via a multiversal crossover - but that's specific to Fantastic Four,
  // not a requirement of the field itself (see deadpool3/
  // yourfriendlyspiderman above/below, neither of which has a confirmed
  // crossover). Uses `year` above for Release Order (which doesn't care
  // which Earth a title is nominally set on) and shows otherEarth.year
  // (its own real in-universe date, "1964") instead of the real release
  // year on the card's own meta line under Chronological, plus which Earth
  // it's actually from - see the CSS comment on .card--other-earth for why.
  //   Chronological POSITION (ORDERINGS_MARVEL's own itemIds/yearBands
  // below) is a deliberate exception to "sort by true year" though - user
  // request, per the official timeline reference this file otherwise
  // follows (see that reference's own sourcing note above
  // ORDERINGS_MARVEL): this card sits between thunderbolts and
  // wonderman-s1 (cca 2026), NOT interleaved back at its own 1964 slot
  // between xmenfirstclass and xmenoriginswolverine the way a first pass
  // had it - the family's own arrival INTO Sacred Timeline (fleeing
  // Galactus at the end of their film) is what the official reference
  // dates to roughly this point on the axis, not their Earth-828 origin
  // story. The yearBands label there reads "back to 1964" (not a plain
  // "1964", and not "cca 2026" either) - flagging that this card, unlike
  // every neighbor around it, jumps back to an much earlier setting rather
  // than continuing the axis's forward march, the same kind of explicit
  // callback text xmendofp's own "2023 + rewrite 1973" label uses for the
  // same reason (see that band's own comment). Same category of deliberate,
  // documented "sort by true year" exception as the xmendofp rewrite
  // cluster - not a mistake for a future resort pass to "fix" back to 1964.
  fantasticfour1: {
    id: "fantasticfour1",
    title: "The Fantastic Four: First Steps",
    year: 2025,
    runtimeMin: 115,
    type: "film",
    otherEarth: { label: "Earth-828", year: "1964" },
  },
  spiderman4: { id: "spiderman4", title: "Spider-Man: Brand New Day", year: 2026, runtimeMin: 144, type: "film" },
  // Added a month BEFORE its Dec 18, 2026 release on explicit user request.
  // 165 min is the pre-release figure reported by The Hollywood Reporter
  // (and flagged there as possibly not final) - re-check once it's out.
  // No official in-universe date yet - see its "cca 2028" band on
  // ORDERINGS_MARVEL's Chronological, shared with spiderman4.
  //   releaseDate (ISO, US theatrical) makes this an "upcoming" card until
  // that day - striped tile, not clickable, premiere date shown instead of
  // the year (see isUpcoming() in app.js). It flips to a normal card on
  // its own once the date passes; the field can then stay as a record.
  avengers5: { id: "avengers5", title: "Avengers: Doomsday", year: 2026, releaseDate: "2026-12-18", runtimeMin: 165, type: "film", badge: "Avengers" },
  // Upcoming - Dec 17, 2027 (Marvel Studios' current date; filming was
  // reported to run into mid-2027, so watch for a slip). Placed right
  // after Doomsday on both axes. runtimeMin unknown (null).
  avengers6: { id: "avengers6", title: "Avengers: Secret Wars", year: 2027, releaseDate: "2027-12-17", runtimeMin: null, type: "film", badge: "Avengers" },
  werewolfnight: { id: "werewolfnight", title: "Werewolf by Night", year: 2022, runtimeMin: 53, type: "film" },
  gotgholiday: { id: "gotgholiday", title: "The Guardians of the Galaxy Holiday Special", year: 2022, runtimeMin: 44, type: "film" },
  // Five short bonus films (4-15 min each) - originally bundled as
  // home-video EXTRAS on other MCU Blu-rays rather than released in
  // theaters, modeled here as ordinary movie cards (type: "film") despite
  // the short runtime, same as any other MOVIES_MARVEL entry. `year` is
  // each one's real HOME-VIDEO release year (the disc it shipped on), the
  // only real-world date any of them has - runtimes/dates verified via
  // Wikipedia/IMDb, not estimated (this project's own "never invent from
  // memory-only confidence" rule, same standard CLAUDE.md already applies
  // to episode data, applied here to a short film's own runtime/date).
  // None has a book-sourced in-universe date of its own (the DK official
  // timeline this file otherwise follows doesn't cover the One-Shots at
  // all) - each was positioned on the Chronological axis by user request,
  // relative to a specific neighboring movie, with a "cca" yearBands label
  // approximating that neighbor's own date rather than a confirmed one
  // (see each yearBands entry's own comment on ORDERINGS_MARVEL).
  //   id "oneshotagentcarter", not "agentcarter" - that id already belongs
  // to the ABC "Marvel's Agent Carter" SERIES below (SERIES_MARVEL), a
  // different entry entirely; keeping the two distinct avoids an id
  // collision between a MOVIES_MARVEL and a SERIES_MARVEL entry.
  // Chronologically set in 1946, same year Agent Carter's own Season 1
  // begins - sits right after Captain America: The First Avenger (WWII,
  // "1943-1945") and right before the Agent Carter show's own merged
  // "1946-1947" card, splitting what would otherwise be one shared "1946"
  // moment into two adjacent single-card bands.
  oneshotagentcarter: { id: "oneshotagentcarter", title: "Marvel One-Shot: Agent Carter", year: 2013, runtimeMin: 15, type: "film" },
  // Bundled on Captain America: The First Avenger's own Blu-ray
  // (Oct 25, 2011) - Agent Sitwell fails to lift Mjolnir at the New Mexico
  // SHIELD site where Thor's hammer landed, a direct comedic lead-in to
  // Thor. Positioned right before thor1 on request, splitting the
  // ironman2/hulk/thor1 "Spring 2010" band (see its own comment on
  // ORDERINGS_MARVEL) - shares that same rough moment loosely rather than
  // a book-sourced date of its own, hence "cca". oneshotconsultant (below)
  // sits on the OTHER side of thor1 instead, between it and avengers1 -
  // the two One-Shots bracket Thor rather than stacking back to back
  // before it.
  oneshotfunnything: { id: "oneshotfunnything", title: "Marvel One-Shot: A Funny Thing Happened on the Way to Thor's Hammer", year: 2011, runtimeMin: 4, type: "film" },
  // Bundled on Thor's own Blu-ray (Sept 13, 2011). Agent Coulson maneuvers
  // Tony Stark out of the Avengers Initiative roster in favor of Hawkeye -
  // positioned right after thor1 and right before avengers1 on request
  // (not right after oneshotfunnything - the two One-Shots sit on either
  // side of Thor itself, not stacked back to back before it), "cca 2011"
  // splitting what would otherwise be a big Spring-2010-to-Spring-2012 gap
  // with no card of its own between Thor and the Avengers. Under Release
  // Order it sorts by its own real Blu-ray date instead - Sept 13, 2011,
  // actually the EARLIER of this pair's two real home-video dates despite
  // sitting narratively after Thor here, so it lands there before
  // oneshotfunnything (Oct 25, 2011), not after.
  oneshotconsultant: { id: "oneshotconsultant", title: "Marvel One-Shot: The Consultant", year: 2011, runtimeMin: 4, type: "film" },
  // Bundled on The Avengers' own Blu-ray (Sept 25, 2012) - a black-market
  // dealer's salvaged Chitauri tech goes wrong in the aftermath of the
  // Battle of New York. Positioned right after avengers1 on request; "cca
  // Summer 2012", a few months past Avengers' own book-sourced "Spring
  // 2012" band.
  oneshotitem47: { id: "oneshotitem47", title: "Marvel One-Shot: Item 47", year: 2012, runtimeMin: 12, type: "film" },
  // Bundled on Thor: The Dark World's own Blu-ray (Feb 4, 2014) - Trevor
  // Slattery (the fake Mandarin from Iron Man 3) is interviewed in prison
  // by a mysterious visitor, a direct Iron Man 3 epilogue. Positioned
  // right after ironman3 on request; "cca early 2014", just past ironman3's
  // own book-sourced "December 2013 – Early 2014" band.
  oneshotallhailtheking: { id: "oneshotallhailtheking", title: "Marvel One-Shot: All Hail the King", year: 2014, runtimeMin: 14, type: "film" },
};

const SERIES_MARVEL = {
  wandavision: { id: "wandavision", title: "WandaVision" },
  falconws: { id: "falconws", title: "The Falcon and the Winter Soldier" },
  loki: { id: "loki", title: "Loki" },
  whatif: { id: "whatif", title: "What If...?", animated: true },
  marvelzombies: { id: "marvelzombies", title: "Marvel Zombies", animated: true },
  hawkeye: { id: "hawkeye", title: "Hawkeye" },
  moonknight: { id: "moonknight", title: "Moon Knight" },
  msmarvel: { id: "msmarvel", title: "Ms. Marvel" },
  shehulk: { id: "shehulk", title: "She-Hulk: Attorney at Law" },
  secretinvasion: { id: "secretinvasion", title: "Secret Invasion" },
  echo: { id: "echo", title: "Echo" },
  agatha: { id: "agatha", title: "Agatha All Along" },
  daredevilba: { id: "daredevilba", title: "Daredevil: Born Again" },
  ironheart: { id: "ironheart", title: "Ironheart" },
  wonderman: { id: "wonderman", title: "Wonder Man" },
  // VisionQuest (Disney+, Oct 13 - Nov 10, 2026, 8 episodes) - the end of
  // the WandaVision/Agatha trilogy, Sacred Timeline. Placed right after
  // Wonder Man ("cca 2026") on the Chronological axis - no official date.
  visionquest: { id: "visionquest", title: "VisionQuest" },
  // Spider-Noir (Sony/MGM+ and Prime Video, May 25/27, 2026, 8 episodes,
  // canceled after one season) - Nicolas Cage's Ben Reilly in 1930s New
  // York, live action, NOT Sacred Timeline: otherEarth "Earth-90214",
  // the Marvel Noir reality (Spider-Man Noir #1, 2009), filed under the
  // generic "others" Multiverse bucket like YFNSM/Marvel Zombies. Sorted
  // into Chronological by its own 1930s, between Eyes of Wakanda and
  // Captain America: The First Avenger.
  spidernoir: { id: "spidernoir", title: "Spider-Noir" },
  // Legacy pre-Disney+ era (ABC, 2015-2016) - real Earth-616/Sacred
  // Timeline canon (see the official chronological placement on
  // SEASONS_MARVEL below), just from years before this project started
  // tracking Marvel TV at all.
  agentcarter: { id: "agentcarter", title: "Marvel's Agent Carter" },
  // Animated anthology, 4 episodes released as one binge-drop - each one
  // its own standalone story from a different point in Wakandan history
  // (1260 BC to 1896 AD, per its own yearBands entry below), centuries
  // apart. Kept as ONE
  // whole-season card rather than sliced per-episode by era (unlike a
  // Star Wars slice - see the "Season slices" pattern in CLAUDE.md) - its
  // chronological placement below is deliberately its own standalone
  // "Ancient History" era at the very front of the axis instead, since
  // there's no single later era its individual episodes would slot into.
  eyeswakanda: { id: "eyeswakanda", title: "Eyes of Wakanda", animated: true },
  // otherEarth (its season entry below, and see movie.otherEarth's own
  // comment for the general mechanism) - officially confirmed NOT
  // Earth-616/Sacred Timeline (Marvel TV boss Brad Winderbaum: the show
  // couldn't use Peter's real rogues' gallery or origin if it were).
  // Earth-86445 is the now-confirmed number (was the placeholder generic
  // "Alt. Earth" label until it was revealed - user request) - still filed
  // under the generic "others" Multiverse bucket rather than a named one
  // of its own (user request - same "real number, not broken out" shape
  // as Marvel Zombies' Earth-89521 below, not every confirmed Earth number
  // automatically earns its own bucket/color, see EARTH_BUCKETS' own
  // comment).
  yourfriendlyspiderman: { id: "yourfriendlyspiderman", title: "Your Friendly Neighborhood Spider-Man" },
  // Netflix's original 2015-2018 "Defenders Saga" corner of the MCU -
  // real Earth-616/Sacred Timeline canon (Daredevil: Born Again's own
  // direct-continuation status, already reflected in daredevilba above,
  // confirms this predecessor show is canon too), just from a decade
  // before this project started tracking Marvel TV at all - same "legacy
  // era, still real canon" situation as agentcarter above. No otherEarth
  // flag needed on any of these five shows.
  //   id "daredevil", not "daredevilba" - that id already belongs to the
  // 2025 revival "Daredevil: Born Again" above; keeping the two distinct
  // avoids an id collision between this original series and its own
  // direct sequel show.
  daredevil: { id: "daredevil", title: "Daredevil" },
  jessicajones: { id: "jessicajones", title: "Jessica Jones" },
  lukecage: { id: "lukecage", title: "Luke Cage" },
  ironfist: { id: "ironfist", title: "Iron Fist" },
  // Miniseries uniting the four leads above - treated as a single-season
  // show like any other rather than anything special-cased, same pattern
  // as eyeswakanda/wonderman's own one-season entries.
  defenders: { id: "defenders", title: "Marvel's The Defenders" },
  // Stop-motion animated shorts anthology - Baby Groot growing up
  // sometime between Guardians of the Galaxy Vol. 2 (2014 in-universe) and
  // Vol. 3, with no specific in-universe date ever confirmed for either
  // season beyond that broad window - "cca" placement on the Chronological
  // axis, same convention as every other undated title in this file.
  iamgroot: { id: "iamgroot", title: "I Am Groot", animated: true },
};

const SEASONS_MARVEL = {
  "wandavision-s1": { id: "wandavision-s1", seriesId: "wandavision", number: 1, label: "Season 1", episodes: 9, year: 2021 },
  "falconws-s1": { id: "falconws-s1", seriesId: "falconws", number: 1, label: "Season 1", episodes: 6, year: 2021 },
  // otherEarth: "Outside Time" - not a numbered alternate reality like every
  // other otherEarth entry in this file, but its own distinct Multiverse
  // bucket by request: the season's own premise (the TVA "prunes" branched
  // timelines from OUTSIDE the flow of time itself) has no in-universe date
  // at all to place it by, not even an approximate one - the official
  // chronological reference this file otherwise follows explicitly declines
  // to place Loki on its own timeline for exactly this reason (see the
  // yearBands comment on ORDERINGS_MARVEL). Chronologically it's still
  // narratively glued onto the axis right after Avengers: Endgame (the
  // Tesseract theft it spins out of) and before WandaVision, same "still a
  // real card in the real sequence" treatment as every other otherEarth
  // title gets - it just has no year to show there, only its own one-off
  // "OUTSIDE TIME" yearBands label (see ORDERINGS_MARVEL's own Chronological
  // itemIds/yearBands). Under Release Order it stays at its own real
  // release slot (June 2021), same as every otherEarth title there.
  "loki-s1": { id: "loki-s1", seriesId: "loki", number: 1, label: "Season 1", episodes: 6, year: 2021, otherEarth: { label: "Outside Time" } },
  // otherEarth: "Outside Time", same as loki-s1 above - not because this
  // SEASON has its own separate identity there (under Chronological it's
  // requested right next to loki-s1, same seriesId + consecutive, so
  // groupEraItems() merges the two into ONE card - see the comment on
  // ORDERINGS_MARVEL's own itemIds), but because Multiverse filtering
  // (filterItemIdsForMultiverse(), app.js) reads each raw id's own
  // otherEarth BEFORE cards ever merge - without this field here,
  // unchecking "Outside Time" would hide loki-s1 but leave loki-s2 behind
  // as its own separate, wrongly-Sacred-Timeline-bucketed card. Also keeps
  // Release Order consistent (the two seasons DON'T merge there, real
  // release years a year and a half apart) - loki-s2 still needs its own
  // tint at its own real release slot, same as every other otherEarth
  // title does under that ordering.
  "loki-s2": { id: "loki-s2", seriesId: "loki", number: 2, label: "Season 2", episodes: 6, year: 2023, otherEarth: { label: "Outside Time" } },
  // otherEarth: "Outside Time", same bucket as Loki above and for the
  // exact same underlying reason CLAUDE.md's own comment on movie.otherEarth
  // originally deferred this show entirely: an anthology where every
  // episode is a genuinely different multiverse branch has no single date
  // to place it at, the same problem Loki's own season 1 has, just at the
  // scale of a whole season instead of one show's ongoing plot. Placed
  // narratively right after shangchi (see ORDERINGS_MARVEL's own
  // Chronological itemIds) rather than at a real date, and given the same
  // literal "OUTSIDE TIME" yearBands label + `noTimeline: true` treatment
  // as Loki's own band - see that band's own comment for why (no year of
  // any kind, no sub-label repeating the same text, no reach-indicator
  // line). Under Release Order it stays at its own real August 2021
  // release slot instead, same as every otherEarth title there.
  "whatif-s1": { id: "whatif-s1", seriesId: "whatif", number: 1, label: "Season 1", episodes: 9, year: 2021, otherEarth: { label: "Outside Time" } },
  // otherEarth: "Outside Time", same as whatif-s1 above - a DIFFERENT
  // season, not the same card (unlike loki-s1/loki-s2, these three whatif
  // seasons never sit consecutively in itemIds, so groupEraItems() never
  // merges them - each is its own separate card at its own separate point
  // on the axis). Placed narratively right after thor4 (Thor: Love and
  // Thunder) on request, splitting a shared "Fall 2025" span:3 band the
  // same way every other mid-band otherEarth insertion in this file does.
  "whatif-s2": { id: "whatif-s2", seriesId: "whatif", number: 2, label: "Season 2", episodes: 9, year: 2023, otherEarth: { label: "Outside Time" } },
  // otherEarth: "Outside Time", same as whatif-s1/s2 above. Placed
  // narratively right after agatha-s1 (Agatha All Along) on request,
  // splitting a shared "cca 2026" span:8 band the same way.
  "whatif-s3": { id: "whatif-s3", seriesId: "whatif", number: 3, label: "Season 3", episodes: 8, year: 2024, otherEarth: { label: "Outside Time" } },
  "hawkeye-s1": { id: "hawkeye-s1", seriesId: "hawkeye", number: 1, label: "Season 1", episodes: 6, year: 2021 },
  "moonknight-s1": { id: "moonknight-s1", seriesId: "moonknight", number: 1, label: "Season 1", episodes: 6, year: 2022 },
  "msmarvel-s1": { id: "msmarvel-s1", seriesId: "msmarvel", number: 1, label: "Season 1", episodes: 6, year: 2022 },
  "shehulk-s1": { id: "shehulk-s1", seriesId: "shehulk", number: 1, label: "Season 1", episodes: 9, year: 2022 },
  "secretinvasion-s1": { id: "secretinvasion-s1", seriesId: "secretinvasion", number: 1, label: "Season 1", episodes: 6, year: 2023 },
  "echo-s1": { id: "echo-s1", seriesId: "echo", number: 1, label: "Season 1", episodes: 5, year: 2024 },
  "agatha-s1": { id: "agatha-s1", seriesId: "agatha", number: 1, label: "Season 1", episodes: 9, year: 2024 },
  "daredevilba-s1": { id: "daredevilba-s1", seriesId: "daredevilba", number: 1, label: "Season 1", episodes: 9, year: 2025 },
  "daredevilba-s2": { id: "daredevilba-s2", seriesId: "daredevilba", number: 2, label: "Season 2", episodes: 8, year: 2026 },
  "ironheart-s1": { id: "ironheart-s1", seriesId: "ironheart", number: 1, label: "Season 1", episodes: 6, year: 2025 },
  "wonderman-s1": { id: "wonderman-s1", seriesId: "wonderman", number: 1, label: "Season 1", episodes: 8, year: 2026 },
  "visionquest-s1": { id: "visionquest-s1", seriesId: "visionquest", number: 1, label: "Season 1", episodes: 8, year: 2026 },
  "spidernoir-s1": {
    id: "spidernoir-s1", seriesId: "spidernoir", number: 1, label: "Season 1", episodes: 8, year: 2026,
    otherEarth: { label: "Earth-90214", year: "1930s" },
  },
  "agentcarter-s1": { id: "agentcarter-s1", seriesId: "agentcarter", number: 1, label: "Season 1", episodes: 8, year: 2015 },
  "agentcarter-s2": { id: "agentcarter-s2", seriesId: "agentcarter", number: 2, label: "Season 2", episodes: 10, year: 2016 },
  "eyeswakanda-s1": { id: "eyeswakanda-s1", seriesId: "eyeswakanda", number: 1, label: "Season 1", episodes: 4, year: 2025 },
  // otherEarth: "Earth-89521" - a direct continuation of the What If...?
  // season 1 episode "What If... Zombies?!" (itself part of the "Outside
  // Time" anthology above, no fixed date of its own), picking up "five
  // years" after that episode's ending - unlike Loki/What If...? though,
  // this is one continuous story set on ONE specific reality, not an
  // anthology jumping across many, so it gets a real (if approximate)
  // otherEarth placement instead of "Outside Time" - Earth-89521 per
  // Marvel Database (not Earth-2149, the unrelated classic comics
  // "Marvel Zombies" reality this show's title nods to but doesn't
  // depict). No specific in-universe year confirmed beyond "five years
  // after" an already-undated episode, so "cca" from its own release
  // year, same as every other undated otherEarth title. Filed under the
  // generic "others" Multiverse bucket for now, same as Your Friendly
  // Neighborhood Spider-Man's Earth-86445 - not given its own named
  // bucket/color yet (see EARTH_BUCKETS' own comment in data.js).
  "marvelzombies-s1": { id: "marvelzombies-s1", seriesId: "marvelzombies", number: 1, label: "Season 1", episodes: 4, year: 2025, otherEarth: { label: "Earth-89521", year: "cca 2025" } },
  // otherEarth here (see movie.otherEarth's own comment, and
  // yourfriendlyspiderman's above) - buildSeriesCard() (app.js) only
  // checks the FIRST season of a merged card, so every season of a show
  // that's otherEarth needs this set, not just its first. Only one season
  // exists so far, but a future S2 (announced for Jan 2027, no episode
  // count yet - not added until that's confirmed, same rule as any other
  // curated season count) would need it too.
  "yourfriendlyspiderman-s1": { id: "yourfriendlyspiderman-s1", seriesId: "yourfriendlyspiderman", number: 1, label: "Season 1", episodes: 10, year: 2025, otherEarth: { label: "Earth-86445", year: "2025" } },
  // Only plain episode COUNTS below (no episodeTitles/episodeRuntimes) -
  // same uncurated default every other Marvel show in this file uses
  // unless the user supplied titles directly (see CLAUDE.md's own
  // per-episode data rule). Counts/years verified via Wikipedia, not
  // guessed.
  "daredevil-s1": { id: "daredevil-s1", seriesId: "daredevil", number: 1, label: "Season 1", episodes: 13, year: 2015 },
  "daredevil-s2": { id: "daredevil-s2", seriesId: "daredevil", number: 2, label: "Season 2", episodes: 13, year: 2016 },
  "jessicajones-s1": { id: "jessicajones-s1", seriesId: "jessicajones", number: 1, label: "Season 1", episodes: 13, year: 2015 },
  "lukecage-s1": { id: "lukecage-s1", seriesId: "lukecage", number: 1, label: "Season 1", episodes: 13, year: 2016 },
  "ironfist-s1": { id: "ironfist-s1", seriesId: "ironfist", number: 1, label: "Season 1", episodes: 13, year: 2017 },
  "defenders-s1": { id: "defenders-s1", seriesId: "defenders", number: 1, label: "Season 1", episodes: 8, year: 2017 },
  "iamgroot-s1": { id: "iamgroot-s1", seriesId: "iamgroot", number: 1, label: "Season 1", episodes: 5, year: 2022 },
  "iamgroot-s2": { id: "iamgroot-s2", seriesId: "iamgroot", number: 2, label: "Season 2", episodes: 5, year: 2023 },
};

// Chronological eras follow "The Marvel Cinematic Universe: An Official
// Timeline" (Marvel Studios/DK, October 2023) as closely as this app's own
// card-per-season granularity allows - season/quarter labels below (e.g.
// "Spring 2024") are that book's own real table entries, cross-checked
// directly against it, not estimated. That table's own LAST row is
// "December 2025: The Guardians of the Galaxy Holiday Special" - nothing
// past that point (Ant-Man and the Wasp: Quantumania, Guardians Vol. 3,
// Secret Invasion, Loki season 2, The Marvels, Agatha All Along, and
// everything in the "Present Day" era below) is actually in the book,
// despite most of those having released BEFORE its October 2023 cutoff -
// they're this app's own best-effort placement instead, flagged "cca"
// throughout rather than presented as sourced. Loki season 1 is the one
// exception mid-table - never listed in the book at all (its own
// surrounding text notes the season "exists outside of time and space"
// once the TVA enters the picture), so it gets a "cca" band of its own
// too rather than sharing WandaVision's exact "Fall 2023".
//   One deliberate simplification versus what the book's table DOES
// cover: it spreads a handful of TV seasons across MULTIPLE non-
// contiguous windows in the same year (most notably She-Hulk: Attorney at
// Law, whose 9 episodes the table places across four separate points from
// Fall 2024 to Fall 2025) - this app has no per-episode chronological
// slicing (unlike Star Wars' curated story-line slices, which split by
// CONTENT, not by air-date), so each season still shows as one whole
// card, placed at whichever single window covers the most of it.
//   Several titles carry movie.otherEarth/season.otherEarth (see that
// field's own comment) - visually flagged as "glued onto" the axis from
// outside Earth-616 (card--other-earth in style.css) rather than
// excluded, but still sitting in the normal sequence, sorted by its own
// true year exactly like any other card - INTERLEAVED with Sacred
// Timeline wherever that year actually falls, not grouped together as
// its own separate block. (An earlier pass tried keeping the whole
// Earth-10005 run as one contiguous "island" positioned near Agent
// Carter/Fantastic Four - wrong: xmenwolverine/deadpool1/deadpool2/
// newmutants/logan's own years (2013-2029) run well past that island's
// neighbors, so keeping them glued to xmenfirstclass/the trilogy instead
// of their own correct spots read as visibly out of order the moment you
// actually looked at the sequence of numbers - "chronological" has to
// mean every card sorted by true year, full stop, switching between
// Sacred Timeline and any number of foreign Earths as many times as that
// requires.) Deadpool & Wolverine (Earth-10005, "now" - no distinct date
// beyond its own 2024 release) sits between Spider-Man: Far From Home's
// Summer 2024 and Eternals' Fall 2024; Your Friendly Neighborhood
// Spider-Man (Earth-86445) sits at its own 2025
// release slot next to Echo - each purely by its own true year, same as
// every Earth-10005 title. The Fantastic Four: First Steps (Earth-828,
// 1964) is the one deliberate EXCEPTION to this - see its own comment on
// MOVIES_MARVEL above for why it sits between thunderbolts and
// wonderman-s1 (cca 2026) instead of interleaved back at its own 1964,
// same category of user-requested override as the xmendofp rewrite
// cluster further down. drawConnectors() (app.js) renders a SOLID line
// between two
// adjacent cards that happen to share the exact same otherEarth.label
// (e.g. two X-Men films that landed next to each other after the full
// sort) and a dashed line at any other seam - crossing into/out of Sacred
// Timeline, or into/out of a DIFFERENT foreign Earth - see its own
// comment for the mechanism; the connector itself stays ONE universal
// color regardless of which Earth, see the color comment on
// --other-earth-current near :root in style.css for why.
const ORDERINGS_MARVEL = [
  {
    id: "chronological",
    label: "Chronological",
    description: "Ideal if you're already familiar with the story and want to experience every event in exact in-universe order.",
    // ONE flat era, deliberately - unlike Star Wars' own Chronological,
    // which leans heavily on named eras ("Fall of the Jedi" etc.) as a
    // core piece of its design. Marvel's own era breakdown (Ancient
    // History / Origins / Ultron to Civil War / Infinity Saga / Multiverse
    // Saga x2 / Present Day) existed here briefly but was dropped again -
    // it read as more clutter than signal for a first pass and wasn't
    // worth the design attention yet ("možná se k tomu vrátíme" - it can
    // come back later, deliberately, once it's worth doing well). The
    // yearBands strip and the era-label reservation/divider (both driven
    // by the SAME empty-label mechanism Release Order already uses, see
    // its own comment below) stay exactly as before - only the actual
    // era TITLES and their descriptions are gone. Concatenating what used
    // to be 7 separate eras into one doesn't need any yearBands span
    // recalculation - each band's span still covers the exact same run of
    // cards it always did, era boundaries never affected that counting.
    eras: [
      {
        id: "all",
        label: "",
        // cardGapBefore (render() in app.js, .card--gap-before in css) is
        // ORDERINGS_STARWARS' era-level `gapBefore` (see its own comment
        // above ORDERINGS_STARWARS) one level finer - this era has no
        // internal boundaries to hang that coarser mechanism off of (it's
        // deliberately ONE flat era, see the comment above), so a big
        // in-universe time jump MID-era instead pulls just that one card
        // further from its predecessor. Threshold: any jump bigger than 10
        // years between one card's yearBands year and the next gets this,
        // but ONLY within a single continuous story/timeline, checked
        // against the FINAL fully-interleaved sequence (see the yearBands
        // comment below for why every otherEarth title sorts by its own
        // true year rather than sitting apart from Sacred Timeline) -
        // eyeswakanda-s1's own ancient/legendary span (1260 BC - 1896)
        // into cap1's 1943 WWII origin (the real start of Sacred
        // Timeline's linear modern history) is the only one that
        // qualifies. Every other >10-year jump on the axis (there are
        // several, e.g. darkphoenix's 1992 into captainmarvel1's 1995 is
        // fine but logan's 2029 sits after spiderman4's cca 2028 at the
        // very end with nothing after it to gap against) turns out to
        // either fall under the threshold once actually measured against
        // its REAL neighbor post-interleave, or land at a universe
        // crossing - which this deliberately excludes even when the raw
        // gap is large, since crossing into/out of a different Earth
        // entirely isn't "time passing in the same story" the way this
        // mechanism is meant to convey, and drawConnectors()'s own dashed
        // connector line at exactly that seam already flags the
        // discontinuity, more precisely and without implying "this is
        // still one continuous timeline, just with a long gap in it".
        cardGapBefore: ["cap1"],
        itemIds: [
          "eyeswakanda-s1",
          "spidernoir-s1",
          "cap1",
          "oneshotagentcarter",
          "agentcarter-s1",
          "agentcarter-s2",
          "xmenfirstclass",
          "xmenoriginswolverine",
          "captainmarvel1",
          "xmen1",
          "spidermanraimi1",
          "xmen2",
          "spidermanraimi2",
          "xmen3",
          "spidermanraimi3",
          "ironman1",
          "ironman2",
          "hulk",
          "oneshotfunnything",
          "thor1",
          "oneshotconsultant",
          "avengers1",
          "oneshotitem47",
          "amazingspiderman1",
          "xmenwolverine",
          "thor2",
          "ironman3",
          "oneshotallhailtheking",
          "cap2",
          "gotg1",
          "amazingspiderman2",
          "gotg2",
          "iamgroot-s1",
          "iamgroot-s2",
          "daredevil-s1",
          "jessicajones-s1",
          "avengers2",
          "antman1",
          "daredevil-s2",
          "lukecage-s1",
          "ironfist-s1",
          "defenders-s1",
          "cap3",
          "blackwidow",
          "blackpanther1",
          "spiderman1",
          "drstrange1",
          "thor3",
          "antman2",
          "avengers3",
          "venom1",
          "venom2",
          "morbius",
          "xmendofp",
          "xmenapocalypse",
          "darkphoenix",
          "deadpool1",
          "newmutants",
          "deadpool2",
          "avengers4",
          "loki-s1",
          "loki-s2",
          "wandavision-s1",
          "madameweb",
          "shangchi",
          "whatif-s1",
          "marvelzombies-s1",
          "falconws-s1",
          "spiderman2",
          "deadpool3",
          "venom3",
          "eternals",
          "spiderman3",
          "drstrange2",
          "kraven",
          "hawkeye-s1",
          "echo-s1",
          "yourfriendlyspiderman-s1",
          "moonknight-s1",
          "blackpanther2",
          "shehulk-s1",
          "ironheart-s1",
          "msmarvel-s1",
          "thor4",
          "whatif-s2",
          "werewolfnight",
          "gotgholiday",
          "antman3",
          "gotg3",
          "secretinvasion-s1",
          "marvels",
          "agatha-s1",
          "whatif-s3",
          "cap4",
          "thunderbolts",
          "fantasticfour1",
          "wonderman-s1",
          "visionquest-s1",
          "daredevilba-s1",
          "daredevilba-s2",
          "spiderman4",
          "avengers5",
          "avengers6",
          "logan",
        ],
        // agentcarter-s1/-s2 and daredevilba-s1/-s2 each merge into ONE
        // card (same seriesId, consecutive - see groupEraItems() in
        // app.js), so they share ONE band entry each below, not two -
        // yearBands walks rendered CARDS, not raw itemIds, and authoring
        // one span per raw id when two of them merge shifts every band
        // after it onto the wrong card (hit this for real once already -
        // see Gotcha #12 in CLAUDE.md).
        //   loki-s1 AND loki-s2 together get one "OUTSIDE TIME" band
        // (otherEarth: "Outside Time", its own Multiverse bucket - see
        // EARTH_BUCKETS above), sitting between avengers4 (the Tesseract
        // theft season 1 spins out of) and wandavision-s1 - splitting what
        // would otherwise be one plain "Fall 2023" span:2 band into two
        // separate span:1 "Fall 2023" bands either side of it (same
        // span-splitting care as Gotcha #12 above). The two seasons share
        // seriesId "loki" and sit CONSECUTIVELY in itemIds above, so
        // groupEraItems() merges them into one card - the band's own span
        // stays 1 either way (span counts CARDS, see Gotcha #12), not 2.
        //   No year at all, not even a "cca" one: the official chronological
        // reference this file otherwise follows explicitly declines to
        // place Loki on the timeline at all (per its own surrounding text,
        // the season "exists outside of time and space" once the TVA
        // enters the picture) - an earlier pass gave it a placeholder
        // "cca 2023" anyway, which read as a real (if approximate) date the
        // same way every other "cca" band on this axis does, exactly the
        // impression the show's own premise contradicts. `noTimeline: true`
        // (drawYearBands(), app.js) strips this ONE band down further than
        // any other otherEarth band on the axis: no `.year-band__earth`
        // sub-label (it would just repeat "OUTSIDE TIME" a second time -
        // every other otherEarth band's sub-label names something DIFFERENT
        // from its main label, the Earth vs. the date, but here they're the
        // same string) and no `.year-band__span` reach-indicator line
        // either (that line's whole job is pointing at "these specific
        // cards on the timeline" - the opposite of what this band is
        // saying). Just the literal label plus its own otherEarth color, so
        // it reads as distinctly NOT a date rather than a date this app
        // couldn't pin down.
        //   Every otherEarth title (fantasticfour1, the whole Earth-10005
        // roster, yourfriendlyspiderman-s1) sits chronologically by its
        // OWN in-universe year, fully INTERLEAVED with Sacred Timeline
        // wherever that year actually falls - never grouped apart as its
        // own separate run, see the big comment above ORDERINGS_MARVEL for
        // why an earlier "keep them all together" design was wrong. Each
        // still gets its own one-off yearBands entry (never sharing a
        // neighbor's plain band, even when the year happens to match one -
        // deadpool3's "2024" is its own entry, not merged into
        // spiderman2's neighboring "Summer 2024") so `otherEarth` (see the
        // comment on that movie's own entry) can render the band in that
        // Earth's own color (`--other-earth-current`, style.css) with its
        // own sub-label ("EARTH-828"/"EARTH-10005"/"ALT. EARTH",
        // drawYearBands() in app.js) instead of silently blending into
        // whatever's next to it - the whole point of otherEarth is to be
        // visible at the TOP of the axis too, not just on the card itself.
        // Deadpool & Wolverine's own otherEarth.year ("2024") had drifted
        // out of sync with its yearBands label ("cca 2026", left over from
        // an earlier layout) until this pass - caught the same way the
        // whole re-sort was verified: walking the final rendered sequence
        // and checking every label's year against its neighbors, not by
        // eyeballing one card at a time.
        // xmendofp/xmenapocalypse/darkphoenix/deadpool1/newmutants/
        // deadpool2's six consecutive bands below ("2023 + rewrite 1973"
        // through "rewrite 2018") are a deliberate, one-off EXCEPTION to
        // the "full interleave, always monotonic except at an otherEarth
        // seam" principle documented at length above ORDERINGS_MARVEL and
        // enforced everywhere else on this axis: read top to bottom they go
        // 2023 -> 1983 -> 1992 -> 2016 -> late-2010s -> 2018, i.e. backward
        // then forward again, entirely by request - the user wanted
        // xmendofp shown at its OWN 2023 rewrite-event position with the
        // five movies that take place in the timeline it rewrites
        // immediately following it as one clustered mini-sequence, not
        // scattered back into their own individual year slots the way
        // every other otherEarth title on this axis is. Originally placed
        // right after avengers4/loki-s1+s2/wandavision-s1 (i.e. AFTER the
        // "Fall 2023" real-world content it's conceptually anchored to);
        // moved to sit right BEFORE avengers4 instead on request, still
        // between morbius (cca 2022) and the "Fall 2023" bands - the
        // cluster's own INTERNAL order and content never changed, only
        // its position relative to Endgame/Loki/WandaVision. A future
        // full-resort pass (see the Python-script methodology mentioned
        // earlier in this file) needs to special-case this cluster - treat
        // it as one fixed unit that moves as a block - rather than "fixing"
        // it back into strict year order. All six still connect with a
        // SOLID line (drawConnectors() only compares otherEarth.label, not
        // variant, and every card here shares the same "Earth-10005"
        // label) and dashed seams on both outer edges (morbius before,
        // avengers4 after) - visually reading as one foreign-universe
        // island, which is exactly the point.
        yearBands: [
          { label: "1260 BC – 1896", span: 1 },
          { label: "1930s", span: 1, otherEarth: "Earth-90214" },
          { label: "1943–1945", span: 1 },
          { label: "1946", span: 1 },
          { label: "1946–1947", span: 1 },
          { label: "1962", span: 1, otherEarth: "Earth-10005" },
          { label: "1979", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Original" },
          { label: "Summer 1995", span: 1 },
          { label: "cca 2000", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Original" },
          { label: "cca 2002", span: 1, otherEarth: "Earth-96283" },
          { label: "cca 2003", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Original" },
          { label: "cca 2004", span: 1, otherEarth: "Earth-96283" },
          { label: "cca 2006", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Original" },
          { label: "cca 2007", span: 1, otherEarth: "Earth-96283" },
          { label: "Early–Spring 2008", span: 1 },
          { label: "Spring 2010", span: 2 },
          { label: "cca Spring 2010", span: 1 },
          { label: "Spring 2010", span: 1 },
          { label: "cca 2011", span: 1 },
          { label: "Spring 2012", span: 1 },
          { label: "cca Summer 2012", span: 1 },
          { label: "cca 2012", span: 1, otherEarth: "Earth-120703" },
          { label: "cca 2013", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Original" },
          { label: "Fall 2013", span: 1 },
          { label: "December 2013 – Early 2014", span: 1 },
          { label: "cca early 2014", span: 1 },
          { label: "Spring 2014", span: 1 },
          { label: "Summer 2014", span: 1 },
          { label: "cca 2014", span: 1, otherEarth: "Earth-120703" },
          { label: "Fall 2014", span: 1 },
          { label: "cca 2014–2015", span: 1 },
          { label: "cca 2015", span: 2 },
          { label: "Spring 2015", span: 1 },
          { label: "Summer 2015", span: 1 },
          { label: "cca 2016", span: 2 },
          { label: "cca 2017", span: 2 },
          { label: "Spring 2016", span: 1 },
          { label: "Spring–Summer 2016", span: 1 },
          { label: "Summer 2016", span: 1 },
          { label: "Fall 2016", span: 1 },
          { label: "Fall 2016–2017", span: 1 },
          { label: "Fall 2017", span: 1 },
          { label: "Spring 2018", span: 2 },
          { label: "cca 2018", span: 1, otherEarth: "Earth-688" },
          { label: "cca 2021", span: 1, otherEarth: "Earth-688" },
          { label: "cca 2022", span: 1, otherEarth: "Earth-688" },
          { label: "2023 + rewrite 1973", span: 1, otherEarth: "Earth-10005" },
          { label: "rewrite 1983", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Rewrite" },
          { label: "rewrite 1992", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Rewrite" },
          { label: "rewrite 2016", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Rewrite" },
          { label: "rewrite late 2010s", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Rewrite" },
          { label: "rewrite 2018", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Rewrite" },
          { label: "Fall 2023", span: 1 },
          { label: "OUTSIDE TIME", span: 1, otherEarth: "Outside Time", noTimeline: true },
          { label: "Fall 2023", span: 1 },
          { label: "cca 2024", span: 1, otherEarth: "Earth-688" },
          { label: "Spring 2024", span: 1 },
          { label: "OUTSIDE TIME", span: 1, otherEarth: "Outside Time", noTimeline: true },
          { label: "cca 2025", span: 1, otherEarth: "Earth-89521" },
          { label: "Spring 2024", span: 1 },
          { label: "Summer 2024", span: 1 },
          { label: "2024", span: 1, otherEarth: "Earth-10005" },
          { label: "cca 2024", span: 1, otherEarth: "Earth-688" },
          { label: "Fall 2024", span: 3 },
          { label: "cca 2024", span: 1, otherEarth: "Earth-688" },
          { label: "December 2024", span: 1 },
          { label: "cca early 2025", span: 1 },
          { label: "cca early 2025", span: 1, otherEarth: "Earth-86445" },
          { label: "Spring 2025", span: 2 },
          { label: "Summer 2025", span: 1 },
          { label: "cca Fall 2025", span: 1 },
          { label: "Fall 2025", span: 2 },
          { label: "OUTSIDE TIME", span: 1, otherEarth: "Outside Time", noTimeline: true },
          { label: "Fall 2025", span: 1 },
          { label: "December 2025", span: 1 },
          { label: "cca 2026", span: 5 },
          { label: "OUTSIDE TIME", span: 1, otherEarth: "Outside Time", noTimeline: true },
          { label: "cca 2026", span: 2 },
          { label: "back to 1964", span: 1, otherEarth: "Earth-828" },
          // wonderman-s1 + visionquest-s1 (no official in-universe date)
          { label: "cca 2026", span: 2 },
          { label: "cca late 2026 – 2027", span: 1 },
          // spiderman4 + avengers5 + avengers6 - none has a confirmed
          // in-universe year; Doomsday and Secret Wars are simply placed
          // right after Brand New Day (matching their real release order),
          // sharing its "cca" band.
          { label: "cca 2028", span: 3 },
          { label: "2029", span: 1, otherEarth: "Earth-10005" },
        ],
      },
    ],
  },

  {
    id: "release",
    label: "Release Order",
    description: "Ideal for your first watch. Follow the real release order and experience every twist, reveal, and post-credits tease exactly as audiences first did.",
    // ONE flat era, deliberately - same reasoning as Star Wars' own Release
    // Order (see the comment on ORDERINGS in data.js): every movie and
    // season, Phases included, in one itemIds list sorted purely by
    // real-world release year. label is deliberately "" for the same
    // reason too - a real label on an era spanning the entire, multi-
    // thousand-px-wide track would render off in the horizontal middle of
    // the whole timeline, invisible without scrolling there first.
    //   Unlike the chronological ordering, every otherEarth title here
    // (Fantastic Four, Deadpool & Wolverine, Your Friendly Neighborhood
    // Spider-Man - see movie.otherEarth's own comment above) sits at its
    // plain real-world release slot with no otherEarth styling at all -
    // release order is about the real-world release calendar, not
    // in-universe continuity, so which Earth a title is nominally set on
    // doesn't matter here the way it does there (isChronological gates
    // otherEarth off entirely in buildCard()/buildSeriesCard(), app.js).
    eras: [
      {
        id: "all",
        label: "",
        itemIds: [
          "xmen1",
          "spidermanraimi1",
          "xmen2",
          "spidermanraimi2",
          "xmen3",
          "spidermanraimi3",
          "ironman1",
          "hulk",
          "xmenoriginswolverine",
          "ironman2",
          "thor1",
          "xmenfirstclass",
          "cap1",
          "oneshotconsultant",
          "oneshotfunnything",
          "avengers1",
          "amazingspiderman1",
          "oneshotitem47",
          "ironman3",
          "oneshotagentcarter",
          "thor2",
          "xmenwolverine",
          "oneshotallhailtheking",
          "cap2",
          "amazingspiderman2",
          "gotg1",
          "xmendofp",
          "agentcarter-s1",
          "daredevil-s1",
          "avengers2",
          "antman1",
          "jessicajones-s1",
          "agentcarter-s2",
          "deadpool1",
          "daredevil-s2",
          "cap3",
          "xmenapocalypse",
          "lukecage-s1",
          "drstrange1",
          "logan",
          "ironfist-s1",
          "gotg2",
          "spiderman1",
          "defenders-s1",
          "thor3",
          "blackpanther1",
          "avengers3",
          "deadpool2",
          "antman2",
          "venom1",
          "captainmarvel1",
          "avengers4",
          "darkphoenix",
          "spiderman2",
          "newmutants",
          "wandavision-s1",
          "falconws-s1",
          "loki-s1",
          "blackwidow",
          "whatif-s1",
          "shangchi",
          "venom2",
          "eternals",
          "hawkeye-s1",
          "spiderman3",
          "moonknight-s1",
          "morbius",
          "drstrange2",
          "msmarvel-s1",
          "thor4",
          "iamgroot-s1",
          "shehulk-s1",
          "werewolfnight",
          "blackpanther2",
          "gotgholiday",
          "antman3",
          "gotg3",
          "secretinvasion-s1",
          "iamgroot-s2",
          "loki-s2",
          "marvels",
          "whatif-s2",
          "madameweb",
          "echo-s1",
          "deadpool3",
          "agatha-s1",
          "venom3",
          "kraven",
          "whatif-s3",
          "yourfriendlyspiderman-s1",
          "cap4",
          "daredevilba-s1",
          "thunderbolts",
          "ironheart-s1",
          "fantasticfour1",
          "eyeswakanda-s1",
          "marvelzombies-s1",
          "wonderman-s1",
          "daredevilba-s2",
          "spidernoir-s1",
          "spiderman4",
          "visionquest-s1",
          "avengers5",
          "avengers6",
        ],
        // Same otherEarth split-per-band treatment as Chronological's own
        // yearBands (see the big comment on ORDERINGS_MARVEL and Gotcha #12)
        // - every band that would otherwise cover a MIX of Sacred Timeline
        // and otherEarth cards, or cards from two DIFFERENT otherEarth
        // universes, breaks into one sub-band per otherEarth-identity run
        // instead, purely so `drawYearBands()` (app.js) can color each
        // sub-band's own label/reach-indicator line in that Earth's own
        // color - requested explicitly, to make "this row is a different
        // universe" visible on the axis under Release Order too, not just
        // functional (the Multiverse filter itself already worked here).
        // The LABEL TEXT is still the plain real release year on every
        // sub-band, same as its neighbors (e.g. three separate "2016"
        // entries in a row, span 1 apiece, if that year happens to mix
        // Sacred Timeline and otherEarth titles) - only the color and
        // span change, never the year itself. Unlike Chronological, these
        // do NOT get an `.year-band__earth` sub-label naming the Earth
        // (drawYearBands() gates that specifically on isChronological) -
        // the label above it is a real release date, not a date "from the
        // film" the way otherEarth.year is under Chronological, so naming
        // the Earth right under it would misleadingly suggest otherwise;
        // the color alone already carries the "this is a different world"
        // signal. Regenerated with the same script-based approach used for
        // every other yearBands split in this file (walk itemIds in
        // lockstep with the ORIGINAL bands, split each into runs of
        // identical otherEarth-identity, verify span total still equals
        // the era's real card count) rather than hand-edited - this array
        // alone splits from 25 bands to 53 (59 once loki-s1's/loki-s2's/
        // all three whatif seasons' own "Outside Time" entries each split
        // or extend their own real-release-year bands further, same
        // reasoning as Chronological's own OUTSIDE TIME bands - see the
        // comment there), too many to safely hand-split without the same
        // kind of mistake Gotcha #12 already describes. Every otherEarth
        // title's own sub-band here keeps its real release-year label
        // (e.g. whatif-s2's "2023", whatif-s3's "2024"), unlike
        // Chronological's literal "OUTSIDE TIME" - Release Order is about
        // the real release calendar, which every one of these unambiguously
        // has a date on, same "no in-universe styling changes what's still
        // a real release" reasoning as every other otherEarth title under
        // this ordering.
        yearBands: [
          { label: "2000", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Original" },
          { label: "2002", span: 1, otherEarth: "Earth-96283" },
          { label: "2003", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Original" },
          { label: "2004", span: 1, otherEarth: "Earth-96283" },
          { label: "2006", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Original" },
          { label: "2007", span: 1, otherEarth: "Earth-96283" },
          { label: "2008", span: 2 },
          { label: "2009", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Original" },
          { label: "2010", span: 1 },
          { label: "2011", span: 1 },
          { label: "2011", span: 1, otherEarth: "Earth-10005" },
          { label: "2011", span: 3 },
          { label: "2012", span: 1 },
          { label: "2012", span: 1, otherEarth: "Earth-120703" },
          { label: "2012", span: 1 },
          { label: "2013", span: 3 },
          { label: "2013", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Original" },
          { label: "2014", span: 2 },
          { label: "2014", span: 1, otherEarth: "Earth-120703" },
          { label: "2014", span: 1 },
          { label: "2014", span: 1, otherEarth: "Earth-10005" },
          { label: "2015", span: 5 },
          { label: "2016", span: 1 },
          { label: "2016", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Rewrite" },
          { label: "2016", span: 2 },
          { label: "2016", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Rewrite" },
          { label: "2016", span: 2 },
          { label: "2017", span: 1, otherEarth: "Earth-10005" },
          { label: "2017", span: 5 },
          { label: "2018", span: 2 },
          { label: "2018", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Rewrite" },
          { label: "2018", span: 1 },
          { label: "2018", span: 1, otherEarth: "Earth-688" },
          { label: "2019", span: 2 },
          { label: "2019", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Rewrite" },
          { label: "2019", span: 1 },
          { label: "2020", span: 1, otherEarth: "Earth-10005", otherEarthVariant: "Rewrite" },
          { label: "2021", span: 2 },
          { label: "2021", span: 1, otherEarth: "Outside Time" },
          { label: "2021", span: 1 },
          { label: "2021", span: 1, otherEarth: "Outside Time" },
          { label: "2021", span: 1 },
          { label: "2021", span: 1, otherEarth: "Earth-688" },
          { label: "2021", span: 3 },
          { label: "2022", span: 1 },
          { label: "2022", span: 1, otherEarth: "Earth-688" },
          { label: "2022", span: 8 },
          { label: "2023", span: 6 },
          { label: "2023", span: 1, otherEarth: "Outside Time" },
          { label: "2024", span: 1, otherEarth: "Earth-688" },
          { label: "2024", span: 1 },
          { label: "2024", span: 1, otherEarth: "Earth-10005" },
          { label: "2024", span: 1 },
          { label: "2024", span: 2, otherEarth: "Earth-688" },
          { label: "2024", span: 1, otherEarth: "Outside Time" },
          { label: "2025", span: 1, otherEarth: "Earth-86445" },
          { label: "2025", span: 4 },
          { label: "2025", span: 1, otherEarth: "Earth-828" },
          { label: "2025", span: 1 },
          { label: "2025", span: 1, otherEarth: "Earth-89521" },
          // wonderman-s1, daredevilba-s2 | spidernoir-s1 (Earth-90214, own
          // sub-band) | spiderman4, visionquest-s1, avengers5 | avengers6
          { label: "2026", span: 2 },
          { label: "2026", span: 1, otherEarth: "Earth-90214" },
          { label: "2026", span: 3 },
          { label: "2027", span: 1 },
        ],
      },
    ],
  },
];
// Marvel Studios/Disney+'s own officially-announced "watch before Avengers:
// Doomsday" list - NOT this app's own curation, a fixed externally-sourced
// list (confirmed across multiple outlets reporting Disney+'s own official
// watchlist page, e.g. https://screenrant.com/avengers-doomsday-marvel-
// movies-shows-watch-list-disney-plus-confirms/ and
// https://movieweb.com/marvel-must-watch-before-avengers-doomsday/ as of
// August 2026) - 15 titles: two pre-MCU Fox X-Men films (the on-screen tie
// to Doomsday's own returning cast), four Infinity Saga entries, one
// Disney+ series, and eight Multiverse Saga titles. Order here doesn't
// matter - buildDoomsdayWatchlistToggle()'s own filter (app.js) just needs
// the SET of ids, actual on-screen order still comes from whichever
// ordering (Chronological/Release Order) is currently active, same as
// every other filter in this app. "Loki" is included as `loki-s1` only,
// not both seasons - every source reporting this list dates the entry
// "(2021)", season 1's own release year, not season 2's 2023.
const DOOMSDAY_WATCHLIST_MARVEL = [
  "xmen1",
  "xmen2",
  "cap1",
  "avengers1",
  "avengers3",
  "avengers4",
  "loki-s1",
  "shangchi",
  "spiderman3",
  "drstrange2",
  "blackpanther2",
  "deadpool3",
  "cap4",
  "thunderbolts",
  "fantasticfour1",
];
// "Core MCU" checkbox (app.js) - unlike DOOMSDAY_WATCHLIST_MARVEL above,
// this is NOT a hand-curated list of ids: `filterItemIdsForCoreMcu()`
// (app.js) computes membership live from each title's own `otherEarth`
// field (present = not Sacred Timeline = excluded) so any future
// Sacred-Timeline addition is automatically included without this file
// needing an update. This array is the one deliberate EXCEPTION that
// otherEarth alone can't express - Agent Carter (`agentcarter-s1`/`-s2`)
// is genuine Earth-616/Sacred Timeline continuity (no otherEarth field at
// all) but was produced by the OLD "Marvel Television" division under ABC
// Studios, years before Marvel TV merged into Marvel Studios in 2019 -
// not "that modern Marvel Studios production" the checkbox is named for,
// even though it's unquestionably the same continuity. Everything else
// Sacred-Timeline in this dataset - including period pieces like Captain
// America: The First Avenger (1943) or the ancient-history anthology Eyes
// of Wakanda - IS a real Marvel Studios production regardless of when
// its own story is SET, so none of them need listing here; only the
// production-company exception does.
const CORE_MCU_EXCLUDE_MARVEL = ["agentcarter-s1", "agentcarter-s2"];

// -----------------------------------------------------------------------
// The Big Bang Theory - third franchise, and the simplest of the three:
// no movies at all (MOVIES_TBBT is deliberately {}), no otherEarth content
// (so Multiverse/Core MCU/Watchlist for Doomsday all hide automatically,
// same "empty array/no otherEarth field anywhere" mechanism Star Wars
// already exercises for the same three controls), and exactly ONE
// ordering ("Recommended") rather than a Chronological/Release Order
// pair - there's no separate in-universe timeline distinct from real
// release order here the way Star Wars/Marvel have, so a second ordering
// would just be a duplicate of the first. This also means STORY_LINES_TBBT
// doesn't exist as a const at all (not even an empty array assigned to a
// name) - FRANCHISE_DATA.tbbt.storyLines is just a literal [] inline,
// there being nothing else in this franchise that would ever produce one.
//   Three shows share one universe: The Big Bang Theory (2007-2019, 12
// seasons), its prequel Young Sheldon (2017-2024, 7 seasons), and Young
// Sheldon's own sequel/spin-off Georgie & Mandy's First Marriage
// (2024-present). Every season is real Earth-normal continuity - there's
// no foreign universe to glue onto this axis the way Marvel's otherEarth
// system exists for, which is exactly why this franchise needs none of
// that machinery.
//   Season/episode counts and every real-world air date below (including
// the per-episode titles on tbbt-s11/tbbt-s12/ys-s1/ys-s2, the four
// seasons the interleave below actually slices into) were verified
// against Wikipedia's own season/episode-list pages, not typed from
// memory - see CLAUDE.md's "never invent episode data" rule. No
// episodeRuntimes/totalRuntimeMin anywhere yet, same deliberate
// first-pass simplification Marvel's own dataset documents for itself -
// seasonTotalRuntimeMin()/seasonMetaLineText() already degrade
// gracefully with no runtime data at all, so every card here just shows
// "year · episode count", no runtime.
const MOVIES_TBBT = {};

const SERIES_TBBT = {
  // badge: "TBBT" - the series-level equivalent of movie.badge (Avengers/
  // Episode I-IX in the other two franchises, see buildSeriesCard()'s own
  // isBadgeTier comment in app.js) - flags this show as the franchise's
  // own centerpiece, on explicit user request ("tento seriál je klíčový a
  // měl by vyniknout stejně jako vynikají ty nejdůležitější filmy v jiných
  // universech"). Every card that carries a "tbbt" season (the merged
  // S1-S11a run and each of the S11b/S12a/S12b/S12c interleave blocks -
  // see ORDERINGS_TBBT) picks this up automatically, since they all share
  // this one seriesId - Young Sheldon/Georgie & Mandy/Stuart cards are
  // untouched, having their own different seriesId. Replaces the neutral
  // "Series" badge text with "TBBT" specifically, same mechanism as
  // movie.badge replacing "Movie" with "Avengers"/"Episode N".
  // titleCs/labelCs/descriptionCs fields throughout this franchise back
  // the header's own EN/CS language switch (see loc() in app.js) - this
  // is deliberately the ONLY franchise with any Czech text at all so far
  // (user request: "začni zatím pouze s universe Teorie velkého třesku,
  // zbytek webu zatím nepřekládej") - loc() falls back to the plain
  // English field whenever a Czech one does not exist, so Star Wars/
  // Marvel/LOTR (and every UI-chrome string not driven by this data at
  // all - the "Watch Order" title, generic "Movie"/"Series" badge text,
  // progress-bar labels, etc.) simply stay English under Czech too,
  // without needing their own special-casing anywhere.
  //   Every titleCs below is the REAL official Czech dub/broadcast title
  // (verified against ČSFD.cz/Czech Wikipedia/SerialZone.cz/dabingforum.cz/
  // the actual streaming platform carrying the dub - HBO Max CZ for the
  // two newer shows), not a translation invented for this project - an
  // earlier pass here had shipped project-authored literal translations
  // for three of these four ("Mladý Sheldon" for Young Sheldon, "Georgieho
  // a Mandyino první manželství" for Georgie & Mandy, "Stuart nezachrání
  // vesmír" for Stuart), since verifying the real ones was out of scope
  // for introducing the switch itself - a follow-up user request ("Ověř,
  // jak se jednotlivé tituly SKUTEČNĚ jmenují v češtině") asked for those
  // to be checked against real sources instead, which turned up
  // meaningfully different real titles for all three (see each entry's
  // own comment below) - only "Teorie velkého třesku" was already correct.
  //   Individual EPISODE titles (episodeTitlesCs on SEASONS_TBBT entries)
  // are verified the same real-source way - loc() falls back to the
  // English title for any episode that doesn't have one yet, so a
  // partially-filled season reads as "not yet translated", never as
  // broken/missing.
  tbbt: { id: "tbbt", title: "The Big Bang Theory", titleCs: "Teorie velkého třesku", badge: "TBBT" },
  // titleCs corrected from the project's own earlier literal-translation
  // guess ("Mladý Sheldon") to the real Czech dub title, "Malý Sheldon"
  // ("Little/Small Sheldon", not "Young Sheldon" word-for-word) -
  // confirmed across ČSFD.cz, Czech Wikipedia, SerialZone.cz, Edna.cz and
  // Kinobox.cz, all agreeing on "Malý Sheldon" and none using "Mladý
  // Sheldon".
  youngsheldon: { id: "youngsheldon", title: "Young Sheldon", titleCs: "Malý Sheldon" },
  // titleCs verified against the real Czech HBO Max dub/title (ČSFD,
  // FDb.cz, HBO Max CZ itself, dabingforum.cz all agree) - "Georgie a
  // Mandy: Poprvé svoji", not the project's own earlier literal-
  // translation guess ("Georgieho a Mandyino první manželství").
  georgieandmandy: {
    id: "georgieandmandy",
    title: "Georgie & Mandy's First Marriage",
    titleCs: "Georgie a Mandy: Poprvé svoji",
  },
  // The franchise's second direct spin-off (after Young Sheldon) - HBO
  // Max, premiered July 23, 2026, Kevin Sussman reprising Stuart Bloom.
  // Its own premise sends Stuart bouncing across alternate universes after
  // he breaks a device Sheldon/Leonard/Howard built, but Stuart himself -
  // and the show's own "home" reality - is still Sacred Timeline, same
  // continuity as the other three shows in this dataset; the multiverse
  // stuff is this season's plot, not a different Earth for the whole show
  // to live on. Deliberately NOT modeled with an otherEarth flag the way
  // Marvel's own foreign-Earth titles are - this franchise has no such
  // mechanism at all (see FRANCHISE_DATA.tbbt's own comment), and adding
  // one just for this one show's premise would be exactly the kind of
  // machinery TBBT's dataset is deliberately simpler than Marvel's without.
    // titleCs verified against the real Czech HBO Max dub/title (Czech
  // Wikipedia, ČSFD, dabingforum.cz all agree) - "Jak Stuart nezachránil
  // vesmír", not the project's own earlier guess ("Stuart nezachrání
  // vesmír") - the real title adds "Jak" ("How") and uses past tense.
  stuart: { id: "stuart", title: "Stuart Fails to Save the Universe", titleCs: "Jak Stuart nezachránil vesmír" },
};

// year = the season's real premiere year (drives "Recommended"'s own
// release-date sort, same convention SEASONS_STARWARS/SEASONS_MARVEL use).
const SEASONS_TBBT = {
  // episodeTitles on tbbt-s1..s10 (added after the franchise's own initial
  // pass, which deliberately left these as plain counts) verified against
  // Wikipedia's own per-season episode-list pages, same sourcing standard
  // as tbbt-s11/tbbt-s12/ys-s1/ys-s2 above.
  "tbbt-s1": {
    id: "tbbt-s1", seriesId: "tbbt", number: 1, label: "Season 1", labelCs: "Řada 1", episodes: 17, year: 2007,
    episodeTitles: [
      "Pilot", "The Big Bran Hypothesis", "The Fuzzy Boots Corollary", "The Luminous Fish Effect",
      "The Hamburger Postulate", "The Middle-earth Paradigm", "The Dumpling Paradox", "The Grasshopper Experiment",
      "The Cooper-Hofstadter Polarization", "The Loobenfeld Decay", "The Pancake Batter Anomaly", "The Jerusalem Duality",
      "The Bat Jar Conjecture", "The Nerdvana Annihilation", "The Pork Chop Indeterminacy", "The Peanut Reaction",
      "The Tangerine Factor",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Pilot", "Hypotéza otrubové vlákniny", "Korolár seržanta Sněhulky", "Efekt světélkující rybky",
      "Hamburgerový postulát", "Paradigma Pána prstenů", "Knedlíčkový paradox", "Koktejlový experiment",
      "Cooper-Hofstadterova polarizace", "Loobenfeldův rozpad", "Lívancová anomálie", "Jeruzalémská dualita",
      "Batnádoba a chybný předpoklad", "Zkáza mimoňoráje", "Roštěnkové distribuční dilema", "Reakce na arašídy",
      "Mandarinkový faktor",
    ],
    episodeRuntimes: [23, 21, 22, 21, 20, 21, 21, 20, 19, 21, 22, 20, 22, 20, 22, 20, 20],
  },
  "tbbt-s2": {
    id: "tbbt-s2", seriesId: "tbbt", number: 2, label: "Season 2", labelCs: "Řada 2", episodes: 23, year: 2008,
    episodeTitles: [
      "The Bad Fish Paradigm", "The Codpiece Topology", "The Barbarian Sublimation", "The Griffin Equivalency",
      "The Euclid Alternative", "The Cooper–Nowitzki Theorem", "The Panty Piñata Polarization", "The Lizard–Spock Expansion",
      "The White Asparagus Triangulation", "The Vartabedian Conundrum", "The Bath Item Gift Hypothesis", "The Killer Robot Instability",
      "The Friendship Algorithm", "The Financial Permeability", "The Maternal Capacitance", "The Cushion Saturation",
      "The Terminator Decoupling", "The Work Song Nanocluster", "The Dead Hooker Juxtaposition", "The Hofstadter Isotope",
      "The Vegas Renormalization", "The Classified Materials Turbulence", "The Monopolar Expedition",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Paradigma zkažené ryby", "Topologie váčkovitého poklopce", "Barbarská sublimace", "Griffinova ekvivalence",
      "Euklidovská alternativa", "Cooper-Nowitzki teorém", "Polarizace kalhotkové všehochuti", "Rozšíření o tapír-Spock",
      "Triangulace bílého chřestu", "Záhada s paní Vartabedianovou", "Hypotéza dárkových předmětů do koupele", "Labilita robozabijáka",
      "Algoritmus přátelství", "Finanční alternativy", "Mateřská kapacita", "Polštářové stigma",
      "Setkání s Terminátorem", "Produktivní pracovní píseň", "Polohy mrtvé šlapky", "Hofstadterův izotop",
      "Lasvegaský reset", "Turbulence přísně tajných materiálů", "Expedice na monopól",
    ],
    episodeRuntimes: [22, 21, 21, 21, 20, 21, 21, 20, 21, 21, 21, 21, 21, 21, 21, 21, 21, 20, 20, 20, 22, 19, 21],
  },
  "tbbt-s3": {
    id: "tbbt-s3", seriesId: "tbbt", number: 3, label: "Season 3", labelCs: "Řada 3", episodes: 23, year: 2009,
    episodeTitles: [
      "The Electric Can Opener Fluctuation", "The Jiminy Conjecture", "The Gothowitz Deviation", "The Pirate Solution",
      "The Creepy Candy Coating Corollary", "The Cornhusker Vortex", "The Guitarist Amplification", "The Adhesive Duck Deficiency",
      "The Vengeance Formulation", "The Gorilla Experiment", "The Maternal Congruence", "The Psychic Vortex",
      "The Bozeman Reaction", "The Einstein Approximation", "The Large Hadron Collision", "The Excelsior Acquisition",
      "The Precious Fragmentation", "The Pants Alternative", "The Wheaton Recurrence", "The Spaghetti Catalyst",
      "The Plimpton Stimulation", "The Staircase Implementation", "The Lunar Excitation",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Fluktuace elektrického otvíráku na konzervy", "Spor o cvrčka", "Gothowitzova deviace", "Řešení po pirátsku",
      "Korolár hrůzostrašné polevy", "Fotbalový klam", "Zesílené vzpomínky", "Deficit lepících kachen",
      "Formulace odplaty", "Experiment Gorila", "Mateřská shoda", "Okultní klamy",
      "Bozemská reakce", "Einsteinova aproximace", "Centrální urychlovač částic", "Kauza Excelsior",
      "Porcování miláška", "Alternativní sundavání kalhot", "Wheatonova repríza", "Špagetový katalyzátor",
      "Plimptonovská stimulace", "Upotřebení schodiště", "Lunární excitace",
    ],
    episodeRuntimes: [22, 21, 20, 21, 21, 20, 19, 21, 19, 21, 20, 19, 20, 19, 21, 21, 20, 21, 21, 20, 21, 20, 20],
  },
  "tbbt-s4": {
    id: "tbbt-s4", seriesId: "tbbt", number: 4, label: "Season 4", labelCs: "Řada 4", episodes: 24, year: 2010,
    episodeTitles: [
      "The Robotic Manipulation", "The Cruciferous Vegetable Amplification", "The Zazzy Substitution", "The Hot Troll Deviation",
      "The Desperation Emanation", "The Irish Pub Formulation", "The Apology Insufficiency", "The 21-Second Excitation",
      "The Boyfriend Complexity", "The Alien Parasite Hypothesis", "The Justice League Recombination", "The Bus Pants Utilization",
      "The Love Car Displacement", "The Thespian Catalyst", "The Benefactor Factor", "The Cohabitation Formulation",
      "The Toast Derivation", "The Prestidigitation Approximation", "The Zarnecki Incursion", "The Herb Garden Germination",
      "The Agreement Dissection", "The Wildebeest Implementation", "The Engagement Reaction", "The Roommate Transmogrification",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Robotická manipulace", "Obohacení košťálovou zeleninou", "Substituce domácím mazlíčkem", "Kyber-sexuální deviace",
      "Feromonový zápach zoufalství", "Alibi z Irské hospody", "Nedostatečnost omluvy", "Jednadvacetisekundové vzrušení",
      "Komplikovanost vztahů", "Hypotéza o cizím parazitovi", "Rekombinace Ligy spravedlnosti", "Využití kalhot do autobusu",
      "Obstrukce v autě lásky", "Genialita uspávače hadů", "Úterý smažených nočků", "Jak je důležité míti Sheldona",
      "Archimedův princip", "Axiom karetního triku", "Útok hackera Zarneckiho", "Kontrolní drb o okrasné zahradě",
      "Anulování Dohody spolubydlících", "Operace pakůň", "Zásnubní reakce", "Výměna spolubydlících",
    ],
    episodeRuntimes: [21, 21, 21, 20, 21, 22, 21, 19, 21, 20, 20, 21, 21, 21, 20, 20, 21, 21, 21, 21, 21, 21, 20, 21],
  },
  "tbbt-s5": {
    id: "tbbt-s5", seriesId: "tbbt", number: 5, label: "Season 5", labelCs: "Řada 5", episodes: 24, year: 2011,
    episodeTitles: [
      "The Skank Reflex Analysis", "The Infestation Hypothesis", "The Pulled Groin Extrapolation", "The Wiggly Finger Catalyst",
      "The Russian Rocket Reaction", "The Rhinitis Revelation", "The Good Guy Fluctuation", "The Isolation Permutation",
      "The Ornithophobia Diffusion", "The Flaming Spittoon Acquisition", "The Speckerman Recurrence", "The Shiny Trinket Maneuver",
      "The Recombination Hypothesis", "The Beta Test Initiation", "The Friendship Contraction", "The Vacation Solution",
      "The Rothman Disintegration", "The Werewolf Transformation", "The Weekend Vortex", "The Transporter Malfunction",
      "The Hawking Excitation", "The Stag Convergence", "The Launch Acceleration", "The Countdown Reflection",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Analýza děvkovského reflexu", "Hypotéza o zamoření škůdci", "Misinterpretace namožených slabin", "Relativita triviálních rozhodnutí",
      "Variace na Schrödingerovu kočku", "Symptomy běžného nachlazení", "Fluktuace dobráctví", "Selekce hlavní družičky",
      "Rozptýlení ornitofobie", "Rozšíření Válečníků z Ka'a", "Speckermanova repríza", "Finta se třpytivou cetkou",
      "Hypotéza rekombinace", "Zasvěcení do beta testování", "Následky hypotetické katastrofy", "Tip na dovolenou",
      "Rothmanova degenerace", "Sheldonova teorie chaosu", "Víkendová vřava", "Porucha transportéru",
      "Hawkingova excitace", "Rozlučkové fiasko", "Akcelerace startu", "Reflexe odpočtu",
    ],
    episodeRuntimes: [21, 20, 20, 20, 21, 21, 20, 21, 21, 21, 20, 21, 21, 20, 20, 21, 21, 21, 20, 21, 19, 21, 21, 20],
  },
  "tbbt-s6": {
    id: "tbbt-s6", seriesId: "tbbt", number: 6, label: "Season 6", labelCs: "Řada 6", episodes: 24, year: 2012,
    episodeTitles: [
      "The Date Night Variable", "The Decoupling Fluctuation", "The Higgs Boson Observation", "The Re-Entry Minimization",
      "The Holographic Excitation", "The Extract Obliteration", "The Habitation Configuration", "The 43 Peculiarity",
      "The Parking Spot Escalation", "The Fish Guts Displacement", "The Santa Simulation", "The Egg Salad Equivalency",
      "The Bakersfield Expedition", "The Cooper/Kripke Inversion", "The Spoiler Alert Segmentation", "The Tangible Affection Proof",
      "The Monster Isolation", "The Contractual Obligation Implementation", "The Closet Reconfiguration", "The Tenure Turbulence",
      "The Closure Alternative", "The Proton Resurgence", "The Love Spell Potential", "The Bon Voyage Reaction",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Variabilita večera ve dvou", "Potenciální možnost rozchodu", "Poznatek o Higgsově bosonu", "Minimalizace dopadu návratu",
      "Holografická stimulace", "Výmaz pasáže", "Párové dilema", "Záhada čísla 43",
      "Konflikt s parkovacím místem", "Technika vykuchání ryby", "Vánoční deziluze", "Metafora o vaječném sendviči",
      "Expedice do Bakersfieldu", "Kripke-Cooperova inverze", "Kritické dopady vyzrazení zápletky", "Nesporný důkaz náklonnosti",
      "Vytěsnění monstra", "Implementace smluvního závazku", "Přeorganizování kumbálu", "Rozepře o definitivu",
      "Alternativa zakončení", "Experimenty s Protonem", "Potenciál kouzla lásky", "Reakce na bon voyage",
    ],
    episodeRuntimes: [21, 21, 19, 21, 21, 21, 21, 21, 20, 21, 21, 21, 21, 20, 21, 21, 19, 20, 20, 19, 20, 21, 21, 20],
  },
  "tbbt-s7": {
    id: "tbbt-s7", seriesId: "tbbt", number: 7, label: "Season 7", labelCs: "Řada 7", episodes: 24, year: 2013,
    episodeTitles: [
      "The Hofstadter Insufficiency", "The Deception Verification", "The Scavenger Vortex", "The Raiders Minimization",
      "The Workplace Proximity", "The Romance Resonance", "The Proton Displacement", "The Itchy Brain Simulation",
      "The Thanksgiving Decoupling", "The Discovery Dissipation", "The Cooper Extraction", "The Hesitation Ramification",
      "The Occupation Recalibration", "The Convention Conundrum", "The Locomotive Manipulation", "The Table Polarization",
      "The Friendship Turbulence", "The Mommy Observation", "The Indecision Amalgamation", "The Relationship Diremption",
      "The Anything Can Happen Recurrence", "The Proton Transmogrification", "The Gorilla Dissolution", "The Status Quo Combustion",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Důsledek absence Hofstadtera", "Verifikace podvodu", "Egoismus lovce pokladů", "Minimalizace Dobyvatelů",
      "Proximita pracoviště", "Ozvěny romance", "Výměna protonů", "Simulace svědění mozku",
      "Anulace na Den díkůvzdání", "Vyvrácení existence objevu", "Cooperova extrakce", "Následek zaváhání",
      "Rekalibrace zaměstnání", "Nejasnost s konferencí", "Manipulace lokomotivou", "Manipulace jídelním stolem",
      "Turbulence přátelství", "Choulostivý moment překvapení", "Rozhodovací martyrium", "Tristní rozpad vztahu",
      "Tradice nepředvídatelných čtvrtků", "Rozjímání s Protonem", "Gorilí exces", "Porušení statu quo",
    ],
    episodeRuntimes: [21, 21, 21, 21, 19, 21, 20, 20, 19, 19, 21, 21, 20, 21, 20, 20, 19, 21, 19, 21, 19, 21, 19, 21],
  },
  "tbbt-s8": {
    id: "tbbt-s8", seriesId: "tbbt", number: 8, label: "Season 8", labelCs: "Řada 8", episodes: 24, year: 2014,
    episodeTitles: [
      "The Locomotion Interruption", "The Junior Professor Solution", "The First Pitch Insufficiency", "The Hook-Up Reverberation",
      "The Focus Attenuation", "The Expedition Approximation", "The Misinterpretation Agitation", "The Prom Equivalency",
      "The Septum Deviation", "The Champagne Reflection", "The Clean Room Infiltration", "The Space Probe Disintegration",
      "The Anxiety Optimization", "The Troll Manifestation", "The Comic Book Store Regeneration", "The Intimacy Acceleration",
      "The Colonization Application", "The Leftover Thermalization", "The Skywalker Incursion", "The Fortification Implementation",
      "The Communication Deterioration", "The Graduation Transmission", "The Maternal Combustion", "The Commitment Determination",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Loupež ve spacím kupé", "Naschvály odborného asistenta", "Nedostatečnost baseballové průpravy", "Fabulace o postelovém úletu",
      "Mučivé metody soustředění", "Simulace důlní expedice", "Mylný výklad obchodní taktiky", "Kompenzace maturitního plesu",
      "Korekce nosní přepážky", "Reflexe na základě šampaňského", "Infiltrace sterilní místnosti", "Dezintegrace vesmírné sondy",
      "Optimalizace úzkosti", "Kritika internetového anonyma", "Renovace obchodu s komiksy", "Akcelerace náklonnosti",
      "Přihláška na kolonizaci", "Křivda kvůli autorství", "Vpád na Skywalkerův ranč", "Realizace bunkru",
      "Rozkol v komunikaci", "Improvizace se slavnostním projevem", "Koncepce mateřské přízně", "Razantní přerod vztahu",
    ],
    episodeRuntimes: [21, 20, 19, 19, 19, 21, 20, 20, 20, 19, 19, 20, 20, 21, 20, 20, 20, 19, 21, 20, 19, 19, 19, 20],
  },
  "tbbt-s9": {
    id: "tbbt-s9", seriesId: "tbbt", number: 9, label: "Season 9", labelCs: "Řada 9", episodes: 24, year: 2015,
    episodeTitles: [
      "The Matrimonial Momentum", "The Separation Oscillation", "The Bachelor Party Corrosion", "The 2003 Approximation",
      "The Perspiration Implementation", "The Helium Insufficiency", "The Spock Resonance", "The Mystery Date Observation",
      "The Platonic Permutation", "The Earworm Reverberation", "The Opening Night Excitation", "The Sales Call Sublimation",
      "The Empathy Optimization", "The Meemaw Materialization", "The Valentino Submergence", "The Positive Negative Reaction",
      "The Celebration Experimentation", "The Application Deterioration", "The Solder Excursion Diversion", "The Big Bear Precipitation",
      "The Viewing Party Combustion", "The Fermentation Bifurcation", "The Line Substitution Solution", "The Convergence Convergence",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Raketový nástup pomanželské krize", "Oscilace kolem rozchodů", "Selhání vědeckých principů", "Aproximace roku 2003",
      "Zvyšování tělesné kondice", "Machinace s heliem", "Dozvuky Spocka", "Šmírování tajemného rande",
      "Vystřídání partnerských rolí", "Kompenzace zhrzenosti", "Očekávání premiérové noci", "Transformace obchodní schůzky",
      "Svérázné projevy empatie", "Přitransportování babči", "Valentýnské extempore", "Negativní reakce na pozitivní test",
      "Experimentování s oslavou", "Rozčarování z patentové smlouvy", "Zmaření plánované pomsty", "Paralely slzavých údolí",
      "Úskalí sendviče na party", "Nástrahy degustace", "Protest proti předbíhání ve frontě", "Scestný záchvat paranoie",
    ],
    episodeRuntimes: [19, 19, 19, 19, 19, 19, 19, 18, 21, 21, 21, 18, 19, 19, 20, 19, 19, 18, 21, 19, 18, 20, 18, 20],
  },
  "tbbt-s10": {
    id: "tbbt-s10", seriesId: "tbbt", number: 10, label: "Season 10", labelCs: "Řada 10", episodes: 24, year: 2016,
    episodeTitles: [
      "The Conjugal Conjecture", "The Military Miniaturization", "The Dependence Transcendence", "The Cohabitation Experimentation",
      "The Hot Tub Contamination", "The Fetal Kick Catalyst", "The Veracity Elasticity", "The Brain Bowl Incubation",
      "The Geology Elevation", "The Property Division Collision", "The Birthday Synchronicity", "The Holiday Summation",
      "The Romance Recalibration", "The Emotion Detection Automation", "The Locomotion Reverberation", "The Allowance Evaporation",
      "The Comic-Con Conundrum", "The Escape Hatch Identification", "The Collaboration Fluctuation", "The Recollection Dissipation",
      "The Separation Agitation", "The Cognition Regeneration", "The Gyroscopic Collapse", "The Long Distance Dissonance",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Sonda do rodinných vazeb", "Miniaturizace po vojensku", "Pseudoproblém se závislostí", "Experimentování se soužitím",
      "Kontaminace vířivky", "Fetální kopnutí", "Aspekty pravdomluvnosti", "Inkubace mozkových buněk",
      "Zneuznaný génius", "Šachování se společným majetkem", "Synchronicita narozenin", "Resumé vánočních svátků",
      "Reorganizace vztahu", "Prototyp emočního detektoru", "Další manipulace lokomotivou", "Sublimace kapesného",
      "Šaráda s Comic-Conem", "Metafora s únikovým východem", "Fluktuace spolupráce", "Bezprecedentní ztráta paměti",
      "Frustrace z odloučení", "Akceptace nezdolatelné výzvy", "Konfiskace z přísně tajných důvodů", "Rizika vztahů na dálku",
    ],
    episodeRuntimes: [22, 19, 20, 20, 20, 18, 21, 19, 19, 20, 20, 21, 19, 19, 20, 18, 19, 20, 18, 19, 20, 20, 19, 19],
  },

  // tbbt-s11/tbbt-s12 (whole) exist only so the slices below have a real
  // season to point sliceOf/episodeOffset at (realEpisodeNumber()/
  // seasonTotalRuntimeMin() in app.js both resolve through SEASONS[the
  // real id]) - same "full record + slice records" shape as Star Wars'
  // own cw-s7/cw-s7-early/cw-s7-finale (see the comment there). Neither
  // whole season is ever referenced directly by ORDERINGS_TBBT's own
  // itemIds - only their four slices below are.
  "tbbt-s11": {
    id: "tbbt-s11",
    seriesId: "tbbt",
    number: 11,
    label: "Season 11", labelCs: "Řada 11",
    episodes: 24,
    year: 2017,
    episodeTitles: [
      "The Proposal Proposal", "The Retraction Reaction", "The Relaxation Integration", "The Explosion Implosion",
      "The Collaboration Contamination", "The Proton Regeneration", "The Geology Methodology", "The Tesla Recoil",
      "The Bitcoin Entanglement", "The Confidence Erosion", "The Celebration Reverberation", "The Matrimonial Metric",
      "The Solo Oscillation", "The Separation Triangulation", "The Novelization Correlation", "The Neonatal Nomenclature",
      "The Athenaeum Allocation", "The Gates Excitation", "The Tenant Disassociation", "The Reclusive Potential",
      "The Comet Polarization", "The Monetary Insufficiency", "The Sibling Realignment", "The Bow Tie Asymmetry",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Akceptace nabídky k sňatku", "Nerozvážné interview", "Starosti s termínem svatby", "Účinné formy sbližování",
      "Manuál k dospělým dětem", "Regenerace Protonů", "Reputace v sázce", "Tesla kontra Edison",
      "Bitcoinová retrospektiva", "Destrukce sebedůvěry", "Extrémně otravná oslava", "Metriky svatebních rolí",
      "Vibrace strun", "Férové odloučení", "Předloha detektivního románu", "Úmorná kampaň",
      "Přiřčení rezervace", "Gatesova excitace", "Disociace nájemníků", "Potenciál izolace",
      "Polarizace komety", "Nedostatek finančních prostředků", "Urovnání vyhrocených emocí", "Asymetrie vázacího motýlka",
    ],
    episodeRuntimes: [21, 21, 20, 21, 19, 21, 20, 19, 19, 21, 20, 20, 21, 19, 21, 19, 20, 20, 21, 21, 20, 19, 20, 22],
  },
  "tbbt-s12": {
    id: "tbbt-s12",
    seriesId: "tbbt",
    number: 12,
    label: "Season 12", labelCs: "Řada 12",
    episodes: 24,
    year: 2018,
    episodeTitles: [
      "The Conjugal Configuration", "The Wedding Gift Wormhole", "The Procreation Calculation", "The Tam Turbulence",
      "The Planetarium Collision", "The Imitation Perturbation", "The Grant Allocation Derivation", "The Consummation Deviation",
      "The Citation Negation", "The VCR Illumination", "The Paintball Scattering", "The Propagation Proposition",
      "The Confirmation Polarization", "The Meteorite Manifestation", "The Donation Oscillation", "The D&D Vortex",
      "The Conference Valuation", "The Laureate Accumulation", "The Inspiration Deprivation", "The Decision Reverberation",
      "The Plagiarism Schism", "The Maternal Conclusion", "The Change Constant", "The Stockholm Syndrome",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Teorie
    // velkého třesku" episode-title table (cross-checked against SerialZone.cz
    // for this season) - real Czech dub titles, not a translation done for
    // this project.
    episodeTitlesCs: [
      "Manželský kompromis", "Mystifikace se svatebním darem", "Kalkulace reprodukce", "Turbulence s Tamem",
      "Planetární kolize", "Odveta za imitaci", "Odklon finančních prostředků", "Kulminace první noci",
      "Frustrace z citace", "VHS reminiscence", "Rozhádaný paintball", "Skandální návrh",
      "Radikální stanovisko", "Porcování meteoritu", "Revokace darování", "Hraní s celebritami",
      "Nástrahy konkurence", "Akumulace laureátů", "Senzorická deprivace", "Definice postačování",
      "Plagiátorské schizma", "Mateřská peripetie", "Proměnlivá konstanta", "Stockholmský syndrom",
    ],
    // Episodes 23/24 (the one-hour series finale) per-episode runtimes are
    // from Wikipedia's own infobox for each episode (30/23) rather than
    // TMDB's season page, which lists them as one merged 42-minute block -
    // this dataset needs a real number PER episode (seasonTotalRuntimeMin()
    // sums by real episode index), and the finale genuinely does have two
    // distinct, separately-reported runtimes despite airing back-to-back.
    episodeRuntimes: [20, 21, 20, 19, 19, 20, 20, 22, 21, 21, 20, 20, 21, 20, 22, 21, 20, 22, 21, 20, 20, 21, 30, 23],
  },

  // The interleave below (see ORDERINGS_TBBT's own comment for the full
  // picture) splits TBBT S11/S12 and Young Sheldon S1/S2 into ten
  // alternating blocks by explicit user-supplied episode ranges - every
  // split here is a plain contiguous run, so episodeOffset (not
  // episodeNumbers) is the right field, exactly like cw-s7-early/-finale.
  "tbbt-s11a": {
    id: "tbbt-s11a",
    seriesId: "tbbt",
    number: 11,
    label: "Season 11", labelCs: "Řada 11",
    episodes: 11,
    year: 2017,
    sliceOf: "tbbt-s11",
    episodeOffset: 0,
    episodeTitles: [
      "The Proposal Proposal", "The Retraction Reaction", "The Relaxation Integration", "The Explosion Implosion",
      "The Collaboration Contamination", "The Proton Regeneration", "The Geology Methodology", "The Tesla Recoil",
      "The Bitcoin Entanglement", "The Confidence Erosion", "The Celebration Reverberation",
    ],
    // episodeTitlesCs is the matching Czech-titled slice of the parent
    // season's own episodeTitlesCs (same real-source verification, see that
    // season's own comment) - kept in sync with episodeTitles above the same
    // way this file's other slices already duplicate the English array.
    episodeTitlesCs: [
      "Akceptace nabídky k sňatku", "Nerozvážné interview", "Starosti s termínem svatby", "Účinné formy sbližování",
      "Manuál k dospělým dětem", "Regenerace Protonů", "Reputace v sázce", "Tesla kontra Edison",
      "Bitcoinová retrospektiva", "Destrukce sebedůvěry", "Extrémně otravná oslava",
    ],
  },
  "tbbt-s11b": {
    id: "tbbt-s11b",
    seriesId: "tbbt",
    number: 11,
    label: "Season 11", labelCs: "Řada 11",
    episodes: 13,
    year: 2018,
    sliceOf: "tbbt-s11",
    episodeOffset: 11,
    episodeTitles: [
      "The Matrimonial Metric", "The Solo Oscillation", "The Separation Triangulation", "The Novelization Correlation",
      "The Neonatal Nomenclature", "The Athenaeum Allocation", "The Gates Excitation", "The Tenant Disassociation",
      "The Reclusive Potential", "The Comet Polarization", "The Monetary Insufficiency", "The Sibling Realignment",
      "The Bow Tie Asymmetry",
    ],
    // episodeTitlesCs is the matching Czech-titled slice of the parent
    // season's own episodeTitlesCs (same real-source verification, see that
    // season's own comment) - kept in sync with episodeTitles above the same
    // way this file's other slices already duplicate the English array.
    episodeTitlesCs: [
      "Metriky svatebních rolí", "Vibrace strun", "Férové odloučení", "Předloha detektivního románu",
      "Úmorná kampaň", "Přiřčení rezervace", "Gatesova excitace", "Disociace nájemníků",
      "Potenciál izolace", "Polarizace komety", "Nedostatek finančních prostředků", "Urovnání vyhrocených emocí",
      "Asymetrie vázacího motýlka",
    ],
  },
  "tbbt-s12a": {
    id: "tbbt-s12a",
    seriesId: "tbbt",
    number: 12,
    label: "Season 12", labelCs: "Řada 12",
    episodes: 10,
    year: 2018,
    sliceOf: "tbbt-s12",
    episodeOffset: 0,
    episodeTitles: [
      "The Conjugal Configuration", "The Wedding Gift Wormhole", "The Procreation Calculation", "The Tam Turbulence",
      "The Planetarium Collision", "The Imitation Perturbation", "The Grant Allocation Derivation", "The Consummation Deviation",
      "The Citation Negation", "The VCR Illumination",
    ],
    // episodeTitlesCs is the matching Czech-titled slice of the parent
    // season's own episodeTitlesCs (same real-source verification, see that
    // season's own comment) - kept in sync with episodeTitles above the same
    // way this file's other slices already duplicate the English array.
    episodeTitlesCs: [
      "Manželský kompromis", "Mystifikace se svatebním darem", "Kalkulace reprodukce", "Turbulence s Tamem",
      "Planetární kolize", "Odveta za imitaci", "Odklon finančních prostředků", "Kulminace první noci",
      "Frustrace z citace", "VHS reminiscence",
    ],
  },
  "tbbt-s12b": {
    id: "tbbt-s12b",
    seriesId: "tbbt",
    number: 12,
    label: "Season 12", labelCs: "Řada 12",
    episodes: 12,
    year: 2019,
    sliceOf: "tbbt-s12",
    episodeOffset: 10,
    episodeTitles: [
      "The Paintball Scattering", "The Propagation Proposition", "The Confirmation Polarization", "The Meteorite Manifestation",
      "The Donation Oscillation", "The D&D Vortex", "The Conference Valuation", "The Laureate Accumulation",
      "The Inspiration Deprivation", "The Decision Reverberation", "The Plagiarism Schism", "The Maternal Conclusion",
    ],
    // episodeTitlesCs is the matching Czech-titled slice of the parent
    // season's own episodeTitlesCs (same real-source verification, see that
    // season's own comment) - kept in sync with episodeTitles above the same
    // way this file's other slices already duplicate the English array.
    episodeTitlesCs: [
      "Rozhádaný paintball", "Skandální návrh", "Radikální stanovisko", "Porcování meteoritu",
      "Revokace darování", "Hraní s celebritami", "Nástrahy konkurence", "Akumulace laureátů",
      "Senzorická deprivace", "Definice postačování", "Plagiátorské schizma", "Mateřská peripetie",
    ],
  },
  "tbbt-s12c": {
    id: "tbbt-s12c",
    seriesId: "tbbt",
    number: 12,
    label: "Season 12", labelCs: "Řada 12",
    episodes: 2,
    year: 2019,
    sliceOf: "tbbt-s12",
    episodeOffset: 22,
    episodeTitles: ["The Change Constant", "The Stockholm Syndrome"],
    // episodeTitlesCs is the matching Czech-titled slice of the parent
    // season's own episodeTitlesCs (same real-source verification, see that
    // season's own comment) - kept in sync with episodeTitles above the same
    // way this file's other slices already duplicate the English array.
    episodeTitlesCs: ["Proměnlivá konstanta", "Stockholmský syndrom"],
  },

  "ys-s1": {
    id: "ys-s1",
    seriesId: "youngsheldon",
    number: 1,
    label: "Season 1", labelCs: "Řada 1",
    episodes: 22,
    year: 2017,
    episodeTitles: [
      "Pilot", "Rockets, Communists, and the Dewey Decimal System", "Poker, Faith, and Eggs",
      "A Therapist, a Comic Book, and a Breakfast Sausage", "A Solar Calculator, a Game Ball, and a Cheerleader's Bosom",
      "A Patch, a Modem, and a Zantac®", "A Brisket, Voodoo, and Cannonball Run",
      "Cape Canaveral, Schrödinger's Cat, and Cyndi Lauper's Hair", "Spock, Kirk, and Testicular Hernia",
      "An Eagle Feather, a String Bean, and an Eskimo", "Demons, Sunday School, and Prime Numbers",
      "A Computer, a Plastic Pony, and a Case of Beer", "A Sneeze, Detention, and Sissy Spacek",
      "Potato Salad, a Broomstick, and Dad's Whiskey", "Dolomite, Apple Slices, and a Mystery Woman",
      "Killer Asteroids, Oklahoma, and a Frizzy Hair Machine", "Jiu-Jitsu, Bubble Wrap, and Yoo-Hoo",
      "A Mother, A Child, and a Blue Man's Backside", "Gluons, Guacamole, and the Color Purple",
      "A Dog, A Squirrel, and a Fish Named Fish", "Summer Sausage, a Pocket Poncho, and Tony Danza",
      "Vanilla Ice Cream, Gentleman Callers, and a Dinette Set",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Malý
    // Sheldon" episode-title table (cross-checked against SerialZone.cz for
    // season 1) - real Czech dub titles, not a translation done for this
    // project.
    episodeTitlesCs: [
      "Pilot", "Rakety, komunisté a Deweyova desetinná soustava",
      "Poker, víra a vajíčka", "Terapeut, komiks a snídaňová klobása",
      "Solární kalkulačka, trofej a poprsí roztleskávačky", "Nášivka, modem a Zantac",
      "Bůček, vúdú a tajný závod", "Mys Canaveral, Shrodingerova kočka a vlasy Cyndi Lauper",
      "Kirk, Spock a tříselná kýla", "Orlí pírko, fazolový lusk a folkový šlágr",
      "Démoni, nedělní škola a prvočísla", "Počítač, umělohmotný poník a bedna piv",
      "Kýchnutí, trest a Sissy Spacek", "Bramborový salát, násada a tátova whiskey",
      "Dolomit, jablíčko a záhadná žena", "Smrtící asteroidy, Oklahoma a zježené vlasy",
      "Jiu-Jitsu, bublinková fólie a čoko mlíko", "Matka, dítě a pozadí modrého ničemy",
      "Gluony, guacamole a fialová", "Pes, veverka a rybička Rybička",
      "Suchá klobása, pláštěnka a Tony Danza", "Vanilková zmrzlina, nápadníci a jídelní sestava",
    ],
    episodeRuntimes: [21, 19, 21, 20, 20, 19, 19, 19, 20, 19, 19, 20, 21, 22, 19, 21, 21, 20, 21, 21, 20, 20],
  },
  "ys-s2": {
    id: "ys-s2",
    seriesId: "youngsheldon",
    number: 2,
    label: "Season 2", labelCs: "Řada 2",
    episodes: 22,
    year: 2018,
    episodeTitles: [
      "A High-Pitched Buzz and Training Wheels", "A Rival Prodigy and Sir Isaac Neutron",
      "A Crisis of Faith and Octopus Aliens", "A Financial Secret and Fish Sauce",
      "A Research Study and Czechoslovakian Wedding Pastries", "Seven Deadly Sins and a Small Carl Sagan",
      "Carbon Dating and a Stuffed Raccoon", "An 8-Bit Princess and a Flat Tire Genius",
      "Family Dynamics and a Red Fiero", "A Stunted Childhood and a Can of Fancy Mixed Nuts",
      "A Race of Superhumans and a Letter to Alf", "A Tummy Ache and a Whale of a Metaphor",
      "A Nuclear Reactor and a Boy Called Lovey", "David, Goliath, and a Yoo-hoo from the Back",
      "A Math Emergency and Perky Palms", "A Loaf of Bread and a Grand Old Flag",
      "Albert Einstein and the Story of Another Mary", "A Perfect Score and a Bunsen Burner Marshmallow",
      "A Political Campaign and a Candy Land Cheater", "A Proposal and a Popsicle Stick Cross",
      "A Broken Heart and a Crock Monster", "A Swedish Science Thing and the Equation for Toast",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Malý
    // Sheldon" episode-title table (cross-checked against SerialZone.cz for
    // season 1) - real Czech dub titles, not a translation done for this
    // project.
    episodeTitlesCs: [
      "Pronikavé bzučení a balanční kolečka", "Geniální protivník a Sir Isaac Neutron",
      "Krize víry a chapadlová rasa", "Finanční tajemství a rybí omáčka",
      "Vědecká studie a československé svatební cukroví", "Sedm smrtelných hříchů a malý Carl Sagan",
      "Uhlíková metoda datování a vycpaný mýval", "Osmibitová princezna a génius na píchlá kola",
      "Rodinná dynamika a Pontiac Fiero", "Zakrnělé dětství a luxusní konzerva oříšků",
      "Rasa superlidí a dopis Alfovi", "Břichobol a pořádný kus metafory",
      "Nukleární reaktor a nic moc přezdívka", "David, Goliáš a čokomlíko zezadu",
      "Matematická naléhavost a vzrostlé palmy", "Bochník chleba a stará dobrá vlajka",
      "Albert Einstein a příběh o jiné Mary", "Stoprocentní skóre a opékání nad kahanem",
      "Politická kampaň a švindlování při stolní hře", "Nabídka k sňatku a kříž z dřívek od nanuků",
      "Zlomené srdce a krokomonstrum", "Švédské vědecké cosi a rovnice s toastem",
    ],
    episodeRuntimes: [20, 19, 20, 20, 18, 19, 19, 20, 21, 19, 20, 18, 20, 19, 20, 18, 21, 18, 20, 21, 21, 19],
  },
  "ys-s1a": {
    id: "ys-s1a",
    seriesId: "youngsheldon",
    number: 1,
    label: "Season 1", labelCs: "Řada 1",
    episodes: 9,
    year: 2017,
    sliceOf: "ys-s1",
    episodeOffset: 0,
    episodeTitles: [
      "Pilot", "Rockets, Communists, and the Dewey Decimal System", "Poker, Faith, and Eggs",
      "A Therapist, a Comic Book, and a Breakfast Sausage", "A Solar Calculator, a Game Ball, and a Cheerleader's Bosom",
      "A Patch, a Modem, and a Zantac®", "A Brisket, Voodoo, and Cannonball Run",
      "Cape Canaveral, Schrödinger's Cat, and Cyndi Lauper's Hair", "Spock, Kirk, and Testicular Hernia",
    ],
    // episodeTitlesCs is the matching Czech-titled slice of the parent
    // season's own episodeTitlesCs (same real-source verification, see that
    // season's own comment) - kept in sync with episodeTitles above the same
    // way this file's other slices already duplicate the English array.
    episodeTitlesCs: [
      "Pilot", "Rakety, komunisté a Deweyova desetinná soustava",
      "Poker, víra a vajíčka", "Terapeut, komiks a snídaňová klobása",
      "Solární kalkulačka, trofej a poprsí roztleskávačky", "Nášivka, modem a Zantac",
      "Bůček, vúdú a tajný závod", "Mys Canaveral, Shrodingerova kočka a vlasy Cyndi Lauper",
      "Kirk, Spock a tříselná kýla",
    ],
  },
  "ys-s1b": {
    id: "ys-s1b",
    seriesId: "youngsheldon",
    number: 1,
    label: "Season 1", labelCs: "Řada 1",
    episodes: 13,
    year: 2018,
    sliceOf: "ys-s1",
    episodeOffset: 9,
    episodeTitles: [
      "An Eagle Feather, a String Bean, and an Eskimo", "Demons, Sunday School, and Prime Numbers",
      "A Computer, a Plastic Pony, and a Case of Beer", "A Sneeze, Detention, and Sissy Spacek",
      "Potato Salad, a Broomstick, and Dad's Whiskey", "Dolomite, Apple Slices, and a Mystery Woman",
      "Killer Asteroids, Oklahoma, and a Frizzy Hair Machine", "Jiu-Jitsu, Bubble Wrap, and Yoo-Hoo",
      "A Mother, A Child, and a Blue Man's Backside", "Gluons, Guacamole, and the Color Purple",
      "A Dog, A Squirrel, and a Fish Named Fish", "Summer Sausage, a Pocket Poncho, and Tony Danza",
      "Vanilla Ice Cream, Gentleman Callers, and a Dinette Set",
    ],
    // episodeTitlesCs is the matching Czech-titled slice of the parent
    // season's own episodeTitlesCs (same real-source verification, see that
    // season's own comment) - kept in sync with episodeTitles above the same
    // way this file's other slices already duplicate the English array.
    episodeTitlesCs: [
      "Orlí pírko, fazolový lusk a folkový šlágr", "Démoni, nedělní škola a prvočísla",
      "Počítač, umělohmotný poník a bedna piv", "Kýchnutí, trest a Sissy Spacek",
      "Bramborový salát, násada a tátova whiskey", "Dolomit, jablíčko a záhadná žena",
      "Smrtící asteroidy, Oklahoma a zježené vlasy", "Jiu-Jitsu, bublinková fólie a čoko mlíko",
      "Matka, dítě a pozadí modrého ničemy", "Gluony, guacamole a fialová",
      "Pes, veverka a rybička Rybička", "Suchá klobása, pláštěnka a Tony Danza",
      "Vanilková zmrzlina, nápadníci a jídelní sestava",
    ],
  },
  "ys-s2a": {
    id: "ys-s2a",
    seriesId: "youngsheldon",
    number: 2,
    label: "Season 2", labelCs: "Řada 2",
    episodes: 10,
    year: 2018,
    sliceOf: "ys-s2",
    episodeOffset: 0,
    episodeTitles: [
      "A High-Pitched Buzz and Training Wheels", "A Rival Prodigy and Sir Isaac Neutron",
      "A Crisis of Faith and Octopus Aliens", "A Financial Secret and Fish Sauce",
      "A Research Study and Czechoslovakian Wedding Pastries", "Seven Deadly Sins and a Small Carl Sagan",
      "Carbon Dating and a Stuffed Raccoon", "An 8-Bit Princess and a Flat Tire Genius",
      "Family Dynamics and a Red Fiero", "A Stunted Childhood and a Can of Fancy Mixed Nuts",
    ],
    // episodeTitlesCs is the matching Czech-titled slice of the parent
    // season's own episodeTitlesCs (same real-source verification, see that
    // season's own comment) - kept in sync with episodeTitles above the same
    // way this file's other slices already duplicate the English array.
    episodeTitlesCs: [
      "Pronikavé bzučení a balanční kolečka", "Geniální protivník a Sir Isaac Neutron",
      "Krize víry a chapadlová rasa", "Finanční tajemství a rybí omáčka",
      "Vědecká studie a československé svatební cukroví", "Sedm smrtelných hříchů a malý Carl Sagan",
      "Uhlíková metoda datování a vycpaný mýval", "Osmibitová princezna a génius na píchlá kola",
      "Rodinná dynamika a Pontiac Fiero", "Zakrnělé dětství a luxusní konzerva oříšků",
    ],
  },
  "ys-s2b": {
    id: "ys-s2b",
    seriesId: "youngsheldon",
    number: 2,
    label: "Season 2", labelCs: "Řada 2",
    episodes: 11,
    year: 2019,
    sliceOf: "ys-s2",
    episodeOffset: 10,
    episodeTitles: [
      "A Race of Superhumans and a Letter to Alf", "A Tummy Ache and a Whale of a Metaphor",
      "A Nuclear Reactor and a Boy Called Lovey", "David, Goliath, and a Yoo-hoo from the Back",
      "A Math Emergency and Perky Palms", "A Loaf of Bread and a Grand Old Flag",
      "Albert Einstein and the Story of Another Mary", "A Perfect Score and a Bunsen Burner Marshmallow",
      "A Political Campaign and a Candy Land Cheater", "A Proposal and a Popsicle Stick Cross",
      "A Broken Heart and a Crock Monster",
    ],
    // episodeTitlesCs is the matching Czech-titled slice of the parent
    // season's own episodeTitlesCs (same real-source verification, see that
    // season's own comment) - kept in sync with episodeTitles above the same
    // way this file's other slices already duplicate the English array.
    episodeTitlesCs: [
      "Rasa superlidí a dopis Alfovi", "Břichobol a pořádný kus metafory",
      "Nukleární reaktor a nic moc přezdívka", "David, Goliáš a čokomlíko zezadu",
      "Matematická naléhavost a vzrostlé palmy", "Bochník chleba a stará dobrá vlajka",
      "Albert Einstein a příběh o jiné Mary", "Stoprocentní skóre a opékání nad kahanem",
      "Politická kampaň a švindlování při stolní hře", "Nabídka k sňatku a kříž z dřívek od nanuků",
      "Zlomené srdce a krokomonstrum",
    ],
  },
  "ys-s2c": {
    id: "ys-s2c",
    seriesId: "youngsheldon",
    number: 2,
    label: "Season 2", labelCs: "Řada 2",
    episodes: 1,
    year: 2019,
    sliceOf: "ys-s2",
    episodeOffset: 21,
    episodeTitles: ["A Swedish Science Thing and the Equation for Toast"],
    // episodeTitlesCs is the matching Czech-titled slice of the parent
    // season's own episodeTitlesCs (same real-source verification, see that
    // season's own comment) - kept in sync with episodeTitles above the same
    // way this file's other slices already duplicate the English array.
    episodeTitlesCs: ["Švédské vědecké cosi a rovnice s toastem"],
  },

  // episodeRuntimes on ys-s3..s7/gm-s1..s2/tbbt-s1..s10 above (added after
  // this franchise's own initial pass, which deliberately left every
  // season with no runtime data at all, same simplification Marvel's own
  // dataset still carries) verified against TMDB's season pages, per
  // CLAUDE.md's own sourcing rule for this field. episodeTitles added in
  // the same pass, from that same TMDB fetch (both fields came off the
  // same season pages).
  "ys-s3": {
    id: "ys-s3", seriesId: "youngsheldon", number: 3, label: "Season 3", labelCs: "Řada 3", episodes: 21, year: 2019,
    episodeTitles: [
      "Quirky Eggheads and Texas Snow Globes", "A Broom Closet and Satan's Monopoly Board",
      "An Entrepreneurialist and a Swat on the Bottom", "Hobbitses, Physicses and a Ball with Zip",
      "A Pineapple and the Bosom of Male Friendship", "A Parasol and a Hell of an Arm",
      "Pongo Pygmaeus and a Culture that Encourages Spitting", "The Sin of Greed and a Chimichanga from Chi-chi's",
      "A Party Invitation, Football Grapes and an Earth Chicken", "Teenager Soup and a Little Ball of Fib",
      "A Live Chicken, a Fried Chicken and Holy Matrimony", "Body Glitter and a Mall Safety Kit",
      "Contracts, Rules and a Little Bit of Pig Brains", "A Slump, a Cross and Roadside Gravel",
      "A Boyfriend's Ex-Wife and a Good Luck Head Rub", "Pasadena",
      "An Academic Crime and a More Romantic Taco Bell", "A Couple Bruised Ribs and a Cereal Box Ghost Detector",
      "A House for Sale and Serious Woman Stuff", "A Baby Tooth and the Egyptian God of Knowledge",
      "A Secret Letter and a Lowly Disc of Processed Meat",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Malý
    // Sheldon" episode-title table (cross-checked against SerialZone.cz for
    // season 1) - real Czech dub titles, not a translation done for this
    // project.
    episodeTitlesCs: [
      "Potrhlí intoušové a texaská sněžítka", "Úklidový kumbál a satanské monopoly",
      "Podnikatelista a naplácaný zadek", "Hobitci, fyzišky a švihnutí míčkem",
      "Ananas a útěcha na mužské hrudi", "Parazol a setsakra trefa",
      "Orangutan bornejský a kultura podněcující pokřikování", "Hřích lakomství a Chimichanga",
      "Pozvání na oslavu, hrozny k fotbalu a pozemský kur", "Polévka mládeže a klubíčko lží",
      "Živá drůbež, mrtvá drůbež a svátost manželská", "Tělový lesk a batoh přežití",
      "Smlouvy, pravidla a ždibec prasečího mozečku", "Smůla, křížek a štěrk u krajnice",
      "Přítelova bývalka a podrbání pro štěstí", "Pasadena",
      "Akademický přečin a romantičtější Taco Bell", "Naražená žebra a detektor duchů z krabice lupínků",
      "Dům na prodej a vážné ženské záležitosti", "Mléčný zub a egyptský bůh vědění",
      "Schovaný dopis a běžné kolečko zpracovaného masa",
    ],
    episodeRuntimes: [19, 19, 19, 19, 20, 18, 20, 21, 20, 19, 20, 18, 20, 18, 18, 20, 20, 20, 20, 19, 20],
  },
  "ys-s4": {
    id: "ys-s4", seriesId: "youngsheldon", number: 4, label: "Season 4", labelCs: "Řada 4", episodes: 18, year: 2020,
    episodeTitles: [
      "Graduation", "A Docent, A Little Lady and a Bouncer Named Dalton", "Training Wheels and an Unleashed Chicken",
      "Bible Camp and a Chariot of Love", "A Musty Crypt and a Stick to Pee On",
      "Freshman Orientation and the Inventor of The Zipper", "A Philosophy Class and Worms That Can Chase You",
      "An Existential Crisis and a Bear That Makes Bubbles", "Crappy Frozen Ice Cream and an Organ Grinder's Monkey",
      "Cowboy Aerobics and 473 Grease-Free Bolts", "A Pager, a Club and a Cranky Bag of Wrinkles",
      "A Box of Treasure and the Meemaw of Science", "The Geezer Bus and a New Model for Education",
      "Mitch's Son and the Unconditional Approval of a Government Agency", "A Virus, Heartbreak and a World of Possibilities",
      "A Second Prodigy and the Hottest Tips for Pouty Lips", "A Black Hole", "The Wild and Woolly World of Nonlinear Dynamics",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Malý
    // Sheldon" episode-title table (cross-checked against SerialZone.cz for
    // season 1) - real Czech dub titles, not a translation done for this
    // project.
    episodeTitlesCs: [
      "Maturita", "Průvodce, mladá slečna a vyhazovač jménem Dalton",
      "Balanční kolečka a odvázané kuře", "Biblický tábor a kočár lásky",
      "Zatuchlá krypta a tyčinka na počurání", "Přípravný kurz a vynálezce zipu",
      "Filozofie a červi, kteří po vás jdou", "Existenciální krize a bublifuk s hlavou médi",
      "Rozbředlá zmrzlina a opička flašinetáře", "Kovbojský aerobik a 473 šroubů od vazelíny",
      "Pager, klub a vrásčitý suchar", "Krabice pokladů a babča vědy",
      "Vozítko pro starochy a nový model vzdělávání", "Posmání a bezvýhradný souhlas vládního institutu",
      "Virus, žal a svět plný možností", "Druhé zázračné dítě a žhavé tipy pro plné rty",
      "Černá díra", "Zdivočelý svět nelineární dynamiky",
    ],
    episodeRuntimes: [19, 18, 19, 18, 19, 19, 18, 18, 19, 18, 19, 19, 18, 19, 18, 18, 18, 18],
  },
  "ys-s5": {
    id: "ys-s5", seriesId: "youngsheldon", number: 5, label: "Season 5", labelCs: "Řada 5", episodes: 22, year: 2021,
    episodeTitles: [
      "One Bad Night and Chaos of Selfish Desires", "Snoopin' Around and the Wonder Twins of Atheism",
      "Potential Energy and Hooch on a Park Bench", "Pish Posh and a Secret Back Room",
      "Stuffed Animals and a Sweet Southern Syzygy", "Money Laundering and a Cascade of Hormones",
      "An Introduction to Engineering and a Glob of Hair Gel", "The Grand Chancellor and a Den of Sin",
      "The Yips and an Oddly Hypnotic Bohemian", "An Expensive Glitch and a Goof-Off Room",
      "A Lock-In, a Weather Girl and a Disgusting Habit", "A Pink Cadillac and a Glorious Tribal Dance",
      "A Lot of Band-Aids and the Cooper Surrender", "A Free Scratcher and Feminine Wiles",
      "A Lobster, an Armadillo and a Way Bigger Number", "A Suitcase Full of Cash and a Yellow Clown Car",
      "A Solo Peanut, a Social Butterfly and the Truth", "Babies, Lies and a Resplendent Cannoli",
      "A God-Fearin' Baptist and a Hot Trophy Husband", "Uncle Sheldon and a Hormonal Firecracker",
      "White Trash, Holy Rollers and Punching People", "Clogged Pore, a Little Spanish and the Future",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Malý
    // Sheldon" episode-title table (cross-checked against SerialZone.cz for
    // season 1) - real Czech dub titles, not a translation done for this
    // project.
    episodeTitlesCs: [
      "Nevyvedený večer a Chaos sobeckých tužeb", "Čmuchání za zády a Obrat k ateismu",
      "Potenciální energie a Kořalka na lavičce v parku", "Láryfáry a Tajná místnost",
      "Plyšová zvířátka a Milá jižanská syzygie", "Praní peněz a Příval hormonů",
      "Úvod do inženýrství a Kapka tužidla", "Velekancléř a Doupě hříchu",
      "Šprajc a Zvláštně hypnotický bohém", "Drahá závada a Sprostí ulejváci",
      "Noc jinde, Rosnička a Odporný zlozvyk", "Růžový Cadillac a Rituální tanec",
      "Spousta náplastí a Cooperova kapitulace", "Stírací los a Ženské nástrahy",
      "Humr, Pásovec a Mnohem větší číslo", "Kufřík plný peněz a Žluté klaunské auto",
      "Sólo burák, Sociální tvor a Pravda", "Děti, Lži a Senzační kremrole",
      "Bohabojný baptista a Sexy výstavní manžel", "Strýček Sheldon a Hormonální bouřlivák",
      "Bílá spodina, Pánbíčkáři a Rozdávání ran", "Ucpaný pór, Trocha španělštiny a Budoucnost",
    ],
    episodeRuntimes: [21, 19, 20, 19, 20, 20, 20, 20, 19, 19, 20, 19, 18, 20, 20, 18, 19, 18, 21, 19, 19, 20],
  },
  "ys-s6": {
    id: "ys-s6", seriesId: "youngsheldon", number: 6, label: "Season 6", labelCs: "Řada 6", episodes: 22, year: 2022,
    episodeTitles: [
      "Four Hundred Cartons of Undeclared Cigarettes and a Niblingo", "Future Worf and the Margarita of the South Pacific",
      "Passion's Harvest and a Sheldocracy", "Blonde Ambition and the Concept of Zero",
      "A Resident Advisor and the Word 'Sketchy'", "An Ugly Car, an Affair and Some Kickass Football",
      "A Tougher Nut and a Note on File", "Legalese and a Whole Hoo-Ha",
      "College Dropouts and the Medford Miracle", "Pancake Sunday and Textbook Flirting",
      "Ruthless, Toothless and a Week of Bed Rest", "A Baby Shower and a Testosterone-Rich Banter",
      "A Frat Party, a Sleepover and the Mother of All Blisters", "A Launch Party and a Whole Human Being",
      "Teen Angst and a Smart-Boy Walk of Shame", "A Stolen Truck and Going on the Lam",
      "A German Folk Song and an Actual Adult", "Little Green Men and a Fella's Marriage Proposal",
      "A New Weather Girl and a Stay-at-Home Coddler", "German for Beginners and a Crazy Old Man with a Bat",
      "A Romantic Getaway and a Germanic Meat-Based Diet", "A Tornado, a 10-Hour Flight and a Darn Fine Ring",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Malý
    // Sheldon" episode-title table (cross-checked against SerialZone.cz for
    // season 1) - real Czech dub titles, not a translation done for this
    // project.
    episodeTitlesCs: [
      "Čtyři sta kartonů neproclených cigaret a Synovnice", "Worf z budoucnosti a Margarita jižního pacifiku",
      "Vášeň na seně a Sheldokracie", "Blonďatá ctižádost a Pojetí nuly",
      "Kolejní poradce a Jižní riviéra", "Ošklivý auto, Nevěra a Pořádnej fotbal",
      "Tvrdší oříšek a Zamluvený komiks", "Právnická hantýrka a Cizí intimní partie",
      "Odchod ze školy a Medfordský zázrak", "Palačinková neděle a Ukázkové flirtování",
      "Sálový počítač, Zábrany a Týden klidu na lůžku", "Předporodní oslava a Testosteronem nabitá debata",
      "Studentský mejdan a Rodičovské chyby a Puchýř jako hrom", "Oslava bez dárků a Celý člověk",
      "Mladistvá úzkost a Ulička hanby", "Ukradené auto a Zdrhání z domova",
      "Německá lidovka a Konečně dospělý", "Malí zelení mužíčci a Nabídka k sňatku",
      "Nová rosnička a Rozmazlování v domácnosti", "Němčina pro začátečníky a Dědek s pálkou",
      "Romantický výlet a Německá masitá strava", "Tornádo, Desetihodinový let a Vážně parádní prstýnek",
    ],
    episodeRuntimes: [20, 20, 20, 18, 19, 20, 18, 21, 21, 18, 21, 19, 19, 21, 20, 19, 19, 18, 20, 19, 20, 20],
  },
  "ys-s7": {
    id: "ys-s7", seriesId: "youngsheldon", number: 7, label: "Season 7", labelCs: "Řada 7", episodes: 14, year: 2024,
    episodeTitles: [
      "A Wiener Schnitzel and Underwear in a Tree", "A Roulette Wheel and a Piano Playing Dog",
      "A Strudel and a Hot American Boy Toy", "Ants on a Log and a Cheating Winker",
      "A Frankenstein's Monster and a Crazy Church Guy", "Baptists, Catholics and an Attempted Drowning",
      "A Proper Wedding and Skeletons in the Closet", "An Ankle Monitor and a Big Plastic Crap House",
      "A Fancy Article and a Scholarship for a Baby", "Community Service and the Key to a Happy Marriage",
      "A Little Snip and Teaching Old Dogs", "A New Home and a Traditional Texas Torture",
      "Funeral (1)", "Memoir (2)",
    ],
    // Verified against Czech Wikipedia's own "Seznam dílů seriálu Malý
    // Sheldon" episode-title table (cross-checked against SerialZone.cz for
    // season 1) - real Czech dub titles, not a translation done for this
    // project.
    episodeTitlesCs: [
      "Půlka řízku a kalhotky na stromě", "Ruleta a pes hrající na klavír",
      "Štrúdl a sexy Amík", "Mravenci na kládě a schvalování podvádění",
      "Frankensteinova zrůda a chlápek s hárem", "Baptisté, katolíci a křest ve dřezu",
      "Patřičná svatba a kostlivci ve skříni", "Nákotník a plastová kadibudka",
      "Moderní fyzika a stipendium pro mimino", "Prospěšné práce a klíč ke spokojenému manželství",
      "Malé šmiknutí a rané akademické úspěchy", "Nový domov a tradiční texaská muka",
      "Pohřeb", "Paměti",
    ],
    episodeRuntimes: [21, 19, 20, 20, 20, 21, 21, 19, 20, 22, 19, 20, 22, 22],
  },

  "gm-s1": {
    id: "gm-s1", seriesId: "georgieandmandy", number: 1, label: "Season 1", labelCs: "Řada 1", episodes: 22, year: 2024,
    episodeTitles: [
      "The 6:10 to Lubbock", "Some New York Nonsense", "Secrets, Lies and a Chunk of Change", "Todd's Mom",
      "Thanksgiving", "A Regular Samaritan", "An Old Mustang", "Diet Crap",
      "A Tire Convention and the Moral High Ground", "A House Divided", "Working for the Enemy", "Typhoid Georgie",
      "McAllister Auto Loves the Ladies", "A Sportsbook and a Breakup", "Goddess of the Music Store", "Baby Fight",
      "Two Idiots on a Dirt Bike", "TV Money", "Snitch v. Deadbeat", "Ladies Love Brunch",
      "Guilt Boots", "Big Decisions",
    ],
    // Verified against HBO Max CZ's own Czech episode listing (real dub
    // titles, not a translation done for this project).
    episodeTitlesCs: [
      "Vlak v 18:10 do Lubbocku", "Nějaký newyorský nesmysl", "Tajemství, lži a pěkná sumička", "Toddova máma",
      "Den díkůvzdání", "Obyčejný samaritán", "Starej Mustang", "Dietní kraviny",
      "Konference a morální převaha", "Rozdvojený dům", "Pracovat pro nepřítele", "Tyfový Georgie",
      "Chlapská záležitost", "Bookmakerka a rozchod", "Bohyně z hudebnin", "Hádka o dítěti",
      "Dva idioti a enduro", "Honorář", "Práskač vs. Šupák", "Den matek",
      "Odpustek", "Zásadní rozhodnutí",
    ],
    episodeRuntimes: [21, 18, 18, 18, 18, 19, 19, 19, 20, 19, 20, 18, 21, 19, 18, 20, 18, 19, 18, 18, 20, 21],
  },
  "gm-s2": {
    id: "gm-s2", seriesId: "georgieandmandy", number: 2, label: "Season 2", labelCs: "Řada 2", episodes: 22, year: 2025,
    episodeTitles: [
      "A Tie Breaker and a Huge Mistake", "Fan Mail and Old-Timey Organ Music", "A Will and a Dead Man's Wife",
      "Dirty Hands and a Barbed-Wire Fence", "A Pregnancy Test and an Old Man's Prostate",
      "Heartbreak and the Refuge of the Downtrodden", "A Bus Bench and Faith Out the Wazoo",
      "Bitin', Spankin' and a Load of Yankee Psychobabble", "Payback and a Partial Shebang",
      "Miami Beach and a Magical Family Christmas", "A New Hobby, a Pervert and a Part-Time Job",
      "The G Word and a Blaspheming Bimbo", "A Big Birthday and Tequila Shots", "Three Angry Women and a Prophylactic",
      "A Stuffed Monkey and an Ex-Girlfriend", "Alpha Males and the Power of Prayer",
      "A Country Club, a Yokel and a New Boss", "A New Scoreboard and a Horse's You-Know-What",
      "A Little Schmoozin' and a Nose for the News", "Splurges and Secrets",
      "Funky Chili and Friends Who Take Their Clothes Off", "A New Beau and Someone Else's Mom's House",
    ],
    // Verified against HBO Max CZ's own Czech episode listing, cross-
    // checked against individual ČSFD.cz episode pages - real dub titles,
    // not a translation done for this project. Episodes 14-16 are left
    // out (loc() falls back to the English title for them) - as of this
    // verification pass, neither HBO Max CZ nor ČSFD had a real Czech
    // title recorded for those three yet (an indexing/localization lag,
    // not evidence the episodes aren't dubbed - S2's other 19 episodes
    // are fully titled).
    episodeTitlesCs: [
      "Rozstřel a obrovská chyba", "Dopisy fanoušků a varhanní hudba", "Závěť a žena nebožtíka",
      "Ušpiněné ruce a ostnatý drát", "Těhotenský test a meteorický roj",
      "Zlomené srdce a pivní ping-pong", "Veřejná lavička a hafo víry",
      "Pokousání, naplácání a přehnutí přes koleno", "Odplata a poloviční cirkus",
      "Miami Beach a kouzelné rodinné Vánoce", "Nové hobby, úchylák a výpomoc",
      "Jméno Boží a prostořeká bloncka", "Velká oslava a panáky tequily", null,
      null, null,
      "Diskriminace a nová šéfová", "Výsledková tabule a nečekaný sponzor",
      "Na kus řeči a čuch na zprávy", "Utrácení a manželské tajnosti",
      "Zkažené chilli a provádění intimností", "Nový nápadník a ventilování vzteku",
    ],
    episodeRuntimes: [19, 18, 19, 21, 19, 18, 20, 19, 19, 18, 18, 18, 20, 18, 19, 20, 19, 19, 19, 19, 19, 20],
  },  // Season 3 - airing on CBS since Oct 8, 2026 (mid-season break after
  // Dec 10, back Jan 14, 2027). Only the 9 episodes that have actually
  // aired are listed (English titles per Wikipedia's episode table); no
  // Czech titles or TMDB runtimes yet, same "mid-season" state stuart-s1
  // was added in. Raise `episodes` and extend the arrays as more air.
  //   In-universe year not stated anywhere verifiable, so the
  // Chronological card keeps its sourced "1994–1995" band.
  "gm-s3": {
    id: "gm-s3", seriesId: "georgieandmandy", number: 3, label: "Season 3", labelCs: "Řada 3", episodes: 9, year: 2026,
    episodeTitles: [
      "Feminine Wiles and Some Tire Thing in Lubbock", "A Serious Journalist and Your Brain on Drugs",
      "A Germ Factory and a Good Mother", "The Devil's Interval and a British Stripper",
      "A Snotty Attitude and a Party on a School Night", "A Ten-Year Reunion and an Outta-the-Box Thinker",
      "A Party Sub and a Six-Legged Fan", "A New Organist and an Apartment with a Pool",
      "A Community Center and the Sexiest Kind of Tub",
    ],
  },


  // 10 episodes, confirmed as the season's full order (episodes 9-10
  // scheduled Sept 17/24, 2026 - still ahead of "today" as this was
  // written, but a real, announced, already-titled order, not a guess at
  // where the season will end up). Titles verified against TVmaze/
  // epguides (Wikipedia's own article didn't carry a per-episode table
  // yet at the time this was added). Season 2 was renewed in August 2026
  // but has no announced premiere date or episode order yet, so it isn't
  // in this dataset - same "only add what's real and dated" rule as
  // everywhere else in this file.
  "stuart-s1": {
    id: "stuart-s1",
    seriesId: "stuart",
    number: 1,
    label: "Season 1", labelCs: "Řada 1",
    episodes: 10,
    year: 2026,
    episodeTitles: [
      "Spoiler: Gary Dies",
      "Spoiler: Zack's in This One",
      "Spoiler: Bert Is Magic",
      "Spoiler: Stuart Makes a Wallet",
      "Spoiler: Bert Gets Married",
      "Spoiler: Corn Is Delicious",
      "Spoiler: Dexys Midnight Runners Get a Royalty Payment",
      "Spoiler: We're as Confused as You Are",
      "Spoiler: We Couldn't Get Green Lantern",
      "Spoiler: Filmed Before a Live Studio Audience",
    ],
    // Verified against Czech Wikipedia's own episode table for "Jak
    // Stuart nezachránil vesmír" (cs.wikipedia.org) - real HBO dub
    // titles, not a translation done for this project.
    episodeTitlesCs: [
      "Spoiler: Gary umře",
      "Spoiler: Je v tom Zack",
      "Spoiler: Bert kouzlí",
      "Spoiler: Stuart vyrobí peněženku",
      "Spoiler: Bert se žení",
      "Spoiler: Kukuřice chutná skvěle",
      "Spoiler: Dexys Midnight Runner obdrží tantiémy",
      "Spoiler: Jsme taky tak zmatení",
      "Spoiler: Green Lantern neměl čas",
      "Spoiler: Natáčeno před živým publikem",
    ],
    // No episodeRuntimes here, unlike every other full season in this
    // file (added in the same pass that added theirs) - TMDB has real
    // per-episode runtimes for E1-8 (already aired as of "today", Sept 16,
    // 2026) but not for E9/E10 (airing Sept 17/24, still ahead of today),
    // and seasonTotalRuntimeMin() needs a real number for every episode
    // the array claims to cover - a partial array would either throw off
    // realEpisodeNumber() indexing or silently sum to NaN once it hit an
    // unset slot (see Gotcha #8's own "silent NaN" failure mode). Same
    // "can't verify a season before it's finished airing" case CLAUDE.md
    // already documents for Maul - Shadow Lord - fill this in once E9/E10
    // have real runtimes to look up.
  },
};

const ORDERINGS_TBBT = [
  {
    id: "recommended",
    label: "Recommended",
    labelCs: "Doporučené",
    description: "My recommended order, which roughly follows release dates and seamlessly connects all the crossovers and twists.",
    descriptionCs: "Moje doporučené pořadí, které zhruba sleduje data vydání a plynule propojuje všechny crossovery a zvraty.",
    eras: [
      {
        // ONE flat era, same "no title bar needed for a single-era mode"
        // trick Star Wars' own Release Order and Marvel's own
        // Chronological both use (see either one's comment) for a flat
        // era with no natural named eras of its own - overridden here by
        // explicit user request for an actual title ("THE BIG BANG THEORY
        // UNIVERSE" - text-transform: uppercase on .era-block__title, css,
        // renders the caps, so the value below stays plain title case like
        // every other era label in this file).
        //   `.era-block__label` (css) is always centered on its OWN
        // era-block's full width (left: 50%), same as every other era
        // title in this app - Release Order's/Marvel Chronological's own
        // `label: ""` exists specifically to dodge that on a track long
        // enough that the centered title would land far outside the
        // initial viewport (9000px+ there). This era is much shorter
        // (12 cards) but still long enough that the title is NOT visible
        // at the initial scroll position (scrollLeft 0) at normal viewport
        // widths - confirmed with a Playwright screenshot: only its very
        // first/last couple of letters peek in at either edge from the
        // start or end of the scroll range. It IS fully, cleanly visible
        // once scrolled to roughly the timeline's own horizontal midpoint
        // (confirmed with another screenshot there) - accepted as-is, on
        // explicit user request for this exact title on the main
        // timeline, not something to "fix" by reverting to label: "".
        id: "all",
        label: "The Big Bang Theory Universe",
        labelCs: "Vesmír Teorie velkého třesku",
        // TBBT S1-10 sort by plain release year, same as everything else
        // here. groupEraItems() (app.js) merges any run of consecutive
        // same-seriesId seasons regardless of whether a season is whole or
        // a slice - the exact same rule that merges Star Wars' own
        // cw-s1..cw-s6 PLUS cw-s7-early into one poster (see that
        // comment) - so tbbt-s10 flows straight into tbbt-s11a (below)
        // with nothing breaking the chain, merging THAT into the same
        // 11-season card too. A merged card this size is new territory for
        // this app (Star Wars' own largest merge, Clone Wars, tops out at
        // 7), but widenSeriesCard() already lays a season list out in
        // extra COLUMNS once it passes MAX_VISIBLE_SEASON_ROWS, with no
        // hardcoded ceiling on how many - see its own comment in app.js -
        // so this needed no code changes.
        //   TBBT S11/S12 and Young Sheldon S1/S2 do NOT simply follow each
        // other by release year the way every other pair of seasons here
        // does - despite the two shows having literally co-aired on the
        // same Thursday nights (verified against Wikipedia's own episode
        // air-date tables: several episodes of each landed on the exact
        // same date), a strict date sort would interleave them almost
        // week-by-week, which is NOT the order requested. Instead, by
        // explicit user request, the two seasons of each show are split
        // into ten alternating blocks (see the tbbt-s11a/-s11b/-s12a/-s12b/
        // -s12c and ys-s1a/-s1b/-s2a/-s2b/-s2c slices above for the exact
        // episode ranges) and placed in this fixed sequence - a deliberate
        // positioning override, same category of exception as Marvel's own
        // xmendofp "rewrite" cluster or its Netflix Defenders Saga corner
        // (see either one's own comment in this file): the underlying
        // reason differs (there: preserving a rewritten timeline / grouping
        // thematically-linked shows; here: keeping the two shows' own
        // "current point in the story" roughly synced rather than either
        // one running ahead of the other) but the shape - a hand-picked
        // sequence overriding the axis's own general sort rule - is the
        // same.
        //   Two more same-seriesId mergers happen at the tail ends of this
        // interleave, same "nothing interrupts the chain" rule as the
        // tbbt-s10/tbbt-s11a merge above: ys-s2c (block 10, Young Sheldon's
        // last single episode of the interleave) flows straight into
        // ys-s3..ys-s7 (the rest of the show, once it's done co-airing
        // with TBBT) as ONE card, and gm-s1/gm-s2 merge into their own
        // card same as any other two-season show here. stuart-s1 (Stuart
        // Fails to Save the Universe, 2026) closes out the sequence as its
        // own card - different seriesId from gm-s2 right before it, so no
        // merge there. Post-merge this era renders exactly 12 cards, not
        // the 14 raw entries in itemIds above minus the merges within
        // tbbt-s1..s10/ys-s3..s7/gm-s1..s2 alone would suggest - counted by
        // hand (and confirmed with a Playwright pass counting real
        // rendered `.card`/`.year-band` elements, see CLAUDE.md's Gotcha
        // #11 for why "count the raw itemIds" alone is exactly the wrong
        // way to derive this number) before writing yearBands below, so
        // its spans (nine entries, three of them span: 2 - see their own
        // comment below) still add up to 12, matching what actually
        // renders, not a guess from the list above.
        itemIds: [
          "tbbt-s1", "tbbt-s2", "tbbt-s3", "tbbt-s4", "tbbt-s5", "tbbt-s6", "tbbt-s7", "tbbt-s8", "tbbt-s9", "tbbt-s10",
          "tbbt-s11a", "ys-s1a", "tbbt-s11b", "ys-s1b",
          "tbbt-s12a", "ys-s2a", "tbbt-s12b", "ys-s2b", "tbbt-s12c", "ys-s2c",
          "ys-s3", "ys-s4", "ys-s5", "ys-s6", "ys-s7",
          "gm-s1", "gm-s2", "gm-s3",
          "stuart-s1",
        ],
        // Each label is the real release-date range the CARD(s) it sits
        // over actually cover (sourced from Wikipedia's own episode
        // air-date tables, not invented). Where two ADJACENT cards happen
        // to share the exact same label text (the TBBT/Young Sheldon
        // interleave's own three "same quarter, different show" pairs),
        // this is now ONE band with span: 2 - the label prints once and
        // its reach-indicator line (.year-band__span) stretches across
        // both cards, same real multi-card span mechanism Marvel's own
        // yearBands already use (e.g. the "Spring 2010" band spanning
        // ironman2+hulk) - on explicit user request, replacing an earlier
        // pass that gave each of these its own one-off span:1 band with
        // duplicate text (the right call ONLY for two bands that happen to
        // read the same but are conceptually distinct, e.g. two different
        // otherEarth titles - Gotcha #11/#12's "don't merge by text alone"
        // warning - not for genuinely one shared dating printed twice).
        // labelCs on each entry below backs loc() in drawYearBands() (see
        // render() in app.js) - only the season-name WORDS need
        // translating ("Fall"/"Winter"/"Spring"/"May" -> "podzim"/
        // "zima"/"jaro"/"květen"), so a band whose label is already just
        // digits ("2024–2026", "2026") has no labelCs at all - loc()
        // already falls back to the plain label in that case, same as any
        // other missing *Cs field in this file, so there's nothing to gain
        // from adding an identical labelCs just to have one everywhere.
        yearBands: [
          // tbbt-s1..s10 + tbbt-s11a merged (see the itemIds comment
          // above) - "Fall 2017" is this card's own LATER end (tbbt-s11a
          // covers TBBT S11's first 11 episodes, Sep-Dec 2017), not its
          // 2007 start alone, so the label spells out the full real range
          // this one card actually covers rather than just its start year.
          { label: "2007 – Fall 2017", labelCs: "2007 – podzim 2017", span: 1 },
          { label: "Fall 2017", labelCs: "podzim 2017", span: 1 },
          // tbbt-s11b + ys-s1b (blocks 3+4) - both real Jan-May 2018
          { label: "Winter–Spring 2018", labelCs: "zima–jaro 2018", span: 2 },
          // tbbt-s12a + ys-s2a (blocks 5+6) - both real Sep-Dec 2018
          { label: "Fall 2018", labelCs: "podzim 2018", span: 2 },
          // tbbt-s12b + ys-s2b (blocks 7+8) - both real Jan-May 2019
          { label: "Winter–Spring 2019", labelCs: "zima–jaro 2019", span: 2 },
          { label: "May 2019", labelCs: "květen 2019", span: 1 },
          // ys-s2c + ys-s3..s7 merged
          { label: "May 2019 – 2024", labelCs: "květen 2019 – 2024", span: 1 },
          // gm-s1 + gm-s2 merged
          { label: "2024–2026", span: 1 },
          { label: "2026", span: 1 },
        ],
      },
    ],
  },
  // Chronological (user request: "Vytvoř pro TBBT universe nové řazení
  // 'Chronological' a drž běžné principy pro chronologické řazení děje
  // jako v ostatních universech" - keep the same principles every other
  // franchise's own Chronological ordering already follows) - added
  // SECOND, after Recommended, which stays index 0/the default (switching
  // TO this franchise, or to any other, always resets to ORDERINGS[0] -
  // see switchFranchise()). Unlike Recommended's own release-date-driven
  // interleave (co-airing TBBT/Young Sheldon episode blocks in step), this
  // sorts by real IN-UNIVERSE story time - Young Sheldon (a childhood
  // prequel) and Georgie & Mandy's First Marriage (picking up right after
  // it) both take place DECADES before The Big Bang Theory itself, despite
  // airing decades later in the real world, the same "in-universe order
  // genuinely diverges from release order" shape that already justifies
  // Star Wars'/LOTR's own two-ordering pairs - TBBT just needed a second
  // one added later, once this franchise grew prequel content of its own.
  //   Real in-universe years below are sourced, not invented: Young
  // Sheldon's own pilot is explicitly dated on-screen ("Nobody I knew in
  // East Texas in 1989...") to Fall 1989, and its series finale (Season 7,
  // 2024) closes out the story in 1993-1994 (George Sr.'s death, long
  // established in the original Big Bang Theory as happening when Sheldon
  // was 14); Georgie & Mandy's First Marriage begins explicitly "a few
  // months" after that finale, its own Season 1 covering 1994-1995 (widely
  // reported at release, e.g. by Collider/ScreenRant's own "where does
  // this fit in the timeline" pieces). The Big Bang Theory itself and
  // Stuart Fails to Save the Universe have no in-universe date distinct
  // from their own real-world setting (contemporary sitcoms, not period
  // pieces) - TBBT's 2007-2019 span is simply its real release years, and
  // Stuart (2026-) is confirmed to take place AFTER The Big Bang Theory's
  // own finale, with no other specific year given, so it's placed at its
  // own plain real year too, same "no confirmed distinct date, don't
  // invent one" rule this file applies everywhere else (e.g. Star Wars'
  // own contemporary-set otherEarth-free content).
  {
    id: "chronological",
    label: "Chronological",
    labelCs: "Chronologicky",
    description: "Ideal if you're already familiar with the franchise and want to experience every event in exact chronological sequence.",
    descriptionCs: "Ideální, pokud už znáte tento vesmír a chcete zažít každou událost v přesném chronologickém pořadí.",
    eras: [
      {
        // ONE flat era, same title as Recommended's own single era
        // (explicit user request: "Nech tu jednu velkou osu 'VESMÍR
        // TEORIE VELKÉHO TŘESKU' jako v recommended pořadí, nerozděluj
        // osu" - keep one single axis, don't split it) - an earlier pass
        // here split this into two named eras ("Before the Big Bang" /
        // "The Big Bang Theory Universe") at the real ~13-year in-universe
        // jump between Georgie & Mandy and TBBT, mirroring LOTR's own
        // Second Age -> Third Age boundary; the user preferred this
        // franchise keep its one-continuous-axis look instead, matching
        // Recommended. Both real in-universe jumps (Georgie & Mandy 1995
        // -> TBBT 2007, ~13 years; TBBT 2019 -> Stuart 2026, ~7 years) are
        // still flagged, just via `cardGapBefore` (per-card, same
        // mechanism ORDERINGS_MARVEL's own flat Chronological era and
        // LOTR's Third Age use for a jump that doesn't get a whole new
        // named era) instead of an era-level `gapBefore`.
        id: "all",
        label: "The Big Bang Theory Universe",
        labelCs: "Vesmír Teorie velkého třesku",
        // ys-s1..ys-s7 merge into ONE card (same seriesId, consecutive),
        // then gm-s1/gm-s2 merge into a second card, tbbt-s1..s12 merge
        // into a third, stuart-s1 stays its own fourth card - four cards
        // total, same as the two-era version, just under one shared title
        // bar instead of two.
        cardGapBefore: ["tbbt-s1", "stuart-s1"],
        itemIds: [
          "ys-s1", "ys-s2", "ys-s3", "ys-s4", "ys-s5", "ys-s6", "ys-s7",
          "gm-s1", "gm-s2", "gm-s3",
          "tbbt-s1", "tbbt-s2", "tbbt-s3", "tbbt-s4", "tbbt-s5", "tbbt-s6", "tbbt-s7", "tbbt-s8", "tbbt-s9", "tbbt-s10",
          "tbbt-s11", "tbbt-s12",
          "stuart-s1",
        ],
        // Real in-universe years, sourced not invented - see this
        // ordering's own top comment above for the sourcing (Young
        // Sheldon's on-screen 1989 pilot date/1993-1994 finale, Georgie &
        // Mandy's own 1994-1995 Season 1, TBBT/Stuart's real release years
        // standing in for their own in-universe dates).
        yearBands: [
          { label: "1989–1994", span: 1 },
          { label: "1994–1995", span: 1 },
          { label: "2007–2019", span: 1 },
          { label: "2026", span: 1 },
        ],
      },
    ],
  },
];

// -----------------------------------------------------------------------
// The Lord of the Rings - fourth franchise. Simple in the same spirit as
// TBBT (no otherEarth content, no story lines, no Doomsday-style
// watchlist, no Core MCU-style exclusion list - FRANCHISE_DATA.lotr sets
// all three to empty/[] below), but unlike TBBT it DOES get the usual
// Chronological/Release Order pair (user request: "vytvoř dva způsoby
// řazení jako je obvyklé u ostatních universů") rather than a single
// flat "Recommended" ordering - three real films (the trilogy) plus a
// prequel trilogy plus a prequel TV series genuinely differ in
// in-universe order vs. real release order, the same shape Star Wars'
// own two orderings exist to capture, unlike TBBT's four shows which
// were always going to be watched in something close to release order
// anyway.
//   Seven films (the LOTR trilogy + The Hobbit trilogy + the standalone
// prequel The War of the Rohirrim) plus one TV show (The Rings of Power,
// TWO seasons only - a stricter standard than TBBT's own Stuart Fails to
// Save the Universe (which does include real, dated, still-unaired
// episodes): Season 3 has a confirmed Nov 11, 2026 premiere/episode count
// but was deliberately left out on explicit user request ("ještě
// nevznikla" - it doesn't exist yet), so don't re-add it just because a
// date exists - wait until it's actually aired). Movie runtimes are real
// theatrical (not extended-edition) minutes, verified via Wikipedia -
// extended-edition runtimes are ALSO real and sourced (see
// extendedRuntimeMin's own comment below), just not shown by default; The
// Rings of Power's own episodeTitles/episodeRuntimes were verified
// against TMDB's season pages, same sourcing standard as every other
// curated show in this file.
const MOVIES_LOTR = {
  // titleCs throughout this franchise (movies below, SERIES_LOTR/
  // SEASONS_LOTR/ORDERINGS_LOTR further down) is the REAL official Czech
  // theatrical/streaming release title - verified against ČSFD.cz/Czech
  // Wikipedia/Prime Video CZ, same "verify, don't invent" standard
  // SERIES_TBBT's own comment documents - added on explicit user request
  // to extend the language switch "analogicky" (analogously) to this
  // franchise after TBBT's own pass. Two things NOT to "fix": the
  // trilogy's own genitive forms differ on purpose ("Společenstvo
  // Prstenu" - singular - in the first film's own subtitle vs. "Pán
  // prstenů"/"Dvě věže"/"Návrat krále" - the franchise name itself and
  // the other two subtitles use the plural "prstenů" - this is exactly
  // how ČSFD lists it, not a typo); and the Hobbit trilogy's Czech
  // distribution title drops one "b" ("Hobit", not "Hobbit"), also
  // confirmed against ČSFD rather than assumed. The Third Age's own
  // yearBands entries (ORDERINGS_LOTR further down) keep their English
  // "TA" abbreviation even under Czech - research turned up real Czech
  // terms for the ages themselves ("Druhý věk"/"Třetí věk") but no
  // established Czech abbreviation analogous to "SA"/"TA" (checked
  // several Czech Tolkien fan sites and Czech Wikipedia's own "Třetí věk"
  // article, which always spells the age out in full rather than
  // abbreviating it) - inventing one here would violate this file's own
  // sourcing standard, so those bands are left without a labelCs and
  // simply fall back to the English form, same as any other untranslated
  // value.
  // badge: "LOTR" (uniform text across all three, like Marvel's own
  // "Avengers"/TBBT's own "TBBT" - NOT a per-movie "Part I"/"II"/"III"
  // the way Star Wars' Episode badges differ per film - user-requested
  // this exact text) marks these three as this franchise's own flagship/
  // highlighted titles - see isBadgeTier in app.js. The Hobbit trilogy
  // and The War of the Rohirrim below deliberately do NOT get one, same
  // "prequel content stays at the normal movie tier" shape as Star Wars'
  // own prequels-vs-original-nine distinction (only the numbered
  // Skywalker saga gets badge tier there, not every Star Wars film
  // either).
  //   extendedRuntimeMin (LOTR trilogy + Hobbit trilogy only - The War of
  // the Rohirrim has no extended cut) backs the "Extended versions"
  // header toggle (see buildExtendedVersionsToggle() in app.js) - real
  // extended-edition runtimes, verified via Wikipedia same as the
  // theatrical runtimeMin figures. movieDisplayRuntimeMin() (app.js) is
  // the one place that picks between the two based on state.
  // extendedVersions, so every place a card's runtime is read (the card
  // itself, both progress-bar totals) stays in sync automatically.
  lotr1: {
    id: "lotr1",
    title: "The Lord of the Rings: The Fellowship of the Ring",
    titleCs: "Pán prstenů: Společenstvo Prstenu",
    badge: "LOTR",
    year: 2001,
    runtimeMin: 178,
    extendedRuntimeMin: 228,
    type: "film",
  },
  lotr2: {
    id: "lotr2",
    title: "The Lord of the Rings: The Two Towers",
    titleCs: "Pán prstenů: Dvě věže",
    badge: "LOTR",
    year: 2002,
    runtimeMin: 179,
    extendedRuntimeMin: 235,
    type: "film",
  },
  lotr3: {
    id: "lotr3",
    title: "The Lord of the Rings: The Return of the King",
    titleCs: "Pán prstenů: Návrat krále",
    badge: "LOTR",
    year: 2003,
    runtimeMin: 201,
    extendedRuntimeMin: 263,
    type: "film",
  },
  hobbit1: {
    id: "hobbit1",
    title: "The Hobbit: An Unexpected Journey",
    titleCs: "Hobit: Neočekávaná cesta",
    year: 2012,
    runtimeMin: 169,
    extendedRuntimeMin: 182,
    type: "film",
  },
  hobbit2: {
    id: "hobbit2",
    title: "The Hobbit: The Desolation of Smaug",
    titleCs: "Hobit: Šmakova dračí poušť",
    year: 2013,
    runtimeMin: 161,
    extendedRuntimeMin: 186,
    type: "film",
  },
  hobbit3: {
    id: "hobbit3",
    title: "The Hobbit: The Battle of the Five Armies",
    titleCs: "Hobit: Bitva pěti armád",
    year: 2014,
    runtimeMin: 144,
    extendedRuntimeMin: 157,
    type: "film",
  },
  // Animated (Kenji Kamiyama, Warner Bros/New Line), unlike every other
  // title in this franchise - animated: true same convention as Star
  // Wars'/Marvel's own animated flags. Set TA 2758-2759 per Tolkien's own
  // Appendix A (Helm Hammerhand's death and the Battle of the Hornburg
  // during the Long Winter) - the film's own marketing instead describes
  // it as "183 years before" the trilogy, which would land closer to TA
  // 2836; book-sourced Appendix A dating wins here, same preference this
  // file gives sourced dates over marketing copy everywhere else (e.g.
  // xmendofp's own dating discussion in the Marvel section above).
  warofrohirrim: {
    id: "warofrohirrim",
    title: "The Lord of the Rings: The War of the Rohirrim",
    titleCs: "Pán prstenů: Válka Rohirů",
    year: 2024,
    runtimeMin: 134,
    animated: true,
    type: "film",
  },
  // Upcoming - Warner Bros' Dec 17, 2027 theatrical date (Andy Serkis
  // directing and returning as Gollum). Set between The Hobbit and The
  // Fellowship: Gandalf and Aragorn's hunt runs TA 3009-3017 in Tolkien's
  // own Tale of Years. No verified Czech distribution title yet (falls
  // back to English) and no runtime (null) until release.
  huntforgollum: {
    id: "huntforgollum",
    title: "The Lord of the Rings: The Hunt for Gollum",
    year: 2027,
    releaseDate: "2027-12-17",
    runtimeMin: null,
    type: "film",
  },
};

const SERIES_LOTR = {
  ringsofpower: { id: "ringsofpower", title: "The Lord of the Rings: The Rings of Power", titleCs: "Pán prstenů: Prsteny moci" },
};

// year = the season's real premiere year (drives Release Order's own
// sort, same convention every other franchise's SEASONS_* uses).
const SEASONS_LOTR = {
  "rop-s1": {
    id: "rop-s1",
    seriesId: "ringsofpower",
    number: 1,
    label: "Season 1", labelCs: "Řada 1",
    episodes: 8,
    year: 2022,
    episodeTitles: [
      "A Shadow of the Past", "Adrift", "Adar", "The Great Wave",
      "Partings", "Udûn", "The Eye", "Alloyed",
    ],
    // Verified against ČSFD.cz's own per-episode pages (cross-checked
    // against Czech Wikipedia and serialzone.cz) - real Prime Video CZ
    // dub/subtitle titles, not a translation done for this project.
    episodeTitlesCs: [
      "Stín minulosti", "Na moři", "Adar", "Velká vlna",
      "Odchody", "Udûn", "Oko", "Slitina",
    ],
    episodeRuntimes: [66, 68, 70, 72, 73, 70, 73, 73],
  },
  "rop-s2": {
    id: "rop-s2",
    seriesId: "ringsofpower",
    number: 2,
    label: "Season 2", labelCs: "Řada 2",
    episodes: 8,
    year: 2024,
    episodeTitles: [
      "Elven Kings Under the Sky", "Where the Stars Are Strange", "The Eagle and the Sceptre", "Eldest",
      "Halls of Stone", "Where Is He?", "Doomed to Die", "Shadow and Flame",
    ],
    // Verified individually against ČSFD.cz's own per-episode pages (each
    // one matches its real S02E0x code) - real Prime Video CZ dub/
    // subtitle titles, not a translation done for this project.
    episodeTitlesCs: [
      "Králové elfů pod nebem", "Kde jsou hvězdy podivné", "Orel a žezlo", "Nejstarší",
      "Síně z kamene", "Kde je?", "Odsouzeni k smrti", "Stín a plamen",
    ],
    episodeRuntimes: [77, 63, 67, 66, 62, 64, 73, 74],
  },
  // Season 3 - added on explicit user request ("Přidej 3. sérii Prstenů
  // moci") on Nov 14, 2026, three days after it started airing. It had
  // earlier been kept OUT of this dataset on the user's own request
  // ("ještě nevznikla") while it only had an announced date; now that it's
  // actually streaming, that objection no longer applies.
  //   Prime Video releases it in three batches: E1-4 on Nov 11, E5-6 on
  // Nov 18, E7-8 on Nov 25, 2026 (Forbes/Yahoo/GameRant schedules agree).
  // Only E1-4 have confirmed titles so far - English per Forbes/Yahoo
  // (citing Prime Video's own listing; a GameRant list with different
  // titles conflicts with everything else and was ignored), Czech per
  // Prime Video CZ's own season page. E5-8 were added in follow-up passes
  // once they aired (E5-6 Nov 18, E7-8 Nov 24/25): English per TMDB's
  // season page, Czech per Kinobox (E5-6, "Paní Lórienu"/"Z Valinoru")
  // and ČSFD's own episode pages (E7-8, "Orodruina"/"Sudba lidí").
  //   episodeRuntimes are TMDB's per-episode numbers, added once the whole
  // season had aired (seasonTotalRuntimeMin() needs every episode). Note
  // E3/E4 read 59/58 there, a minute longer than the BBFC figures quoted
  // before release - TMDB wins, same source as every other curated show.
  "rop-s3": {
    id: "rop-s3",
    seriesId: "ringsofpower",
    number: 3,
    label: "Season 3", labelCs: "Řada 3",
    episodes: 8,
    year: 2026,
    episodeTitles: [
      "Marnûkh", "The Gift of Men", "The Secret Fire", "Gundabad",
      "The Lady of Lórien", "From Valinor", "Orodruin", "The Doom of Men",
    ],
    episodeTitlesCs: [
      "Marnûkh", "Dar lidí", "Tajný Oheň", "Gundabad",
      "Paní Lórienu", "Z Valinoru", "Orodruina", "Sudba lidí",
    ],
    episodeRuntimes: [74, 69, 59, 58, 55, 65, 68, 71],
  },
};

const ORDERINGS_LOTR = [
  {
    id: "chronological",
    label: "Chronological",
    labelCs: "Chronologicky",
    description: "Ideal if you're already familiar with the Middle-Earth and want to experience every event in exact chronological sequence.",
    descriptionCs: "Ideální, pokud už znáte Středozem a chcete zažít každou událost v přesném chronologickém pořadí.",
    eras: [
      {
        id: "second-age",
        label: "The Second Age",
        labelCs: "Druhý věk",
        // rop-s1/s2 share one seriesId and sit consecutively, so
        // groupEraItems() (app.js) merges them into ONE card, same as
        // Loki's own two seasons under Marvel's Chronological - a single
        // "Second Age" band is enough for the whole merged card, not one
        // per season - rop-s3 joins the same merged card too, still one
        // band. (Season 3 was added later than S1/S2 - see SEASONS_LOTR's
        // own comment.)
        //   No specific Second Age year is given - Amazon's own show
        // deliberately compresses/rearranges the book's several-thousand-
        // year Second Age timeline for drama, and there's no single
        // official year for "when Season 1 happens" the way there is a
        // real Third Age year for the Hobbit/LOTR films below - stating
        // one here would be presenting a fan estimate as sourced fact.
        itemIds: ["rop-s1", "rop-s2", "rop-s3"],
        // labelCs capitalized (user correction: "Druhý věk piš takto s
        // velkým D, je to název") - unlike TBBT's own "podzim"/"zima"
        // (plain common nouns naming a season), "Druhý věk"/"Třetí věk"
        // are proper names for specific, capitalized ages of Middle-earth
        // - matches era.labelCs above, which already uses this same
        // capitalized form.
        yearBands: [{ label: "Second Age", labelCs: "Druhý věk", span: 1 }],
      },
      {
        id: "third-age",
        label: "The Third Age",
        labelCs: "Třetí věk",
        // ~180 in-universe years pass between the Rings of Power's own
        // Second Age and Helm Hammerhand's war (TA 2758-2759) - real gap,
        // not just a flavor note, so this era gets gapBefore same as Star
        // Wars' own big in-universe jumps do.
        gapBefore: true,
        // warofrohirrim (TA 2758-2759) sits a further ~180 years before
        // Bilbo's own adventure (TA 2941) - a big in-universe jump same
        // in kind as the era-level gapBefore above, but this one falls
        // INSIDE this era rather than at its boundary, so it uses
        // cardGapBefore instead (same mechanism ORDERINGS_MARVEL's own
        // flat Chronological era uses for its own mid-era jumps - see
        // that file's comment on era.cardGapBefore) - pulls hobbit1
        // further from its predecessor without needing a whole extra
        // named era for one film.
        // huntforgollum (TA 3009-3017) sits ~70 years after The Hobbit -
        // same per-card gap treatment as hobbit1's own jump.
        cardGapBefore: ["hobbit1", "huntforgollum"],
        itemIds: ["warofrohirrim", "hobbit1", "hobbit2", "hobbit3", "huntforgollum", "lotr1", "lotr2", "lotr3"],
        yearBands: [
          { label: "TA 2758–2759", span: 1 },
          { label: "TA 2941", span: 3 },
          { label: "TA 3009–3017", span: 1 },
          { label: "TA 3018–3019", span: 3 },
        ],
      },
    ],
  },
  {
    id: "release",
    label: "Release Order",
    labelCs: "Podle data vydání",
    description: "Ideal for your first watch.",
    descriptionCs: "Ideální pro první zhlédnutí.",
    // ONE flat era, same "no title bar needed for a single-era mode"
    // trick every other franchise's own Release Order/flat-Chronological
    // uses (see Star Wars' Release Order or Marvel's Chronological for
    // the fullest version of this comment) - label: "" keeps the divider
    // line with no text fighting the "Release Order" pill for the same
    // job.
    eras: [
      {
        id: "all",
        label: "",
        // warofrohirrim (Dec 2024) sorts strictly by real release date,
        // landing right after rop-s2 (Aug-Oct 2024) - rop-s1+rop-s2 still
        // merge into one card (consecutive, same seriesId), warofrohirrim
        // stays its own separate card right after, and rop-s3 (Nov 2026)
        // comes last as a SEPARATE card of its own - warofrohirrim sits
        // between it and S2, so it can't merge with them here (unlike
        // Chronological, where all three seasons merge), then the upcoming
        // huntforgollum (Dec 2027). This era renders 10 cards.
        itemIds: ["lotr1", "lotr2", "lotr3", "hobbit1", "hobbit2", "hobbit3", "rop-s1", "rop-s2", "warofrohirrim", "rop-s3", "huntforgollum"],
        yearBands: [
          { label: "2001", span: 1 },
          { label: "2002", span: 1 },
          { label: "2003", span: 1 },
          { label: "2012", span: 1 },
          { label: "2013", span: 1 },
          { label: "2014", span: 1 },
          { label: "2022–2024", span: 1 },
          { label: "2024", span: 1 },
          { label: "2026", span: 1 },
          { label: "2027", span: 1 },
        ],
      },
    ],
  },
];

// -----------------------------------------------------------------------
// The Hunger Games - fifth franchise. Movies only (MOVIES_HG; SERIES_HG/
// SEASONS_HG are both empty, same as TBBT's MOVIES_TBBT is empty from the
// other direction) - no otherEarth content, no story lines, no Doomsday-
// style watchlist, no Core MCU-style exclusions (FRANCHISE_DATA.hg sets
// all three to [] below), same "simple franchise" spirit as TBBT/LOTR.
// Gets the usual Chronological/Release Order pair (user request: "jako
// obvykle podle data uvedení a pak podle časové osy filmového světa") -
// the two prequels (The Ballad of Songbirds & Snakes, Sunrise on the
// Reaping) are set decades before Katniss' own four films despite being
// released after them, the same "prequel released later" shape LOTR's
// Hobbit trilogy/Star Wars' prequels have.
//   Six films: the Katniss tetralogy (2012-2015), The Ballad of Songbirds
// & Snakes (2023) and Sunrise on the Reaping (Nov 20, 2026 - added a week
// BEFORE its theatrical release, on explicit user request: "včetně
// letošního nového filmu" - unlike LOTR's own Rings of Power S3, which
// the user asked to keep OUT until it aired; the user's own call per
// franchise, not a general rule). Runtimes are real theatrical minutes
// verified via Wikipedia/TMDB; Sunrise on the Reaping's 158 min is the
// pre-release figure most listings agree on (Apple TV, most cinema
// chains - a couple of outliers say 150/163) - re-check once it's out.
//   titleCs = the REAL Czech distribution titles (third franchise with
// Czech data, after TBBT/LOTR - user request "Vytvoř českou jazykovou
// mutaci"), verified against ČSFD/Kinobox/ČT24 reviews: the first film
// kept the plain "Hunger Games" in Czech cinemas (no subtitle), the rest
// are "Vražedná pomsta"/"Síla vzdoru 1./2. část"/"Balada o ptácích a
// hadech"; Sunrise on the Reaping is "Hunger Games: Úsvit sklizně"
// (Forum Film's Czech release, Nov 19, 2026 - same title as Fragment's
// Czech translation of the novel). Never word-for-word guesses - same
// "verify, don't invent" rule as TBBT/LOTR's own Czech data.
// ("1. část"/"2. část" carry a non-breaking space so the tile
// title never wraps a lone "část" away from its number.)
//   badge: "Main Saga" (user request, replacing an earlier "Katniss") on
// the four main films - this franchise's own badge tier (see buildCard()'s
// isBadgeTier), one uniform label for the main saga the same way LOTR's
// own trilogy shares "LOTR". Badge text is UI-chrome-like and has no *Cs
// counterpart anywhere in this app, so it stays English under CS too, same
// as "Movie"/"Series"/"LOTR"/"TBBT". The two prequels
// sit at plain movie tier, same main-saga-vs-prequel distinction LOTR
// draws for The Hobbit.
const MOVIES_HG = {
  hg1: {
    id: "hg1",
    title: "The Hunger Games",
    titleCs: "Hunger Games",
    badge: "Main Saga",
    year: 2012,
    runtimeMin: 142,
    type: "film",
  },
  hg2: {
    id: "hg2",
    title: "The Hunger Games: Catching Fire",
    titleCs: "Hunger Games: Vražedná pomsta",
    badge: "Main Saga",
    year: 2013,
    runtimeMin: 146,
    type: "film",
  },
  hg3: {
    id: "hg3",
    title: "The Hunger Games: Mockingjay – Part 1",
    titleCs: "Hunger Games: Síla vzdoru 1. část",
    badge: "Main Saga",
    year: 2014,
    runtimeMin: 123,
    type: "film",
  },
  hg4: {
    id: "hg4",
    title: "The Hunger Games: Mockingjay – Part 2",
    titleCs: "Hunger Games: Síla vzdoru 2. část",
    badge: "Main Saga",
    year: 2015,
    runtimeMin: 137,
    type: "film",
  },
  hgballad: {
    id: "hgballad",
    title: "The Hunger Games: The Ballad of Songbirds & Snakes",
    titleCs: "Hunger Games: Balada o ptácích a hadech",
    year: 2023,
    runtimeMin: 157,
    type: "film",
  },
  hgsunrise: {
    id: "hgsunrise",
    title: "The Hunger Games: Sunrise on the Reaping",
    titleCs: "Hunger Games: Úsvit sklizně",
    year: 2026,
    runtimeMin: 158,
    type: "film",
  },
};

const SERIES_HG = {};
const SEASONS_HG = {};

const ORDERINGS_HG = [
  {
    id: "chronological",
    label: "Chronological",
    labelCs: "Chronologicky",
    descriptionCs: "Ideální, pokud už Panem znáte a chcete sledovat jednotlivé události a vývoj postav chronologicky.",
    description: "Ideal if you already know Panem and want to follow its events and character arcs in chronological order.",
    // ONE flat era titled "The Hunger Games Universe" (user request -
    // same real-title-on-a-flat-era choice as TBBT's own "The Big Bang
    // Theory Universe", rendered upper case by .era-block__title; see that
    // era's comment for the "only fully visible near the track's midpoint"
    // caveat) - only six films, no natural era split worth several titles.
    //   yearBands labelCs uses "Hladové hry" - the term the Czech
    // translations of Collins' novels use for the Games themselves. "Druhé
    // povstání" for the Second Rebellion is this app's own rendering (no
    // established Czech term found) - capitalized as a proper name of a
    // specific war, per CLAUDE.md's proper-name vs. common-noun rule. Panem has no calendar year
    // the films ever state, so the axis is dated by the Games number
    // itself - the one in-universe dating system the books/films
    // actually use (10th Games: Ballad; 50th = 2nd Quarter Quell:
    // Sunrise; 74th/75th = 3rd Quarter Quell: the first two Katniss
    // films). Mockingjay 1+2 cover the rebellion that follows the 75th
    // Games, with no Games of their own to date them by - hence the
    // "Second Rebellion" band (the war's own in-universe name) spanning
    // both.
    //   Two real in-universe jumps, both well past the >10-year
    // threshold ORDERINGS_MARVEL's own cardGapBefore comment sets
    // (10th -> 50th Games = 40 years, 50th -> 74th = 24 years) - flagged
    // via cardGapBefore within the one era rather than splitting it into
    // named eras (TBBT's own user-preferred "one continuous axis" shape).
    eras: [
      {
        id: "all",
        label: "The Hunger Games Universe",
        labelCs: "Vesmír Hunger Games",
        cardGapBefore: ["hgsunrise", "hg1"],
        itemIds: ["hgballad", "hgsunrise", "hg1", "hg2", "hg3", "hg4"],
        yearBands: [
          { label: "10th Games", labelCs: "10. Hladové hry", span: 1 },
          { label: "50th Games", labelCs: "50. Hladové hry", span: 1 },
          { label: "74th Games", labelCs: "74. Hladové hry", span: 1 },
          { label: "75th Games", labelCs: "75. Hladové hry", span: 1 },
          { label: "Second Rebellion", labelCs: "Druhé povstání", span: 2 },
        ],
      },
    ],
  },
  {
    id: "release",
    label: "Release Order",
    labelCs: "Podle data vydání",
    description: "Ideal for your first watch.",
    descriptionCs: "Ideální pro první zhlédnutí.",
    eras: [
      {
        id: "all",
        label: "The Hunger Games Universe",
        labelCs: "Vesmír Hunger Games",
        itemIds: ["hg1", "hg2", "hg3", "hg4", "hgballad", "hgsunrise"],
        yearBands: [
          { label: "2012", span: 1 },
          { label: "2013", span: 1 },
          { label: "2014", span: 1 },
          { label: "2015", span: 1 },
          { label: "2023", span: 1 },
          { label: "2026", span: 1 },
        ],
      },
    ],
  },
];

// "Victors" overview (Hunger Games only, user request: "Přehled vítězů") -
// every Games from the 1st to the 75th, with the victor's name and
// district filled in ONLY where a Games number is actually stated in
// canon (novels, films, or Lionsgate's official Capitol Couture promo
// material), cross-checked against The Hunger Games Wiki's "List of
// victors" table. Victors whose Games number is only a fan estimate there
// (shown in italics on that page: Woof, Seeder, Brutus, Lyme, Blight,
// Cecelia...) are deliberately left OUT - their row stays empty, same
// "verify, don't invent" rule this file applies to episode titles.
// Gloss/Cashmere: canon says only that the siblings won in consecutive
// years; Capitol Couture dates Cashmere to the 64th, which puts Gloss at
// the 63rd. The 75th (third Quarter Quell) crowned no victor - the Games
// were interrupted by the arena's destruction - so it carries
// `noVictor: true` rather than being left looking "unknown".
//   Names stay in their original form under CS as well - Czech sources
// aren't consistent about feminine "-ová" forms for this cast (e.g.
// Kinobox writes "Lucy Gray Baird"), so no form is invented here; only
// the district gets translated ("District 12" -> "12. kraj", see
// buildVictorsDialog() in app.js). `names` is an array because the 74th
// had two co-victors.
const VICTORS_HG = {
  totalGames: 75,
  // `age` only where the wiki states it as fact (not in italics) -
  // shown as "(District 12, age 16)" / "(12. kraj, 16 let)". On the 74th
  // both co-victors were 16, so one shared age covers the row.
  entries: [
    { games: 10, names: ["Lucy Gray Baird"], district: 12, age: 16 },
    { games: 11, names: ["Mags Flanagan"], district: 4, age: 16 },
    { games: 34, names: ["Beetee Latier"], district: 3 },
    { games: 38, names: ["Porter Millicent Tripp"], district: 5 },
    { games: 45, names: ["Chaff"], district: 11 },
    { games: 46, names: ["Palladium Barker"], district: 1 },
    { games: 49, names: ["Wiress"], district: 3 },
    { games: 50, names: ["Haymitch Abernathy"], district: 12, age: 16 },
    { games: 62, names: ["Enobaria"], district: 2 },
    { games: 63, names: ["Gloss"], district: 1, age: 15 },
    { games: 64, names: ["Cashmere"], district: 1, age: 15 },
    { games: 65, names: ["Finnick Odair"], district: 4, age: 14 },
    { games: 67, names: ["Augustus Braun"], district: 1 },
    { games: 70, names: ["Annie Cresta"], district: 4, age: 18 },
    { games: 71, names: ["Johanna Mason"], district: 7, age: 17 },
    { games: 74, names: ["Katniss Everdeen", "Peeta Mellark"], district: 12, age: 16 },
    { games: 75, noVictor: true },
  ],
  // Quarter Quells ("Čtvrtohry" - every 25th Games, each with a special
  // twist announced by the Capitol). Keyed by Games number; the twist
  // text is shown on hover/click of the ◆ marker before that row's
  // number (buildVictorsDialogContent() in app.js). Rules are canon:
  // Catching Fire ch. 3 (25th and 50th - read out from the card box by
  // President Snow - plus the 75th's own card), Sunrise on the Reaping
  // for the 50th's four tributes per district.
  quarterQuells: {
    25: {
      en: "1st Quarter Quell - every district had to hold an election and vote for the tributes who would represent it.",
      cs: "1. Čtvrtohry - každý kraj musel uspořádat volby a sám odhlasovat splátce, kteří ho budou reprezentovat.",
    },
    50: {
      en: "2nd Quarter Quell - twice as many tributes were reaped: four from each district, 48 in total.",
      cs: "2. Čtvrtohry - losoval se dvojnásobný počet splátců: z každého kraje čtyři, celkem 48.",
    },
    75: {
      en: "3rd Quarter Quell - tributes were reaped from each district's existing pool of victors.",
      cs: "3. Čtvrtohry - splátci se losovali z dosavadních vítězů každého kraje.",
    },
  },
  // Victors who DEFINITELY won (canon), but whose Games number is only a
  // fan estimate on the wiki (its italic rows) - user request to show
  // them too, summarized as one range each in a separate section under
  // the 1-75 list rather than guessed onto a single row. Either a
  // `from`/`to` range or, where the wiki narrows it to specific
  // candidates (Brutus), an explicit `options` list. Ranges that include
  // an already-confirmed Games (Blight's 48-59 spans Wiress's 49th and
  // Haymitch's 50th) are left as-is - the confirmed rows above already
  // make the exclusion obvious. `unnamed: true` = no name in canon (the
  // District 4 victor Mags consoles in Sunrise on the Reaping, ch. 6).
  estimates: [
    { from: 12, to: 20, names: ["Woof"], district: 8 },
    { from: 31, to: 33, names: ["Seeder"], district: 11 },
    { from: 39, to: 45, unnamed: true, district: 4 },
    { options: [44, 47, 48, 51], names: ["Brutus"], district: 2 },
    { from: 48, to: 59, names: ["Blight"], district: 7 },
    { from: 51, to: 55, names: ["Lyme"], district: 2 },
    { from: 57, to: 61, names: ["Cecelia"], district: 8 },
  ],
};

// -----------------------------------------------------------------------
// Game of Thrones - sixth franchise (user request: "přidej celý nový
// vesmír Game of Thrones"). Shows only (MOVIES_GOT is empty, same as
// TBBT): Game of Thrones (HBO, 2011-2019, 8 seasons/73 episodes), its
// prequel House of the Dragon (2022-, seasons 1-3 - S3 aired Jun-Aug 2026)
// and A Knight of the Seven Kingdoms (Jan-Feb 2026, season 1/6 episodes;
// S2 is only announced for 2027, so per this file's "only what's real and
// aired" rule it isn't here). No otherEarth content, no story lines, no
// watchlist/exclusion lists - FRANCHISE_DATA.got leaves all of those
// empty, same "simple franchise" shape as TBBT/LOTR/HG.
//   Sources, same "verify, don't invent" standard as every other curated
// show here:
// - English episode titles: English Wikipedia's per-season articles.
// - episodeRuntimes: TMDB's own season pages (real per-episode minutes,
//   e.g. GoT S8E3 "The Long Night" is 82) - TVmaze was checked too but
//   only lists rounded 60-minute slots for GoT, so it wasn't used.
// - Czech titles (fourth franchise with Czech data): Czech Wikipedia's
//   "Seznam dílů seriálu Hra o trůny"/"...Rod draka" (HBO CZ titles),
//   cross-checked against TMDB's Czech listing. Where the two disagreed,
//   Czech Wikipedia won (it cites HBO): "Kniha Cizincova", "Za Zdí",
//   "Rudý drak a zlatý", "Královna, která někdy byla" (TMDB's "...co
//   nikdy nebyla" contradicts the English "Who Ever Was"); the one
//   exception is "Rhaenyra Krutá" (TMDB), capitalized like the same
//   page's own "Rhaenyra Vítězná" epithet. Czech Wikipedia's list stops
//   at GoT season 7, so GoT S8 and A Knight of the Seven Kingdoms come
//   from TMDB's Czech listing alone.
// - Show titles: "Hra o trůny"/"Rod draka" are the long-established HBO
//   CZ titles; "Rytíř Sedmi království" matches TMDB's Czech listing (Czech
//   press writes both "Sedmi" and "sedmi" - capitalized here as the proper
//   name of the realm, same as the GoT S8E2 episode of the same name).
//   series.badge "GoT" (the main show is this franchise's badge tier, same
// mechanism and reasoning as TBBT's own "TBBT" - see SERIES_TBBT). The two
// prequels sit at plain series tier.
const MOVIES_GOT = {};

const SERIES_GOT = {
  gameofthrones: { id: "gameofthrones", title: "Game of Thrones", titleCs: "Hra o trůny", badge: "GoT" },
  houseofthedragon: { id: "houseofthedragon", title: "House of the Dragon", titleCs: "Rod draka" },
  knightsevenkingdoms: { id: "knightsevenkingdoms", title: "A Knight of the Seven Kingdoms", titleCs: "Rytíř Sedmi království" },
};

// year = the season's real premiere year (drives Release Order's own
// sort, same convention every other franchise's SEASONS_* uses).
const SEASONS_GOT = {
  "got-s1": {
    id: "got-s1",
    seriesId: "gameofthrones",
    number: 1,
    label: "Season 1", labelCs: "Řada 1",
    episodes: 10,
    year: 2011,
    episodeTitles: [
      "Winter Is Coming", "The Kingsroad", "Lord Snow", "Cripples, Bastards, and Broken Things",
      "The Wolf and the Lion", "A Golden Crown", "You Win or You Die", "The Pointy End",
      "Baelor", "Fire and Blood",
    ],
    episodeTitlesCs: [
      "Zima se blíží", "Královská cesta", "Lord Sníh", "Mrzáci, bastardi a zlámané věci",
      "Vlk a lev", "Zlatá koruna", "Zvítězíš, nebo zemřeš", "Bodej ostrým koncem",
      "Baelor", "Oheň a krev",
    ],
    episodeRuntimes: [62, 56, 58, 56, 55, 53, 58, 59, 57, 53],
  },
  "got-s2": {
    id: "got-s2",
    seriesId: "gameofthrones",
    number: 2,
    label: "Season 2", labelCs: "Řada 2",
    episodes: 10,
    year: 2012,
    episodeTitles: [
      "The North Remembers", "The Night Lands", "What Is Dead May Never Die", "Garden of Bones",
      "The Ghost of Harrenhal", "The Old Gods and the New", "A Man Without Honor", "The Prince of Winterfell",
      "Blackwater", "Valar Morghulis",
    ],
    episodeTitlesCs: [
      "Sever nezapomíná", "Noční krajiny", "Co je mrtvé, nemůže nikdy zemřít", "Zahrada kostí",
      "Duch Harrenhalu", "Bohové staří a noví", "Muž beze cti", "Princ ze Zimohradu",
      "Oheň a voda", "Valar Morghulis",
    ],
    episodeRuntimes: [53, 54, 53, 51, 55, 54, 56, 54, 55, 64],
  },
  "got-s3": {
    id: "got-s3",
    seriesId: "gameofthrones",
    number: 3,
    label: "Season 3", labelCs: "Řada 3",
    episodes: 10,
    year: 2013,
    episodeTitles: [
      "Valar Dohaeris", "Dark Wings, Dark Words", "Walk of Punishment", "And Now His Watch Is Ended",
      "Kissed by Fire", "The Climb", "The Bear and the Maiden Fair", "Second Sons",
      "The Rains of Castamere", "Mhysa",
    ],
    episodeTitlesCs: [
      "Valar Dohaeris", "Temná křídla, temná slova", "Ulička trestu", "A nyní je jeho stráž u konce",
      "Políbený ohněm", "Cesta vzhůru", "O medvědovi a krásné panně", "Druzí synové",
      "Deště Kastameru", "Mhysa",
    ],
    episodeRuntimes: [55, 58, 53, 54, 58, 54, 58, 57, 51, 63],
  },
  "got-s4": {
    id: "got-s4",
    seriesId: "gameofthrones",
    number: 4,
    label: "Season 4", labelCs: "Řada 4",
    episodes: 10,
    year: 2014,
    episodeTitles: [
      "Two Swords", "The Lion and the Rose", "Breaker of Chains", "Oathkeeper",
      "First of His Name", "The Laws of Gods and Men", "Mockingbird", "The Mountain and the Viper",
      "The Watchers on the Wall", "The Children",
    ],
    episodeTitlesCs: [
      "Dva meče", "Lev a růže", "Zbaveni okovů", "Přísežník",
      "První svého jména", "Zákony bohů a lidí", "Drozd", "Hora a Rudá zmije",
      "Strážci na Zdi", "Děti",
    ],
    episodeRuntimes: [59, 53, 57, 56, 54, 51, 52, 53, 51, 66],
  },
  "got-s5": {
    id: "got-s5",
    seriesId: "gameofthrones",
    number: 5,
    label: "Season 5", labelCs: "Řada 5",
    episodes: 10,
    year: 2015,
    episodeTitles: [
      "The Wars to Come", "The House of Black and White", "High Sparrow", "Sons of the Harpy",
      "Kill the Boy", "Unbowed, Unbent, Unbroken", "The Gift", "Hardhome",
      "The Dance of Dragons", "Mother's Mercy",
    ],
    episodeTitlesCs: [
      "V očekávání válek", "Dům černé a bílé", "Nejvyšší vrabčák", "Synové Harpyje",
      "Zabij chlapce", "Neohnuti, neskloněni, nezlomeni", "Dar", "Tvrdodomov",
      "Tanec draků", "Matčino milosrdenství",
    ],
    episodeRuntimes: [53, 56, 60, 51, 57, 54, 59, 60, 53, 61],
  },
  "got-s6": {
    id: "got-s6",
    seriesId: "gameofthrones",
    number: 6,
    label: "Season 6", labelCs: "Řada 6",
    episodes: 10,
    year: 2016,
    episodeTitles: [
      "The Red Woman", "Home", "Oathbreaker", "Book of the Stranger",
      "The Door", "Blood of My Blood", "The Broken Man", "No One",
      "Battle of the Bastards", "The Winds of Winter",
    ],
    episodeTitlesCs: [
      "Rudá žena", "Domů", "Křivopřísežník", "Kniha Cizincova",
      "Vrata", "Krev mé krve", "Zlomený muž", "Nikdo",
      "Bitva bastardů", "Vichry zimy",
    ],
    episodeRuntimes: [51, 54, 53, 59, 57, 52, 51, 59, 60, 68],
  },
  "got-s7": {
    id: "got-s7",
    seriesId: "gameofthrones",
    number: 7,
    label: "Season 7", labelCs: "Řada 7",
    episodes: 7,
    year: 2017,
    episodeTitles: [
      "Dragonstone", "Stormborn", "The Queen's Justice", "The Spoils of War",
      "Eastwatch", "Beyond the Wall", "The Dragon and the Wolf",
    ],
    episodeTitlesCs: [
      "Dračí kámen", "Za bouře zrozená", "Spravedlnost pro královnu", "Válečná kořist",
      "Východní hlídka", "Za Zdí", "Drak a Vlk",
    ],
    episodeRuntimes: [59, 59, 63, 50, 59, 70, 80],
  },
  "got-s8": {
    id: "got-s8",
    seriesId: "gameofthrones",
    number: 8,
    label: "Season 8", labelCs: "Řada 8",
    episodes: 6,
    year: 2019,
    episodeTitles: [
      "Winterfell", "A Knight of the Seven Kingdoms", "The Long Night", "The Last of the Starks",
      "The Bells", "The Iron Throne",
    ],
    episodeTitlesCs: [
      "Zimohrad", "Rytíř Sedmi království", "Dlouhá noc", "Poslední ze Starků",
      "Zvony", "Železný trůn",
    ],
    episodeRuntimes: [55, 59, 82, 79, 80, 80],
  },
  "hotd-s1": {
    id: "hotd-s1",
    seriesId: "houseofthedragon",
    number: 1,
    label: "Season 1", labelCs: "Řada 1",
    episodes: 10,
    year: 2022,
    episodeTitles: [
      "The Heirs of the Dragon", "The Rogue Prince", "Second of His Name", "King of the Narrow Sea",
      "We Light the Way", "The Princess and the Queen", "Driftmark", "The Lord of the Tides",
      "The Green Council", "The Black Queen",
    ],
    episodeTitlesCs: [
      "Potomci draka", "Nezvedený princ", "Druhý svého jména", "Král Úzkého moře",
      "Osvítíme cestu", "Princezna a královna", "Náplavomarka", "Pán přílivů",
      "Zelená rada", "Černá královna",
    ],
    episodeRuntimes: [66, 54, 63, 62, 60, 67, 59, 67, 58, 59],
  },
  "hotd-s2": {
    id: "hotd-s2",
    seriesId: "houseofthedragon",
    number: 2,
    label: "Season 2", labelCs: "Řada 2",
    episodes: 8,
    year: 2024,
    episodeTitles: [
      "A Son for a Son", "Rhaenyra the Cruel", "The Burning Mill", "The Red Dragon and the Gold",
      "Regent", "Smallfolk", "The Red Sowing", "The Queen Who Ever Was",
    ],
    episodeTitlesCs: [
      "Syn za syna", "Rhaenyra Krutá", "Hořící mlýn", "Rudý drak a zlatý",
      "Regent", "Prostý lid", "Rudá setba", "Královna, která někdy byla",
    ],
    episodeRuntimes: [58, 69, 66, 55, 63, 67, 64, 69],
  },
  "hotd-s3": {
    id: "hotd-s3",
    seriesId: "houseofthedragon",
    number: 3,
    label: "Season 3", labelCs: "Řada 3",
    episodes: 8,
    year: 2026,
    releaseDate: "2026-06-21",
    episodeTitles: [
      "Salt and Sea, Fire and Blood", "Queen's Landing", "Rhaenyra Triumphant", "Tumbleton",
      "Unbowed and Unbent", "Faceless Men", "The Dragon in Winter", "The Treasons at Tumbleton",
    ],
    episodeTitlesCs: [
      "Sůl a moře, oheň a krev", "Královnino přístaviště", "Rhaenyra Vítězná", "Tumbleton",
      "Nezlomení a nepokoření", "Lidé bez tváře", "Drak v zimě", "Zrádci v Tumbletonu",
    ],
    episodeRuntimes: [66, 64, 57, 62, 64, 63, 64, 71],
  },
  // Season 4 - the FINAL season (HBO renewal, Nov 2025), added on user
  // request as an upcoming season. Only the YEAR is announced so far (HBO's
  // Casey Bloys: 2028), so releaseDate is the bare "2028" and the row shows
  // just that - isUpcoming() keeps it upcoming through all of 2028 until
  // the real date is filled in. Episode count not announced either
  // (`episodes: null` - the meta line then omits it); set both, and later
  // titles/runtimes, once HBO announces them.
  "hotd-s4": {
    id: "hotd-s4",
    seriesId: "houseofthedragon",
    number: 4,
    label: "Season 4", labelCs: "Řada 4",
    episodes: null,
    year: 2028,
    releaseDate: "2028",
  },
  "knight-s1": {
    id: "knight-s1",
    seriesId: "knightsevenkingdoms",
    number: 1,
    label: "Season 1", labelCs: "Řada 1",
    episodes: 6,
    year: 2026,
    releaseDate: "2026-01-18",
    episodeTitles: [
      "The Hedge Knight", "Hard Salt Beef", "The Squire", "Seven",
      "In the Name of the Mother", "The Morrow",
    ],
    episodeTitlesCs: [
      "Potulný rytíř", "Solené hovězí", "Panoš", "Sedm",
      "Ve jménu matky", "Zítřek",
    ],
    episodeRuntimes: [42, 33, 31, 34, 37, 31],
  },
  // Season 2 - added before release on explicit user request, as the
  // first real "upcoming" SEASON (see isUpcoming() in app.js): HBO
  // announced Feb 21, 2027 (trailer, Dec 10, 2026 - UPI/Forbes/TVLine),
  // six weekly episodes through Mar 28. Adapts the second Dunk and Egg
  // novella, The Sworn Sword (211 AC). No episode titles or runtimes are
  // known yet - add them (EN/CS + TMDB runtimes) once it airs; until then
  // the row shows "date · 6".
  "knight-s2": {
    id: "knight-s2",
    seriesId: "knightsevenkingdoms",
    number: 2,
    label: "Season 2", labelCs: "Řada 2",
    episodes: 6,
    year: 2027,
    releaseDate: "2027-02-21",
  },
};

// hotd-s3/knight-s1 carry their real premiere dates as `releaseDate`
// (both already past, so they render as normal seasons today) - a season
// with a future releaseDate renders as "upcoming" (see isUpcoming() in
// app.js), which is how a future new season/show should be added.
// Dating uses Westeros' own "AC" (After Aegon's Conquest) years. Like
// LOTR's "TA", the abbreviation stays English under CS too - no
// established Czech abbreviation turned up, so none is invented (bands
// simply carry no labelCs).
const ORDERINGS_GOT = [
  {
    id: "chronological",
    label: "Chronological",
    labelCs: "Chronologicky",
    description: "Ideal if you already know Westeros and want to follow its events and character arcs in chronological order.",
    descriptionCs: "Ideální, pokud už Westeros znáte a chcete sledovat jednotlivé události a vývoj postav chronologicky.",
    // ONE flat era with a real title, same choice TBBT/HG made for their
    // own flat eras (see ORDERINGS_TBBT for the "title only visible once
    // scrolled to the middle" caveat). Only three cards: all three House
    // of the Dragon seasons merge into one card, then A Knight of the
    // Seven Kingdoms, then all eight Game of Thrones seasons merged.
    //   Both jumps between them are ~80-90 in-universe years, so both get
    // cardGapBefore (same per-card mechanism LOTR/HG/Marvel use for a big
    // jump inside one era).
    //   Years: House of the Dragon opens with the Great Council of 101 AC
    // and S2-S3 cover the Dance of the Dragons (129-130 AC); A Knight of
    // the Seven Kingdoms is 209 AC on HBO's own official timeline; Game of
    // Thrones runs 298 AC (HBO timeline: season 1) to 305 AC.
    eras: [
      {
        id: "all",
        label: "The Game of Thrones Universe",
        labelCs: "Vesmír Hry o trůny",
        cardGapBefore: ["knight-s1", "got-s1"],
        itemIds: [
          "hotd-s1", "hotd-s2", "hotd-s3", "hotd-s4",
          "knight-s1", "knight-s2",
          "got-s1", "got-s2", "got-s3", "got-s4", "got-s5", "got-s6", "got-s7", "got-s8",
        ],
        // knight-s1/-s2 merge into one card (same seriesId, consecutive),
        // so they share ONE band (Gotcha #11): The Hedge Knight is 209 AC,
        // The Sworn Sword 211 AC.
        yearBands: [
          // 131 AC: hotd-s4 (merged into the same card) is the final
          // season and should close out the Dance of the Dragons, which
          // ends in 131 AC in Fire & Blood - a book-based projection until
          // the season airs.
          { label: "101–131 AC", span: 1 },
          { label: "209–211 AC", span: 1 },
          { label: "298–305 AC", span: 1 },
        ],
      },
    ],
  },
  {
    id: "release",
    label: "Release Order",
    labelCs: "Podle data vydání",
    description: "Ideal for your first watch.",
    descriptionCs: "Ideální pro první zhlédnutí.",
    eras: [
      {
        id: "all",
        label: "The Game of Thrones Universe",
        labelCs: "Vesmír Hry o trůny",
        // GoT S1-S8 merge into one card, House of the Dragon S1+S2 into
        // another; A Knight of the Seven Kingdoms (Jan 2026) then sits
        // between HotD S2 and S3 (Jun 2026), so S3 stays its own card
        // here (unlike Chronological, where all three HotD seasons merge).
        // 6 cards; the two 2026 cards share one band. hotd-s4 (2028)
        // comes last, its own fully upcoming card.
        itemIds: [
          "got-s1", "got-s2", "got-s3", "got-s4", "got-s5", "got-s6", "got-s7", "got-s8",
          "hotd-s1", "hotd-s2",
          "knight-s1",
          "hotd-s3",
          "knight-s2",
          "hotd-s4",
        ],
        // knight-s2 (Feb 2027) comes after hotd-s3, so it can't merge with
        // knight-s1 here - its own card, which is therefore fully
        // "upcoming" (striped) until the premiere.
        yearBands: [
          { label: "2011–2019", span: 1 },
          { label: "2022–2024", span: 1 },
          { label: "2026", span: 2 },
          { label: "2027", span: 1 },
          { label: "2028", span: 1 },
        ],
      },
    ],
  },
];

const FRANCHISE_DATA = {
  starwars: {
    movies: MOVIES_STARWARS,
    series: SERIES_STARWARS,
    seasons: SEASONS_STARWARS,
    orderings: ORDERINGS_STARWARS,
    storyLines: STORY_LINES_STARWARS,
    // No Doomsday watchlist - that's a Marvel-specific real-world
    // marketing campaign, meaningless for Star Wars. Same "empty array
    // hides the whole control" pattern as storyLines: [] below does for
    // Marvel - see populateDoomsdayWatchlistToggle() in app.js.
    doomsdayWatchlist: [],
    // "Core MCU" has no meaning for Star Wars either - unlike
    // doomsdayWatchlist above, this control doesn't hide on an empty
    // array here (an empty exclude list is meaningless on its own, since
    // membership is otherEarth-derived) - populateCoreMcuToggle() instead
    // reuses the exact same "does this franchise have ANY otherEarth
    // content at all" check populateMultiverseMenu() already uses, since
    // a franchise with none has nothing for this filter to meaningfully
    // narrow down either. This field only matters for Marvel below.
    coreMcuExclude: [],
  },
  marvel: {
    movies: MOVIES_MARVEL,
    series: SERIES_MARVEL,
    seasons: SEASONS_MARVEL,
    orderings: ORDERINGS_MARVEL,
    // No story lines yet - populateStoryLineMenu() (app.js) hides the
    // Storylines control entirely whenever the active franchise's array
    // is empty, so this isn't a placeholder to fill in before Marvel is
    // "done" - it's a real, supported state.
    storyLines: [],
    doomsdayWatchlist: DOOMSDAY_WATCHLIST_MARVEL,
    coreMcuExclude: CORE_MCU_EXCLUDE_MARVEL,
  },
  tbbt: {
    movies: MOVIES_TBBT,
    series: SERIES_TBBT,
    seasons: SEASONS_TBBT,
    orderings: ORDERINGS_TBBT,
    // No story lines, no Doomsday watchlist, no Core MCU exclusions - all
    // three mechanisms are specific to how Star Wars/Marvel are each
    // organized (a personal-arc story mode; a real-world marketing
    // watchlist; a production-company carve-out) with no equivalent
    // concept in this franchise. Same empty-array "hide the whole
    // control" pattern as Star Wars'/Marvel's own unused fields above -
    // populateStoryLineMenu()/populateDoomsdayWatchlistToggle() hide on
    // an empty array directly, populateCoreMcuToggle()/
    // populateMultiverseMenu() hide because this dataset has no
    // otherEarth field anywhere in it either.
    storyLines: [],
    doomsdayWatchlist: [],
    coreMcuExclude: [],
  },
  lotr: {
    movies: MOVIES_LOTR,
    series: SERIES_LOTR,
    seasons: SEASONS_LOTR,
    orderings: ORDERINGS_LOTR,
    // Same "no equivalent concept in this franchise" reasoning as TBBT's
    // own empty fields right above - no otherEarth content, no personal
    // story arcs, no real-world marketing watchlist, no production-
    // company carve-out to make here either.
    storyLines: [],
    doomsdayWatchlist: [],
    coreMcuExclude: [],
  },
  hg: {
    movies: MOVIES_HG,
    series: SERIES_HG,
    seasons: SEASONS_HG,
    orderings: ORDERINGS_HG,
    // Same "no equivalent concept here" reasoning as TBBT/LOTR above.
    storyLines: [],
    doomsdayWatchlist: [],
    coreMcuExclude: [],
    // Only franchise with one so far - every other entry simply omits
    // `victors`, which hides the header button (populateVictorsButton()).
    victors: VICTORS_HG,
  },
  got: {
    movies: MOVIES_GOT,
    series: SERIES_GOT,
    seasons: SEASONS_GOT,
    orderings: ORDERINGS_GOT,
    // Same "no equivalent concept here" reasoning as TBBT/LOTR/HG above.
    storyLines: [],
    doomsdayWatchlist: [],
    coreMcuExclude: [],
  },
};

// The "active" bindings every function in app.js reads as bare
// identifiers - see applyFranchiseData() there. `let`, not `const`,
// specifically so app.js CAN reassign them on a franchise switch; start
// out pointing at Star Wars' own data, the default franchise (FRANCHISES[0]).
let MOVIES = MOVIES_STARWARS;
let SERIES = SERIES_STARWARS;
let SEASONS = SEASONS_STARWARS;
let ORDERINGS = ORDERINGS_STARWARS;
let STORY_LINES = STORY_LINES_STARWARS;
