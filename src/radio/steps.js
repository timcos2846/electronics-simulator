// "Tube radios" track: two modules in the Learn > Tubes line.
//  1. Anatomy of a tube radio: a busy schematic, de-cluttered in stages, then
//     one block at a time with everything else hidden.
//  2. Restore a tube radio, power supply first: safety, continuity from the
//     plug around to the plug, winding checks, a low-voltage transformer test,
//     a dim-bulb first power-up, then silicon diodes and E = I × R.
// Teaching stance (Tim): assume nothing, isolate one block at a time, safety
// first, power supply first. Each step: why it matters, a "Do this" box, a
// check, and the Next button stays inside the track.

export const PARTS = [
  { id: 'anatomy', title: 'Anatomy of a tube radio', short: 'Anatomy' },
  { id: 'restore', title: 'Restore it: power supply first', short: 'Restore' },
];

// A practice step. `practice` is the set's key in src/practice/radio.js.
const practice = (part, key, title, text, view) => ({
  id: `p-${key}`, part, practice: key, title: `Practice: ${title}`, view, body: [text],
  todo: 'Answer one question at a time. Miss one and it comes back later.', controls: ['practice'],
});
const q = (qq, opts, a, why) => ({ q: qq, opts, a, why });

export const STEPS = [
  // ---------------- Anatomy ----------------
  {
    id: 'scary', lv: 'understand', part: 'anatomy', title: 'Don\'t let the schematic scare you',
    view: { sheet: 'radio', clutter: 0, mode: 'full' },
    body: [
      'This is the complete circuit of a typical 1950s AM/FM table radio, the kind you find at flea markets in Europe and North America. Five tubes, a power transformer and a loudspeaker.',
      'If it looks like a pizza menu, good. That is how it looks to almost everybody the first time, including people who read schematics for a living. Nobody reads a sheet like this all at once.',
      'The trick experienced restorers use: <em>hide everything you don\'t need right now</em>. They load the service manual into a drawing program and paint over the clutter, one layer at a time.',
    ],
    todo: 'Press <b>Hide clutter</b> three times. Watch what disappears each time: first the notes and voltages, then the part numbers and values, then the band switch (it picks AM, FM or record player).',
    controls: ['clutter'], done: (s) => s.clutter >= 3,
    tip: 'Drag to move around the drawing. Pinch or scroll to zoom. The ⤢ button fits it back on screen.',
  },
  {
    id: 'blocks', lv: 'understand', part: 'anatomy', title: 'A radio is a chain of blocks',
    view: { sheet: 'radio', clutter: 3, mode: 'blocks' },
    body: [
      'With the clutter gone you can see that the radio is built from a handful of blocks. Each block has one job, and the signal passes from one to the next like a relay race.',
      'Once you know the blocks, any tube radio from the 1930s to the 1960s looks familiar. The parts change; the blocks hardly do. One block has a dangerous exception: many small sets have no power transformer. You will learn to spot them before you open a radio.',
    ],
    todo: 'Tap each of the eight colored blocks to see what it does.',
    controls: ['blockinfo'], done: (s) => s.visited.size >= 8,
  },
  {
    id: 'signal', lv: 'analyze', part: 'anatomy', title: 'Follow the signal',
    view: { sheet: 'radio', clutter: 3, mode: 'signal' },
    body: [
      'This radio has three ways in: FM from the dipole antenna, AM from the ferrite rod, and a record player plugged into the PU (pickup) socket. They all come out of the same speaker.',
      'Watch where each path enters and where they join. Knowing the path tells you where to look when one band works and another doesn\'t.',
    ],
    todo: 'Play all three signal paths.',
    controls: ['paths'], quiz: [q('Which blocks do all three paths share?', ['Only the speaker', 'Audio preamp and power amp (from the volume control onward)', 'Every block, from the antenna onward'], 1, 'All three meet at the volume control. From there on, FM, AM and records use the same audio stages. So if all three are silent, look at the audio end or the power supply first.')],
    done: (s) => s.played.size >= 3,
  },
  {
    id: 'b-psu', lv: 'remember', part: 'anatomy', title: 'Block 1: the power supply', block: 'psu',
    view: { sheet: 'radio', clutter: 3, mode: 'iso', iso: 'psu' },
    body: [
      'Every other block depends on this one, which is why a restoration starts here. Wall power (line voltage) comes in through the plug and fuse to the <em>power transformer</em>, the heavy lump of iron.',
      'The transformer makes about 200 V AC for the high-voltage supply and 6.3 V AC for the tube heaters. The <em>rectifier</em> turns the 200 V AC into DC, and the <em>filter capacitors</em> and <em>dropping resistor</em> smooth it into steady B+: 250 V and 210 V.',
    ],
    safety: 'B+ of 250 V can kill. The filter capacitors can hold that charge after the plug is pulled. Every tube radio deserves the same respect.',
    chips: [['plug', 'Plug'], ['fuse', 'Fuse'], ['selector', 'Voltage selector'], ['switch', 'On/off switch'], ['ptrans', 'Power transformer'], ['rect', 'Rectifier'], ['caps', 'Filter capacitors'], ['rdrop', 'Dropping resistor'], ['heaters', 'Tube heaters']],
    todo: 'Press <b>Show where the high voltage goes</b>, then answer the question.',
    controls: ['chips', 'hv'], quiz: [q('Which part turns AC into DC?', ['The power transformer', 'The rectifier', 'The fuse'], 1, 'The rectifier only lets current through one way, so the AC comes out as bumpy DC. The capacitors then smooth the bumps.')],
    done: (s) => s.hv,
  },
  practice('anatomy', 'power', 'the power supply', 'Before you move on, make sure of this block. It comes first in every repair, and it is the dangerous one. The drawing still shows only the power supply, so look back at it whenever you like.', { sheet: 'radio', clutter: 3, mode: 'iso', iso: 'psu' }),
  {
    id: 'b-fm', lv: 'remember', part: 'anatomy', title: 'Block 2: the FM front end', block: 'fm',
    view: { sheet: 'radio', clutter: 3, mode: 'iso', iso: 'fm' },
    body: [
      'FM stations broadcast between 88 and 108 MHz, far too high for the rest of the radio to handle directly. The FM tuner, often a separate shielded box, does two jobs with one <em>ECC85</em> double triode.',
      'The first half <em>amplifies</em> the weak signal from the antenna. The second half <em>oscillates</em> and <em>mixes</em>, shifting whatever station you tune to down to one fixed frequency: <em>10.7 MHz</em>. That is the intermediate frequency, or IF.',
    ],
    chips: [['fmant', 'FM antenna input'], ['ecc85', 'ECC85 double triode'], ['fmtank', 'Tuned circuit + gang'], ['fmosc', 'Oscillator coil'], ['ift1', 'First IF transformer']],
    restore: 'FM tuners are delicate. Leave the coils alone: bending a single turn detunes them.',
    todo: 'Tap the parts to find them, then answer the question.',
    controls: ['chips'], quiz: [q('What frequency leaves the FM tuner?', ['The station\'s own frequency', '10.7 MHz, whatever station you tune', '455 kHz'], 1, 'Right. The tuner converts every station to 10.7 MHz, so the next blocks only have to be good at one frequency.')],
  },
  {
    id: 'b-am', lv: 'remember', part: 'anatomy', title: 'Block 3: the AM front end', block: 'am',
    view: { sheet: 'radio', clutter: 3, mode: 'iso', iso: 'am' },
    body: [
      'AM (medium and long wave) is picked up by the <em>ferrite rod antenna</em>: a coil wound on a bar of magnetic ceramic inside the cabinet. That is why turning an AM radio changes the reception: the rod is directional.',
      'The coil and one section of the <em>tuning gang</em> (the variable capacitor turned by the tuning knob) form a tuned circuit. It lets one station through and rejects the rest. The A socket is for a long wire antenna.',
    ],
    chips: [['ferrite', 'Ferrite rod antenna'], ['amext', 'External antenna socket'], ['amgang', 'Tuning gang section']],
    todo: 'Tap the parts to find them, then answer the question.',
    controls: ['chips'], quiz: [q('What picks AM stations out of the air?', ['The coil on the ferrite rod', 'The loudspeaker', 'The rectifier'], 0, 'Yes. The rod concentrates the radio wave\'s magnetic field through the coil, and the tuning gang selects one station.')],
  },
  {
    id: 'b-mix', lv: 'understand', part: 'anatomy', title: 'Block 4: mixer and oscillator', block: 'mix',
    view: { sheet: 'radio', clutter: 3, mode: 'iso', iso: 'mix' },
    body: [
      'This is the clever bit, called the <em>superheterodyne</em>. The triode half of the <em>ECH81</em> is an oscillator: it makes its own signal, always 455 kHz above the station you are tuned to. The heptode half mixes that with the station.',
      'Out of the mix comes the difference: <em>455 kHz</em>, for every AM station. Think of it as a gearbox: whatever speed comes in, the same speed goes out. On FM the heptode simply works as an extra 10.7 MHz amplifier.',
    ],
    chips: [['ech81', 'ECH81 triode-heptode'], ['amosc', 'AM oscillator coil + gang'], ['ift2', 'Second IF transformer']],
    todo: 'Tap the parts to find them, then answer the question.',
    controls: ['chips'], quiz: [q('You tune from a station at 600 kHz to one at 1000 kHz. The IF…', ['stays at 455 kHz', 'rises to 855 kHz', 'drops to zero'], 0, 'Exactly. The oscillator moves with the tuning knob (the gang has a section for it), so the difference stays at 455 kHz.')],
  },
  {
    id: 'osc', lv: 'apply', part: 'anatomy', title: 'Tune in a station yourself', block: 'mix',
    view: { sheet: 'radio', clutter: 3, mode: 'iso', iso: 'mix' },
    body: [
      'Now use what you know. When you turn the tuning knob, two sections of the gang move together. One picks out the station. The other sets the oscillator, always <em>455 kHz above</em> the station.',
      'A restorer uses this sum to check that the oscillator is running, and running in the right place.',
    ],
    todo: 'Work out where the oscillator must be for a station at 940 kHz.',
    controls: ['number'],
    number: { q: 'You tune to 940 kHz. What frequency does the oscillator make?', unit: 'kHz', answer: 1395, tol: 1, why: '940 + 455 = 1395 kHz. The mixer takes the difference, 1395 − 940, and out comes 455 kHz.', hint: 'The oscillator is always 455 kHz above the station.' },
    done: (s) => s.numOK,
  },
  {
    id: 'b-if', lv: 'remember', part: 'anatomy', title: 'Block 5: the IF amplifier', block: 'if',
    view: { sheet: 'radio', clutter: 3, mode: 'iso', iso: 'if' },
    body: [
      'Because every station now arrives at the same frequency, this stage can be tuned once at the factory and left alone. The <em>EF89</em> pentode amplifies the IF signal, and the <em>IF transformers</em> (the metal cans) pass only a narrow band around 455 kHz or 10.7 MHz.',
      'That narrow band is what separates neighboring stations. The AGC line (automatic gain control) turns the gain down on strong stations so they don\'t blast you.',
    ],
    restore: 'Never turn the cores in the IF cans "to see what happens". Alignment needs a signal generator and comes last in a restoration, if at all.',
    chips: [['ef89', 'EF89 pentode'], ['ift3', 'IF transformer to the detector']],
    todo: 'Tap the parts to find them, then answer the question.',
    controls: ['chips'], quiz: [q('Should you turn the IF can cores to see if reception improves?', ['No. Alignment needs proper instruments, and comes last', 'Yes, a quarter turn each is harmless'], 0, 'Right. Most "badly aligned" radios were fine until someone twiddled them. Fix the power supply and the parts first.')],
  },
  practice('anatomy', 'tuning', 'tuning in a station', 'These questions cover blocks 2 to 5: the two front ends, the mixer and the IF amplifier. The whole radio is on the drawing again, with the clutter hidden.', { sheet: 'radio', clutter: 3, mode: 'full' }),
  {
    id: 'b-det', lv: 'remember', part: 'anatomy', title: 'Block 6: the detectors', block: 'det',
    view: { sheet: 'radio', clutter: 3, mode: 'iso', iso: 'det' },
    body: [
      'The detector takes the radio-frequency signal off and leaves the audio. This radio has two: a <em>ratio detector</em> for FM (two diodes working against each other, inside the EABC80) and a single <em>diode</em> for AM.',
      'The record player input (PU) joins here too, through the band switch, and everything lands on the <em>volume control</em>. Look closely: the power switch S1 is on the back of the volume control. You will meet it again in the restoration.',
    ],
    chips: [['ratio', 'FM ratio detector diodes'], ['amdet', 'AM detector diode'], ['phono', 'Record player socket'], ['volume', 'Volume control (with S1)']],
    todo: 'Tap the parts to find them, then answer the question.',
    controls: ['chips'], quiz: [q('What comes out of the detector?', ['Audio, the sound itself', 'A 455 kHz signal', 'DC for the heaters'], 0, 'Yes. From here on the signal is audio, the same as from the record player.')],
  },
  {
    id: 'b-audio', lv: 'remember', part: 'anatomy', title: 'Block 7: audio preamp and tone', block: 'audio',
    view: { sheet: 'radio', clutter: 3, mode: 'iso', iso: 'audio' },
    body: [
      'The audio from the volume control is still small: a fraction of a volt. The triode in the <em>EABC80</em> amplifies it about fifty times. This is the same job the 12AX7 does in the tube amp lessons.',
      'The <em>tone control</em> is a capacitor and a variable resistor that bleed away some of the treble when you turn it down.',
    ],
    chips: [['eabc80', 'EABC80 triode'], ['tone', 'Tone control']],
    todo: 'Tap the parts to find them, then answer the question.',
    controls: ['chips'], quiz: [q('Which tube amplifies the audio before the output stage?', ['The triode section of the EABC80', 'The ECC85', 'The rectifier'], 0, 'Right. One glass bulb, four jobs: three diodes for detection and a triode for audio.')],
  },
  {
    id: 'b-out', lv: 'understand', part: 'anatomy', title: 'Block 8: power amp and speaker', block: 'out',
    view: { sheet: 'radio', clutter: 3, mode: 'iso', iso: 'out' },
    body: [
      'The <em>EL84</em> pentode turns the audio into real power: a few watts. It works at high voltage and low current. A loudspeaker needs the opposite: low voltage and high current.',
      'The <em>output transformer</em> does the swap. It is the part you least want to lose. Originals are hard to find, and a failing power supply or a shorted coupling capacitor can burn it out. One more reason to restore the power supply first.',
    ],
    chips: [['el84', 'EL84 output pentode'], ['ot', 'Output transformer'], ['spk', 'Loudspeaker']],
    todo: 'Tap the parts to find them, then answer the question.',
    controls: ['chips'], quiz: [q('Why does the EL84 need an output transformer?', ['To match its high voltage and low current to the speaker\'s low voltage and high current', 'To turn AC into DC', 'To tune in stations'], 0, 'Exactly. Without it, the speaker would get almost nothing and the tube would be badly loaded.')],
  },
  practice('anatomy', 'sound', 'from signal to sound', 'These questions cover blocks 6 to 8: the detectors, the audio preamp, and the power amp with its speaker. Some ask you to use the whole signal path to find a fault.', { sheet: 'radio', clutter: 3, mode: 'full' }),
  {
    id: 'namegame', lv: 'remember', part: 'anatomy', title: 'Check yourself: name that block',
    view: { sheet: 'radio', clutter: 3, mode: 'game' },
    body: ['One block lights up at a time. Name it. Five right in a row and you\'re ready to pick up a screwdriver.'],
    todo: 'Name five highlighted blocks correctly.',
    controls: ['game'], done: (s) => s.gameRight >= 5,
  },
  // ---------------- Restore ----------------
  {
    id: 'safety', lv: 'apply', part: 'restore', title: 'Safety first, every time', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'You are about to restore this radio, starting where every good restoration starts: the power supply. Just as in the anatomy module, you only look at one block. Everything else is hidden.',
      'This radio has a <em>power transformer</em>, which keeps the metal chassis apart from the wall wiring. Many small table radios have none, and their chassis can be live. If you own a tube radio, finish the step "Hot-chassis radios" before you open it.',
      'The rules, before any tool touches the chassis: <em>unplug it</em> (not just switched off). Assume the filter capacitors are still charged until you have measured them. Keep one hand in your pocket when anything is live, and never measure resistance on a powered circuit.',
    ],
    safety: 'Real tube radios run at 250 V and more. This bench is virtual so you can practice the habits safely, but the habits are real.',
    todo: '1. Set the meter to <b>DC V</b>. Put the black probe on <b>Chassis</b> and the red probe on <b>C20a +</b>. 2. Press <b>Discharge the capacitors</b>. 3. Measure again: it should read 0 V.',
    controls: ['meter', 'discharge'], meterModes: ['dcv'],
    done: (s) => s.radio.discharged && s.log.some((m) => m.mode === 'dcv' && m.pair === 'C1|GND' && m.after),
  },
  {
    id: 'find', lv: 'remember', part: 'restore', title: 'Find each part', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'Before testing anything, match the schematic to the real chassis. On this radio the power transformer is the big lump of iron at the back; the fuse sits in a clip holder next to the voltage selector, and the selenium rectifier is a stack of square plates.',
      'Everything on this sheet you can find and touch on the radio itself. That is the first thing a restorer does.',
    ],
    todo: 'Find each part the panel asks for by tapping it on the schematic.',
    controls: ['find'], done: (s) => s.found.size >= 8,
  },
  {
    id: 'liveoff', lv: 'understand', part: 'restore', title: 'Live, even when switched off', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'Here is something many beginners never think about. A two-pin plug like this one fits the outlet either way around, so you don\'t know which pin is live.',
      'An open switch stops current, but not voltage. With no current flowing there is no voltage drop (E = I × R, and I is zero), so <em>everything on the live side of the switch sits at the full line voltage</em>, even with the radio switched off.',
      'For this lesson only, the radio is plugged in. Red shows what is live.',
    ],
    todo: 'With the switch <b>off</b>, try the plug both ways around. See which parts are live each time.',
    controls: ['orient', 'switch'], quiz: [q('The radio is switched off but still plugged in. Can the fuse and the transformer primary be live?', ['Yes, depending on which way the plug is in', 'No, it\'s switched off', 'Only if the fuse has blown'], 0, 'Right. One way around, live runs through the fuse and the whole primary right up to the switch. That is why you unplug, every time. A common upgrade is a polarized plug, which has one wide blade and fits only one way. Then the fuse and the switch can both be wired into the live (hot) wire for good.')],
    done: (s) => s.orientSeen.size >= 2,
  },
  {
    id: 'hotchassis', lv: 'understand', part: 'restore', title: 'Hot-chassis radios', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'The radio on this bench is one of the safer kinds, because its power transformer sits between the wall and the chassis. No wire joins the two sides. This is called <em>isolation</em>.',
      'Millions of small radios left the transformer out to save money. The best known kind is the <em>All American Five</em>, a five-tube table set. One side of the line goes straight into the circuit, and often straight to the metal chassis. With the plug one way around, <em>the whole chassis sits at 120 V</em>. In some sets it even becomes live when you switch <em>off</em>, because of where the switch is wired. This is a <em>hot chassis</em>. Touch it and anything grounded, such as a pipe or a grounded test instrument, and the current goes through you.',
      '<b>How to spot one.</b> There is no heavy transformer with several wires where the line cord comes in. (The small one near the speaker is the output transformer.) The tube heaters are wired in a chain, so their voltages add up to about the line voltage. The first number in an American tube\'s name is roughly its heater voltage: 12BE6, 12BA6, 12AV6, 50C5 and 35W4 give 12 + 12 + 12 + 50 + 35 = 121 V.',
      '<b>How to work on one.</b> With the plug out, the usual rules are enough: unplug, discharge, measure. To run it on the bench, plug it into an <em>isolation transformer</em>, which gives 120 V in and 120 V out with no wire between them. A dim-bulb tester does not isolate, and neither does a variac (a transformer with an adjustable output but only one winding).',
      '<b>Before you give it back.</b> Install a <em>polarized plug</em> and wire the switch and a fuse into the hot wire, so the chassis side goes to neutral. Put back every knob, the back cover and the insulating washers. They are all that keeps a hand away from the metal.',
    ],
    safety: 'Even on an isolation transformer, B+ can still kill you, and so can touching two points of the circuit at once. If you are not sure which kind of radio you have, treat the chassis as live.',
    todo: 'Find the power transformer on this drawing, the part that a hot-chassis radio does not have. Then answer both questions.',
    controls: [], quiz: [
      q('Why can the chassis of a radio with no power transformer give you a shock?', ['One side of the wall wiring can be joined straight to it', 'Its tubes run at a higher voltage than in other radios', 'Its filter capacitors can never be discharged'], 0, 'Right. Nothing separates the chassis from the line, so which way the plug goes in can decide whether the metal is live.'),
      q('You must measure voltages in a hot-chassis radio while it plays. What do you plug it into?', ['A dim-bulb tester', 'An isolation transformer', 'A power strip with a switch'], 1, 'Right. Only the isolation transformer breaks the direct path to the wall. A dim bulb limits the current in a short, but the chassis can still be live.'),
    ],
  },
  practice('restore', 'safety', 'safety and line voltage', 'These habits protect your life, so get them solid before you pick up the meter. The radio is unplugged again.', { sheet: 'psu' }),
  {
    id: 'continuity', lv: 'apply', part: 'restore', title: 'Continuity: follow the power path', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'Unplugged again. Now check that wall power can get all the way around: plug pin 1, cord, fuse clip, fuse, fuse clip, primary winding, voltage selector, switch, and back to plug pin 2.',
      'Measure one link at a time with the ohmmeter. A good wire, clip, fuse or closed switch reads almost <em>0 Ω</em>. The primary winding reads about <em>33 Ω</em>. OL means open: no path at all. Every good link paints green.',
    ],
    tip: 'Your meter leads themselves read about 0.1 Ω. That\'s normal.',
    todo: 'Check every link from <b>Plug pin 1</b> around to <b>Plug pin 2</b> until the whole path is green. Hint: one link will read OL until you do something to it.',
    controls: ['meter', 'switch'], meterModes: ['ohm'],
    done: (s) => ['cord1', 'clip1', 'fuse', 'clip2', 'lead', 'prim', 'sel', 'selw', 'sw', 'cord2'].every((k) => s.paint[k] === 'good'),
  },
  {
    id: 'windings', lv: 'apply', part: 'restore', title: 'Winding resistances', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'The transformer is the most expensive part in the power supply, so check it before you trust it. Each winding is one long piece of copper wire: it should read a definite, low resistance. Between separate windings, and from a winding to the chassis, there must be <em>no</em> path at all.',
      'A winding that reads OL is open: the transformer needs rewinding or replacing. But a normal reading does not prove the transformer is good. A few turns shorted together hardly change the resistance. The next test catches that.',
    ],
    todo: 'Measure all five rows in the table.',
    controls: ['meter', 'table'], meterModes: ['ohm'],
    done: (s) => s.tableDone >= 5,
  },
  {
    id: 'gentest', lv: 'apply', part: 'restore', title: 'A safe transformer test', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'Instead of plugging the radio into the wall, feed the primary a gentle <em>10 V AC</em> from a signal generator. Every winding then gives a scaled-down copy of its normal voltage, all of them low enough to work on. That is only true while the 10 V goes into the <em>primary</em>.',
      'The transformer is rated 220 V in, 200 V out on the high-voltage winding. So 10 V in should give 10 × 200 ÷ 220 out. A winding with shorted turns gives far less, and the transformer hums.',
    ],
    safety: 'Never connect the generator to the wrong winding. A transformer works both ways. Put 10 V into the 6.3 V heater winding and it steps up: 10 × 220 ÷ 6.3 is about 350 V on the primary and the plug pins. Find the primary with the ohmmeter first, unplug the radio and discharge the capacitors.',
    todo: '1. Predict the high-voltage winding\'s output. 2. Connect the generator. 3. Measure AC volts across the high-voltage winding (end 1 to end 2) and the heater winding (heater to chassis).',
    controls: ['number', 'gen', 'meter'], meterModes: ['acv'],
    number: { q: 'With 10 V AC on the primary, what will the high-voltage winding read?', unit: 'V AC', answer: 9.09, tol: 0.5, why: '10 × 200 ÷ 220 = 9.1 V. The heater winding: 10 × 6.3 ÷ 220 = 0.29 V.', hint: 'Multiply 10 V by the ratio: 200 V out for every 220 V in.', next: 'Now connect the generator and measure it.' },
    done: (s) => s.numOK && s.log.some((m) => m.mode === 'acv' && m.pair === 'HT1|HT2' && m.gen) && s.log.some((m) => m.mode === 'acv' && (m.pair === 'GND|H1') && m.gen),
  },
  practice('restore', 'unplugged', 'testing with the plug out', 'These questions cover everything you can learn about a power supply before it ever sees the wall: continuity, winding checks and the generator test.', { sheet: 'psu' }),
  {
    id: 'dimbulb', lv: 'analyze', part: 'restore', title: 'First power-up: the dim-bulb tester', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'Time to plug into real wall power (line voltage), but gently. This set came from Germany, where wall outlets gave 220 V, so the bench runs at 220 V. A North American owner would set the voltage selector to 125, because wall power today is about 120 V and the old 110 setting would run everything too hot. On 120 V the set also draws nearly twice the current, so it needs a larger fuse: use the rating the maker lists for that setting, never a guess. A <em>dim-bulb tester</em> puts an ordinary 60 W incandescent bulb in series with the radio. If something inside is shorted, the bulb takes the voltage and lights up bright, instead of your rectifier or transformer going up in smoke.',
      'A healthy set makes the bulb flash as the cold heaters and empty capacitors gulp current, then settle to a dim glow. Voltages read low with the bulb in. That\'s expected.',
      'Then remove the bulb and measure B+ on full line voltage. The schematic says C20a should be <em>250 V</em>.',
    ],
    safety: 'Live measurements: clip the black lead to chassis first, then probe with one hand. Never measure ohms with power on.',
    todo: '1. Switch S1 on and press <b>Power through dim bulb</b>. Wait for the bulb to settle. 2. Press <b>Straight to the wall</b>. 3. Measure DC volts on <b>C20a +</b> (black on chassis) once the tubes have warmed up.',
    controls: ['switch', 'power', 'meter'], meterModes: ['dcv', 'acv'],
    quiz: [q('The transformer gives its normal 200 V AC, but C20a reads about 223 V instead of 250 V. What is the likely cause?', ['The selenium rectifier has aged and drops too much voltage', 'The fuse is the wrong rating', 'The plug is in the wrong way around'], 0, 'Right. Selenium rectifiers lose efficiency with age: more volts are lost across them, so B+ sags. They can also fail with toxic, foul-smelling fumes. Restorers replace them as a matter of course.')],
    done: (s) => s.radio.bulbOK && s.log.some((m) => m.mode === 'dcv' && m.pair === 'C1|GND' && m.power === 'mains' && m.v < 232 && m.v > 215),
  },
  {
    id: 'silicon', lv: 'apply', part: 'restore', title: 'Swap in silicon diodes', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'The fix is four <em>1N4007</em> silicon diodes in place of the selenium stack (or a ready-made bridge rectifier). They cost pennies and last for decades. Disconnect the selenium rectifier; many restorers leave it on the chassis for looks.',
      'There is a catch. Silicon diodes waste far less voltage than selenium ever did, even when new. So B+ will now come out <em>higher</em> than the schematic.',
    ],
    safety: 'A failing selenium rectifier gives off toxic selenium fumes that smell of rotten horseradish. If you smell that, switch off and ventilate the room.',
    todo: '1. Switch off and discharge. 2. Press <b>Install silicon diodes</b>. 3. Power up and measure C20a again.',
    controls: ['fit', 'switch', 'power', 'discharge', 'meter'], meterModes: ['dcv'],
    done: (s) => s.radio.rect === 'si' && s.log.some((m) => m.mode === 'dcv' && m.pair === 'C1|GND' && m.power !== 'off' && m.rect === 'si' && !m.rnew && m.v > 255),
  },
  {
    id: 'dropr', lv: 'apply', part: 'restore', title: 'Size the dropping resistor: E = I × R', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'B+ is now about 261 V, 11 V more than the 250 V the designers intended. Extra voltage shortens tube life and stresses the old capacitors downstream. Fix it with a resistor between the rectifier and C20a that drops the extra 11 V.',
      'The radio draws about <em>60 mA</em> (0.06 A) of B+ current. Ohm\'s law gives the resistance: <b>R = E ÷ I</b>. Then check how hot it will run: <b>P = V × I</b>, and choose a resistor rated for at least double that.',
    ],
    todo: 'Work out R and P, choose the resistor, install it, then power up and measure C20a.',
    controls: ['calc', 'pickr', 'switch', 'power', 'discharge', 'meter'], meterModes: ['dcv'],
    done: (s) => s.radio.rnew === 180 && s.radio.rnewW >= 2 && s.log.some((m) => m.mode === 'dcv' && m.pair === 'C1|GND' && m.rnew === 180 && m.power === 'mains' && m.v > 245 && m.v < 255),
  },
  practice('restore', 'powerup', 'power up and set B+', 'These questions cover the dim bulb, the rectifier swap and the dropping resistor. After this, customers\' radios are waiting.', { sheet: 'psu' }),
  {
    id: 'challenge', lv: 'analyze', part: 'restore', title: 'Troubleshooting challenge', sheet: 'psu',
    view: { sheet: 'psu' },
    body: [
      'Radios are arriving from customers, each with one hidden power supply fault. Read the complaint, then use everything you have practiced: continuity, winding checks, the generator test, the dim bulb, and B+ measurements.',
      'Unplugged checks first. Power up through the dim bulb before plugging straight into the wall.',
    ],
    todo: 'Find the fault and name it. Solve three radios to finish the module.',
    controls: ['challenge', 'switch', 'power', 'gen', 'discharge', 'meter'], meterModes: ['ohm', 'acv', 'dcv'],
    done: (s) => s.solved >= 3,
  },
];

export const BLOCK_INFO = {
  psu: 'Turns wall power into the voltages the tubes need: about 250 V DC (B+) for the plates and 6.3 V AC for the heaters.',
  fm: 'Amplifies FM stations (88–108 MHz) and converts them to 10.7 MHz.',
  am: 'Picks up AM stations with the ferrite rod and selects one with the tuning gang.',
  mix: 'Mixes the AM station with a local oscillator to make 455 kHz. On FM, it amplifies the 10.7 MHz IF.',
  if: 'Amplifies the IF signal and rejects neighboring stations.',
  det: 'Recovers the audio from the IF signal: a ratio detector for FM, a diode for AM. The record player joins here.',
  audio: 'Amplifies the small audio signal; the tone control trims the treble.',
  out: 'The EL84 makes a few watts of audio; the output transformer drives the speaker.',
};

export const FIND = [
  ['plug', 'the power plug'], ['fuse', 'the fuse'], ['selector', 'the voltage selector'], ['switch', 'the on/off switch'],
  ['ptrans', 'the power transformer'], ['rect', 'the rectifier'], ['caps', 'the filter capacitors'], ['rdrop', 'the dropping resistor'],
];
export const FIND_NOTE = {
  plug: 'Two pins, no ground pin. It fits either way around.', fuse: 'A glass fuse in a pair of spring clips. Dirty clips are a classic fault.',
  selector: 'Picks a tap on the primary to suit 110, 125, 220 or 240 V wall power. This set is on 220, for its home country, Germany.', switch: 'On the back of the volume control: it clicks as you turn the knob up from zero.',
  ptrans: 'The heaviest part in the radio: a primary winding and two secondaries on an iron core.', rect: 'A selenium bridge: a stack of square metal plates. It ages badly.',
  caps: 'Two 50 µF capacitors in one can. They smooth the DC and hold a charge.', rdrop: 'R20, 1.5 kΩ 2 W. It drops B+1 (250 V) to B+2 (210 V) for the earlier stages.',
};

export const TABLE = [
  { pair: 'T0|T220', label: 'Primary (0 to 220 tap)', expect: '≈ 33 Ω' },
  { pair: 'HT1|HT2', label: 'High-voltage winding', expect: '≈ 150 Ω' },
  { pair: 'GND|H1', label: 'Heater winding', expect: 'under 0.5 Ω' },
  { pair: 'HT1|T0', label: 'Primary to high-voltage winding', expect: 'OL (no path)' },
  { pair: 'GND|T0', label: 'Primary to chassis', expect: 'OL (no path)' },
];

export const RESISTORS = [
  { r: 18, w: 2, label: '18 Ω, 2 W' }, { r: 180, w: 0.5, label: '180 Ω, ½ W' }, { r: 180, w: 2, label: '180 Ω, 2 W' }, { r: 1800, w: 2, label: '1.8 kΩ, 2 W' },
];
