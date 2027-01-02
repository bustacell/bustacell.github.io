/* The backstage tour: seven maps, their cues, and a shareable state in the address (#map=…&cue=…).
 * Every number in `facts` was read from the map files. Lamps, colours, streaks and outlines are drawn for this page. */
(() => {
  'use strict';
  const { Stage, mix, RAD } = window.AssaultStage;
  const $ = (s, r = document) => r.querySelector(s);
  const FILM = 'https://www.youtube.com/watch?v=MybWXW3sUiw';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const COP = [1, .55, .25], CYA = [.32, .8, 1], RED = [1, .28, .2], GRN = [.25, .9, .6], PALE = [.85, .9, 1];
  const a4 = (c, a) => [...c, a];
  const ease = (t) => t * t * (3 - 2 * t);
  const lerp3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const add = (a, b) => a.map((v, i) => v + b[i]);

  /* ---------- small drawing helpers ---------- */
  const dashed = (a, b, c, n = 40, w = 2, top = true) => Array.from({ length: n }, (_, i) => [lerp3(a, b, i / n), lerp3(a, b, (i + .55) / n), c, w, top]);
  const ring = (p, r, c, w = 2, top = true, n = 36) => Array.from({ length: n }, (_, i) => { const f = (k) => [p[0] + r * Math.cos(k / n * 2 * Math.PI), p[1] + r * Math.sin(k / n * 2 * Math.PI), p[2]]; return [f(i), f(i + 1), c, w, top]; });
  const box = (lo, hi, c, w = 2, top = true) => { const o = []; for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) { const f = (k) => [k & 1 ? hi[0] : lo[0], k & 2 ? hi[1] : lo[1], k & 4 ? hi[2] : lo[2]]; o.push([f(i), f(i | b), c, w, top]); } return o; };

  /* ---------- HiSpeed ---------- */
  const ROOF = { t: [7000, 20, 255], d: 2455, az: -2.6, el: 2.1, fov: 84 };
  const VOID = { t: [6500, 0, 150], d: 13200, az: -35, el: 17, fov: 55 };
  const rand = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const WIND = [...Array(90)].map(() => [rand() * 9000, -260 + rand() * 520, 340 + rand() * 330, rand()]).map((p) => ({ p, v: 200, c: COP }))
    .concat([...Array(190)].map(() => [rand() * 9000, -1380 + rand() * 1000, -470 + rand() * 560, rand()]).map((p) => ({ p, v: 4000, c: CYA })));
  const windLines = (t) => WIND.map(({ p, v, c }) => { const x = 3000 + ((p[0] - v * t) % 9000 + 9000) % 9000, L = v > 1000 ? 620 : 31, f = Math.min(1, (x - 3000) / 900, (12000 - x) / 900); return [[x, p[1], p[2]], [x + L * (.7 + .6 * p[3]), p[1], p[2]], a4(c, .85 * Math.max(0, f)), v > 1000 ? 2 : 3, false]; });
  const H0 = [-3872, 2384, 864], H1 = [20832, -672, 864];
  const heli = (p) => { const o = ring([p[0], p[1], p[2] + 230], 720, a4(COP, .95), 2.5); const a = (x, y, z) => [p[0] + x, p[1] + y, p[2] + z];
    return o.concat(box(a(-330, -150, -210), a(330, 150, 130), a4(COP, 1), 2.5), [[a(-330, 0, 40), a(-1150, 0, 120), a4(COP, 1), 3.5, true], [a(-1150, 0, 20), a(-1150, 0, 330), a4(COP, 1), 3, true], [a(0, 0, 130), a(0, 0, 230), a4(COP, 1), 3, true]]); };

  /* ---------- Overlord ---------- */
  const CHARGES = [[-4880, -6286, -594], [-4795, -6315, -484], [-4749, -6277, -588], [-4884, -6383, -638], [-4176, -5921, -423], [-4936, -6277, -608], [-4128, -5845, -387], [-4894, -6235, -613]];
  const ENDCAM = [-5403, -6785, -171], REAL = [921, -3760, -430], DOUBLE = [-4720, -6464, -480];
  const frustum = (() => { const p = -6768 / 32768 * Math.PI, y = 9400 / 32768 * Math.PI, f = [Math.cos(p) * Math.cos(y), Math.cos(p) * Math.sin(y), Math.sin(p)], r = [-Math.sin(y), Math.cos(y), 0], u = [-Math.sin(p) * Math.cos(y), -Math.sin(p) * Math.sin(y), Math.cos(p)];
    const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ENDCAM.map((v, i) => v + 900 * (f[i] + r[i] * .8 * a + u[i] * .45 * b))); return k.flatMap((q, i) => [[ENDCAM, q, a4(CYA, .9), 2, true], [q, k[(i + 1) % 4], a4(CYA, .9), 2, true]]); })();
  const SPK = [[398, 1782, -1688], [380, 1887, -1688], [420, 1989, -1688], [446, 2107, -1688]];
  const glow = (ps, c, r, a = 1) => ps.map((p) => [p, r, a4(c, a)]);

  /* ---------- OceanFloor ---------- */
  const TERM = [[-1494, 1445, 353], [-146, 0, 67], [147, 0, 65], [1586, 675, 7]], HELL = [2969, 5861, -8729], QCAM = [2974, 5447, -8695];
  const sheet = (t) => { /* 6 s; centre moves by (112, 96, -80), roll 61.9° -> 5.6° */
    const k = ease(t), c = lerp3([2224, 6064, -8944], [2336, 6160, -9024], k), a = mix(61.875, 5.625, k) * RAD, dx = 1024 * Math.cos(a), dz = 1024 * Math.sin(a);
    return { a: a / RAD, c, p: [[c[0] - dx, c[1] - 1024, c[2] + dz], [c[0] - dx, c[1] + 1024, c[2] + dz], [c[0] + dx, c[1] + 1024, c[2] - dz], [c[0] + dx, c[1] - 1024, c[2] - dz]] }; };

  /* ---------- Guardia ---------- */
  const TAGS = {
    mikeisagoon: { p: [-2368, 2544, 128], n: 'The garage door', x: 'The switch calls “mikeisagoon” and the door rises 504 units in four seconds.', from: [-2323, 2975, 279] },
    mojobaby: { p: [-2990, 2701, 49], n: 'The tank turret', x: 'The last objective. Two triggers next to the tank call the same name.' },
    portishead: { p: [-3271, 2095, 280], n: 'The final camera', x: 'The camera that shows the explosion when the attackers win.' },
    lickbird: { p: [208, 1592, -30], n: 'The fuse', x: 'Shoot it, and it calls “byebyebirdie”.', to: [208, 1592, -728] },
    byebyebirdie: { p: [208, 1592, -728], n: 'What the fuse sets off', x: 'The name belongs to a small block that rises 668 units in two seconds, and to a dispatcher next to it.', from: [208, 1592, -30] },
    concreteblonde: { p: [18, -284, 0], n: 'A sliding door', x: 'Two halves, each slides 76 units aside in a quarter of a second.' },
    wallholio: { p: [232, 1360, 120], n: 'The wall that blows open', x: 'Eleven explosions, an earthquake, a breaking wall and the wall itself all listen to this name.' },
  };

  /* ---------- Mazon and Frigate guard posts ---------- */
  const POSTS = {
    chain1: [[3119, -2335, 466], [3124, -2194, 466], [2967, -2617, 464], [3093, -2919, 466], [2965, -2747, 464], [2854, -2165, 466], [3025, -2362, 58]],
    chain2: [[2716, -2526, 50], [3042, -2512, 464], [3443, -2580, 467], [2735, -2075, 466], [3244, -2227, 50], [3521, -2159, 467], [3735, -2339, 50]],
    front: [[2289, 720, 18], [3253, 7, 249], [3038, 543, 530], [2270, -717, 18]],
    reactor: [[3935, -162, 527], [3919, 197, 527], [2909, 1677, 527], [3717, 1657, 527], [3734, 1403, 527], [4114, -182, 530]],
    crystal: [[5916, 1, 50], [6043, 246, 530], [5960, -89, 50], [5972, 90, 50], [6053, -228, 530]],
  };
  const GOALS = {
    chain1: { n: 'Chain 1', tag: 'Fortchain1', p: [2881, -2126, 210] }, chain2: { n: 'Chain 2', tag: 'Fortchain2', p: [3522, -2132, 210] },
    front: { n: 'The front doors', tag: 'Frontdoorfort', p: [1697, -22, 71] }, reactor: { n: 'Reactor Room doors', tag: 'FortStandard', p: [4267, -21, 511] },
    crystal: { n: 'The crystal', tag: 'FortStCrystal', p: [5632, -1, 578] },
  };
  const FRPOSTS = [[344, 616, 434], [140, 622, 434], [792, 248, 178], [-24, -148, 948], [-39, -331, 946], [-929, 91, -144], [-23, 37, 948], [-60, 239, 178], [-1778, 67, 178], [-1777, 162, 178], [-678, 83, 303], [-254, -329, 665], [-259, 254, 665], [-1677, -218, 165], [199, 524, 178]];
  const WALK = [-21, 633, 434];

  const MAPS = [
    { id: 'as-hispeed', n: 'HiSpeed', by: 'Juan Pancho “XceptOne” Eekels', ang: .0046, still: 'hispeed', alt: 'The HiSpeed helicopter hanging in the dark ahead of the train, its path drawn behind it',
      look: { floor: [.62, .64, .76], wall: [.5, .49, .72], ceil: [.3, .3, .4], sky: [.42, .40, .52], canyon: true, clip: [[6500, 0, 0, 15500]], lamps: [[11900, -200, 350, 2200, 1.1, 1, .8], [8300, -500, 1000, 3600, .75, .7, .85], [3200, -100, 900, 3200, .7, .5, .6], [8500, 1100, 500, 4200, 1, .68, .45], [1500, 1100, 500, 4200, .8, .5, .6], [14500, 900, 500, 4500, .6, .45, .5]] },
      cues: [
        { id: 'void', n: 'Leave the set', film: 15, c: 'slider', v: 0, play: 6, lab: 'Pull the camera back', cam: (s) => ({ t: lerp3(ROOF.t, VOID.t, s.v), d: ROOF.d * (VOID.d / ROOF.d) ** s.v, az: mix(ROOF.az, VOID.az, s.v), el: mix(ROOF.el, VOID.el, s.v), fov: mix(ROOF.fov, VOID.fov, s.v) }),
          toggle: { n: 'Stop the canyon', off: 'Let the canyon run' }, run: true,
          x: 'You fight on the roof of a train at full speed. Pull the camera back and the speed is gone. The train stands still in a straight trench of rock with nothing around it. Stop the canyon and the whole journey stops.',
          facts: ['The rock walls and the ground carry a scrolling texture. They are the only thing that “drives”.'], drawn: 'Rock pattern and scrolling speed. We show about half of the canyon’s length and look through its near wall.' },
        { id: 'wind', n: 'Stand in the wind', film: 83, cam: () => ({ t: [8000, -260, 130], d: 3900, az: -17, el: 6.5, fov: 72 }), run: true, move: true,
          toggle: { n: 'Stop the canyon', off: 'Let the canyon run' },
          x: 'The train cannot leave you behind, so the map pushes you off the back instead. On the roof the wind leans on you. Down on the track it is twenty times as strong, and the ground hurts.',
          facts: ['Roof: 200 units per second, backwards.', 'Track: 4,000 units per second, backwards, and 2,000 damage per second on the rails.'], drawn: 'The streaks. They drift at the two speeds from the map.', legend: [['cop', 'Roof wind'], ['cya', 'Track wind']] },
        { id: 'heli', n: 'Send the helicopter', film: 103, c: 'slider', v: 0, play: 8, lab: 'Time', unit: (v) => `${(v * 8).toFixed(1)} s`, cam: () => ({ t: [9300, -300, 300], d: 27000, az: -58, el: 17, fov: 56 }), clip: [[8500, 0, 0, 21000]],
          x: 'To the game, this helicopter is a door. It uses the same building block as a sliding door or a lift, with two positions. It just slides a very long way, and then it stops in the dark ahead of the train.',
          facts: ['Two positions, 24,892 units apart.', 'Travel time: 8 seconds. It is allowed to move once.'], drawn: 'The helicopter outline and its dotted path.' },
      ] },
    { id: 'as-overlord', n: 'Overlord', by: 'Dave Ewing', ang: -.8846, still: 'overlord', alt: 'Two gun caverns floating in black, the real one on the left and its double on the right',
      look: { floor: [.62, .6, .62], wall: [.5, .46, .43], ceil: [.36, .33, .32], sky: [.3, .31, .4], clip: [[-500, -2500, -900, 9500]], lamps: [[700, -3900, -250, 1500, 2, .32, .2], [-500, -4500, -600, 1700, 1.2, .9, .6], [-4700, -6150, -250, 1500, 2, .32, .2], [-4300, -6000, -700, 1700, 1.2, .9, .6], [400, 900, -900, 3200, .6, .65, 1], [-1800, -3800, -900, 1600, .9, .75, .3]] },
      cues: [
        { id: 'gun', n: 'The gun you fight for', film: 123, cam: () => ({ t: [250, -4100, -520], d: 4700, az: -75, el: 24, fov: 52 }),
          x: 'You land on the beach, fight through the cliff and wreck the gun’s control room. Then the game cuts to a camera and the gun blows up. This cavern is where you were standing.',
          facts: ['The control room you destroy is the last objective.', 'Four small smoke charges go off in here. The big explosion does not.'], drawn: 'Lamp colours and the marker.' },
        { id: 'double', n: 'The gun that explodes', film: 157, cam: () => ({ t: [-4760, -6250, -520], d: 3300, az: -118, el: 20, fov: 52 }), toggle: { n: 'Set off the charges', off: 'Reset the cave' },
          x: 'A second cavern with its own gun, its own lights and one camera that already points the right way. No passage leads here. It waits the whole match for one shot.',
          facts: ['Eight explosion charges around the gun.', 'We filled the map’s open space outwards from the player starts. The fill never reaches this cave.'], drawn: 'The camera’s viewing cone and the glow of the charges.', legend: [['cya', 'Final camera'], ['cop', 'Charges']] },
        { id: 'both', n: 'Both at once', film: 175, cam: () => ({ t: [-2300, -5400, -800], d: 9800, az: -76, el: 27, fov: 50 }),
          x: 'The gun you fought for and its stunt double, side by side in the black. When you win, the picture jumps from one to the other. The blue dot is where you are suddenly looking from.',
          facts: ['From the control room to the final camera: 7,016 units.'], drawn: 'The connecting line.' },
        { id: 'briefing', n: 'The silent boat', film: 283, cam: () => ({ t: [400, 1900, -1695], d: 1250, az: 205, el: 24, fov: 52 }), toggle: { n: 'Give the cue', off: 'Silence again' }, go: [323, 'Hear the briefing in the film'],
          x: 'The landing craft where the attackers start. Four invisible speakers hang inside it, loaded with an officer’s briefing for exactly this mission. They wait for a signal called “mspeech”. Nothing in the map ever sends it.',
          on: '“Alright men. The D-Day troops will be arriving shortly …” He goes on to explain the cannon, the cavern and the control room. In the film we finally send the signal, and you can hear all of it.',
          facts: ['Four sound events, all with the recording “motive2”, 17.7 seconds.', 'Things in the map that call “mspeech”: none.'], drawn: 'The lamps at the speakers. This page plays no sound.', lamps: [[400, 1900, -1300, 1500, .5, .55, .8], [200, 900, -1200, 1800, .4, .42, .6]] },
      ] },
    { id: 'as-oceanfloor', n: 'OceanFloor', by: 'Juan Pancho “XceptOne” Eekels', ang: -.9532, still: 'oceanfloor', alt: 'The second base on OceanFloor with a tall tilted sheet of water standing beside it',
      look: { floor: [.42, .6, .56], wall: [.36, .56, .58], ceil: [.3, .42, .46], sky: [.3, .42, .46], clip: [[0, 300, 0, 3600], [3000, 5900, -8750, 1900]], lamps: [[0, 0, 700, 2600, .6, 1.2, 1.1], [-1450, 1400, 700, 1300, .6, 1.2, 1], [2950, 5900, -8600, 1500, .9, 1.35, 1.2], [3900, 6000, -8500, 1000, 1.2, .9, .4], [2950, 6900, -8300, 1300, .5, .7, .75]] },
      cues: [
        { id: 'down', n: 'Ride down to the second base', film: 185, c: 'slider', v: 0, play: 6, lab: 'Depth', unit: (v) => `${Math.round(v * 8729).toLocaleString('en-US')} units`,
          cam: (s) => { const k = ease(s.v); return { t: lerp3([0, 200, 0], [2950, 5900, -8800], k), d: mix(5000, 3300, k) + 3000 * Math.sin(k * Math.PI), az: mix(128, 64, k), el: mix(25, 19, k), fov: 54 }; },
          x: 'Four terminals, and when the last one breaks, the whole base comes apart. Just not this base. Far below it stands a second one, and the final camera is already waiting inside it.',
          facts: ['The second set lies about 8,700 units below the terminals.', 'It is sealed off from every player start.'], drawn: 'Lamps and the plumb line.' },
        { id: 'flood', n: 'Tip the water in', film: 209, c: 'slider', v: 0, play: 6, lab: 'Time', unit: (v) => `${(v * 6).toFixed(1)} s`, cam: () => ({ t: [2550, 6000, -8880], d: 3500, az: 86, el: 15, fov: 52 }),
          x: 'How do you flood a room in 1999? With one flat sheet of water. It stands steeply tilted beside the set. On cue it slides in and tips over until it lies almost level, and the room is under water.',
          facts: (s) => [`Tilt now: ${sheet(s.v).a.toFixed(0)}°. It starts at 62° and ends at 6°.`, 'The sheet’s centre moves only 168 units, in 6 seconds.'], drawn: 'The waves, the colour and the smooth start and stop.' },
      ] },
    { id: 'as-guardia', n: 'Guardia', by: 'Cliff Bleszinski', ang: -.4528, still: 'guardia', alt: 'Guardia from outside: caves, lava hall and tank garage as separate shells in the dark',
      look: { floor: [.55, .5, .46], wall: [.56, .48, .42], ceil: [.42, .34, .3], sky: [.36, .34, .36], clip: [[-600, 1500, 0, 5200]], lamps: [[-1350, 800, -550, 1700, 3.4, .9, .15], [-2700, 2500, 350, 1400, 1.1, 1.05, .95], [100, 1300, 100, 1200, .7, 1, 1.05], [-200, -500, 200, 1200, 1.2, .95, .6], [-2990, 2200, 150, 700, 1.3, .9, .4]] },
      cues: [
        { id: 'names', n: 'Read the secret names', film: 235, c: 'names', pick: 'mikeisagoon',
          cam: (s) => s.pick ? { t: TAGS[s.pick].p, d: 1900, az: s.pick === 'concreteblonde' ? -80 : s.pick === 'portishead' ? -150 : -115, el: 33, fov: 55 } : { t: [-700, 1500, 0], d: 6800, az: -95, el: 27, fov: 50 },
          x: 'Things that open, switch or explode in a map carry a name, so that other things can call them. Players never see these names. Pick one.',
          facts: (s) => s.pick ? [`${TAGS[s.pick].n}. ${TAGS[s.pick].x}`] : [], drawn: 'The markers and lines.' },
        { id: 'tank', n: 'Lose the tank gun', film: 246, cam: () => ({ t: [-2800, 2480, -90], d: 1700, az: -118, el: 24, fov: 54 }), toggle: { n: 'Blow up the tank', off: 'Put the gun back' },
          x: 'The tank does not break when it explodes. Behind the fireball, its gun drops straight through the floor. By the time the smoke clears, it is gone.',
          facts: ['The gun moves 448 units down.', 'Travel time in the map file: 0 seconds.'], drawn: 'The gun as an outline box, in its original place and size.' },
      ] },
    { id: 'as-mazon', n: 'Mazon', by: 'Shane Caudle', ang: .2657, still: 'mazon', alt: 'The jungle fortress Mazon cut out of its surroundings, with turquoise water and wooden halls',
      look: { floor: [.5, .44, .36], wall: [.5, .42, .32], ceil: [.36, .3, .26], sky: [.34, .35, .34], clip: [[2800, 300, 300, 6200]], lamps: [[5632, 0, 700, 1500, .3, 2, 1], [3900, 0, 800, 1400, 1.6, .9, .45], [3100, -2400, 600, 1900, 1.5, .95, .5], [1700, 0, 500, 1900, .7, 1, 1.1], [3300, 1600, 800, 1500, 1.4, .8, .4], [2600, 3500, 900, 2600, .8, .75, .55]] },
      cues: [
        { id: 'guards', n: 'Call the guards', film: 251, c: 'goals', pick: 'reactor', cam: () => ({ t: [3700, -450, 300], d: 7600, az: -142, el: 52, fov: 52 }),
          toggle: { n: 'Correct the name', off: 'Back to the original' },
          x: 'Each guard post says which objective it protects. Choose one and see who answers. At the reactor doors nobody does: the six posts ask for the name of the switch’s signal, not the name of the objective.',
          on: 'With the right name, all six posts answer. This is our correction on this page. In the map they still wait.',
          facts: (s) => { const g = GOALS[s.pick || 'reactor'], ok = s.pick !== 'reactor' || s.on; return [`Objective “${g.n}” is called ${g.tag}.`, ok ? `Posts that answer: ${POSTS[s.pick].length} of 29${s.pick === 'reactor' ? ', after our correction' : ''}.` : 'The six posts ask for crystaldoorsswitch. Posts that answer: 0 of 29.']; },
          drawn: 'Rings around the posts and the lines to the objective.', legend: [['grn', 'Answers'], ['red', 'Waits for a wrong name'], ['dim', 'Guards something else']] },
      ] },
    { id: 'as-rook', n: 'Rook', by: 'Alan “Talisman” Willard', ang: 1.5678, still: 'rook', alt: 'The castle Rook seen from behind, its rooms cut open under a wall of cliff',
      look: { floor: [.55, .53, .38], wall: [.5, .48, .36], ceil: [.36, .33, .26], sky: [.37, .37, .33], clip: [[200, -800, 400, 8200]], lamps: [[2550, 750, 380, 1000, 2, 1.2, .5], [0, -1000, 700, 2600, 1.1, .95, .55], [-100, 600, 300, 1300, 1.5, .9, .4], [1300, 1400, 300, 1100, 1.5, .9, .4], [0, -4300, 700, 2800, .8, .8, .55]] },
      cues: [
        { id: 'chains', n: 'Break the chains', film: 180, cam: () => ({ t: [3330, 900, 150], d: 2250, az: 115, el: 37, fov: 54 }), clip: [[2540, 690, 170, 640]], toggle: { n: 'Shoot the chains', off: 'Hang them back' },
          x: 'Two chains hold the winch. Shoot one and it bursts into pieces. At least that is what you see. The whole chain jumps away unbroken, into solid rock, and the map throws loose fragments where it used to be.',
          facts: ['Both chains move 1,658 units in 0 seconds.', 'We tested the spot where they end up: solid rock all around.'], drawn: 'The chains as outline boxes, in their original place and size. Not shown in the film.' },
        { id: 'escape', n: 'The camera above the castle', film: 180, cam: () => ({ t: [-900, -1900, 800], d: 10800, az: 8, el: 24, fov: 54 }),
          x: 'Your escape ends out here on the road. The picture you get for it is taken somewhere else, high above the castle. And when you cross the line, the map also calls a name that nothing answers to.',
          facts: ['From the finish to the final camera: 6,861 units.', 'Signal sent at the finish: 10sec. Things in the map that listen to it: none.'], drawn: 'The line and the markers. What “10sec” was for, we do not know. Not shown in the film.' },
      ] },
    { id: 'as-frigate', n: 'Frigate', by: 'Shane Caudle', ang: -.2094, still: 'frigate', alt: 'A bot fight on the deck of the warship in Frigate, turquoise water behind it',
      look: { floor: [.55, .56, .58], wall: [.5, .52, .56], ceil: [.34, .36, .4], sky: [.38, .41, .46], clip: [[-700, -300, 300, 4600]], lamps: [[-1634, -47, 300, 1000, 1.7, .9, .4], [179, -176, 1150, 1000, 1.6, .6, .4], [-600, -300, 900, 2200, .8, .9, 1.05], [800, 700, 800, 1800, .7, .8, .95]] },
      cues: [
        { id: 'wire', n: 'Follow the invisible wire', film: 363, c: 'slider', v: 0, play: 5, lab: 'Time', unit: (v) => `${(v * 5).toFixed(1)} s`, cam: () => ({ t: [-1000, -60, 280], d: 2600, az: -68, el: 24, fov: 54 }),
          x: 'Break the compressor at the stern, and somewhere else on the ship a part starts to sink. No pipe or cable runs between them. They only share a name.',
          facts: ['The name is “fluid1”. The moving part is 1,157 units away.', 'It sinks 236 units in 5 seconds.'], drawn: 'The line and the outline of the moving part. Not shown in the film.' },
        { id: 'guard', n: 'Find the guard without a job', film: 363, cam: () => ({ t: [-500, 150, 400], d: 3600, az: 62, el: 34, fov: 54 }),
          x: 'Sixteen guard posts on and around the ship. Fifteen name an objective that exists. This one waits for an objective called “walkFort”, and the map has none.',
          facts: ['Objectives in the map: DaTanks, ShipDoor, Button.', 'The lonely post asks for walkFort.'], drawn: 'Rings and labels. Whether walkFort was once an objective, the file does not say. Not shown in the film.', legend: [['grn', 'Has an objective'], ['red', 'Waits for walkFort']] },
      ] },
  ];

  /* ---------- what each cue adds to the picture ---------- */
  const DRAW = {
    void: (s) => ({ labels: s.v > .75 ? [{ p: [5200, -330, 30], t: 'The train: stands still' }, { p: [3200, 1536, 1100], t: s.on ? 'The canyon: stopped' : 'The canyon: scrolls' }] : [] }),
    wind: (s, t) => ({ lines: windLines(t), labels: [{ p: [7400, 0, 620], t: '200 units/s', k: 'cop' }, { p: [8600, -900, -260], t: '4,000 units/s', k: 'cya' }] }),
    heli: (s) => { const p = lerp3(H0, H1, s.v); return { lines: dashed(H0, H1, a4(COP, .55), 70, 2).concat(heli(p)), labels: [{ p: H0, t: 'Closed' }, { p: H1, t: 'Open' }] }; },
    gun: () => ({ points: glow([REAL], COP, 90), labels: [{ p: REAL, t: 'Control room: the objective', k: 'cop' }] }),
    double: (s, t) => { const b = s.on ? Math.min(1, (t - s.t0) * 4) * Math.exp(-Math.max(0, t - s.t0 - .25) * (calm.matches ? 0 : .5)) : 0; return { lines: frustum, points: glow(CHARGES, COP, 60).concat(glow([[-4760, -6300, -480]], [1, .42, .12], 1000 * (b > 0 ? 1 : 0) + 1, .55 * b), glow(s.on ? CHARGES : [], [1, .5, .2], 330, .5 * b), glow([ENDCAM], CYA, 60)), labels: [{ p: ENDCAM, t: 'The final camera', k: 'cya' }], lampBoost: b }; },
    both: () => ({ lines: dashed(REAL, ENDCAM, a4(CYA, .8), 50, 2), points: glow([REAL], COP, 160).concat(glow([ENDCAM], CYA, 160)), labels: [{ p: REAL, t: 'You are here', k: 'cop' }, { p: ENDCAM, t: 'You see this', k: 'cya' }, { p: lerp3(REAL, ENDCAM, .5), t: '7,016 units' }] }),
    briefing: (s, t) => ({ points: glow(SPK, s.on ? COP : [.5, .6, .8], s.on ? 70 + (calm.matches ? 0 : 22 * Math.sin(t * 9) * Math.sin(t * 2.3)) : 34, s.on ? 1 : .8), lines: s.on ? SPK.flatMap((p, i) => [0, .5].flatMap((o) => { const k = calm.matches ? .3 + o * .6 : (t * .7 + o + i * .13) % 1; return ring(p, 30 + 150 * k, a4(COP, .7 * (1 - k)), 1.5, true, 28); })) : [], labels: [{ p: SPK[3], t: s.on ? 'mspeech: playing' : 'Four speakers, no signal', k: s.on ? 'cop' : '' }] }),
    down: (s) => ({ lines: dashed([0, 0, 0], HELL, a4(CYA, .5), 90, 2), points: glow(TERM, COP, 90).concat(glow([HELL], CYA, 90)), labels: s.v < .3 ? [{ p: TERM[0], t: 'Terminal 1', k: 'cop' }, { p: TERM[1], t: 'Terminals 2 and 3', k: 'cop' }, { p: TERM[3], t: 'Terminal 4', k: 'cop' }] : s.v > .8 ? [{ p: QCAM, t: 'The final camera', k: 'cya' }] : [] }),
    flood: (s, t) => { const w = sheet(s.v); return { quads: [{ p: w.p, c: [.08, .55, .68, .62] }], lines: w.p.map((p, i) => [p, w.p[(i + 1) % 4], a4([.6, .95, 1], .8), 2, false]), labels: [{ p: lerp3(w.p[0], w.p[1], .5), t: 'One sheet of water', k: 'cya' }] }; },
    names: (s) => { const e = Object.entries(TAGS), c = TAGS[s.pick]; return { points: e.flatMap(([k, v]) => glow([v.p], k === s.pick ? COP : [.6, .7, .9], k === s.pick ? 80 : 36)), lines: c ? [c.from, c.to].filter(Boolean).flatMap((q) => dashed(c.p, q, a4(COP, .9), 18, 2.5)) : [], labels: e.map(([k, v]) => ({ p: v.p, t: k, k: k === s.pick ? 'mono cop' : 'mono' })).sort((a) => a.k === 'mono cop' ? -1 : 1) }; },
    tank: (s, t) => { const z = s.on ? -448 : 0, b = s.on ? Math.exp(-(t - s.t0) * (calm.matches ? 9 : 1.1)) : 0, lo = [-3037, 2280, 8 + z], hi = [-2694, 2682, 72 + z]; return { lines: box(lo, hi, a4(COP, 1), 2.5).concat(s.on ? dashed([-2865, 2480, 40], [-2865, 2480, -408], a4(COP, .7), 14, 2) : []), points: b > .02 ? glow([[-2990, 2500, 90], [-2800, 2420, 110], [-2860, 2620, 80]], [1, .6, .25], 520, b) : [], labels: [s.on ? { p: [-3037, 2682, 40 + z], t: 'The gun, under the floor', k: 'cop' } : { p: [-2694, 2682, 190], t: 'The tank gun', k: 'cop' }] }; },
    guards: (s) => { const o = { lines: [], points: [], labels: [] }; for (const [k, ps] of Object.entries(POSTS)) { const bad = k === 'reactor' && !s.on, cur = k === s.pick, c = bad ? RED : cur ? GRN : [.5, .6, .8]; for (const p of ps) { const q = [p[0], p[1], p[2] - 36]; o.lines.push(...ring(q, cur ? 62 : 42, a4(c, cur || bad ? 1 : .6), cur ? 3 : 2, true, 20)); if (cur && !bad) o.lines.push([q, GOALS[k].p, a4(GRN, .55), 1.5, true]); if (cur) o.points.push([p, 70, a4(c, .8)]); } }
      const g = GOALS[s.pick]; o.points.push([g.p, 130, a4(COP, 1)]); o.labels.push({ p: g.p, t: g.n, k: 'cop' }); if (s.pick === 'reactor' && !s.on) o.labels.push({ p: POSTS.reactor[2], t: 'No answer', k: 'red' }); return o; },
    chains: (s) => { const m = s.on ? [1586, 482, 0] : [0, 0, 0], A = [[2456, 537, 152], [2540, 671, 168]], B = [[2564, 757, 154], [2684, 843, 170]], o = { lines: [], points: [], labels: [] };
      for (const [lo, hi] of [A, B]) { o.lines.push(...box(add(lo, m), add(hi, m), a4(COP, 1), 3)); if (s.on) { const c = lerp3(lo, hi, .5); o.lines.push(...dashed(c, add(c, m), a4(COP, .6), 26, 2)); } }
      if (s.on) for (const p of [[2480, 637, 168], [2516, 573, 168], [2497, 606, 168], [2655, 821, 168], [2593, 783, 168], [2624, 802, 168]]) o.points.push([p, 60, a4([1, .75, .45], .9)]);
      o.labels.push(s.on ? { p: [4146, 1190, 330], t: 'The chains, inside the rock', k: 'cop' } : { p: [2624, 800, 170], t: 'Chain 4', k: 'cop' }, s.on ? { p: [2570, 700, 330], t: 'Loose fragments appear here' } : { p: [2498, 605, 168], t: 'Chain 3', k: 'cop' }); return o; },
    escape: () => { const a = [-733, -5225, 34], b = [-1076, 1262, 2243]; return { lines: dashed(a, b, a4(CYA, .8), 46, 2), points: glow([a], COP, 200).concat(glow([b], CYA, 200)), labels: [{ p: a, t: 'The finish', k: 'cop' }, { p: b, t: 'The final camera', k: 'cya' }] }; },
    wire: (s) => { const a = [-1634, -47, 63], z = -236 * s.v, b = [-608, -160, 588 + z]; return { lines: dashed(a, b, a4(COP, .85), 26, 2.5).concat(box([-621, -173, 524 + z], [-595, -147, 652 + z], a4(COP, 1), 3)), points: glow([a], COP, 110), labels: [{ p: a, t: 'The compressor', k: 'cop' }, { p: b, t: 'fluid1', k: 'mono cop' }] }; },
    guard: () => ({ lines: FRPOSTS.flatMap((p) => ring([p[0], p[1], p[2] - 36], 42, a4(GRN, .85), 2, true, 20)).concat(ring([WALK[0], WALK[1], WALK[2] - 36], 66, a4(RED, 1), 3.5)), points: glow([WALK], RED, 130).concat(glow([[-1634, -47, 63], [178, 251, 150], [179, -176, 918]], COP, 70)), labels: [{ p: WALK, t: 'Waits for walkFort', k: 'red' }, { p: [-1634, -47, 63], t: 'DaTanks', k: 'mono' }, { p: [178, 251, 150], t: 'ShipDoor', k: 'mono' }, { p: [179, -176, 918], t: 'Button', k: 'mono' }] }),
  };

  /* ---------- state ---------- */
  const root = $('#tour'), canvas = $('#stageCanvas'), live = $('#stageLive');
  const byId = new Map(MAPS.map((m) => [m.id, m]));
  const s = { map: MAPS[0], cue: MAPS[0].cues[0], v: 0, on: false, pick: '', t0: 0 };
  let stage, mesh = null, fly = null, clock = 0, last = 0, pan = 0, speed = 1, playing = false, visible = false, raf = 0, token = 0, userCam = false, dirty = true;

  const now = () => performance.now() / 1000;
  const target = () => s.cue.cam(s);
  const moving = () => playing || fly || (s.cue.run && (!s.on || speed > .003)) || (s.cue.move && !calm.matches) || s.cue.id === 'flood' && !calm.matches || (s.on && !calm.matches && ['double', 'briefing', 'tank'].includes(s.cue.id));

  function hash() {
    const q = [`map=${s.map.id}`, `cue=${s.cue.id}`];
    if (s.cue.c === 'slider' && s.v > 0) q.push(`v=${+s.v.toFixed(3)}`);
    if (s.pick && s.pick !== s.cue.pick) q.push(`pick=${s.pick}`);
    if (s.on) q.push('on=1'); else if (s.cue.run && calm.matches) q.push('on=0');
    if (userCam && stage?.cam) { const c = stage.cam; q.push(`cam=${[...c.t, c.d].map(Math.round).join(',')},${c.az.toFixed(1)},${c.el.toFixed(1)},${Math.round(c.fov)}`); }
    return '#' + q.join('&');
  }
  let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => history.replaceState(null, '', hash()), 180); };
  function read() {
    const q = new URLSearchParams(location.hash.slice(1)), m = byId.get(q.get('map')); if (!m) return null;
    const cue = m.cues.find((c) => c.id === q.get('cue')) || m.cues[0], v = parseFloat(q.get('v')), cam = (q.get('cam') || '').split(',').map(Number);
    const r = { m, cue, v: Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : undefined, on: q.has('on') ? q.get('on') === '1' : undefined, pick: q.get('pick') };
    if (cam.length === 7 && cam.every((n) => Number.isFinite(n) && Math.abs(n) < 1e5)) r.cam = { t: cam.slice(0, 3), d: Math.min(Math.max(cam[3], 200), 60000), az: cam[4], el: Math.min(Math.max(cam[5], -85), 88), fov: Math.min(Math.max(cam[6], 30), 95) };
    return r;
  }

  /* ---------- panel ---------- */
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const press = (b, v) => b.setAttribute('aria-pressed', v);
  const tabs = $('#mapTabs');
  for (const m of MAPS) { const b = el('button', '', m.n); b.type = 'button'; b.dataset.map = m.id; b.onclick = () => go(m, m.cues[0]); tabs.append(b); }

  function panel() {
    const { map: m, cue: c } = s;
    for (const b of tabs.children) press(b, b.dataset.map === m.id);
    $('#mapName').textContent = `AS-${m.n}`; $('#mapBy').textContent = `by ${m.by}`;
    const list = $('#cueList'); list.replaceChildren(...m.cues.map((q) => { const b = el('button', '', q.n); b.type = 'button'; b.dataset.cue = q.id; press(b, q === c); b.onclick = () => go(m, q); return b; }));
    const u = $('#cueControls'); u.replaceChildren();
    if (c.c === 'slider') {
      const w = el('div', 'as-slide'), l = el('label', '', c.lab), i = el('input'), o = el('output'), p = el('button', 'as-play'); i.type = 'range'; i.min = 0; i.max = 1000; i.step = 1; i.id = 'cueRange'; l.htmlFor = i.id; p.type = 'button'; p.id = 'cuePlay';
      i.oninput = () => { playing = false; s.v = i.value / 1000; changed(true); }; p.onclick = () => { if (playing) playing = false; else { if (s.v > .995) s.v = 0; userCam = false; fly = null; if (calm.matches) s.v = s.v > .5 ? 0 : 1; else playing = true; } changed(true); };
      w.append(p, l, o, i); u.append(w);
    }
    if (c.c === 'names' || c.c === 'goals') {
      const w = el('div', 'as-picks' + (c.c === 'names' ? ' is-mono' : '')); w.setAttribute('role', 'group'); w.setAttribute('aria-label', c.c === 'names' ? 'Names in the map' : 'Objectives');
      for (const [k, g] of Object.entries(c.c === 'names' ? TAGS : GOALS)) { const b = el('button', '', c.c === 'names' ? k : g.n); b.type = 'button'; b.dataset.pick = k; b.onclick = () => { s.pick = k; if (c.c === 'goals') s.on = false; changed(true); if (c.c === 'names') travel(); }; w.append(b); }
      u.append(w);
    }
    if (c.toggle) { const b = el('button', 'btn btn-ghost as-toggle'); b.type = 'button'; b.id = 'cueToggle'; b.onclick = () => { if (c.id === 'guards') s.pick = 'reactor'; s.on = !s.on; s.t0 = clock; changed(true); }; u.append(b); }
    $('#cueLegend').replaceChildren(...(c.legend || []).map(([k, t]) => { const q = el('span', '', t); q.dataset.c = k; return q; }));
    $('#cueDrawn').textContent = c.drawn;
    const img = $('#filmStill'); img.src = `img/film-${c.id === 'briefing' ? 'briefing' : m.still}.webp`; img.alt = c.id === 'briefing' ? 'The landing craft at night with four glowing points where the speakers are' : m.alt;
    const t = c.go ? c.go[0] : c.film; $('#filmLink').href = `${FILM}&t=${t}s`; $('#filmText').textContent = `${c.go ? c.go[1] : m.id === 'as-rook' || m.id === 'as-frigate' ? 'See this map in the film' : 'See it in the film'}, ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    $('#atlasLink').href = `../map-atlas/ut99/#map=${m.id}`; $('#atlasLink').textContent = `AS-${m.n} in the Map Atlas →`;
    canvas.setAttribute('aria-label', `AS-${m.n}, ${c.n}. Arrow keys turn the view, plus and minus zoom, 0 resets.`);
    sync();
  }
  function sync() {
    const c = s.cue, i = $('#cueRange');
    if (i) { i.value = Math.round(s.v * 1000); const t = c.unit ? c.unit(s.v) : `${Math.round(s.v * 100)}%`; $('.as-slide output').textContent = t; i.setAttribute('aria-valuetext', t); i.style.setProperty('--p', `${s.v * 100}%`); const p = $('#cuePlay'); p.dataset.on = playing; p.setAttribute('aria-label', playing ? 'Pause' : 'Play'); }
    for (const b of document.querySelectorAll('.as-picks button')) press(b, b.dataset.pick === s.pick);
    const t = $('#cueToggle'); if (t) { t.textContent = s.on ? c.toggle.off : c.toggle.n; t.dataset.on = s.on; }
    const x = s.on && c.on ? c.on : c.x; if ($('#cueText').textContent !== x) $('#cueText').textContent = x;
    const f = typeof c.facts === 'function' ? c.facts(s) : c.facts, k = f.join('|'), ul = $('#cueFacts'); if (ul.dataset.k !== k) { ul.dataset.k = k; ul.replaceChildren(...f.map((q) => el('li', '', q))); }
  }
  function changed(user) { dirty = true; sync(); if (user) { if (s.cue.c === 'slider' && ['void', 'down'].includes(s.cue.id)) { userCam = false; fly = null; } save(); } wake(); }

  /* ---------- moves ---------- */
  function travel(cam) {
    if (!stage?.ok) return; const to = cam || target(); if (!cam) userCam = false;
    if (!stage.cam || calm.matches) { stage.cam = structuredClone(to); fly = null; } else { const from = structuredClone(stage.cam); while (from.az - to.az > 180) from.az -= 360; while (from.az - to.az < -180) from.az += 360; fly = { from, to, t: 0 }; }
    dirty = true; wake();
  }
  async function go(m, c, o = {}) {
    const same = s.map === m && mesh; playing = false; s.map = m; s.cue = c; s.v = o.v ?? (c.v || 0); s.pick = c.c === 'names' && o.pick in TAGS || c.c === 'goals' && o.pick in GOALS ? o.pick : c.pick || '';
    s.on = !!(o.on && c.toggle) || (!!c.run && o.on === undefined && calm.matches); s.t0 = clock; speed = s.on ? 0 : 1; userCam = !!o.cam;
    panel(); if (!o.silent) { save(); live.textContent = `AS-${m.n}: ${c.n}`; }
    if (!stage?.ok) return;
    if (same) { travel(o.cam); return; }
    const k = ++token; mesh = null; stage.cam = null; root.dataset.state = 'loading'; dirty = true; wake();
    try { const r = await stage.load(m.id, m.ang); if (k !== token) return; mesh = r; root.dataset.state = 'ready'; travel(o.cam); }
    catch (e) { if (k === token) { root.dataset.state = 'failed'; console.warn('Assault stage:', e.message); } }
  }

  /* ---------- loop: runs only while something moves and the stage is on screen ---------- */
  function wake() { if (!raf && visible && stage?.ok) { last = now(); raf = requestAnimationFrame(frame); } }
  function frame() {
    raf = 0; const n = now(), dt = Math.min(.05, n - last); last = n; clock += dt;
    if (playing) { s.v = Math.min(1, s.v + dt / s.cue.play); if (s.v >= 1) { playing = false; save(); } sync(); }
    if (s.cue.run) { speed = calm.matches ? (s.on ? 0 : 1) : Math.max(0, Math.min(1, speed + (s.on ? -dt : dt) * 1.1)); pan += dt * 2600 * speed; }
    if (fly) { fly.t = Math.min(1, fly.t + dt / 1.5); const k = ease(fly.t), { from: a, to: b } = fly; stage.cam = { t: lerp3(a.t, b.t, k), d: a.d * (b.d / a.d) ** k, az: mix(a.az, b.az, k), el: mix(a.el, b.el, k), fov: mix(a.fov, b.fov, k) }; if (fly.t >= 1) fly = null; }
    else if (!userCam && mesh) stage.cam = structuredClone(target());
    if (stage.cam) {
      const D = mesh ? DRAW[s.cue.id](s, clock) : {}; const S = { pan, time: calm.matches ? 0 : clock, clip: s.cue.clip, lamps: s.cue.lamps, ...D };
      if (D.lampBoost > .01) S.lamps = [[-4760, -6300, -400, 2600, 3.4 * D.lampBoost, 1.3 * D.lampBoost, .4 * D.lampBoost], ...s.map.look.lamps.slice(0, 5)];
      stage.render(mesh, s.map.look, S); dirty = false;
      root.dataset.frames = (+root.dataset.frames || 0) + 1;
    }
    if (visible && (moving() || dirty) && stage.cam) raf = requestAnimationFrame(frame);
  }

  /* ---------- view controls ---------- */
  function nudge(az, el2, z) { if (!stage?.cam || !mesh) return; fly = null; userCam = true; const c = stage.cam; c.az += az; c.el = Math.min(85, Math.max(-30, c.el + el2)); c.d = Math.min(60000, Math.max(250, c.d * z)); dirty = true; save(); wake(); }
  const ptr = new Map(); let gap = 0;
  canvas.addEventListener('pointerdown', (e) => { ptr.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); gap = 0; });
  canvas.addEventListener('pointermove', (e) => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) nudge(0, 0, gap / g); gap = g; } else nudge(-dx * .28, e.pointerType === 'touch' ? 0 : dy * .22, 1); });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { ptr.delete(e.pointerId); gap = 0; });
  canvas.addEventListener('wheel', (e) => { if (document.activeElement !== canvas && !e.ctrlKey) return; e.preventDefault(); nudge(0, 0, Math.exp(e.deltaY * .0011)); }, { passive: false });
  canvas.addEventListener('keydown', (e) => { const k = { ArrowLeft: [6, 0, 1], ArrowRight: [-6, 0, 1], ArrowUp: [0, 5, 1], ArrowDown: [0, -5, 1], '+': [0, 0, .86], '=': [0, 0, .86], '-': [0, 0, 1.16] }[e.key]; if (k) { e.preventDefault(); nudge(...k); } else if (e.key === '0') { travel(); save(); } });
  $('#zoomIn').onclick = () => nudge(0, 0, .8); $('#zoomOut').onclick = () => nudge(0, 0, 1.25); $('#viewReset').onclick = () => { travel(); save(); };
  $('#copyView').onclick = async (e) => { const b = e.currentTarget; history.replaceState(null, '', hash()); let ok = true; try { await navigator.clipboard.writeText(location.href); } catch { ok = false; } b.textContent = ok ? 'Link copied' : 'Link is in the address bar'; live.textContent = b.textContent; setTimeout(() => { b.textContent = 'Copy link to this view'; }, 2200); };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[data-jump]'); if (!a) return; const q = new URLSearchParams(a.hash.slice(1)), m = byId.get(q.get('map')); if (!m) return; e.preventDefault(); root.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); go(m, m.cues.find((c) => c.id === q.get('cue')) || m.cues[0]); });
  const open = (r, silent) => go(r.m, r.cue, { v: r.v, on: r.on, pick: r.pick, cam: r.cam, silent });
  addEventListener('hashchange', () => { const r = read(); if (r) open(r); });
  calm.addEventListener('change', () => { playing = false; dirty = true; wake(); });

  /* ---------- start ---------- */
  try { stage = new Stage(canvas, $('#stageLabels'), '../map-atlas/ut99/'); } catch (e) { console.warn('Assault stage:', e.message); stage = null; }
  const r = read();
  if (!stage?.ok || typeof DecompressionStream === 'undefined') { stage = null; root.dataset.state = 'flat'; $('.as-view').prepend($('#filmStill')); if (r) open(r, true); else go(MAPS[0], MAPS[0].cues[0], { silent: true }); }
  else {
    canvas.addEventListener('stage-restored', () => { mesh = null; go(s.map, s.cue, { v: s.v, on: s.on, pick: s.pick, silent: true }); });
    new ResizeObserver(() => { dirty = true; for (const l of stage.labelEls) l._w = 0; wake(); }).observe(canvas);
    let started = false; panel();
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) return; if (!started) { started = true; if (r) open(r, true); else go(MAPS[0], MAPS[0].cues[0], { silent: true }); } else { dirty = true; wake(); } }, { rootMargin: '300px 0px' }).observe(canvas);
  }
  if (r) requestAnimationFrame(() => root.scrollIntoView());
  root.dataset.ready = '1';
})();
