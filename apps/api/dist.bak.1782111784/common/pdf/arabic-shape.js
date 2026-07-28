"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shapeArabic = shapeArabic;
const SHAPE_TABLE = [
    [0x0621, 0xFE80, null, null, null],
    [0x0622, 0xFE81, null, null, 0xFE82],
    [0x0623, 0xFE83, null, null, 0xFE84],
    [0x0624, 0xFE85, null, null, 0xFE86],
    [0x0625, 0xFE87, null, null, 0xFE88],
    [0x0626, 0xFE89, 0xFE8B, 0xFE8C, 0xFE8A],
    [0x0627, 0xFE8D, null, null, 0xFE8E],
    [0x0628, 0xFE8F, 0xFE91, 0xFE92, 0xFE90],
    [0x0629, 0xFE93, null, null, 0xFE94],
    [0x062A, 0xFE95, 0xFE97, 0xFE98, 0xFE96],
    [0x062B, 0xFE99, 0xFE9B, 0xFE9C, 0xFE9A],
    [0x062C, 0xFE9D, 0xFE9F, 0xFEA0, 0xFE9E],
    [0x062D, 0xFEA1, 0xFEA3, 0xFEA4, 0xFEA2],
    [0x062E, 0xFEA5, 0xFEA7, 0xFEA8, 0xFEA6],
    [0x062F, 0xFEA9, null, null, 0xFEAA],
    [0x0630, 0xFEAB, null, null, 0xFEAC],
    [0x0631, 0xFEAD, null, null, 0xFEAE],
    [0x0632, 0xFEAF, null, null, 0xFEB0],
    [0x0633, 0xFEB1, 0xFEB3, 0xFEB4, 0xFEB2],
    [0x0634, 0xFEB5, 0xFEB7, 0xFEB8, 0xFEB6],
    [0x0635, 0xFEB9, 0xFEBB, 0xFEBC, 0xFEBA],
    [0x0636, 0xFEBD, 0xFEBF, 0xFEC0, 0xFEBE],
    [0x0637, 0xFEC1, 0xFEC3, 0xFEC4, 0xFEC2],
    [0x0638, 0xFEC5, 0xFEC7, 0xFEC8, 0xFEC6],
    [0x0639, 0xFEC9, 0xFECB, 0xFECC, 0xFECA],
    [0x063A, 0xFECD, 0xFECF, 0xFED0, 0xFECE],
    [0x0640, 0x0640, 0x0640, 0x0640, 0x0640],
    [0x0641, 0xFED1, 0xFED3, 0xFED4, 0xFED2],
    [0x0642, 0xFED5, 0xFED7, 0xFED8, 0xFED6],
    [0x0643, 0xFED9, 0xFEDB, 0xFEDC, 0xFEDA],
    [0x0644, 0xFEDD, 0xFEDF, 0xFEE0, 0xFEDE],
    [0x0645, 0xFEE1, 0xFEE3, 0xFEE4, 0xFEE2],
    [0x0646, 0xFEE5, 0xFEE7, 0xFEE8, 0xFEE6],
    [0x0647, 0xFEE9, 0xFEEB, 0xFEEC, 0xFEEA],
    [0x0648, 0xFEED, null, null, 0xFEEE],
    [0x0649, 0xFEEF, null, null, 0xFEF0],
    [0x064A, 0xFEF1, 0xFEF3, 0xFEF4, 0xFEF2],
];
const LAM_ALEF_LIGATURES = {
    0x0622: [0xFEF5, 0xFEF6],
    0x0623: [0xFEF7, 0xFEF8],
    0x0625: [0xFEF9, 0xFEFA],
    0x0627: [0xFEFB, 0xFEFC],
};
const SHAPE_MAP = new Map();
for (const [base, iso, ini, med, fin] of SHAPE_TABLE) {
    SHAPE_MAP.set(base, [iso, ini, med, fin]);
}
const RIGHT_JOINING = new Set([
    0x0622, 0x0623, 0x0624, 0x0625, 0x0627, 0x062F, 0x0630, 0x0631, 0x0632, 0x0648, 0x0629, 0x0649,
]);
const NON_JOINING = new Set([0x0621]);
function isTransparent(cp) {
    return (cp >= 0x064B && cp <= 0x065F) || cp === 0x0670 || cp === 0x06D6 || (cp >= 0x06D7 && cp <= 0x06ED);
}
function joinType(cp) {
    if (isTransparent(cp))
        return 'T';
    if (!SHAPE_MAP.has(cp))
        return 'U';
    if (NON_JOINING.has(cp))
        return 'U';
    if (RIGHT_JOINING.has(cp))
        return 'R';
    return 'D';
}
function canJoinRight(cp) {
    const t = joinType(cp);
    return t === 'D' || t === 'R' || t === 'L';
}
function canJoinLeft(cp) {
    const t = joinType(cp);
    return t === 'D' || t === 'L';
}
function shapeArabic(input) {
    if (!input)
        return '';
    const out = [];
    let i = 0;
    while (i < input.length) {
        const cp = input.codePointAt(i);
        const isArabic = (cp >= 0x0600 && cp <= 0x06FF) || (cp >= 0xFB50 && cp <= 0xFDFF) || (cp >= 0xFE70 && cp <= 0xFEFF);
        if (!isArabic) {
            out.push(String.fromCodePoint(cp));
            i += cp > 0xFFFF ? 2 : 1;
            continue;
        }
        let end = i;
        while (end < input.length) {
            const ec = input.codePointAt(end);
            const arabic = (ec >= 0x0600 && ec <= 0x06FF) || (ec >= 0xFB50 && ec <= 0xFDFF) || (ec >= 0xFE70 && ec <= 0xFEFF) || ec === 0x20;
            if (!arabic)
                break;
            end += ec > 0xFFFF ? 2 : 1;
        }
        out.push(shapeRun(input.slice(i, end)));
        i = end;
    }
    return out.join('');
}
function shapeRun(run) {
    const cps = [];
    for (const ch of run)
        cps.push(ch.codePointAt(0));
    const shaped = [];
    for (let i = 0; i < cps.length; i++) {
        const cp = cps[i];
        if (isTransparent(cp) || !SHAPE_MAP.has(cp)) {
            shaped.push(cp);
            continue;
        }
        if (cp === 0x0644) {
            let j = i + 1;
            while (j < cps.length && isTransparent(cps[j]))
                j++;
            const next = j < cps.length ? cps[j] : -1;
            if (next in LAM_ALEF_LIGATURES) {
                const prevJoins = hasJoinLeftBefore(cps, i);
                const [iso, fin] = LAM_ALEF_LIGATURES[next];
                shaped.push(prevJoins ? fin : iso);
                for (let k = i + 1; k < j; k++)
                    shaped.push(cps[k]);
                i = j;
                continue;
            }
        }
        const forms = SHAPE_MAP.get(cp);
        const left = hasJoinLeftBefore(cps, i);
        const right = hasJoinRightAfter(cps, i);
        const canL = canJoinLeft(cp);
        const canR = canJoinRight(cp);
        let form = 0;
        if (left && canR && right && canL)
            form = 2;
        else if (left && canR)
            form = 3;
        else if (right && canL)
            form = 1;
        const picked = forms[form] ?? forms[0];
        shaped.push(picked);
    }
    const atoms = [];
    let i = 0;
    while (i < shaped.length) {
        if (isDigit(shaped[i])) {
            let end = i;
            while (end < shaped.length && isDigit(shaped[end]))
                end++;
            atoms.push(String.fromCodePoint(...shaped.slice(i, end)));
            i = end;
        }
        else {
            atoms.push(String.fromCodePoint(shaped[i]));
            i++;
        }
    }
    atoms.reverse();
    return atoms.join('');
}
function isDigit(cp) {
    return (cp >= 0x0030 && cp <= 0x0039) || (cp >= 0x0660 && cp <= 0x0669) || (cp >= 0x06F0 && cp <= 0x06F9);
}
function hasJoinLeftBefore(cps, idx) {
    for (let i = idx - 1; i >= 0; i--) {
        const cp = cps[i];
        if (isTransparent(cp))
            continue;
        return canJoinLeft(cp);
    }
    return false;
}
function hasJoinRightAfter(cps, idx) {
    for (let i = idx + 1; i < cps.length; i++) {
        const cp = cps[i];
        if (isTransparent(cp))
            continue;
        return canJoinRight(cp);
    }
    return false;
}
//# sourceMappingURL=arabic-shape.js.map