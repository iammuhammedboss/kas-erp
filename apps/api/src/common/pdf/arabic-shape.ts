/**
 * Minimal Arabic text shaper.
 *
 * PDFKit renders glyphs in logical left-to-right order with no contextual
 * shaping or bidi reordering. For Arabic to display correctly we have to:
 *   1. Walk the logical string and replace each base letter with the right
 *      presentation form (isolated / initial / medial / final) based on
 *      whether it can join to its neighbours.
 *   2. Reverse the visible runs so the result reads right-to-left when laid
 *      out left-to-right by PDFKit.
 *
 * Tables sourced from the public Unicode joining property data; not derived
 * from any third-party implementation.
 */

type JoinType = 'D' | 'R' | 'L' | 'U' | 'T';

// [base codepoint, isolated, initial, medial, final].
// `null` means that form does not exist (e.g. right-joining letters lack
// initial/medial forms).
const SHAPE_TABLE: Array<[number, number, number | null, number | null, number | null]> = [
  [0x0621, 0xFE80, null, null, null], // HAMZA
  [0x0622, 0xFE81, null, null, 0xFE82], // ALEF MADDA
  [0x0623, 0xFE83, null, null, 0xFE84], // ALEF HAMZA ABOVE
  [0x0624, 0xFE85, null, null, 0xFE86], // WAW HAMZA
  [0x0625, 0xFE87, null, null, 0xFE88], // ALEF HAMZA BELOW
  [0x0626, 0xFE89, 0xFE8B, 0xFE8C, 0xFE8A], // YEH HAMZA
  [0x0627, 0xFE8D, null, null, 0xFE8E], // ALEF
  [0x0628, 0xFE8F, 0xFE91, 0xFE92, 0xFE90], // BEH
  [0x0629, 0xFE93, null, null, 0xFE94], // TEH MARBUTA
  [0x062A, 0xFE95, 0xFE97, 0xFE98, 0xFE96], // TEH
  [0x062B, 0xFE99, 0xFE9B, 0xFE9C, 0xFE9A], // THEH
  [0x062C, 0xFE9D, 0xFE9F, 0xFEA0, 0xFE9E], // JEEM
  [0x062D, 0xFEA1, 0xFEA3, 0xFEA4, 0xFEA2], // HAH
  [0x062E, 0xFEA5, 0xFEA7, 0xFEA8, 0xFEA6], // KHAH
  [0x062F, 0xFEA9, null, null, 0xFEAA], // DAL
  [0x0630, 0xFEAB, null, null, 0xFEAC], // THAL
  [0x0631, 0xFEAD, null, null, 0xFEAE], // REH
  [0x0632, 0xFEAF, null, null, 0xFEB0], // ZAIN
  [0x0633, 0xFEB1, 0xFEB3, 0xFEB4, 0xFEB2], // SEEN
  [0x0634, 0xFEB5, 0xFEB7, 0xFEB8, 0xFEB6], // SHEEN
  [0x0635, 0xFEB9, 0xFEBB, 0xFEBC, 0xFEBA], // SAD
  [0x0636, 0xFEBD, 0xFEBF, 0xFEC0, 0xFEBE], // DAD
  [0x0637, 0xFEC1, 0xFEC3, 0xFEC4, 0xFEC2], // TAH
  [0x0638, 0xFEC5, 0xFEC7, 0xFEC8, 0xFEC6], // ZAH
  [0x0639, 0xFEC9, 0xFECB, 0xFECC, 0xFECA], // AIN
  [0x063A, 0xFECD, 0xFECF, 0xFED0, 0xFECE], // GHAIN
  [0x0640, 0x0640, 0x0640, 0x0640, 0x0640], // TATWEEL
  [0x0641, 0xFED1, 0xFED3, 0xFED4, 0xFED2], // FEH
  [0x0642, 0xFED5, 0xFED7, 0xFED8, 0xFED6], // QAF
  [0x0643, 0xFED9, 0xFEDB, 0xFEDC, 0xFEDA], // KAF
  [0x0644, 0xFEDD, 0xFEDF, 0xFEE0, 0xFEDE], // LAM
  [0x0645, 0xFEE1, 0xFEE3, 0xFEE4, 0xFEE2], // MEEM
  [0x0646, 0xFEE5, 0xFEE7, 0xFEE8, 0xFEE6], // NOON
  [0x0647, 0xFEE9, 0xFEEB, 0xFEEC, 0xFEEA], // HEH
  [0x0648, 0xFEED, null, null, 0xFEEE], // WAW
  [0x0649, 0xFEEF, null, null, 0xFEF0], // ALEF MAKSURA
  [0x064A, 0xFEF1, 0xFEF3, 0xFEF4, 0xFEF2], // YEH
];

// LAM + ALEF ligatures — Arabic typography demands these be drawn as a
// single combined glyph rather than two separate letters.
const LAM_ALEF_LIGATURES: Record<number, [number, number]> = {
  // [isolated, final] forms; LAM is always the joining (initial/medial) side.
  0x0622: [0xFEF5, 0xFEF6], // LAM + ALEF MADDA
  0x0623: [0xFEF7, 0xFEF8], // LAM + ALEF HAMZA ABOVE
  0x0625: [0xFEF9, 0xFEFA], // LAM + ALEF HAMZA BELOW
  0x0627: [0xFEFB, 0xFEFC], // LAM + ALEF
};

const SHAPE_MAP = new Map<number, [number, number | null, number | null, number | null]>();
for (const [base, iso, ini, med, fin] of SHAPE_TABLE) {
  SHAPE_MAP.set(base, [iso, ini, med, fin]);
}

// Right-joining (R) letters cannot join the next letter on their left side.
// All others in the table are dual-joining (D). HAMZA (U+0621) is non-joining.
const RIGHT_JOINING = new Set([
  0x0622, 0x0623, 0x0624, 0x0625, 0x0627, 0x062F, 0x0630, 0x0631, 0x0632, 0x0648, 0x0629, 0x0649,
]);
const NON_JOINING = new Set([0x0621]);

// Transparent characters — combining marks (harakat). They do not affect the
// joining behaviour of surrounding letters.
function isTransparent(cp: number): boolean {
  return (cp >= 0x064B && cp <= 0x065F) || cp === 0x0670 || cp === 0x06D6 || (cp >= 0x06D7 && cp <= 0x06ED);
}

function joinType(cp: number): JoinType {
  if (isTransparent(cp)) return 'T';
  if (!SHAPE_MAP.has(cp)) return 'U';
  if (NON_JOINING.has(cp)) return 'U';
  if (RIGHT_JOINING.has(cp)) return 'R';
  return 'D';
}

function canJoinRight(cp: number): boolean {
  // "Can join to a letter on its right" — i.e. has a right-side connector.
  const t = joinType(cp);
  return t === 'D' || t === 'R' || t === 'L';
}

function canJoinLeft(cp: number): boolean {
  // "Can join to a letter on its left" — i.e. has a left-side connector.
  const t = joinType(cp);
  return t === 'D' || t === 'L';
}

/** Shape an Arabic string and return it visually reversed for left-to-right
 *  rendering (PDFKit always paints LTR). Latin text mixed in is preserved
 *  in place; only contiguous Arabic runs are shaped + reversed. */
export function shapeArabic(input: string): string {
  if (!input) return '';
  // Split into runs of Arabic vs non-Arabic so embedded Latin stays readable.
  const out: string[] = [];
  let i = 0;
  while (i < input.length) {
    const cp = input.codePointAt(i)!;
    const isArabic = (cp >= 0x0600 && cp <= 0x06FF) || (cp >= 0xFB50 && cp <= 0xFDFF) || (cp >= 0xFE70 && cp <= 0xFEFF);
    if (!isArabic) {
      out.push(String.fromCodePoint(cp));
      i += cp > 0xFFFF ? 2 : 1;
      continue;
    }
    let end = i;
    while (end < input.length) {
      const ec = input.codePointAt(end)!;
      const arabic = (ec >= 0x0600 && ec <= 0x06FF) || (ec >= 0xFB50 && ec <= 0xFDFF) || (ec >= 0xFE70 && ec <= 0xFEFF) || ec === 0x20;
      if (!arabic) break;
      end += ec > 0xFFFF ? 2 : 1;
    }
    out.push(shapeRun(input.slice(i, end)));
    i = end;
  }
  return out.join('');
}

function shapeRun(run: string): string {
  // First, build an array of codepoints, then shape, then reverse.
  const cps: number[] = [];
  for (const ch of run) cps.push(ch.codePointAt(0)!);

  const shaped: number[] = [];
  for (let i = 0; i < cps.length; i++) {
    const cp = cps[i];
    if (isTransparent(cp) || !SHAPE_MAP.has(cp)) {
      shaped.push(cp);
      continue;
    }
    // LAM + ALEF ligature lookahead
    if (cp === 0x0644) {
      let j = i + 1;
      while (j < cps.length && isTransparent(cps[j])) j++;
      const next = j < cps.length ? cps[j] : -1;
      if (next in LAM_ALEF_LIGATURES) {
        const prevJoins = hasJoinLeftBefore(cps, i);
        const [iso, fin] = LAM_ALEF_LIGATURES[next];
        shaped.push(prevJoins ? fin : iso);
        // Append any transparent marks between LAM and ALEF, plus skip ALEF
        for (let k = i + 1; k < j; k++) shaped.push(cps[k]);
        i = j; // skip the ALEF
        continue;
      }
    }
    const forms = SHAPE_MAP.get(cp)!;
    const left = hasJoinLeftBefore(cps, i); // is there a previous letter that joins to our right?
    const right = hasJoinRightAfter(cps, i); // is there a next letter that joins to our left?
    const canL = canJoinLeft(cp); // does this letter have a left-connector for the next letter?
    const canR = canJoinRight(cp); // does this letter have a right-connector for the previous letter?
    let form = 0; // isolated
    if (left && canR && right && canL) form = 2; // medial
    else if (left && canR) form = 3; // final
    else if (right && canL) form = 1; // initial
    const picked = forms[form] ?? forms[0];
    shaped.push(picked);
  }
  // Reverse for visual RTL — but keep digit sequences in their original LTR
  // order. Per the Unicode bidi algorithm, digits embedded in RTL text remain
  // LTR within the digit group ("1745930" reads as 1-7-4-5-9-3-0 even in an
  // Arabic paragraph). Atomise the shaped output: each maximal digit run is
  // one atom, each non-digit codepoint is its own atom; then reverse the atom
  // order so the run reads RTL when laid out by PDFKit.
  const atoms: string[] = [];
  let i = 0;
  while (i < shaped.length) {
    if (isDigit(shaped[i])) {
      let end = i;
      while (end < shaped.length && isDigit(shaped[end])) end++;
      atoms.push(String.fromCodePoint(...shaped.slice(i, end)));
      i = end;
    } else {
      atoms.push(String.fromCodePoint(shaped[i]));
      i++;
    }
  }
  atoms.reverse();
  return atoms.join('');
}

function isDigit(cp: number): boolean {
  return (cp >= 0x0030 && cp <= 0x0039) || (cp >= 0x0660 && cp <= 0x0669) || (cp >= 0x06F0 && cp <= 0x06F9);
}

function hasJoinLeftBefore(cps: number[], idx: number): boolean {
  for (let i = idx - 1; i >= 0; i--) {
    const cp = cps[i];
    if (isTransparent(cp)) continue;
    return canJoinLeft(cp);
  }
  return false;
}

function hasJoinRightAfter(cps: number[], idx: number): boolean {
  for (let i = idx + 1; i < cps.length; i++) {
    const cp = cps[i];
    if (isTransparent(cp)) continue;
    return canJoinRight(cp);
  }
  return false;
}
