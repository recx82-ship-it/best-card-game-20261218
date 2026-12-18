/* Gilded Gale — duel logic, rendering, keyboard + mouse input, simple AI.
   No network, no assets: everything is DOM + CSS. */
"use strict";
var $ = function (id) { return document.getElementById(id); };
var params = new URLSearchParams(location.search);
var seed = parseInt(params.get("seed") || "20261218", 10);
function rng() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }

var MAX_LIFE = 20, MAX_BOARD = 5, MAX_HAND = 7, MAX_GALE = 7;
var S = null;         // game state
var selected = null;  // index into S.player.board of the attacking creature
var busy = false;     // AI is taking its turn
var uid = 1;

function newSide() {
  return { life: MAX_LIFE, gale: 0, maxGale: 0, deck: buildDeck(rng), hand: [], board: [], fatigue: 0 };
}
function newGame() {
  S = { player: newSide(), foe: newSide(), round: 0, over: false, damageDealt: 0, cardsPlayed: 0 };
  selected = null; busy = false;
  for (var i = 0; i < 4; i++) { draw(S.player, true); draw(S.foe, true); }
  startRound(true);
}
function draw(side, silent) {
  if (!side.deck.length) {
    side.fatigue += 1; side.life -= side.fatigue;
    if (!silent) toast("Out of cards! Fatigue " + side.fatigue);
    return;
  }
  if (side.hand.length < MAX_HAND) side.hand.push(side.deck.pop());
}
function startRound(first) {
  S.round += 1;
  [S.player, S.foe].forEach(function (side) {
    side.maxGale = Math.min(MAX_GALE, side.maxGale + 1);
    side.gale = side.maxGale;
    side.board.forEach(function (c) { c.ready = true; });
  });
  if (!first) { draw(S.player); }
  banner("Round " + S.round + " — your move, duelist");
  render();
}
function banner(t) { $("banner").textContent = t; }
var toastTimer = null;
function toast(t) {
  var el = $("toast"); el.textContent = t; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove("show"); }, 1400);
}
function floatText(anchorId, text, cls) {
  var a = $(anchorId), layer = $("fx-layer"), table = $("table");
  if (!a) return;
  var r = a.getBoundingClientRect(), tr = table.getBoundingClientRect();
  var d = document.createElement("div");
  d.className = "dmg-float " + (cls || ""); d.textContent = text;
  d.style.left = (r.left - tr.left + r.width / 2 - 14) + "px";
  d.style.top = (r.top - tr.top + 6) + "px";
  layer.appendChild(d); setTimeout(function () { d.remove(); }, 1050);
}
function shake(id) { var el = $(id); if (!el) return; el.classList.remove("shaking"); void el.offsetWidth; el.classList.add("shaking"); }

/* ---------------- playing cards ---------------- */
function summon(side, card) {
  var c = { uid: uid++, card: card, atk: card.atk, hp: card.hp, maxHp: card.hp,
            ready: !!card.swift, guard: !!card.guard, fresh: true };
  side.board.push(c); return c;
}
function applyEffect(side, foe, effect) {
  var hurt = function (n) { foe.life -= n; if (side === S.player) S.damageDealt += n; };
  switch (effect) {
    case "burn3": hurt(3); break;
    case "burn4": hurt(4); break;
    case "burn5": hurt(5); break;
    case "burnAll2": foe.board.forEach(function (c) { c.hp -= 2; }); sweep(); break;
    case "draw2heal2": draw(side); draw(side); side.life = Math.min(MAX_LIFE, side.life + 2); break;
    case "heal6": side.life = Math.min(MAX_LIFE, side.life + 6); break;
  }
}
function sweep() {
  [S.player, S.foe].forEach(function (side) {
    side.board = side.board.filter(function (c) { return c.hp > 0; });
  });
}
function playCard(side, foe, handIndex) {
  var card = side.hand[handIndex];
  if (!card || card.cost > side.gale) return false;
  if (card.kind === "creature" && side.board.length >= MAX_BOARD) return false;
  side.hand.splice(handIndex, 1);
  side.gale -= card.cost;
  if (side === S.player) S.cardsPlayed += 1;
  if (card.kind === "creature") {
    summon(side, card);
    if (card.onPlay === "draw1") draw(side);
    if (card.onPlay === "heal4") side.life = Math.min(MAX_LIFE, side.life + 4);
  } else {
    applyEffect(side, foe, card.effect);
  }
  return true;
}
function playerPlay(i) {
  if (busy || S.over) return;
  var card = S.player.hand[i];
  if (!card) return;
  if (card.cost > S.player.gale) { toast("Not enough Gale — that card costs " + card.cost); return; }
  if (card.kind === "creature" && S.player.board.length >= MAX_BOARD) { toast("Your board is full"); return; }
  selected = null;
  playCard(S.player, S.foe, i);
  if (card.kind === "spell") { toast(card.name + "!"); floatText("foe-hero", "✸", ""); shake("foe-hero"); }
  render(); checkEnd();
}

/* ---------------- combat ---------------- */
function guardsOf(side) { return side.board.filter(function (c) { return c.guard; }); }
function attack(attackerSide, defenderSide, attacker, target) {
  /* target: a creature object, or null for the hero */
  attacker.ready = false;
  if (target) {
    target.hp -= attacker.atk;
    attacker.hp -= target.atk;
    if (attackerSide === S.player) S.damageDealt += attacker.atk;
    sweep();
  } else {
    defenderSide.life -= attacker.atk;
    if (attackerSide === S.player) S.damageDealt += attacker.atk;
  }
}
function playerAttack(target) {
  if (busy || S.over || selected === null) return;
  var attacker = S.player.board[selected];
  if (!attacker || !attacker.ready) { selected = null; render(); return; }
  var guards = guardsOf(S.foe);
  if (guards.length && (!target || !target.guard)) { toast("A Guard blocks the way!"); return; }
  attack(S.player, S.foe, attacker, target);
  if (!target) { floatText("foe-hero", "-" + attacker.atk); shake("foe-hero"); }
  selected = null; render(); checkEnd();
}

/* ---------------- AI ---------------- */
function foeTurn() {
  if (S.over) return;
  busy = true; banner("Captain Vex is plotting…"); render();
  draw(S.foe);
  var steps = [];
  /* play the most expensive affordable cards first */
  var guard = 0;
  while (guard++ < 8) {
    var best = -1;
    S.foe.hand.forEach(function (c, i) {
      if (c.cost <= S.foe.gale && (c.kind === "spell" || S.foe.board.length < MAX_BOARD)) {
        if (best < 0 || c.cost > S.foe.hand[best].cost) best = i;
      }
    });
    if (best < 0) break;
    var played = S.foe.hand[best];
    steps.push("Captain Vex plays " + played.name);
    playCard(S.foe, S.player, best);
    if (checkEnd(true)) return;
  }
  /* attack: trade into guards / lethal-looking creatures, else go face */
  S.foe.board.slice().forEach(function (c) {
    if (!c.ready || c.hp <= 0) return;
    var guards = guardsOf(S.player);
    var target = null;
    if (guards.length) target = guards[0];
    else {
      var juicy = S.player.board.filter(function (p) { return p.atk >= 3 && p.hp <= c.atk; });
      if (juicy.length && S.player.life > c.atk + 4) target = juicy[0];
    }
    steps.push(c.card.name + (target ? " strikes " + target.card.name : " strikes you for " + c.atk));
    attack(S.foe, S.player, c, target);
    if (!target) { floatText("player-hero", "-" + c.atk); shake("player-hero"); }
  });
  banner(steps.length ? steps[steps.length - 1] : "Captain Vex waits…");
  render();
  setTimeout(function () {
    busy = false;
    if (!checkEnd()) startRound(false);
  }, 850);
}
function endTurn() {
  if (busy || S.over) return;
  selected = null;
  S.player.board.forEach(function (c) { c.fresh = false; });
  foeTurn();
}

/* ---------------- end ---------------- */
function checkEnd(quiet) {
  if (S.foe.life <= 0 || S.player.life <= 0) {
    S.over = true; busy = false;
    var won = S.foe.life <= 0;
    $("end-title").textContent = won ? "VICTORY" : "DEFEAT";
    $("end-glyph").innerHTML = won ? "✦" : "☠";
    $("end-line").textContent = won
      ? "Captain Vex flees into the storm. The lighthouse burns gold again."
      : "The Gale Coast goes dark… this time. Shuffle up and duel again.";
    document.querySelector(".end-card").classList.toggle("lost", !won);
    $("end-stats").innerHTML =
      "Rounds survived <b>" + S.round + "</b> &middot; Damage dealt <b>" + S.damageDealt +
      "</b><br>Cards played <b>" + S.cardsPlayed + "</b> &middot; Your life <b>" +
      Math.max(0, S.player.life) + "</b> vs Vex <b>" + Math.max(0, S.foe.life) + "</b>";
    if (!quiet) setTimeout(function () { $("end-screen").classList.remove("hidden"); }, 650);
    else $("end-screen").classList.remove("hidden");
    render();
    return true;
  }
  return false;
}

/* ---------------- rendering ---------------- */
function energyHTML(side) {
  var out = "";
  for (var i = 0; i < side.maxGale; i++) out += i < side.gale ? "◆" : "<span class='spent'>◆</span>";
  return out || "<span class='spent'>◆</span>";
}
function cardHTML(card, opts) {
  opts = opts || {};
  var suit = SUITS[card.suit];
  var stats = card.kind === "creature"
    ? "<div class='stats'><span class='atk'>⚔ " + (opts.atk != null ? opts.atk : card.atk) + "</span>" +
      "<span class='hp" + (opts.hurt ? " hurt" : "") + "'>♥ " + (opts.hp != null ? opts.hp : card.hp) + "</span></div>"
    : "<div class='stats'><span></span><span class='hp'>✸</span></div>";
  return "<div class='cost'>" + card.cost + "</div>" +
    "<div class='cname'>" + card.name + "</div>" +
    "<div class='art'>" + card.art + "</div>" +
    "<div class='ctype s-" + card.suit + "'>" + suit.glyph + " " + suit.label + " " + card.kind + "</div>" +
    "<div class='ctext'>" + card.text + "</div>" + stats;
}
function render() {
  if (!S) return;
  $("foe-life").textContent = Math.max(0, S.foe.life);
  $("player-life").textContent = Math.max(0, S.player.life);
  $("foe-energy").innerHTML = energyHTML(S.foe);
  $("player-energy").innerHTML = energyHTML(S.player);
  $("foe-deck-count").textContent = S.foe.deck.length;
  $("player-deck-count").textContent = S.player.deck.length;
  $("score-round").textContent = S.round;
  $("score-damage").textContent = S.damageDealt;
  $("score-played").textContent = S.cardsPlayed;
  $("end-turn").disabled = busy || S.over;

  /* foe hand: face down, fanned */
  var fh = $("foe-hand"); fh.innerHTML = "";
  S.foe.hand.forEach(function (_, i) {
    var d = document.createElement("div"); d.className = "card-back";
    var mid = (S.foe.hand.length - 1) / 2;
    d.style.transform = "rotate(" + ((i - mid) * 5) + "deg) translateY(" + Math.abs(i - mid) * 4 + "px)";
    fh.appendChild(d);
  });

  /* boards */
  renderBoard($("foe-board"), S.foe, false);
  renderBoard($("player-board"), S.player, true);
  $("foe-hero").classList.toggle("targetable", selected !== null && !guardsOf(S.foe).length);

  /* player hand */
  var ph = $("player-hand"); ph.innerHTML = "";
  S.player.hand.forEach(function (card, i) {
    var d = document.createElement("div");
    var mid = (S.player.hand.length - 1) / 2;
    d.className = "card suit-" + card.suit + (card.cost > S.player.gale ? " unaffordable" : "");
    d.style.transform = "rotate(" + ((i - mid) * 4) + "deg) translateY(" + Math.abs(i - mid) * 5 + "px)";
    d.innerHTML = cardHTML(card) + "<span class='key-hint'>" + (i + 1) + "</span>";
    d.title = card.name + " — cost " + card.cost;
    d.addEventListener("click", function () { playerPlay(i); });
    ph.appendChild(d);
  });
}
function renderBoard(el, side, mine) {
  el.innerHTML = "";
  if (!side.board.length) {
    el.innerHTML = "<div class='lane-empty'>" + (mine ? "— your creatures will stand here —" : "— Vex's crew will stand here —") + "</div>";
    return;
  }
  side.board.forEach(function (c, i) {
    var d = document.createElement("div");
    var cls = "card creature suit-" + c.card.suit;
    if (mine && c.ready && !busy && !S.over) cls += " ready";
    if (mine && !c.ready) cls += " sleeping";
    if (mine && selected === i) cls += " selected";
    if (!mine && selected !== null) cls += " targetable";
    if (c.fresh) cls += " dealt";
    d.className = cls;
    d.innerHTML = (c.guard ? "<span class='guard-tag'>GUARD</span>" : "") +
      cardHTML(c.card, { atk: c.atk, hp: c.hp, hurt: c.hp < c.maxHp });
    d.title = c.card.name + " — " + c.atk + " attack, " + c.hp + " health" +
      (mine ? (c.ready ? ". Click, then click a target." : ". Wakes next round.") : "");
    d.addEventListener("click", function () {
      if (mine) {
        if (busy || S.over) return;
        if (!c.ready) { toast(c.card.name + " is still waking up"); return; }
        selected = (selected === i) ? null : i;
        banner(selected === null ? "Your move, duelist" : c.card.name + " — choose a target");
        render();
      } else if (selected !== null) {
        playerAttack(c);
      }
    });
    el.appendChild(d);
  });
}

/* ---------------- input ---------------- */
$("foe-hero").addEventListener("click", function () { if (selected !== null) playerAttack(null); });
$("end-turn").addEventListener("click", endTurn);
$("start-btn").addEventListener("click", function () {
  $("title-screen").classList.add("hidden");
  newGame();
  toast("Round 1 — play a card!");
});
$("again-btn").addEventListener("click", function () {
  $("end-screen").classList.add("hidden");
  newGame();
});
document.addEventListener("keydown", function (e) {
  if (!$("title-screen").classList.contains("hidden")) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("start-btn").click(); }
    return;
  }
  if (!$("end-screen").classList.contains("hidden")) {
    if (e.key === "Enter" || e.key === "r" || e.key === "R") $("again-btn").click();
    return;
  }
  if (e.key >= "1" && e.key <= "7") playerPlay(parseInt(e.key, 10) - 1);
  else if (e.key === " ") { e.preventDefault(); endTurn(); }
  else if (e.key === "r" || e.key === "R") { newGame(); toast("A fresh duel!"); }
  else if (e.key === "Escape") { selected = null; render(); }
  else if (e.key === "Enter" && selected !== null) playerAttack(null);
});

/* ---------------- staged scenes (screenshots / demo) ----------------
   ?scene=table|win|loss renders a real mid-/end-game state through the
   same render path a player sees; plain play needs no parameter. */
function stage(scene) {
  newGame();
  $("title-screen").classList.add("hidden");
  var byId = function (id) { return CARD_POOL.filter(function (c) { return c.id === id; })[0]; };
  S.round = 6; S.damageDealt = 14; S.cardsPlayed = 9;
  S.player.life = 14; S.foe.life = 9;
  S.player.maxGale = 6; S.player.gale = 4;
  S.foe.maxGale = 6; S.foe.gale = 1;
  S.player.board = []; S.foe.board = [];
  summon(S.player, byId("briar-stag")).ready = true;
  summon(S.player, byId("ash-hound")).ready = true;
  var rider = summon(S.player, byId("comet-rider")); rider.ready = true; rider.hp = 2;
  summon(S.foe, byId("reef-knight")).ready = false;
  var imp = summon(S.foe, byId("cinder-imp")); imp.ready = false;
  summon(S.foe, byId("thorn-squire")).ready = false;
  S.player.hand = [byId("falling-star"), byId("tide-sprite"), byId("magma-golem"), byId("healing-rain"), byId("star-duelist")];
  S.foe.hand = [byId("ember-volley"), byId("reef-knight"), byId("second-wind"), byId("ash-hound")];
  S.player.deck = S.player.deck.slice(0, 13); S.foe.deck = S.foe.deck.slice(0, 12);
  S.player.board.concat(S.foe.board).forEach(function (c) { c.fresh = false; });
  selected = 1;
  banner("Ash Hound — choose a target");
  if (scene === "win") { S.foe.life = 0; selected = null; checkEnd(true); }
  if (scene === "loss") { S.player.life = 0; S.foe.life = 7; selected = null; checkEnd(true); }
  render();
}
var scene = params.get("scene");
if (scene === "table" || scene === "win" || scene === "loss") stage(scene);
else { newGame(); render(); } /* title screen sits over a dealt table */
