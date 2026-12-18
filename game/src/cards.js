/* Gilded Gale — the card pool. Four suits, all names and art original.
   kind: "creature" (atk/hp, optional guard) or "spell" (effect text). */
"use strict";
var SUITS = {
  ember: { label: "Ember", glyph: "♥", word: "burns" },
  tide:  { label: "Tide",  glyph: "♠", word: "draws" },
  thorn: { label: "Thorn", glyph: "♣", word: "guards" },
  star:  { label: "Star",  glyph: "♦", word: "strikes true" }
};
var CARD_POOL = [
  { id: "cinder-imp",     name: "Cinder Imp",        suit: "ember", cost: 1, kind: "creature", atk: 2, hp: 1, art: "♨", text: "Quick as a spark." },
  { id: "ash-hound",      name: "Ash Hound",         suit: "ember", cost: 2, kind: "creature", atk: 3, hp: 2, art: "✸", text: "It fetches firewood. Lit." },
  { id: "magma-golem",    name: "Magma Golem",       suit: "ember", cost: 5, kind: "creature", atk: 6, hp: 6, art: "♜", text: "The coast remembers its footsteps." },
  { id: "ember-volley",   name: "Ember Volley",      suit: "ember", cost: 2, kind: "spell", effect: "burn3", art: "✸", text: "Deal 3 damage to Captain Vex." },
  { id: "wildfire",       name: "Wildfire",          suit: "ember", cost: 4, kind: "spell", effect: "burnAll2", art: "♨", text: "Deal 2 damage to every enemy creature." },
  { id: "tide-sprite",    name: "Tide Sprite",       suit: "tide",  cost: 1, kind: "creature", atk: 1, hp: 2, art: "≈", text: "Draw a card when played.", onPlay: "draw1" },
  { id: "reef-knight",    name: "Reef Knight",       suit: "tide",  cost: 3, kind: "creature", atk: 3, hp: 4, art: "≈", text: "Sworn to the drowned bell." },
  { id: "leviathan",      name: "Gale Leviathan",    suit: "tide",  cost: 6, kind: "creature", atk: 7, hp: 7, art: "♜", text: "Ships turn back for less." },
  { id: "second-wind",    name: "Second Wind",       suit: "tide",  cost: 2, kind: "spell", effect: "draw2heal2", art: "≈", text: "Draw 2 cards. Heal 2 life." },
  { id: "riptide",        name: "Riptide",           suit: "tide",  cost: 3, kind: "spell", effect: "burn4", art: "≋", text: "Deal 4 damage to Captain Vex." },
  { id: "thorn-squire",   name: "Thorn Squire",      suit: "thorn", cost: 1, kind: "creature", atk: 1, hp: 3, guard: true, art: "♣", text: "Guard. Enemies must attack it first." },
  { id: "briar-stag",     name: "Briar Stag",        suit: "thorn", cost: 3, kind: "creature", atk: 2, hp: 5, guard: true, art: "♣", text: "Guard. Antlers like a fence." },
  { id: "elder-oak",      name: "Elder of the Oak",  suit: "thorn", cost: 5, kind: "creature", atk: 4, hp: 8, guard: true, art: "♜", text: "Guard. Older than the lighthouse." },
  { id: "healing-rain",   name: "Healing Rain",      suit: "thorn", cost: 2, kind: "spell", effect: "heal6", art: "☂", text: "Heal 6 life." },
  { id: "star-duelist",   name: "Star Duelist",      suit: "star",  cost: 2, kind: "creature", atk: 2, hp: 2, art: "★", text: "Ready at once — attacks this round.", swift: true },
  { id: "comet-rider",    name: "Comet Rider",       suit: "star",  cost: 4, kind: "creature", atk: 4, hp: 3, art: "★", text: "Ready at once — attacks this round.", swift: true },
  { id: "nova-seraph",    name: "Nova Seraph",       suit: "star",  cost: 6, kind: "creature", atk: 6, hp: 6, art: "♛", text: "Heal 4 life when played.", onPlay: "heal4" },
  { id: "falling-star",   name: "Falling Star",      suit: "star",  cost: 3, kind: "spell", effect: "burn5", art: "★", text: "Deal 5 damage to Captain Vex." }
];
/* Both decks: two copies of the cheap cards, one of the giants — 26 cards. */
function buildDeck(rng) {
  var deck = [];
  CARD_POOL.forEach(function (c) {
    deck.push(c);
    if (c.cost <= 3) deck.push(c);
  });
  for (var i = deck.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
  }
  return deck;
}
