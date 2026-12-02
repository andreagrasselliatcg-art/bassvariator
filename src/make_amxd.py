"""Genera il device Max for Live (MIDI Effect) BassVariator.amxd + .maxpat di riserva."""
import json, struct, sys

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
SCALES = ["Maggiore", "Minore naturale", "Dorica", "Frigia", "Lidia", "Misolidia", "Locria",
          "Minore armonica", "Minore melodica", "Pentatonica magg.", "Pentatonica min.", "Blues"]
STYLES = ["Misto", "Note alternative", "Ottave", "Arpeggio", "Walking", "Sincopato + ghost",
          "Fill a fine frase", "Semplifica", "Solo in scala"]

boxes, lines = [], []
_id = [0]


def box(**kw):
    _id[0] += 1
    oid = "obj-%d" % _id[0]
    b = {"id": oid}
    b.update(kw)
    boxes.append({"box": b})
    return oid


def line(src, dst, outlet=0, inlet=0):
    lines.append({"patchline": {"source": [src, outlet], "destination": [dst, inlet]}})


def obj(text, x, y, ni, no, ot, w=120):
    return box(maxclass="newobj", text=text, numinlets=ni, numoutlets=no, outlettype=ot,
               patching_rect=[x, y, w, 22])


def comment(text, prect):
    return box(maxclass="comment", text=text, numinlets=1, numoutlets=0,
               patching_rect=[prect[0] + 600, prect[1], prect[2], prect[3]],
               presentation=1, presentation_rect=prect, fontsize=10.0)


def menu(name, items, init, prect, px, py):
    return box(maxclass="live.menu", varname=name, parameter_enable=1, numinlets=1, numoutlets=3,
               outlettype=["", "", "float"], patching_rect=[px, py, prect[2], 15],
               presentation=1, presentation_rect=prect,
               saved_attribute_attributes={"valueof": {
                   "parameter_enum": items, "parameter_longname": name, "parameter_shortname": name,
                   "parameter_type": 2, "parameter_mmax": len(items) - 1,
                   "parameter_initial_enable": 1, "parameter_initial": [init]}})


def numbox(name, lo, hi, init, prect, px, py):
    return box(maxclass="live.numbox", varname=name, parameter_enable=1, numinlets=1, numoutlets=2,
               outlettype=["", "float"], patching_rect=[px, py, prect[2], 15],
               presentation=1, presentation_rect=prect,
               saved_attribute_attributes={"valueof": {
                   "parameter_longname": name, "parameter_shortname": name, "parameter_type": 1,
                   "parameter_mmin": lo, "parameter_mmax": hi,
                   "parameter_initial_enable": 1, "parameter_initial": [init]}})


def dial(name, init, prect, px, py):
    return box(maxclass="live.dial", varname=name, parameter_enable=1, numinlets=1, numoutlets=2,
               outlettype=["", "float"], patching_rect=[px, py, 44, 48],
               presentation=1, presentation_rect=prect,
               saved_attribute_attributes={"valueof": {
                   "parameter_longname": name, "parameter_shortname": name, "parameter_type": 0,
                   "parameter_mmin": 0.0, "parameter_mmax": 100.0, "parameter_unitstyle": 5,
                   "parameter_initial_enable": 1, "parameter_initial": [init]}})


def button(name, label, prect, px, py):
    return box(maxclass="live.text", varname=name, text=label, texton=label, mode=0,
               parameter_enable=1, numinlets=1, numoutlets=2, outlettype=["", ""],
               patching_rect=[px, py, prect[2], 18], presentation=1, presentation_rect=prect,
               saved_attribute_attributes={"valueof": {
                   "parameter_enum": ["val1", "val2"], "parameter_longname": name,
                   "parameter_shortname": name, "parameter_type": 2, "parameter_mmax": 1,
                   "parameter_invisible": 1}})


# --- motore ---
js = obj("js BassVariator_Ableton.js", 30, 420, 1, 2, ["", ""], 200)
ld = obj("live.thisdevice", 30, 380, 1, 3, ["bang", "int", "int"])
line(ld, js)
mi = obj("midiin", 300, 380, 1, 1, ["int"], 60)
mo = obj("midiout", 300, 420, 1, 0, [], 60)
line(mi, mo)

col = [8, 128, 248, 368]
# riga 1
comment("Tonica", [col[0], 4, 110, 16])
comment("Scala", [col[1], 4, 110, 16])
comment("Tonalita' da", [col[2], 4, 110, 16])
comment("Stile", [col[3], 4, 140, 16])
ctrls = [
    (menu("Tonica", NOTE_NAMES, 9, [col[0], 20, 110, 15], 30, 40), "root"),
    (menu("Scala", SCALES, 1, [col[1], 20, 110, 15], 150, 40), "scale"),
    (menu("Origine", ["Manuale", "Auto (dalla clip)", "Scala del Set (L12)"], 0, [col[2], 20, 110, 15], 270, 40), "keysrc"),
    (menu("Stile", STYLES, 0, [col[3], 20, 140, 15], 390, 40), "style"),
]
# riga 2
comment("Quantita'", [col[0], 44, 60, 16])
comment("Variazione", [col[1], 44, 110, 16])
comment("Suddivisione", [col[2], 44, 110, 16])
comment("Ottava", [col[3], 44, 110, 16])
ctrls += [
    (dial("Quantita", 50.0, [col[0], 58, 44, 48], 30, 140), "amount"),
    (numbox("Variazione", 1, 999, 1, [col[1], 60, 60, 15], 150, 140), "seed"),
    (menu("Suddivisione", ["1/8", "1/16"], 1, [col[2], 60, 60, 15], 270, 140), "grid"),
    (numbox("Ottava", -2, 2, 0, [col[3], 60, 50, 15], 390, 140), "octave"),
]
# riga 3 - pulsanti
ctrls += [
    (button("NuovaClip", "Nuova clip", [col[1], 88, 110, 20], 30, 240), "generate"),
    (button("Sostituisci", "Sostituisci", [col[2], 88, 110, 20], 150, 240), "replace"),
    (button("Ripristina", "Ripristina", [col[3], 88, 70, 20], 270, 240), "restore"),
    (button("Rileva", "Rileva", [col[3] + 74, 88, 66, 20], 390, 240), "detect"),
]
for i, (cid, msg) in enumerate(ctrls):
    px = 30 + (i % 4) * 120
    py = 300 + (i // 4) * 0
    pre = obj("prepend " + msg, px, 330 - (i // 4) * 0 + (i // 4) * 0, 1, 1, [""], 100)
    # sposta i prepend in colonne distinte
    boxes[-1]["box"]["patching_rect"] = [30 + i * 75, 300 + (i % 2) * 26, 72, 22]
    line(cid, pre)
    line(pre, js)

seedbox = ctrls[5][0]
line(js, seedbox, 0, 0)

status = box(maxclass="message", text="Apri una clip MIDI e premi 'Nuova clip'", numinlets=2, numoutlets=1,
             outlettype=[""], patching_rect=[30, 470, 400, 22], presentation=1,
             presentation_rect=[8, 116, 500, 20], fontsize=10.0)
line(js, status, 1, 0)

patch = {"patcher": {
    "fileversion": 1,
    "appversion": {"major": 8, "minor": 1, "revision": 0, "architecture": "x64", "modernui": 1},
    "classnamespace": "box",
    "rect": [80, 80, 1100, 560],
    "openinpresentation": 1,
    "default_fontsize": 10.0, "default_fontface": 0, "default_fontname": "Arial Bold",
    "gridonopen": 1, "gridsize": [8.0, 8.0],
    "boxes": boxes, "lines": lines,
    "dependency_cache": [{"name": "BassVariator_Ableton.js", "type": "TEXT", "implicit": 1}],
    "latency": 0, "is_mpe": 0, "external_mpe_tuning_enabled": 0,
    "minimum_live_version": "", "minimum_max_version": "", "platform_compatibility": 0,
    "autosave": 0
}}

out_dir = sys.argv[1]
data = json.dumps(patch, indent=1).encode("utf-8")
with open(out_dir + "/BassVariator.maxpat", "wb") as f:
    f.write(data)
ptch = data + b"\x00"
header = b"ampf" + struct.pack("<I", 4) + b"mmmm" + b"meta" + struct.pack("<I", 4) + struct.pack("<I", 0) \
    + b"ptch" + struct.pack("<I", len(ptch))
with open(out_dir + "/BassVariator.amxd", "wb") as f:
    f.write(header + ptch)
print("ok", len(boxes), "oggetti,", len(lines), "connessioni")
