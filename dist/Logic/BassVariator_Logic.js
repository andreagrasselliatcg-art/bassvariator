// Bass Variator v1.0 - Logic Pro Scripter. Incolla tutto questo testo nell'editor di Scripter e premi 'Run Script'.
// ============================================================
//  BASS VARIATOR - motore comune (ES5, compatibile Max js / browser / Logic)
//  Genera giri di basso alternativi restando nella tonalita' scelta.
// ============================================================
var BV = {};

BV.NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

BV.SCALES = [
    { name: "Maggiore", iv: [0, 2, 4, 5, 7, 9, 11] },
    { name: "Minore naturale", iv: [0, 2, 3, 5, 7, 8, 10] },
    { name: "Dorica", iv: [0, 2, 3, 5, 7, 9, 10] },
    { name: "Frigia", iv: [0, 1, 3, 5, 7, 8, 10] },
    { name: "Lidia", iv: [0, 2, 4, 6, 7, 9, 11] },
    { name: "Misolidia", iv: [0, 2, 4, 5, 7, 9, 10] },
    { name: "Locria", iv: [0, 1, 3, 5, 6, 8, 10] },
    { name: "Minore armonica", iv: [0, 2, 3, 5, 7, 8, 11] },
    { name: "Minore melodica", iv: [0, 2, 3, 5, 7, 9, 11] },
    { name: "Pentatonica magg.", iv: [0, 2, 4, 7, 9] },
    { name: "Pentatonica min.", iv: [0, 3, 5, 7, 10] },
    { name: "Blues", iv: [0, 3, 5, 6, 7, 10] }
];

// id interni degli stili (l'ordine e' quello dei menu)
BV.STYLES = ["mix", "alt", "octave", "arp", "walking", "sync", "fill", "simplify", "snap"];
BV.STYLE_NAMES = ["Misto", "Note alternative", "Ottave", "Arpeggio", "Walking", "Sincopato + ghost",
    "Fill a fine frase", "Semplifica", "Solo in scala"];

BV.GRIDS = [0.5, 0.25]; // 1/8, 1/16 (in beat = semiminime)
BV.GRID_NAMES = ["1/8", "1/16"];

// ---------- RNG deterministico (stesso seed = stesso giro) ----------
BV.rng = function (seed) {
    var a = (seed * 2654435761) >>> 0;
    return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        var t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
};
if (!Math.imul) {
    Math.imul = function (a, b) {
        var ah = (a >>> 16) & 0xffff, al = a & 0xffff, bh = (b >>> 16) & 0xffff, bl = b & 0xffff;
        return ((al * bl) + (((ah * bl + al * bh) << 16) >>> 0) | 0);
    };
}

// ---------- Teoria ----------
BV.Key = function (root, iv) {
    this.root = ((root % 12) + 12) % 12;
    this.iv = iv;
    this.pcs = [];
    for (var i = 0; i < 12; i++) this.pcs.push(false);
    for (var j = 0; j < iv.length; j++) this.pcs[(this.root + iv[j]) % 12] = true;
};
BV.Key.prototype.inScale = function (p) { return this.pcs[((p % 12) + 12) % 12]; };
// nota della scala piu' vicina (a parita' preferisce la nota sotto)
BV.Key.prototype.snap = function (p) {
    if (this.inScale(p)) return p;
    for (var d = 1; d < 7; d++) {
        if (this.inScale(p - d)) return p - d;
        if (this.inScale(p + d)) return p + d;
    }
    return p;
};
// sposta di n gradi della scala (n positivo = su)
BV.Key.prototype.step = function (p, n) {
    var q = this.snap(p);
    var dir = n > 0 ? 1 : -1, k = Math.abs(n);
    while (k > 0) {
        q += dir;
        if (this.inScale(q)) k--;
    }
    return q;
};
// accordo diatonico costruito sulla nota: [fondamentale, terza, quinta, ottava]
BV.Key.prototype.chord = function (p) {
    var r = this.snap(p), third, fifth;
    if (this.inScale(r + 4) && !this.inScale(r + 3)) third = r + 4;
    else if (this.inScale(r + 3)) third = r + 3;
    else if (this.inScale(r + 4)) third = r + 4;
    else third = this.step(r, 1);
    if (this.inScale(r + 7)) fifth = r + 7;
    else if (this.inScale(r + 6)) fifth = r + 6;
    else if (this.inScale(r + 8)) fifth = r + 8;
    else fifth = this.step(r, 2);
    return [r, third, fifth, r + 12];
};

// ---------- Riconoscimento tonalita' (Krumhansl-Schmuckler) ----------
BV.detectKey = function (notes) {
    var MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
    var MIN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
    var h = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], i, n = 0;
    for (i = 0; i < notes.length; i++) { h[notes[i].pitch % 12] += Math.max(0.1, notes[i].dur); n++; }
    if (n === 0) return { root: 0, scale: 0, score: 0 };
    function corr(a, b) {
        var ma = 0, mb = 0, k, num = 0, da = 0, db = 0;
        for (k = 0; k < 12; k++) { ma += a[k]; mb += b[k]; }
        ma /= 12; mb /= 12;
        for (k = 0; k < 12; k++) { num += (a[k] - ma) * (b[k] - mb); da += (a[k] - ma) * (a[k] - ma); db += (b[k] - mb) * (b[k] - mb); }
        return da && db ? num / Math.sqrt(da * db) : 0;
    }
    var best = { root: 0, scale: 0, score: -9 };
    for (var r = 0; r < 12; r++) {
        var rot = [];
        for (i = 0; i < 12; i++) rot.push(h[(i + r) % 12]);
        var cM = corr(rot, MAJ), cm = corr(rot, MIN);
        if (cM > best.score) best = { root: r, scale: 0, score: cM };
        if (cm > best.score) best = { root: r, scale: 1, score: cm };
    }
    return best;
};

// ---------- Utility ----------
BV.clone = function (n) { return { pitch: n.pitch, start: n.start, dur: n.dur, vel: n.vel }; };
BV.sortNotes = function (arr) { arr.sort(function (a, b) { return a.start - b.start || a.pitch - b.pitch; }); return arr; };
BV.isDownbeat = function (t, bar) { var m = t % bar; return m < 0.01 || bar - m < 0.01; };

// ============================================================
//  GENERATORE
//  notes: [{pitch, start, dur, vel}] (start/dur in beat)
//  o: {root, scale (indice), style (indice o id), amount 0..1, seed, grid (beat),
//      length (beat), barLen (beat, default 4), octave (-2..2), keepOriginal (0..1)}
// ============================================================
BV.generate = function (notesIn, o) {
    var key = new BV.Key(o.root, BV.SCALES[o.scale || 0].iv);
    var style = typeof o.style === "number" ? BV.STYLES[o.style] : (o.style || "mix");
    var amount = o.amount === undefined ? 0.5 : o.amount;
    var grid = o.grid || 0.25;
    var bar = o.barLen || 4;
    var rnd = BV.rng((o.seed || 1) * 7919 + 13);
    var i, notes = [];
    for (i = 0; i < notesIn.length; i++) {
        var c = BV.clone(notesIn[i]);
        c.pitch = key.snap(c.pitch) + 12 * (o.octave || 0);
        notes.push(c);
    }
    BV.sortNotes(notes);
    if (!notes.length) return [];
    var len = o.length || 0;
    for (i = 0; i < notes.length; i++) len = Math.max(len, notes[i].start + notes[i].dur);
    len = Math.ceil(len / bar - 0.001) * bar;

    // registro: si resta nella zona del basso originale
    var lo = 127, hi = 0;
    for (i = 0; i < notes.length; i++) { lo = Math.min(lo, notes[i].pitch); hi = Math.max(hi, notes[i].pitch); }
    lo = Math.max(lo - 5, 12); hi = Math.max(hi + 12, lo + 19);
    function fold(p) {
        while (p > hi) p -= 12;
        while (p < lo) p += 12;
        return p;
    }
    function nextOf(k) {
        if (k + 1 < notes.length) return notes[k + 1];
        var f = BV.clone(notes[0]); f.start += len; return f; // giro in loop
    }
    function mk(p, s, d, v) { return { pitch: fold(p), start: s, dur: d, vel: Math.max(1, Math.min(127, Math.round(v))) }; }

    // --- trasformazioni per singola nota ---
    var T = {};
    T.keep = function (n) { return [BV.clone(n)]; };
    T.alt = function (n, nx, r) {
        var strength = BV.isDownbeat(n.start, bar) ? 0.35 : 1; // il primo tempo tiene la fondamentale
        if (r() > amount * strength) return [BV.clone(n)];
        var ch = key.chord(n.pitch);
        var opts = [ch[1], ch[2], n.pitch + 12, n.pitch - 12, key.step(n.pitch, 1), key.step(n.pitch, -1)];
        return [mk(opts[Math.floor(r() * opts.length)], n.start, n.dur, n.vel)];
    };
    T.octave = function (n, nx, r) {
        if (r() > amount) return [BV.clone(n)];
        var g = Math.max(grid, 0.25), out = [], k = 0, t;
        var gap = Math.min(n.dur, nx.start - n.start);
        if (gap < g * 1.5) return [mk(n.pitch + (r() < 0.5 ? 12 : -12), n.start, n.dur, n.vel)];
        var up = n.pitch + 12 <= hi;
        for (t = n.start; t < n.start + gap - 0.001; t += g, k++)
            out.push(mk(k % 2 ? n.pitch + (up ? 12 : -12) : n.pitch, t, g * 0.85, k % 2 ? n.vel * 0.85 : n.vel));
        return out;
    };
    T.arp = function (n, nx, r) {
        if (r() > amount) return [BV.clone(n)];
        var g = grid, gap = Math.min(Math.max(n.dur, g), nx.start - n.start);
        if (gap < g * 1.5) return [BV.clone(n)];
        var ch = key.chord(n.pitch), pats = [[0, 1, 2, 3], [0, 2, 3, 2], [0, 2, 1, 2], [0, 3, 2, 1], [0, 0, 2, 3]];
        var pat = pats[Math.floor(r() * pats.length)], out = [], k = 0, t;
        for (t = n.start; t < n.start + gap - 0.001; t += g, k++)
            out.push(mk(ch[pat[k % 4]], t, g * 0.9, k ? n.vel * 0.9 : n.vel));
        return out;
    };
    T.walking = function (n, nx, r) {
        var gap = nx.start - n.start;
        if (gap < 0.99 || r() > amount) return [BV.clone(n)];
        var slots = Math.floor(gap + 0.001), out = [], target = key.snap(nx.pitch);
        var dirUp = target >= n.pitch;
        var approach = key.step(target, dirUp ? -1 : 1);
        if (slots === 1) { // solo nota di avvicinamento nell'ultimo ottavo
            out.push(mk(n.pitch, n.start, gap - 0.5, n.vel));
            out.push(mk(approach, n.start + gap - 0.5, 0.45, n.vel * 0.9));
            return out;
        }
        // passi diatonici verso la nota successiva, a semiminime
        var startDeg = 0, tmp = n.pitch, totalSteps = 0, guard = 0;
        while (tmp !== key.snap(approach) && guard++ < 24) { tmp = key.step(tmp, dirUp ? 1 : -1); totalSteps++; }
        for (var s = 0; s < slots; s++) {
            var p;
            if (s === 0) p = n.pitch;
            else if (s === slots - 1) p = approach;
            else {
                var frac = s / (slots - 1);
                p = key.step(n.pitch, (dirUp ? 1 : -1) * Math.round(frac * totalSteps));
                if (totalSteps === 0) p = key.chord(n.pitch)[1 + (s % 2)];
            }
            out.push(mk(p, n.start + s, 0.9, s === 0 ? n.vel : n.vel * 0.88));
        }
        return out;
    };
    T.sync = function (n, nx, r) {
        var out = [], c = BV.clone(n), gap = nx.start - n.start;
        // anticipo di una semicroma (non sul primo tempo)
        if (!BV.isDownbeat(n.start, bar) && r() < amount * 0.5 && n.start >= 0.25) { c.start -= 0.25; c.dur += 0.25; gap += 0.25; }
        if (gap >= 1 && r() < amount) {
            c.dur = Math.min(c.dur, 0.5);
            out.push(c);
            out.push(mk(c.pitch, c.start + 0.75, 0.2, n.vel * 0.45)); // ghost note
            if (gap >= 1.5 && r() < amount) out.push(mk(r() < 0.5 ? c.pitch + 12 : c.pitch, c.start + 1.25, 0.2, n.vel * 0.6));
        } else out.push(c);
        return out;
    };

    var out = [], k, list;
    if (style === "snap") {
        for (k = 0; k < notes.length; k++) out.push(BV.clone(notes[k]));
    } else if (style === "simplify") {
        var kept = [];
        for (k = 0; k < notes.length; k++) {
            var onBeat = Math.abs(notes[k].start - Math.round(notes[k].start)) < 0.02;
            if (k === 0 || onBeat || rnd() > amount) kept.push(BV.clone(notes[k]));
        }
        for (k = 0; k < kept.length; k++) {
            var ns = k + 1 < kept.length ? kept[k + 1].start : len;
            kept[k].dur = Math.max(kept[k].dur, (ns - kept[k].start) * 0.92);
        }
        out = kept;
    } else if (style === "fill") {
        out = notes.map(BV.clone);
    } else {
        var pool = ["alt", "octave", "arp", "walking", "sync", "keep"];
        var barStyle = {};
        for (k = 0; k < notes.length; k++) {
            var st = style;
            if (style === "mix") {
                var b = Math.floor(notes[k].start / bar);
                if (barStyle[b] === undefined) {
                    var br = BV.rng((o.seed || 1) * 131 + b * 977);
                    barStyle[b] = br() < amount ? pool[Math.floor(br() * (pool.length - 1))] : "keep";
                }
                st = barStyle[b];
            }
            list = T[st](notes[k], nextOf(k), rnd);
            for (i = 0; i < list.length; i++) out.push(list[i]);
        }
    }

    // fill a fine frase (ogni 4 battute; anche nel Misto, con probabilita')
    if (style === "fill" || (style === "mix" && amount > 0.25)) {
        var phrase = bar * 4;
        if (len < phrase) phrase = len;
        for (var pe = phrase; pe <= len + 0.001; pe += phrase) {
            if (style === "mix" && rnd() > amount * 0.8) continue;
            var w = (style === "fill" && amount > 0.6) ? 2 : 1, w0 = pe - w, before = null, after = null;
            var kept2 = [];
            for (i = 0; i < out.length; i++) {
                var nn = out[i];
                if (nn.start >= w0 - 0.001 && nn.start < pe - 0.001) continue;
                if (nn.start < w0 && nn.start + nn.dur > w0) nn.dur = w0 - nn.start;
                kept2.push(nn);
            }
            for (i = 0; i < kept2.length; i++) {
                if (kept2[i].start < w0) before = kept2[i];
                else if (!after && kept2[i].start >= pe - 0.001) after = kept2[i];
            }
            if (!before) before = notes[0];
            var tgt = after ? after.pitch : notes[0].pitch;
            var steps = Math.round(w / 0.25), up = rnd() < 0.5, base = before.pitch;
            if (Math.abs(tgt - base) > 2) up = tgt > base;
            var startP = key.step(tgt, up ? -steps : steps);
            if (Math.abs(startP - base) > 14) startP = base;
            for (i = 0; i < steps; i++) {
                var fp = i === steps - 1 ? key.step(tgt, up ? -1 : 1) : key.step(startP, up ? i : -i);
                if (i % 4 === 2 && rnd() < 0.3) fp = before.pitch; // piccola variazione ritmica
                kept2.push(mk(fp, w0 + i * 0.25, 0.22, (i % 2 ? 0.75 : 0.95) * before.vel));
            }
            out = kept2;
        }
    }

    // pulizia: monofonico, dentro la lunghezza, niente sovrapposizioni
    BV.sortNotes(out);
    var clean = [];
    for (i = 0; i < out.length; i++) {
        var x = out[i];
        if (x.start < 0) x.start = 0;
        if (x.start >= len - 0.001) continue;
        if (x.start + x.dur > len) x.dur = len - x.start;
        var prev = clean[clean.length - 1];
        if (prev && Math.abs(prev.start - x.start) < 0.01) { if (x.vel > prev.vel) clean[clean.length - 1] = x; continue; }
        if (prev && prev.start + prev.dur > x.start) prev.dur = Math.max(0.05, x.start - prev.start - 0.01);
        x.pitch = Math.max(0, Math.min(127, x.pitch));
        x.start = Math.round(x.start * 10000) / 10000;
        x.dur = Math.round(x.dur * 10000) / 10000;
        clean.push(x);
    }
    return clean;
};

// ============================================================
//  BASS VARIATOR per LOGIC PRO (Scripter MIDI FX) - tempo reale
//  Logic Pro X 10.0 e successivi, Logic Pro 11, MainStage 3
// ============================================================
var NeedsTimingInfo = true;
var ResetParameterDefaults = false;

var LOGIC_STYLES = ["mix", "alt", "octave", "arp", "sync", "snap"];
var LOGIC_STYLE_NAMES = ["Misto", "Note alternative", "Ottave", "Arpeggio", "Sincopato + ghost", "Solo in scala"];
var REPEAT_BARS = [1, 2, 4, 8, 0];

var scaleNames = [];
for (var si = 0; si < BV.SCALES.length; si++) scaleNames.push(BV.SCALES[si].name);

var PluginParameters = [
    { name: "Tonica", type: "menu", valueStrings: BV.NOTE_NAMES, defaultValue: 9 },
    { name: "Scala", type: "menu", valueStrings: scaleNames, defaultValue: 1 },
    { name: "Rileva tonalita", type: "menu", valueStrings: ["Manuale", "Auto (impara dalle note)"], defaultValue: 0 },
    { name: "Stile", type: "menu", valueStrings: LOGIC_STYLE_NAMES, defaultValue: 0 },
    { name: "Quantita", type: "lin", minValue: 0, maxValue: 100, numberOfSteps: 100, defaultValue: 50, unit: "%" },
    { name: "Variazione", type: "lin", minValue: 1, maxValue: 128, numberOfSteps: 127, defaultValue: 1 },
    { name: "Suddivisione", type: "menu", valueStrings: BV.GRID_NAMES, defaultValue: 1 },
    { name: "Ripeti giro ogni", type: "menu", valueStrings: ["1 battuta", "2 battute", "4 battute", "8 battute", "Mai"], defaultValue: 2 },
    { name: "Ottava", type: "lin", minValue: -2, maxValue: 2, numberOfSteps: 4, defaultValue: 0 },
    { name: "Proteggi primo tempo", type: "checkbox", defaultValue: 1 }
];

var P = [9, 1, 0, 0, 50, 1, 1, 2, 0, 1];
function ParameterChanged(i, v) { P[i] = v; }

var voices = {};
var hist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], histCount = 0;
var liveCounter = 0;

function currentKey() {
    var root = Math.round(P[0]), sc = Math.round(P[1]);
    if (Math.round(P[2]) === 1 && histCount >= 8) {
        var pseudo = [];
        for (var i = 0; i < 12; i++) if (hist[i] > 0) pseudo.push({ pitch: i, dur: hist[i] });
        var d = BV.detectKey(pseudo);
        root = d.root; sc = d.scale;
    }
    return new BV.Key(root, BV.SCALES[sc].iv);
}

function hashSeed(a, b, c) {
    var h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791);
    return (h >>> 0) % 2147483647 + 1;
}

function clampPitch(p) { while (p > 108) p -= 12; while (p < 12) p += 12; return p; }

function HandleMIDI(e) {
    if (e instanceof NoteOn && e.velocity > 0) { startVoice(e); return; }
    if (e instanceof NoteOff || (e instanceof NoteOn && e.velocity === 0)) { stopVoice(e); return; }
    e.send();
}

function startVoice(e) {
    var info = GetTimingInfo();
    var vk = e.channel * 128 + e.pitch;
    if (voices[vk]) killVoice(voices[vk]);

    hist[e.pitch % 12] += 1; histCount++;
    var key = currentKey();
    var base = clampPitch(key.snap(e.pitch) + 12 * Math.round(P[8]));
    var meter = info.meterNumerator || 4;
    var playing = info.playing && e.beatPos !== undefined;
    var beat = playing ? e.beatPos - 1 : null; // 0 = inizio battuta 1
    var seed = Math.round(P[5]);
    var rep = REPEAT_BARS[Math.round(P[7])];
    var pos = beat === null ? (liveCounter++) : (rep ? beat % (rep * meter) : beat);
    var r = BV.rng(hashSeed(seed, Math.round(pos * 96), e.pitch % 12));
    var amount = P[4] / 100;
    var style = LOGIC_STYLES[Math.round(P[3])];
    if (style === "mix") {
        var barIdx = beat === null ? Math.floor(pos / 4) : Math.floor(pos / meter);
        var br = BV.rng(hashSeed(seed, barIdx, 7));
        var pool = ["alt", "octave", "arp", "sync", "keep"];
        style = br() < amount ? pool[Math.floor(br() * (pool.length - 1))] : "keep";
    }
    var downbeat = beat !== null && ((beat % meter) < 0.01 || meter - (beat % meter) < 0.01);
    var strength = (downbeat && P[9]) ? 0.35 : 1;
    var apply = style !== "snap" && style !== "keep" && r() < amount * strength;
    // senza trasporto in play gli stili ritmici diventano "note alternative"
    if (!playing && (style === "octave" || style === "arp" || style === "sync")) style = "alt";

    var v = { key: vk, ch: e.channel, vel: e.velocity, sounding: [], gen: null, idx: 0, next: 0, step: 0.25, start: beat };

    if (!apply || style === "alt") {
        var p = base;
        if (apply) {
            var ch = key.chord(base);
            var opts = [ch[1], ch[2], base + 12, base - 12, key.step(base, 1), key.step(base, -1)];
            p = opts[Math.floor(r() * opts.length)];
        }
        v.single = clampPitch(p);
        var on = new NoteOn(e); on.pitch = v.single; on.send();
        v.sounding.push(v.single);
        voices[vk] = v;
        return;
    }

    var grid = BV.GRIDS[Math.round(P[6])];
    v.step = grid;
    if (style === "octave") {
        var dir = base + 12 <= 60 ? 12 : -12;
        v.gen = function (k) { return { pitch: k % 2 ? base + dir : base, vel: k % 2 ? v.vel * 0.85 : v.vel, len: 1 }; };
    } else if (style === "arp") {
        var chord = key.chord(base);
        var pats = [[0, 1, 2, 3], [0, 2, 3, 2], [0, 2, 1, 2], [0, 3, 2, 1], [0, 0, 2, 3]];
        var pat = pats[Math.floor(r() * pats.length)];
        v.gen = function (k) { return { pitch: chord[pat[k % 4]], vel: k ? v.vel * 0.9 : v.vel, len: 1 }; };
    } else if (style === "sync") {
        v.step = 0.25;
        var g1 = r() < 0.8, g2 = r() < amount, up = r() < 0.5;
        v.gen = function (k) {
            if (k === 0) return { pitch: base, vel: v.vel, len: 2 };
            if (k === 3 && g1) return { pitch: base, vel: v.vel * 0.45, len: 0.8 };
            if (k === 5 && g2) return { pitch: up ? base + 12 : base, vel: v.vel * 0.6, len: 0.8 };
            if (k === 7 && g1 && g2) return { pitch: base, vel: v.vel * 0.45, len: 0.8 };
            return null;
        };
    }
    voices[vk] = v;
    emitStep(v, 0, e.beatPos);
    v.idx = 1;
    v.next = e.beatPos + v.step;
}

function emitStep(v, k, atBeat) {
    var s = v.gen(k);
    if (!s) return;
    var on = new NoteOn();
    on.channel = v.ch;
    on.pitch = clampPitch(Math.round(s.pitch));
    on.velocity = Math.max(1, Math.min(127, Math.round(s.vel)));
    on.sendAtBeat(atBeat);
    var off = new NoteOff(on);
    off.sendAtBeat(atBeat + v.step * s.len * 0.9);
    v.sounding.push(on.pitch);
    if (v.sounding.length > 8) v.sounding.shift();
}

function ProcessMIDI() {
    var info = GetTimingInfo();
    if (!info.playing) return;
    for (var k in voices) {
        var v = voices[k];
        if (!v.gen) continue;
        // salto di posizione (cycle/locate): riallinea
        if (v.next > info.blockEndBeat + 8 || v.next < info.blockStartBeat - 8) { v.next = info.blockStartBeat; }
        var guard = 0;
        while (v.next < info.blockEndBeat && guard++ < 64) {
            if (v.next >= info.blockStartBeat - 0.0001) emitStep(v, v.idx, v.next);
            v.idx++;
            v.next += v.step;
        }
    }
}

function killVoice(v) {
    for (var i = 0; i < v.sounding.length; i++) {
        var off = new NoteOff();
        off.channel = v.ch; off.pitch = v.sounding[i]; off.velocity = 0;
        off.send();
    }
    delete voices[v.key];
}

function stopVoice(e) {
    var v = voices[e.channel * 128 + e.pitch];
    if (!v) { e.send(); return; }
    killVoice(v);
}

function Reset() {
    for (var k in voices) killVoice(voices[k]);
    voices = {};
}
