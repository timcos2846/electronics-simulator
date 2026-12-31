// "How circuits work": the circuits that almost everything is built
// from. Each topic: what it is -> follow it through the circuit -> an everyday
// picture -> live demo -> go deeper -> key idea -> where it shows up -> quiz.
// `deep` sections use the same shape as basics/more.js.

import { OSCILLATORS } from './osc-content.js';

export const GROUPS = ['First circuits', 'AC to DC', 'Switching', 'Keeping time', 'Amplifying and comparing', 'Oscillators', 'Digital logic', 'Memory', 'Everything together'];

const page = (id, group, title, unit, tagline, rest) => ({ id, group, title, unit, tagline, figure: id, demo: id, ...rest });

export const TOPICS = [
  // ---------------- First circuits ----------------
  page('loop', 'First circuits', 'The loop and the current limiter', null, 'Every circuit is a loop. Something in it must limit the current.', {
    what: [
      'The simplest circuit is a battery, some wire and a lamp joined in a loop. Close the loop and the lamp lights. Break it anywhere and the lamp goes out. Every other circuit in this track is a variation on that loop.',
      'The lamp is safe on its own because its filament is a long, thin wire with plenty of resistance. That resistance decides the current. The lamp <em>limits itself</em>.',
      'An LED does not. Below about 2 V a red LED hardly conducts at all. Just above 2 V it conducts so easily that each extra tenth of a volt multiplies the current. Put 9 V straight across it and it flashes once and dies.',
      'So we put a resistor in the loop with it. This is a <em>current-limiting resistor</em>, and you will find one beside almost every indicator light ever made.',
    ],
    steps: [
      'The battery offers 9 V. Current leaves its + side.',
      'At R, the current is held back. R takes 7 of the 9 volts.',
      'The LED takes the 2 V it needs to glow.',
      'Current returns to the − side. The same current went through every part, so by choosing R you chose the LED\'s current.',
    ],
    analogy: 'A lamp is a narrow pipe: it only passes so much water no matter what. An LED is a floodgate with a latch. Below a certain pressure it stays shut, and above it the gate swings wide open. The resistor is a narrow pipe added in line, so that when the gate opens the flow stays sensible.',
    tryText: 'Start with "LED alone" and raise the battery slowly past 2 V. Watch how steeply the current climbs. Then add the resistor and see the curve calm down.',
    deep: [
      { h: 'Choosing the resistor, step by step', list: ['Find the leftover voltage: supply minus LED. 9 − 2 = 7 V.', 'Decide the current. 20 mA is the usual maximum for a small LED, and 10 mA is plenty bright.', 'Divide. 7 V ÷ 0.020 A = 350 Ω for 20 mA, or 7 ÷ 0.010 = 700 Ω for 10 mA.', 'Pick a standard value at or above the answer. There is no 350 Ω in the common set, so use 390 Ω (18 mA) or 470 Ω (15 mA).', 'Check the heat: 7 V × 0.018 A = 0.13 W. A ¼ W resistor is fine.'] },
      { h: 'Why a few tenths of a volt matter so much', p: ['In a diode junction, current grows by multiplying. For a typical red LED, every extra 0.1 V or so gives several times the current. A battery cannot be set that precisely, and the LED\'s own voltage falls as it warms, which raises the current further. A resistor makes the current depend mostly on the resistor instead.'] },
      { h: 'The lamp has a secret', p: ['A cold filament has roughly a tenth of its hot resistance. For the first instant a lamp draws a surge of current. That is why old bulbs usually fail at the moment you switch them on. The demo uses a fixed 90 Ω to keep things simple.'] },
      { h: 'If it doesn\'t light', table: { head: ['What you measure', 'What it tells you'], rows: [['Full battery voltage across the LED', 'The LED is in backwards, or it is dead'], ['Full battery voltage across an open gap or switch', 'That is where the loop is broken'], ['0 V across everything', 'Dead battery, or the battery is not connected'], ['Full battery voltage across R', 'The LED is shorted']] } },
    ],
    key: { formula: 'R = (V<sub>supply</sub> − V<sub>LED</sub>) ÷ I', note: 'Every loop needs something that limits the current. If the load does not do it, you must add something that does.' },
    where: ['The power light on nearly everything.', 'The heater string in old "All American Five" tube radios: five tubes in one loop, chosen so their heaters add up to about 120 V and limit the current together. Those sets have no power transformer, so the metal chassis can be live: read "Hot-chassis radios" in the tube radio track before you open one.', 'LED light bulbs, which use a circuit that holds the current steady instead of a resistor, because a resistor would waste too much power.'],
    check: [
      { lv: 'remember', q: 'What is the resistor in series with an LED called?', opts: ['A current-limiting resistor', 'A voltage divider', 'A filament'], a: 0, why: 'It sets how much current the loop can carry, so the LED gets enough to glow and not enough to burn.' },
      { lv: 'understand', q: 'Why does an LED need a resistor when a lamp doesn\'t?', opts: ['LEDs need less voltage than any battery gives', 'Once an LED conducts, it does almost nothing to limit its own current', 'The resistor makes the LED brighter'], a: 1, why: 'The lamp\'s filament is its own resistor. The LED has very little resistance once it is on.' },
      { lv: 'apply', q: 'A 5 V supply, a 2 V LED, and you want about 10 mA. Which resistor?', opts: ['30 Ω', '300 Ω', '3 kΩ'], a: 1, why: '(5 − 2) ÷ 0.010 = 300 Ω. A 330 Ω resistor is the nearest common value above it.' },
      { lv: 'analyze', q: 'A 9 V battery, a resistor marked 470 Ω and a red LED are in one loop. The LED barely glows. You measure 9 V at the battery, 1.8 V across the LED, 7.2 V across the resistor and 0.15 mA in the loop. What is wrong?', opts: ['The battery is weak', 'The LED is in backwards', 'The resistor is really about 47 kΩ'], a: 2, why: 'The battery reads a full 9 V, so it is not weak. Current is flowing and the LED has its normal 1.8 V, so it is the right way around. That leaves the resistor: 7.2 V ÷ 0.00015 A = 48,000 Ω, about a hundred times what the marking says.' },
    ],
  }),
  page('divider', 'First circuits', 'Voltage divider', 'volts out', 'Two resistors that make any smaller voltage you like.', {
    what: [
      'Put two resistors in a row across a battery and they share its voltage. If they are equal, each takes half. The point between them sits at half the battery voltage.',
      'Make them unequal and the bigger one takes the bigger share. So by choosing the <em>ratio</em> of two resistors you can make any voltage below the supply. This is a <em>voltage divider</em>.',
      'It is the most reused idea in electronics. A volume knob is a divider. So is the probe on an oscilloscope, the input of most meters, and the feedback network in every amplifier later in this track.',
    ],
    steps: [
      'One current flows down through R1 and then R2. With 9 V across 20 kΩ in total, it is 0.45 mA.',
      'R1 drops 0.45 mA × 10 kΩ = 4.5 V.',
      'R2 drops the other 4.5 V, so the middle point is 4.5 V above ground.',
      'If you connect a load, some current leaves at the middle. R1 now carries more current, drops more voltage, and the output sags.',
    ],
    analogy: 'Picture a waterfall split into two steps. The total height is fixed. Make the first step taller and the second must be shorter. The ledge between them is your output, and you can build it at any height you want. But if you run a hose from the ledge, the water level there drops.',
    tryText: 'Change R1 and R2 and watch the middle voltage. Then connect a load and make it smaller and smaller. See how badly the output sags once the load is close to the size of R2.',
    deep: [
      { h: 'Why you can\'t power things from a divider', p: ['A divider only gives its calculated voltage when almost nothing is taken from it. Connect a 1 kΩ load to the middle of two 10 kΩ resistors and it sits in parallel with R2. The pair becomes 909 Ω and the output falls from 4.5 V to 0.75 V.', 'You could use small resistors so the load matters less, but then they burn power all day, load or no load. Two 10 Ω resistors across 9 V would waste 4 W doing nothing. For power, use a regulator. For signals and reference voltages, a divider is perfect.'] },
      { h: 'The ten-times rule', p: ['Keep the load at least ten times bigger than R2, and the output stays within about 10 % of the calculated value. With R1 and R2 equal it stays within 5 %. A chip input usually draws so little that this is easy.'] },
      { h: 'Your meter is a load too', p: ['A typical digital multimeter has 10 MΩ inside. Across a 1 MΩ resistor in a tube amp it pulls the reading down by several percent. An old analog meter with 20,000 Ω per volt pulls it down far more. This is why some vintage schematics say which kind of meter their voltages were taken with.'] },
      { h: 'Worked example', p: ['You want to read a 12 V battery with a chip that can only accept 5 V. Choose R1 = 20 kΩ and R2 = 10 kΩ. The output is 12 × 10 ÷ (20 + 10) = 4 V. Even at 14.4 V, while the battery charges, it is 4.8 V: still safe.'] },
    ],
    key: { formula: 'V<sub>out</sub> = V<sub>in</sub> × R2 ÷ (R1 + R2)', note: 'The output depends on the ratio, not the values. The values decide how much current is wasted and how easily a load drags the output down.' },
    where: ['Volume and tone knobs: a potentiometer is a divider with a movable middle.', 'Bias networks that set a transistor\'s resting point.', 'Inside the 555: three equal resistors divide the supply into thirds.'],
    check: [
      { lv: 'remember', q: 'Where do you take the output of a voltage divider?', opts: ['Across the battery', 'From the point between the two resistors', 'From the top of R1'], a: 1, why: 'The two resistors share the supply voltage, and the point between them sits at the divided voltage.' },
      { lv: 'apply', q: 'R1 = 3 kΩ on top, R2 = 1 kΩ on the bottom, 12 V supply. The output is…', opts: ['3 V', '4 V', '9 V'], a: 0, why: '12 × 1 ÷ (3 + 1) = 3 V. R2 is a quarter of the total, so it gets a quarter of the voltage.' },
      { lv: 'understand', q: 'You connect a motor to a divider\'s output and the voltage collapses. Why?', opts: ['Motors need AC', 'The motor\'s low resistance is in parallel with R2, so it changes the ratio', 'The battery is weak'], a: 1, why: 'The load becomes part of the divider. A motor has only a few ohms, so the bottom half almost vanishes.' },
      { lv: 'analyze', q: 'A divider has two 10 kΩ resistors across 9 V, with nothing connected to its output. The output should be 4.5 V, but it reads 9 V. Which fault fits?', opts: ['R1 has broken inside, so no current can pass through it', 'R2 has broken inside, so no current can pass through it', 'Both resistors are 20 kΩ instead of 10 kΩ'], a: 1, why: 'With R2 broken, no current flows. No current through R1 means no voltage drop across it, so the output sits at the full 9 V. If R1 were broken, the output would be cut off from the battery and read 0 V. Two equal resistors of any value would still give 4.5 V.' },
    ],
  }),
  page('sensor', 'First circuits', 'Sensor circuits', 'volts per change', 'Turn light, heat or position into a voltage.', {
    what: [
      'Some resistors change with the world around them. A <em>light-dependent resistor</em> (LDR) falls from hundreds of kilohms in the dark to a few hundred ohms in bright light. A <em>thermistor</em> changes with temperature.',
      'A changing resistance is hard to use directly, because most circuits listen to voltage. So put the sensor in a voltage divider with one ordinary resistor. When the sensor changes, the ratio changes, and the middle voltage moves.',
      'That one trick connects electronics to the physical world. Swap in a different sensor and the rest of the circuit stays the same.',
    ],
    steps: [
      'The LDR is the top half of the divider. R2, an ordinary 10 kΩ, is the bottom.',
      'In the dark the LDR is far bigger than R2. It takes nearly all of the 5 V, so the output is close to 0 V.',
      'As light falls on it, its resistance drops, its share shrinks and the output climbs toward 5 V.',
      'A chip input or a comparator reads the middle point. It draws almost no current, so it does not disturb the divider.',
    ],
    analogy: 'It is a seesaw with a fixed weight on one side. The sensor is the person on the other side who keeps changing weight. You don\'t weigh the person directly. You watch how the seesaw tilts.',
    tryText: 'Slide the light level and watch the voltage. Flip the sensor to the bottom and the response reverses. Then change the fixed resistor and look for the value that gives the biggest swing where you need it.',
    deep: [
      { h: 'Choosing the fixed resistor', p: ['The divider is most sensitive when both halves are equal. So find the sensor\'s resistance at the point you care about, and use a fixed resistor of about that value.', 'For a night light that should switch on at dusk, measure the LDR at dusk. If it reads 22 kΩ, use 22 kΩ. A resistor chosen for bright sun would leave the output hardly moving at dusk.'] },
      { h: 'Common resistive sensors', table: { head: ['Sensor', 'Reacts to', 'Which way'], rows: [['LDR (photocell)', 'Light', 'More light, less resistance'], ['NTC thermistor', 'Temperature', 'Hotter, less resistance'], ['PTC thermistor', 'Temperature', 'Hotter, more resistance'], ['Potentiometer', 'Position of a knob or lever', 'Depends on wiring'], ['Force-sensitive pad', 'Pressure', 'Harder press, less resistance'], ['Strain gauge', 'Bending', 'Changes by a tiny fraction of a percent, so it needs an amplifier']] } },
      { h: 'Top or bottom?', p: ['An LDR or NTC thermistor on top makes the voltage rise with light or heat. On the bottom, it makes the voltage fall. Choose whichever suits the circuit that follows.'] },
      { h: 'Good to know', list: ['LDRs are slow. They take tens of milliseconds to react and can take seconds to recover fully in the dark.', 'The curve is not a straight line. If you need real degrees, use the formula or table from the datasheet.', 'Current through a thermistor warms it slightly, which upsets the reading. Keep the current small.', 'Classic LDRs contain cadmium, so Europe restricts them. New designs often use a phototransistor.'] },
    ],
    key: { formula: 'Sensor + fixed resistor = voltage you can read', note: 'Pick a fixed resistor close to the sensor\'s value at the point you care about. That gives the biggest voltage change.' },
    where: ['Night lights and streetlights.', 'Digital thermometers, car engine temperature senders and 3D printer heads (thermistors).', 'Joysticks and throttle pedals (potentiometers).'],
    check: [
      { lv: 'remember', q: 'More light falls on an LDR. Its resistance…', opts: ['Goes up', 'Stays the same', 'Goes down'], a: 2, why: 'An LDR falls from hundreds of kilohms in the dark to a few hundred ohms in bright light.' },
      { lv: 'understand', q: 'An LDR is the top half of a divider. The room gets darker. The output…', opts: ['Rises', 'Falls', 'Stays put'], a: 1, why: 'In the dark the LDR\'s resistance climbs, so it takes a bigger share of the voltage and leaves less at the output.' },
      { lv: 'apply', q: 'Your thermistor is 10 kΩ at room temperature, and that is what you want to measure. The best fixed resistor is about…', opts: ['100 Ω', '10 kΩ', '1 MΩ'], a: 1, why: 'Equal halves give the biggest change in voltage for each degree.' },
      { lv: 'analyze', q: 'A light sensor has an LDR on top and a 10 kΩ resistor below, on 5 V. The output reads 0 V in the dark and still 0 V in bright light. You take the LDR out and test it: its resistance changes with light as it should. Which fault fits?', opts: ['The legs of the 10 kΩ resistor are touching, so current bypasses it', 'The 10 kΩ resistor has broken inside, so no current can pass through it', 'The LDR is worn out'], a: 0, why: 'The LDR passed its own test. With the 10 kΩ resistor bypassed, the output is joined straight to ground, so it reads 0 V whatever the light does. If that resistor had broken instead, nothing would pull the output down and it would sit near 5 V.' },
    ],
  }),

  // ---------------- AC to DC ----------------
  page('rectifier', 'AC to DC', 'Rectifiers: from AC to DC', null, 'Diodes that steer current so it always flows one way.', {
    what: [
      'Wall power is AC. Sixty times a second it swings positive, falls through zero, swings negative and comes back. Electronics need voltage that stays on one side. The first step is to <em>rectify</em> it: force the current to flow in one direction only.',
      'One diode does the crudest job. It passes the positive half of each wave and blocks the negative half. That is a <em>half-wave rectifier</em>. The load gets a bump, then a gap, then a bump.',
      'Four diodes in a diamond do better. In a <em>bridge rectifier</em>, two diodes conduct on each half of the wave, and the pairs are arranged so that current always goes through the load the same way. The negative halves are flipped up and used. No gaps.',
    ],
    steps: [
      'When the top of the AC source is positive, current goes through the upper-right diode, down through the load, and back through the lower-left diode.',
      'The other two diodes are reverse biased, so they block.',
      'Half a cycle later the bottom of the source is positive. The other pair takes over: lower-right and upper-left.',
      'In both cases the current entered the load from the top. The load cannot tell that the source reversed.',
    ],
    analogy: 'Think of a hand pump that moves water on the push but not the pull. That is half-wave. Now add valves so that both the push and the pull send water out of the same spout. The handle still goes back and forth, but the water only goes out.',
    tryText: 'Watch which diodes light up as the source reverses. The dots show the path of the current. Compare one diode with the bridge: count the bumps.',
    deep: [
      { h: 'Peak, RMS and what you end up with', p: ['A 12 V transformer is labeled by its RMS voltage (the steady-DC equivalent for heating). The peak is 1.414 times higher: 12 × 1.414 = 17 V. A bridge has two diodes in the path, each dropping about 0.7 V, so the bumps reach about 15.6 V.', 'Remember this when picking parts. A capacitor after a "12 V" transformer must survive 17 V or more, so use one rated 25 V.'] },
      { h: 'Three ways to do it', table: { head: ['Circuit', 'Diodes', 'Bumps at 60 Hz', 'Notes'], rows: [['Half-wave', '1', '60 a second', 'Cheap, big gaps. Fine for tiny loads'], ['Full-wave, center tap', '2', '120 a second', 'Needs a transformer with a center tap. One diode drop. The classic tube circuit'], ['Bridge', '4', '120 a second', 'Any transformer. Two diode drops. The usual choice today']] } },
      { h: 'The tube version', p: ['Before silicon, a rectifier tube such as the 5Y3 did this job: two plates and one heated filament in a bottle, fed from a center-tapped transformer. It drops far more than 0.7 V, often 50 V under load, and it sags when the amp works hard. Some guitarists love that softness, which players call "sag".'] },
      { h: 'Choosing diodes', list: ['Current: at least the load current, with room to spare. A 1N4001 to 1N4007 handles 1 A.', 'Reverse voltage: with a filter capacitor, each diode in a bridge must block the full peak. In a half-wave circuit it must block twice the peak.', 'For line voltage in North America use at least 400 V parts. The 1N4007 is rated 1000 V and costs pennies.'] },
      { h: 'When it fails', p: ['A shorted diode in a bridge shorts the transformer once every cycle, when the next diode turns on, and blows the fuse at once. An open diode turns the bridge into a half-wave rectifier, so hum rises and changes from 120 Hz to 60 Hz.'] },
    ],
    key: { formula: 'V<sub>out peak</sub> = 1.414 × V<sub>RMS</sub> − 1.4 V', note: 'For a silicon bridge. The output is always positive but still bumpy: it rises and falls 120 times a second on 60 Hz power.' },
    where: ['Every wall-powered device, from phone chargers to amplifiers.', 'The alternator in a car: three-phase AC through six diodes.', 'A crystal radio, where one diode recovers the sound from the radio wave.'],
    check: [
      { lv: 'understand', q: 'How many diodes in a bridge conduct at any one moment?', opts: ['One', 'Two', 'All four'], a: 1, why: 'One brings current to the load and one takes it back. The other two block until the source reverses.' },
      { lv: 'apply', q: 'A bridge rectifier runs on 60 Hz power. How many bumps per second come out?', opts: ['30', '60', '120'], a: 2, why: 'Each cycle has two halves and the bridge uses both, so 2 × 60 = 120.' },
    ],
  }),
  page('smoothing', 'AC to DC', 'Smoothing with a capacitor', 'volts of ripple', 'A reservoir that fills on the bumps and feeds the gaps.', {
    what: [
      'After the rectifier, the voltage still falls to zero 120 times a second. A radio run from that would hum loudly, and a computer would reset over and over.',
      'So we put a large capacitor across the output. Near the top of each bump it charges. As the bump falls away, the diodes stop conducting and the capacitor feeds the load by itself until the next bump arrives.',
      'The voltage now sags only a little between bumps. That leftover sag is called <em>ripple</em>. A bigger capacitor, or a smaller load, means less of it.',
    ],
    steps: [
      'The bridge delivers a bump. While its voltage is above the capacitor\'s, current flows into C1 and the load together.',
      'The bump passes its peak and drops below the capacitor\'s voltage. The diodes shut off.',
      'C1 is now the only source. Its voltage slides down as it supplies the load.',
      'About 7 thousandths of a second later the next bump catches up and tops it off.',
    ],
    analogy: 'A water tower with a pump that only runs in bursts. Each burst fills the tower, and between bursts the town drinks from it. The level bobs up and down a little. A wider tower bobs less, and a thirstier town makes it bob more.',
    tryText: 'Set the capacitor to none, then increase it step by step. Raise the load current and see the ripple grow. The dashed line shows the lowest voltage a 7805 regulator can work with.',
    deep: [
      { h: 'Worked example', p: ['A supply gives 0.5 A through a bridge at 60 Hz, with a 2,200 µF capacitor. Ripple ≈ current ÷ (bumps per second × capacitance) = 0.5 ÷ (120 × 0.0022) = 1.9 V.', 'This rule of thumb runs a little high, because the capacitor is refilled before the full gap has passed. High is the safe direction.'] },
      { h: 'Why not use an enormous one?', p: ['The capacitor only refills in the brief moment near each peak. The bigger it is, the shorter and fiercer those gulps of current become. They heat the diodes and the transformer. At switch-on, an empty capacitor looks like a short circuit for an instant. Large supplies add a part that limits this inrush.'] },
      { h: 'Going further: the pi filter', p: ['Tube amps and radios often use capacitor, choke, capacitor. The first capacitor does the rough smoothing. The choke (a big inductor) lets DC through but resists the ripple. The second capacitor cleans up what is left. On a schematic it looks like the Greek letter π.', 'In a tube amp these capacitors hold hundreds of volts, and they can keep that charge for minutes after switch-off. Drain and measure them before you touch anything.'] },
      { h: 'Hum: the sound of a tired capacitor', p: ['Electrolytic capacitors dry out over the decades and lose capacitance. Ripple grows and you hear a steady 120 Hz hum. Replacing the filter capacitors is the first job in most vintage radio restorations. The tube radio track walks through it.'] },
      { h: 'Good to know', list: ['Electrolytics are polarized. In backwards, they can burst.', 'Choose a voltage rating well above the peak: 25 V for a 17 V peak.', 'The average output rises when you add the capacitor, because it holds the voltage near the peaks.'] },
    ],
    key: { formula: 'ripple ≈ I ÷ (f × C)', note: 'I is the load current in amps, f is bumps per second (120 for a bridge on 60 Hz power) and C is in farads. Double the capacitor to halve the ripple.' },
    where: ['The large cans inside any amplifier or old radio.', 'Beside every chip, as a small 0.1 µF capacitor that does the same job for very fast changes.', 'Camera flashes, where a capacitor fills slowly and empties in a flash.'],
    check: [
      { lv: 'understand', q: 'You double the load current and change nothing else. The ripple…', opts: ['Halves', 'Stays the same', 'Roughly doubles'], a: 2, why: 'The capacitor empties twice as fast between bumps, so it sags about twice as far.' },
      { lv: 'understand', q: 'Between the peaks, where does the load\'s current come from?', opts: ['The capacitor', 'The diodes', 'The wall'], a: 0, why: 'The diodes are switched off between peaks. The capacitor feeds the load alone.' },
    ],
  }),
  page('regulator', 'AC to DC', 'Linear regulator', 'volts, held steady', 'Holds the output at one exact voltage and burns off the extra.', {
    what: [
      'Smoothing helps, but the voltage still wobbles. It sags when the load works harder and drifts when the wall voltage does. A <em>voltage regulator</em> fixes that.',
      'The classic is the 7805, a three-legged chip. Give it anything from about 7 to 25 V and it gives out a steady 5 V, up to about 1 A or more with proper cooling.',
      'Inside is a transistor between input and output that acts as a resistor which adjusts itself. A small circuit compares the output with a built-in reference all the time, without pause, and nudges the transistor to correct any error within millionths of a second.',
      'The catch is heat. All of the voltage it takes away, multiplied by the load current, turns into heat in the chip.',
    ],
    steps: [
      'Bumpy 12 V arrives at the IN pin. The small input capacitor keeps the chip stable.',
      'Inside, a comparison circuit checks: is the output above or below 5 V?',
      'If the load pulls harder and the output starts to dip, the internal transistor opens up. If it rises, the transistor closes down.',
      'The OUT pin stays at 5 V. The other 7 V are dropped inside the chip, which warms up.',
    ],
    analogy: 'Picture someone with a hand on a faucet, watching a pressure gauge. When the pressure rises they close the tap a little, and when it falls they open it. The outlet pressure stays constant. But all the pressure they hold back is lost right there at the tap.',
    tryText: 'Drop the input below 7 V and watch the output fall out of regulation. Then set 12 V in and raise the current. See how quickly the chip overheats, and what a heat sink buys you.',
    deep: [
      { h: 'The 42 % problem', p: ['Feed a 7805 with 12 V and draw 1 A. The load gets 5 V × 1 A = 5 W. The chip burns (12 − 5) × 1 A = 7 W. In total 12 W goes in and 5 W is useful: 42 %.', 'With no heat sink, a TO-220 chip heats up about 50 °C for every watt. Seven watts would mean 350 °C above the room. It never gets that far, because the chip shuts itself off at around 150 °C.'] },
      { h: 'Headroom', p: ['The 7805 needs its input about 2 V above its output, so at least 7 V. That is its <em>dropout voltage</em>. If ripple dips below 7 V, those dips pass straight to the output. A <em>low-dropout regulator</em> (LDO) can manage with a few tenths of a volt.', 'Best practice: feed a linear regulator only a little more than it needs. From 7.5 V in, the same 1 A load burns just 2.5 W.'] },
      { h: 'Simpler and older: the Zener', p: ['A Zener diode with a resistor gives a rough fixed voltage for small loads. In tube equipment a gas-filled regulator tube such as the 0A2 does the same job: its glow settles at 150 V.'] },
      { h: 'Family names', table: { head: ['Part', 'Output'], rows: [['7805, 7809, 7812', '+5 V, +9 V, +12 V'], ['7905, 7912', '−5 V, −12 V (the pins are in a different order!)'], ['LM317', 'Adjustable, set by two resistors'], ['AMS1117-3.3', '3.3 V, low dropout, on many small boards']] } },
      { h: 'Why still use them?', p: ['They are cheap, small, nearly silent electrically, and need only two capacitors. For low currents, or for sensitive audio and radio circuits, they are often the better choice than a switching converter.'] },
    ],
    key: { formula: 'heat = (V<sub>in</sub> − V<sub>out</sub>) × I', note: 'Efficiency is simply V<sub>out</sub> ÷ V<sub>in</sub>. The closer the input is to the output, the cooler it runs, down to the dropout limit.' },
    where: ['Hobby circuits and Arduino boards powered from a wall adapter.', 'The final clean-up stage after a switching supply.', 'Guitar pedals and audio preamps, where low noise matters.'],
    check: [
      { lv: 'apply', q: 'A linear regulator takes 9 V in, gives 5 V out, and the load draws 0.5 A. How much heat does it make?', opts: ['2 W', '2.5 W', '4.5 W'], a: 0, why: '(9 − 5) × 0.5 = 2 W. That is enough to need a heat sink.' },
      { lv: 'understand', q: 'You feed a 7805 with 6 V. The output will be…', opts: ['5 V, as always', 'Below 5 V', '6 V'], a: 1, why: 'It needs about 2 V of headroom. With 6 V in it manages only about 4 V.' },
    ],
  }),

  // ---------------- Switching ----------------
  page('switch', 'Switching', 'Transistor switches', null, 'A tiny signal turns a big load on and off.', {
    what: [
      'A chip\'s output pin can deliver perhaps 20 mA. A motor, a relay or a strip of LEDs may need amps. A <em>transistor</em> bridges the gap: a small signal on one leg controls a large current through the other two.',
      'Today that transistor is usually a <em>MOSFET</em>. Its gate is insulated, so it takes a voltage but almost no steady current. Bring the gate up to 5 V and a path opens between drain and source with a resistance of a few hundredths of an ohm.',
      'One extra part is vital when the load is a coil: a <em>flyback diode</em>. A coil refuses to let its current stop instantly. Without somewhere for that current to go, it makes a voltage spike that can kill the transistor.',
    ],
    steps: [
      'The chip pin goes to 5 V. A little charge flows through Rg into the gate, and then the current stops.',
      'The MOSFET turns on. Current flows from +12 V, through the relay coil, through Q1 to ground. The relay clicks.',
      'The chip pin returns to 0 V. The gate empties and Q1 opens.',
      'The coil\'s current has to go somewhere. It loops up through D1 and back into the coil, and fades away in a few thousandths of a second.',
      'The 10 kΩ resistor holds the gate at 0 V whenever the chip pin is not driving it, such as during start-up.',
    ],
    analogy: 'Your finger on a light switch controls a chandelier without carrying any of its power. The flyback diode is like the runaway ramp beside a mountain road. When a loaded truck cannot stop at once, it needs a safe place to run out.',
    tryText: 'Switch the relay on and off with the diode in place and look at the drain voltage. Then remove the diode, switch it on and off again, and see what happens to the MOSFET.',
    deep: [
      { h: 'How bad is the spike?', p: ['This relay coil has 120 Ω, so 12 V drives 0.1 A through it. When Q1 opens, the coil makes whatever voltage it needs to keep 0.1 A flowing. With nothing in the way it climbs until something gives: the air sparks, or the transistor breaks down. A MOSFET rated for 55 V is pushed past its limit.', 'The energy is tiny, ½ × L × I² = ½ × 0.2 × 0.1² = 1 thousandth of a joule. But all of it lands in a sliver of silicon in about half a thousandth of a second. At the start that is 55 V × 0.1 A, or about 5 watts, in a speck with no heatsink, every time the relay switches off.'] },
      { h: 'Low side or high side?', p: ['This MOSFET sits between the load and ground, which is called a <em>low-side switch</em>. It is the easy kind, because the gate voltage is measured from ground. Switching the + side needs a P-channel MOSFET or a driver chip.'] },
      { h: 'Using a BJT instead', p: ['An older design uses an NPN transistor such as a 2N2222. Its base needs a steady current: allow a tenth of the load current. For 100 mA, use 10 mA of base current: (5 − 0.7) ÷ 0.010 = 430 Ω, so use 390 or 470 Ω.'] },
      { h: 'Common mistakes', list: ['Choosing a MOSFET that is only fully on at 10 V and driving it from 5 V or 3.3 V. It half opens and overheats. Look for "logic level" parts, and check the on-resistance listed at your gate voltage.', 'Leaving the gate unconnected. It picks up stray charge and turns on by itself.', 'Putting the flyback diode in backwards. It then shorts the supply as soon as the MOSFET turns on.', 'Forgetting to join the ground of the chip and the ground of the load supply.'] },
    ],
    key: { formula: 'Coil load → flyback diode, always', note: 'Band (cathode) toward the + supply, so that it blocks normally and conducts only when the coil kicks.' },
    where: ['Relays, solenoids, motors, door locks and fuel injectors.', 'Any Arduino or Raspberry Pi project that drives something bigger than an LED.', 'Car ignition, where the spike is not a problem but the whole point.'],
    check: [
      { lv: 'understand', q: 'What does the flyback diode do while the relay is switched on?', opts: ['Nothing: it blocks', 'Carries half the current', 'Lowers the coil voltage'], a: 0, why: 'It faces backwards to the supply, so it only conducts at the moment the coil kicks.' },
      { lv: 'understand', q: 'Why can a tiny chip pin control a MOSFET carrying amps?', opts: ['The pin supplies the amps in short bursts', 'The gate is insulated and needs voltage, not steady current', 'MOSFETs make their own power'], a: 1, why: 'The load\'s current comes from the supply. The pin only has to charge the gate.' },
    ],
  }),
  page('pwm', 'Switching', 'PWM: dimming by blinking', 'duty cycle (%)', 'Switch fully on and off so fast that only the average matters.', {
    what: [
      'You could dim a light by adding resistance, but the resistor would burn the power the light does not use. There is a better way.',
      'A switch wastes almost nothing in two situations. Fully on, it has almost no voltage across it. Fully off, it has no current through it. Heat is voltage × current, so both are nearly zero.',
      'So flick between the two very fast. Leave an LED on for half of each cycle and your eye, which cannot follow hundreds of flashes a second, sees half the light. This is <em>pulse-width modulation</em>, or PWM. The share of time spent on is the <em>duty cycle</em>.',
    ],
    steps: [
      'A chip produces a pulse train at a fixed speed, say 1,000 cycles per second.',
      'Each pulse turns the MOSFET fully on. The lamp gets the full 12 V.',
      'Between pulses the lamp gets nothing.',
      'Stretch the pulses and the lamp is on for more of the time, so it is brighter. The voltage during each pulse never changes.',
    ],
    analogy: 'Push a child on a swing with short taps and you control the height by how long each push lasts, not by how hard you shove. The swing averages the pushes. A motor\'s spinning weight and your eye\'s slow response do the same averaging.',
    tryText: 'Change the duty cycle and watch the average line. Then set the speed to 1 or 2 Hz to see what is really going on: the LED is only ever on or off.',
    deep: [
      { h: 'Who does the averaging?', table: { head: ['Load', 'What smooths the pulses', 'Typical speed'], rows: [['LED', 'Your eye', '200 Hz to 20 kHz'], ['Motor', 'Its spinning weight and its coils', '500 Hz to 25 kHz'], ['Heater', 'Its own heat', 'A few times a second is fine'], ['Power converter', 'An inductor and a capacitor', '50 kHz to several MHz']] } },
      { h: 'Choosing the speed', p: ['Too slow and you see flicker, or hear a motor whine. Around 100 Hz most people see steady light when they look straight at it, but flicker still shows when something moves, and cameras pick it up. Above about 20 kHz the whine is too high to hear.', 'Too fast and the switch spends more of its time halfway between on and off. That is where it makes heat, because voltage and current are both present.'] },
      { h: 'Your eye is not a meter', p: ['A 50 % duty cycle gives half the light, but it does not look half as bright. Our eyes respond more to changes in dim light. Good dimmers bend the scale so that the steps look even.'] },
      { h: 'Worked example', p: ['A 12 V motor draws 2 A. At 30 % duty it gets an average of 12 × 0.30 = 3.6 V. If the MOSFET has 0.03 Ω, it wastes 2² × 0.03 × 0.30 = 0.04 W. A series resistor doing the same job would waste around 17 W.'] },
      { h: 'PWM as a voltage', p: ['Send PWM through a resistor and a capacitor, and the capacitor settles at the average. A chip with only on and off pins can make 1.65 V from 3.3 V this way.'] },
    ],
    key: { formula: 'V<sub>average</sub> = duty cycle × V<sub>supply</sub>', note: 'The switch is always fully on or fully off, so it stays cool. The load, or your eye, does the averaging.' },
    where: ['LED bulbs, phone screens and car dashboard lights.', 'Fan and motor speed controls, electric bikes and drones.', 'Class D audio amplifiers: PWM so fast that the speaker only follows the average, which is the music.'],
    check: [
      { lv: 'understand', q: 'Why does a PWM switch waste so little power?', opts: ['It uses a low voltage', 'It is always either fully on or fully off', 'It recycles heat'], a: 1, why: 'Fully on means almost no voltage across it. Fully off means no current. Either way there is almost no heat.' },
      { lv: 'apply', q: 'A 12 V supply is switched at 25 % duty cycle. The average voltage is…', opts: ['3 V', '9 V', '12 V'], a: 0, why: '0.25 × 12 = 3 V.' },
    ],
  }),
  page('hbridge', 'Switching', 'H-bridge: forward and reverse', null, 'Four switches that can run a motor either way.', {
    what: [
      'A DC motor turns one way when current flows through it left to right, and the other way when it flows right to left. To reverse it you have to swap its two wires.',
      'An <em>H-bridge</em> swaps them electronically. Four switches form the uprights of a letter H, and the motor is the crossbar. Close one diagonal pair and the motor runs forward. Close the other pair and it runs in reverse.',
      'Switch the active pair with PWM and you control the speed as well. That is the whole motor driver of most robots.',
    ],
    steps: [
      'Forward: Q1 (top left) and Q4 (bottom right) are on. Current goes down through Q1, left to right through the motor, and down through Q4 to ground.',
      'Reverse: Q2 (top right) and Q3 (bottom left) are on. Current crosses the motor right to left.',
      'Brake: both bottom switches on. The motor\'s ends are joined, and it stops quickly.',
      'Coast: everything off. The motor rolls to a stop.',
      'Never: Q1 with Q3, or Q2 with Q4. That is a dead short across the supply.',
    ],
    analogy: 'Think of a canal boat crossing a town by four gates. Open the northwest and southeast gates and the water carries it across one way. Open the other two and it comes back. Open both gates on the same side and the water rushes straight past the boat and floods the town.',
    tryText: 'Use the preset buttons first and follow the moving dots. Then turn switches on by hand and find the two combinations that cause shoot-through.',
    deep: [
      { h: 'Shoot-through and dead time', p: ['Transistors take a moment to switch off. If Q3 turns on before Q1 has finished turning off, both are on briefly and a huge current shoots from + to ground. Driver chips add a short pause, called <em>dead time</em>, usually well under a millionth of a second to a few millionths.'] },
      { h: 'Driving the top switches', p: ['Q1 and Q2 have their sources connected to the motor, which can sit at 12 V. To keep an N-type MOSFET on there, its gate must go above the supply, to perhaps 20 V. Driver chips make that extra voltage with a small capacitor. The other option is P-type MOSFETs on top.'] },
      { h: 'Where the motor\'s kick goes', p: ['A motor is a coil, so it kicks when switched off, in either direction. Every MOSFET has a diode built into its structure, and those four diodes catch the spike and return it to the supply. Bridges made with ordinary transistors need four added diodes.'] },
      { h: 'Chips you can buy', table: { head: ['Chip', 'Good for', 'Notes'], rows: [['L298N', 'Older hobby kits', 'Uses BJTs and loses about 2 V or more as heat'], ['DRV8833', 'Small robots', 'MOSFETs, two motors, up to about 10 V'], ['TB6612FNG', 'Small robots', 'MOSFETs, runs cool'], ['BTS7960 modules', 'Big motors', 'Tens of amps with cooling']] } },
      { h: 'The same shape elsewhere', p: ['Feed an H-bridge from DC and switch the diagonals back and forth 60 times a second, and you have made AC. That is the output stage of an inverter, the box that runs household appliances from a car battery or solar panels.'] },
    ],
    key: { formula: 'Diagonal pairs only', note: 'One top and one bottom switch, on opposite sides. Two on the same side short out the supply.' },
    where: ['Robots, power windows, car seats and toy cars.', 'The buzzer in your phone.', 'Inverters and Class D audio amplifiers.'],
    check: [
      { lv: 'apply', q: 'Which pair makes the motor run?', opts: ['Q1 and Q3', 'Q1 and Q4', 'Q1 and Q2'], a: 1, why: 'Top left and bottom right send current across the motor. Q1 with Q3 is a short circuit, and Q1 with Q2 only brakes.' },
      { lv: 'understand', q: 'What is dead time for?', opts: ['Letting the motor cool', 'Making sure one switch is off before its partner on the same side turns on', 'Saving battery'], a: 1, why: 'Without the pause, both could be on for an instant and short the supply.' },
    ],
  }),
  page('buck', 'Switching', 'Buck converter', 'volts out, about 90 % efficient', 'Steps voltage down without burning the difference.', {
    what: [
      'A linear regulator turns 12 V into 5 V by throwing 7 V away as heat. A <em>buck converter</em> does the same job and wastes about a tenth as much.',
      'It starts with PWM. A fast switch chops 12 V into pulses. If the pulses are on 42 % of the time, their average is 5 V.',
      'A circuit cannot run on pulses, so an <em>inductor</em> and a <em>capacitor</em> smooth them. The inductor resists sudden changes in current. The capacitor resists sudden changes in voltage. Together they turn pulses into steady DC.',
      'The extra energy is not burned. It is stored in the inductor\'s magnetic field for a moment and then handed to the load.',
    ],
    steps: [
      'Q1 closes. Current flows from 12 V through L into the load. The coil\'s current ramps up, and its magnetic field stores energy.',
      'Q1 opens. The coil keeps its current flowing by drawing it up through D1 from ground. Its field shrinks and the current ramps down.',
      'C covers the small rises and dips, so the load sees a nearly flat 5 V.',
      'A control chip watches the output and adjusts how long Q1 stays closed. This all repeats a hundred thousand times a second or more.',
    ],
    analogy: 'Pedal a bicycle in short bursts. The heavy wheel stores each push and keeps rolling between them, so your speed barely changes. The pedals are the switch, the wheel is the inductor, and you go slower or faster by changing how long each burst lasts.',
    tryText: 'Aim for 5 V by changing the duty cycle, and compare the heat with a linear regulator. Then try a tiny load with a small inductor: the coil runs empty and the simple formula stops working.',
    deep: [
      { h: 'Why power is almost free here', p: ['An ideal buck converter gives as much power as it takes. Making 5 V at 2 A is 10 W. From 12 V, that needs only 10 ÷ 12 = 0.83 A at the input. Voltage goes down and current goes <em>up</em>, just as in a transformer. A linear regulator would draw the full 2 A from the 12 V supply.', 'In reality a few percent is lost in the switch, the diode and the wire of the coil. 85 to 95 % is typical.'] },
      { h: 'Ripple in the coil', p: ['The coil\'s current rises and falls each cycle by (V<sub>in</sub> − V<sub>out</sub>) × duty ÷ (L × f). For 12 V to 5 V, 47 µH and 150 kHz: 7 × 0.42 ÷ (0.000047 × 150,000) = 0.41 A. Designers usually aim for about 30 % of the load current.', 'Raise the speed and you can use a smaller coil. That is why modern converters run so fast and why they have shrunk so much.'] },
      { h: 'When the coil runs empty', p: ['With a light load the current reaches zero before the next pulse arrives. This is <em>discontinuous mode</em>. The output would climb above duty × input, so the control chip shortens the pulses to hold it steady.'] },
      { h: 'Its relatives', table: { head: ['Converter', 'What it does', 'Where'], rows: [['Buck', 'Steps down', 'Every phone and computer'], ['Boost', 'Steps up', 'LED flashlights that run from one cell, screen backlights'], ['Buck-boost', 'Either way', 'Gadgets whose battery starts above and ends below the needed voltage'], ['Flyback', 'Either way, with isolation', 'Chargers: see the next page']] } },
      { h: 'The downside', p: ['Fast switching makes electrical noise. A poor converter can put a whistle into an audio circuit or wipe out AM radio reception nearby. Good layout keeps the loop of Q1, D1 and the input capacitor very small.'] },
    ],
    key: { formula: 'V<sub>out</sub> = duty cycle × V<sub>in</sub>', note: 'True as long as the coil never runs empty. Nothing in the path is meant to burn power, which is why it stays cool.' },
    where: ['Beside every processor, turning battery voltage into about 1 V.', 'USB car chargers.', 'Cheap blue hobby modules based on the LM2596, which switches at 150 kHz.'],
    check: [
      { lv: 'understand', q: 'While the switch is open, what keeps current flowing to the load?', opts: ['The battery', 'The energy stored in the inductor', 'The diode\'s own charge'], a: 1, why: 'The coil\'s magnetic field collapses and pushes current on around the loop through the diode.' },
      { lv: 'apply', q: 'You need 3.3 V from 12 V. The duty cycle is about…', opts: ['28 %', '50 %', '72 %'], a: 0, why: '3.3 ÷ 12 = 0.275, or about 28 %.' },
    ],
  }),
  page('charger', 'Switching', 'Inside a phone charger', null, 'Rectify, chop, transform, smooth, check.', {
    what: [
      'A phone charger takes 120 V AC and gives 5 V DC. It fits in your palm and hardly gets warm. It is not one new circuit but a chain of the ones you have just met. This kind is called a <em>flyback converter</em>.',
      'The clever part is the order. Old adapters sent 60 Hz wall power straight into a transformer, which had to be heavy. A modern charger first turns the wall power into DC, then chops it tens of thousands of times a second, and only then uses a transformer. At that speed the transformer can be the size of a sugar cube.',
      '<b>Do not open a charger.</b> The parts on the wall side sit at about 170 V DC, and the capacitor can hold that after you unplug it. Everything on this page can be learned safely right here.',
    ],
    steps: [
      'Rectify and filter: a bridge and a high-voltage capacitor make about 170 V DC from 120 V AC.',
      'Switch: a transistor chops it, about 70,000 times a second in one well-known Apple charger.',
      'Transformer: each pulse stores energy in the core, and the second winding hands it over at a much lower voltage.',
      'Rectify and filter again: one diode and a capacitor make smooth 5 V.',
      'Check: a reference chip compares the output with a fixed voltage and sends the result back as light through an optocoupler. The controller adjusts the switching to match.',
    ],
    analogy: 'You need to move a lake across a wall. One huge bucket, once a minute, needs a crane: that is the old heavy transformer. A teacup, thousands of times a minute, moves the same water with a flick of the wrist. And since the cup is handed over the wall, the two sides never touch.',
    tryText: 'Step through the seven stages. The plot shows the voltage at each point. Watch the time scale change between the slow, 60 Hz side and the fast, 70 kHz side.',
    deep: [
      { h: 'Why faster means smaller', p: ['Moving 5 W at 60 Hz means handling 5 ÷ 60 = 0.083 joules every cycle. At 70,000 Hz it is 5 ÷ 70,000 = 0.00007 joules, over a thousand times less. The core only has to hold one cycle\'s worth of energy at a time, so it can be tiny.', 'Iron cores would overheat at this speed, so these transformers use ferrite, a ceramic.'] },
      { h: 'The wall you must not cross', p: ['The output has to be safe to touch even though the input is deadly. So nothing electrical connects the two sides. Power crosses as magnetism in the transformer. Information comes back as light in the <em>optocoupler</em>, which is an LED facing a light-sensitive transistor inside one sealed package.', 'On the circuit board you can see a wide empty strip between the two halves. Safety standards set its width at several millimeters.'] },
      { h: 'Why cheap copies are dangerous', p: ['Teardowns of counterfeit chargers have found gaps under a millimeter, thin insulation in the transformer and missing safety parts. If that barrier fails, line voltage reaches the USB plug. Buy chargers with a real safety mark, such as UL or ETL.'] },
      { h: 'What is left of the 60 Hz?', p: ['The first capacitor smooths the 120 bumps a second from the bridge, as on the smoothing page. The control loop removes most of the remaining ripple by switching a little harder in the dips.'] },
      { h: 'Fast charging', p: ['A modern USB-C charger and phone talk to each other first. If both agree, the charger raises its output to 9, 15 or 20 V. More volts mean more power through the same thin cable without more current.'] },
    ],
    key: { formula: 'Higher frequency → smaller transformer', note: 'Each cycle carries less energy, so the core has less to store. That is the reason chargers shrank.' },
    where: ['Phone, tablet and laptop chargers.', 'TV sets, computer power supplies and LED bulbs.', 'Old TV sets, where a "flyback" transformer made over 20,000 V for the picture tube.'],
    check: [
      { lv: 'understand', q: 'Why can the charger\'s transformer be so small?', opts: ['It runs at tens of thousands of cycles per second', 'It uses thinner wire', 'It only makes DC'], a: 0, why: 'Each cycle moves only a sliver of energy, so a tiny core is enough.' },
      { lv: 'remember', q: 'How does the output side tell the wall side to adjust, without a wire between them?', opts: ['Radio', 'Light, through an optocoupler', 'It doesn\'t'], a: 1, why: 'An LED on one side shines on a light-sensitive transistor on the other.' },
    ],
  }),

  // ---------------- Keeping time ----------------
  page('delay', 'Keeping time', 'RC timers', 'seconds', 'A resistor and a capacitor that measure time.', {
    what: [
      'How can a circuit wait? The simplest timer is a resistor and a capacitor in series. The capacitor cannot fill instantly, because the resistor limits how fast charge can flow in.',
      'The voltage rises quickly at first, then ever more slowly as the capacitor fills. After one <em>time constant</em>, τ = R × C, it reaches about 63 %. After five it is over 99 % full.',
      'On its own that is just a curve. It becomes a <em>timer</em> when something watches the voltage and acts when it passes a set level, the <em>trip point</em>. So by choosing two parts and a trip point, you choose a time.',
    ],
    steps: [
      'The switch closes. The capacitor is empty, so all 9 V are across R and the current is at its highest.',
      'The capacitor fills. The voltage left across R shrinks, so the current shrinks with it.',
      'The capacitor\'s voltage reaches the trip point, and whatever is watching reacts.',
      'To use the timer again, the capacitor must be emptied first.',
    ],
    analogy: 'It is a bathtub with a float switch. The tap (R) sets the flow, the tub (C) sets how much must go in, and the float sets the level that rings the bell. A slower tap, a bigger tub or a higher float all mean a longer wait.',
    tryText: 'Press Start and wait for the output to come on. Then move the trip point from 63 % to 90 % and see how much longer the last part takes.',
    deep: [
      { h: 'Working out a delay', p: ['Time = −τ × ln(1 − trip point), where ln is the natural logarithm key on a calculator. You rarely need it if you remember a few points:'], pFirst: true, table: { head: ['Trip point', 'Time'], rows: [['50 %', '0.69 × τ'], ['63 %', '1 × τ'], ['67 % (two thirds)', '1.1 × τ'], ['86 %', '2 × τ'], ['95 %', '3 × τ'], ['99 %', '5 × τ (nearly)']] } },
      { h: 'Worked example', p: ['You want a 10-second delay with a trip point at two thirds of the supply. τ = 10 ÷ 1.1 = 9.1 s. With a 100 µF capacitor, R = 9.1 ÷ 0.0001 = 91 kΩ, which is a standard value.'] },
      { h: 'Why trip points near the top are a bad idea', p: ['Near the end the curve is almost flat. A tiny error in the trip voltage becomes a large error in time. Good timers trip between about a third and two thirds, where the curve is steep. That is just what the 555 does.'] },
      { h: 'How accurate is it?', p: ['Electrolytic capacitors are often ±20 %, and they drift with age and temperature. Expect a delay to be off by a similar amount. Film capacitors and 1 % resistors get you to a few percent. For real accuracy, use a crystal.'] },
      { h: 'The same circuit, other names', list: ['Take the output from the capacitor and fast wiggles are smoothed away: a <em>low-pass filter</em>.', 'Take it from the resistor and only the changes get through: a <em>high-pass filter</em>. The coupling capacitor between two tube stages works this way.', 'Across a push button it hides the contact bounce: a <em>debounce</em> circuit.'] },
    ],
    key: { formula: 'τ = R × C', note: '1 MΩ × 1 µF = 1 second. The supply voltage does not matter as long as the trip point is a fixed share of it.' },
    where: ['The delay before a car\'s dome light goes out.', 'Windshield wipers with an interval setting.', 'The reset circuit that holds a chip still until its supply has settled.'],
    check: [
      { lv: 'apply', q: 'You double both R and C. The delay becomes…', opts: ['Twice as long', 'Four times as long', 'The same'], a: 1, why: 'τ is R × C, so doubling both multiplies it by 2 × 2 = 4.' },
      { lv: 'understand', q: 'What turns an RC curve into a timer?', opts: ['A bigger battery', 'Something that reacts when the voltage reaches a set level', 'A second resistor'], a: 1, why: 'The curve only becomes a time once you decide which voltage counts as "now".' },
    ],
  }),
  page('timer', 'Keeping time', 'The 555 timer', 'hertz', 'Fill, empty, repeat: the most famous timer chip.', {
    what: [
      'An RC timer runs once. To make it repeat, something must notice when the capacitor is full, empty it, and start over. That is what the <em>555 timer</em> does.',
      'Hans Camenzind designed it for Signetics, and it came out in the early 1970s. It became one of the best-selling chips ever made, and you can still buy one for well under a dollar.',
      'Wired as shown, it never settles. It fills the capacitor to two thirds of the supply, drains it to one third, and repeats. Its output flips each time. A circuit that keeps flipping by itself is called an <em>astable</em>, or an oscillator.',
    ],
    steps: [
      'C fills through Ra and Rb. The output is high.',
      'At two thirds of the supply (6 V of 9), the <em>threshold</em> pin says "full". The output goes low and the <em>discharge</em> pin connects to ground.',
      'C now drains through Rb into the discharge pin.',
      'At one third (3 V), the <em>trigger</em> pin says "empty". The output goes high, the discharge pin lets go, and it starts again.',
    ],
    analogy: 'Imagine a sink with a very strict helper. When the water reaches the upper line they pull the plug. When it falls to the lower line they put the plug back. The tap never stops. All you hear is the plug going in and out at a steady beat.',
    tryText: 'Watch the capacitor bounce between 3 V and 6 V. Change Rb and C and see the real frequency change. The picture is always slowed or sped up so you can follow it.',
    deep: [
      { h: 'What is inside', p: ['Every piece is a circuit from this track. Three equal resistors form a voltage divider that marks one third and two thirds of the supply. Two comparators watch the capacitor. A flip-flop remembers whether it is filling or draining. A transistor switch does the draining.', 'The three resistors are 5 kΩ each. The story goes that they gave the chip its name, but Camenzind himself said the number was simply chosen.'] },
      { h: 'Working out the speed', p: ['On time = 0.693 × (Ra + Rb) × C. Off time = 0.693 × Rb × C. Frequency = 1.44 ÷ ((Ra + 2 × Rb) × C).', 'For Ra = 1 kΩ, Rb = 68 kΩ and C = 10 µF: 1.44 ÷ (137,000 × 0.00001) = 1.05 Hz. About one flash a second.'] },
      { h: 'Why on is always a little longer', p: ['C fills through both resistors but drains through only Rb. So the on time is always longer than the off time. Make Ra small compared with Rb and they become nearly equal. Never leave Ra out: it is what limits the current when the discharge pin grounds its other end. Keep it at 1 kΩ or more.'] },
      { h: 'Three ways to use it', table: { head: ['Mode', 'What it does', 'Example'], rows: [['Astable', 'Flips forever', 'Flasher, siren, clock'], ['Monostable', 'One timed pulse for each trigger', 'Stair light, camera trigger'], ['Bistable', 'Set and reset, with no timing at all', 'On and off push buttons']] } },
      { h: 'If it won\'t blink', list: ['Pin 4 (reset) must be tied to +, or the chip may hold itself off.', 'Pins 2 and 6 must be joined.', 'The capacitor\'s − leg goes to ground.', 'Put a 0.1 µF capacitor right across the chip\'s power pins. The original 555 takes a gulp of current each time it switches.'] },
    ],
    key: { formula: 'f = 1.44 ÷ ((Ra + 2Rb) × C)', note: 'The two trip points are fixed shares of the supply, so the speed hardly changes as the battery runs down.' },
    where: ['Flashers, toy sirens and metronomes.', 'Electronic kits, including many of the projects in beginner sets.', 'The blinker you build on the breadboard at the end of this track.'],
    check: [
      { lv: 'remember', q: 'Between which two voltages does the capacitor swing on a 9 V supply?', opts: ['0 V and 9 V', '3 V and 6 V', '4 V and 5 V'], a: 1, why: 'One third and two thirds of the supply: 3 V and 6 V.' },
      { lv: 'apply', q: 'You want the flasher to run at half the speed. You could…', opts: ['Double C', 'Halve C', 'Double the supply voltage'], a: 0, why: 'Twice the capacitance takes twice as long to fill and drain. The supply voltage has almost no effect.' },
    ],
  }),
  page('crystal', 'Keeping time', 'Crystals and frequency dividers', 'hertz', 'A sliver of quartz that keeps time to seconds a month.', {
    what: [
      'Resistors and capacitors drift with temperature and age. A clock that is off by 1 % is wrong by 14 minutes a day. For real timekeeping we use a <em>quartz crystal</em>.',
      'Quartz is <em>piezoelectric</em>: squeeze it and it makes a voltage, or give it a voltage and it bends. Cut to the right shape, it vibrates at one very precise frequency, like a tuning fork. An amplifier feeds its own vibration back to it and keeps it going.',
      'A watch crystal vibrates 32,768 times a second. That looks like an odd number until you halve it: 16,384, then 8,192, and after fifteen halvings, exactly 1. One pulse per second.',
    ],
    steps: [
      'The crystal and its amplifier make a steady 32,768 Hz.',
      'The first ÷2 stage flips its output once for each full cycle coming in, so it runs at half the speed.',
      'Each stage halves the one before it.',
      'After the fifteenth stage there is one pulse per second. It moves the second hand or advances the digits.',
    ],
    analogy: 'A relay of fifteen people counts steps. The first person taps the next on every second step. That person taps the next on every second tap, and so on. The first is a blur of motion, and the last taps once a second.',
    tryText: 'Slide along the chain and watch the frequency halve. Then swap the crystal for a resistor and capacitor and see how wrong the clock could be after one day.',
    deep: [
      { h: 'Why 32,768?', p: ['It is 2 multiplied by itself 15 times, so a chain of simple halving stages lands exactly on 1.', 'It is also a practical middle. Slower crystals would be too big for a watch. Faster ones would need more stages and use more battery. And at 32,768 Hz you cannot hear it hum.'] },
      { h: 'How accurate?', table: { head: ['Timekeeper', 'Typical error', 'After a month'], rows: [['Resistor and capacitor', '1 % or worse', 'About 7 hours'], ['Watch crystal', '20 parts per million', 'About 50 seconds'], ['Temperature-corrected crystal', '2 parts per million', 'About 5 seconds'], ['Atomic clock', 'Far below one part in a trillion', 'Nothing you could notice']] } },
      { h: 'What is a ÷2 stage?', p: ['It is a <em>flip-flop</em>, a one-bit memory wired to change its mind at every tick. Two ticks in, one full cycle out. You will open one up in the Memory section.', 'You can buy the whole chain ready made. The CD4060 chip has an oscillator and 14 stages, so a 32,768 Hz crystal gives 2 pulses a second.'] },
      { h: 'Where the clock in a computer comes from', p: ['A processor running at 3 billion cycles a second does not have a 3 GHz crystal. It has one at perhaps 24 MHz and a circuit called a <em>phase-locked loop</em>. That circuit runs a fast oscillator, divides it down, compares it with the crystal and steers it until the two match.'] },
      { h: 'The older ways', p: ['Radio transmitters used crystals from the 1920s, with a tube as the amplifier. Before quartz watches, wall clocks often counted the cycles of the power line itself. Many bedside clocks still do.'] },
    ],
    key: { formula: '32,768 ÷ 2<sup>15</sup> = 1', note: 'Start fast and precise, then divide. Dividing keeps the accuracy: if the crystal is off by 20 parts per million, so is the second.' },
    where: ['Watches, clocks and the clock inside your computer.', 'Every radio, phone and Wi-Fi device, which must hold their channel precisely.', 'Arduino boards: the small silver can marked 16.000 is the crystal.'],
    check: [
      { lv: 'apply', q: 'How many ÷2 stages take 32,768 Hz down to 1 Hz?', opts: ['8', '15', '32,768'], a: 1, why: '2 multiplied by itself 15 times is 32,768.' },
      { lv: 'understand', q: 'Why use a crystal instead of a 555 in a watch?', opts: ['It is brighter', 'Its frequency hardly changes with temperature or age', 'It needs no battery'], a: 1, why: 'Resistors and capacitors drift by percents. A crystal drifts by millionths.' },
    ],
  }),

  // ---------------- Amplifying and comparing ----------------
  page('amp', 'Amplifying and comparing', 'Transistor amplifier', 'gain', 'A small wiggle steers a big one.', {
    what: [
      'A microphone gives a few thousandths of a volt. A loudspeaker needs volts. An <em>amplifier</em> closes that gap. It does not stretch the small signal. It uses it to steer a larger current from the power supply.',
      'In a <em>common-emitter amplifier</em> a transistor sits partly on, passing a steady idle current through a resistor, Rc. A small change at the base causes a big change in that current. Rc turns the change in current into a change in voltage.',
      'The output is upside down. When the input rises, the transistor conducts more, Rc drops more voltage and the output falls.',
      'If you met the triode in "Meet the parts", you already know this circuit. The base plays the part of the grid, the collector is the plate and the emitter is the cathode.',
    ],
    steps: [
      'R1 and R2 are a voltage divider. They hold the base at about 1.6 V, so the transistor idles half on. This is the <em>bias</em>.',
      'About 1 mA flows through Rc, Q1 and Re. Rc drops 4.7 V, so the collector rests near the middle of the supply, with room to swing both ways.',
      'C1 passes the signal\'s wiggle to the base but keeps the DC bias from leaking out.',
      'The base wiggles, the current follows, and the collector swings several times further.',
      'C2 passes the enlarged wiggle on and blocks the resting voltage.',
    ],
    analogy: 'Power steering. Your light touch on the wheel does not turn the tires. It opens a valve, and the engine\'s pump does the heavy work. The strength comes from the engine, but the direction comes from you.',
    tryText: 'Choose "No emitter resistor" and move β, which varies from one transistor to the next. The gain and resting voltage run all over the place. Now add Re and do the same.',
    deep: [
      { h: 'The problem with raw transistors', p: ['Two transistors from the same bag can have β of 120 and 300. Gain also changes with temperature. A circuit that depends on β may work on the bench and fail in a hot car.', 'Without Re the gain in this demo is near 180, but the output bends out of shape with an input of only a few millivolts, and a high-β part jams the output against ground.'] },
      { h: 'What Re does', p: ['Say the current tries to rise. The voltage across Re rises too and lifts the emitter. That leaves less voltage between base and emitter, which turns the transistor back down. The circuit corrects itself.', 'The price is gain. It falls to about Rc ÷ Re = 4.7 ÷ 1 = 4.7. But now it depends on two resistors you chose, not on the luck of the draw. Giving up gain for steadiness is the idea behind the next page.'] },
      { h: 'Getting some gain back', p: ['Put a large capacitor across Re. To DC it is invisible, so the bias stays steady. To the audio signal it is a short circuit, so the gain climbs again. In tube amps the capacitor across the cathode resistor does exactly this, and choosing its size shapes the bass.'] },
      { h: 'Clipping', p: ['The output cannot rise above the supply or fall much below the emitter. Push harder and the tops and bottoms are cut flat. In hi-fi that is distortion. In a guitar amp it is the sound.'] },
      { h: 'Finding a fault', table: { head: ['Collector voltage', 'Likely cause'], rows: [['Close to the supply', 'Transistor off: open transistor, or R1 open'], ['Close to the emitter voltage', 'Transistor jammed on: shorted, or R2 open'], ['About half the supply', 'The bias is fine. Look at the capacitors and the signal']] } },
    ],
    key: { formula: 'gain ≈ −Rc ÷ Re', note: 'The minus sign means upside down. With Re in place, the gain is set by resistors instead of by the transistor.' },
    where: ['The first stage behind a microphone or guitar pickup.', 'Pocket transistor radios.', 'The same circuit with a tube: the 12AX7 stage on the tube bench.'],
    check: [
      { lv: 'understand', q: 'Where does the extra power in the output come from?', opts: ['The input signal', 'The power supply', 'The capacitors'], a: 1, why: 'The transistor only steers. The energy comes from the supply.' },
      { lv: 'apply', q: 'Rc = 10 kΩ and Re = 2 kΩ. The gain is about…', opts: ['× 5, upside down', '× 20', '× 0.2'], a: 0, why: '10 ÷ 2 = 5, and this circuit inverts.' },
    ],
  }),
  page('feedback', 'Amplifying and comparing', 'Negative feedback', 'closed-loop gain', 'Give up some gain to get gain you can trust.', {
    what: [
      'Amplifying parts are unreliable. Their gain varies from piece to piece, with temperature and with age. In the 1920s that was ruining long-distance telephone calls, which passed through amplifier after amplifier, each adding its own distortion.',
      'In 1927 an engineer at Bell Labs, Harold Black, found the cure while riding the ferry across the Hudson River to work. He sketched it on a page of <i>The New York Times</i>.',
      'Take a small, exact fraction of the output, and subtract it from the input. If the output is too big, more is subtracted, and the output comes down. If it is too small, less is subtracted, and it goes up. This is <em>negative feedback</em>.',
      'You lose most of the gain. What remains depends almost entirely on the feedback parts, which can be two plain resistors.',
    ],
    steps: [
      'The input arrives. The circle subtracts the feedback from it, leaving a tiny difference, the <em>error</em>.',
      'The amplifier multiplies the error by its huge gain, A.',
      'Two resistors send back a fraction, B, of the output. For B = 1/10, one tenth goes back.',
      'The loop settles where one tenth of the output nearly equals the input. So the output is ten times the input, whether A is 50,000 or 500,000.',
    ],
    analogy: 'Driving at a steady 60. Your foot does not know the engine\'s horsepower or how steep the hill is. You look at the speedometer and correct. A different car or a headwind hardly matters, because you are steering by the result and not by the pedal.',
    tryText: 'Move the raw gain up and down. As long as it is much bigger than 1 ÷ B, the result hardly moves. Then bring it down near 1 ÷ B and watch the promise break.',
    deep: [
      { h: 'The formula, in plain steps', p: ['Output = A × (input − B × output). Rearranged: gain = A ÷ (1 + A × B). When A × B is much bigger than 1, the A on the top and bottom cancel, and the gain becomes 1 ÷ B.', 'Try it: A = 100,000 and B = 0.1 gives 9.999. Cut A in half and you get 9.998. Half the raw gain has gone, and the result changed by one part in ten thousand.'] },
      { h: 'What you gain by giving up gain', list: ['Steady gain, whatever the transistor or temperature.', 'Less distortion, because distortion is an error too and gets corrected.', 'A wider range of frequencies.', 'An output that holds its voltage better under load.'] },
      { h: 'When it goes wrong', p: ['Every amplifier has a small delay. At a high enough frequency the feedback arrives so late that it adds instead of subtracting. The loop then drives itself and squeals. Designers prevent this by making the gain fall away at high frequencies.', 'A microphone too close to its own loudspeaker is the same thing in the open air: positive feedback, and a howl.'] },
      { h: 'Three kinds of feedback', p: ['Keep this table in mind. It explains the rest of the track.'], pFirst: true, table: { head: ['Feedback that…', 'Result', 'Circuit'], rows: [['Pushes back', 'Steady', 'Amplifiers, regulators, thermostats'], ['Agrees with itself', 'Locks in place', 'Memory'], ['Keeps contradicting itself', 'Goes back and forth forever', 'Oscillators and flashers']] } },
      { h: 'In tube amps', p: ['Most hi-fi tube amps, and many guitar amps, run a wire from the speaker output back to an earlier stage. It tightens the sound. The "presence" knob on a guitar amp works by removing some of that feedback at high frequencies.'] },
    ],
    key: { formula: 'gain = A ÷ (1 + A × B) ≈ 1 ÷ B', note: 'As long as A is huge, only B matters. And B can be two resistors that hardly change at all.' },
    where: ['Nearly every amplifier made since the 1930s.', 'Voltage regulators, buck converters and chargers.', 'Cruise control, thermostats and your own body temperature.'],
    check: [
      { lv: 'apply', q: 'A is about 200,000 and B is 1/20. The gain with feedback is close to…', opts: ['200,000', '10,000', '20'], a: 2, why: '1 ÷ B = 20. The huge raw gain only makes that promise more exact.' },
      { lv: 'understand', q: 'The amplifier warms up and its raw gain falls by 30 %. With strong feedback, the final gain…', opts: ['Falls by 30 %', 'Hardly changes', 'Rises'], a: 1, why: 'The final gain is set by the feedback resistors, not by the raw gain.' },
    ],
  }),
  page('opamp', 'Amplifying and comparing', 'Op-amp circuits', 'gain', 'An amplifier chip that lets two resistors set the gain.', {
    what: [
      'The <em>operational amplifier</em>, or op-amp, is a chip built to be used with negative feedback. It has two inputs, marked + and −, and it amplifies the difference between them by an enormous amount, often 100,000 times or more.',
      'Used alone, that is far too much. A thousandth of a volt would slam the output to its limit. Add two resistors for feedback and it becomes a precise, well-behaved amplifier.',
      'The most famous op-amp is the 741, designed by Dave Fullagar at Fairchild and released in 1968. Modern ones are better in almost every way, but they use the same symbol and the same rules.',
    ],
    steps: [
      'The + input is tied to ground, at 0 V.',
      'Feedback through Rf makes the op-amp do whatever it takes to bring its − input to the same voltage. So the − input also sits at about 0 V, though it is not connected to ground. It is called a <em>virtual ground</em>.',
      'With 0.1 V at the input, the whole 0.1 V is across Rin, so 0.1 ÷ 10,000 = 10 µA flows in.',
      'None of it can enter the op-amp, so all 10 µA goes on through Rf.',
      '10 µA through 100 kΩ drops 1 V. The output must sit at −1 V. That is ten times the input, upside down.',
    ],
    analogy: 'A seesaw with its pivot off center. The pivot (the virtual ground) stays still. Push the short end down an inch and the long end rises ten. The ratio of the two arms, like the ratio of the two resistors, sets how much the motion grows.',
    tryText: 'Set the gain with Rin and Rf. Then raise the input until the output runs out of supply and the tops go flat. Compare the inverting and non-inverting versions.',
    deep: [
      { h: 'Two golden rules', list: ['No current flows into either input.', 'With negative feedback, the output does whatever it takes to make the two inputs equal.'], p: [] },
      { h: 'A family of circuits', table: { head: ['Circuit', 'Gain', 'Used for'], rows: [['Inverting', '−Rf ÷ Rin', 'Mixing and general gain'], ['Non-inverting', '1 + Rf ÷ Rin', 'Signals that must not be loaded'], ['Buffer (output wired to −)', '1', 'Letting a weak source drive a heavier load'], ['Summing', 'Each input has its own Rin', 'Audio mixers'], ['Difference', 'Set by matched resistors', 'Canceling hum picked up by a cable'], ['Integrator (capacitor for Rf)', 'Adds up over time', 'Filters, synthesizers']] } },
      { h: 'Why "operational"?', p: ['These amplifiers were first built to do mathematical operations: add, subtract, integrate. Before digital computers, analog computers solved equations with voltages. In the early 1950s the Philbrick K2-W put a complete op-amp in a plug-in module that held two 12AX7 tubes.'] },
      { h: 'Real limits', list: ['The output cannot reach the supply on older types. A 741 on ±9 V manages about ±7.5 V. "Rail-to-rail" types get much closer.', 'Gain falls with frequency. A 741 with a gain of 10 is good to about 100 kHz, and with a gain of 100 only to about 10 kHz.', 'The output has a top speed, the <em>slew rate</em>. For a 741 it is about half a volt per microsecond.', 'Most need a 0.1 µF capacitor close to each supply pin.'] },
      { h: 'Running from one battery', p: ['Many circuits show ±9 V supplies. With a single 9 V battery, make a 4.5 V point with a voltage divider and use it in place of ground. Nearly every guitar pedal does this.'] },
    ],
    key: { formula: 'inverting: gain = −Rf ÷ Rin', note: 'Non-inverting: gain = 1 + Rf ÷ Rin. In both cases two resistors decide, and the chip supplies the muscle.' },
    where: ['Guitar pedals, mixers and hi-fi preamps.', 'Scales, thermometers and medical monitors, where sensor signals are tiny.', 'Active filters and tone controls.'],
    check: [
      { lv: 'apply', q: 'Inverting amplifier, Rin = 10 kΩ, Rf = 220 kΩ. The gain is…', opts: ['−22', '+23', '−0.045'], a: 0, why: '−220 ÷ 10 = −22.' },
      { lv: 'remember', q: 'What is a virtual ground?', opts: ['A second ground wire', 'A point the op-amp holds at 0 V without a connection to ground', 'A broken connection'], a: 1, why: 'Feedback keeps the − input equal to the + input. If + is grounded, − sits at 0 V as well.' },
    ],
  }),
  page('comparator', 'Amplifying and comparing', 'Comparator', 'high or low', 'Answers one question: which input is bigger?', {
    what: [
      'Take the feedback away from an op-amp and its enormous gain runs free. The slightest difference between the inputs sends the output all the way up or all the way down. It becomes a <em>comparator</em>.',
      'Its output only answers one question: is this voltage higher than that one? Put a sensor on one input and a fixed voltage on the other, and you have a decision-maker. That is the heart of a thermostat.',
      'It is also the doorway from analog to digital. A smoothly varying voltage goes in. A plain yes or no comes out.',
    ],
    steps: [
      'The left divider contains a thermistor. Its voltage rises as the room cools and falls as it warms.',
      'The right divider is a fixed voltage, the <em>set point</em>. In practice it is a knob.',
      'When the room gets colder than the set point, the sensor voltage passes the fixed one. The output snaps high and the heater starts.',
      'When the room warms, the voltages cross again and the output snaps low.',
    ],
    analogy: 'It is a referee at a finish line, not a stopwatch. The referee does not say how much faster the winner was. They raise one flag or the other. And in a very close race with a shaky view, they may change their mind several times.',
    tryText: 'With no hysteresis, count how many times the heater switches in one evening. Then add 1 or 2 °F of hysteresis and look again.',
    deep: [
      { h: 'Chatter, and the cure', p: ['Real signals carry a little noise. As the temperature drifts past the set point, the noise carries it back and forth across the line, and the output flickers. A relay would clack like a typewriter and wear out.', 'The cure is <em>hysteresis</em>: two trip points instead of one. The heater comes on at 67 °F but does not go off until 69 °F. Noise smaller than the gap cannot cause a change of mind.'] },
      { h: 'How to add hysteresis', p: ['Run one large resistor from the output back to the + input. When the output goes high it pulls the + input up a little, so the input now has to fall further to flip it back. This is <em>positive</em> feedback: it reinforces the decision. The result is called a <em>Schmitt trigger</em>.'] },
      { h: 'Use the right chip', p: ['An op-amp can stand in for a comparator, but it is slow to come back from its limits. Purpose-made comparators are faster. Many, such as the LM393, can only pull their output down to ground. They need a <em>pull-up resistor</em>, perhaps 10 kΩ, to the supply. Forgetting it is the most common reason a comparator seems dead.'] },
      { h: 'Worked example', p: ['A 12 V battery should not fall below 11 V. Divide the battery voltage by 4 with 30 kΩ and 10 kΩ, so 11 V becomes 2.75 V. Compare that with a 2.75 V reference. When the divided voltage drops below it, the output flips and disconnects the load.'] },
    ],
    key: { formula: 'V<sub>+</sub> > V<sub>−</sub> → high, otherwise low', note: 'No feedback, or positive feedback, makes a decision. Negative feedback makes an amplifier.' },
    where: ['Thermostats, battery protectors and smoke alarms.', 'Inside the 555: two comparators watch the capacitor.', 'Inside every analog-to-digital converter.'],
    check: [
      { lv: 'apply', q: 'The + input is at 2.51 V and the − input at 2.50 V. The output is…', opts: ['About 0.01 V', 'High', 'Low'], a: 1, why: '+ is bigger, if only slightly, and the huge gain does the rest.' },
      { lv: 'understand', q: 'What problem does hysteresis solve?', opts: ['Slow heating', 'Rapid on-off chatter near the set point', 'High power use'], a: 1, why: 'With two trip points, small noise can no longer flip the output back and forth.' },
    ],
  }),

  // ---------------- Oscillators ----------------
  ...OSCILLATORS,

  // ---------------- Digital logic ----------------
  page('inverter', 'Digital logic', 'The inverter (NOT gate)', '0 or 1', 'Two switches that always give the opposite.', {
    what: [
      'Digital circuits use only two levels. A voltage near zero means <em>0</em>. A voltage near the supply means <em>1</em>. Anything in between is avoided. Because small errors do not matter, digital signals can be copied and passed along millions of times without wearing away.',
      'The simplest digital circuit is the <em>inverter</em>, or NOT gate. It gives the opposite of its input: 0 in, 1 out.',
      'In modern chips it is made of two MOSFETs stacked between the supply and ground. The top one is P type and turns on when its gate is <em>low</em>. The bottom one is N type and turns on when its gate is <em>high</em>. Their gates are joined, so one is always on when the other is off. This is <em>CMOS</em>, for complementary MOS.',
    ],
    steps: [
      'Input at 1 (5 V): the N type turns on and connects the output to ground. The P type is off. Output 0.',
      'Input at 0 (0 V): the N type is off. The P type turns on and connects the output to +5 V. Output 1.',
      'In both cases one of the two is off, so there is no path from + to ground.',
      'Current flows only during the change, when both are partly on for a moment and when the next gate has to be filled or emptied.',
    ],
    analogy: 'Two doors on a single latch: one leads to the roof, one to the basement. The latch opens exactly one of them. You are always connected to the top or to the bottom, never both, and never neither.',
    tryText: 'Use the 0 and 1 buttons first. Then drag the input slowly from 0 to 5 V and find the narrow zone where both transistors conduct and current is wasted.',
    deep: [
      { h: 'Why chips don\'t melt', p: ['A phone processor holds many billions of transistors. If each carried even a microamp all the time, that would be thousands of amps. CMOS avoids this because a gate that is sitting still uses almost nothing.', 'Heat comes from switching. Each time a wire changes from 0 to 1 it must be charged. Heat therefore rises with clock speed and with the <em>square</em> of the voltage. That is why chips moved from 5 V to about 1 V.'] },
      { h: 'It also cleans up signals', p: ['Look at the curve: it is nearly flat at both ends and steep in the middle. A weak 1 at 4 V in gives a clean 0 out. Every gate restores the signal, so errors do not add up. An analog signal copied a million times would be lost in noise.'] },
      { h: 'Never leave an input floating', p: ['An unconnected CMOS input drifts wherever stray charge takes it, often into the middle zone where both transistors conduct. The chip then runs warm and behaves strangely. Tie every unused input to + or ground.'] },
      { h: 'Before CMOS', p: ['Early computers used tubes, then single transistors with a resistor on top. Whenever the output was low, current ran through that resistor and turned to heat. The ENIAC of 1945 used about 18,000 tubes and drew around 150 kW.'] },
      { h: 'On your breadboard', p: ['The CD4069 and 74HC04 chips each hold six inverters. The CD4007 holds loose pairs of P and N MOSFETs, so you can build this very circuit by hand.'] },
    ],
    key: { formula: 'out = NOT in', note: 'One switch to +, one to ground, and never both at once. That is why a chip at rest uses almost no power.' },
    where: ['Inside every digital chip ever made with CMOS.', 'Cleaning up a slow or weak signal.', 'In a loop with itself: that makes oscillators and memory, as you will see shortly.'],
    check: [
      { lv: 'understand', q: 'The input is 0. Which transistor is on?', opts: ['The P type on top', 'The N type on the bottom', 'Both'], a: 0, why: 'A P type turns on with a low gate, and it connects the output to the supply: a 1.' },
      { lv: 'understand', q: 'When does a CMOS inverter use the most power?', opts: ['When it holds a 1', 'When it is changing', 'When it holds a 0'], a: 1, why: 'Holding still, one transistor is always off. Current flows during the change.' },
    ],
  }),
  page('gates', 'Digital logic', 'Logic gates and the universal NAND', '0 or 1', 'Small circuits that make decisions, all built from one kind.', {
    what: [
      'A <em>logic gate</em> takes one or two bits in and gives one bit out, by a fixed rule. An AND gate says 1 only when both inputs are 1. An OR gate says 1 when at least one is. An XOR gate says 1 when the two are <em>different</em>.',
      'Add an N on the front and you get the opposite. <em>NAND</em> means "not AND": its output is 0 only when both inputs are 1. In CMOS it takes four transistors, just two more than an inverter.',
      'NAND has a special property. It is <em>universal</em>. With enough NAND gates you can build every other gate, and so any digital circuit at all. The computer that guided Apollo to the Moon was built from a single kind of gate, a NOR, which is universal too.',
    ],
    steps: [
      'Read the symbol from left to right: inputs on the left, output on the right.',
      'A flat back with a round front is AND. A curved back with a pointed front is OR. A double curved back is XOR.',
      'A small circle at the output means "the opposite".',
      'A <em>truth table</em> lists the output for every possible input. For two inputs there are only four rows, so you can check a gate completely.',
    ],
    analogy: 'AND is a safe that needs two keys at the same time. OR is a room with two doors: either will get you in. XOR is the light on a staircase with a switch at each end: flip either one and the light changes.',
    tryText: 'Pick a gate, then press A and B. The drawing shows that gate built from nothing but NANDs. Follow the colors and check each row of the table.',
    deep: [
      { h: 'All of them at once', table: { head: ['A B', 'AND', 'OR', 'XOR', 'NAND', 'NOR'], rows: [['0 0', '0', '0', '0', '1', '1'], ['0 1', '0', '1', '1', '1', '0'], ['1 0', '0', '1', '1', '1', '0'], ['1 1', '1', '1', '0', '0', '0']] } },
      { h: 'Inside a CMOS NAND', p: ['Two N types sit in series at the bottom. Both must be on to pull the output down to 0. Two P types sit side by side at the top. Either one being on pulls the output up to 1. That is the NAND rule, made of switches.'] },
      { h: 'Why chip designers like NAND', p: ['AND in CMOS is really a NAND followed by an inverter, six transistors instead of four. So NAND is both smaller and faster. "Flash" storage in phones and memory cards is even called NAND flash, because its cells are strung in series the same way.'] },
      { h: 'Worked example: a seat-belt alarm', p: ['Sound the alarm if the key is on AND the belt is NOT fastened. That is one inverter and one AND gate. With NANDs only: NAND(belt, belt) gives "not fastened". NAND that with the key, then NAND the result with itself. Three gates, and one 74HC00 chip holds four.'] },
      { h: 'Two old families', p: ['The 7400 series began in the 1960s and its numbers are still in use: 7400 is four NANDs, 7408 four ANDs, 7432 four ORs, 7486 four XORs. Look for the 74HC versions today. The CD4000 series does the same jobs and runs from 3 to 15 V, so it is happy on a 9 V battery.'] },
    ],
    key: { formula: 'NAND = 0 only when both inputs are 1', note: 'From that one rule you can build NOT, AND, OR, XOR and everything else in a computer.' },
    where: ['Every processor, phone, washing machine and traffic light.', 'Safety interlocks: run only if the guard is closed AND the button is held.', 'Minecraft redstone and other games, where players build the same gates.'],
    check: [
      { lv: 'remember', q: 'A = 1 and B = 1. A NAND gate gives…', opts: ['0', '1', 'Neither'], a: 0, why: 'AND would give 1, and NAND is the opposite.' },
      { lv: 'apply', q: 'How do you make a NOT gate from one NAND?', opts: ['You can\'t', 'Join its two inputs together', 'Turn it around'], a: 1, why: 'With both inputs equal, 1 and 1 give 0, and 0 and 0 give 1. That is NOT.' },
    ],
  }),
  page('adder', 'Digital logic', 'Adders: how circuits do math', 'binary', 'Two gates can add 1 + 1. Chain them and you can add anything.', {
    what: [
      'Computers count in <em>binary</em>, using only 0 and 1. The columns are worth 1, 2, 4, 8 and so on, instead of 1, 10, 100. So 5 is 101: one four, no twos, one one.',
      'Adding one column has just four cases. 0 + 0 = 0. 0 + 1 = 1. 1 + 0 = 1. And 1 + 1 = 2, which in binary is 10: write 0 and carry 1.',
      'Look at the sum digit: it is 1 only when the inputs differ. That is an XOR gate. The carry is 1 only when both are 1. That is an AND gate. Two gates, and the circuit can add. It is called a <em>half adder</em>.',
    ],
    steps: [
      'A and B go to both gates at the same time.',
      'The XOR gate gives the digit you write down in this column.',
      'The AND gate gives the carry for the next column to the left.',
      'To add longer numbers, every column but the first must also accept a carry from its right. That needs a <em>full adder</em>: two half adders and an OR gate.',
      'Chain the full adders, carry to carry, and you can add numbers of any length.',
    ],
    analogy: 'It is the way you learned to add on paper. Work from the right, write down a digit, carry a one. The circuit has one clerk per column. Each does a tiny sum and passes the carry to the neighbor on the left.',
    tryText: 'Press the bits to set two numbers. Follow the carries from right to left. Try 7 + 1 and see a carry ripple through three columns. Then try 15 + 1.',
    deep: [
      { h: 'Worked example: 6 + 3', p: ['6 is 0110 and 3 is 0011. Ones: 0 + 1 = 1. Twos: 1 + 1 = 0, carry 1. Fours: 1 + 0 + carry 1 = 0, carry 1. Eights: 0 + 0 + carry 1 = 1. The result is 1001, which is 8 + 1 = 9.'] },
      { h: 'The full adder\'s table', table: { head: ['A, B, carry in', 'Sum', 'Carry out'], rows: [['None are 1', '0', '0'], ['One is 1', '1', '0'], ['Two are 1', '0', '1'], ['All three are 1', '1', '1']] } },
      { h: 'The carry takes time', p: ['Each column has to wait for the carry from its right. In a chain of 64, the last column waits for all the others. Real processors use extra gates to work out the carries ahead of time. This is called <em>carry look-ahead</em>.'] },
      { h: 'What about the other operations?', list: ['Subtract: flip every bit of the second number, add 1, then add. The adder does not know the difference.', 'Multiply: add shifted copies.', 'Compare: subtract, and see whether the answer went below zero.', 'So an adder and a few extra gates can do all of arithmetic. That block of a processor is the <em>arithmetic logic unit</em>, or ALU.'] },
      { h: 'Overflow', p: ['Four bits can count to 15. Add 15 + 1 and you get 0 with a carry left over. Real software has crashed from this. In 1996 the first Ariane 5 rocket was lost after a number would not fit in the 16 bits set aside for it.'] },
    ],
    key: { formula: 'sum = A XOR B &nbsp; carry = A AND B', note: 'Arithmetic is just logic. Once you can add, you can subtract, multiply and compare.' },
    where: ['The ALU of every processor.', 'Graphics chips, which hold thousands of adders working side by side.', 'The 74HC283: a complete 4-bit adder on one chip.'],
    check: [
      { lv: 'apply', q: '1 + 1 in a half adder gives…', opts: ['Sum 1, carry 0', 'Sum 0, carry 1', 'Sum 1, carry 1'], a: 1, why: 'In binary, 1 + 1 = 10: write 0 and carry 1.' },
      { lv: 'remember', q: 'What does a full adder have that a half adder lacks?', opts: ['A memory', 'An input for the carry from the right', 'A clock'], a: 1, why: 'Without a carry input it could only handle the rightmost column.' },
    ],
  }),

  // ---------------- Memory ----------------
  page('loops', 'Memory', 'Two inverters remember, three flash', null, 'One extra part turns a memory into a flasher.', {
    what: [
      'Gates forget. Change the inputs and the old answer is gone. To make a circuit remember, connect its output back to its own input.',
      'Take <em>two</em> inverters in a loop. A 1 goes in, becomes 0, becomes 1 again, and arrives back where it started. It agrees with itself, so nothing changes. Start with a 0 and that is stable too. The loop stays in whichever state you put it. That is one bit of memory.',
      'Now add <em>one more</em> inverter. A 1 becomes 0, then 1, then 0, and comes back as the opposite of what it was. So the first inverter flips, and the change chases itself around the ring forever. That is a <em>ring oscillator</em>.',
      'An even number of inverters agrees with itself and remembers. An odd number contradicts itself and oscillates. One part makes the difference between a computer\'s memory and a flashing light.',
    ],
    steps: [
      'Left: follow a 1 through both inverters. It returns as a 1. Settled.',
      'Right: follow a 1 through three. It returns as a 0.',
      'That 0 goes around and returns as a 1. And so on, without end.',
      'The speed depends on how long each inverter takes. A longer ring runs slower.',
    ],
    analogy: 'Two friends each say "I\'ll do the opposite of you." One stands and the other sits, and both are content forever. Add a third friend to the circle with the same rule, and there is no arrangement that suits everyone. Somebody is always getting up.',
    tryText: 'Choose 2 inverters and force in a 1, then a 0. It holds either one. Then choose 3 and watch the change chase itself around the ring. Predict what 4 and 5 will do before you press them.',
    deep: [
      { h: 'Feedback, for the third time', p: ['In the amplifier, feedback pushed back and kept things steady. In the memory loop, feedback agrees with itself and locks. In the ring, it contradicts itself with a delay and oscillates. You have now seen all three rows of the table on the feedback page at work.'] },
      { h: 'How fast does a ring run?', p: ['A change must go around twice to make one full cycle, once to flip and once to flip back. So frequency = 1 ÷ (2 × number of inverters × delay of each). Three inverters with 20 trillionths of a second each give about 8 billion cycles a second.', 'Chip makers put ring oscillators on their test chips for this reason: count the cycles and you know how fast the transistors are. Because the speed shifts with heat, they also make good thermometers.'] },
      { h: 'What about just one?', p: ['One inverter with its output wired to its input is an odd number, so in theory it oscillates. But a single one responds so smoothly that it usually settles halfway, near the middle of the supply. Rings use three or more.'] },
      { h: 'The balancing point', p: ['The two-inverter loop has a third state: both wires at exactly half voltage. It is like a pencil balanced on its tip. The slightest noise makes it fall to one side. If a memory cell is written at an unlucky moment, it can hover there briefly. Engineers call this <em>metastability</em>.'] },
      { h: 'It began with tubes', p: ['William Eccles and F. W. Jordan built the first two-state loop from two vacuum tubes, and applied for a patent in 1918. Each tube held the other off. Early electronic computers counted and remembered with circuits like it. Replace the direct wiring with capacitors and the same two tubes flash back and forth instead, which is a <em>multivibrator</em>.'] },
    ],
    key: { formula: 'even = remembers &nbsp; odd = oscillates', note: 'Go around the loop once. If the signal agrees with itself, it locks. If it contradicts itself, it never stops.' },
    where: ['Two-inverter loops: every bit of fast memory in a processor.', 'Ring oscillators: speed and temperature sensors inside chips, and the fast oscillator in many clock circuits.', 'The classic two-transistor LED flasher.'],
    check: [
      { lv: 'apply', q: 'A ring has seven inverters. It will…', opts: ['Remember a bit', 'Oscillate', 'Do nothing'], a: 1, why: 'Seven is odd, so the signal always comes back as its opposite.' },
      { lv: 'understand', q: 'What makes the two-inverter loop a memory?', opts: ['It has two stable states and stays in whichever one it is in', 'It stores charge in a capacitor', 'It has a clock'], a: 0, why: 'Each inverter holds the other in place, for as long as the power is on.' },
    ],
  }),
  page('sram', 'Memory', 'The memory cell (SRAM)', '1 bit', 'Two inverters and two doors: six transistors that hold one bit.', {
    what: [
      'The two-inverter loop remembers, but it has no way in or out. To make it useful we need to be able to read the bit, and to force in a new one.',
      'So add two more transistors that work like doors, one on each side. A wire called the <em>word line</em> opens both doors at once. The <em>bit lines</em> on either side then connect to the loop.',
      'Two inverters are four transistors, plus two doors makes six. This is the <em>6T SRAM cell</em>. Millions of them form the fast cache memory inside a processor.',
    ],
    steps: [
      'Holding: the word line is 0 and both doors are shut. The inverters keep each other in place.',
      'Writing: put the new value on one bit line and its opposite on the other. Raise the word line. The bit lines are driven harder than the small inverters, so they overpower the loop and it flips.',
      'Reading: let the bit lines float, then raise the word line. The cell pulls one of them down slightly, and a sensitive comparator sees which one.',
      'Lower the word line and the bit is safe again.',
    ],
    analogy: 'Two people lean against each other, back to back. They stay up as long as neither moves. To change which way they lean, you open the door and give both a firm push in the new direction. Then close the door and they hold the new pose.',
    tryText: 'Change the bit line with the doors closed and see that nothing happens. Then raise the word line. Finally, cut the power and bring it back.',
    deep: [
      { h: 'Kinds of memory', table: { head: ['Type', 'How it stores a bit', 'Speed', 'Without power'], rows: [['SRAM', 'A loop of two inverters, 6 transistors', 'Fastest', 'Forgets'], ['DRAM (main memory)', 'Charge on one tiny capacitor, 1 transistor', 'Fast', 'Forgets, and leaks even with power'], ['Flash (storage)', 'Charge trapped in insulation', 'Slower, wears out slowly', 'Remembers for years']] } },
      { h: 'Why not use SRAM for everything?', p: ['It takes six transistors per bit where DRAM takes one and a tiny capacitor, so it costs far more space. A processor has perhaps some tens of megabytes of SRAM beside gigabytes of DRAM. The catch with DRAM is that the capacitor leaks. Every bit must be read and rewritten many times a second, which is what "dynamic" means. SRAM needs no refresh, so it is "static".'] },
      { h: 'From one cell to a million', p: ['Cells are laid out in a grid. One word line opens a whole row, and the bit lines run down the columns. An <em>address</em> is simply a row number and a column number, and logic gates turn it into the right word line.'] },
      { h: 'Counting it up', p: ['One megabyte is about 8 million bits. At six transistors each, that is about 50 million transistors for one megabyte of cache.'] },
      { h: 'A tricky balance', p: ['The doors must be strong enough to overpower the inverters for a write, but not so strong that a read disturbs the bit. Designers set this by making each transistor a slightly different width.'] },
    ],
    key: { formula: '2 inverters + 2 doors = 6 transistors = 1 bit', note: 'The loop holds the bit. The doors let you read or replace it. It lasts only as long as the power.' },
    where: ['Cache memory in every processor.', 'The working memory of small microcontrollers. An Arduino Uno has 2 kilobytes.', 'Old game cartridges, where a coin cell kept an SRAM chip alive to save your progress.'],
    check: [
      { lv: 'understand', q: 'The word line is 0 and you change the bit line. The stored bit…', opts: ['Changes too', 'Stays the same', 'Is erased'], a: 1, why: 'The doors are closed, so the bit line is not connected to the cell.' },
      { lv: 'remember', q: 'You cut the power to an SRAM chip. Its contents…', opts: ['Are saved', 'Are lost', 'Fade over a few days'], a: 1, why: 'The loop only holds while the inverters have power.' },
    ],
  }),
  page('flipflop', 'Memory', 'Flip-flops', '1 bit per clock tick', 'A memory that only listens at the tick of a clock.', {
    what: [
      'In a chip with billions of transistors, signals arrive at slightly different times. If memory cells listened all the time, they would catch half-finished answers. So everything waits for a shared beat: the <em>clock</em>.',
      'A <em>D flip-flop</em> stores one bit, but it looks at its input only at the instant the clock rises. In between, D can change as much as it likes and the output, Q, does not move.',
      'Inside are two memory loops in a row, called <em>latches</em>. While the clock is low, the first is open and the second is shut. When the clock rises, they swap. The value moves through one step at a time and can never race straight through.',
    ],
    steps: [
      'Clock low: latch 1 is open and follows D. Latch 2 is shut and holds the old Q.',
      'Clock rises: latch 1 shuts and keeps whatever D was at that instant.',
      'At the same moment latch 2 opens and passes that value to Q.',
      'Clock falls: latch 2 shuts and keeps Q, while latch 1 opens and starts to follow D again.',
    ],
    analogy: 'A canal lock, or an airlock. There are two gates, and never both open at once. You step into the chamber, the door behind you closes, and only then does the one in front open. Nobody can run straight through.',
    tryText: 'Change D a few times without touching the clock. Then raise the clock and see Q copy D. Switch to "Divide by two" and count: how many clock ticks make one full cycle of Q?',
    deep: [
      { h: 'Divide by two', p: ['Most flip-flops also have an opposite output, called Q̄ ("Q bar"). Wire Q̄ back to D. Now at every tick the flip-flop is told to become the opposite of what it is, so it flips each time. Two ticks make one full cycle: half the speed.', 'That is the ÷2 stage in the quartz watch. Fifteen in a row turn 32,768 Hz into one pulse per second.'] },
      { h: 'The same chain is a counter', p: ['Read the outputs of a chain of ÷2 stages side by side and they count in binary: 000, 001, 010, 011, and so on. (With rising-edge parts, each stage is clocked from the Q̄ of the one before.) A counter and an adder are close cousins.'] },
      { h: 'What flip-flops build', table: { head: ['Circuit', 'Made from', 'Does'], rows: [['Register', '8, 32 or 64 side by side', 'Holds one number'], ['Shift register', 'A row, Q to the next D', 'Turns bits that arrive one at a time into a group, or the reverse'], ['Counter', '÷2 stages in a chain', 'Counts pulses'], ['State machine', 'A register plus logic gates', 'Steps through a sequence, like a traffic light']] } },
      { h: 'What limits clock speed', p: ['Between two ticks, a signal must leave one flip-flop, pass through all the gates in its path and settle at the next one. The slowest path in the chip sets the fastest clock. Overclocking means shortening the time between ticks and hoping the slowest path still makes it.'] },
      { h: 'Setup and hold', p: ['D must be steady for a short moment before the clock edge and just after it. If it changes right on the edge, the flip-flop can hover between 0 and 1: the metastable state from the two-inverter page. Signals from outside, such as a button, are passed through two flip-flops in a row to make that very unlikely.'] },
      { h: 'On your breadboard', p: ['The CD4013 has two D flip-flops and runs from a 9 V battery. The CD4017 is a ready-made counter with ten outputs. Together with a 555, it makes the classic chasing-lights project.'] },
    ],
    key: { formula: 'On the rising edge: Q copies D', note: 'At every other moment, Q holds. That is what lets billions of transistors move in step.' },
    where: ['The registers and pipelines of every processor.', 'Counters and frequency dividers in clocks and radios.', 'A push-on, push-off button: each press flips the stored bit.'],
    check: [
      { lv: 'apply', q: 'D changes from 0 to 1 while the clock sits high. Q…', opts: ['Changes at once', 'Holds until the next rising edge', 'Goes to half voltage'], a: 1, why: 'It only looks at D at the instant the clock rises.' },
      { lv: 'apply', q: 'A flip-flop with Q̄ wired back to D is given 1,000 Hz. Q runs at…', opts: ['500 Hz', '1,000 Hz', '2,000 Hz'], a: 0, why: 'It flips once per tick, and a full cycle needs two flips.' },
    ],
  }),

  // ---------------- Everything together ----------------
  page('adc', 'Everything together', 'Turning voltage into numbers (ADC)', 'bits', 'A guessing game: higher or lower?', {
    what: [
      'Your voice is a smoothly changing voltage. A processor only handles numbers. The bridge between them is an <em>analog-to-digital converter</em>, or ADC.',
      'A common type plays the guessing game children play with numbers. "Is it above the middle?" Then it splits what is left in half and asks again. Each answer gives one bit. After ten questions it has narrowed the voltage to one of 1,024 steps.',
      'It uses circuits you already know: a <em>comparator</em> to answer each question, and logic with flip-flops to remember the answers. A <em>DAC</em>, a digital-to-analog converter, turns each guess back into a voltage to compare with.',
    ],
    steps: [
      'Hold: a switch and a capacitor capture the voltage so that it stands still during the questions.',
      'The control logic guesses the middle of the range, and the DAC turns that guess into a voltage.',
      'The comparator says whether the signal is higher or lower.',
      'If it is higher, that bit is 1 and the guess stays. If it is lower, that bit is 0 and the guess is dropped.',
      'Repeat with half the step until every bit is known.',
    ],
    analogy: 'Weighing an apple on a balance with weights of 8, 4, 2 and 1 ounces. Try the 8: too heavy, take it off. Try the 4: not enough, leave it on. Add the 2, then the 1. When you are done, the weights left on the pan spell out the answer.',
    tryText: 'Set a voltage and follow the guesses closing in on it. Then add bits and see how much finer the answer becomes.',
    deep: [
      { h: 'Worked example: 3.3 V with 4 bits, 5 V range', table: { head: ['Guess', 'Signal at or above it?', 'Bit'], rows: [['2.5 V', 'Yes', '1'], ['3.75 V', 'No', '0'], ['3.125 V', 'Yes', '1'], ['3.4375 V', 'No', '0']] }, p: ['The result is 1010, which is 10. Each step is worth 5 ÷ 16 = 0.3125 V, so the ADC reports 10 × 0.3125 = 3.125 V. The error of 0.175 V is less than one step.'] },
      { h: 'How many bits?', table: { head: ['Bits', 'Steps', 'Used in'], rows: [['8', '256', 'Simple sensors, old video games'], ['10', '1,024', 'Arduino Uno: about 5 mV per step'], ['12', '4,096', 'Most modern microcontrollers'], ['16', '65,536', 'CD audio'], ['24', '16.7 million', 'Studio recording, precision scales']] } },
      { h: 'How often?', p: ['To capture a sound you must measure it more than twice per cycle of its highest note. People hear up to about 20,000 Hz, so CDs measure 44,100 times a second. Measure too slowly and high notes turn into false low ones, an effect called <em>aliasing</em>. It is why wagon wheels seem to spin backwards in films. A low-pass filter ahead of the ADC removes anything too high.'] },
      { h: 'And back again', p: ['A DAC goes the other way. A simple one is a ladder of resistors: a chain of voltage dividers with one switch per bit. Each bit adds its share to the output.'] },
      { h: 'Other kinds', list: ['Flash: one comparator for every step, all asking at once. Extremely fast, but 8 bits need 255 comparators.', 'Sigma-delta: one quick, rough comparison repeated millions of times and averaged. Slow and very precise. Phones use this kind for sound.'] },
    ],
    key: { formula: 'step = range ÷ 2<sup>bits</sup>', note: 'Every extra bit halves the step and costs just one more question.' },
    where: ['Microphone inputs, digital scales, thermometers and multimeters.', 'The analog pins of an Arduino.', 'Digital cameras, which convert millions of tiny voltages for every picture.'],
    check: [
      { lv: 'remember', q: 'How many questions does a 10-bit converter of this kind ask?', opts: ['10', '100', '1,024'], a: 0, why: 'One question per bit. Halving ten times is enough to sort out 1,024 steps.' },
      { lv: 'apply', q: 'A signal of 1 V, with a 5 V range. The first bit is…', opts: ['1', '0', 'Not possible to say'], a: 1, why: 'The first guess is 2.5 V. The signal is below it, so the bit is 0.' },
    ],
  }),
  page('device', 'Everything together', 'The whole phone', null, 'Every circuit you have met, working in one device.', {
    what: [
      'You can now look at the device in your hand and see through its case. It is not one incomprehensible circuit. It is a couple of dozen familiar ones, used over and over.',
      'The charger rectifies, smooths, chops and steps the voltage down. Buck converters make the voltage each chip needs. A crystal sets the beat.',
      'You speak. The microphone\'s tiny signal goes through an amplifier with feedback, then an ADC that turns it into numbers. Adders work on those numbers, and loops of two inverters hold them. At the far end it all runs backwards: numbers to voltage, voltage to amplifier, amplifier to loudspeaker.',
      'And all of it is made from a handful of parts. Resistors limit and divide. Capacitors and inductors store. Diodes steer. Transistors switch and amplify.',
    ],
    steps: [
      'Microphone to amplifier: thousandths of a volt become volts.',
      'Amplifier to ADC: the voltage becomes numbers, tens of thousands of times a second.',
      'Logic and memory: adders, gates, flip-flops and SRAM process and store them.',
      'DAC to amplifier to speaker: numbers become voltage, and voltage becomes sound.',
      'Beneath it all, rectifiers, buck converters and a crystal supply power and time.',
    ],
    analogy: 'English has only 26 letters, but they make every book ever written. Electronics has a few parts and a couple of dozen circuits. Reading a schematic means recognizing the words, not staring at the letters.',
    tryText: 'Nine jobs inside a phone need doing. Choose the circuit for each one.',
    deep: [
      { h: 'How to read any schematic', list: ['Find the power supply first. Trace where each voltage comes from and what it feeds.', 'Find the input and the output, and follow the signal between them.', 'Cover everything except one block. Ask what it is: a divider? a switch? an amplifier?', 'Look for wires that go backwards, from an output to an earlier input. That is feedback, and it tells you whether the block is steady, remembers or oscillates.', 'Ignore small capacitors from the supply to ground on the first reading. They are there to keep things quiet.'] },
      { h: 'The same list, in a tube radio', table: { head: ['Job', 'In a phone', 'In a 1950s radio'], rows: [['AC to DC', 'Silicon bridge', 'Rectifier tube or selenium stack'], ['Smoothing', 'Small high-speed capacitors', 'Large electrolytics and a choke'], ['Amplifying', 'Millions of MOSFETs', 'Three or four tubes'], ['Keeping a frequency', 'Quartz crystal', 'A coil and a tuning capacitor'], ['Pulling out the sound', 'Software', 'One diode'], ['Driving the speaker', 'Class D amplifier', 'Output tube and transformer']] } },
      { h: 'How small it has become', p: ['The 555 has about 25 transistors. Apple gave a figure of 19 billion for the A17 Pro, its 2023 phone processor. Nearly every one of them is a switch, and most sit in the arrangements you have just studied.'] },
      { h: 'Where to go next', p: ['The best way to make this stick is to build something. The next step is a 555 blinker on the breadboard: a voltage divider, two comparators, a flip-flop, a transistor switch, an RC timer and an LED with its current limiter. You know every piece of it now.'] },
    ],
    key: { formula: 'Few parts → a couple of dozen circuits → everything', note: 'When a schematic looks overwhelming, look for one block you recognize and start there.' },
    where: ['Everything with a battery or a plug.'],
    check: [
      { lv: 'analyze', q: 'A wire runs from a circuit\'s output back to its input and the signal comes back upside down, instantly. The circuit is most likely…', opts: ['An amplifier kept steady by negative feedback', 'A memory', 'A rectifier'], a: 0, why: 'Feedback that pushes back steadies. Feedback that agrees remembers. Feedback that contradicts after a delay oscillates.' },
      { lv: 'remember', q: 'You open an unfamiliar schematic. What do you look for first?', opts: ['The biggest chip', 'The power supply', 'The LEDs'], a: 1, why: 'Nothing works without power, and tracing it shows you how the blocks are divided.' },
    ],
  }),
];
