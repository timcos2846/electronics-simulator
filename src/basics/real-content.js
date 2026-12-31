// "Getting real": the last two pages of "Meet the parts". They take the learner from the simulator to a real bench.
// Objectives (docs/lesson-process.md):
//   firstbench  Remember: name what each tool and each meter jack is for.
//               Understand: explain why a meter goes across a part for volts but in line for amps.
//               Apply: set up a meter for a job, and choose a meter that is safe for the voltage.
//               Analyze: find out from the symptoms why a real circuit or a meter does not work.
//   solder      Remember: name the tools, and what flux and tinning are.
//               Understand: explain why the joint is heated, not the solder.
//               Apply: choose the heat, the time and the amount of solder for a joint.
//               Analyze: tell from its look and from meter readings what is wrong with a joint, and how to fix it.

export const REAL_GROUP = 'Getting real';

export const REAL_TOPICS = [
  {
    id: 'firstbench', group: REAL_GROUP, title: 'Your first real bench', unit: null,
    tagline: 'What to buy, what to skip, and how to use a meter without breaking it.',
    what: [
      'You can learn a lot in a simulator, but sooner or later you will want to hold the parts. The good news is that a first bench is small: some parts, a breadboard, a battery and a <em>multimeter</em>. It takes up one corner of a table.',
      '<b>Buy a starter kit, not single parts.</b> A kit costs far less than the same parts bought one by one. Look for resistors, LEDs, capacitors, transistors, push buttons, a breadboard and jumper wires. Then look at the instructions, because they matter more than the number of parts. A kit with clear diagrams beats a bigger one with none. Many kits include an Arduino, a small programmable board. It is fun later, but nothing in these lessons needs one.',
      '<b>Run it from a battery.</b> A 9 V battery cannot push a dangerous current through dry skin, so it is the right supply to make mistakes with. It can still get hot if you short it. Leave loose lithium cells for later, because a shorted one can catch fire.',
      '<b>The one tool to buy now is a multimeter.</b> It measures volts, ohms and amps, and it answers most "why doesn\'t it work?" questions. It has three settings you will use all the time, and one classic mistake that catches almost everybody once. You can make that mistake safely below.',
      '<b>Cheap meters are for batteries.</b> A low-cost meter is fine on a battery-powered breadboard. It is not fine on wall power or inside tube gear. There you need a meter and test leads that are both rated for the voltage, from a brand you trust. The section "Which meter is safe for what" explains the markings.',
    ],
    stepsTitle: 'Measure with a real meter',
    steps: [
      'Put the black lead in the jack marked COM. It stays there.',
      'Put the red lead in the jack marked VΩmA. The 10 A jack is only for large currents.',
      'Turn the dial to what you want to measure before the probes touch anything.',
      'For volts, leave the circuit whole and touch the probes across the part.',
      'For amps, open the circuit and put the meter in the gap, so the current has to flow through it.',
      'For ohms, switch the power off and take the part out, or lift one of its legs.',
      'Finished? Turn the dial back to volts, so the next person does not blow the fuse.',
    ],
    analogy: 'Think of water pipes. A pressure gauge just taps on to the side of a pipe, and hardly any water goes into it: that is a meter on volts. A flow meter has to be plumbed into the pipe, so all the water runs through it: that is a meter on amps. Connect that open flow meter straight across the pump, and the water rushes through with nothing to slow it.',
    figure: 'firstbench',
    demo: { kind: 'meter' },
    tryText: 'Do the three jobs: measure the battery\'s voltage, the LED\'s current and the loose resistor. For each one, set the dial first, then place the probes. Once you have all three, make the classic mistake on purpose: set the dial to mA and put the probes across the battery. Then see what the meter can still do.',
    key: { formula: 'Volts across. Amps in line. Ohms with the power off.', note: 'On volts a meter has a very high resistance, about 10 MΩ, so it barely disturbs the circuit. On amps it has almost none, so it acts like a plain wire. A plain wire across a battery is a short circuit.' },
    where: ['Lesson 1, Light an LED: build the same circuit on your real breadboard, with a 9 V battery, a 680 Ω resistor and a red LED.', 'The starter projects: every one uses parts from a normal kit, so you can wire it here first and then for real.', 'The tube bench and the tube radio track, where the rules about meter ratings start to matter.'],
    check: [
      { lv: 'understand', q: 'Why does a meter set to amps blow its fuse when you put it across a battery?', opts: ['It is almost a plain wire, so a huge current flows', 'The battery\'s voltage is too high for the display', 'The probes were the wrong way around'], a: 0, why: 'On amps the meter has almost no resistance. Across a battery that is a short circuit. Swapped probes only put a minus sign on the display.' },
      { lv: 'apply', q: 'You want to know how much current your LED draws. Where does the meter go?', opts: ['Across the LED\'s two legs', 'Across the battery', 'In a gap you open in the loop'], a: 2, why: 'Current has to flow through the meter to be counted, so the meter becomes part of the loop.' },
      { lv: 'apply', q: 'Which meter would you use inside a tube amp with 400 V on its plates?', opts: ['A $5 meter with "1000 V" printed on it', 'A trusted brand, with the meter and its leads both rated CAT III 600 V', 'Any meter, if you are quick'], a: 1, why: 'The rating must cover the voltage, on the meter and on the leads, and you have to be able to believe it. A number printed on a no-name meter proves nothing.' },
    ],
    bench: { go: 'lesson', id: 'led', label: 'Light an LED on the breadboard' },
  },
  {
    id: 'solder', group: REAL_GROUP, title: 'Soldering', unit: null,
    tagline: 'Join parts for good: heat, flux and a shiny tip.',
    what: [
      'A breadboard is for trying things out. When you want to keep a circuit, you solder it. <em>Solder</em> is a soft metal that melts at a few hundred degrees. It flows around a part\'s leg and a copper <em>pad</em>, cools, and leaves them joined for good.',
      '<b>Heat the joint, not the solder.</b> This is the whole secret. Solder only sticks to metal that is itself hot enough to melt it. So the iron heats the pad and the leg together, and the solder is fed to them, not to the iron.',
      '<b>Flux does the cleaning.</b> Copper grows a thin skin of <em>oxide</em> in air, and solder will not stick to that. <em>Flux</em> removes it when it gets hot. Electronics solder is a thin tube with rosin flux inside, so every joint gets some. For repairs, add a little more. Never use plumber\'s flux or acid-core solder: the acid stays behind and eats the wires.',
      '<b>Keep the tip shiny.</b> A dull, black tip hardly passes on any heat. Wipe it on brass wool or a damp sponge, then melt a little fresh solder on it. That is called <em>tinning</em>. Do it when you start, every few joints, and before you put the iron away.',
      '<b>Safety first.</b> The tip is at about 650 °F. Put the iron back in its stand every time, and if it falls, let it fall. Wear safety glasses, because solder can spit and cut legs fly. Work where air moves, because the smoke from the flux irritates your lungs. Unplug the circuit you are working on and let its capacitors empty. Wash your hands before you eat, since many solders contain lead.',
    ],
    stepsTitle: 'Make a joint',
    steps: [
      'Push the part\'s legs through the board and bend them slightly so that it stays put. Clean and tin the tip.',
      'Touch the tip to the pad and the leg at the same time. Count "one".',
      'Feed solder into the joint from the other side, not onto the iron. It melts and runs around the leg.',
      'When it makes a small, smooth cone, take the solder away first, then the iron. That is about two or three seconds in all.',
      'Hold still until it turns solid. Then snip the leg just above the cone, holding the loose end so that it cannot fly.',
    ],
    analogy: 'Try to spread butter on cold toast and it sits there in lumps. On hot toast it melts and soaks in. Solder is the butter, and the pad and leg are the toast. Melting the butter first does not help if the toast is cold.',
    figure: 'solder',
    demo: { kind: 'solder' },
    tryText: 'Make a good joint first. Then spoil it in as many ways as you can: a cool iron, a black tip, heat on the leg only, too much time. When you know what each mistake looks like, switch to "Fix a bad joint" and choose the repair.',
    key: { formula: 'Heat the pad and the leg. Feed the joint.', note: 'Set the iron to about 600 to 700 °F (315 to 370 °C) for solder with lead, and about 650 to 750 °F (345 to 400 °C) for lead-free. If a joint takes longer than about four seconds, let it cool, clean the tip and add flux. Do not just press harder.' },
    where: ['Any circuit you want to keep, on a printed circuit board or a perfboard (a board full of holes with copper pads).', 'Tube amps, where parts are soldered to turrets and tube sockets.', 'Restoring a radio: changing old capacitors is mostly soldering work. Treat all old solder as if it has lead in it.'],
    check: [
      { lv: 'understand', q: 'You melt solder on the tip and dab it onto a cold pad. Why does it not hold?', opts: ['The pad is too cold for solder to stick to it', 'The solder has become too hot to set', 'The pad needs power before it can take solder'], a: 0, why: 'Solder sticks only to metal hot enough to melt it. Its flux also burned away on the tip, so nothing cleaned the pad.' },
      { lv: 'apply', q: 'A joint is a dull ball sitting on top of the pad. What do you do?', opts: ['Press it flat with the tip', 'Pile more solder on top', 'Add flux and heat the pad and leg until it flows'], a: 2, why: 'The pad never got hot enough. With flux and heat, the same solder runs down and makes a proper cone.' },
      { lv: 'apply', q: 'You are done for the day. What do you do with the tip?', opts: ['Wipe it dry and bare', 'Leave fresh solder on it, then switch off', 'Dip it in water to cool it'], a: 1, why: 'A coat of solder keeps the air off while the tip cools. A bare tip turns black and stops passing on heat.' },
    ],
    bench: null,
  },
];

export const REAL_MORE = {
  firstbench: [
    { h: 'What to buy, and when', table: { head: ['When', 'What', 'Why'], rows: [
      ['Now', 'A starter kit with a breadboard, jumper wires, resistors, LEDs, capacitors, transistors and buttons', 'Enough for every breadboard lesson and starter project here. Check that it has a 555 timer chip, or buy a few: they are cheap.'],
      ['Now', 'A 9 V battery and a snap-on lead', 'A safe supply with red and black wires.'],
      ['Now', 'A basic digital multimeter', 'For battery circuits only, unless its rating says otherwise.'],
      ['When you want to keep a circuit', 'A soldering iron with adjustable heat and a stand, thin rosin-core solder, flux, solder wick, wire cutters and safety glasses', 'See the next page.'],
      ['Before any wall-powered or tube work', 'A rated meter and rated leads from a trusted brand', 'Your life may depend on what it reads.'],
      ['Later, if you miss them', 'Wire strippers, a clamp meter, a bench power supply, an oscilloscope, an Arduino', 'Each one is worth buying when a project calls for it, not before.'],
    ] } },
    { h: 'What you can skip', list: [
      'Giant sensor kits. Most of the sensors stay in the box for the first year.',
      'Expensive programmable boards. Start with a cheap one: it hurts less when you wire it wrong.',
      'Special tweezers, magnifier lamps and holders. Many people like them, but a clothespin or a bit of putty holds a board too.',
      'A big soldering iron. The large ones are for heavy cable and metal chassis.',
    ] },
    { h: 'The jacks on a meter', table: { head: ['Jack', 'What goes in it', 'Watch out for'], rows: [
      ['COM', 'The black lead, always', 'COM is short for "common", the point that everything is measured from.'],
      ['VΩmA', 'The red lead, nearly always', 'Volts, ohms and small currents. A fuse protects the small-current setting. Some meters have a separate mA jack.'],
      ['10 A', 'The red lead, for large currents only', 'Inside is little more than a thick piece of metal. With the lead in this jack the meter is a short circuit, wherever the dial points. On many cheap meters this jack has no fuse.'],
    ] } },
    { h: 'When the fuse has blown', p: [
      'A blown fuse is not a broken meter. Volts and ohms usually still work, so many people do not notice. The sign is a meter that shows 0 on the mA setting, while the circuit you put it in goes dead.',
      'To check, take the fuse out and measure it on ohms: near 0 Ω is good, and OL (no path) is blown. Replace it only with the same type and rating. A bigger fuse, or a piece of foil, removes the only thing protecting you and the meter.',
    ] },
    { h: 'Which meter is safe for what', pFirst: true, p: [
      'Wall wiring can deliver short, violent spikes of voltage. A meter that is not built for them can explode in your hand. Good meters are marked with a <em>CAT rating</em>, which says where they may be used, and a voltage, which says how high. You need both to be enough, on the meter and on the leads.',
      'Look for the mark of a testing lab, such as UL, ETL, CSA or TÜV, on the meter itself. Anybody can print "1000 V" on a case.',
    ], table: { head: ['Job', 'What to look for'], rows: [
      ['Batteries and breadboards, up to about 30 V', 'Any working meter'],
      ['Things that plug into an outlet', 'CAT II or higher, rated above your line voltage'],
      ['Tube amps and radios, 250 to 500 V inside', 'CAT II or III with at least 600 V, on the meter and the leads, plus the safety steps in the tube lessons'],
      ['House wiring and breaker panels', 'CAT III or higher. This is a job for an electrician.'],
    ] } },
    { h: 'From the screen to the table', list: [
      'Build it here first, and note the voltages you measure. They are your answer key.',
      'Copy the layout to the real breadboard with the battery unplugged.',
      'Look it over: is the LED the right way around, and are any bare legs touching?',
      'Connect the battery. If something gets hot or smells, disconnect it at once.',
      'Measure the same points as before. Where the readings first differ, you will find the mistake. Expect small differences: real parts have a tolerance, and a new 9 V battery may read 9.5 V.',
    ] },
  ],
  solder: [
    { h: 'The tools', table: { head: ['Tool', 'What it does'], rows: [
      ['Soldering iron and stand', 'Heats the joint. One with adjustable heat, around 60 W, is plenty. Whether it has a dial or buttons does not matter.'],
      ['Rosin-core solder, about 0.8 mm (0.03 in) thick', 'Joins the parts and brings its own flux. Thin solder is easier to control.'],
      ['Flux pen or paste, marked for electronics', 'Extra cleaning power for repairs and old, dull metal.'],
      ['Brass wool or a damp cellulose sponge', 'Cleans the tip.'],
      ['Solder wick', 'A flat braid of fine copper wires that soaks up melted solder.'],
      ['Solder sucker', 'A spring-loaded pump that pulls melted solder away in one gulp.'],
      ['Small cutters and safety glasses', 'Trim the legs, and keep the pieces out of your eyes.'],
    ] } },
    { h: 'Solder with lead or without?', table: { head: ['', 'With lead (63/37 or 60/40)', 'Lead-free'], rows: [
      ['Melts at', 'About 361 °F (183 °C)', 'About 420 to 440 °F (217 to 227 °C)'],
      ['Easy to use', 'Flows easily', 'Needs a hotter iron and good flux'],
      ['A good joint looks', 'Shiny', 'Smooth, but often a little dull'],
      ['Health', 'Lead is poisonous if it gets into your body, mostly from your fingers to your mouth', 'No lead, but the smoke is still bad for you'],
    ] }, p: [
      'Lead-free is the safer choice, and the right one for children and for homes with small children. If you use solder with lead, do not eat or drink at the bench, wash your hands with soap afterward, and wipe the table down.',
      'The smoke you see is flux, not lead. An iron is not hot enough to boil lead. Keep your head to one side, and use a small fan that pulls the smoke away from you.',
    ] },
    { h: 'Read a joint', table: { head: ['What you see', 'What happened', 'How to fix it'], rows: [
      ['A smooth cone that hugs the leg and spreads over the pad', 'A good joint', 'Leave it alone'],
      ['A dull or lumpy ball, sitting on the pad', 'A <em>cold joint</em>: the pad or the leg was not hot enough', 'Add flux and heat both until it flows'],
      ['A ring or a gap around the leg', 'Too little solder, or the part moved while it cooled', 'Heat it and add a little solder'],
      ['A fat ball that hides the leg', 'Too much solder. It may hide a cold joint underneath', 'Take the extra away with wick, then look again'],
      ['Solder joining two pads', 'A <em>solder bridge</em>: the two are shorted', 'Add flux, then take the extra away with wick'],
      ['The copper pad has come loose', 'Too much heat, or for too long', 'Solder a short wire from the leg to the next point on that copper track'],
    ] } },
    { h: 'Take solder away', list: [
      '<b>Wick:</b> put a little flux on the braid, lay it on the solder, and press the tip on top. When the solder runs into the braid, lift the braid and the iron together. If you leave the braid to cool on the pad, it sticks and can tear the pad off.',
      '<b>Sucker:</b> press the plunger down, melt the solder with the iron, hold the nozzle close, and push the button.',
      '<b>Stubborn old joint:</b> melt a little fresh solder into it first. It brings flux, and it carries heat into the joint.',
    ] },
    { h: 'Before you switch it on', list: [
      'Look at every joint from two sides, under a good light.',
      'With the power off, use the meter\'s beep setting from the leg above the joint to the next part along the track. It should beep.',
      'Check for bridges: two neighboring pads that should be separate must not beep.',
      'Check from + to −. A steady beep means a short, so do not connect the battery yet.',
    ] },
    { h: 'If you burn yourself', p: ['Hold the burn under cool running water for at least 10 minutes. Do not use ice or butter. Get medical help if the burn is deep, larger than your palm, or on your face or a joint.'] },
  ],
};
