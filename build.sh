#!/bin/sh
cd "$(dirname "$0")"
{ echo "// Bass Variator v1.0 - Logic Pro Scripter. Incolla tutto questo testo nell'editor di Scripter e premi 'Run Script'."; cat src/core.js src/logic_part.js; } > dist/Logic/BassVariator_Logic.js
{ echo "// Bass Variator v1.0 - motore per il device Max for Live BassVariator.amxd (tienilo nella stessa cartella)"; cat src/core.js src/ableton_part.js; } > dist/Ableton/BassVariator_Ableton.js
python3 src/make_amxd.py dist/Ableton
python3 - <<'PY'
core=open('src/core.js').read()
html=open('src/web_template.html').read().replace('/*__CORE__*/',core)
open('dist/Web/BassVariator_Web.html','w').write(html)
PY
