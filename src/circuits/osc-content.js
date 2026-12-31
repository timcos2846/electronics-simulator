// The oscillator family: seven pages in "How circuits work", after the comparator.
// Objectives: remember the four things every oscillator needs and the name of each type;
// understand why a loop fades, holds or grows; apply the frequency formulas both ways;
// analyze a dead oscillator and say which of the four things is missing.
// Every number here is checked on the solver by `npm run oscillators`.
const page = (id, title, unit, tagline, rest) => ({ id, group: 'Oscillators', title, unit, tagline, figure: id, demo: id, ...rest });

export const OSCILLATORS = [
  page('osc', 'What makes a circuit oscillate', null, 'Feed a circuit its own output, in step, and it never stops.', {
    what: [
      'You have already met an <em>oscillator</em>. The 555 blinker goes on and off by itself for as long as the battery lasts. Nobody has to press anything. Radios, clocks, computers and music synthesizers all need a circuit like that.',
      'There are two families. The 555 belongs to the first: <strong>fill and flip</strong>. Something fills up, a switch flips, it empties, the switch flips back. The proper name is a <em>relaxation oscillator</em>, and it makes square waves.',
      'The second family is <strong>ring and push</strong>. Start with something that rings at its own natural pitch, like a bell. In electronics that can be a coil and a capacitor joined together, called a <em>tank circuit</em>. The capacitor empties into the coil, the coil\'s magnetic field fills the capacitor again the other way around, and back it goes. The voltage swings smoothly up and down: a sine wave.',
      'A bell fades, because every swing loses a little energy. To keep it ringing, an amplifier takes a small sample of the swing, makes it bigger and pushes it back in. Push at the right moment, hard enough to replace the loss, and it rings forever.',
    ],
    steps: [
      'Power reaches the amplifier. Any tiny disturbance, even the jolt of switching on, starts a small wiggle.',
      'The amplifier makes the wiggle bigger.',
      'The timing part lets one frequency through best. Everything else fades.',
      'What comes back to the amplifier is in step with what is already there, so it adds. Around it goes again, a bit bigger each time, until the amplifier has no more room to grow.',
    ],
    analogy: 'A child on a swing. Left alone, the swing slows and stops. Give a small push each time it comes back to you and it keeps going. Push too softly and it still fades. Push while it is coming toward you and you stop it. The length of the ropes sets the timing, not you.',
    tryText: 'This tank circuit gets one kick at the start. Leave the push at 0 % and watch it fade. Then raise the push through 100 %. Last, turn the push upside down and see what the same strength does.',
    deep: [
      { h: 'The two rules, with their real names', p: ['The size of a signal after one trip around the loop, compared with when it set out, is the <em>loop gain</em>. To start, the loop gain must be more than 1. To keep a steady size, it settles at exactly 1.', 'The timing rule is about <em>phase</em>. The signal must come back in step, which means shifted by 0 or by one whole cycle, 360 degrees. Half a cycle, 180 degrees, is upside down. Together these are called the Barkhausen criterion, after the German physicist Heinrich Barkhausen.'] },
      { h: 'Why it does not grow forever', p: ['An amplifier cannot swing past its own supply. As the wave gets near that limit, the amplifier can add less and less, so its real gain falls. The wave stops growing where the push just equals the loss. A good design makes this happen gently. A crude one lets the wave hit the limit hard, and its tops are clipped flat.'] },
      { h: 'How fast a tank rings', p: ['Frequency = 1 ÷ (2π × √(L × C)). Since 1 ÷ 2π is 0.159, you can write it as 0.159 ÷ √(L × C).', 'The demo has L = 10 mH and C = 1 µF. L × C = 0.01 × 0.000001 = 0.00000001. The square root is 0.0001. And 0.159 ÷ 0.0001 = 1,590 Hz. A larger coil or capacitor makes it slower.'] },
      { h: 'The family at a glance', table: { head: ['Type', 'What sets the timing', 'Wave', 'Where it is used'], rows: [['Relaxation', 'A capacitor filling through a resistor', 'Square', 'Blinkers, simple clocks'], ['RC phase shift', 'Three resistor and capacitor steps', 'Sine', 'Audio tones'], ['Wien bridge', 'Two resistors, two capacitors', 'Clean sine', 'Audio test gear'], ['Colpitts', 'A coil and two capacitors', 'Sine', 'Radio'], ['Hartley', 'A tapped coil and one capacitor', 'Sine', 'Radio, tube sets'], ['Crystal', 'A sliver of quartz', 'Very steady', 'Watches, computers'], ['Tunnel diode', 'A coil and a capacitor', 'Rough sine', 'Early microwave gear']] } },
      { h: 'Oscillators nobody asked for', p: ['Any amplifier whose output can reach its input may break into oscillation by accident. A microphone too near its loudspeaker howls. A guitar amp with careless wiring squeals. The cure is to break one of the two rules: less loop gain, or no path back.'] },
    ],
    key: { formula: 'loop gain &ge; 1, and back in step', note: 'Power, an amplifier, a timing part, and a way back that arrives in step. Take away any one of them and it stops.' },
    where: ['The clock that paces every computer and phone.', 'The local oscillator in almost every AM and FM radio, including the tube sets in the radio track.', 'The howl of a public address system: an oscillator made by accident.'],
    check: [
      { lv: 'remember', q: 'A coil and a capacitor joined so they trade energy back and forth are called a…', opts: ['Voltage divider', 'Tank circuit', 'Rectifier'], a: 1, why: 'It rings at one natural frequency, which L and C set.' },
      { lv: 'understand', q: 'Why does a tank circuit on its own stop ringing?', opts: ['Its capacitor wears out', 'Each swing loses some energy as heat', 'Its frequency drifts down to zero'], a: 1, why: 'The wire has resistance, so every swing is a little smaller. An amplifier has to put that energy back.' },
      { lv: 'apply', q: 'Each trip around a loop, the signal comes back at 0.8 of its size, in step. It starts at 1 V. How big is it after two trips?', opts: ['0.64 V', '1.6 V', '0.4 V'], a: 0, why: '1 × 0.8 × 0.8 = 0.64 V. The loop gain is below 1, so it fades.' },
      { lv: 'analyze', q: 'An amplifier has a loop gain of 5, far more than it needs, yet the loop is silent. The power is on and the timing part is good. Which fault fits?', opts: ['The loop gain is too high to start', 'The feedback comes back upside down', 'The signal is too slow to hear'], a: 1, why: 'Extra gain does not stop a loop from starting. Feedback that arrives upside down does: each trip cancels part of the signal instead of adding to it.' },
    ],
  }),

  page('relax', 'The relaxation oscillator', 'hertz', 'One chip, one resistor, one capacitor: the 555 idea in its simplest form.', {
    what: [
      'The 555 blinker fills a capacitor to an upper level, empties it to a lower one, and repeats. You can do the same with one resistor, one capacitor and one small logic chip.',
      'The chip is a <em>Schmitt trigger</em> inverter. "Inverter" means its output is the opposite of its input: high in gives low out. "Schmitt trigger" means it has two trip points, like the thermostat on the comparator page. Going up, it switches at about 2.6 V. Coming down, it waits until about 1.6 V.',
      'The resistor joins the output back to the input. The capacitor goes from the <strong>input</strong> to ground. So the output is always trying to pull the capacitor toward itself, and the chip always answers by flipping the other way. It can never settle.',
    ],
    steps: [
      'The capacitor starts empty, so the input is low and the output is high: 5 V.',
      'Current flows from the output through R and fills C.',
      'At 2.6 V the chip says "high" and its output drops to 0 V.',
      'Now C empties back through the same R, into the output.',
      'At 1.6 V the chip says "low", the output jumps to 5 V, and it starts again.',
    ],
    analogy: 'A dog that always wants to be on the other side of the door. You let it out, and once it is fully out it wants in. You let it in, and once it is fully in it wants out. The walk through the doorway takes time, and that sets the rhythm.',
    tryText: 'Watch the capacitor bounce between the two trip points. Make R ten times bigger and check that the speed drops to a tenth. Then find values that give about one flash per second.',
    deep: [
      { h: 'Working out the speed', p: ['For this chip on 5 V, one full cycle takes about 0.83 × R × C. Turn it over and you get frequency ≈ 1.2 ÷ (R × C).', 'With R = 100 kΩ and C = 1 µF: R × C = 0.1 s, so 1.2 ÷ 0.1 = 12 Hz. With R = 10 kΩ and C = 0.1 µF: R × C = 0.001 s, so it is 1,200 Hz, a clear tone.'] },
      { h: 'Why the 1.2 is only a guide', p: ['The trip points vary from chip to chip and from maker to maker, by several tenths of a volt. Two chips from the same bag can run at noticeably different speeds with the same R and C. The 555 is better, because its trip points come from matched resistors inside. When the speed really matters, use a crystal.'] },
      { h: 'Where the capacitor must go', p: ['One chart of oscillator types draws this circuit with the capacitor on the output and the input wired to ground. That version cannot work. The input would sit at 0 V forever, so the output would sit at 5 V forever, and the capacitor would fill once and stay full. The chip has to <em>watch the capacitor</em>. You will run both versions on the last page of this group.'] },
      { h: 'Building one', list: ['A 74HC14 holds six Schmitt trigger inverters. One is enough.', 'Tie the inputs of the five you do not use to ground, so they do not float and wander.', 'Keep R at 1 kΩ or more, so the output is not overloaded.', 'Put a 0.1 µF capacitor right across the chip\'s power pins.', 'Take your signal through a second inverter. Then whatever you connect cannot disturb the timing.'] },
      { h: 'The oldest relatives', p: ['Before chips, a neon lamp did this job. It stays dark until somewhere around 70 to 90 V, then lights and conducts until the voltage has dropped by 10 V or more. Put it across a capacitor that fills through a large resistor and it flashes by itself. A dripping faucet is one too: the drop grows, lets go, and a new one starts.'] },
    ],
    key: { formula: 'f &asymp; 1.2 ÷ (R × C)', note: 'For a 74HC14 on 5 V. The capacitor must be at the input, where the chip can watch it. Two trip points and a delay are all it takes.' },
    where: ['Cheap blinkers, beepers and toys.', 'Simple clocks for logic circuits, where a few percent does not matter.', 'Touch sensors: a finger adds a little capacitance, and the frequency drops.'],
    check: [
      { lv: 'remember', q: 'Where does the capacitor go in this oscillator?', opts: ['From the output to ground', 'From the input to ground', 'Across the resistor'], a: 1, why: 'The chip has to watch the capacitor\'s voltage, so it sits at the input.' },
      { lv: 'understand', q: 'Why does the chip need two trip points instead of one?', opts: ['So the capacitor has a distance to travel between flips', 'So it can run from two supplies', 'So the output can reach 5 V'], a: 0, why: 'With a single trip point, the output would flip back the moment it flipped. The gap between the two gives the capacitor something to climb and fall through, and that takes time.' },
      { lv: 'apply', q: 'R = 10 kΩ and C = 1 µF. The frequency is about…', opts: ['12 Hz', '120 Hz', '1,200 Hz'], a: 1, why: 'R × C = 10,000 × 0.000001 = 0.01 s, and 1.2 ÷ 0.01 = 120 Hz.' },
      { lv: 'analyze', q: 'One of these is silent. The supply is a good 5 V. The output sits at 5 V. The input sits at 0 V and does not move. Which fault fits?', opts: ['The capacitor is far too large', 'The chip\'s output is stuck low', 'The input is shorted to ground'], a: 2, why: 'With 5 V at the output, current through R should lift the input. It stays at 0 V, so something holds it there. The output is high, so it is not stuck low. A large capacitor would climb slowly, not stay at exactly 0 V.' },
    ],
  }),

  page('rcsine', 'Sine waves from R and C', 'hertz', 'Phase shift and Wien bridge: smooth audio tones with no coil.', {
    what: [
      'A square wave sounds harsh. To test an amplifier or make a pure tone you want a sine wave. At audio speeds a tank circuit would need a large, heavy coil, so these two circuits use only resistors and capacitors.',
      'A capacitor and a resistor together shift a wave in time and make it smaller. How much depends on the frequency. So a network of them can pick out <strong>one</strong> frequency: the one that comes back in step. An amplifier then makes up for the loss.',
      'The <em>phase shift oscillator</em> uses an inverting amplifier, which turns the wave upside down. That is half a cycle, 180 degrees. Three resistor and capacitor steps in a row supply the other half. At one frequency the total is exactly one cycle, and the loop runs.',
      'The <em>Wien bridge oscillator</em> uses a non-inverting amplifier, which leaves the wave the right way up. Its network has one R and C in series and one R and C side by side. At one frequency it adds no shift at all, and hands back exactly one third.',
    ],
    steps: [
      'Top circuit: the output goes through C and R three times. Each step shifts the wave a little further and shrinks it.',
      'What arrives is upside down and only 1/29 as big. The op-amp turns it over and multiplies it by a little more than 29.',
      'Bottom circuit: the output goes through R and C in series to the + input, where another R and C lead to ground.',
      'What arrives is the right way up and 1/3 as big. Rf and Rg set the gain to a little more than 3.',
    ],
    analogy: 'Friends stand in a circle and pass a clap around. Each waits a moment before clapping. At most speeds the clap gets back to you between beats and the rhythm falls apart. At one speed it lands exactly on the beat, and the circle can clap all night.',
    tryText: 'Lower the gain until the wave dies, then find the smallest gain that keeps it going. Next, set it higher and look at the flat tops. In the Wien bridge, add the diodes and watch the wave clean up.',
    deep: [
      { h: 'The two circuits side by side', table: { head: ['', 'Phase shift', 'Wien bridge'], rows: [['Frequency', '0.065 ÷ (R × C)', '0.159 ÷ (R × C)'], ['Gain needed', '29, inverting', '3, not inverting'], ['With 10 kΩ and 10 nF', '650 Hz', '1,590 Hz'], ['Wave', 'Fair', 'Very clean, if the gain is controlled'], ['Easy to tune?', 'No: three parts to change together', 'Yes: two parts to change together']] } },
      { h: 'Where the 29 comes from', p: ['If the three steps did not affect each other, each would shift the wave by 60 degrees and halve it, and the gain needed would be 2 × 2 × 2 = 8. But each step draws current from the one before, so the loss is far greater. Worked out in full it is 29. A chart that shows only three capacitors, with no resistors to ground, has left out half of every step. Three capacitors in a row are just one smaller capacitor.'] },
      { h: 'The gain has to be just right', p: ['Below 3, the Wien bridge fades. Above 3, it grows until it hits the supply and its tops are clipped. Exactly 3 is impossible to set by hand and hold.', 'So good designs let the wave control the gain. In 1939 William Hewlett put a small light bulb in the feedback of his first audio oscillator. A larger wave warmed the filament, its resistance rose, and the gain dropped back to 3. That was the HP 200A, the first product of Hewlett-Packard. The two diodes in the demo do the same job in a cruder way.'] },
      { h: 'Worked example', p: ['You want a 1,000 Hz Wien bridge with C = 10 nF. Turn the formula around: R = 0.159 ÷ (f × C) = 0.159 ÷ (1,000 × 0.00000001) = 15,900 Ω. The nearest common value is 16 kΩ, or use 15 kΩ and accept 1,060 Hz.'] },
      { h: 'The guitar amp connection', p: ['The tremolo in many tube amps is a phase shift oscillator. It uses one triode, three capacitors and three resistors, and it runs at only about 3 to 10 Hz. That slow wave turns the volume up and down. If the tremolo stops working, one of those three capacitors is a likely cause. Tube amps hold lethal voltages, even unplugged, so read the safety pages first.'] },
    ],
    key: { formula: 'phase shift: f = 0.065 ÷ (R × C), gain 29<br>Wien: f = 0.159 ÷ (R × C), gain 3', note: 'The R and C network picks the frequency that comes back in step. The amplifier only has to make up the loss.' },
    where: ['Audio signal generators.', 'Tremolo circuits in tube guitar amps.', 'Tone makers in older telephones, organs and test sets.'],
    check: [
      { lv: 'remember', q: 'What gain does a Wien bridge oscillator need to keep going?', opts: ['3', '8', '29'], a: 0, why: 'Its network hands back one third, so the amplifier has to multiply by 3. The phase shift circuit is the one that needs 29.' },
      { lv: 'understand', q: 'You make all the resistors in the timing network larger. The tone…', opts: ['Gets higher', 'Gets lower', 'Stays the same but gets louder'], a: 1, why: 'The frequency depends on 1 ÷ (R × C). More resistance fills and empties the capacitors more slowly.' },
      { lv: 'apply', q: 'A Wien bridge has R = 10 kΩ and C = 100 nF. Its frequency is about…', opts: ['159 Hz', '1,590 Hz', '15,900 Hz'], a: 0, why: 'R × C = 10,000 × 0.0000001 = 0.001 s, and 0.159 ÷ 0.001 = 159 Hz.' },
      { lv: 'analyze', q: 'A Wien bridge works at first power-up, but the tops and bottoms of its wave are flat. The frequency is nearly right. What do you look at first?', opts: ['The timing resistors', 'The timing capacitors', 'The resistors that set the gain'], a: 2, why: 'A nearly correct frequency clears the timing network. Flat tops mean the wave grew into the supply limits, so the gain is too far above 3.' },
    ],
  }),

  page('lcosc', 'Colpitts and Hartley', 'hertz', 'A coil, a capacitor and a tap: how radios make their waves.', {
    what: [
      'For radio frequencies, a coil and a capacitor are perfect. The coil can be tiny, and the tank picks its frequency far more sharply than resistors can.',
      'A tank needs a push. One transistor can give it, if you feed a small share of the swing back in the right place. The question is how to take a share, and there are two classic answers.',
      'In the <em>Colpitts</em> oscillator, the capacitor side of the tank is split into two capacitors, C1 and C2, and the share is taken from the point between them. In the <em>Hartley</em>, the coil is split instead. A connection partway along it, a <em>tap</em>, gives the share. Everything else is the same.',
      'Both are dividers, like the two resistors at the start of this track, but made from parts that waste no energy. Remember it this way: <strong>C</strong>olpitts splits the <strong>c</strong>apacitor, and <strong>H</strong>artley splits the coil, which is measured in <strong>h</strong>enries.',
    ],
    steps: [
      'Two resistors hold the base at a steady voltage. Cb keeps it still for the signal. This is called <em>common base</em>.',
      'The tank rings at the collector. The two parts of the split hand a share of that swing to the emitter.',
      'Suppose the emitter is nudged up. The base stays put, so the transistor conducts less, and the collector rises too.',
      'Collector and emitter move the same way. The share comes back in step, and each swing is topped up.',
    ],
    analogy: 'A child on a swing who learns to pump their legs. They use a little of the swing\'s own motion to time each kick. The tap is that sense of timing: a small sample of the swing, used to decide when to push.',
    tryText: 'Move L up one step, which roughly doubles it, and see how far the frequency drops. It is not by half. Then switch to the Hartley and move the tap: the feedback changes, but the frequency hardly does.',
    deep: [
      { h: 'Working out a Colpitts', p: ['C1 and C2 are in series as far as the coil is concerned, so first combine them: C = C1 × C2 ÷ (C1 + C2). The result is always smaller than either one.', 'With 1 nF and 4.7 nF: 1 × 4.7 ÷ 5.7 = 0.825 nF. With L = 10 µH, L × C = 0.00001 × 0.000000000825 = 8.25 × 10<sup>−15</sup>. The square root is 9.08 × 10<sup>−8</sup>, and 0.159 ÷ 9.08 × 10<sup>−8</sup> = 1.75 MHz.'] },
      { h: 'Working out a Hartley', p: ['Add the two parts of the coil: L = L1 + L2. With 8 µH and 2 µH that is 10 µH. With C = 1 nF, the frequency is 1.59 MHz.', 'This leaves out one thing. If both parts are wound on the same core, their magnetic fields help each other and the whole coil measures more than the sum. In practice you measure the full coil and use that number.'] },
      { h: 'Why it needs four times the L or C', p: ['The formula has a square root in it. Double L × C and the frequency drops only to 0.71 of what it was. To halve the frequency you need four times as much.'] },
      { h: 'Where the tap goes matters', p: ['The classic mistake is to send the share back to the <strong>base</strong> while the emitter sits on ground. From base to collector a transistor turns the signal over, so the share arrives upside down and kills the swing.', 'There is a correct version that drives the base, but then the tap itself must be the grounded point. The two ends of the tank then swing in opposite directions, and that turns the signal over a second time. When you check a drawing, follow the signal around the loop and count the turnovers. An even number, including zero, is in step.'] },
      { h: 'Which one to choose?', table: { head: ['', 'Colpitts', 'Hartley'], rows: [['The split', 'Two capacitors', 'A tap on the coil'], ['Coil', 'Plain, easy to buy', 'Needs a tap'], ['Tuning with one variable capacitor', 'Awkward: it changes the feedback too', 'Easy: the feedback stays the same'], ['Typical home', 'FM transmitters, chips', 'Older AM radios']] } },
      { h: 'Who they were', p: ['Ralph Hartley and Edwin Colpitts both worked for the American telephone company\'s research team in the 1910s, using vacuum tubes. Hartley\'s circuit came in 1915 and Colpitts\' in 1918. In an old tube radio, look for a coil with a tap going to the cathode of the converter tube. That is a Hartley.'] },
    ],
    key: { formula: 'f = 0.159 ÷ &radic;(L × C)', note: 'Colpitts: C is C1 and C2 in series. Hartley: L is L1 + L2. The split sets how much is fed back, and it must return in step.' },
    where: ['The tuning section of AM and FM radios.', 'Small FM transmitters and wireless microphones.', 'Metal detectors: metal near the coil changes L, and so the pitch.'],
    check: [
      { lv: 'remember', q: 'Which oscillator takes its feedback from between two capacitors?', opts: ['Hartley', 'Colpitts', 'Wien bridge'], a: 1, why: 'Colpitts splits the capacitor. Hartley splits the coil.' },
      { lv: 'understand', q: 'Why is the share sent to the emitter, not the base, in these circuits?', opts: ['The base cannot stand any voltage', 'The emitter needs more current to stay warm', 'The emitter and collector move the same way, so the share arrives in step'], a: 2, why: 'With the base held still, emitter up means collector up. Sent to the base, the share would come back upside down.' },
      { lv: 'apply', q: 'A tank runs at 2 MHz. You want 1 MHz and keep the same coil. The capacitance must be…', opts: ['Twice as large', 'Four times as large', 'Half as large'], a: 1, why: 'Frequency follows 1 ÷ √(L × C). Half the frequency needs four times the capacitance.' },
      { lv: 'analyze', q: 'A Colpitts is dead. The base and emitter voltages are normal, and the coil measures good. With a scope you see no wave anywhere. You find that C1, between collector and emitter, is open. Why does that stop it?', opts: ['The transistor loses its bias', 'Nothing carries the swing from the collector back to the emitter', 'The supply is shorted to ground'], a: 1, why: 'The normal voltages show that the bias is fine and nothing is shorted. C1 is the way back. Without it there is an amplifier and no loop.' },
    ],
  }),

  page('xosc', 'The crystal oscillator', 'hertz', 'Quartz sets the time, but an amplifier has to keep it moving.', {
    what: [
      'On the crystal page you saw that a sliver of quartz rings at one very exact frequency. Now look at the circuit around it, because a crystal alone does nothing. It is a bell with nobody to strike it.',
      'The usual circuit is the <em>Pierce oscillator</em>, named after George W. Pierce. It needs one inverter, one crystal, two small capacitors and two resistors. Nearly every microcontroller has the inverter built in, which is why you see only a crystal and two capacitors next to the chip.',
      'It is a close cousin of the Colpitts. At its working frequency the crystal behaves like a coil, and C1 and C2 are the split capacitor. The difference is quality. A good coil and capacitor lose several percent of their energy with each swing. A crystal loses about a hundredth of one percent. The less it loses, the more sharply it holds its frequency.',
    ],
    steps: [
      'Rf joins the inverter\'s output to its input. That holds it halfway between high and low, where it works as an amplifier instead of a switch.',
      'The inverter turns the signal upside down: half a cycle.',
      'The crystal with C1 and C2 turns it over again: another half. That happens only at the crystal\'s own frequency.',
      'Back at the input the signal is in step. Rs keeps the push gentle, so the crystal is not overdriven.',
    ],
    analogy: 'A pendulum clock. The pendulum keeps the time, but it would stop within minutes by itself. The weights and the ticking wheel give it a tiny nudge on each swing. The nudge does not set the time. It only replaces what friction takes.',
    tryText: 'Take the amplifier away and watch the vibration die. Put it back and watch it build. Then change C1 and C2 and see what a few trillionths of a farad do to a watch.',
    deep: [
      { h: 'The load capacitance', p: ['Every crystal is made for a certain <em>load capacitance</em>, printed in its datasheet. Watch crystals often want 12.5 pF. The crystal sees C1 and C2 in series, plus a few picofarads of stray capacitance from the board and the chip.', 'With two equal capacitors: load = C1 ÷ 2 + stray. Two 18 pF parts with 3.5 pF of stray give 9 + 3.5 = 12.5 pF. Turn it around to choose the parts: C1 = 2 × (load − stray).'] },
      { h: 'What the wrong value does', p: ['Too little capacitance makes the crystal run slightly fast, and too much makes it slow. The error is small, tens of parts per million, but it adds up to seconds a day. If a homemade clock always drifts the same way, check these two capacitors first.'] },
      { h: 'If it won\'t start', list: ['The capacitors are too large. The inverter has to work harder to drive them.', 'Rf is missing. The inverter then rests fully high or fully low, where it cannot amplify.', 'The crystal has been dropped. Quartz can crack.', 'The tracks between crystal and chip are too long, or dirty with solder flux.', 'You are measuring it. An ordinary probe adds 10 pF or more, which can stop a weak oscillator. Look at the divided-down output instead.'] },
      { h: 'Slow to wake up', p: ['Because a crystal loses so little energy, it also takes many swings to build up. A 16 MHz crystal needs a few thousandths of a second. A 32,768 Hz watch crystal can take a second or more. Designers have to allow for that when a chip wakes from sleep.'] },
    ],
    key: { formula: 'C1 = C2 = 2 × (C<sub>load</sub> − C<sub>stray</sub>)', note: 'The crystal sets the frequency, the capacitors trim it, and the amplifier keeps it alive. A crystal and two capacitors with no amplifier is not an oscillator.' },
    where: ['Beside almost every microcontroller: a small silver can and two tiny capacitors.', 'Quartz watches and clocks.', 'Radio transmitters, where the law requires them to stay on frequency.'],
    check: [
      { lv: 'remember', q: 'What is the usual circuit for a crystal beside a microcontroller called?', opts: ['Hartley', 'Pierce', 'Wien bridge'], a: 1, why: 'The inverter is inside the chip, so you see only the crystal and its two capacitors.' },
      { lv: 'understand', q: 'What is Rf, the large resistor across the inverter, for?', opts: ['It sets the frequency', 'It protects the crystal from heat', 'It holds the inverter halfway, so it can amplify'], a: 2, why: 'A logic inverter normally sits fully high or fully low. Joined to its own output, it rests in the middle, where a small change in gives a large change out.' },
      { lv: 'apply', q: 'A crystal wants a 12.5 pF load. The board adds about 3.5 pF of stray capacitance. C1 and C2 should each be…', opts: ['9 pF', '12.5 pF', '18 pF'], a: 2, why: '2 × (12.5 − 3.5) = 18 pF. In series, two 18 pF parts make 9 pF, and the stray adds the rest.' },
      { lv: 'analyze', q: 'Two clocks use the same crystal type and chip. A keeps good time. B gains 3 seconds every day, always the same. Which difference fits?', opts: ['B has smaller load capacitors', 'B has a weaker battery', 'B has a dead inverter'], a: 0, why: 'A steady small gain means the crystal runs slightly fast, which too little load capacitance causes. A dead inverter would stop the clock. A weak battery would not give a steady 3 seconds fast.' },
    ],
  }),

  page('tunnel', 'The tunnel diode oscillator', 'hertz', 'A diode that gives energy back, so no transistor is needed.', {
    what: [
      'Every oscillator so far had a transistor or a chip to put energy back. This one has a diode with two legs.',
      'In almost every part, more voltage means more current. A <em>tunnel diode</em> breaks that rule. Its current rises to a peak at about 0.065 V. Then, as the voltage goes on up, the current <strong>falls</strong>, until it reaches a valley near 0.33 V. After that it acts like an ordinary diode.',
      'That downhill part is called <em>negative resistance</em>. A normal resistor takes energy out of a swing and turns it into heat. On the downhill part the opposite happens: the diode adds to the swing. The energy comes from the battery.',
      'So hold the diode on its downhill part with a small steady voltage, connect a coil and a capacitor to pick the frequency, and the tank rings by itself.',
    ],
    steps: [
      'R1 and R2 divide the 1.5 V battery down to a small fraction of a volt. That sets the resting point.',
      'The coil L carries that steady voltage to the diode.',
      'L and C ring at their own frequency.',
      'As the swing moves the diode along its downhill part, the diode gives back more than the tank loses. The swing grows until it reaches the ends of the slope.',
    ],
    analogy: 'Picture a playground slide with a bump at the top and a dip at the bottom. On the flat ground on either side, a rolling ball slows down. On the slope between, it speeds up. The resting voltage decides where you put the ball down.',
    tryText: 'Move the resting point along the curve with R1. The circuit runs only when it sits on the downhill part. Find where it stops on each side.',
    deep: [
      { h: 'Working out the bias', p: ['R1 = 68 Ω and R2 = 10 Ω on 1.5 V: with nothing connected, the middle is at 1.5 × 10 ÷ 78 = 0.19 V. The diode draws a little over 2 mA, which pulls it down to about 0.17 V. That is well inside the downhill part.', 'R2 has to be small. If the source feeding the diode has more resistance than the slope of the curve, about 40 Ω here, the diode jumps to one side and stays there.'] },
      { h: 'Why it is called a tunnel diode', p: ['The junction inside is extremely thin, less than a hundred atoms or so. Electrons that do not have enough energy to climb over the barrier can still appear on the other side. This is a real effect of quantum physics, called tunneling. Leo Esaki discovered it in diodes in 1957 at the company that became Sony, and shared the 1973 Nobel Prize in Physics.'] },
      { h: 'Good and bad points', table: { head: ['Good', 'Bad'], rows: [['Extremely fast: it works at microwave frequencies', 'Very small swing, a few tenths of a volt'], ['Simple: two legs, very low voltage', 'Very little power'], ['Handles heat, cold and radiation well', 'Two legs, so its input and output are the same point']] } },
      { h: 'Where did they go?', p: ['In the 1960s nothing else was as fast. Tunnel diodes triggered laboratory oscilloscopes and served in early UHF television tuners and satellite receivers. Better transistors replaced them, and they are now a collector\'s part. The idea lives on: any oscillator can be described as something with negative resistance that cancels the loss in a tank.'] },
      { h: 'If you find one', list: ['Do not test it with a meter\'s diode setting. The current may be too much for it.', 'Solder quickly. Too much heat ruins it.', 'Its downhill part shows only on a curve tracer, or in a circuit made for it.'] },
    ],
    key: { formula: 'more voltage, less current = energy given back', note: 'It needs a supply that holds it on the downhill part, and a coil and capacitor to set the frequency: f = 0.159 ÷ √(L × C).' },
    where: ['Trigger circuits in 1960s oscilloscopes.', 'Early microwave and satellite receivers.', 'Physics labs, where tunnel diode oscillators still make very sensitive measurements.'],
    check: [
      { lv: 'remember', q: 'What is the part of the curve where more voltage gives less current called?', opts: ['Negative resistance', 'Reverse bias', 'Saturation'], a: 0, why: 'It behaves the opposite way to a resistor: it feeds a swing instead of damping it.' },
      { lv: 'understand', q: 'Why does the tunnel diode need no transistor to keep the tank ringing?', opts: ['It stores energy like a battery', 'It has no losses at all', 'On its downhill part it adds energy to the swing'], a: 2, why: 'The energy comes from the battery. The diode\'s curve turns that steady supply into a push, which is the amplifier\'s job.' },
      { lv: 'apply', q: 'R1 = 90 Ω and R2 = 10 Ω divide 1.5 V. With no diode connected, the middle is at…', opts: ['0.015 V', '0.15 V', '1.35 V'], a: 1, why: '1.5 × 10 ÷ (90 + 10) = 0.15 V.' },
      { lv: 'analyze', q: 'A tunnel diode oscillator is silent. The coil, the capacitor and the diode all test good. The diode rests at 0.03 V. What is wrong?', opts: ['The bias is too low, so it sits before the peak', 'The bias is too high, so it sits past the valley', 'The coil is too small'], a: 0, why: 'The peak is at about 0.065 V. At 0.03 V the diode is still on the uphill part, where it acts like a resistor. The coil tested good, and its size changes only the frequency.' },
    ],
  }),

  page('oscfix', 'Find the mistake: fix the chart', null, 'Seven drawings from a real chart. None of them would run.', {
    what: [
      'There is a colorful chart called "Types of Oscillator" with seven small schematics on it. The names and the uses on it are mostly right. The circuits are not: built as drawn, not one of them would oscillate.',
      'That makes it excellent practice. Wrong schematics are common, in books, in videos and on the internet, and a drawing that looks tidy can still be impossible. Being able to say "that can\'t work, and here is why" saves you hours at the bench.',
      'You do not need to know every circuit by heart. Ask four questions, in this order: <strong>Is there power? Is there an amplifier? Is there a timing part? Is there a way back that arrives in step?</strong> The first "no" is your answer.',
    ],
    steps: [
      'Power: find the supply, and follow it to the part that does the work. Then check that nothing shorts it.',
      'Amplifier: find the transistor, chip or tunnel diode. If there are only resistors, coils, capacitors or a crystal, it can only fade.',
      'Timing part: R and C together, L and C together, or a crystal. One kind of part alone is not enough.',
      'The way back: put your finger on the output and trace a path to the input. Then count the turnovers. An odd number arrives upside down, unless the timing part adds the missing half cycle.',
    ],
    analogy: 'A pilot\'s checklist. Pilots know how to fly, but they still go through the list in the same order every time, because the thing you skip is the thing that gets you.',
    tryText: 'Each drawing is redrawn from the chart and cut down to its main mistake. (We gave the Colpitts and Hartley the 9 V supply the chart left out, and the Colpitts a bias resistor, so they get a fair chance.) The solver runs it as drawn, so you can see it fail. Find the mistake and the corrected circuit runs in its place.',
    deep: [
      { h: 'What else is wrong on the chart', table: { head: ['Drawing', 'Main mistake', 'Also wrong'], rows: [['RC phase shift', 'No resistors to ground between the capacitors', 'The two op-amp inputs are joined together'], ['Wien bridge', 'A gap in the feedback wire', 'The two inputs are joined, there is no ground, and one R is drawn as a capacitor'], ['Crystal', 'No amplifier', 'No supply and no output'], ['Colpitts', 'Feedback goes to the base', 'The coil\'s far end goes nowhere, and nothing biases the base'], ['Hartley', 'No capacitor in the tank', 'The coils short the supply to ground'], ['Tunnel diode', 'No supply, no coil, no capacitor', ''], ['Relaxation', 'The capacitor is on the output', 'The input is wired to ground']] } },
      { h: 'Give the drawing a fair chance', p: ['Schematics often leave things out on purpose. Op-amp power pins are usually not drawn, and a chip may contain the amplifier. So before you call it wrong, ask whether the missing piece is simply assumed. A crystal and two capacitors next to a microcontroller is fine, because the inverter is inside the chip. The same three parts by themselves are not.'] },
      { h: 'The same list finds a broken one', p: ['A real oscillator that has died was correct once, so something has failed. Go through the four questions again, now with a meter. Measure the supply. Measure the resting voltages of the transistor or chip. Check the timing parts. Then look for a break in the way back. The order still matters: a dead supply makes every later reading meaningless.'] },
      { h: 'Running fast or slow is a different fault', p: ['If it oscillates at all, power, amplifier and feedback are working. A wrong frequency points straight at the timing part. Flat tops point at too much gain. Knowing what is <em>not</em> broken is half of troubleshooting.'] },
    ],
    key: { formula: 'power &rarr; amplifier &rarr; timing &rarr; way back, in step', note: 'Four questions, always in the same order. The first "no" is the fault.' },
    where: ['Any schematic you find online, before you order the parts.', 'Repairing a radio with a dead local oscillator.', 'Checking your own drawings, when you start designing.'],
    check: [
      { lv: 'remember', q: 'Which question comes first on the checklist?', opts: ['Is there power?', 'Is there a timing part?', 'Does the feedback arrive in step?'], a: 0, why: 'Without power, nothing else you measure means anything.' },
      { lv: 'understand', q: 'Why can a circuit made only of a coil, a capacitor and a battery never be a lasting oscillator?', opts: ['The battery\'s voltage is too low', 'Nothing in it can feed the swing in step, so it fades', 'It has no resistor to set the speed'], a: 1, why: 'It rings once when you connect the battery, then dies away. The battery has energy to give, but it takes an amplifier to turn steady DC into well-timed pushes.' },
      { lv: 'apply', q: 'You trace a loop: an inverting amplifier, then a second inverting amplifier, then a straight wire back. How many turnovers, and does it arrive in step?', opts: ['One, so it arrives upside down', 'Two, so it arrives in step', 'Three, so it arrives upside down'], a: 1, why: 'Two inverting stages turn the signal over twice, which brings it back the right way up.' },
      { lv: 'analyze', q: 'A friend\'s schematic shows a 9 V supply, a good transistor amplifier, and a coil and capacitor at its collector. No wire leads from the collector side back to the emitter or base. What will it do?', opts: ['Oscillate at the frequency of the coil and capacitor', 'Overheat, because the supply is shorted', 'Nothing by itself: it is a tuned amplifier waiting for a signal'], a: 2, why: 'Power, amplifier and timing part are all there. The fourth question gets the "no": there is no way back. It would amplify a signal at one frequency, but it cannot make its own.' },
    ],
  }),
];
