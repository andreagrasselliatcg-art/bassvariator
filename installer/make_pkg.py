#!/usr/bin/env python3
"""Costruisce BassVariator-1.0.pkg (installer flat macOS) senza strumenti Apple.

Scrive a mano i formati: cpio "odc" (Payload/Scripts), BOM (Bom) e xar (il .pkg).
Uso: python3 installer/make_pkg.py   (dalla radice del repository, dopo build.sh)
"""
import gzip, hashlib, io, os, struct, sys, time, zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "release", "BassVariator-1.0.pkg")
PKG_ID = "com.bassvariator.pkg"
VERSION = "1.0"
MTIME = int(time.time())

# ---------------------------------------------------------------- contenuti
def rd(p):
    with open(os.path.join(ROOT, p), "rb") as f:
        return f.read()

USAGE = """BASS VARIATOR 1.0 - cosa e' stato installato

ABLETON LIVE (serve Max for Live)
  Il device e' in: User Library > Presets > MIDI Effects > Max MIDI Effect > Bass Variator
  Nel browser di Live: Places > User Library, oppure cerca "BassVariator".
  Trascinalo sulla traccia del basso, apri una clip MIDI e premi "Nuova clip".

LOGIC PRO (Logic Pro X 10.0 o successivo)
  1. Sulla traccia del basso: MIDI FX > Scripter
  2. Open Script in Editor, cancella tutto, incolla il contenuto di BassVariator_Logic.js
     (aprilo con TextEdit, Cmd+A, Cmd+C)
  3. Run Script, poi salva il preset (Save As... "Bass Variator"): da quel momento lo ritrovi sempre.

STRUMENTO WEB (qualsiasi DAW e versione)
  Apri BassVariator_Web.html con Chrome o Safari e trascinaci il .mid del basso.

Guida completa: LEGGIMI.md
"""

FILES = [  # (percorso nel payload, dati, permessi)
    ("Bass Variator/Ableton/BassVariator.amxd", rd("dist/Ableton/BassVariator.amxd"), 0o644),
    ("Bass Variator/Ableton/BassVariator_Ableton.js", rd("dist/Ableton/BassVariator_Ableton.js"), 0o644),
    ("Bass Variator/Ableton/BassVariator.maxpat", rd("dist/Ableton/BassVariator.maxpat"), 0o644),
    ("Bass Variator/Logic/BassVariator_Logic.js", rd("dist/Logic/BassVariator_Logic.js"), 0o644),
    ("Bass Variator/BassVariator_Web.html", rd("dist/Web/BassVariator_Web.html"), 0o644),
    ("Bass Variator/LEGGIMI.md", rd("README.md"), 0o644),
    ("Bass Variator/Come usare.txt", USAGE.encode("utf-8"), 0o644),
]

POSTINSTALL = r'''#!/bin/bash
# Copia i file nella cartella dell'utente collegato (installer gira come root)
SRC="/Library/Application Support/Bass Variator"
U=$(/usr/bin/stat -f%Su /dev/console)
if [ -z "$U" ] || [ "$U" = "root" ] || [ "$U" = "loginwindow" ]; then exit 0; fi
H=$(/usr/bin/dscl . -read "/Users/$U" NFSHomeDirectory 2>/dev/null | /usr/bin/awk '{print $2}')
[ -d "$H" ] || H="/Users/$U"
as_user() { /usr/bin/sudo -u "$U" "$@"; }

# Ableton: User Library predefinita (o quella indicata in Library.cfg)
UL="$H/Music/Ableton/User Library"
for CFG in "$H"/Library/Preferences/Ableton/Live*/Library.cfg; do
  [ -f "$CFG" ] || continue
  P=$(/usr/bin/grep -A3 '<UserLibrary>' "$CFG" | /usr/bin/sed -n 's/.*<ProjectPath Value="\([^"]*\)".*/\1/p' | /usr/bin/head -1)
  if [ -n "$P" ] && [ -d "$P/User Library" ]; then UL="$P/User Library"; fi
done
DEST="$UL/Presets/MIDI Effects/Max MIDI Effect/Bass Variator"
as_user /bin/mkdir -p "$DEST"
as_user /bin/cp -f "$SRC/Ableton/BassVariator.amxd" "$SRC/Ableton/BassVariator_Ableton.js" "$DEST/"

# Cartella con tutto in Musica
MUS="$H/Music/Bass Variator"
as_user /bin/mkdir -p "$MUS"
as_user /bin/cp -Rf "$SRC/." "$MUS/"
as_user /usr/bin/open "$MUS" >/dev/null 2>&1 &
exit 0
'''

WELCOME = """<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{font:13px -apple-system,Helvetica,sans-serif;line-height:1.5}h2{margin:0 0 8px}</style></head><body>
<h2>Bass Variator 1.0</h2>
<p>Crea giri di basso alternativi dal tuo MIDI, sempre in tonalità con il progetto.</p>
<p>L'installer copierà:</p>
<ul>
<li><b>Ableton Live</b>: il device Max for Live nella tua User Library (MIDI Effects &gt; Max MIDI Effect &gt; Bass Variator).</li>
<li><b>Logic Pro</b>: lo script per Scripter nella cartella Musica &gt; Bass Variator.</li>
<li><b>Strumento web</b> per qualsiasi DAW e la guida, nella stessa cartella.</li>
</ul>
<p>Alla fine si aprirà la cartella con le istruzioni ("Come usare.txt").</p>
</body></html>"""

CONCLUSION = """<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{font:13px -apple-system,Helvetica,sans-serif;line-height:1.5}h2{margin:0 0 8px}</style></head><body>
<h2>Fatto!</h2>
<p><b>Ableton:</b> riapri Live (o aggiorna il browser) e cerca "BassVariator" nella User Library.</p>
<p><b>Logic:</b> MIDI FX &gt; Scripter &gt; Open Script in Editor, incolla BassVariator_Logic.js da Musica &gt; Bass Variator, Run Script e salva il preset.</p>
<p>Le istruzioni complete sono in Musica &gt; Bass Variator &gt; Come usare.txt.</p>
</body></html>"""

# ---------------------------------------------------------------- cpio odc
def cpio(entries):
    """entries: lista di (nome, mode, dati|None)"""
    out = io.BytesIO()
    ino = 1
    for name, mode, data in entries + [("TRAILER!!!", 0, b"")]:
        data = data or b""
        nb = name.encode("utf-8") + b"\0"
        hdr = "070707%06o%06o%06o%06o%06o%06o%06o%011o%06o%011o" % (
            0, ino if name != "TRAILER!!!" else 0, mode, 0, 80 if name != "TRAILER!!!" else 0,
            1 if name != "TRAILER!!!" else 1, 0, MTIME, len(nb), len(data))
        out.write(hdr.encode("ascii") + nb + data)
        ino += 1
    return out.getvalue()

# ---------------------------------------------------------------- crc cksum POSIX
_T = []
for i in range(256):
    c = i << 24
    for _ in range(8):
        c = ((c << 1) ^ 0x04C11DB7) if c & 0x80000000 else (c << 1)
    _T.append(c & 0xFFFFFFFF)

def cksum(data):
    c = 0
    for b in data:
        c = ((c << 8) ^ _T[((c >> 24) ^ b) & 0xFF]) & 0xFFFFFFFF
    n = len(data)
    while n:
        c = ((c << 8) ^ _T[((c >> 24) ^ (n & 0xFF)) & 0xFF]) & 0xFFFFFFFF
        n >>= 8
    return (~c) & 0xFFFFFFFF

# ---------------------------------------------------------------- BOM
def bom(entries):
    """entries: lista di (path relativo con './', mode, dati|None) incluso '.'"""
    blocks = [b""]  # blocco 0 = nullo

    def add(data):
        blocks.append(data)
        return len(blocks) - 1

    ids = {}
    path_idx = []
    for i, (path, mode, data) in enumerate(entries):
        pid = i + 1
        ids[path] = pid
        isdir = data is None
        info2 = struct.pack(">BBHHIIIIBII", 2 if isdir else 1, 1, 3, mode & 0xFFFF, 0, 80, MTIME,
                            0 if isdir else len(data), 1, 0 if isdir else cksum(data), 0)
        b2 = add(info2)
        b1 = add(struct.pack(">II", pid, b2))
        parent = 0 if path == "." else ids[os.path.dirname(path) or "."]
        name = os.path.basename(path) if path != "." else "."
        bf = add(struct.pack(">I", parent) + name.encode("utf-8") + b"\0")
        path_idx.append((b1, bf))

    def tree(paths_block, count, bsize=4096):
        return add(b"tree" + struct.pack(">IIIIB", 1, paths_block, bsize, count, 0))

    leaf = struct.pack(">HHII", 1, len(path_idx), 0, 0) + b"".join(struct.pack(">II", a, b) for a, b in path_idx)
    paths_tree = tree(add(leaf), len(path_idx))
    empty = lambda: add(struct.pack(">HHII", 1, 0, 0, 0))
    hl_tree = tree(empty(), 0)
    size64 = tree(empty(), 0, 128)
    vtree = tree(empty(), 0, 128)
    vindex = add(struct.pack(">IIIB", 1, vtree, 0, 0))
    bominfo = add(struct.pack(">III", 1, len(entries), 1) + struct.pack(">IIII", 0, 0, 0, 0))

    vars_ = [("BomInfo", bominfo), ("Paths", paths_tree), ("HLIndex", hl_tree), ("VIndex", vindex), ("Size64", size64)]
    varsdata = struct.pack(">I", len(vars_)) + b"".join(struct.pack(">IB", idx, len(n)) + n.encode() for n, idx in vars_)

    body = io.BytesIO()
    pos = 512
    addrs = []
    for b in blocks:
        if not b:
            addrs.append((0, 0)); continue
        addrs.append((pos, len(b)))
        body.write(b); pos += len(b)
    vars_off = pos
    body.write(varsdata); pos += len(varsdata)
    index = struct.pack(">I", len(addrs)) + b"".join(struct.pack(">II", a, l) for a, l in addrs) + struct.pack(">I", 0)
    index_off = pos
    body.write(index)
    header = b"BOMStore" + struct.pack(">IIIIII", 1, len(blocks) - 1, index_off, len(index), vars_off, len(varsdata))
    return header.ljust(512, b"\0") + body.getvalue()

# ---------------------------------------------------------------- xar
def xar(tree_items):
    """tree_items: lista di (nome, dati) o (nome, [figli]) per le cartelle."""
    heap = io.BytesIO()
    heap.write(b"\0" * 20)  # spazio per lo sha1 del TOC
    fid = [0]

    def esc(s):
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")

    def node(name, content):
        fid[0] += 1
        x = '<file id="%d"><name>%s</name>' % (fid[0], esc(name))
        if isinstance(content, list):
            x += "<type>directory</type>" + "".join(node(n, c) for n, c in content)
        else:
            off = heap.tell(); heap.write(content)
            h = hashlib.sha1(content).hexdigest()
            x += ('<type>file</type><data><length>%d</length><offset>%d</offset><size>%d</size>'
                  '<encoding style="application/octet-stream"/>'
                  '<archived-checksum style="sha1">%s</archived-checksum>'
                  '<extracted-checksum style="sha1">%s</extracted-checksum></data>'
                  '<mode>0644</mode>') % (len(content), off - 0, len(content), h, h)
        return x + "</file>"

    files = "".join(node(n, c) for n, c in tree_items)
    toc = ('<?xml version="1.0" encoding="UTF-8"?>\n<xar><toc><checksum style="sha1"><offset>0</offset>'
           '<size>20</size></checksum><creation-time>%s</creation-time>%s</toc></xar>') % (
        time.strftime("%Y-%m-%dT%H:%M:%S", time.gmtime(MTIME)), files)
    tocz = zlib.compress(toc.encode("utf-8"), 9)
    hb = bytearray(heap.getvalue())
    hb[0:20] = hashlib.sha1(tocz).digest()
    header = struct.pack(">IHHQQI", 0x78617221, 28, 1, len(tocz), len(toc.encode("utf-8")), 1)
    return header + tocz + bytes(hb)

# ---------------------------------------------------------------- assemblaggio
def main():
    entries = [(".", 0o40755, None)]
    dirs = set()
    for p, _, _ in FILES:
        d = os.path.dirname(p)
        while d:
            dirs.add(d); d = os.path.dirname(d)
    allp = sorted([("./" + d, 0o40755, None) for d in dirs] + [("./" + p, 0o100000 | m, data) for p, data, m in FILES],
                  key=lambda e: e[0])
    entries += allp
    payload = gzip.compress(cpio(entries), 9, mtime=0)
    scripts = gzip.compress(cpio([(".", 0o40755, None), ("./postinstall", 0o100755, POSTINSTALL.encode())]), 9, mtime=0)
    nfiles = len(entries)
    kb = sum(len(d) for _, d, _ in FILES) // 1024 + 1
    pkginfo = ('<?xml version="1.0" encoding="utf-8"?>\n'
               '<pkg-info overwrite-permissions="true" relocatable="false" identifier="%s" postinstall-action="none" '
               'version="%s" format-version="2" generator-version="bassvariator" install-location="/Library/Application Support" auth="root">\n'
               '  <payload numberOfFiles="%d" installKBytes="%d"/>\n  <bundle-version/>\n  <upgrade-bundle/>\n'
               '  <update-bundle/>\n  <atomic-update-bundle/>\n  <strict-identifier/>\n  <relocate/>\n'
               '  <scripts>\n    <postinstall file="./postinstall"/>\n  </scripts>\n</pkg-info>\n') % (PKG_ID, VERSION, nfiles, kb)
    dist = ('<?xml version="1.0" encoding="utf-8"?>\n<installer-gui-script minSpecVersion="1">\n'
            '  <title>Bass Variator</title>\n  <welcome file="welcome.html" mime-type="text/html"/>\n'
            '  <conclusion file="conclusion.html" mime-type="text/html"/>\n'
            '  <options customize="never" require-scripts="false" hostArchitectures="x86_64,arm64"/>\n'
            '  <domains enable_anywhere="false" enable_currentUserHome="false" enable_localSystem="true"/>\n'
            '  <pkg-ref id="%s"/>\n  <choices-outline>\n    <line choice="default">\n      <line choice="%s"/>\n'
            '    </line>\n  </choices-outline>\n  <choice id="default"/>\n'
            '  <choice id="%s" visible="false">\n    <pkg-ref id="%s"/>\n  </choice>\n'
            '  <pkg-ref id="%s" version="%s" onConclusion="none" installKBytes="%d">#BassVariator.pkg</pkg-ref>\n'
            '</installer-gui-script>\n') % (PKG_ID, PKG_ID, PKG_ID, PKG_ID, PKG_ID, VERSION, kb)
    data = xar([
        ("Distribution", dist.encode("utf-8")),
        ("Resources", [("welcome.html", WELCOME.encode("utf-8")), ("conclusion.html", CONCLUSION.encode("utf-8"))]),
        ("BassVariator.pkg", [
            ("PackageInfo", pkginfo.encode("utf-8")),
            ("Bom", bom(entries)),
            ("Payload", payload),
            ("Scripts", scripts),
        ]),
    ])
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "wb") as f:
        f.write(data)
    print("ok", OUT, len(data), "byte,", nfiles, "voci nel payload")

if __name__ == "__main__":
    main()
