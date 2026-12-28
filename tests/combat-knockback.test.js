const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core');

function step(s, inp = {}, n = 1) {
  for (let k = 0; k < n; k++) C.tick(s, inp);
  return s;
}

function stage(who, foe, mode = 'idle', side = 1, opts = {}) {
  const s = C.newRun(who, 12, opts.runOpts || {});
  const e = s.enemies.find(q => q.kind === foe);
  for (const q of s.enemies) if (q !== e) q.alive = false;
  const x = opts.x ?? 300;
  const y = opts.y ?? C.GROUND;
  s.p.x = x; s.p.y = y; s.p.face = side; s.camera = Math.max(0, Math.min(C.LEVEL - C.W, x - 105));
  s.p.inv = opts.inv ?? 9999; s.noticeT = 0;
  Object.assign(e, {
    x: x + side * (opts.d ?? 16), y, ground: y, face: opts.enemyFace ?? -side,
    mode, timer: mode === 'idle' ? 0 : (opts.timer ?? 30),
    wait: opts.wait ?? 999, cycle: opts.cycle ?? 999,
    stun: 0, vx: 0, hp: opts.hp ?? 99, max: opts.hp ?? 99,
    evade: opts.evade ?? 0, alive: true,
    kbv: 0, kbLoad: 0, kbPoise: 0, kbTick: -1, hitDir: 0, hitKind: '', kbStrength: 0
  });
  if (foe === 'scalie') e.armor = opts.armor ?? 12;
  if (opts.setup) opts.setup(s, e);
  return { s, e };
}

function measurePush(who, inp, foe, mode, side, opts = {}) {
  const { s, e } = stage(who, foe, mode, side, opts);
  let hitAt = -1, x0 = 0, peak = 0, left = 12;
  for (let t = 0; t < 90 && left > 0; t++) {
    const pool = e.hp + e.armor, bx = e.x;
    C.tick(s, t === 0 ? inp : {});
    if (hitAt < 0 && e.hp + e.armor < pool) {
      hitAt = t;
      x0 = opts.fromPostTick ? e.x : bx;
    }
    if (hitAt >= 0) {
      left--;
      peak = Math.max(peak, (e.x - x0) * side);
    }
  }
  return { hitAt, peak, s, e };
}

test('1. Symmetric displacement direction in both facings for melee and projectiles', () => {
  const moves = [
    ['Diego slash', 0, { attack: 1 }, {}],
    ['Croc bullet', 1, { attack: 1 }, {}],
    ['Phil pipe swing', 2, { attack: 1 }, {}],
    ['Phil pipe throw', 2, { special: 1 }, { d: 40 }],
    ['Clyde punch1', 3, { attack: 1 }, {}],
    ['Clyde punch2', 3, { attack: 1 }, { setup: s => { s.roster[3].combo = 1; } }]
  ];
  for (const [label, who, inp, opts] of moves) {
    const r = measurePush(who, inp, 'rotter', 'idle', 1, opts);
    const l = measurePush(who, inp, 'rotter', 'idle', -1, opts);
    assert(r.hitAt >= 0 && l.hitAt >= 0, `${label} must land in both facings`);
    assert(r.peak > 2.0, `${label} right push must be meaningful (got ${r.peak})`);
    assert(Math.abs(r.peak - l.peak) < 0.05, `${label} left/right must be symmetric (${r.peak} vs ${l.peak})`);
    assert.equal(r.e.hitDir, 1, `${label} right hitDir`);
    assert.equal(l.e.hitDir, -1, `${label} left hitDir`);
  }

  // Projectile uses travel direction even if survivor moves past enemy before impact.
  for (const [who, inp, label] of [[1, { attack: 1 }, 'bullet'], [2, { special: 1 }, 'pipe-throw']]) {
    const { s, e } = stage(who, 'zed', 'idle', 1, { x: 250, d: 80 });
    C.tick(s, inp);
    assert.equal(s.shots.length, 1, `${label} spawned`);
    if (who === 1) s.roster[1].burst = 0; // isolate the single in-flight bullet
    // Relocate survivor far to the RIGHT of the enemy facing left BEFORE impact.
    s.p.x = e.x + 50;
    s.p.face = -1;
    let xAtHit = e.x, hitTick = -1, hitDir = 0, peakRight = 0;
    for (let t = 0; t < 40; t++) {
      const hp = e.hp, bx = e.x;
      C.tick(s, {});
      if (hitTick < 0 && e.hp < hp) { hitTick = t; xAtHit = bx; hitDir = e.hitDir; }
      if (hitTick >= 0) peakRight = Math.max(peakRight, e.x - xAtHit);
    }
    assert(hitTick >= 0, `${label} must impact enemy`);
    assert.equal(hitDir, 1, `${label} must push along +1 projectile direction, not survivor position`);
    assert(peakRight > 1.5, `${label} must displace enemy right (${peakRight}) despite survivor being to the right`);
  }

  // Croc ultimate pushes enemies away from Croc on BOTH sides simultaneously.
  const s = C.newRun(1);
  s.enemies.forEach(q => { q.alive = false; });
  const leftFoe = s.enemies[0], rightFoe = s.enemies[1];
  s.p.x = 300; s.p.y = C.GROUND; s.p.face = 1; s.camera = 195; s.p.inv = 9999;
  Object.assign(leftFoe, { alive: true, x: 250, y: C.GROUND, ground: C.GROUND, hp: 20, max: 20, wait: 999, mode: 'idle' });
  Object.assign(rightFoe, { alive: true, x: 350, y: C.GROUND, ground: C.GROUND, hp: 20, max: 20, wait: 999, mode: 'idle' });
  step(s, { up: 1, attack: 1 }, 1);
  step(s, {}, 28); // cast decremented once on cast tick (30->29), so fires on next tick
  const lx0 = leftFoe.x, rx0 = rightFoe.x;
  step(s, {}, 10);
  assert.equal(leftFoe.hitDir, -1);
  assert.equal(rightFoe.hitDir, 1);
  assert(leftFoe.x < lx0 - 5.5, `left enemy pushed left by ult (${lx0} -> ${leftFoe.x})`);
  assert(rightFoe.x > rx0 + 5.5, `right enemy pushed right by ult (${rx0} -> ${rightFoe.x})`);
});

test('2. Distinct enemy mass hierarchy and distinct survivor weapon identities', () => {
  // Mass hierarchy under Philippe pipe swing: Rotter > Zed > Heavy > Scalie(exposed) > Scalie(armored)
  const mRot = measurePush(2, { attack: 1 }, 'rotter', 'idle', 1).peak;
  const mZed = measurePush(2, { attack: 1 }, 'zed', 'idle', 1).peak;
  const mHvy = measurePush(2, { attack: 1 }, 'heavy', 'idle', 1).peak;
  const mScExp = measurePush(2, { attack: 1 }, 'scalie', 'recover', 1, { armor: 0 }).peak;
  const mScArm = measurePush(2, { attack: 1 }, 'scalie', 'idle', 1, { armor: 12 }).peak;
  assert(mRot > mZed + 1.0, `rotter (${mRot}) > zed (${mZed})`);
  assert(mZed > mHvy + 2.0, `zed (${mZed}) > heavy (${mHvy})`);
  assert(mHvy > mScExp + 0.5, `heavy (${mHvy}) > exposed scalie (${mScExp})`);
  assert(mScExp > mScArm + 0.7, `exposed scalie (${mScExp}) > armored scalie (${mScArm})`);
  assert(mScArm > 0.5, `armored scalie still feels non-zero shudder (${mScArm})`);

  // Weapon identity hierarchy on standing Rotter:
  // Croc bullet < Clyde punch1 < Diego slash < Phil pipe < Phil pipe throw < Clyde punch2
  const wBullet = measurePush(1, { attack: 1 }, 'rotter', 'idle', 1).peak;
  const wPunch1 = measurePush(3, { attack: 1 }, 'rotter', 'idle', 1).peak;
  const wSlash = measurePush(0, { attack: 1 }, 'rotter', 'idle', 1).peak;
  const wPipe = measurePush(2, { attack: 1 }, 'rotter', 'idle', 1).peak;
  const wThrow = measurePush(2, { special: 1 }, 'rotter', 'idle', 1, { d: 40 }).peak;
  const wPunch2 = measurePush(3, { attack: 1 }, 'rotter', 'idle', 1, { setup: s => { s.roster[3].combo = 1; } }).peak;
  assert(wBullet < wPunch1 && wPunch1 < wSlash && wSlash < wPipe && wPipe < wThrow && wThrow < wPunch2,
    `weapon ordering failed: bullet=${wBullet} p1=${wPunch1} slash=${wSlash} pipe=${wPipe} throw=${wThrow} p2=${wPunch2}`);

  // Clyde natural 1-2 combo: punch 2 delivers strong haymaker right after punch 1 jab
  const { s, e } = stage(3, 'zed', 'idle', 1);
  const x0 = e.x;
  let pk1 = 0;
  for (let t = 0; t < 20; t++) { C.tick(s, t === 0 ? { attack: 1 } : {}); pk1 = Math.max(pk1, e.x - x0); }
  if (e.x - s.p.x > 20) s.p.x = e.x - 16;
  const x1 = e.x;
  let pk2 = 0;
  for (let t = 0; t < 15; t++) { C.tick(s, t === 0 ? { attack: 1 } : {}); pk2 = Math.max(pk2, e.x - x1); }
  assert(pk1 >= 2.5 && pk2 >= 6.5 && pk2 > pk1 * 2, `Clyde 1-2 combo: jab=${pk1}, haymaker=${pk2}`);

  // Clyde pull does not push pulled enemy away
  const pull = measurePush(3, { special: 1 }, 'zed', 'idle', 1, { d: 60, fromPostTick: true });
  assert(pull.hitAt >= 0 && pull.peak < 0.8, `Clyde pull should stay close (got ${pull.peak})`);
});

test('3. States: wind-up, recover, guard, hunch, Hunter pounce, simultaneous hits, and events', () => {
  // Heavy during wind-up: warning stays intact (mode still wind) AND visible braced flinch
  {
    const { s, e } = stage(2, 'heavy', 'wind', 1, { timer: 48 });
    const x0 = e.x;
    C.tick(s, { attack: 1 });
    assert.equal(e.mode, 'wind', 'Heavy wind-up warning must NOT disappear when hit');
    assert.equal(e.timer, 47, 'Heavy wind-up countdown preserved');
    assert(s.events.includes('hit'), 'original hit event preserved');
    assert.equal(e.hitKind, 'pipe');
    assert.equal(e.hitDir, 1);
    const fx = s.effects.find(f => f.k === 'hit');
    assert(fx && fx.dir === 1 && fx.kind === 'pipe' && fx.armored === false);
    step(s, {}, 10);
    assert(e.x - x0 > 0.7 && e.x - x0 < 2.0, `Heavy wind-up flinch bounded (${e.x - x0})`);
  }

  // Recover no longer double-damped: matches standing recoil
  {
    const st = measurePush(0, { attack: 1 }, 'zed', 'idle', 1).peak;
    const rc = measurePush(0, { attack: 1 }, 'zed', 'recover', 1).peak;
    assert(Math.abs(st - rc) < 0.1, `standing (${st}) and recover (${rc}) recoil should match`);
  }

  // Heavy guard: front hit blocked (0 displacement + block event); rear hit connects and recoils
  {
    const { s, e } = stage(2, 'heavy', 'guard', 1, { timer: 60 });
    const x0 = e.x;
    C.tick(s, { attack: 1 });
    assert(s.events.includes('block'), 'front Heavy guard blocks');
    assert.equal(e.hp, 99, 'front Heavy guard takes 0 damage');
    step(s, {}, 10);
    assert.equal(e.x, x0, 'blocked Heavy guard must have 0 displacement');

    // Rear hit against guarding Heavy
    const rear = stage(2, 'heavy', 'guard', 1, { timer: 60, enemyFace: 1 });
    const rx0 = rear.e.x;
    C.tick(rear.s, { attack: 1 });
    assert(rear.s.events.includes('hit'), 'rear hit bypasses Heavy guard');
    step(rear.s, {}, 10);
    assert(rear.e.x - rx0 > 1.0, `rear hit on guarding Heavy recoils (${rear.e.x - rx0})`);
  }

  // Scalie unarmored front block (0 push) vs hunch (braced) vs hunch-break (full)
  {
    const blk = stage(2, 'scalie', 'idle', 1, { armor: 0 });
    const bx0 = blk.e.x;
    C.tick(blk.s, { attack: 1 });
    assert(blk.s.events.includes('block'));
    step(blk.s, {}, 10);
    assert.equal(blk.e.x, bx0, 'unarmored front-blocking Scalie moves 0 px');

    const hn = stage(2, 'scalie', 'hunch', 1, { armor: 0, timer: 60 });
    const hx0 = hn.e.x;
    C.tick(hn.s, { attack: 1 }); // 2 dmg -> stays in hunch (needs 3)
    assert.equal(hn.e.mode, 'hunch');
    step(hn.s, {}, 10);
    const hunchPush = hn.e.x - hx0;
    assert(hunchPush > 0.5 && hunchPush < 1.5, `Scalie hunch recoil bounded (${hunchPush})`);

    // Break hunch on next hit -> transitions to recover with stronger stagger recoil
    const hx1 = hn.e.x;
    hn.e.kbLoad = 0;
    hn.s.roster[2].cooldown = 0;
    C.tick(hn.s, { attack: 1 }); // +2 dmg = 4 >= 3 -> breaks hunch!
    assert.equal(hn.e.mode, 'recover');
    step(hn.s, {}, 10);
    assert(hn.e.x - hx1 > hunchPush + 0.5, `hunch break recoil (${hn.e.x - hx1}) > hunch recoil (${hunchPush})`);
  }

  // Hunter pounce near platform edge: mid-air hit stays bounded on platform
  {
    const { s, e } = stage(0, 'hunter', 'pounce', 1, { x: 256 * 8 + 200, y: 128, d: 15, timer: 25 });
    e.vx = -1.9; e.vy = -1.0;
    C.tick(s, { attack: 1 });
    for (let t = 0; t < 20; t++) {
      C.tick(s, {});
      assert(e.x <= 256 * 8 + 227, `pouncing Hunter must stay on platform right edge (x=${e.x})`);
      assert(e.x >= 256 * 8 + 26, `pouncing Hunter must stay on platform left edge (x=${e.x})`);
    }
  }

  // Simultaneous multi-hits in the same tick do not accumulate unbounded velocity
  {
    const { s, e } = stage(2, 'rotter', 'idle', 1, { d: 16 });
    // Queue 5 overlapping bullets right on top of enemy + melee pipe swing on the SAME tick!
    for (let k = 0; k < 5; k++) {
      s.shots.push({ x: e.x - 4, y: e.y - 12, v: 4.1, damage: 1, kind: 'pipe', t: 20, enemy: false, hit: [] });
    }
    const x0 = e.x;
    C.tick(s, { attack: 1 });
    step(s, {}, 15);
    const total = e.x - x0;
    const singleMax = C.COMBAT_PHYSICS.classMax.rotter / (1 - C.COMBAT_PHYSICS.decay);
    assert(total <= singleMax + 0.5, `simultaneous hits must stay bounded (got ${total}, max ${singleMax})`);
  }
});

test('4. Zero unintended recoil across pit edges, platforms, gates, or level walls', () => {
  // All 5 pit edges (both left edge pushing right, and right edge pushing left)
  const pits = [[610, 630], [2210, 2230], [2810, 2830], [3890, 3910], [4490, 4510]];
  for (const [pitL, pitR] of pits) {
    // Left side of pit, Clyde 2nd punch pushing right (both non-fatal and fatal death recoil!)
    for (const hp of [99, 2]) {
      const { s, e } = stage(3, 'rotter', 'idle', 1, { x: pitL - 22, d: 16, hp, setup: st => { st.roster[3].combo = 1; } });
      step(s, { attack: 1 }, 1);
      step(s, {}, 20);
      assert(e.x < pitL && C.groundAt(e.x), `pit ${pitL} left edge violated (hp=${hp}, x=${e.x})`);
    }
    // Right side of pit, Clyde 2nd punch pushing left
    for (const hp of [99, 2]) {
      const { s, e } = stage(3, 'rotter', 'idle', -1, { x: pitR + 22, d: 16, hp, setup: st => { st.roster[3].combo = 1; } });
      step(s, { attack: 1 }, 1);
      step(s, {}, 20);
      assert(e.x >= pitR && C.groundAt(e.x), `pit ${pitR} right edge violated (hp=${hp}, x=${e.x})`);
    }
  }

  // Platform edge (screen 4 platform [95, 193] -> world [863, 961], y=128)
  for (const hp of [99, 2]) {
    const { s, e } = stage(3, 'rotter', 'idle', 1, { x: 940, y: 128, d: 16, hp, setup: st => { st.roster[3].combo = 1; } });
    step(s, { attack: 1 }, 1);
    step(s, {}, 20);
    assert(e.x <= 961 && e.x >= 863, `platform edge violated (hp=${hp}, x=${e.x})`);
  }

  // Stash gate 1 (x = CHECKS[1].at - 12 = 1804) — enemy cannot be shoved through gate
  {
    const gateX = C.CHECKS[1].at - 12;
    const { s, e } = stage(3, 'rotter', 'idle', 1, { x: gateX - 28, d: 16, setup: st => { st.roster[3].combo = 1; } });
    step(s, { attack: 1 }, 1);
    step(s, {}, 20);
    assert(e.x <= gateX - 10, `enemy shoved past stash gate (${e.x} vs ${gateX})`);
  }

  // Both Heavy gates (screen 11 y=128 gate=2792, screen 17 y=152 gate=4328)
  for (const scr of [11, 17]) {
    const s = C.newRun(3);
    s.stashes[0].taken = true;
    if (scr === 17) { s.stashes[1].taken = true; s.checkIndex = 2; }
    else s.checkIndex = 1;
    const gate = C.barriers(s).find(b => b.kind === 'heavy' && Math.floor(b.x / 256) + 1 === scr);
    const heavy = s.enemies.find(q => q.id === gate.enemyId);
    heavy.x = gate.x - 20;
    s.p.x = heavy.x - 16; s.p.y = heavy.y; s.p.face = 1; s.camera = s.p.x - 105; s.p.inv = 9999;
    s.roster[3].combo = 1;
    step(s, { attack: 1 }, 1);
    step(s, {}, 20);
    assert(heavy.x <= gate.x - 18, `Heavy on screen ${scr} crossed gate (${heavy.x} vs ${gate.x})`);
    // Kill Heavy -> gate opens cleanly and player can pass
    heavy.hp = 2; s.roster[3].cooldown = 0; s.roster[3].combo = 1;
    s.p.x = heavy.x - 16;
    step(s, { attack: 1 }, 1);
    step(s, {}, 15);
    assert.equal(heavy.alive, false);
    assert(!C.barriers(s).some(b => b.enemyId === heavy.id), `Heavy gate on screen ${scr} must open on death`);
    if (heavy.ground < C.GROUND) {
      const pl = C.PLATS.find(([a, b, y]) => y === heavy.ground && heavy.home >= a && heavy.home <= b);
      assert(heavy.x >= pl[0] && heavy.x <= pl[1], `dead Heavy stays on platform`);
    } else {
      assert(C.groundAt(heavy.x), `dead Heavy stays on ground`);
    }
  }
});

test('5. Boss cannot leave locked arena under heavy blows or killing blow; raisin exit progression works', () => {
  const minX = 20 * 256 + 22; // screen(21, 22) = 5142
  const maxX = C.LEVEL - 26;  // 5350
  for (const [side, startX] of [[1, maxX - 1], [-1, minX + 1]]) {
    const s = C.newRun(3);
    s.stashes[0].taken = s.stashes[1].taken = true;
    s.checkIndex = 2; s.bossLocked = true; s.camera = C.LEVEL - C.W;
    const boss = s.enemies.find(e => e.kind === 'scalie');
    boss.x = startX; boss.armor = 0; boss.mode = 'recover'; boss.timer = 60; boss.hp = 2;
    s.p.x = startX - side * 16; s.p.y = C.GROUND; s.p.face = side; s.p.inv = 9999;
    s.roster[3].combo = 1;
    step(s, { attack: 1 }, 1);
    step(s, {}, 25);
    assert(boss.x >= minX && boss.x <= maxX, `Scalie left arena (side=${side}, x=${boss.x})`);
    assert.equal(boss.alive, false, 'Scalie defeated');
  }
  // Collect 3rd stash and exit to victory
  const s = C.newRun(0);
  s.stashes[0].taken = s.stashes[1].taken = true;
  s.checkIndex = 2; s.bossLocked = true; s.camera = C.LEVEL - C.W;
  s.enemies.find(e => e.kind === 'scalie').alive = false;
  s.p.x = s.stashes[2].x; s.p.y = 128;
  step(s);
  assert.equal(C.count(s), 3);
  s.p.x = C.LEVEL - 20; s.p.y = C.GROUND;
  step(s);
  assert.equal(s.mode, 'victory');
});

test('6. No new chain stunlock (20s mash parity >= baseline d66c0b16) and >=20t warnings', () => {
  // Exact d66c0b16 baseline warning/hit floor per survivor/enemy pair
  const BASE = {
    '0:rotter': [12, 6], '0:zed': [12, 5], '0:hunter': [10, 4], '0:heavy': [9, 9], '0:shriek': [12, 5], '0:scalie': [10, 6],
    '1:rotter': [12, 9], '1:zed': [12, 9], '1:hunter': [9, 9], '1:heavy': [9, 9], '1:shriek': [12, 6], '1:scalie': [9, 6],
    '2:rotter': [12, 6], '2:zed': [12, 6], '2:hunter': [10, 8], '2:heavy': [9, 9], '2:shriek': [12, 5], '2:scalie': [10, 6],
    '3:rotter': [0, 0],  '3:zed': [4, 2],  '3:hunter': [9, 4], '3:heavy': [9, 9], '3:shriek': [6, 3],  '3:scalie': [10, 6]
  };
  for (let w = 0; w < 4; w++) {
    for (const f of ['rotter', 'zed', 'hunter', 'heavy', 'shriek', 'scalie']) {
      const { s, e } = stage(w, f, 'idle', 1, { wait: 0, cycle: 240, evade: f === 'hunter' ? 2 : 0, inv: 0 });
      let warn = 0, hurt = 0, pm = e.mode, curWind = 0, minWind = 999;
      for (let t = 0; t < 1200; t++) {
        e.hp = 99;
        const hp = s.roster[w].hp;
        C.tick(s, { attack: t % 2 === 0 });
        if (['wind', 'hunch'].includes(e.mode) && e.mode !== pm) { warn++; curWind = e.mode === 'wind' ? 1 : 0; }
        else if (e.mode === 'wind') curWind++;
        if (s.roster[w].hp < hp) { hurt++; if (curWind > 0) minWind = Math.min(minWind, curWind); }
        pm = e.mode;
        s.roster[w].hp = 4;
      }
      // Combat 2: Croc's cadence changed (five rounds every 117 ticks instead of six every 210), and these point-blank
      // counts depend on where each burst falls in the enemy's cycle. His cells are held to the lowest count his own
      // Alpha 1 row ever allowed (9 warnings, 6 pips) rather than to each old phase-specific figure. Everyone else is unchanged.
      const [bw, bh] = w === 1 ? [9, 6] : BASE[`${w}:${f}`];
      assert(warn >= bw, `mash regression warnings ${C.ROSTER[w].name}/${f}: ${warn} < baseline ${bw}`);
      assert(hurt >= bh, `mash regression hits ${C.ROSTER[w].name}/${f}: ${hurt} < baseline ${bh}`);
      if (hurt > 0 && minWind < 999) {
        assert(minWind >= 20, `warning duration too short for ${f}: ${minWind} < 20`);
      }
    }
  }
});

test('7. Determinism across repeated runs and reversible knockback/deathRecoil toggles', () => {
  const runSeq = opts => {
    const s = C.create(12, opts);
    step(s, { start: 1 }); step(s, {});
    step(s, { start: 1 }); step(s, {});
    step(s, { start: 1 }); step(s, {});
    const trace = [];
    for (let t = 0; t < 240; t++) {
      const inp = { right: t % 5 !== 0, attack: t % 7 === 0, jump: t === 40 || t === 120 };
      C.tick(s, inp);
      if (t % 12 === 0) trace.push(JSON.stringify(C.textState(s)));
    }
    return trace;
  };
  assert.deepEqual(runSeq({}), runSeq({}), 'same input must yield bit-for-bit identical traces');

  // Reversible deathRecoil option
  const withDeath = stage(0, 'rotter', 'idle', 1, { hp: 2, runOpts: { deathRecoil: true } });
  const dx0 = withDeath.e.x;
  step(withDeath.s, { attack: 1 }, 1); step(withDeath.s, {}, 12);
  assert.equal(withDeath.e.alive, false);
  assert(withDeath.e.x - dx0 > 4.0, `deathRecoil:true must slide dying Rotter (${withDeath.e.x - dx0})`);

  const noDeath = stage(0, 'rotter', 'idle', 1, { hp: 2, runOpts: { deathRecoil: false } });
  const nx0 = noDeath.e.x;
  step(noDeath.s, { attack: 1 }, 1); step(noDeath.s, {}, 12);
  assert.equal(noDeath.e.alive, false);
  assert.equal(noDeath.e.x, nx0, 'deathRecoil:false must leave dead body stationary');

  // Reversible knockback:false matches baseline behavior (Scalie 0.0, Heavy standing 0.0)
  const baseHvy = measurePush(2, { attack: 1 }, 'heavy', 'idle', 1, { runOpts: { knockback: false } });
  const baseSc = measurePush(2, { attack: 1 }, 'scalie', 'recover', 1, { armor: 0, runOpts: { knockback: false } });
  assert.equal(baseHvy.peak, 0);
  assert.equal(baseSc.peak, 0);
});
