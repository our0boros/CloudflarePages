# Pantheon

A personal research atlas. **Forma Urbis** is an interactive architectural print: a six-sided Sudoku sits above a graphite survey, white marble buildings appear over their own outlines, and a cobalt line records the survey's progress. Scroll down beside the cube to fill forced digits, or scroll up to undo automatic entries. **Advance** and **Rewind** also work on touchscreens. Manual entries survive rewinding. The work index and CV are available without playing.

## Run

```sh
python3 -m http.server 8767 --bind 127.0.0.1 --directory public
node tests/surface.mjs
```

## Layout

- `public/assets/atlas/`: six cached canvas faces, a CSS 3D cube and a surface Sudoku generator. The six standard Sudoku faces share 386 surface cells; removed clues can be recovered in reverse order without guessing. The cube pauses for the pointer or keyboard, resumes when the pointer leaves, and respects the explicit motion switch and reduced-motion preference.
- `public/assets/atlas/city/`: 66 depth-sorted building groups on a terraced island. Five project labels connect to different roofs for each puzzle. Restoring cells changes layer opacity without redrawing the whole city. The puzzle seed, manual entries and rewind history travel together when returning to the atlas in the same tab.
- `public/projects/`: standalone ExperienceCompiler and MosaicPFN sites, including the papers.
- `public/about/`, `public/work/`, `public/writing/`, `public/gadgets/`, `public/archive/`: CV, research index, notes, tools and operator files.
- `design/`: original temple illustration and `bake-city.py`, the offline city renderer (Python + Pillow). The prebuilt city assets are included; no build step is needed.

Cloudflare Pages: connect the GitHub branch containing this layout, set framework to **None**, leave the build command empty and set the output directory to **public**.
