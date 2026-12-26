// Word clock. The story was timed on the first script; OLD maps those word numbers onto the re-recorded narration.
import W from '../data/words.json';
const R = (a, b, c) => Array.from({ length: b - a + 1 }, (_, i) => c + i);
const OLD = [...R(0, 7, 0), 8, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 23, 24, 25, 26, 27, 29, 30, 31, 32, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, ...R(39, 49, 44), 55, 56, 58, 59, 60, 62, 65,
  68, 70, 71, 73, 74, 75, 77, 78, 79, 80, 81, 82, 83, 84, ...R(71, 84, 85), 99, 100, 101, 102, 103, 104, 105, 106, 107, 109, 112, 113, 114, 115, 116, 119, 120, 121, 123, 124, 125, 126,
  ...R(107, 119, 133), 147, 148, 149, ...R(123, 128, 150), 156, 157, 158, 159, 160, 161, 162, 163, 163, 164, 165, 166, 167, ...R(142, 159, 168), ...R(160, 169, 186), 196, 197, 198, 201, 202, ...R(175, 186, 203), 215, 218, 221, ...R(190, 201, 222)];
if (OLD.length !== 202) throw new Error('clock map ' + OLD.length);
export const w = i => W[OLD[i]].s - .05, e = i => W[OLD[i]].e, n = i => W[i].s - .05, END = W[W.length - 1].e;
export const DUR = Math.round((END + 1.7) * 40) / 40;
export { W };
