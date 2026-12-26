// Rechnet im Hintergrund, damit die Seite beim Lesen eines Plans bedienbar bleibt
import { lesePlan, nurText, istZeichnung } from './plan.mjs';
const kann = { lesePlan, nurText, istZeichnung };
onmessage = ({ data: { id, was, args } }) => { try { postMessage({ id, ok: kann[was](...args) }); } catch (e) { postMessage({ id, fehler: e.message }); } };
