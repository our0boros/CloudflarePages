# Pantheon

A personal research atlas. Turn the cube, select a square and enter a digit to restore the architectural plate. Scroll down beside the cube, or press **Advance**, to follow the forced solution. The work index and CV are available without playing.

## Run

```sh
python3 -m http.server 8767 --bind 127.0.0.1 --directory public
node tests/surface.mjs
```

## Layout

- `public/assets/atlas/`: original architectural print, CSS 3D cube, canvas print restoration and surface Sudoku generator. No WebGL or animation loop. The six standard Sudoku faces share 386 surface cells; removed clues can be recovered in reverse order without guessing.
- `public/projects/`: standalone ExperienceCompiler and MosaicPFN sites, including the papers.
- `public/about/`, `public/work/`, `public/writing/`, `public/gadgets/`, `public/archive/`: CV, research index, notes, tools and operator files.
- `design/`: original full-resolution temple artwork (not served).

Cloudflare Pages: connect the GitHub branch containing this layout, set framework to **None**, leave the build command empty and set the output directory to **public**.
