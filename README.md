# Cosmic Atlas

[Open the interactive site](https://wangjia7.github.io/cosmic-atlas/) · [Academic homepage](https://wangjia7.github.io/)

Jiaqi Wang’s interactive portfolio in English and Chinese. Explore how cosmic structures change with density threshold, compare cosmological constraints, follow collaborations between papers and listen to a galaxy spectrum.

- [Cosmology](https://wangjia7.github.io/cosmic-atlas/#research) uses measurements and simulation results from the papers cited beside each figure. The two-dimensional persistence demo uses a synthetic field.
- [AI](https://wangjia7.github.io/cosmic-atlas/#ai) illustrates how a signal propagates through a network.
- [Science & Art](https://wangjia7.github.io/cosmic-atlas/#studio) includes *Tidal Nocturne*, a sonification of the rebinned spectrum of DESI DR1 target 39627785483847652. [DESI acknowledgments](https://data.desi.lbl.gov/doc/acknowledgments/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Philosophy](https://wangjia7.github.io/cosmic-atlas/#ideas) explores questions about scientific judgment and inference.

The animated backgrounds are illustrations. Map outlines are from [Natural Earth](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). Font licenses are included in `assets/fonts/`.

## Local preview

Run `python3 -m http.server 8000 --bind 127.0.0.1` in the repository root and visit [localhost](http://127.0.0.1:8000/). No build step is needed. GitHub Pages serves the root of the `main` branch.

## Editing

Edit the markup in `src/index.html` and the individual CSS and JavaScript files in `assets/`. Run `python3 build.py` and commit the generated `index.html` and `assets/chapters.js` with the sources. The page includes the styles and interactive index, so it can render while the chapter bundle downloads.

When adding text, install `fonttools[woff]` in a Python environment and run `python3 build.py --fonts` to refresh the WOFF2 subsets from the original fonts. Commit the regenerated fonts as well. The player requests the recording only on the first play action.
