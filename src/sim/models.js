// Device models used by the netlist builders. Everything here is standard
// ngspice syntax, so the same text runs in the browser (WASM) and desktop ngspice.

// Red 5 mm LED, roughly 1.9-2.0 V at 10-20 mA.
// bv: datasheets only promise 5 V in reverse, but a real one usually blocks far more, so a
// backwards LED on a 9 V battery stays dark and takes the full 9 V, as the lessons say.
export const LED_MODEL = `.model LED_RED D(is=1e-19 n=1.9 rs=6 bv=30 cjo=40p)`;

// 1N4001 silicon diode: about 0.7 V at 15 mA, blocks up to 50 V in reverse.
export const DIODE_MODEL = `.model D1N4001 D(is=7n n=1.8 rs=0.035 bv=50 cjo=10p)`;

// 2N3904 NPN transistor. Real ones have a gain of about 100 to 300 at 10 mA; this one sits near 150, like
// the transistor on the "Meet the parts" page.
export const NPN_MODEL = `.model Q2N3904 NPN(is=6.7f bf=150 vaf=100 br=4 rb=10 rc=1 cje=4.5p cjc=3.6p)`;

// 12AX7 / ECC83 triode, Norman Koren's published model.
// mu=100 ex=1.4 kg1=1060 kp=600 kvb=300 (plus inter-electrode capacitances).
// Koren's plate current is (E1^ex / kg1) * (1 + sgn(E1)), so it is 2 * E1^ex / kg1 while the tube conducts.
export const TRIODE_12AX7 = `.subckt 12AX7 P G K
B1 e1 0 V=V(P,K)/600*ln(1+exp(600*(1/100+V(G,K)/sqrt(300+V(P,K)*V(P,K)))))
Re1 e1 0 1G
Bp P K I=2*pwr(max(V(e1),0),1.4)/1060
* grid conduction when the grid goes positive
Bg G K I=V(G,K) > 0 ? pwr(V(G,K),1.5)/1000 : 0
Cgk G K 1.6p
Cgp G P 1.7p
Cpk P K 0.46p
Rgk G K 1e10
.ends`;

// NE555 behavioral model, good enough for astable/monostable lessons.
// The threshold/trigger comparators and the SR latch are folded into a
// hysteretic switch referenced to VCC: it closes at 2/3 VCC and opens at 1/3 VCC.
// Pins: GND TRIG OUT RESET CTRL THR DIS VCC (same order as the real chip).
export function ne555(vcc) {
  const vt = vcc / 2, vh = vcc / 6;
  return `.subckt NE555 gnd trig out reset ctrl thr dis vcc
* comparators work only with power; reset low forces the discharge transistor on
Bctl ctl gnd V=V(vcc,gnd) > ${vcc * 0.5} ? (V(reset,gnd) > 0.7 ? V(thr,gnd) : ${vcc}) : 0
Rctl ctl gnd 1Meg
Sdis dis gnd ctl gnd SW555
Sq q gnd ctl gnd SW555
Rq vcc q 100k
Bout oi gnd V=(V(q,gnd) > ${vt} && V(reset,gnd) > 0.7) ? max(V(vcc,gnd)-1.7,0) : 0.1
Rout oi out 10
Rctrl1 vcc ctrl 5k
Rctrl2 ctrl gnd 10k
Rtrig trig gnd 1e9
* a real floating reset pin is undefined; pulling it low makes a loose reset wire always stop the chip here
Rrst reset gnd 1Meg
Rsupply vcc gnd 3k
.model SW555 sw vt=${vt} vh=${vh} ron=15 roff=1e9
.ends`;
}
