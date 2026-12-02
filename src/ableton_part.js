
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
