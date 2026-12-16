// Extra colours of the railway on top of the shared families (lack, eisen, blank, glow).
import { collector as base } from './belt.js';
import { FAM } from './srad.js';

export const FAMX = { tread: ['eisen', '#686e74'], radRot: ['eisen', '#9c2f1f'], red: ['lack', '#9c2f1f'], stein: ['stein', '#5d554b'], schotter: ['stein', '#726a60'], schotterHell: ['stein', '#8d857a'], schotterDunkel: ['stein', '#4a433c'],
  holz: ['stein', '#5e4630'], holzAlt: ['stein', '#4b3a2b'], lauf: ['eisen', '#aeb4ba'] };
export function collector(plain) { for (const k in FAMX) if (!FAM[k]) FAM[k] = FAMX[k]; return base(plain); }
