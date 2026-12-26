// Word clock: every beat in the story is a word number of data/words.json.
import W from '../data/words.json';
if (W.length !== 192) throw new Error('narration has ' + W.length + ' words, the story expects 192');
export const w = i => W[i].s - .05, e = i => W[i].e, END = W[W.length - 1].e;
export const DUR = Math.round((END + 2.0) * 40) / 40;
export { W };
