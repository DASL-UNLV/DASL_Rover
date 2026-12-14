# DASL cable-laying rover website

Run the static site from this folder in WSL2. Python 3 is the only runtime dependency.

```bash
cd ~/dasl_stuff/cable_laying_rover_website
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [localhost:8765](http://localhost:8765/) in your browser. Stop a foreground server with Ctrl+C.

| Path | What to edit |
| --- | --- |
| `index.html` | Overview, sidebar, CAD download links, and illustrated build guide |
| `bom/rover-bom.csv` | Parts list displayed by the site and offered as a download |
| `cad/rover/` | Rover assembly and component models |
| `cad/spool/` | Cable spool assembly and 3D printing files |
| `docs/` | Optional download of the original tutorial PDF |
| `assets/guide/` | Build photos and Fusion and PathPilot screenshots used in the guide |
| `assets/` | Styles, client-side code, and the chassis photo cropped from tutorial page 5 |

Update or add BOM entries directly in the CSV. Keep the column headers so the filters can read the data. When adding a CAD file, add its download link to the CAD section of `index.html`.

The BOM uses tutorial pages 1 and 6. The cut list on page 2 is shown separately because some lengths and quantities differ. The CAD downloads were sourced from local rover and cable spool files. Check the drawing revision before fabrication.
