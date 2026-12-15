import { LED_MODEL, TRIODE_12AX7, ne555 } from './models.js';

// 555 astable blinker. Values in ohms, farads, volts.
export function blinker555({ vcc = 9, ra = 1e3, rb = 47e3, c = 10e-6, rled = 470 }) {
  const period = 0.693 * (ra + 2 * rb) * c;
  const tstop = 1.2 * (ra + rb) * c + 6 * period;
  const step = period / 300;
  const netlist = `555 astable blinker
${ne555(vcc)}
${LED_MODEL}
V1 vcc 0 ${vcc}
X1 0 thr out vcc ctrl thr dis vcc NE555
Ra vcc dis ${ra}
Rb dis thr ${rb}
C1 thr 0 ${c} ic=0
Rled out led ${rled}
D1 led 0 LED_RED
.tran ${step} ${tstop} uic
.end`;
  return { netlist, period, tstop };
}

// 12AX7 common-cathode preamp stage (the first stage of most guitar amps).
export function triodeStage({ b = 250, vin = 0.5, freq = 1000, rp = 100e3, rk = 1.5e3, ck = 22e-6 }) {
  const tstop = 20 / freq;
  const netlist = `12AX7 common-cathode stage
${TRIODE_12AX7}
VB b 0 ${b}
VIN in 0 SIN(0 ${vin} ${freq})
Cin in g 22n
Rg g 0 1Meg
X1 p g k 12AX7
Rp b p ${rp}
Rk k 0 ${rk}
Ck k 0 ${ck}
Cout p out 22n
Rload out 0 1Meg
.tran ${1 / freq / 200} ${tstop}
.end`;
  return { netlist, tstop };
}
