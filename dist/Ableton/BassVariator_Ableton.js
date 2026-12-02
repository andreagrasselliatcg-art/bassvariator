// Bass Variator v1.0 - motore per il device Max for Live BassVariator.amxd (tienilo nella stessa cartella)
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
//  BASS VARIATOR per ABLETON LIVE (Max for Live) - lavora sulle clip MIDI
//  Live 9/10 (API note classica) e Live 11/12 (API note estesa)
// ============================================================
autowatch = 0;
inlets = 1;
outlets = 2; // 0 -> numero variazione (aggiorna il controllo), 1 -> messaggi di stato

var S = { root: 9, scale: 1, keysrc: 0, style: 0, amount: 0.5, seed: 1, grid: 1, octave: 0 };
var backup = null; // { clipId, notes }

function root(v) { S.root = v | 0; }
function scale(v) { S.scale = v | 0; }
function keysrc(v) { S.keysrc = v | 0; }
function style(v) { S.style = v | 0; }
function amount(v) { S.amount = Math.max(0, Math.min(1, v / 100)); }
function seed(v) { S.seed = Math.max(1, v | 0); }
function grid(v) { S.grid = v | 0; }
function octave(v) { S.octave = v | 0; }

function status(t) { outlet(1, ["set"].concat(t.split(" "))); post("BassVariator: " + t + "\n"); }

function getDetailClip() {
    var c = new LiveAPI("live_set view detail_clip");
    if (!c || c.id == 0) return null;
    if (+c.get("is_midi_clip") !== 1) return null;
    return c;
}

function clipRange(c) {
    var le = +c.get("loop_end"), len = +c.get("length"), em = +c.get("end_marker");
    return Math.max(le || 0, em || 0, len || 0, 4);
}

// ---- lettura note (nuova API -> fallback vecchia) ----
function readNotes(c) {
    var end = clipRange(c) + 64, notes = [], i;
    try {
        var raw = c.call("get_notes_extended", 0, 128, 0, end);
        var d = typeof raw === "string" ? JSON.parse(raw) : JSON.parse(raw.join ? raw.join(" ") : String(raw));
        for (i = 0; i < d.notes.length; i++) {
            var n = d.notes[i];
            if (n.mute) continue;
            notes.push({ pitch: n.pitch, start: n.start_time, dur: n.duration, vel: n.velocity });
        }
        return notes;
    } catch (e) { /* Live 9/10 */ }
    var a = c.call("get_notes", 0, 0, end, 128);
    for (i = 0; i < a.length; i++) {
        if (a[i] === "note") {
            if (+a[i + 5] !== 1) notes.push({ pitch: +a[i + 1], start: +a[i + 2], dur: +a[i + 3], vel: +a[i + 4] });
            i += 5;
        }
    }
    return notes;
}

// ---- scrittura note: sostituisce tutto il contenuto della clip ----
function writeNotes(c, notes) {
    var end = clipRange(c) + 64, i;
    try {
        c.call("remove_notes_extended", 0, 128, 0, end);
        var arr = [];
        for (i = 0; i < notes.length; i++)
            arr.push({ pitch: notes[i].pitch, start_time: notes[i].start, duration: notes[i].dur, velocity: notes[i].vel, mute: 0 });
        if (arr.length) c.call("add_new_notes", { notes: arr });
        return;
    } catch (e) { /* Live 9/10 */ }
    c.call("select_all_notes");
    c.call("replace_selected_notes");
    c.call("notes", notes.length);
    for (i = 0; i < notes.length; i++)
        c.call("note", notes[i].pitch, notes[i].start.toFixed(4), notes[i].dur.toFixed(4), notes[i].vel, 0);
    c.call("done");
}

function resolveKey(notes) {
    if (S.keysrc === 1) {
        var d = BV.detectKey(notes);
        return { root: d.root, scale: d.scale };
    }
    if (S.keysrc === 2) { // scala del Set (Live 12)
        try {
            var set = new LiveAPI("live_set");
            var r = +set.get("root_note");
            var iv = set.get("scale_intervals");
            if (!isNaN(r) && iv && iv.length) {
                var ivs = [];
                for (var i = 0; i < iv.length; i++) ivs.push(+iv[i]);
                var best = -1;
                for (var s = 0; s < BV.SCALES.length; s++) if (BV.SCALES[s].iv.join() === ivs.join()) best = s;
                if (best < 0) { BV.SCALES.push({ name: "Set", iv: ivs }); best = BV.SCALES.length - 1; }
                return { root: r, scale: best };
            }
        } catch (e) { }
        status("Scala del Set non disponibile: uso la tonalita' manuale");
    }
    return { root: S.root, scale: S.scale };
}

function makeVariation(notes, length) {
    var k = resolveKey(notes);
    var res = BV.generate(notes, {
        root: k.root, scale: k.scale, style: S.style, amount: S.amount, seed: S.seed,
        grid: BV.GRIDS[S.grid], length: length, octave: S.octave
    });
    return { notes: res, key: BV.NOTE_NAMES[k.root] + " " + BV.SCALES[k.scale].name };
}

// ---- Sostituisci: riscrive la clip aperta (annullabile con Cmd/Ctrl+Z o "Ripristina") ----
function replace(v) {
    if (v === 0) return;
    var c = getDetailClip();
    if (!c) { status("Apri (doppio clic) una clip MIDI del basso"); return; }
    var notes = (backup && backup.clipId == c.id) ? backup.notes : readNotes(c);
    if (!notes.length) { status("La clip e' vuota"); return; }
    if (!backup || backup.clipId != c.id) backup = { clipId: c.id, notes: notes };
    var r = makeVariation(notes, +c.get("loop_end"));
    writeNotes(c, r.notes);
    status("Variazione " + S.seed + " in " + r.key + " (" + r.notes.length + " note)");
}

// ---- Nuova clip: crea la variazione nel primo slot libero della stessa traccia ----
function generate(v) {
    if (v === 0) return;
    var c = getDetailClip();
    if (!c) { status("Apri (doppio clic) una clip MIDI del basso"); return; }
    var notes = readNotes(c);
    if (!notes.length) { status("La clip e' vuota"); return; }
    var len = +c.get("loop_end");
    var path = String(c.path).replace(/"/g, "");
    var m = path.match(/tracks (\d+)/);
    var trackPath;
    if (m) trackPath = "live_set tracks " + m[1];
    else trackPath = String(new LiveAPI("this_device canonical_parent").path).replace(/"/g, "");
    var track = new LiveAPI(trackPath);
    var nSlots = track.getcount("clip_slots"), slot = null, si;
    for (si = 0; si < nSlots; si++) {
        var cs = new LiveAPI(trackPath + " clip_slots " + si);
        if (+cs.get("has_clip") === 0) { slot = cs; break; }
    }
    if (!slot) {
        status("Nessuno slot libero: aggiungo una scena");
        new LiveAPI("live_set").call("create_scene", -1);
        si = nSlots;
        slot = new LiveAPI(trackPath + " clip_slots " + si);
    }
    slot.call("create_clip", Math.max(len, 1));
    var nc = new LiveAPI(trackPath + " clip_slots " + si + " clip");
    var r = makeVariation(notes, len);
    writeNotes(nc, r.notes);
    try { nc.set("name", "Bass Var " + S.seed + " - " + BV.STYLE_NAMES[S.style]); } catch (e) { }
    status("Creata 'Bass Var " + S.seed + "' (slot " + (si + 1) + ") in " + r.key);
    S.seed++;
    outlet(0, S.seed); // la prossima pressione crea un giro diverso
}

// ---- Ripristina la clip originale dopo "Sostituisci" ----
function restore(v) {
    if (v === 0) return;
    if (!backup) { status("Niente da ripristinare"); return; }
    var c = new LiveAPI("id " + backup.clipId);
    if (!c || c.id == 0) { status("Clip originale non trovata"); return; }
    writeNotes(c, backup.notes);
    backup = null;
    status("Clip originale ripristinata");
}

// ---- Rileva: mostra la tonalita' stimata della clip aperta ----
function detect(v) {
    if (v === 0) return;
    var c = getDetailClip();
    if (!c) { status("Apri una clip MIDI"); return; }
    var d = BV.detectKey(readNotes(c));
    status("Tonalita' stimata: " + BV.NOTE_NAMES[d.root] + " " + BV.SCALES[d.scale].name + " (o relativa)");
}

function bang() { status("Pronto. Apri una clip MIDI e premi 'Nuova clip'"); }
