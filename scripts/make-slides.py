"""
Builds the MapLibre slide decks offered on /brand-assets/:

  public/brand/slides/maplibre-template-{wide|standard}-{dark|light}.pptx   layouts to fill in
  public/brand/slides/maplibre-sample-{wide|standard}-{dark|light}.pptx     the same, filled in

Widescreen is 16:9 (13.33 × 7.5 in), standard is 4:3 (10 × 7.5 in). Headings use the brand
typeface Alata (install it from Google Fonts; PowerPoint falls back to Arial without it), body text
Arial. Photos are frames of the live homepage hero (NASA Blue Marble, © OpenStreetMap contributors
/ OpenMapTiles), captured into scripts/slides/*.png.

Layouts: cover, section, bullets, 2/3/4 columns, 2/3/4 rows, image with caption, figures, quote,
closing, and an appendix of image templates (one image, image and text, two, three and four images)
using screenshots of maplibre.org (scripts/slides/*.png; capture again when the site changes).
Every image in the decks is a PNG; the screenshots have no page background (it is transparent), so
they sit on the slide's own colour. The screenshots are 256-colour PNGs (flat interface colours, small files); the photos are full colour.

Every slide fades in; the content then animates in (fade up, one after another) without a click,
and the full-bleed photos drift slowly (a gentle zoom), like the hero.

Run:  python3 -m venv /tmp/pptvenv && /tmp/pptvenv/bin/pip install python-pptx==1.0.2
      /tmp/pptvenv/bin/python scripts/make-slides.py
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from lxml import etree
from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Emu, Inches, Pt

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / 'scripts' / 'slides'
LOGOS = ROOT / 'public' / 'm' / 'img' / 'maplibre-logos'
OUT = ROOT / 'public' / 'brand' / 'slides'

HEAD = 'Alata'
BODY = 'Arial'


@dataclass(frozen=True)
class Theme:
    name: str
    bg: str
    bg2: str  # cards
    fg: str
    muted: str
    accent: str
    primary: str
    logo: str  # landscape logo PNG for this background
    mark: str  # square mark PNG


DARK = Theme('dark', '111725', '1B2232', 'FFFFFF', 'A1A7B3', '95BEFA', '285DAA',
             'maplibre-logo-light-transparent-bg.png', 'maplibre-logo-square-light-transparent-bg.png')
LIGHT = Theme('light', 'FFFFFF', 'F2F4F8', '111725', '5B6270', '285DAA', '285DAA',
              'maplibre-logo-dark-transparent-bg.png', 'maplibre-logo-square-dark-transparent-bg.png')

SIZES = {'wide': (Inches(13.333), Inches(7.5)), 'standard': (Inches(10), Inches(7.5))}

# ---------------------------------------------------------------- low-level helpers


def rgb(hex_: str) -> RGBColor:
    return RGBColor.from_string(hex_)


def fill_bg(slide, color: str):
    bg = slide.background.fill
    bg.solid()
    bg.fore_color.rgb = rgb(color)


def text(slide, x, y, w, h, value: str | list[str], *, size=18, color='FFFFFF', font=BODY, bold=False,
         align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=1.15, bullets=False, gap=Pt(10)):
    """A text box; a list makes one paragraph per item (with a bullet when asked)."""
    box = slide.shapes.add_textbox(x, y, w, h)
    tf = box.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    items = value if isinstance(value, list) else [value]
    for i, item in enumerate(items):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        if i:
            p.space_before = gap
        run = p.add_run()
        run.text = item
        f = run.font
        f.size = Pt(size)
        f.name = font
        f.bold = bold
        f.color.rgb = rgb(color)
        if font == HEAD:
            # Without Alata installed, fall back to a sans-serif (not Times): mark it as a Swiss face.
            latin = run._r.get_or_add_rPr().find(qn('a:latin'))
            latin.set('pitchFamily', '34')
            latin.set('charset', '0')
            latin.set('panose', '00000500000000000000')
        if bullets:
            pPr = p._p.get_or_add_pPr()
            pPr.set('marL', str(Emu(Inches(0.3))))
            pPr.set('indent', str(-Emu(Inches(0.3))))
            bu_clr = etree.SubElement(pPr, qn('a:buClr'))
            etree.SubElement(bu_clr, qn('a:srgbClr')).set('val', '95BEFA' if color == 'FFFFFF' else '285DAA')
            etree.SubElement(pPr, qn('a:buFont')).set('typeface', 'Arial')
            etree.SubElement(pPr, qn('a:buChar')).set('char', '•')
    return box


def rect(slide, x, y, w, h, color: str, *, radius: float | None = None, alpha: int | None = None):
    shape = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE, x, y, w, h)
    shape.line.fill.background()
    shape.fill.solid()
    shape.fill.fore_color.rgb = rgb(color)
    shape.shadow.inherit = False
    if radius:
        shape.adjustments[0] = radius
    if alpha is not None:
        clr = shape.fill._xPr.find(qn('a:solidFill')).find(qn('a:srgbClr'))
        etree.SubElement(clr, qn('a:alpha')).set('val', str(alpha * 1000))
    return shape


def photo(slide, name: str, x, y, w, h, focus_x=0.5):
    """A photo cropped to fill the box ('cover'), keeping `focus_x` (0 left … 1 right) in view."""
    path = IMG / f'{name}.png'
    iw, ih = Image.open(path).size
    pic = slide.shapes.add_picture(str(path), x, y, w, h)
    box_ratio, img_ratio = w / h, iw / ih
    if img_ratio > box_ratio:  # too wide: crop the sides
        keep = box_ratio / img_ratio
        left = (1 - keep) * focus_x
        pic.crop_left, pic.crop_right = left, 1 - keep - left
    else:  # too tall: crop top and bottom evenly
        keep = img_ratio / box_ratio
        pic.crop_top = pic.crop_bottom = (1 - keep) / 2
    return pic


def faded_photo(slide, name: str, w, h, focus_x, stops: list[tuple[int, int]], color=(11, 15, 24)):
    """
    A full-bleed photo with a left-to-right fade to `color` baked into the image (stops are
    position %, opacity %), so the text side reads well in every viewer, including those that
    ignore transparent gradients.
    """
    src = Image.open(IMG / f'{name}.png').convert('RGB')
    iw, ih = src.size
    ratio = w / h
    if iw / ih > ratio:
        cw = int(ih * ratio)
        left = int((iw - cw) * focus_x)
        src = src.crop((left, 0, left + cw, ih))
    else:
        ch = int(iw / ratio)
        top = (ih - ch) // 2
        src = src.crop((0, top, iw, top + ch))
    src = src.resize((1920, int(1920 / ratio)), Image.LANCZOS)
    mask = Image.new('L', src.size)
    px = mask.load()
    for x in range(src.size[0]):
        pos = x / (src.size[0] - 1) * 100
        for (p0, o0), (p1, o1) in zip(stops, stops[1:]):
            if p0 <= pos <= p1:
                o = o0 + (o1 - o0) * ((pos - p0) / (p1 - p0 or 1))
                break
        for y in range(src.size[1]):
            px[x, y] = int(o / 100 * 255)
    out = Image.composite(Image.new('RGB', src.size, color), src, mask)
    path = Path('/tmp') / f'mlslide-{name}-{round(ratio, 3)}-{abs(hash(tuple(stops)))}.png'
    out.save(path, optimize=True)  # full colour: the fades and the night sky would band in 256 colours
    return slide.shapes.add_picture(str(path), 0, 0, w, h)


def fit(slide, name: str, x, y, w, h):
    """A screenshot scaled to fit inside the box whole ('contain'), centred: interface images are never cropped."""
    path = IMG / f'{name}.png'
    iw, ih = Image.open(path).size
    scale = min(w / iw, h / ih)
    pw, ph = int(iw * scale), int(ih * scale)
    return slide.shapes.add_picture(str(path), x + (w - pw) // 2, y + (h - ph) // 2, pw, ph)


def logo(slide, file: str, x, y, h):
    return slide.shapes.add_picture(str(LOGOS / file), x, y, height=h)


# ---------------------------------------------------------------- animation (raw PresentationML)

P = 'http://schemas.openxmlformats.org/presentationml/2006/main'
EFFECT_MS = 700  # one entrance
STAGGER = 120  # between shapes of the same group
OVERLAP = 250  # the next group starts this much before the previous one ends


def transition(slide, kind='fade'):
    """Slide transition: a slow fade (or push from the right). Goes right after <p:clrMapOvr>."""
    sld = slide._element
    tr = etree.Element(qn('p:transition'), spd='slow')
    if kind == 'push':
        etree.SubElement(tr, qn('p:push'), dir='l')
    else:
        etree.SubElement(tr, qn('p:fade'))
    anchor = sld.find(qn('p:clrMapOvr'))
    (anchor if anchor is not None else sld.find(qn('p:cSld'))).addnext(tr)


def animate(slide, steps: list[tuple[str, list]]):
    """
    Entrance and emphasis effects that start by themselves, in order ("after previous").
    Each step is (effect, shapes): 'fade-up' fades and rises in, 'fade' fades in, 'drift' slowly
    zooms a photo to 108% over 12 s (it runs alongside the following steps).
    """
    ids = iter(range(3, 10_000))
    seq_children = []
    t = 0  # ms from the slide's start: each group begins as the previous one is nearly done
    for effect, shapes in steps:
        for k, shape in enumerate(shapes):
            spid = str(shape.shape_id)
            start = t if effect == 'drift' else t + k * STAGGER
            seq_children.append(_effect_par(next(ids), ids, spid, effect, start, k > 0 or effect == 'drift'))
        if effect != 'drift':
            t += EFFECT_MS + (len(shapes) - 1) * STAGGER - OVERLAP
    # Shapes with text are listed in the build list, as PowerPoint does for animated text.
    text_ids = sorted({str(sh.shape_id) for _, shapes in steps for sh in shapes if getattr(sh, 'has_text_frame', False) and sh.has_text_frame})
    build = '<p:bldLst>' + ''.join(f'<p:bldP spid="{i}" grpId="0"/>' for i in text_ids) + '</p:bldLst>' if text_ids else ''
    root = f'''<p:timing xmlns:p="{P}"><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>
<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>
<p:par><p:cTn id="{next(ids)}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>
{''.join(seq_children)}
</p:childTnLst></p:cTn></p:par>
</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>
</p:childTnLst></p:cTn></p:par></p:tnLst>{build}</p:timing>'''
    slide._element.append(etree.fromstring(root))


def _effect_par(par_id, ids, spid, effect, delay, with_prev):
    node = 'withEffect' if with_prev else 'afterEffect'
    tgt = f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'
    if effect == 'drift':
        inner = (f'<p:cTn id="{next(ids)}" presetID="6" presetClass="emph" presetSubtype="0" fill="hold" grpId="0" nodeType="{node}">'
                 f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                 f'<p:animScale><p:cBhvr><p:cTn id="{next(ids)}" dur="12000" fill="hold" decel="100000"/>{tgt}</p:cBhvr>'
                 f'<p:by x="108000" y="108000"/></p:animScale></p:childTnLst></p:cTn>')
    else:
        rise = effect == 'fade-up'
        motion = (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="{next(ids)}" dur="{EFFECT_MS}" decel="100000" fill="hold"/>{tgt}'
                  f'<p:attrNameLst><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst>'
                  f'<p:tav tm="0"><p:val><p:strVal val="#ppt_y+0.04"/></p:val></p:tav>'
                  f'<p:tav tm="100000"><p:val><p:strVal val="#ppt_y"/></p:val></p:tav></p:tavLst></p:anim>') if rise else ''
        inner = (f'<p:cTn id="{next(ids)}" presetID="{42 if rise else 10}" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="{node}">'
                 f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
                 f'<p:set><p:cBhvr><p:cTn id="{next(ids)}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>{tgt}'
                 f'<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>'
                 f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{next(ids)}" dur="{EFFECT_MS}"/>{tgt}</p:cBhvr></p:animEffect>'
                 f'{motion}</p:childTnLst></p:cTn>')
    # A time-node list holds containers (par/seq) and behaviours, never a bare effect node: each effect
    # is its own <p:par>, inside a par that sets when it starts. (A bare <p:cTn> here makes PowerPoint
    # offer to repair the file.)
    return (f'<p:par><p:cTn id="{par_id}" fill="hold"><p:stCondLst><p:cond delay="{delay}"/></p:stCondLst>'
            f'<p:childTnLst><p:par>{inner}</p:par></p:childTnLst></p:cTn></p:par>')


# ---------------------------------------------------------------- slide layouts


class Deck:
    def __init__(self, size: str, theme: Theme):
        self.prs = Presentation()
        self.prs.slide_width, self.prs.slide_height = SIZES[size]
        self.W, self.H = SIZES[size]
        self.t = theme
        self.m = Inches(0.7)  # margin
        self.n = 0

    def _blank(self, transition_kind='fade'):
        s = self.prs.slides.add_slide(self.prs.slide_layouts[6])
        fill_bg(s, self.t.bg)
        transition(s, transition_kind)
        self.n += 1
        return s

    def _footer(self, s, on_photo=False):
        fg = 'FFFFFF' if on_photo else self.t.muted
        mark = DARK.mark if on_photo else self.t.mark
        logo(s, mark, self.m, self.H - Inches(0.62), Inches(0.32))
        text(s, self.m + Inches(0.42), self.H - Inches(0.58), Inches(4), Inches(0.3), 'maplibre.org', size=10, color=fg)
        text(s, self.W - self.m - Inches(1), self.H - Inches(0.58), Inches(1), Inches(0.3), str(self.n), size=10,
             color=fg, align=PP_ALIGN.RIGHT)

    def cover(self, title, sub, img='globe', focus=0.75):
        """Full-bleed hero photo, dark fade from the left for the text, landscape logo."""
        s = self._blank()
        fill_bg(s, '0B0F18')
        pic = faded_photo(s, img, self.W, self.H, focus, [(0, 92), (45, 70), (100, 0)])
        lg = logo(s, DARK.logo, self.m, self.m, Inches(0.55))
        t = text(s, self.m, self.H * 0.38, self.W * 0.6, Inches(2), title, size=50, font=HEAD, color='FFFFFF',
                 spacing=1.0, anchor=MSO_ANCHOR.BOTTOM)
        sb = text(s, self.m, self.H * 0.38 + Inches(2.2), self.W * 0.5, Inches(1.2), sub, size=20, color='D8DCE4')
        animate(s, [('drift', [pic]), ('fade', [lg]), ('fade-up', [t]), ('fade-up', [sb])])
        return s

    def section(self, kicker, title, img='alps', focus=0.6):
        """Section divider: photo on one side, number and title on the other."""
        s = self._blank('push')
        split = self.W * 0.5
        pic = photo(s, img, split, 0, self.W - split, self.H, focus)
        k = text(s, self.m, self.H * 0.36, split - 2 * self.m, Inches(0.5), kicker.upper(), size=14,
                 color=self.t.accent, bold=True)
        t = text(s, self.m, self.H * 0.36 + Inches(0.55), split - 2 * self.m, Inches(2.4), title, size=40, font=HEAD,
                 color=self.t.fg, spacing=1.0)
        self._footer(s)
        animate(s, [('drift', [pic]), ('fade-up', [k]), ('fade-up', [t])])
        return s

    def bullets(self, title, items, kicker=''):
        s = self._blank()
        k = text(s, self.m, self.m, self.W - 2 * self.m, Inches(0.4), kicker.upper(), size=13, color=self.t.accent,
                 bold=True) if kicker else None
        t = text(s, self.m, self.m + Inches(0.45), self.W - 2 * self.m, Inches(1.2), title, size=34, font=HEAD,
                 color=self.t.fg, spacing=1.0)
        b = text(s, self.m, self.m + Inches(1.9), self.W * 0.72, self.H - Inches(3.4), items, size=20, color=self.t.fg,
                 bullets=True, gap=Pt(14))
        self._footer(s)
        animate(s, [('fade-up', [x for x in (k, t) if x]), ('fade-up', [b])])
        return s

    def columns(self, title, cols: list[tuple[str, str]]):
        """Two to four cards in a row, each a heading and a short text."""
        s = self._blank()
        t = text(s, self.m, self.m, self.W - 2 * self.m, Inches(1), title, size=34, font=HEAD, color=self.t.fg)
        n = len(cols)
        gap = Inches(0.25)
        cw = (self.W - 2 * self.m - gap * (n - 1)) / n
        top = self.m + Inches(1.5)
        ch = self.H - top - Inches(1.3)
        cards = []
        for i, (h, body) in enumerate(cols):
            x = self.m + i * (cw + gap)
            card = rect(s, x, top, cw, ch, self.t.bg2, radius=0.06)
            bar = rect(s, x + Inches(0.3), top + Inches(0.35), Inches(0.5), Inches(0.06), self.t.accent)
            hd = text(s, x + Inches(0.3), top + Inches(0.6), cw - Inches(0.6), Inches(0.9), h, size=22, font=HEAD,
                      color=self.t.fg)
            bd = text(s, x + Inches(0.3), top + Inches(1.45), cw - Inches(0.6), ch - Inches(1.7), body, size=15,
                      color=self.t.muted)
            cards.append([card, bar, hd, bd])
        self._footer(s)
        animate(s, [('fade-up', [t])] + [('fade-up', c) for c in cards])
        return s

    def rows(self, title, items: list[tuple[str, str]]):
        """Two to four bands, one under another: a number and a heading on the left, a text on the right."""
        s = self._blank()
        t = text(s, self.m, self.m, self.W - 2 * self.m, Inches(1), title, size=34, font=HEAD, color=self.t.fg)
        n = len(items)
        gap = Inches(0.2)
        top = self.m + Inches(1.4)
        rh = (self.H - top - Inches(1.1) - gap * (n - 1)) / n
        bands = []
        for i, (h, body) in enumerate(items):
            y = top + i * (rh + gap)
            band = rect(s, self.m, y, self.W - 2 * self.m, rh, self.t.bg2, radius=0.12 if n > 2 else 0.08)
            num = text(s, self.m + Inches(0.35), y, Inches(0.8), rh, f'{i + 1:02d}', size=18, color=self.t.accent,
                       bold=True, anchor=MSO_ANCHOR.MIDDLE)
            hd = text(s, self.m + Inches(1.15), y, self.W * 0.3, rh, h, size=22 if n < 4 else 19, font=HEAD,
                      color=self.t.fg, anchor=MSO_ANCHOR.MIDDLE)
            bd = text(s, self.m + Inches(1.15) + self.W * 0.32, y, self.W - 2 * self.m - Inches(1.5) - self.W * 0.32, rh,
                      body, size=15, color=self.t.muted, anchor=MSO_ANCHOR.MIDDLE)
            bands.append([band, num, hd, bd])
        self._footer(s)
        animate(s, [('fade-up', [t])] + [('fade-up', b) for b in bands])
        return s

    def screen(self, title, caption, img):
        """Appendix: one screenshot as large as the slide allows, on the dark stage, title and caption below."""
        s = self._blank()
        stage = rect(s, self.m, self.m, self.W - 2 * self.m, self.H - Inches(2.75), '0B0F18', radius=0.03)
        pic = fit(s, img, self.m + Inches(0.25), self.m + Inches(0.25), self.W - 2 * self.m - Inches(0.5),
                  self.H - Inches(3.25))
        t = text(s, self.m, self.H - Inches(1.85), self.W * 0.5, Inches(0.8), title, size=24, font=HEAD, color=self.t.fg)
        c = text(s, self.W * 0.5 + self.m * 0.5, self.H - Inches(1.85), self.W * 0.5 - self.m * 1.5, Inches(1), caption,
                 size=14, color=self.t.muted)
        self._footer(s)
        animate(s, [('fade', [stage, pic]), ('fade-up', [t]), ('fade-up', [c])])
        return s

    def image_text(self, title, body, img, kicker='', image_left=True):
        """Appendix: a screenshot on one half, kicker, title and text on the other."""
        s = self._blank()
        half = (self.W - 2 * self.m - Inches(0.5)) / 2
        ix = self.m if image_left else self.m + half + Inches(0.5)
        tx = self.m + half + Inches(0.5) if image_left else self.m
        stage = rect(s, ix, self.m, half, self.H - 2 * self.m - Inches(0.5), '0B0F18', radius=0.04)
        pic = fit(s, img, ix + Inches(0.2), self.m + Inches(0.2), half - Inches(0.4), self.H - 2 * self.m - Inches(0.9))
        k = text(s, tx, self.H * 0.3, half, Inches(0.4), kicker.upper(), size=13, color=self.t.accent,
                 bold=True) if kicker else None
        t = text(s, tx, self.H * 0.3 + Inches(0.45), half, Inches(1.6), title, size=32, font=HEAD, color=self.t.fg,
                 spacing=1.0)
        b = text(s, tx, self.H * 0.3 + Inches(2.1), half, Inches(2), body, size=16, color=self.t.muted)
        self._footer(s)
        animate(s, [('fade', [stage, pic])] + [('fade-up', [x]) for x in (k, t, b) if x])
        return s

    def images(self, title, shots: list[tuple[str, str]], rows_: int = 1):
        """Appendix: two to four screenshots in a row (or a 2 × 2 grid with rows_=2), each with a caption."""
        s = self._blank()
        t = text(s, self.m, self.m, self.W - 2 * self.m, Inches(1), title, size=34, font=HEAD, color=self.t.fg)
        cols = max(1, (len(shots) + rows_ - 1) // rows_)
        gap = Inches(0.25)
        top = self.m + Inches(1.35)
        cw = (self.W - 2 * self.m - gap * (cols - 1)) / cols
        cap_h = Inches(0.5)
        ch = (self.H - top - Inches(1.0) - gap * (rows_ - 1)) / rows_
        groups = []
        for i, (img, cap) in enumerate(shots):
            col, row = i % cols, i // cols
            x, y = self.m + col * (cw + gap), top + row * (ch + gap)
            stage = rect(s, x, y, cw, ch - cap_h, '0B0F18', radius=0.05)
            pic = fit(s, img, x + Inches(0.12), y + Inches(0.12), cw - Inches(0.24), ch - cap_h - Inches(0.24))
            c = text(s, x, y + ch - cap_h + Inches(0.08), cw, cap_h, cap, size=12, color=self.t.muted)
            groups.append([stage, pic, c])
        self._footer(s)
        animate(s, [('fade-up', [t])] + [('fade-up', g) for g in groups])
        return s

    def image_caption(self, title, caption, img='nyc', focus=0.85):
        """A large photo with a caption panel."""
        s = self._blank()
        pic = photo(s, img, self.m, self.m, self.W - 2 * self.m, self.H - Inches(2.6), focus)
        t = text(s, self.m, self.H - Inches(1.75), self.W * 0.55, Inches(0.8), title, size=26, font=HEAD,
                 color=self.t.fg)
        c = text(s, self.W * 0.55 + self.m * 0.5, self.H - Inches(1.75), self.W * 0.45 - self.m * 1.5, Inches(1),
                 caption, size=14, color=self.t.muted)
        self._footer(s)
        animate(s, [('fade', [pic]), ('drift', [pic]), ('fade-up', [t]), ('fade-up', [c])])
        return s

    def stats(self, title, figures: list[tuple[str, str]]):
        """Big numbers with labels."""
        s = self._blank()
        t = text(s, self.m, self.m, self.W - 2 * self.m, Inches(1), title, size=34, font=HEAD, color=self.t.fg)
        n = len(figures)
        cw = (self.W - 2 * self.m) / n
        items = []
        for i, (num, label) in enumerate(figures):
            x = self.m + i * cw
            nb = text(s, x, self.H * 0.38, cw - Inches(0.2), Inches(1.4), num, size=64, font=HEAD, color=self.t.accent)
            lb = text(s, x, self.H * 0.38 + Inches(1.45), cw - Inches(0.3), Inches(1), label, size=16, color=self.t.muted)
            items.append([nb, lb])
        self._footer(s)
        animate(s, [('fade-up', [t])] + [('fade-up', it) for it in items])
        return s

    def quote(self, words, who, img='tokyo'):
        """A quote over a dimmed photo."""
        s = self._blank()
        fill_bg(s, '0B0F18')
        pic = faded_photo(s, img, self.W, self.H, 0.5, [(0, 70), (100, 55)])
        mark = text(s, self.m, self.H * 0.18, Inches(1.2), Inches(1.2), '“', size=110, font=HEAD, color='95BEFA')
        q = text(s, self.m, self.H * 0.32, self.W - 2 * self.m - Inches(1), Inches(3), words, size=32, font=HEAD,
                 color='FFFFFF', spacing=1.1)
        w = text(s, self.m, self.H * 0.32 + Inches(2.1), self.W - 2 * self.m, Inches(0.5), '— ' + who, size=16,
                 color='C9CED8')
        self._footer(s, on_photo=True)
        animate(s, [('drift', [pic]), ('fade', [mark]), ('fade-up', [q]), ('fade-up', [w])])
        return s

    def closing(self, title, lines, img='globe'):
        s = self._blank()
        fill_bg(s, '0B0F18')
        # The sunlit Earth fills the right; the fade only darkens the text column on the left.
        pic = faded_photo(s, img, self.W, self.H, 0.9, [(0, 90), (32, 60), (55, 0), (100, 0)])
        t = text(s, self.m, self.H * 0.3, self.W * 0.6, Inches(1.4), title, size=54, font=HEAD, color='FFFFFF')
        l = text(s, self.m, self.H * 0.3 + Inches(1.6), self.W * 0.55, Inches(2), lines, size=18, color='D8DCE4',
                 gap=Pt(8))
        lg = logo(s, DARK.logo, self.m, self.H - Inches(1.3), Inches(0.5))
        animate(s, [('drift', [pic]), ('fade-up', [t]), ('fade-up', [l]), ('fade', [lg])])
        return s

    def credits(self):
        """Last slide: where the photos come from."""
        s = self._blank()
        t = text(s, self.m, self.m, self.W - 2 * self.m, Inches(1), 'Image credits', size=28, font=HEAD, color=self.t.fg)
        b = text(s, self.m, self.m + Inches(1.2), self.W - 2 * self.m, Inches(3), [
            'Maps rendered live with MapLibre GL JS on maplibre.org.',
            'Globe imagery: NASA Blue Marble and Black Marble (NASA GIBS).',
            'Map data © OpenStreetMap contributors, © OpenMapTiles. Tiles by OpenFreeMap.',
            'Terrain: Mapzen terrain tiles (AWS Open Data) and Mapterhorn.',
            'Appendix images: screenshots of maplibre.org (product tiles, the GL JS gallery, device previews, the community wall).',
            'Typeface: Alata (SIL Open Font License).',
        ], size=15, color=self.t.muted, gap=Pt(8))
        self._footer(s)
        animate(s, [('fade-up', [t]), ('fade-up', [b])])

    def save(self, path: Path):
        path.parent.mkdir(parents=True, exist_ok=True)
        self.prs.save(str(path))


# ---------------------------------------------------------------- the two decks


def template(size, theme):
    d = Deck(size, theme)
    d.cover('Presentation title', 'Subtitle, speaker name and date')
    d.section('01 · Section', 'Section title')
    d.bullets('Slide title', ['First point, kept to one line', 'Second point', 'Third point', 'Fourth point'],
              kicker='Kicker')
    idea = ('Heading', 'A sentence or two about this idea.')
    d.columns('Two columns', [idea] * 2)
    d.columns('Three columns', [idea] * 3)
    d.columns('Four columns', [idea] * 4)
    step = ('Heading', 'A sentence or two about this point, kept to one or two lines.')
    d.rows('Two rows', [step] * 2)
    d.rows('Three rows', [step] * 3)
    d.rows('Four rows', [step] * 4)
    d.image_caption('Image title', 'Caption: what the image shows and why it matters.')
    d.stats('Key figures', [('00', 'Label for the first figure'), ('00', 'Label for the second'),
                                    ('00', 'Label for the third')])
    d.quote('A short quote from a user or contributor, in their own words.', 'Name, role at Organisation')
    d.closing('Thank you', ['name@example.org', 'maplibre.org'])
    appendix(d, sample=False)
    d.credits()
    return d


def appendix(d, sample: bool):
    """Image templates with pictures from maplibre.org, after the closing slide."""
    cap = (lambda real: real) if sample else (lambda real: 'Caption: what the image shows.')
    d.section('Appendix', 'Image templates', img='globe', focus=0.7)
    d.screen('One large image' if not sample else 'Every feature, one grid', cap('The MapLibre GL JS feature grid on maplibre.org: '
             'black tiles with a glow of the product colour.'), 'tiles')
    d.image_text('Image and text' if not sample else 'One style, every platform',
                 cap('MapLibre Native draws the same style as GL JS on phones, tablets, desktops and in cars.'),
                 'platforms', kicker='Kicker' if not sample else 'MapLibre Native')
    d.image_text('Text and image' if not sample else 'Live examples, ready to copy',
                 cap('The GL JS gallery: real maps running in the browser, each with its code.'), 'gallery',
                 kicker='Kicker' if not sample else 'MapLibre GL JS', image_left=False)
    d.images('Two images' if not sample else 'Products and specifications', [
        ('products', cap('The five official products.')), ('stylespec-tiles', cap('Inside the Style Specification.'))])
    d.images('Three images' if not sample else 'Built in the open', [
        ('gallery', cap('Live examples.')), ('platforms', cap('Every platform.')),
        ('tiles', cap('What GL JS gives you.'))])
    d.images('Four images, 2 × 2' if not sample else 'MapLibre at a glance', [
        ('tiles', cap('Feature tiles.')), ('stylespec-tiles', cap('The Style Specification.')),
        ('products', cap('Five products.')), ('gallery', cap('Live examples.'))], rows_=2)
    d.images('Wide images, one per row' if not sample else 'Since 2020, together', [
        ('timeline', cap('Milestones since 2020.')), ('community', cap('Members of the community.'))], rows_=2)


def sample(size, theme):
    d = Deck(size, theme)
    d.cover('Open-source maps for every platform', 'An introduction to MapLibre')
    d.section('01 · The project', 'Open-source maps, built in the open since 2020')
    d.bullets('Why MapLibre', [
        'Vendor-neutral: you choose where tiles, styles and fonts come from',
        'One style format across web, mobile and embedded',
        'GPU-accelerated vector maps, globe and 3D terrain',
        'Governed by its community, funded by its sponsors',
    ], kicker='Overview')
    d.columns('Five projects, one stack', [
        ('GL JS', 'Interactive vector maps in the browser.'),
        ('Native', 'The same maps on iOS, Android, desktop and embedded.'),
        ('Martin', 'A fast tile server for PostGIS, PMTiles and MBTiles.'),
        ('Specs', 'Two open specifications: the Style Spec and the Tile Spec.'),
    ])
    d.image_caption('3D cities from open data', 'Lower Manhattan with extruded buildings, drawn live by MapLibre GL JS '
                    'from OpenStreetMap data.')
    d.stats('A growing community', [('5', 'official products'), ('1,000+', 'contributors on GitHub'),
                                    ('2020', 'founded as an open fork')])
    d.quote('MapLibre gave us full control over our maps, and a community to build them with.',
            'A MapLibre user')
    d.rows('How a map is made', [
        ('Serve', 'Martin turns PostGIS tables and tile archives into vector tiles.'),
        ('Style', 'A Style Specification document says how every layer looks.'),
        ('Render', 'GL JS and Native draw the tiles with that style on any screen.'),
    ])
    d.closing('Join us', ['github.com/maplibre', 'slack.openstreetmap.us · #maplibre', 'maplibre.org'])
    appendix(d, sample=True)
    d.credits()
    return d


def main():
    for size in SIZES:
        for theme in (DARK, LIGHT):
            template(size, theme).save(OUT / f'maplibre-template-{size}-{theme.name}.pptx')
            sample(size, theme).save(OUT / f'maplibre-sample-{size}-{theme.name}.pptx')
            print('built', size, theme.name)


if __name__ == '__main__':
    main()
