// The trade tests: short jobs at the bench that end a rank. No hints and no tutor, and a wrong answer ends the try.
// Learners can start again as often as they like. Each try draws new questions or new faults.
// They reuse the bench lessons' circuits, so a fault is always one the learner has the tools to find.
import { LESSONS } from '../circuit/lessons.js';
import { PRACTICE } from '../practice/index.js';

const lesson = (id) => LESSONS.find((l) => l.id === id);
const fix = (id) => lesson(id).steps.find((s) => s.kind === 'fault');
const led = lesson('led'), blinker = lesson('555'), amp = lesson('tube');

// One Explain it question from each corner of "Meet the parts", tubes included.
const POOLS = [['voltage', 'current', 'ohm'], ['power', 'acdc', 'series'], ['resistor', 'capacitor'], ['inductor', 'transformer', 'relay'], ['diode', 'led', 'bjt', 'mosfet', 'ic'], ['tube', 'breadboard']];
export const drawQuestions = () => POOLS.map((ids) => {
  const qs = ids.flatMap((id) => PRACTICE.basics[id].filter((q) => q.lv === 'understand' && q.opts));
  return qs[Math.floor(Math.random() * qs.length)];
});
export const QUIZ = { ask: POOLS.length, pass: POOLS.length - 1, pools: POOLS };

export const TESTS = {
  apprentice: {
    ...led, id: 'test-apprentice', test: 'apprentice', earns: 'Apprentice', title: 'Light an LED at the bench',
    about: 'Explain how the parts work, then light an LED and measure it.',
    intro: 'Show that you know the parts. Explain how they work, then light an LED at the right current and measure it. If you miss, you can start again as often as you like.',
    defaults: { vcc: 9, R1: 4700 },
    steps: [
      { kind: 'quiz', lv: 'understand', title: 'Talk it through', text: `${QUIZ.ask} questions from across the parts. You need ${QUIZ.pass} right, and your first answer counts.` },
      { ...led.steps.find((s) => s.kind === 'goal'), title: 'Light it',
        text: 'This LED is far too dim. Pick a resistor that gives it 10 to 20 mA. Think before you swap: if you burn the LED out, the test starts again.',
        todo: 'Change Resistor R1 in the Parts bin below until the LED current is between 10 and 20 mA.' },
      { ...led.steps.find((s) => s.kind === 'measure'), title: 'Measure it',
        text: 'Measure the voltage across the lit LED. The black probe is already on the − rail.',
        todo: 'Put the red probe on the LED\'s + side.' },
    ],
  },
  journeyman: {
    ...blinker, id: 'test-journeyman', test: 'journeyman', earns: 'Journeyman', title: 'Fix two broken blinkers',
    about: 'Find the fault in two dead 555 blinkers, one after the other.',
    intro: 'Two 555 blinkers have come in broken, each with a different fault. Find both with the meter. There are no hints, and naming the wrong part ends the try, so measure until you are sure.',
    steps: [
      { ...fix('555'), title: 'First blinker', text: 'This 555 blinker does not work. Measure around the chip and find the faulty part.' },
      { ...fix('555'), title: 'Second blinker', text: 'Here is the next one, with a different fault. Find it.' },
    ],
  },
  final: {
    ...amp, id: 'test-final', test: 'final', earns: null, title: 'Repair two tube amps',
    about: 'Find the fault in two tube amps, then leave the bench safe.',
    intro: 'Two customers have brought in tube amps that run at 300 V, each with a different fault. Find both, then make the last one safe to work on. Naming the wrong part ends the try.',
    steps: [
      { ...fix('tube'), title: 'First amp', text: 'This amp sounds wrong. Switch it on, look, listen and measure. A healthy one has plates near 203 V, cathodes near 1.5 V and V1b\'s grid at 0 V.' },
      { ...fix('tube'), title: 'Second amp', text: 'Here is the next one, unplugged, with a different fault. Find it the same way.' },
      { kind: 'goal', lv: 'apply', title: 'Make it safe', text: 'You are about to replace the faulty part. What has to happen before you touch the chassis?',
        todo: 'Use Amp controls, below, to make this amp safe to touch.',
        check: (s, S) => (!S.amp.power && S.amp.bnow < 1 ? { ok: true, msg: 'Unplugged, discharged, and B+ reads 0 V. Now it is safe to work on.' } : { ok: false, msg: `Not safe yet. B+ is ${S.amp.bnow.toFixed(0)} V.` }) },
    ],
  },
};
