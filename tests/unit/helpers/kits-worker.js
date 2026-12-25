/**
 * Löser im eigenen Thread: Lange Räume (Tempelberg 2,1) rechnen auf der CI bis zu 20 s. Im Hauptthread stünden so lange
 * alle Gruppen des Rauchtests still, während das Spiel im Browser weiterläuft.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { solveKit } from './kits.js';

/** Wie `solveKit(id, m, from)`, ohne den Aufrufer zu blockieren. */
export const solveApart = (id, m, from) =>
  new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { solveKit: [id, m, from] } });
    w.once('message', ok);
    w.once('error', no);
    w.once('exit', (c) => no(new Error(`Löser endet ohne Ergebnis (${c})`)));
  });

if (!isMainThread && workerData?.solveKit) parentPort.postMessage(solveKit(...workerData.solveKit));
