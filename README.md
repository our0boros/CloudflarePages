# Pantheon

A personal research atlas. In **Forma Urbis**, a six-sided Sudoku sits in a terraced square. The first shared digit connects a broken street that leads to ExperienceCompiler. Scroll down over the map to restore forced digits, or scroll up to undo automatic entries. On touchscreens, use the slider or the **Advance** and **Rewind** buttons. Manual entries survive rewinding. The work index and CV are available without playing.

## Run

```sh
python3 -m http.server 8767 --bind 127.0.0.1 --directory public
node tests/surface.mjs
```

## Layout

- `public/assets/atlas/` contains six cached canvas faces and a CSS 3D cube with 386 distinct surface cells. In a new puzzle, the first restored cell has multiple candidates on each of its two faces, with one digit in common. The default view is fixed and auto-rotation is optional.
- `public/assets/atlas/city/` contains 42 depth-sorted building groups and the street layout. The four research sites have fixed locations across puzzles. Restoring cells changes layer opacity without redrawing the whole city. The puzzle seed, manual entries and rewind history travel together when returning to the atlas in the same tab.
- `public/projects/`: standalone ExperienceCompiler and MosaicPFN sites, including the papers.
- `public/about/`, `public/work/`, `public/writing/`, `public/gadgets/`, `public/archive/`: CV, research index, notes, tools and operator files.
- `design/`: original temple illustration and `bake-city.py`, the offline city renderer (Python + Pillow). The prebuilt city assets are included; no build step is needed.

Cloudflare Pages: connect the GitHub branch containing this layout, set framework to **None**, leave the build command empty and set the output directory to **public**.
