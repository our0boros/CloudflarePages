# Hongjun Xu — personal site

Static personal website: CV overview, selected work, papers, and standalone
project pages. No framework, no build step, no external fonts or trackers.

## Structure

```
index.html                     landing page
assets/style.css               all styles
assets/personal.jpg            portrait
assets/poster.png              art plate
404.html                       not-found page
_headers                       security headers (Cloudflare Pages)
projects/experiencecompiler/   ExperienceCompiler paper site
projects/mosaicpfn/            MosaicPFN paper site
```

## Local preview

```bash
python3 -m http.server 8765
# http://127.0.0.1:8765/
```

## Deploy on Cloudflare Pages

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git.
2. Pick this repository, branch `main`.
3. Framework preset: **None**. Build command: empty. Output directory: `/`.
4. Deploy. Every push to `main` redeploys automatically.

No environment variables or build tooling are required.
