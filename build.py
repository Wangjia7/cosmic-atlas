"""Build the static GitHub Pages files. Run with --fonts after adding new text."""
import argparse
import base64
import hashlib
import html
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
STYLES = "site atlas coauthors places"
STARTUP = "spectrum envelope nocturne main atlas"
CHAPTERS = "synapses sky study filtration research ideas coauthors places universe"


def bundle(files, suffix):
    sep = "\n;\n" if suffix == "js" else "\n"
    return sep.join((ASSETS / f"{name}.{suffix}").read_text(encoding="utf-8")
                    for name in files.split())


def fonts(text):
    from fontTools import subset
    from fontTools.ttLib import TTFont

    codes = set(map(ord, html.unescape(text))) | set(range(32, 256))
    codes.update(int(match, 16) for match in re.findall(r"\\u([a-fA-F0-9]{4})", text))
    directory = ASSETS / "fonts"
    for source, name in [("LinLibertine_DR_G.ttf", "libertine"), ("sora-variable.ttf", "sora")]:
        options = subset.Options()
        options.layout_features = ["*"]
        # Keep OpenType shaping, variable weights, kerning and hinting.
        options.drop_tables += ["Feat", "Glat", "Gloc", "Silf", "Sill", "FFTM"]
        font = TTFont(directory / source, recalcTimestamp=False)
        cmap = font.getBestCmap()
        widths = {u: font["hmtx"][cmap[u]] for u in codes.intersection(cmap)}
        sub = subset.Subsetter(options=options)
        sub.populate(unicodes=codes)
        sub.subset(font)
        font.flavor = "woff2"
        path = directory / f"{name}.woff2"
        font.save(path)
        check = TTFont(path)
        glyphs = check.getBestCmap()
        if any(check["hmtx"][glyphs[u]] != width for u, width in widths.items()):
            raise ValueError(f"Changed metrics in {name}")
        print(name, len(widths), "characters,", path.stat().st_size, "bytes")


def version(path):
    digest = hashlib.sha256((ROOT / path).read_bytes()).hexdigest()[:12]
    return f"{path}?v={digest}"


def build(refresh_fonts):
    template = (ROOT / "src/index.html").read_text(encoding="utf-8")
    styles = bundle(STYLES, "css").replace('url("fonts/', 'url("assets/fonts/')
    startup = bundle(STARTUP, "js")
    chapters = bundle(CHAPTERS, "js")
    if "</script" in startup.lower() or "</style" in styles.lower():
        raise ValueError("End tag inside inline source")
    output = template.replace("<!-- styles -->", f"<style>\n{styles}</style>")
    output = output.replace("<!-- startup -->", f"<script>\n{startup}</script>")
    mark = base64.b64encode((ASSETS / "mark.svg").read_bytes()).decode("ascii")
    output = output.replace("assets/mark.svg", "data:image/svg+xml;base64," + mark)
    if refresh_fonts:
        fonts(output + chapters)
    (ASSETS / "chapters.js").write_text(chapters, encoding="utf-8")
    for path in ("assets/chapters.js", "assets/fonts/libertine.woff2", "assets/fonts/sora.woff2"):
        output = output.replace(path, version(path))
    (ROOT / "index.html").write_text(output, encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fonts", action="store_true")
    build(parser.parse_args().fonts)
