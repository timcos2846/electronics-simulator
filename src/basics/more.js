// "Go deeper" sections for each basics page, shown after "What it is".
// Each section: { h, p: [paragraphs], list: [items], table: { head, rows } }.
// Aim: assume no prior knowledge, define every new word, show one worked example.

import { REAL_MORE } from './real-content.js';

export const MORE = {
  voltage: [
    { h: 'Words to know', table: { head: ['Word', 'Meaning'], rows: [
      ['Ground (GND, 0 V)', 'The reference point every other voltage is measured from. Usually the battery\'s − terminal.'],
      ['Rail, supply', 'A wire or strip that carries the supply voltage to everything, like the + and − rows on a breadboard.'],
      ['Voltage drop', 'The voltage measured across one part while current flows through it.'],
      ['Potential', 'The voltage at one point, measured from ground. "The plate sits at 180 V."'],
    ] } },
    { h: 'Where the voltage comes from', p: [
      'Inside a battery a chemical reaction pushes electrons toward the − terminal and away from the + terminal. Each chemistry gives its own voltage per cell: alkaline 1.5 V, rechargeable NiMH 1.2 V, lithium-ion 3.7 V. A 9 V battery is six small 1.5 V cells stacked inside one case.',
      'A battery\'s size does not set its voltage. AA, C and D alkaline cells are all 1.5 V. A bigger cell holds more energy, so it lasts longer.',
    ] },
    { h: 'Voltage drops add up', p: [
      'Go around any loop and the drops across the parts add up to the supply. In the LED lesson, 9 V from the battery splits into about 7 V across the resistor and 2 V across the LED: 7 + 2 = 9. This is Kirchhoff\'s voltage law, and it is the main tool for fault finding. If the drops don\'t add up, something is wrong.',
    ] },
    { h: 'How to measure it', list: [
      'Set the meter to DC volts (V with a straight line, or V⎓).',
      'Black probe on ground (−). Red probe on the point you want.',
      'The meter goes across the part, in parallel. You never have to break the circuit to measure voltage.',
      'A negative reading just means the probes are the other way around.',
    ] },
    { h: 'Common mix-ups', list: [
      '"Voltage flows through the circuit." No: current flows. Voltage is the push, measured across something.',
      '"High voltage always means danger." High voltage plus enough available current is the danger. Static shocks are thousands of volts with almost no current. A tube amp\'s B+ has both voltage and current, so it is truly dangerous.',
    ] },
  ],

  current: [
    { h: 'What decides the current?', p: [
      'The battery offers a voltage. The circuit connected to it decides how much current flows. The same 9 V battery can supply 1 mA to an LED circuit or 1 A to a motor. Ohm\'s law (next page) tells you exactly how much.',
      'A battery\'s capacity is in milliamp-hours (mAh). A 500 mAh battery supplying 10 mA lasts about 500 ÷ 10 = 50 hours.',
    ] },
    { h: 'Measuring current', list: [
      'The meter must become part of the loop (in series), so the current flows through it. Break the circuit and put the meter in the gap.',
      'Move the red lead to the meter\'s mA or A jack, and set the dial to A or mA.',
      'Never put a meter set to amps straight across a battery or a part. It acts as a short circuit and blows the meter\'s fuse, or worse.',
    ] },
    { h: 'Short circuits', p: [
      'A wire joining + straight to − with nothing in between has almost no resistance, so a huge current flows. Wires get hot, batteries get hot, and lithium cells can catch fire. Every circuit needs something in the loop to limit current.',
    ] },
    { h: 'Conventional current vs electron flow', table: { head: ['', 'Direction', 'Used by'], rows: [
      ['Conventional current', '+ to −', 'Schematics, formulas, arrows on symbols, this app'],
      ['Electron flow', '− to +', 'What electrons physically do. Some older US military and trade-school books use it'],
    ] }, p: ['Both give the same answers. Just pick one and stay with it.'] },
  ],

  ohm: [
    { h: 'Three worked examples', table: { head: ['Question', 'Working', 'Answer'], rows: [
      ['12 V across 2.2 kΩ. Current?', 'I = E ÷ R = 12 ÷ 2200', '0.0055 A = 5.5 mA'],
      ['LED needs 7 V dropped at 10 mA. Resistor?', 'R = E ÷ I = 7 ÷ 0.010', '700 Ω → 680 Ω is the nearest'],
      ['20 mA through 470 Ω. Voltage across it?', 'E = I × R = 0.020 × 470', '9.4 V'],
    ] } },
    { h: 'Unit prefixes', table: { head: ['Prefix', 'Means', 'Example'], rows: [
      ['M (mega)', '× 1,000,000', '1 MΩ grid resistor = 1,000,000 Ω'],
      ['k (kilo)', '× 1,000', '4.7 kΩ = 4,700 Ω'],
      ['m (milli)', '÷ 1,000', '20 mA = 0.020 A'],
      ['µ (micro)', '÷ 1,000,000', '100 µA = 0.0001 A'],
    ] }, p: ['A handy shortcut: milliamps × kilohms gives volts directly. 10 mA × 1 kΩ = 10 V.'] },
    { h: 'Where Ohm\'s law stops working', p: [
      'Resistors follow Ohm\'s law: double the voltage and the current doubles. LEDs, diodes, transistors and tubes do not. Their current changes on a curve, so for them we use graphs or datasheets. You will see those curves on the diode and tube pages. Ohm\'s law still works perfectly for the resistors around them.',
    ] },
  ],

  power: [
    { h: 'Power vs energy', p: [
      'Power is a rate: how fast energy is used. Energy is the total amount: power × time. A 100 W lamp left on for 10 hours uses 1,000 watt-hours, which is 1 kilowatt-hour (kWh). Your electric bill charges per kWh.',
    ] },
    { h: 'Worked example', p: [
      'The LED lesson\'s 680 Ω resistor carries 10 mA. P = I² × R = 0.010 × 0.010 × 680 = 0.068 W. That is well under ¼ W (0.25 W), so a standard resistor runs cool.',
      'In a tube amp, a 12AX7 with 1 mA at 200 V on its plate dissipates 0.2 W. An EL34 output tube can dissipate 25 W, which is why output tubes run hot enough to burn you.',
    ] },
    { h: 'Getting rid of heat', list: [
      'Pick a bigger wattage rating. Physically bigger resistors shed heat better.',
      'Heatsinks: metal fins bolted to transistors, MOSFETs and regulators.',
      'Airflow: tube amps have vents, and the tubes stand clear of other parts.',
      'Derating: parts are rated at room temperature. In a hot box, give them extra margin.',
    ] },
  ],

  acdc: [
    { h: 'Words to know', table: { head: ['Word', 'Meaning'], rows: [
      ['Cycle', 'One complete swing: up to the positive peak, down through zero to the negative peak, and back to zero.'],
      ['Frequency (Hz)', 'Cycles per second. 60 Hz means 60 complete cycles every second.'],
      ['Period', 'The time for one cycle: 1 ÷ frequency. At 60 Hz that is 1 ÷ 60 = 16.7 ms.'],
      ['Peak', 'The highest voltage the wave reaches, measured from zero.'],
      ['Peak-to-peak', 'From the top of the wave to the bottom: twice the peak.'],
      ['RMS', 'Root mean square: the "equivalent DC" value. Explained below.'],
      ['Polarity', 'Which side is + and which is −. DC has a fixed polarity. AC keeps swapping.'],
    ] } },
    { h: 'DC: one direction, steady', p: [
      'Draw DC voltage against time and you get a flat line. The + and − terminals never swap, so polarity matters: put an electrolytic capacitor, an LED or a chip backwards on DC and it will not work, or it will be damaged.',
      'DC comes from batteries, solar panels, USB ports, and the power supplies inside equipment.',
    ] },
    { h: 'AC: back and forth', p: [
      'Power stations make AC with a generator: a magnet spinning inside coils of wire. As the magnet turns, the voltage it makes rises, falls, reverses and comes back, tracing a smooth curve called a <em>sine wave</em>. One turn of the magnet is one cycle.',
      'In a home outlet the wire called <em>hot</em> swings up and down around the <em>neutral</em> wire, which stays near ground. The third, round pin is a safety <em>ground</em>.',
    ] },
    { h: 'Frequency in everyday life', table: { head: ['Thing', 'Frequency'], rows: [
      ['Wall power (from an outlet)', '60 Hz (North America), 50 Hz (most other places)'],
      ['Guitar low E string', 'about 82 Hz'],
      ['The A that orchestras tune to', '440 Hz'],
      ['Range of human hearing', 'about 20 Hz to 20,000 Hz (20 kHz)'],
      ['AM radio', 'about 0.5 to 1.7 MHz (million Hz)'],
      ['FM radio', 'about 88 to 108 MHz'],
      ['Wi-Fi', '2.4 and 5 GHz (billion Hz)'],
    ] }, p: ['An audio signal is AC too: the guitar signal in the tube bench lessons swings back and forth hundreds of times a second.'] },
    { h: 'Why AC needs a special average: RMS', pFirst: true, p: [
      'AC voltage never holds still, so which number goes on the label? The plain average is no use: over one cycle the positive half and the negative half cancel, so the average of a sine wave is zero. But an AC heater obviously gets hot, so zero cannot be the right answer.',
      'What we really want to know is how much work the AC does. A resistor heats up the same whichever way current flows through it, so the question becomes: <b>what steady DC voltage would heat the same resistor just as much?</b> That DC voltage is the RMS value.',
      'The name is the recipe: take the voltage at every moment and <b>square</b> it (which makes every value positive, just as heating does), take the <b>mean</b> (average) of those squares over a cycle, then take the square <b>root</b> to get back to volts. Root, mean, square, worked backwards.',
      'For a sine wave the answer always comes out as peak × 0.707 (that is, peak ÷ √2). So the other way around, peak = RMS × 1.414.',
    ], table: { head: ['Supply', 'RMS (the label)', 'Peak', 'Peak-to-peak'], rows: [
      ['North American outlet', '120 V', '170 V', '339 V'],
      ['European / UK / Australian outlet', '230 V', '325 V', '650 V'],
      ['Tube amp heater winding', '6.3 V', '8.9 V', '17.8 V'],
      ['A 300 V tube-amp B+ winding', '300 V', '424 V', '849 V'],
    ] } },
    { h: 'Why the difference matters', list: [
      'A 120 V AC lamp and a 120 V DC lamp glow equally bright. That is the whole point of RMS.',
      'Parts must survive the <b>peak</b>, not the RMS. Rectify 120 V AC and the filter capacitor charges to about 170 V, so it needs a 200 V or higher rating.',
      'A tube amp\'s 300 V AC winding can charge the filter capacitors to about 420 V of DC with no load. That is why the B+ is higher than the transformer\'s label.',
      'Multimeters on AC range show RMS. Cheap ones assume a sine wave. "True RMS" meters also read odd shapes, like square waves or a guitar signal, correctly.',
    ] },
    { h: 'Advantages of DC', list: [
      'Steady: chips, transistors and tubes all need a steady supply to work properly.',
      'Can be stored: batteries only store and deliver DC.',
      'Simple: no frequency to worry about, and polarity tells you exactly which way current flows.',
      'Comes straight from solar panels and batteries, so portable gear runs on it.',
      'Very-high-voltage DC lines are now used for some very long and undersea power links, where they lose less than AC.',
    ] },
    { h: 'Advantages of AC', list: [
      'A transformer can change its voltage up or down easily and efficiently. DC cannot pass through a transformer.',
      'That makes long-distance power practical. Lost power in a wire is I² × R, so sending the same power at very high voltage and low current wastes far less. Power lines run at tens or hundreds of thousands of volts, and a transformer near your house steps it down to 120 or 230 V.',
      'Generators produce it naturally.',
      'Easier to switch off safely: the voltage passes through zero 120 times a second, so switches and breakers spark less than on DC.',
      'Many motors (fans, fridges) run directly from it.',
      'History: in the 1880s Edison pushed DC and Westinghouse and Tesla pushed AC: the "war of the currents". AC won the power grid, mainly because of the transformer.',
    ] },
    { h: 'Changing one into the other', table: { head: ['Direction', 'How', 'Where you see it'], rows: [
      ['AC → DC', 'Transformer, then rectifier (diodes or a rectifier tube), then filter capacitors to smooth it, often a regulator to hold it exact', 'Phone chargers, wall adapters, every tube amp\'s power supply'],
      ['DC → AC', 'An inverter switches the DC back and forth with transistors', 'Car inverters, solar systems, UPS backup units'],
    ] } },
    { h: 'Safety', p: [
      'Both can kill. Wall-outlet AC at 60 Hz is especially good at making muscles clamp, so a person can be unable to let go. A tube amp has both: AC from the wall and transformer, and high-voltage DC on the B+ and filter capacitors that stays after unplugging.',
    ] },
  ],

  series: [
    { h: 'Voltage divider worked example', p: [
      '9 V across R1 = 10 kΩ and R2 = 5 kΩ in series. Total R = 15 kΩ, so I = 9 ÷ 15,000 = 0.6 mA. The voltage across R2 = 0.6 mA × 5 kΩ = 3 V. With the formula: 9 × 5 ÷ (10 + 5) = 3 V. Same answer.',
    ] },
    { h: 'The two rules (Kirchhoff\'s laws, in plain words)', list: [
      'Around any loop, the voltage drops add up to the supply.',
      'At any junction, the current flowing in equals the current flowing out. Nothing piles up and nothing disappears.',
    ] },
    { h: 'More than two', list: [
      'Series: just keep adding. 100 + 220 + 470 = 790 Ω.',
      'Parallel: 1 ÷ R<sub>total</sub> = 1 ÷ R<sub>1</sub> + 1 ÷ R<sub>2</sub> + 1 ÷ R<sub>3</sub> … The total is always smaller than the smallest one.',
      'Batteries in series add voltage. Identical batteries in parallel keep the same voltage but last longer.',
    ] },
    { h: 'Spotting them on a breadboard', p: [
      'Holes in the same five-hole strip are joined. Two parts sharing one strip, and only that strip, at one end each, are in series. Two parts whose two legs share the same two strips are in parallel.',
    ] },
  ],

  resistor: [
    { h: 'Five-band resistors', p: [
      'Precision resistors (1 % or better) use three digit bands, then a multiplier, then tolerance. Brown, black, black, brown, brown = 1, 0, 0, × 10, ±1 % = 1,000 Ω.',
    ] },
    { h: 'Why 470 and not 500?', p: [
      'Resistors come in standard series of values. The common E12 series is 10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, then times 10. The steps are spaced so that, with ±10 % tolerance, every possible value is covered by one of them. Calculate a value, then pick the nearest standard one.',
    ] },
    { h: 'Potentiometers', p: [
      'A pot has three legs. The outer two are the ends of a resistor track. The middle one is the <em>wiper</em>, which slides along it. Used with all three legs it is an adjustable voltage divider, like a volume control. A "linear" (B) pot changes evenly. An "audio" or "log" (A) pot changes slowly at first, which matches how our ears hear loudness.',
    ] },
    { h: 'Testing and failure', list: [
      'Measure a resistor out of circuit, or with one leg lifted. In circuit, other parts in parallel make it read low.',
      'Overheated resistors usually fail open (no connection), often with a burnt-looking band.',
      'Old carbon-composition resistors drift upward, sometimes 20 % or more, which is why restorers check every one.',
    ] },
  ],

  capacitor: [
    { h: 'What happens inside', p: [
      'Connect a battery and electrons pile onto one plate while the same number leave the other. No electrons cross the insulator. Current flows in the wires only while the charge is building up, then stops. That is why a capacitor "blocks DC". A changing voltage keeps the charge moving back and forth, so AC seems to pass through.',
    ] },
    { h: 'Types you will meet', table: { head: ['Type', 'Values', 'Notes'], rows: [
      ['Ceramic disc', 'pF to 0.1 µF', 'Small, cheap, not polarized. Used for decoupling and high frequencies.'],
      ['Film (polyester, polypropylene)', '1 nF to a few µF', 'Stable, not polarized. Tone and coupling caps in amps, like the "orange drop".'],
      ['Electrolytic', '1 µF to 10,000 µF+', 'Big values, polarized, dry out with age. Power supply filters.'],
      ['Tantalum', '0.1 to 100 µF', 'Small and polarized. Fails short if reversed or overvolted.'],
    ] } },
    { h: 'Reading the code and the units', p: [
      'Small capacitors use a three-digit code in picofarads: two digits then the number of zeros. 104 = 10 followed by 4 zeros = 100,000 pF = 100 nF = 0.1 µF. 473 = 47,000 pF = 47 nF.',
      '1 µF = 1,000 nF = 1,000,000 pF.',
      'Always check the <em>voltage rating</em> too. It must be above the highest (peak) voltage the capacitor will see, with margin.',
    ] },
    { h: 'Capacitors and frequency', p: [
      'A capacitor lets high frequencies through more easily than low ones. Its opposition to AC (reactance) is X<sub>C</sub> = 1 ÷ (2π × f × C). This is how tone controls work, and why a small coupling capacitor between guitar amp stages trims the bass.',
      'Combining is the opposite of resistors: in parallel capacitances add, and in series the total is smaller.',
    ] },
    { h: 'Discharging safely', p: [
      'Discharge through a resistor (for a tube amp, something like 10 kΩ rated 5 W on insulated clip leads). Never short the terminals with a screwdriver: the spark can weld metal, damage the capacitor and throw molten bits. Then measure to confirm 0 V.',
    ] },
  ],

  inductor: [
    { h: 'The four jobs of an inductor', table: { head: ['Job', 'What the inductor does', 'Where you find it'], rows: [
      ['Smooth', 'Lets steady DC through and holds back the ripple riding on it', 'Filter choke in a tube amp or radio power supply'],
      ['Store and release', 'Takes in energy while a switch is on, hands it back while the switch is off', 'Phone chargers, computers, LED drivers, electric cars'],
      ['Select', 'Teams up with a capacitor to favor one frequency', 'Radio tuning, IF transformers, speaker crossovers'],
      ['Kick', 'Makes a high voltage when its current is cut off suddenly', 'Car ignition coil, boost converters'],
    ] }, p: [
      'Magnetism is the other big use of a coil. Relays, motors, speakers and transformers all work because current through a coil makes a magnetic field.',
    ] },
    { h: 'Job 1: smoothing, and why a resistor won\'t do', p: [
      'After the rectifier, a tube amp\'s B+ is DC with a 120 Hz ripple on top. You hear that ripple as hum. We want to stop the ripple but let the DC through.', 'A 10 H choke opposes 120 Hz ripple with about 7,500 Ω (2π × 120 × 10). To steady DC it is only wire, perhaps 200 Ω. If the amp draws 50 mA, the choke loses just 0.05 × 200 = 10 V.', 'A 7,500 Ω resistor would fight the ripple about as hard, but it would fight the DC too: 0.05 × 7,500 = 375 V lost, and almost 19 W of heat. There would be little B+ left for the tubes.',
    ] },
    { h: 'Job 2: changing DC voltage without wasting it', p: [
      'Say you need 5 V at 1 A from a 12 V supply. Dropping the extra 7 V in a resistor or a simple regulator wastes 7 W as heat, more than the 5 W you use.', 'A <em>switching</em> converter flips a transistor on and off many thousands of times a second. While it is on, current builds in the inductor and energy goes into its magnetic field. While it is off, the field keeps the current flowing to the load. A capacitor smooths what is left. Typically about 90 % of the power gets through, which is why modern chargers are small and stay fairly cool.',
    ] },
    { h: 'Job 3: picking one radio station', p: [
      'The antenna picks up every station at once. A coil and a capacitor wired together respond strongly at one frequency and weakly at the rest.', 'With a 240 µH coil, a tuning capacitor set to 365 pF picks out about 540 kHz, the bottom of the AM band. Turn the knob until it is about 41 pF and you reach 1600 kHz, near the top. Turning the dial on an old radio is changing that capacitor while the coil stays the same.', 'Speakers use the same idea more simply. A 1 mH coil in series with an 8 Ω woofer holds back notes above roughly 1.3 kHz. A capacitor in series with the tweeter does the opposite and keeps the lows out.',
    ] },
    { h: 'Job 4: the kick', p: [
      'Cut off an inductor\'s current and it makes whatever voltage it takes to keep that current going. You saw this spike in the demo above.', 'A car ignition coil uses it on purpose. Current from the 12 V battery builds up in one winding, then is cut off suddenly. The collapsing field makes tens of thousands of volts in a second winding with many more turns, and a spark jumps at the plug. In a relay circuit the same kick is unwanted, so a flyback diode soaks it up.',
    ] },
    { h: 'Why you see fewer inductors than capacitors', p: [
      'Good inductors are bulky, heavy and cost more, because they need a lot of copper wire and often an iron or ferrite core. They are also hard to build inside a chip. Too much current <em>saturates</em> the core: it can\'t hold any more magnetism, and the coil stops acting like much of an inductor.', 'So designers use resistors and capacitors where those will do, and save inductors for the jobs above, where nothing else works as well.',
    ] },
    { h: 'Why it fights change', p: [
      'Current through a coil builds a magnetic field. When the current changes, the field changes, and a changing magnetic field makes a voltage in the same coil that pushes against the change. So the current cannot jump; it has to ramp. This "push back" is called back-EMF.',
    ] },
    { h: 'Inductors and frequency', p: [
      'An inductor is the mirror of a capacitor: it passes DC and low frequencies easily, and holds back high frequencies. Its reactance is X<sub>L</sub> = 2π × f × L. An inductor and capacitor together resonate at one frequency, f = 1 ÷ (2π√(LC)). That is how the tuning knob on an AM radio picks one station.',
    ] },
    { h: 'You already own some inductors', list: [
      'Guitar pickups are coils of very fine wire around magnets. The vibrating steel strings change the magnetic field and make a voltage in the coil.',
      'Speaker voice coils, relay coils and motor windings.',
      'The filter choke and both transformers in a tube amp.',
    ] },
    { h: 'Common mix-up', p: ['"An inductor blocks DC." No: that is a capacitor. An inductor is just wire, so steady DC goes straight through. It only fights changes.'] },
  ],

  transformer: [
    { h: 'How it works, step by step', list: [
      'AC flows in the primary coil.',
      'That current makes a magnetic field in the iron core, which rises, falls and reverses with the AC.',
      'The changing field passes through the secondary coil and makes a voltage in every turn of it.',
      'More turns on the secondary means more voltage out, and fewer means less.',
    ] },
    { h: 'Power in, power out', p: [
      'An ideal transformer cannot create power. Step 120 V at 1 A down to 12 V and you could draw up to 10 A from the secondary: 120 W in, 120 W out. Real transformers lose a bit as heat, typically 5 to 15 %. Transformers are rated in VA (volt-amps), roughly the watts they can handle.',
    ] },
    { h: 'Output transformers and impedance', p: [
      'Tubes like high voltage and low current. Speakers like low voltage and high current. An output transformer matches them. It changes impedance by the <em>square</em> of the turns ratio: a 25 : 1 ratio makes an 8 Ω speaker look like 25² × 8 = 5,000 Ω to the tube.',
    ] },
    { h: 'Good to know', list: [
      'Never put DC on a transformer primary: with no changing field it is just a coil of wire, draws huge current and overheats.',
      'A center-tapped winding has a connection in the middle, giving two equal halves, often used for full-wave rectifiers.',
      'Transformers radiate a 60 Hz (or 50 Hz) magnetic field. Amp builders mount power and output transformers at right angles to keep hum out of the audio.',
    ] },
  ],

  diode: [
    { h: 'How the junction works', p: [
      'Silicon is treated so one side (N type) has spare electrons and the other (P type) has gaps for electrons, called holes. Push + on the P side (the anode) and the electrons and holes are driven together at the junction, so current flows. Reverse it and they are pulled apart, leaving an empty insulating zone, so almost nothing flows.',
    ] },
    { h: 'Ratings to check', table: { head: ['Part', 'Max current', 'Max reverse voltage (PIV)', 'Use'], rows: [
      ['1N4148', '0.2 A', '100 V', 'Small signals, logic, protection'],
      ['1N4001', '1 A', '50 V', 'Low-voltage power'],
      ['1N4007', '1 A', '1000 V', 'Wall-powered and tube amp power supplies'],
      ['1N5817 (Schottky)', '1 A', '20 V', 'Low 0.3 V drop: battery protection'],
    ] } },
    { h: 'Rectifiers', list: [
      'Half-wave: one diode passes only the positive half of the AC. Simple but lumpy.',
      'Full-wave: two diodes and a center-tapped transformer use both halves.',
      'Bridge: four diodes in a square use both halves with any transformer. The most common.',
      'After rectifying, a big filter capacitor fills in the gaps. What remains is a small wobble called <em>ripple</em>, heard as hum if it is too big.',
    ] },
    { h: 'Testing a diode', p: ['Set the meter to the diode symbol. Red on anode, black on cathode: about 0.5 to 0.7 V. Swapped: OL (open). Low both ways means shorted. OL both ways means open.'] },
  ],

  led: [
    { h: 'Why the resistor is not optional', p: [
      'Below its forward voltage an LED passes almost nothing. Just above it, the current shoots up steeply: a few tenths of a volt more can mean ten times the current. And as an LED warms up its forward voltage drops, so it draws even more. The resistor turns that knife-edge into a gentle, predictable slope set by Ohm\'s law.',
    ] },
    { h: 'More than one LED', list: [
      'In parallel: give each LED its own resistor. Sharing one resistor lets the LED with the lowest forward voltage hog the current.',
      'In series: add their forward voltages. Three red LEDs (3 × 2 V = 6 V) on 9 V leave 3 V for the resistor: 3 ÷ 0.010 = 300 Ω, use 330 Ω.',
    ] },
    { h: 'Good to know', list: [
      'LEDs can only take about 5 V in reverse before they are damaged.',
      'Brightness follows current, not voltage. To dim one, lower the current or switch it on and off very fast (PWM).',
      'A meter on diode mode will usually make an LED glow faintly, which is a handy test.',
      'High-power LEDs (1 W and up) need heatsinks and constant-current drivers.',
    ] },
  ],

  bjt: [
    { h: 'NPN and PNP', p: [
      'In an NPN transistor current flows into the collector and out of the emitter, and the arrow on the emitter points out ("Not Pointing iN"). It is usually placed between the load and ground. A PNP is the mirror image: the arrow points in, current flows from emitter to collector, and it usually sits between + and the load.',
    ] },
    { h: 'The three modes', table: { head: ['Mode', 'Base', 'What it does'], rows: [
      ['Cut-off (off)', 'Below about 0.6 V, no base current', 'Open switch: no collector current'],
      ['Active', 'Some base current', 'Amplifier: I<sub>C</sub> = β × I<sub>B</sub>'],
      ['Saturation (on)', 'Plenty of base current', 'Closed switch: only about 0.2 V across it'],
    ] } },
    { h: 'Worked example: switching a load', p: [
      'A 5 V logic pin should switch a 100 mA lamp. With β = 100 you need at least 1 mA of base current. Designers use 5 to 10 times more to be sure it saturates, say 5 mA. The base resistor: (5 − 0.7) ÷ 0.005 = 860 Ω, so use 820 Ω.',
    ] },
    { h: 'Good to know', list: [
      'Pin order varies by part. The 2N3904 is E-B-C, the BC547 is C-B-E. Always check the datasheet.',
      'A transistor amplifier inverts the signal, just like a tube gain stage.',
      'A meter on diode mode sees two diodes: base to emitter, and base to collector. Use that to test one.',
    ] },
  ],

  mosfet: [
    { h: 'Choosing one', list: [
      'R<sub>DS(on)</sub>: the resistance when fully on. Heat = I² × R<sub>DS(on)</sub>. At 5 A and 0.02 Ω that is only 0.5 W.',
      'V<sub>GS(th)</sub> is where it <em>starts</em> to conduct, not where it is fully on. A common mistake is driving a 4 V threshold part with 5 V and wondering why it gets hot.',
      '"Logic level" parts, like the IRLZ44N, turn fully on at 4.5 to 5 V. Standard parts want 10 V.',
    ] },
    { h: 'The gate is a capacitor', p: [
      'Because the gate is insulated it stores charge. Left unconnected it can float on, half on, or off at random. Add a pull-down resistor (around 10 kΩ) from gate to source so it stays off by default, and often a small series resistor (about 100 Ω) from the driving pin.',
    ] },
    { h: 'Good to know', list: [
      'Every power MOSFET has a built-in diode from source to drain, the body diode. It conducts if the drain goes below the source.',
      'Static can puncture the gate. Touch a grounded metal object before handling, and store them in anti-static bags.',
    ] },
  ],

  ic: [
    { h: 'Families of chips', table: { head: ['Family', 'Examples', 'What they do'], rows: [
      ['Timers', '555, 556', 'Make delays and pulses'],
      ['Op-amps', 'LM358, TL072', 'Amplify and filter analog signals'],
      ['Audio amplifiers', 'LM386, TDA2030', 'Drive a speaker'],
      ['Regulators', '7805, LM317', 'Hold a supply at a fixed voltage'],
      ['Logic', '74HC00, CD4017', 'Gates, counters, flip-flops'],
      ['Microcontrollers', 'ATmega328 (Arduino)', 'A small programmable computer'],
    ] } },
    { h: 'Decoupling capacitors', p: [
      'Chips draw current in sudden gulps when they switch. Put a 0.1 µF ceramic capacitor right across each chip\'s power pins. It acts as a tiny local reservoir and stops the gulps from upsetting other parts. Many mystery glitches are a missing decoupling capacitor.',
    ] },
    { h: 'Reading a part number', p: [
      'NE555P: "NE" is the maker\'s prefix, "555" is the part, and "P" means the plastic DIP package. The core number tells you what it does. The letters around it tell you who made it, the package and the temperature range.',
    ] },
    { h: 'Handling', list: [
      'Straddle the breadboard\'s center gap so each pin gets its own strip.',
      'New chips\' legs splay out a little. Roll them gently on the table to straighten them.',
      'Lever chips out from both ends with a small screwdriver or chip puller, so the legs don\'t bend.',
    ] },
  ],

  relay: [
    { h: 'Driving the coil from a chip', p: [
      'A common small relay has a 5 V coil with 70 Ω of resistance, so it draws 5 ÷ 70 = 0.071 A, or 71 mA. A chip pin can supply perhaps 20 mA. It cannot work the relay alone.',
      'So a transistor goes in between. The pin turns on a BJT or MOSFET, the transistor switches the coil, and the coil moves the contacts. Each step controls something bigger than itself. The chip handles thousandths of a watt, the coil about a third of a watt, and the contacts more than a thousand watts.',
      'Put the flyback diode right across the coil, with its band toward the + supply. A relay that works a few times and then stops for good often means the diode was forgotten and the transistor has died.',
    ] },
    { h: 'Pulling in and letting go', p: [
      'You saw in the demo that the relay pulls in at one voltage and lets go at a much lower one. With the arm up, there is an air gap between it and the core, and magnetism is weak across a gap. Once the arm touches the core the gap is gone, so a far smaller current can hold it.',
      'A typical 5 V relay is guaranteed to pull in by 3.75 V (75 %) and to let go by 0.5 V (10 %). In between, it stays wherever it already is. That is helpful, because a brief dip in the supply does not make it chatter.',
    ] },
    { h: 'Relay or transistor?', table: { head: ['', 'Relay', 'Transistor'], rows: [
      ['How it switches', 'Metal contacts touch or part', 'A path opens in silicon, with nothing moving'],
      ['Speed', 'About 5 to 10 thousandths of a second', 'Up to a million times faster, or more'],
      ['Life', 'Wears out: perhaps 100,000 switchings at full load', 'No wear from switching'],
      ['AC loads', 'Switches AC or DC, either way around', 'A single one is made for DC'],
      ['Isolation', 'Built in', 'None, unless you add another part'],
      ['In-between settings', 'None: on or off only', 'Can also amplify'],
    ] }, p: ['Choose a transistor for speed, silence or dimming. Choose a relay to switch wall-powered things from a small circuit, or when the two circuits must stay apart.'] },
    { h: 'Why the contacts have two ratings', p: [
      'Look closely at a relay and you may read "10 A 125 V AC" and "10 A 30 V DC". Why so much less for DC?',
      'As contacts part, the current tries to jump the tiny gap as an <em>arc</em>, a hot bright spark. Wall-power AC drops to zero 120 times a second, and that puts the arc out. DC never drops to zero, so at higher voltage the arc can keep burning and destroy the contacts.',
      'Arcs also explain how relays fail. Contacts get pitted and stop making a good connection, or they melt together and stay closed even with the coil off.',
    ] },
    { h: 'Testing a relay with a meter', list: [
      'Unplug everything and take the relay out of its circuit, or at least disconnect its wires.',
      'Measure the coil in ohms. A 5 V relay reads tens of ohms, and 12 V or 24 V types read hundreds or more. OL means the coil wire is broken.',
      'Check COM to NC: it should beep. Check COM to NO: it should read OL.',
      'Power only the coil from a battery or bench supply of the right voltage. Listen for the click and check again. Now COM to NO beeps, and COM to NC reads OL.',
    ] },
    { h: 'Safety: the coil side is safe, the contact side may not be', p: [
      'The coil may run on 5 V, but if the contacts switch wall power, their terminals and the solder joints under the board are live at 120 V. That is true even when the relay is off. On small relay boards that bare metal is a finger\'s width from the 5 V pins.',
      'Learn with a battery and a low-voltage lamp on both sides. The relay behaves in the same way, and nothing can hurt you.',
    ] },
    { h: 'A little history', p: [
      'Relays came from the telegraph in the 1830s and 1840s. A signal grew weak over miles of wire, but it could still work a small coil, and that coil switched a fresh battery onto the next stretch. The message was relayed, which is where the name comes from.',
      'Telephone exchanges and some early computers were built from thousands of them. Then came the tube and the transistor, which do the same job with nothing moving.',
    ] },
  ],

  tube: [
    { h: 'Tube types', table: { head: ['Type', 'Elements', 'Examples', 'Job'], rows: [
      ['Diode (rectifier)', 'Cathode, plate', '5AR4/GZ34, 5Y3', 'AC to DC in the power supply'],
      ['Triode', '+ grid', '12AX7 (gain 100), 12AT7 (60), 12AU7 (20)', 'Preamps, phase inverters'],
      ['Pentode / beam tetrode', '+ screen and suppressor grids', 'EL34, 6L6, EL84, 6V6', 'Power output to the speaker'],
    ] } },
    { h: 'Heaters', p: [
      'The heater is a small filament inside the cathode tube. Most small tubes use 6.3 V. The 12AX7\'s heater has a center tap, so it runs at 12.6 V across the whole thing or 6.3 V with the halves in parallel. Heaters are usually fed with AC from their own transformer winding.',
    ] },
    { h: 'Bias: why the grid is negative', p: [
      'A tube stage idles with its grid a little negative compared with the cathode, so the signal can swing both ways without the grid drawing current. The easy way is a cathode resistor: 1 mA flowing through 1.5 kΩ lifts the cathode to 1.5 V, which makes the grounded grid 1.5 V negative relative to it. This is called cathode bias.',
    ] },
    { h: 'Making a gain stage', p: [
      'A 100 kΩ resistor from B+ to the plate turns changes in plate current into changes in plate voltage. 1 V of wiggle on the grid can become about 60 V of wiggle on the plate. The output is inverted: grid goes up, plate goes down.',
    ] },
    { h: 'Tubes vs transistors', table: { head: ['', 'Tubes', 'Transistors'], rows: [
      ['Voltage', '150 to 500 V', '3 to 50 V typically'],
      ['Heat', 'Heaters waste watts even when idle', 'Little heat when idle'],
      ['Life', 'Wear out over thousands of hours', 'Practically unlimited'],
      ['Overload', 'Distorts gradually and smoothly', 'Clips abruptly unless designed otherwise'],
    ] }, p: ['Many guitarists prefer how a tube amp distorts when pushed: it rounds off the peaks gradually instead of chopping them flat.'] },
    { h: 'Safety habits before you touch a tube amp', list: [
      'Unplug it. A switch is not enough.',
      'Wait, then discharge the filter capacitors through a resistor.',
      'Measure B+ with the meter and confirm it is near 0 V.',
      'Work with one hand where you can, the other away from the chassis.',
    ] },
  ],
  breadboard: [
    { h: 'Words to know', table: { head: ['Word', 'Meaning'], rows: [
      ['Breadboard', 'A plastic board with spring clips inside for building circuits without solder. The name comes from early hobbyists nailing parts to a wooden bread board.'],
      ['Terminal strip', 'The middle area: one 5-hole clip per column on each side of the gap.'],
      ['Power rail (bus)', 'A long clip down the edge, marked red + or blue −, used to carry supply and ground.'],
      ['Jumper wire', 'A short wire that joins two clips, for example a column to a rail.'],
      ['Node', 'Everything connected together with no part in between. One clip, plus anything wired to it, is one node.'],
    ] } },
    { h: 'Reading a hole\'s name', p: [
      'Holes are named by row letter and column number, like a map grid: c7 is row c, column 7. Every hole with the same number <em>and</em> on the same side of the gap is the same node. So when a lesson says "put the LED in e10 and e12", you know its legs are in two different columns, which is what you want.',
      'Kit manuals and schematics will not tell you which holes to use. Part of building is turning a schematic into a layout: give each junction on the schematic its own column, and use the rails for + and −.',
    ] },
    { h: 'Common breadboard mistakes', list: [
      'Both legs of a part in the same column: the part is shorted out and does nothing.',
      'A leg one hole off, in the next column: it looks right but is not connected.',
      'A chip not straddling the gap: its facing pins are shorted together.',
      'Rails not fed: the battery goes to the top rails but parts use the bottom rails. Add jumpers between them.',
      'Split rails on a long board: the far half has no power until you bridge the break.',
      'Worn clips on an old board: a leg wiggles loose. Push it into a fresh column.',
    ] },
    { h: 'How to check a connection', list: [
      'Use the meter on DC volts with power on: both ends of a good connection read the same voltage.',
      'Or, with power off, use the continuity (beep) setting: it beeps when two holes are joined.',
      'Start at the + rail and follow the path part by part, just like the glowing path in the demo above.',
    ] },
    { h: 'Limits to know', p: [
      'Breadboards are for low voltage and low current: batteries and 5 to 12 V supplies, up to about 1 A. Never plug wall power or tube-amp voltages into one. Clips add a little resistance and capacitance, so very fast or radio circuits can misbehave on a breadboard and are better soldered.',
    ] },
  ],
  ...REAL_MORE,
};
