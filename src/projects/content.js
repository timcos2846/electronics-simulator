// The starter projects: five circuits the learner wires by hand in the sandbox,
// easiest first. See engine.js for the building steps. Other steps:
//   ask     { q, opts, why, hint }   right option first; the page shuffles
//   number  { answer, tol, unit, why }
//   measure { at, min, max | swing: [lo, hi] | replay }
//   explain { points }
//   fix     { faults: [{ id, edit: { key: change | null }, why }], works(vitals) }
//   practice                         questions in src/practice/projects.js
// Every graded step has a level (lv). See docs/lesson-process.md.

const RED = 0xd8352a, BLACK = 0x222222, YELLOW = 0xe8b923, ORANGE = 0xe87a23;
const wire = (r1, c1, r2, c2, color) => ({ type: 'wire', pins: [[r1, c1], [r2, c2]], color });
const part = (type, value, r1, c1, r2, c2) => ({ type, value, pins: [[r1, c1], [r2, c2]] });
const led = (r1, c1, r2, c2) => ({ type: 'LED', pins: [[r1, c1], [r2, c2]] });
const place = (key, item, title, text, done) => ({ kind: 'place', lv: 'apply', key, item, title, text, done });
const PRACTICE = { kind: 'practice', title: 'Practice', text: 'You built it and fixed it. These questions come at the same ideas from other directions.' };
const FIX_TODO = 'Find the mistake with the Meter, or by checking each lead against its column. Then put it right with Select, Remove, Flip or Undo and the building tools.';

const blinker = {
  U1: { type: '555', col: 20 },
  W1: wire('top+', 20, 'j', 20, RED),
  W2: wire('top-', 5, 'bot-', 5, BLACK),
  W3: wire('a', 20, 'bot-', 20, BLACK),
  W4: wire('top+', 4, 'bot+', 4, RED),
  W5: wire('a', 23, 'bot+', 23, RED),
  W6: wire('top+', 15, 'j', 15, RED),
  R1: part('R', 1e3, 'h', 15, 'h', 21),
  R2: part('R', 47e3, 'i', 21, 'i', 28),
  C1: part('C', 10e-6, 'j', 28, 'top-', 29),
  W7: wire('g', 22, 'g', 28, YELLOW),
  W8: wire('c', 21, 'h', 28, ORANGE),
  R3: part('R', 470, 'b', 22, 'b', 30),
  D1: led('c', 30, 'c', 31),
  W9: wire('a', 31, 'bot-', 31, BLACK),
};

export const PROJECTS = [
  {
    id: 'first-led', title: 'Light your first LED', frame: [6, 24],
    about: 'Two wires, a resistor and an LED. You learn every building tool on the way.',
    steps: [
      place('W1', wire('top+', 10, 'j', 10, RED), 'Bring in the power',
        'The two long rows at the top of the board are the power rails. The battery is already joined to them: red is + and blue is −. A wire carries + down to the main part of the board, where the parts go.',
        'Column 10 is now joined to the + side of the battery. If you ever tap a wrong hole, press Undo.'),
      { kind: 'ask', lv: 'understand', title: 'What did you connect?', text: 'Your wire sits in one hole, j10. Metal clips inside the board join some holes to others.',
        q: 'Which other holes did that one wire connect to +?', opts: ['f10, g10, h10 and i10', 'All the other holes in row j', 'a10, b10, c10, d10 and e10'],
        why: 'Each clip joins five holes in one column. The gap along the middle separates rows a to e from rows f to j. Turn on X-ray at the top of the board to see the clips.',
        hint: 'The clips run up and down a column, and they stop at the middle gap.' },
      place('R1', part('R', 470, 'i', 10, 'i', 16), 'Add the resistor',
        'A resistor limits how much current flows. Without one, a 9 V battery would burn out the LED in an instant. One leg goes in column 10 to pick up + from your wire. The other goes in an empty column. A resistor works either way around.',
        'The resistor joins column 10 to column 16.'),
      place('D1', led('h', 16, 'h', 17), 'Add the LED',
        'An LED is a light that lets current through in one direction only. Its long leg is the + side, so it goes in column 16 with the resistor. The short leg gets a column of its own.',
        'It is still dark, and that is right. Current needs a complete loop, and the LED’s short leg does not lead anywhere yet.'),
      place('W2', wire('j', 17, 'top-', 17, BLACK), 'Close the loop',
        'One last wire takes the current back to the − side of the battery. People often use black for −, so that a board is easy to read.',
        'It lights! Current leaves the + rail, passes through the resistor and the LED, and returns to the − rail.'),
      { kind: 'measure', lv: 'apply', title: 'Measure it', at: ['g', 16], min: 1.6, max: 2.4,
        text: 'A meter shows the voltage between its two probes. The black probe is already on the − rail. Put the red one in column 16, where the LED’s long leg is.',
        why: 'That is the voltage the LED keeps for itself, about 2 V. The resistor takes the other 7 V or so.' },
      { kind: 'change', lv: 'apply', key: 'R1', value: [1e3], title: 'Change a part',
        text: 'You can swap a value without rebuilding. A resistor of 1 kΩ (one thousand ohms) has about twice the resistance of the 470 Ω one. Watch the LED, and the current shown under Board check.',
        done: 'Dimmer. About twice the resistance lets through about half the current: near 7 mA (thousandths of an amp) instead of 15.' },
      { kind: 'explain', lv: 'understand', title: 'Explain', text: 'The LED stayed dark until you added the last black wire. In your own words, why?',
        points: ['Current only flows around a complete loop.', 'Before the wire, the LED’s short leg led nowhere.', 'The black wire gave the current a way back to the − side of the battery.'] },
      { kind: 'fix', lv: 'analyze', title: 'Fix it', todo: FIX_TODO,
        text: 'Someone else wired this copy and the LED stays dark. There is one mistake. Board check is switched off, so you find it yourself.',
        works: (v) => v.leds.length === 1 && v.leds[0].end > 3 && v.leds[0].end < 30,
        faults: [
          { id: 'flipped', edit: { D1: led('h', 17, 'h', 16) }, why: 'The LED was in backwards. Column 16 read the full 9 V, because no current could flow and so the resistor dropped nothing.' },
          { id: 'ground', edit: { W2: wire('j', 18, 'top-', 17, BLACK) }, why: 'The black wire was one column off, in 18 instead of 17. Column 17 had no way back to the − rail, so the loop was open. This is the most common breadboard mistake.' },
          { id: 'resistor', edit: { R1: part('R', 470, 'i', 10, 'i', 15) }, why: 'The resistor’s second leg was in column 15, one short of the LED. Column 15 read 9 V and column 16 read 0 V, because nothing joined them.' },
        ] },
      PRACTICE,
    ],
  },
  {
    id: 'two-leds', title: 'Two LEDs, two ways', frame: [6, 32],
    about: 'Put two LEDs one after the other, then side by side, and see what changes.',
    steps: [
      place('W1', wire('top+', 10, 'j', 10, RED), 'Bring in the power', 'Start the same way as last time: a red wire from the + rail to the main part of the board.', 'Column 10 is joined to +.'),
      place('R1', part('R', 470, 'i', 10, 'i', 15), 'Add the resistor', 'One resistor will limit the current for both LEDs, because they will share one path.', 'Column 15 is where the first LED begins.'),
      place('D1', led('h', 15, 'h', 17), 'First LED', 'The long leg goes in column 15 with the resistor.', 'Its short leg ends in column 17. The next LED starts there.'),
      place('D2', led('g', 17, 'g', 20), 'Second LED', 'The second LED’s long leg shares column 17 with the first one’s short leg. The board joins them, so no wire is needed.', 'Now the current has to pass through one LED to reach the other. That is called a series connection.'),
      place('W2', wire('j', 20, 'top-', 20, BLACK), 'Close the loop', 'Take the end of the chain back to the − rail.', 'Both light. The same current, about 11 mA, passes through each of them.'),
      { kind: 'measure', lv: 'apply', title: 'Measure the middle', at: ['j', 17], min: 1.6, max: 2.4,
        text: 'Measure column 17, the point where the two LEDs meet. The black probe is on the − rail.',
        why: 'That is the second LED’s share, about 2 V. Column 15 reads about 4 V, because it has both LEDs below it.' },
      { kind: 'number', lv: 'apply', title: 'Work it out', text: 'The battery gives 9 V, and each red LED keeps about 2 V. How many volts are left for the resistor?', answer: 5, tol: 0.05, unit: 'V',
        why: '9 − 2 − 2 = 5 V. With only one LED the resistor had 7 V, so now less current flows.', hint: 'Take away the share of both LEDs.' },
      { kind: 'ask', lv: 'understand', title: 'Predict', text: 'Next you will pull out the second LED and leave the rest alone.',
        q: 'What will the first LED do?', opts: ['Go out', 'Get brighter', 'Stay the same'],
        why: 'There is only one path. Take out any part of it and the current stops everywhere.', hint: 'How many ways are there for the current to get back to the battery?' },
      { kind: 'remove', lv: 'apply', key: 'D2', title: 'Pull one out', text: 'Try it, and watch the first LED.', done: 'Out. One break stops a whole series circuit. Old strings of holiday lights failed this way.' },
      place('W3', wire('j', 17, 'top-', 17, BLACK), 'Give it its own way back', 'Now build it the other way. A new black wire takes the first LED straight back to the − rail.', 'The first LED is lit again, on a loop of its own.'),
      place('W4', wire('top+', 27, 'j', 27, RED), 'Start a second path', 'The + rail is one long strip, so you can take power from it anywhere. This starts a second path.', 'Column 27 is joined to + as well.'),
      place('R2', part('R', 470, 'i', 27, 'i', 22), 'A resistor of its own', 'Each path needs its own resistor, because each one draws its own current.', 'This path is limited too.'),
      place('D2', led('h', 22, 'h', 20), 'Second LED again', 'Column 20 still has its black wire to the − rail, so the short leg goes there.', 'Both light, and each has a full loop of its own. That is called a parallel connection.'),
      { kind: 'ask', lv: 'understand', title: 'Predict again', text: 'Picture pulling out the second LED once more, now that each has its own path. Pick an answer, then try it if you like. Undo puts the LED back.',
        q: 'What would the first LED do this time?', opts: ['Stay lit', 'Go out', 'Get much brighter'],
        why: 'The first LED’s loop does not pass through the second one. The lights in a house are wired in parallel for the same reason.', hint: 'Follow the first LED’s loop with your finger. Does it touch the second path?' },
      { kind: 'explain', lv: 'understand', title: 'Explain', text: 'In series, one missing LED put the other out. In parallel it did not. In your own words, why?',
        points: ['In series there is only one path, and it passes through both LEDs.', 'A gap anywhere in that path stops all the current.', 'In parallel, each LED has its own path from + to −.'] },
      { kind: 'fix', lv: 'analyze', title: 'Fix it', todo: FIX_TODO,
        text: 'In this copy the first LED is lit and the second is dark. There is one mistake. The lit LED already tells you which parts are good.',
        works: (v) => v.leds.length === 2 && v.leds.every((l) => l.end > 3 && l.end < 30),
        faults: [
          { id: 'flipped', edit: { D2: led('h', 20, 'h', 22) }, why: 'The second LED was in backwards. Column 22 read the full 9 V, because no current flowed through that path.' },
          { id: 'resistor', edit: { R2: part('R', 470, 'i', 27, 'i', 23) }, why: 'The second resistor’s leg was in column 23, and the LED’s long leg is in column 22. Column 23 read 9 V and column 22 read 0 V.' },
          { id: 'feed', edit: { W4: wire('top+', 27, 'j', 28, RED) }, why: 'The red wire landed in column 28 instead of 27, so + never reached the second resistor. Column 28 read 9 V and column 27 read 0 V.' },
        ] },
      PRACTICE,
    ],
  },
  {
    id: 'fade-in', title: 'A light that fades in', frame: [6, 30],
    about: 'Add a capacitor so the LED comes up slowly, and see it happen on the scope.',
    steps: [
      place('W1', wire('top+', 10, 'j', 10, RED), 'Bring in the power', 'The usual start: + from the rail to the main part of the board.', 'Column 10 is joined to +.'),
      place('R1', part('R', 1e3, 'i', 10, 'i', 16), 'First resistor', 'This resistor limits how fast the capacitor can fill.', 'Column 16 is the meeting point for the rest of the circuit.'),
      place('R2', part('R', 1e3, 'h', 16, 'h', 22), 'Second resistor', 'This one leads from the meeting point to the LED.', 'Now column 22 is ready for the LED.'),
      place('D1', led('g', 22, 'g', 23), 'Add the LED', 'Long leg in column 22 with the resistor.', 'One wire to go.'),
      place('W2', wire('j', 23, 'top-', 23, BLACK), 'Close the loop', 'Back to the − rail.', 'It lights at once, at about 3.5 mA. Now make it slower.'),
      place('C1', part('C', 470e-6, 'j', 16, 'top-', 17), 'Add the capacitor',
        'A capacitor stores charge, a little like a bucket stores water. This kind is an electrolytic. It has a + leg and a − leg, and the stripe marks −. A real one put in backwards can leak or burst, so always check before you connect power.',
        'Watch the LED fade in. The capacitor has to fill before the voltage at column 16 can rise.'),
      { kind: 'measure', lv: 'apply', title: 'Watch it fill', at: ['f', 16], min: 4.8, max: 6.2, replay: true,
        todo: 'Pick Meter and tap a free hole in column 16. Then press Replay from switch-on, under the scope, and watch the line climb.',
        text: 'The scope draws voltage against time. The sandbox starts every run with the capacitor empty, so Replay shows you the moment of switch-on again.',
        why: 'The line climbs fast and then levels off near 5.5 V. It never reaches 9 V, because the LED’s current keeps flowing through the first resistor.' },
      { kind: 'ask', lv: 'understand', title: 'Predict', text: 'Next you will put a second capacitor beside the first, + to + and − to −.',
        q: 'What will the fade do?', opts: ['Take longer', 'Take less time', 'Take the same time'],
        why: 'Two buckets side by side take longer to fill from the same tap.', hint: 'Is there more to fill, or less?' },
      place('C2', part('C', 470e-6, 'g', 16, 'g', 19), 'A second capacitor', 'The + leg goes in column 16 with the first one. The − leg goes in column 19, which you connect in the next step.', 'Nothing has changed yet, because column 19 does not lead anywhere.'),
      place('W3', wire('j', 19, 'top-', 19, BLACK), 'Connect its − leg', 'Take column 19 to the − rail.', 'A slower fade. Capacitors side by side add up, so you now have 940 µF (millionths of a farad, the unit of capacitance).'),
      { kind: 'change', lv: 'apply', key: 'C1', value: [100e-6, 47e-6], title: 'Choose your own fade', text: 'Now make it quicker again with a smaller value for the first capacitor. Values are printed on real capacitors in the same way.', done: 'Quicker. The total is now the small value plus the second capacitor’s 470 µF.' },
      { kind: 'explain', lv: 'understand', title: 'Explain', text: 'In your own words, why does the LED fade in instead of coming on at once?',
        points: ['An empty capacitor starts at 0 V.', 'The first resistor limits how fast it fills.', 'The LED gets brighter as the voltage at column 16 rises.'] },
      { kind: 'fix', lv: 'analyze', title: 'Fix it', base: 'one', todo: `${FIX_TODO} Press Replay to watch it start again.`,
        text: 'This copy has one 470 µF capacitor and should take about a second to fade in. It does not behave. There is one mistake.',
        works: (v) => v.leds.length === 1 && v.leds[0].end > 2 && v.leds[0].end < 10 && v.leds[0].rise > 0.15 && !v.warnings,
        faults: [
          { id: 'cap', edit: { C1: part('C', 470e-6, 'j', 15, 'top-', 17) }, why: 'The capacitor’s + leg was in column 15, one column away from the circuit. The LED came on at once, because the capacitor was not joined to it.' },
          { id: 'resistor', edit: { R2: part('R', 1e3, 'h', 16, 'h', 21) }, why: 'The second resistor stopped at column 21, one short of the LED. Column 16 filled all the way to 9 V, because the LED drew no current.' },
          { id: 'rail', edit: { C1: part('C', 470e-6, 'j', 16, 'top+', 17) }, why: 'The capacitor’s − leg was in the + rail. The LED started bright and faded down instead of up. It was also backwards: its − leg was at 9 V. A real electrolytic could burst, so fix that before you connect power.' },
        ] },
      PRACTICE,
    ],
  },
  {
    id: 'blinker', title: 'Wire a 555 blinker', frame: [2, 36],
    about: 'Build the classic blinker from an empty board, one block at a time, testing as you go.',
    steps: [
      place('U1', blinker.U1, 'Put the chip in', 'The 555 is a timer on a chip. It sits across the middle gap, so that each of its eight pins gets a strip of its own. Pin 1 is at the end with the dot. Pins 1 to 4 run along row e, and pins 5 to 8 run back along row f.', 'Pin 1 is in column 20, below the gap. Pin 8 is straight across from it, above the gap.'),
      place('W1', blinker.W1, 'Power block: +', 'You will build this in three blocks: power, timing and output. Pin 8 is the chip’s + supply.', 'Pin 8 has its 9 V.'),
      place('W2', blinker.W2, 'Power block: lower − rail', 'Pin 1 is on the lower side of the board. The two rails down there are not joined to the battery, so link them. Start with −.', 'Now both blue rails are −.'),
      place('W3', blinker.W3, 'Power block: −', 'Pin 1 is the chip’s − supply, called ground.', 'The chip has a complete supply.'),
      place('W4', blinker.W4, 'Power block: lower + rail', 'Link the + rails as well.', 'Both red rails are +.'),
      place('W5', blinker.W5, 'Power block: reset', 'Pin 4 is reset. Joined to −, it holds the chip off. Joined to +, it lets the chip run.', 'The power block is finished. Test it before you go on.'),
      { kind: 'measure', lv: 'apply', title: 'Test the power', at: ['g', 20], min: 8.5, max: 9.1, text: 'Check that 9 V really reaches pin 8. Testing each block as you finish it keeps a mistake small.', why: 'Pin 8 has power. If something fails later, you can look somewhere else first.' },
      place('W6', blinker.W6, 'Timing block: feed', 'The timing block fills and drains a capacitor. It starts from +.', 'Column 15 is joined to +.'),
      place('R1', blinker.R1, 'Timing block: R1', 'This resistor leads to pin 7, called discharge. That pin drains the capacitor when the chip tells it to.', 'One end at +, the other at pin 7.'),
      place('R2', blinker.R2, 'Timing block: R2', 'This larger resistor sets most of the blink time. It leads from pin 7 to an empty column, where the capacitor will go.', 'Column 28 is the timing point.'),
      place('C1', blinker.C1, 'Timing block: capacitor', 'The capacitor fills and drains over and over. Its + leg goes to the timing point.', 'Now the chip needs to see its voltage.'),
      place('W7', blinker.W7, 'Timing block: pin 6', 'Pin 6, called threshold, watches for the capacitor to reach two thirds of the supply.', 'One pin watches the top of the swing.'),
      place('W8', blinker.W8, 'Timing block: pin 2', 'Pin 2, called trigger, watches for it to fall to one third. It is across the gap, so this wire crosses the chip.', 'The timing block is finished.'),
      { kind: 'measure', lv: 'apply', title: 'Test the timing', at: ['f', 28], swing: [3, 6], text: 'There is no LED yet, but the chip is already running. Measure the timing point and watch the meter and the scope for a few seconds.', why: 'It swings between about 3 V and 6 V, one third and two thirds of 9 V. The timing block works.' },
      place('R3', blinker.R3, 'Output block: R3', 'Pin 3 is the output. It switches between high and low. The LED still needs its own resistor.', 'Pin 3 leads to column 30.'),
      place('D1', blinker.D1, 'Output block: LED', 'Long leg in column 30 with the resistor.', 'One wire to go.'),
      place('W9', blinker.W9, 'Output block: −', 'Take the short leg back to the lower − rail.', 'It blinks! You wired that from an empty board.'),
      { kind: 'ask', lv: 'understand', title: 'Predict', text: 'Next you will put in a smaller R2.', q: 'What will the blinking do?', opts: ['Get faster', 'Get slower', 'Get brighter'],
        why: 'A smaller resistor lets the capacitor fill and drain sooner, so each blink is shorter.', hint: 'R2 limits how fast the capacitor fills. What does a smaller one do?' },
      { kind: 'change', lv: 'apply', key: 'R2', value: [22e3, 10e3], title: 'Make it faster', text: 'Under Board check you can read how often it blinks, in hertz (Hz). One hertz is one blink each second.', done: 'Faster, as you can read under Board check.' },
      { kind: 'explain', lv: 'understand', title: 'Explain', text: 'You tested the power block and the timing block before you added the LED. In your own words, how does that help when something goes wrong?',
        points: ['A tested block can be ruled out.', 'The fault must be in what you added since the last good test.', 'So there are fewer wires to check.'] },
      { kind: 'fix', lv: 'analyze', title: 'Fix it', todo: `${FIX_TODO} Start with the timing point, column 28.`,
        text: 'This copy does not blink. There is one mistake. Use the blocks: is the capacitor swinging, and is the output?',
        works: (v) => v.period > 0.05 && v.leds.length === 1 && v.leds[0].peak > 5 && v.leds[0].low < 1,
        faults: [
          { id: 'reset', edit: { W5: wire('a', 24, 'bot+', 23, RED) }, why: 'The reset wire was in column 24 instead of 23, so pin 4 was loose and the chip stayed off. A real chip with a loose reset may run, stop or restart at random, which is even harder to find.' },
          { id: 'output', edit: { R3: part('R', 470, 'b', 23, 'b', 30) }, why: 'R3 started in column 23, which is pin 4 and always at +, instead of column 22, which is pin 3. The capacitor was swinging, so the timing was good. The LED was simply joined to the battery.' },
          { id: 'timing', edit: { R2: part('R', 47e3, 'i', 21, 'i', 27) }, why: 'R2 stopped at column 27, one short of the timing point. The capacitor stayed at 0 V, so the chip waited forever with its output high and the LED on.' },
        ] },
      PRACTICE,
    ],
  },
  {
    id: 'crossing', title: 'Railroad crossing lights', frame: [2, 36],
    about: 'Start from the finished blinker and add a second LED that lights when the first is dark.',
    start: blinker,
    steps: [
      { kind: 'measure', lv: 'apply', title: 'Look at the output', at: ['d', 22], swing: [0.5, 6.8], text: 'Your finished blinker is on the board. Measure its output, pin 3 in column 22, and watch it for a few seconds.',
        why: 'The output does not simply switch off. It swings between nearly 0 V and about 7 V.' },
      { kind: 'ask', lv: 'understand', title: 'Predict', text: 'Picture a second LED with its resistor, joined between the + rail and pin 3.', q: 'When will that LED light?', opts: ['When pin 3 is low', 'When pin 3 is high', 'All the time'],
        why: 'Current flows from + through the LED only when pin 3 is low, near 0 V. When pin 3 is high, there is too little voltage left across the LED to light it.', hint: 'One end is always at 9 V. When is the other end far below that?' },
      place('R4', part('R', 470, 'd', 22, 'd', 15), 'A resistor from pin 3', 'Build outward from the output. Column 22 now feeds two paths.', 'Column 15, below the gap, is ready for the LED.'),
      place('D2', led('b', 13, 'b', 15), 'The second LED', 'This LED faces the other way. Its long leg goes toward +, and its short leg goes toward pin 3.', 'It needs its + supply.'),
      place('W10', wire('a', 13, 'bot+', 13, RED), 'Give it power', 'You already linked the lower + rail, so take power from there.', 'They take turns. When pin 3 is high it feeds the first LED. When it is low it pulls current through the second.'),
      { kind: 'number', lv: 'apply', title: 'Work it out', text: 'Board check says each cycle takes about 0.67 seconds. How many times does each light flash in a minute?', answer: 90, tol: 0.03, unit: 'flashes', why: '60 ÷ 0.67 is about 90 flashes a minute.', hint: 'How many times does 0.67 s fit into 60 s?' },
      { kind: 'change', lv: 'apply', key: 'R2', value: [100e3], title: 'Slow it down', text: 'Real crossing lights in the US flash 35 to 65 times a minute. 90 is too fast, so make R2 larger.', done: 'About 42 flashes a minute now, in the range of the real ones.' },
      { kind: 'explain', lv: 'understand', title: 'Explain', text: 'One output pin runs both LEDs, yet they are never bright together. In your own words, why?',
        points: ['Pin 3 is either high or low, never both.', 'The first LED sits between pin 3 and −, so it lights when pin 3 is high.', 'The second sits between + and pin 3, so it lights when pin 3 is low.'] },
      { kind: 'fix', lv: 'analyze', title: 'Fix it', todo: FIX_TODO, text: 'In this copy the first LED blinks as it should, but the second one is wrong. There is one mistake.',
        works: (v) => v.period > 0.05 && v.leds.length === 2 && v.leds.every((l) => l.peak > 5 && l.low < 1),
        faults: [
          { id: 'flipped', edit: { D2: led('b', 15, 'b', 13) }, why: 'The second LED was in backwards. Its long leg has to face +, because current flows from + toward pin 3.' },
          { id: 'pin4', edit: { R4: part('R', 470, 'd', 23, 'd', 15) }, why: 'The resistor started in column 23, which is pin 4 and always at +. With + on both ends, no current could flow.' },
          { id: 'rail', edit: { W10: wire('a', 13, 'bot-', 13, RED) }, why: 'The second LED’s wire was in the lower − rail instead of the + rail. With no + on its long leg, it could never light.' },
        ] },
      PRACTICE,
    ],
  },
];

// The board a repair step starts from: the parts it should have, with one fault put in.
export function faultBoard(project, expectedItems, fault) {
  return expectedItems.map((it) => (fault.edit[it.ref] ? { ...fault.edit[it.ref], ref: it.ref } : it));
}
// The healthy parts for a repair step. The fade-in project goes back to its first version.
export function repairBase(project, items) {
  const st = project.steps.find((s) => s.kind === 'fix');
  if (st.base !== 'one') return items;
  return items.filter((it) => !['C2', 'W3'].includes(it.ref)).map((it) => (it.ref === 'C1' ? { ...it, value: 470e-6 } : it));
}
