{
 "patcher": {
  "fileversion": 1,
  "appversion": {
   "major": 8,
   "minor": 1,
   "revision": 0,
   "architecture": "x64",
   "modernui": 1
  },
  "classnamespace": "box",
  "rect": [
   80,
   80,
   1100,
   560
  ],
  "openinpresentation": 1,
  "default_fontsize": 10.0,
  "default_fontface": 0,
  "default_fontname": "Arial Bold",
  "gridonopen": 1,
  "gridsize": [
   8.0,
   8.0
  ],
  "boxes": [
   {
    "box": {
     "id": "obj-1",
     "maxclass": "newobj",
     "text": "js BassVariator_Ableton.js",
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      ""
     ],
     "patching_rect": [
      30,
      420,
      200,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-2",
     "maxclass": "newobj",
     "text": "live.thisdevice",
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "bang",
      "int",
      "int"
     ],
     "patching_rect": [
      30,
      380,
      120,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-3",
     "maxclass": "newobj",
     "text": "midiin",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      "int"
     ],
     "patching_rect": [
      300,
      380,
      60,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-4",
     "maxclass": "newobj",
     "text": "midiout",
     "numinlets": 1,
     "numoutlets": 0,
     "outlettype": [],
     "patching_rect": [
      300,
      420,
      60,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-5",
     "maxclass": "comment",
     "text": "Tonica",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      608,
      4,
      110,
      16
     ],
     "presentation": 1,
     "presentation_rect": [
      8,
      4,
      110,
      16
     ],
     "fontsize": 10.0
    }
   },
   {
    "box": {
     "id": "obj-6",
     "maxclass": "comment",
     "text": "Scala",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      728,
      4,
      110,
      16
     ],
     "presentation": 1,
     "presentation_rect": [
      128,
      4,
      110,
      16
     ],
     "fontsize": 10.0
    }
   },
   {
    "box": {
     "id": "obj-7",
     "maxclass": "comment",
     "text": "Tonalita' da",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      848,
      4,
      110,
      16
     ],
     "presentation": 1,
     "presentation_rect": [
      248,
      4,
      110,
      16
     ],
     "fontsize": 10.0
    }
   },
   {
    "box": {
     "id": "obj-8",
     "maxclass": "comment",
     "text": "Stile",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      968,
      4,
      140,
      16
     ],
     "presentation": 1,
     "presentation_rect": [
      368,
      4,
      140,
      16
     ],
     "fontsize": 10.0
    }
   },
   {
    "box": {
     "id": "obj-9",
     "maxclass": "live.menu",
     "varname": "Tonica",
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      "float"
     ],
     "patching_rect": [
      30,
      40,
      110,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      8,
      20,
      110,
      15
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_enum": [
        "C",
        "C#",
        "D",
        "D#",
        "E",
        "F",
        "F#",
        "G",
        "G#",
        "A",
        "A#",
        "B"
       ],
       "parameter_longname": "Tonica",
       "parameter_shortname": "Tonica",
       "parameter_type": 2,
       "parameter_mmax": 11,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        9
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-10",
     "maxclass": "live.menu",
     "varname": "Scala",
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      "float"
     ],
     "patching_rect": [
      150,
      40,
      110,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      128,
      20,
      110,
      15
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_enum": [
        "Maggiore",
        "Minore naturale",
        "Dorica",
        "Frigia",
        "Lidia",
        "Misolidia",
        "Locria",
        "Minore armonica",
        "Minore melodica",
        "Pentatonica magg.",
        "Pentatonica min.",
        "Blues"
       ],
       "parameter_longname": "Scala",
       "parameter_shortname": "Scala",
       "parameter_type": 2,
       "parameter_mmax": 11,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        1
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-11",
     "maxclass": "live.menu",
     "varname": "Origine",
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      "float"
     ],
     "patching_rect": [
      270,
      40,
      110,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      248,
      20,
      110,
      15
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_enum": [
        "Manuale",
        "Auto (dalla clip)",
        "Scala del Set (L12)"
       ],
       "parameter_longname": "Origine",
       "parameter_shortname": "Origine",
       "parameter_type": 2,
       "parameter_mmax": 2,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        0
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-12",
     "maxclass": "live.menu",
     "varname": "Stile",
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      "float"
     ],
     "patching_rect": [
      390,
      40,
      140,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      368,
      20,
      140,
      15
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_enum": [
        "Misto",
        "Note alternative",
        "Ottave",
        "Arpeggio",
        "Walking",
        "Sincopato + ghost",
        "Fill a fine frase",
        "Semplifica",
        "Solo in scala"
       ],
       "parameter_longname": "Stile",
       "parameter_shortname": "Stile",
       "parameter_type": 2,
       "parameter_mmax": 8,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        0
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-13",
     "maxclass": "comment",
     "text": "Quantita'",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      608,
      44,
      60,
      16
     ],
     "presentation": 1,
     "presentation_rect": [
      8,
      44,
      60,
      16
     ],
     "fontsize": 10.0
    }
   },
   {
    "box": {
     "id": "obj-14",
     "maxclass": "comment",
     "text": "Variazione",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      728,
      44,
      110,
      16
     ],
     "presentation": 1,
     "presentation_rect": [
      128,
      44,
      110,
      16
     ],
     "fontsize": 10.0
    }
   },
   {
    "box": {
     "id": "obj-15",
     "maxclass": "comment",
     "text": "Suddivisione",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      848,
      44,
      110,
      16
     ],
     "presentation": 1,
     "presentation_rect": [
      248,
      44,
      110,
      16
     ],
     "fontsize": 10.0
    }
   },
   {
    "box": {
     "id": "obj-16",
     "maxclass": "comment",
     "text": "Ottava",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      968,
      44,
      110,
      16
     ],
     "presentation": 1,
     "presentation_rect": [
      368,
      44,
      110,
      16
     ],
     "fontsize": 10.0
    }
   },
   {
    "box": {
     "id": "obj-17",
     "maxclass": "live.dial",
     "varname": "Quantita",
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      "float"
     ],
     "patching_rect": [
      30,
      140,
      44,
      48
     ],
     "presentation": 1,
     "presentation_rect": [
      8,
      58,
      44,
      48
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_longname": "Quantita",
       "parameter_shortname": "Quantita",
       "parameter_type": 0,
       "parameter_mmin": 0.0,
       "parameter_mmax": 100.0,
       "parameter_unitstyle": 5,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        50.0
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-18",
     "maxclass": "live.numbox",
     "varname": "Variazione",
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      "float"
     ],
     "patching_rect": [
      150,
      140,
      60,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      128,
      60,
      60,
      15
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_longname": "Variazione",
       "parameter_shortname": "Variazione",
       "parameter_type": 1,
       "parameter_mmin": 1,
       "parameter_mmax": 999,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        1
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-19",
     "maxclass": "live.menu",
     "varname": "Suddivisione",
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      "float"
     ],
     "patching_rect": [
      270,
      140,
      60,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      248,
      60,
      60,
      15
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_enum": [
        "1/8",
        "1/16"
       ],
       "parameter_longname": "Suddivisione",
       "parameter_shortname": "Suddivisione",
       "parameter_type": 2,
       "parameter_mmax": 1,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        1
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-20",
     "maxclass": "live.numbox",
     "varname": "Ottava",
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      "float"
     ],
     "patching_rect": [
      390,
      140,
      50,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      368,
      60,
      50,
      15
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_longname": "Ottava",
       "parameter_shortname": "Ottava",
       "parameter_type": 1,
       "parameter_mmin": -2,
       "parameter_mmax": 2,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        0
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-21",
     "maxclass": "live.text",
     "varname": "NuovaClip",
     "text": "Nuova clip",
     "texton": "Nuova clip",
     "mode": 0,
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      ""
     ],
     "patching_rect": [
      30,
      240,
      110,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      128,
      88,
      110,
      20
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_enum": [
        "val1",
        "val2"
       ],
       "parameter_longname": "NuovaClip",
       "parameter_shortname": "NuovaClip",
       "parameter_type": 2,
       "parameter_mmax": 1,
       "parameter_invisible": 1
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-22",
     "maxclass": "live.text",
     "varname": "Sostituisci",
     "text": "Sostituisci",
     "texton": "Sostituisci",
     "mode": 0,
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      ""
     ],
     "patching_rect": [
      150,
      240,
      110,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      248,
      88,
      110,
      20
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_enum": [
        "val1",
        "val2"
       ],
       "parameter_longname": "Sostituisci",
       "parameter_shortname": "Sostituisci",
       "parameter_type": 2,
       "parameter_mmax": 1,
       "parameter_invisible": 1
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-23",
     "maxclass": "live.text",
     "varname": "Ripristina",
     "text": "Ripristina",
     "texton": "Ripristina",
     "mode": 0,
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      ""
     ],
     "patching_rect": [
      270,
      240,
      70,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      368,
      88,
      70,
      20
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_enum": [
        "val1",
        "val2"
       ],
       "parameter_longname": "Ripristina",
       "parameter_shortname": "Ripristina",
       "parameter_type": 2,
       "parameter_mmax": 1,
       "parameter_invisible": 1
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-24",
     "maxclass": "live.text",
     "varname": "Rileva",
     "text": "Rileva",
     "texton": "Rileva",
     "mode": 0,
     "parameter_enable": 1,
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      ""
     ],
     "patching_rect": [
      390,
      240,
      66,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      442,
      88,
      66,
      20
     ],
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_enum": [
        "val1",
        "val2"
       ],
       "parameter_longname": "Rileva",
       "parameter_shortname": "Rileva",
       "parameter_type": 2,
       "parameter_mmax": 1,
       "parameter_invisible": 1
      }
     }
    }
   },
   {
    "box": {
     "id": "obj-25",
     "maxclass": "newobj",
     "text": "prepend root",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      30,
      300,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-26",
     "maxclass": "newobj",
     "text": "prepend scale",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      105,
      326,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-27",
     "maxclass": "newobj",
     "text": "prepend keysrc",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      180,
      300,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-28",
     "maxclass": "newobj",
     "text": "prepend style",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      255,
      326,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-29",
     "maxclass": "newobj",
     "text": "prepend amount",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      330,
      300,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-30",
     "maxclass": "newobj",
     "text": "prepend seed",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      405,
      326,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-31",
     "maxclass": "newobj",
     "text": "prepend grid",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      480,
      300,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-32",
     "maxclass": "newobj",
     "text": "prepend octave",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      555,
      326,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-33",
     "maxclass": "newobj",
     "text": "prepend generate",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      630,
      300,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-34",
     "maxclass": "newobj",
     "text": "prepend replace",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      705,
      326,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-35",
     "maxclass": "newobj",
     "text": "prepend restore",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      780,
      300,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-36",
     "maxclass": "newobj",
     "text": "prepend detect",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      855,
      326,
      72,
      22
     ]
    }
   },
   {
    "box": {
     "id": "obj-37",
     "maxclass": "message",
     "text": "Apri una clip MIDI e premi 'Nuova clip'",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      30,
      470,
      400,
      22
     ],
     "presentation": 1,
     "presentation_rect": [
      8,
      116,
      500,
      20
     ],
     "fontsize": 10.0
    }
   }
  ],
  "lines": [
   {
    "patchline": {
     "source": [
      "obj-2",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-3",
      0
     ],
     "destination": [
      "obj-4",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-9",
      0
     ],
     "destination": [
      "obj-25",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-25",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-10",
      0
     ],
     "destination": [
      "obj-26",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-26",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-11",
      0
     ],
     "destination": [
      "obj-27",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-27",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-12",
      0
     ],
     "destination": [
      "obj-28",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-28",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-17",
      0
     ],
     "destination": [
      "obj-29",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-29",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-18",
      0
     ],
     "destination": [
      "obj-30",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-30",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-19",
      0
     ],
     "destination": [
      "obj-31",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-31",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-20",
      0
     ],
     "destination": [
      "obj-32",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-32",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-21",
      0
     ],
     "destination": [
      "obj-33",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-33",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-22",
      0
     ],
     "destination": [
      "obj-34",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-34",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-23",
      0
     ],
     "destination": [
      "obj-35",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-35",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-24",
      0
     ],
     "destination": [
      "obj-36",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-36",
      0
     ],
     "destination": [
      "obj-1",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-1",
      0
     ],
     "destination": [
      "obj-18",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "obj-1",
      1
     ],
     "destination": [
      "obj-37",
      0
     ]
    }
   }
  ],
  "dependency_cache": [
   {
    "name": "BassVariator_Ableton.js",
    "type": "TEXT",
    "implicit": 1
   }
  ],
  "latency": 0,
  "is_mpe": 0,
  "external_mpe_tuning_enabled": 0,
  "minimum_live_version": "",
  "minimum_max_version": "",
  "platform_compatibility": 0,
  "autosave": 0
 }
}