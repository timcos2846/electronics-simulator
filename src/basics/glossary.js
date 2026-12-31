// Plain-English definitions for terms used on the basics pages.
// The first time a term appears on a page it is underlined; tapping it shows
// the definition. `match` lists the spellings to look for (default: the term).

export const GLOSSARY = [
  { term: 'Wall power', match: ['wall power', 'wall-outlet', 'wall outlets', 'wall outlet', 'outlets', 'outlet', 'wall-powered'], def: 'The AC electricity from the outlets in a building: 120 V at 60 Hz in North America, 230 V at 50 Hz in most other countries. Also called line voltage or household power. British books call it "mains".' },
  { term: 'Line voltage', match: ['line voltage'], def: 'Another name for wall power: the voltage at an outlet, 120 V in North America.' },
  { term: 'Volt (V)', match: ['volts', 'volt'], def: 'The unit of voltage, the electrical push.' },
  { term: 'Amp (A)', match: ['amperes', 'amps', 'ampere'], def: 'The unit of current: how much charge flows per second.' },
  { term: 'Ohm (Ω)', match: ['ohms'], def: 'The unit of resistance.' },
  { term: 'Watt (W)', match: ['watts'], def: 'The unit of power: how fast energy is being used.' },
  { term: 'Hertz (Hz)', match: ['hertz'], def: 'Cycles per second. How many times an AC wave repeats each second.' },
  { term: 'Charge', match: ['electric charge'], def: 'The basic "stuff" of electricity, carried by electrons. Current is charge on the move.' },
  { term: 'Electron', match: ['electrons', 'electron'], def: 'A tiny particle with negative charge. Electrons moving through wire carry electric current.' },
  { term: 'Circuit', match: ['circuit'], def: 'A complete path that current can flow around, from the supply, through parts, and back.' },
  { term: 'Loop', match: ['complete loop'], def: 'A closed path around a circuit. Current only flows if the loop is unbroken.' },
  { term: 'Load', match: ['load'], def: 'Whatever the circuit is powering: a bulb, LED, speaker or motor. It draws current from the supply.' },
  { term: 'Ground (GND)', match: ['ground'], def: 'The 0 V reference point that all other voltages are measured from. Usually the − side of the supply. In house wiring it also means the safety wire to the round third pin.' },
  { term: 'Rail', match: ['rails', 'rail'], def: 'A wire or strip that carries the supply to everything, like the long + and − rows along a breadboard\'s edges.' },
  { term: 'Breadboard', match: ['breadboard'], def: 'A plastic board full of holes with metal clips underneath, for building circuits without soldering. Holes in the same short row are joined.' },
  { term: 'Strip', not: ['solder', 'firstbench'], match: ['strip'], def: 'A row of breadboard holes joined by one metal clip underneath. Anything plugged into the same strip is connected.' },
  { term: 'Schematic', match: ['schematics', 'schematic'], def: 'A circuit diagram that uses standard symbols for each part and lines for wires.' },
  { term: 'Symbol', match: ['schematic symbol'], def: 'The standard little drawing that stands for a part on a schematic.' },
  { term: 'Multimeter', match: ['multimeter', 'meter'], def: 'A handheld tester that measures volts, amps and ohms (and often more), using a red and a black probe.' },
  { term: 'Probe', match: ['probes', 'probe'], def: 'The pointed test leads of a meter. Red goes to the point you are measuring, black usually to ground.' },
  { term: 'Short circuit', match: ['short circuit'], def: 'An accidental path with almost no resistance, often straight from + to −. Huge current flows, which causes heat, damage or fire.' },
  { term: 'Open circuit', match: ['fail open', 'open circuit'], def: 'A break in the path, so no current can flow, like a broken wire or a burnt-out part.' },
  { term: 'Polarity', match: ['polarized', 'polarity'], def: 'Which side is + and which is −. A polarized part must be connected the right way around.' },
  { term: 'Tolerance', match: ['tolerance'], def: 'How far a part\'s real value may be from its label. A 1 kΩ ±5 % resistor can be anything from 950 to 1,050 Ω.' },
  { term: 'Datasheet', match: ['datasheet'], def: 'The manufacturer\'s document for a part: pin functions, limits, typical values and example circuits. Search the part number plus "datasheet".' },
  { term: 'Rating', match: ['power rating', 'voltage rating'], def: 'The most a part is designed to handle, such as 0.25 W or 50 V. Stay below it, with margin.' },
  { term: 'Dielectric', match: ['dielectric', 'insulator'], def: 'An insulating material that does not let current through, like the layer between a capacitor\'s plates.' },
  { term: 'Electrolytic capacitor', match: ['electrolytic'], def: 'A capacitor type that packs large values into a small can. It is polarized: the stripe marks the − leg.' },
  { term: 'Filter capacitor', match: ['filter capacitors', 'filter capacitor', 'filter caps'], def: 'A large capacitor in a power supply that smooths the bumpy DC from a rectifier into steady DC. In tube amps it holds dangerous high voltage.' },
  { term: 'Coupling capacitor', match: ['coupling capacitors', 'coupling caps', 'coupling'], def: 'A capacitor that passes an audio signal from one stage to the next while blocking the DC between them.' },
  { term: 'Time constant (τ)', match: ['time constant'], def: 'How long a capacitor or inductor takes to get 63 % of the way to its final value. τ = R × C, or L ÷ R.' },
  { term: 'Reactance', match: ['reactance'], def: 'How strongly a capacitor or inductor opposes AC. Like resistance, in ohms, but it changes with frequency.' },
  { term: 'Impedance', match: ['impedance'], def: 'The total opposition to AC: resistance and reactance together, in ohms. Speakers are rated by it, such as 8 Ω.' },
  { term: 'Ferrite', match: ['ferrite'], def: 'A ceramic magnetic material used for inductor and transformer cores at higher frequencies.' },
  { term: 'Core', match: ['iron core', 'core'], def: 'The iron or ferrite center a coil is wound around. It concentrates the magnetic field.' },
  { term: 'Choke', match: ['choke'], def: 'An inductor used to block or smooth changes in current, such as the filter choke in a tube amp\'s power supply.' },
  { term: 'Back-EMF', match: ['back-emf'], def: 'The voltage an inductor makes that pushes against any change in its current. EMF means electromotive force, an old word for voltage.' },
  { term: 'Flyback diode', match: ['flyback diode', 'flyback'], def: 'A diode placed across a coil (relay, motor) that gives its current somewhere to go at switch-off, so no damaging spike.' },
  { term: 'Relay', match: ['relay'], def: 'A switch worked by an electromagnet, so a small current can turn a larger circuit on and off.' },
  { term: 'Electromagnet', match: ['electromagnets', 'electromagnet'], def: 'A coil of wire, usually around iron, that is a magnet only while current flows through it.' },
  { term: 'Armature', only: ['relay'], match: ['armature'], def: 'The iron arm in a relay that the coil pulls. It carries the moving contact.' },
  { term: 'Contacts', only: ['relay'], match: ['contacts'], def: 'The metal pads in a switch or relay that touch to close a circuit and part to open it.' },
  { term: 'Normally open / normally closed', only: ['relay'], match: ['normally closed', 'normally open'], def: 'How a relay\'s contacts sit with no power in the coil. Normally open (NO) are apart. Normally closed (NC) are touching.' },
  { term: 'Arc', only: ['relay'], match: ['arc'], def: 'Current jumping through air as a hot, bright spark. It can form when contacts part, and it slowly eats them away.' },
  { term: 'Primary / secondary', only: ['transformer', 'acdc', 'inductor', 'radio'], match: ['primary', 'secondary'], def: 'A transformer\'s input winding (primary) and output winding (secondary).' },
  { term: 'Winding', match: ['windings', 'winding'], def: 'A coil of wire in a transformer, motor or inductor.' },
  { term: 'Center tap', match: ['center tap', 'center-tapped'], def: 'An extra connection to the middle of a winding, which splits it into two equal halves.' },
  { term: 'Isolation transformer', match: ['isolation transformer'], def: 'A transformer with the same voltage in and out, such as 120 V to 120 V, used so that the equipment plugged into it has no wire to the wall. It makes a hot-chassis radio safer to test, but B+ can still kill.' },
  { term: 'Hot chassis', match: ['hot-chassis', 'hot chassis'], def: 'A radio or TV chassis joined directly to one side of the wall wiring, because the set has no power transformer. The bare metal can be at full line voltage.' },
  { term: 'All American Five', match: ['all american five'], def: 'The common American five-tube table radio from the 1930s to the 1960s. It has no power transformer: the five heaters run in a chain straight from the 120 V line, and the chassis can be live.' },
  { term: 'Polarized plug', match: ['polarized plug'], def: 'A two-blade plug with one blade wider than the other, so it fits the outlet only one way and hot always reaches the same wire.' },
  { term: 'Isolation', match: ['isolation', 'isolated'], def: 'No direct wire between two circuits. A transformer\'s two sides are joined only by magnetism, which makes it safer to work on.' },
  { term: 'VA (volt-amps)', match: ['volt-amps'], def: 'How transformers are rated: volts × amps. Roughly the watts it can safely supply.' },
  { term: 'Semiconductor', match: ['semiconductors', 'semiconductor'], def: 'A material like silicon that conducts only under certain conditions. Diodes, transistors and chips are made from it.' },
  { term: 'Junction', match: ['junction'], def: 'Where two differently treated layers of silicon meet inside a diode or transistor. Or, in a circuit, a point where wires join.' },
  { term: 'Forward / reverse biased', match: ['forward biased', 'reverse biased', 'forward voltage drop', 'forward voltage'], def: 'Forward: a diode connected so it conducts (+ on the anode). Reverse: the other way, so it blocks. The forward voltage is the drop across it while conducting.' },
  { term: 'Rectifier', match: ['rectifier', 'rectify', 'rectified', 'rectifying'], def: 'One or more diodes (or a rectifier tube) that turn AC into bumpy DC by letting current through in only one direction.' },
  { term: 'Ripple', match: ['ripple'], def: 'The small leftover wobble on DC after rectifying and filtering. Too much ripple is heard as hum.' },
  { term: 'Regulator', match: ['regulators', 'regulator'], def: 'A circuit or chip that holds a supply at one exact voltage even as the load or input changes, like the 7805 for 5 V.' },
  { term: 'Inverter (power)', not: ['inverter', 'gates', 'loops', 'sram', 'crystal', 'adder', 'flipflop', 'device', 'relax', 'xosc', 'oscfix'], match: ['inverters', 'inverter'], def: 'A circuit that turns DC into AC by switching it back and forth quickly.' },
  { term: 'Inverter (logic)', only: ['gates', 'loops', 'sram', 'adder', 'flipflop', 'relax', 'xosc', 'oscfix'], match: ['inverters', 'inverter'], def: 'A logic gate that gives the opposite of its input: 0 becomes 1 and 1 becomes 0. Also called a NOT gate.' },
  { term: 'Zener diode', match: ['zener'], def: 'A diode built to conduct backwards at one exact voltage. Used as a simple voltage reference.' },
  { term: 'Schottky diode', match: ['schottky'], def: 'A diode with a low forward drop (about 0.3 V), good for batteries and fast switching.' },
  { term: 'Germanium', match: ['germanium'], def: 'An older semiconductor material with a lower 0.3 V drop. Found in vintage radios and fuzz pedals.' },
  { term: 'Gain', match: ['current gain', 'gain'], def: 'How much bigger the output is than the input. A gain of 100 turns a 10 mV signal into 1 V.' },
  { term: 'Amplifier', match: ['amplifiers', 'amplifier', 'amplification', 'amplifies', 'amplify'], def: 'A circuit that makes a small signal bigger, using a transistor, tube or chip and power from a supply.' },
  { term: 'Saturation', match: ['saturated', 'saturates', 'saturation'], def: 'A transistor turned fully on, acting as a closed switch. More base current cannot make it conduct any more.' },
  { term: 'Threshold voltage', match: ['threshold'], def: 'The gate voltage at which a MOSFET just begins to turn on. It is not fully on until well above it.' },
  { term: 'Logic level', match: ['logic level', 'logic-level'], def: 'The voltages digital chips use for on and off, typically 3.3 V or 5 V. A logic-level MOSFET turns fully on from those.' },
  { term: 'Microcontroller', match: ['microcontrollers', 'microcontroller', 'arduino'], def: 'A tiny programmable computer on one chip, like the one on an Arduino board. It can read inputs and switch outputs.' },
  { term: 'PWM', match: ['pwm'], def: 'Pulse-width modulation: switching something fully on and off very fast. The share of time it is on sets the average power, used to dim LEDs and control motors.' },
  { term: 'Heatsink', match: ['heatsinks', 'heatsink'], def: 'A finned metal block attached to a hot part to spread its heat into the air.' },
  { term: 'Static', only: ['mosfet', 'ic'], match: ['static'], def: 'Electric charge built up on your body or clothes. Its spark is too small to feel sometimes, but can destroy MOSFETs and chips.' },
  { term: 'DIP', match: ['dip'], def: 'Dual in-line package: a chip with two straight rows of legs, sized to straddle a breadboard\'s center gap.' },
  { term: 'Op-amp', match: ['op-amps', 'op-amp'], def: 'Operational amplifier: a general-purpose amplifier chip used for preamps, filters and comparisons.' },
  { term: 'Decoupling', match: ['decoupling'], def: 'A small capacitor (usually 0.1 µF) placed right at a chip\'s power pins to steady its supply.' },
  { term: 'Vacuum tube', match: ['vacuum tube'], def: 'A glass bottle with the air removed, in which heated electrodes control a flow of electrons. The first amplifying devices. British books call them valves.' },
  { term: 'Heater / filament', only: ['tube', 'radio'], match: ['heaters', 'heater', 'filament'], def: 'The glowing wire inside a tube that heats the cathode so it gives off electrons.' },
  { term: 'Cathode', match: ['cathode'], def: 'The electrode that current leaves by. In a tube, the heated part that emits electrons. On a diode, the side marked by the band.' },
  { term: 'Anode / plate', match: ['anode', 'plate'], only: ['tube', 'diode', 'led', 'power', 'radio'], def: 'The electrode current enters by. In a tube it is the plate, held at high positive voltage to attract electrons.' },
  { term: 'Grid', only: ['tube', 'radio'], match: ['grids', 'grid'], def: 'A wire mesh between a tube\'s cathode and plate. A small voltage on it controls a large plate current.' },
  { term: 'B+', match: ['b+'], def: 'The high-voltage DC supply in a tube amp that feeds the plates, often 250 to 500 V. Lethal.' },
  { term: 'Bias', match: ['cathode bias', 'bias'], def: 'The steady idle setting of a tube or transistor, chosen so a signal can swing both up and down without distorting.' },
  { term: 'High-voltage winding', match: ['high-voltage winding'], def: 'The power transformer winding that feeds the rectifier to make B+. European schematics often mark it HT, for "high tension", an old term for high voltage.' },
  { term: 'Triode', match: ['triodes', 'triode'], def: 'A tube with three working parts: cathode, grid and plate. The 12AX7 holds two of them.' },
  { term: 'Pentode', match: ['pentodes', 'pentode'], def: 'A tube with five working parts: a cathode, three grids and a plate. The extra grids give it more gain and more power than a triode.' },
  { term: 'Heptode', match: ['heptode'], def: 'A tube with seven working parts, five of them grids. Two of the grids take signals, so it can mix a station with an oscillator.' },
  { term: 'Superheterodyne', match: ['superheterodyne'], def: 'A radio that shifts every station to one fixed frequency before amplifying it. Almost every radio since the 1930s works this way.' },
  { term: 'Intermediate frequency (IF)', match: ['intermediate frequency', 'if signal', 'if amplifier', 'if transformers', 'if transformer', 'if stage', 'if cans'], def: 'The one fixed frequency a radio shifts every station to: 455 kHz for AM and 10.7 MHz for FM in this set.' },
  { term: 'Detector', only: ['radio'], match: ['detectors', 'detector'], def: 'The stage that takes the audio out of the radio signal.' },
  { term: 'AGC', match: ['agc'], def: 'Automatic gain control: it turns the amplification down on strong stations and up on weak ones, so they play at a similar loudness.' },
  { term: 'Selenium rectifier', match: ['selenium rectifiers', 'selenium rectifier', 'selenium stack', 'selenium bridge'], def: 'An old type of rectifier made of a stack of square metal plates coated with selenium. It loses more voltage as it ages, and gives off toxic fumes when it burns.' },
  { term: 'Slow-blow fuse', match: ['slow-blow'], def: 'A fuse that puts up with a short rush of current at switch-on but still melts if too much current keeps flowing.' },
  { term: 'OL', only: ['radio', 'firstbench'], match: ['ol'], def: 'What a meter shows when the resistance is too high to measure. It means there is no path, as in a broken wire.' },
  { term: 'Dim-bulb tester', match: ['dim-bulb tester'], def: 'An ordinary incandescent bulb wired in series with the equipment being tested. If something is shorted, the bulb lights up and limits the current. It does not isolate the equipment from the wall.' },
  { term: 'Red-plating', match: ['red-plating', 'red-plate'], def: 'A tube plate glowing red because it is dissipating far more power than it is rated for. A sign of a fault or wrong bias.' },
  { term: 'Preamp', match: ['preamps', 'preamp'], def: 'The first, small-signal stages of an amplifier that boost a weak signal (like a guitar) before the power stage.' },
  { term: 'Pickup', match: ['pickups', 'pickup'], def: 'The magnetic sensor under guitar strings that turns their vibration into an electrical signal.' },
  { term: 'Turret board', match: ['turret board', 'turret'], def: 'A board with brass posts that parts are soldered to, used for hand-wired tube amps.' },
  { term: 'Chassis', match: ['chassis'], def: 'The metal frame or box an amplifier or radio is built on. It is usually connected to ground.' },
  { term: 'Sine wave', match: ['sine wave'], def: 'The smooth, regular up-and-down curve that AC power and pure tones follow.' },
  { term: 'Kirchhoff\'s laws', match: ['kirchhoff'], def: 'Two rules: voltage drops around any loop add up to the supply, and current into any junction equals current out.' },
  { term: 'Voltage divider', match: ['voltage divider'], def: 'Two resistors in series that split a voltage into a smaller one at the point between them.' },
  { term: 'Potentiometer', match: ['potentiometer', 'pot'], def: 'A resistor with a sliding contact (the wiper), like a volume knob.' },
  { term: 'Clip (spring clip)', match: ['spring clips', 'spring clip', 'metal clips', 'metal clip'], def: 'The springy metal strip under a row of breadboard holes. It grips the legs pushed into those holes and joins them electrically.' },
  { term: 'Terminal strip', only: ['breadboard'], match: ['terminal strips', 'terminal strip'], def: 'The middle area of a breadboard: one 5-hole clip per column on each side of the center gap.' },
  { term: 'Center gap', match: ['center gap'], def: 'The groove down the middle of a breadboard. Holes on opposite sides of it are not connected, so a chip can sit across it.' },
  { term: 'Jumper wire', match: ['jumper wires', 'jumper wire', 'jumpers', 'jumper'], def: 'A short wire used to join two points on a breadboard, such as a column to a power rail.' },
  { term: 'Node', only: ['breadboard'], match: ['node'], def: 'Every point joined together by wire or metal, with no part in between. All of it sits at the same voltage.' },
  { term: 'Solder', match: ['solder'], def: 'A soft metal alloy melted with a hot iron to join wires and part legs permanently.' },
  { term: 'Flux', only: ['solder', 'firstbench'], match: ['flux'], def: 'A chemical that cleans oxide off hot metal so that solder can stick to it. Electronics solder has rosin flux inside.' },
  { term: 'Oxide', only: ['solder'], match: ['oxide', 'oxidized'], def: 'The thin, dull skin that metal grows in air. Rust is iron oxide. Solder does not stick to it.' },
  { term: 'Tinning', match: ['tinning', 'tinned'], def: 'Coating a soldering tip or a bare wire with a thin layer of fresh solder.' },
  { term: 'Rosin-core solder', match: ['rosin-core solder', 'rosin-core', 'rosin'], def: 'Solder made as a thin tube filled with rosin, a flux that comes from pine sap. It is the kind to use for electronics.' },
  { term: 'Pad', only: ['solder'], match: ['pads', 'pad'], def: 'The ring or patch of copper on a circuit board that a part is soldered to.' },
  { term: 'Track', only: ['solder'], match: ['track'], def: 'A thin strip of copper on a circuit board that does the job of a wire. Also called a trace.' },
  { term: 'Perfboard', match: ['perfboard'], def: 'A plain board full of holes, usually with a copper pad around each one, for soldering your own circuits.' },
  { term: 'Cold joint', match: ['cold joint'], def: 'A solder joint made when the metal was not hot enough. The solder sits on top instead of sticking, so it conducts badly or comes and goes.' },
  { term: 'Solder bridge', match: ['solder bridge'], def: 'A bit of solder that joins two points that should be separate.' },
  { term: 'Solder wick', match: ['solder wick', 'wick'], def: 'A flat braid of fine copper wire. Heated on top of old solder, it soaks the solder up. Also called desoldering braid.' },
  { term: 'CAT rating', match: ['cat rating', 'cat ii', 'cat iii'], def: 'A safety class for meters and test leads. CAT II is for things that plug into an outlet, CAT III for the wiring inside a building. A voltage limit is printed beside it.' },
  { term: 'Clamp meter', match: ['clamp meter'], def: 'A meter that measures current by closing a ring around one wire, without opening the circuit. Many work only on AC, so check before you buy.' },
  { term: 'Oscilloscope', match: ['oscilloscope'], def: 'An instrument that draws a voltage as a moving line on a screen, so you can see how it changes.' },
  { term: 'Continuity', match: ['continuity'], def: 'Whether two points are joined by a conductor. A meter\'s continuity setting beeps when they are.' },
  { term: 'Straddle', match: ['straddles', 'straddle', 'straddling'], def: 'To sit across something with one side on each half. A chip straddles a breadboard\'s center gap.' },
  { term: 'Duty cycle', match: ['duty cycle', 'duty'], def: 'The share of each cycle that a switch spends on. A 25 % duty cycle means on for a quarter of the time.' },
  { term: 'LDR', match: ['light-dependent resistor', 'ldrs', 'ldr'], def: 'Light-dependent resistor: its resistance falls as more light hits it.' },
  { term: 'Thermistor', match: ['thermistors', 'thermistor'], def: 'A resistor whose value changes strongly with temperature.' },
  { term: 'RMS', match: ['rms'], def: 'Root mean square: the steady DC voltage that would give the same heating as an AC wave. For a sine wave it is the peak divided by 1.414.' },
  { term: 'Reference voltage', match: ['reference voltage', 'voltage reference', 'reference chip'], def: 'A voltage that is held very steady, so other voltages can be compared with it.' },
  { term: 'Dropout voltage', match: ['dropout voltage', 'low-dropout'], def: 'How far above its output a regulator\'s input must stay for it to work.' },
  { term: 'Drain, source, gate', only: ['switch', 'pwm', 'hbridge', 'inverter'], match: ['drain and source', 'gate pin'], def: 'The three legs of a MOSFET. A voltage on the gate opens a path between drain and source.' },
  { term: 'Buck converter', match: ['buck converters', 'buck converter'], def: 'A switching circuit that steps a DC voltage down efficiently, using a fast switch, an inductor and a capacitor.' },
  { term: 'Optocoupler', match: ['optocoupler'], def: 'An LED and a light-sensitive transistor sealed in one package. It passes a signal as light, with no electrical connection.' },
  { term: 'Trip point', match: ['trip points', 'trip point'], def: 'The voltage at which a circuit reacts, such as the level that ends a timer.' },
  { term: 'Oscillator', match: ['oscillators', 'oscillator', 'oscillates', 'oscillate'], def: 'A circuit that goes back and forth by itself for as long as it has power.' },
  { term: 'Comparator', match: ['comparators', 'comparator'], def: 'A circuit that tells you which of two voltages is higher.' },
  { term: 'Hysteresis', match: ['hysteresis'], def: 'Using two different trip points, one for on and one for off, so small wobbles do not cause rapid switching.' },
  { term: 'Negative feedback', match: ['negative feedback'], def: 'Sending part of the output back so that it opposes the input. It keeps a circuit steady.' },
  { term: 'Positive feedback', match: ['positive feedback'], def: 'Sending part of the output back so that it adds to the input. It makes a circuit snap to one side or oscillate.' },
  { term: 'Tank circuit', only: ['osc', 'rcsine', 'lcosc', 'xosc', 'tunnel', 'oscfix'], match: ['tank circuit', 'tank'], def: 'A coil and a capacitor joined so that they trade energy back and forth. It has one natural frequency, like a bell.' },
  { term: 'Resonance', match: ['resonant frequency', 'resonates', 'resonance'], def: 'The one frequency at which something swings most easily, such as a tank circuit, a bell or a child on a swing.' },
  { term: 'Loop gain', match: ['loop gain'], def: 'How big a signal is after one full trip around a feedback loop, compared with when it set out. At 1 or more, in step, the loop keeps itself going.' },
  { term: 'Phase shift', match: ['phase shift', 'phase'], def: 'How far one wave runs behind or ahead of another, measured in degrees. A full cycle is 360 degrees, so 180 degrees is upside down.' },
  { term: 'Relaxation oscillator', match: ['relaxation oscillators', 'relaxation oscillator'], def: 'An oscillator that fills something up to one level, empties it to another, and repeats. The 555 blinker is one.' },
  { term: 'Schmitt trigger', match: ['schmitt triggers', 'schmitt trigger', 'schmitt-trigger'], def: 'A circuit that switches at one voltage on the way up and a lower one on the way down, so it never dithers in between.' },
  { term: 'Negative resistance', match: ['negative resistance'], def: 'A part of a device\'s curve where more voltage gives less current. It hands energy to a circuit instead of using it up.' },
  { term: 'Load capacitance', match: ['load capacitance'], def: 'The total capacitance a crystal is made to work with. The wrong amount shifts its frequency slightly.' },
  { term: 'Common base', match: ['common base'], def: 'A transistor amplifier with the base held at a steady voltage. The signal goes in at the emitter and comes out at the collector, bigger and the same way up.' },
  { term: 'Clipping', match: ['clipping', 'clipped'], def: 'Cutting off the tops of a signal because the amplifier has run out of supply voltage.' },
  { term: 'Bit', only: ['inverter', 'gates', 'adder', 'loops', 'sram', 'flipflop', 'adc', 'device'], match: ['bits', 'bit'], def: 'One binary digit: a 0 or a 1. The smallest piece of information.' },
  { term: 'Binary', match: ['binary'], def: 'Counting with only 0 and 1. The columns are worth 1, 2, 4, 8 and so on.' },
  { term: 'CMOS', match: ['cmos'], def: 'The way modern chips are built: P type and N type MOSFETs in pairs, so that one of them is always off and almost no current is wasted.' },
  { term: 'Logic gate', match: ['logic gates', 'logic gate'], def: 'A small circuit that takes one or more bits in and gives one bit out by a fixed rule, such as AND or OR.' },
  { term: 'Truth table', match: ['truth table'], def: 'A list of what a logic circuit gives out for every possible input.' },
  { term: 'Latch', match: ['latches', 'latch'], def: 'A one-bit memory that can be opened to follow its input or closed to hold it.' },
  { term: 'Flip-flop', match: ['flip-flops', 'flip-flop'], def: 'A one-bit memory that updates only at the tick of a clock.' },
  { term: 'Clock (signal)', match: ['clock edge', 'clock speed', 'clock tick', 'shared beat'], def: 'A steady on-off signal that tells every part of a digital circuit when to take its next step.' },
  { term: 'Processor', match: ['processors', 'processor'], def: 'The chip that does the computing in a phone or computer.' },
  { term: 'ADC', match: ['adc'], def: 'Analog-to-digital converter: measures a voltage and gives a number.' },
  { term: 'DAC', match: ['dac'], def: 'Digital-to-analog converter: takes a number and gives a voltage.' },
  { term: 'Low-pass filter', match: ['low-pass filter'], def: 'A circuit that lets slow changes through and holds back fast ones.' },
  { term: 'Pull-up resistor', match: ['pull-up resistor'], def: 'A resistor to the + supply that sets a wire to 1 when nothing else is pulling it down.' },
];

// Build one regex for each term, longest spellings first so "filter capacitor" wins over "capacitor".
const ENTRIES = GLOSSARY.flatMap((g, i) => (g.match || [g.term.toLowerCase()]).map((m) => ({ m, i })))
  .sort((a, b) => b.m.length - a.m.length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = new RegExp(`(?<![\\w-])(${ENTRIES.map((e) => esc(e.m)).join('|')})(?![\\w+])`, 'gi');
const BY = new Map(); // spelling -> entries. A word can mean different things on different pages.
for (const e of ENTRIES) BY.set(e.m, [...(BY.get(e.m) || []), e.i]);

// Underline the first use of each term inside `root` (text nodes only).
export function linkTerms(root, topic) {
  const seen = new Set(GLOSSARY.map((g, i) => ((g.only && !g.only.includes(topic)) || g.not?.includes(topic) ? i : -1)).filter((i) => i >= 0));
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest('button,h1,h2,h3,h4,svg,canvas,select,label,figcaption,.bdemoin,.gl,.bunit,.bformula') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const text = node.nodeValue; let last = 0, frag = null; RE.lastIndex = 0; let m;
    while ((m = RE.exec(text))) {
      const i = BY.get(m[1].toLowerCase())?.find((x) => !seen.has(x));
      if (i === undefined) continue;
      seen.add(i); frag ??= document.createDocumentFragment();
      frag.append(text.slice(last, m.index));
      const b = document.createElement('button'); b.type = 'button'; b.className = 'gl'; b.dataset.g = i; b.textContent = m[1]; b.setAttribute('aria-expanded', 'false');
      frag.append(b); last = m.index + m[1].length;
    }
    if (frag) { frag.append(text.slice(last)); node.replaceWith(frag); }
  }
  return seen;
}

// One shared popover for all terms. `container` receives the clicks, `host` holds the popover.
export function glossaryPopover(container, host) {
  const pop = document.createElement('div'); pop.className = 'glpop'; pop.hidden = true; pop.setAttribute('role', 'tooltip');
  host.appendChild(pop);
  let cur = null;
  const close = () => { pop.hidden = true; cur?.setAttribute('aria-expanded', 'false'); cur = null; };
  container.addEventListener('click', (e) => {
    const b = e.target.closest('.gl');
    if (!b) { close(); return; }
    if (cur === b) return close();
    close(); cur = b; b.setAttribute('aria-expanded', 'true');
    const g = GLOSSARY[+b.dataset.g];
    pop.innerHTML = `<b>${g.term}</b><span>${g.def}</span>`;
    pop.hidden = false;
    const r = b.getBoundingClientRect(), w = Math.min(320, innerWidth - 24);
    pop.style.width = w + 'px';
    pop.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 12)) + 'px';
    const below = r.bottom + 8, h = pop.offsetHeight;
    pop.style.top = (below + h > innerHeight - 8 ? Math.max(8, r.top - h - 8) : below) + 'px';
  });
  container.addEventListener('scroll', close, { passive: true });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  return { close };
}

export function glossaryHTML() {
  const list = GLOSSARY.map((g, i) => [g, i]).sort(([a], [b]) => a.term.localeCompare(b.term));
  return `<dl class="gldl">${list.map(([g]) => `<dt>${g.term}</dt><dd>${g.def}</dd>`).join('')}</dl>`;
}
