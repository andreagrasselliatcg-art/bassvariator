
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
