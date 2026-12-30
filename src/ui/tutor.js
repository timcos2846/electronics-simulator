// AI tutor. Uses Claude through the artifact page's `sample` capability when it
// is available; otherwise falls back to built-in hints so lessons still work.
let samplerP = null;
function sampler() {
  if (!samplerP) samplerP = (async () => {
    try { return window.claude?.use ? await window.claude.use('sample') : null; } catch { return null; }
  })();
  return samplerP;
}

const RULES = `You are a patient electronics tutor inside a 3D breadboard simulator for students and hobbyists.
Rules:
- Coach, never hand over the answer. Ask one guiding question or give one concrete next step at a time.
- If the context says there is a hidden fault, NEVER name the faulty part or wire, and never confirm or rule out a guess outright. Steer the student to measure: where to put the red probe, and what reading they should expect if that part of the circuit were healthy.
- For prediction and calculation questions, do not state the correct option or number. Point to the principle (Ohm's law, the time constant, the 555's 1/3 and 2/3 thresholds) and let them work it out.
- Use the student's own measurements and the live circuit values given. Plain language, short sentences, under 90 words. No markdown headings.
- Mention safety habits when relevant (current limits for LEDs; on tube circuits, lethal high voltage and discharging capacitors).`;

export async function tutorAvailable() { return !!(await sampler()); }

// history: [{role, content}] for this step; context: plain object describing the situation.
export async function askTutor(history, context, question, onText) {
  const sample = await sampler();
  if (!sample) return null;
  const first = `${RULES}\n\nCurrent situation (JSON):\n${JSON.stringify(context, null, 1)}\n\nStudent: ${question}`;
  const msgs = history.length ? [...history, { role: 'user', content: `Updated situation (JSON):\n${JSON.stringify(context)}\n\nStudent: ${question}` }] : [{ role: 'user', content: first }];
  const res = await sample(msgs, { modelTier: 'quick', cache: false, onText: ({ text }) => onText?.(text) });
  history.push(msgs.at(-1), { role: 'assistant', content: res.text });
  if (history.length > 12) history.splice(0, 2);
  return res.text;
}

export const HINTS = {
  sandbox: ['Trace the loop with your finger: from the + rail, through each part, and back to the − rail. Current only flows if that loop is unbroken.', 'Hover a hole: the green strip shows which holes are already joined inside the board. Two legs in the same strip are shorted together.', 'Use the Meter tool. Start at the + rail and move the red probe along your circuit. Where the voltage changes unexpectedly, look closely.', 'Every LED needs a resistor in series. 470 Ω to 1 kΩ is a safe start on 9 V.', 'For a 555 blinker: pin 8 and pin 4 to +, pin 1 to −, pins 2 and 6 joined to the timing capacitor, pin 7 between the two timing resistors.'],
  explain: ['Start with what you measured. Which voltage stayed the same, and which one changed?', 'Follow the current around the loop and say what each part does to it. Then say what that means for the question.'],
  practice: ['Say in your own words what the question gives you and what it asks for. Then look back at the step that dealt with it.', 'If you miss it, read the hint, answer it, and read why. The question comes back later.'],
  choice: ['Think about what each part does to the current. Which option fits what you already know about it?', 'Try the circuit first if you are unsure. Then come back and choose.'],
  goal: ['Change one value at a time and watch which way the reading moves.', 'Bigger resistance means less current and slower charging. Smaller means more current and faster.'],
  measure: ['The black probe sits on the − rail. Click a hole to move the red probe. Any hole in the same five-hole column strip reads the same.', 'Look at the column number printed on the board edge to find the right strip.'],
  number: ['Write down the formula first, then convert to base units: kΩ to Ω, µF to F.', 'Check your units: 1 mA is 0.001 A, and 1 µF is 0.000001 F.'],
  fault: ['Start at the + rail. It should read the battery voltage. Then follow the path a hole at a time.', 'A healthy wire reads the same voltage at both ends. A good resistor carrying current shows a drop across it.', 'Where the reading suddenly changes for no good reason, the fault is between your last two probe points.'],
};
