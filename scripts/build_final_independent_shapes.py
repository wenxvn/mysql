from __future__ import annotations

import os
import re
import shutil
import tempfile
import zipfile
from pathlib import Path
from xml.etree import ElementTree as ET

import win32com.client as win32


ROOT = Path(__file__).resolve().parents[1]
FINAL_SUFFIX = "-\u6700\u7ec8\u7248.docx"
SRC_KEY = "\u5b8c\u5584\u7248"
SOURCE = next(
    p for p in ROOT.glob("*.docx")
    if SRC_KEY in p.name and not p.name.startswith("~$")
)
OUTPUT = SOURCE.with_name(SOURCE.name.replace("-\u5b8c\u5584\u7248.docx", FINAL_SUFFIX))

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
NS = {"w": W_NS}
XMLNS_RE = re.compile(br'\sxmlns(?::([A-Za-z0-9_]+))?="([^"]+)"')
IGNORABLE_RE = re.compile(r' mc:Ignorable="([^"]+)"')


def w(tag: str) -> str:
    return f"{{{W_NS}}}{tag}"


def clean_text(text: str) -> str:
    return text.replace("\r", "").replace("\x07", "").strip()


CAPTIONS = [
    "\u56fe1 \u7cfb\u7edf\u6570\u636e\u6d41\u56fe",
    "\u56fe2 \u7cfb\u7edf\u6574\u4f53\u67b6\u6784\u56fe",
    "\u56fe3 \u603bE-R\u56fe",
    "\u56fe4 \u5b66\u751f\u4e0e\u793e\u56e2\u6210\u5458\u5206E-R\u56fe",
    "\u56fe5 \u5165\u793e\u7533\u8bf7\u5206E-R\u56fe",
    "\u56fe6 \u6d3b\u52a8\u62a5\u540d\u5206E-R\u56fe",
    "\u56fe7 \u7ecf\u8d39\u4e0e\u516c\u544a\u5206E-R\u56fe",
]

PROMPTS = [
    "\uff08\u53ef\u7f16\u8f91\u6587\u672c\u8868\u683c\uff09",
    "\u53ef\u7f16\u8f91\u6587\u672c\u8868\u683c",
    "\u53ef\u7f16\u8f91",
    "\u53ef\u4fee\u6539",
    "\u53ef\u66f4\u6539",
    "editable",
]

RECT = 1
DIAMOND = 4
ROUND_RECT = 5
OVAL = 9
CENTER = 1
LINE_AT_LEAST = 3
LINE_EXACT = 4
BLACK = 0x000000
WHITE = 0xFFFFFF


def paragraph_text(paragraph: ET.Element) -> str:
    return "".join(t.text or "" for t in paragraph.findall(".//w:t", NS))


def set_attr(el: ET.Element, name: str, value: str) -> None:
    el.set(w(name), value)


def ensure(parent: ET.Element, tag: str) -> ET.Element:
    child = parent.find(f"w:{tag}", NS)
    if child is None:
        child = ET.Element(w(tag))
        parent.append(child)
    return child


def register_namespaces(xml_bytes: bytes) -> None:
    head = xml_bytes[:8000]
    for raw_prefix, raw_uri in XMLNS_RE.findall(head):
        if not raw_prefix:
            continue
        prefix = raw_prefix.decode("ascii")
        uri = raw_uri.decode("utf-8")
        try:
            ET.register_namespace(prefix, uri)
        except ValueError:
            pass


def serialize_xml(root: ET.Element) -> bytes:
    xml = ET.tostring(root, encoding="utf-8", xml_declaration=True).decode("utf-8")
    declared = set(re.findall(r'xmlns:([A-Za-z0-9_]+)=', xml))

    def clean_ignorable(match: re.Match[str]) -> str:
        kept = [part for part in match.group(1).split() if part in declared]
        return f' mc:Ignorable="{" ".join(kept)}"' if kept else ""

    xml = IGNORABLE_RE.sub(clean_ignorable, xml)
    return xml.encode("utf-8")


def set_caption_paragraph(paragraph: ET.Element, caption: str) -> None:
    ppr = paragraph.find("w:pPr", NS)
    for child in list(paragraph):
        if child is not ppr:
            paragraph.remove(child)
    if ppr is None:
        ppr = ET.Element(w("pPr"))
        paragraph.insert(0, ppr)

    jc = ensure(ppr, "jc")
    set_attr(jc, "val", "center")
    spacing = ensure(ppr, "spacing")
    set_attr(spacing, "line", "360")
    set_attr(spacing, "lineRule", "exact")
    set_attr(spacing, "before", "0")
    set_attr(spacing, "after", "0")
    ind = ensure(ppr, "ind")
    set_attr(ind, "firstLine", "0")

    run = ET.SubElement(paragraph, w("r"))
    rpr = ET.SubElement(run, w("rPr"))
    fonts = ET.SubElement(rpr, w("rFonts"))
    set_attr(fonts, "eastAsia", "\u5b8b\u4f53")
    set_attr(fonts, "ascii", "Times New Roman")
    set_attr(fonts, "hAnsi", "Times New Roman")
    ET.SubElement(rpr, w("b"))
    sz = ET.SubElement(rpr, w("sz"))
    set_attr(sz, "val", "21")
    szcs = ET.SubElement(rpr, w("szCs"))
    set_attr(szcs, "val", "21")
    text = ET.SubElement(run, w("t"))
    text.text = caption


def patch_document_xml(path: Path) -> None:
    with zipfile.ZipFile(path, "r") as zin:
        entries = {info.filename: zin.read(info.filename) for info in zin.infolist()}

    register_namespaces(entries["word/document.xml"])
    doc = ET.fromstring(entries["word/document.xml"])
    for paragraph in doc.findall(".//w:p", NS):
        text = paragraph_text(paragraph)
        for caption in CAPTIONS:
            if caption in text:
                set_caption_paragraph(paragraph, caption)
                break
        else:
            for node in paragraph.findall(".//w:t", NS):
                if not node.text:
                    continue
                value = node.text
                for prompt in PROMPTS:
                    value = value.replace(prompt, "")
                node.text = value

    entries["word/document.xml"] = serialize_xml(doc)

    tmp_fd, tmp_name = tempfile.mkstemp(suffix=".docx", dir=str(path.parent))
    os.close(tmp_fd)
    with zipfile.ZipFile(tmp_name, "w", zipfile.ZIP_DEFLATED) as zout:
        for name, data in entries.items():
            zout.writestr(name, data)
    os.replace(tmp_name, path)


def patch_styles(path: Path) -> None:
    with zipfile.ZipFile(path, "r") as zin:
        entries = {info.filename: zin.read(info.filename) for info in zin.infolist()}

    register_namespaces(entries["word/styles.xml"])
    root = ET.fromstring(entries["word/styles.xml"])

    def style(root_el: ET.Element, sid: str, east: str, size: str, bold: bool, first: str = "0") -> None:
        st = root_el.find(f".//w:style[@w:styleId='{sid}']", NS)
        if st is None:
            return
        ppr = ensure(st, "pPr")
        rpr = ensure(st, "rPr")
        spacing = ensure(ppr, "spacing")
        set_attr(spacing, "line", "360")
        set_attr(spacing, "lineRule", "exact")
        set_attr(spacing, "before", "0")
        set_attr(spacing, "after", "0")
        ind = ensure(ppr, "ind")
        set_attr(ind, "firstLine", first)
        fonts = ensure(rpr, "rFonts")
        set_attr(fonts, "eastAsia", east)
        set_attr(fonts, "ascii", "Times New Roman")
        set_attr(fonts, "hAnsi", "Times New Roman")
        sz = ensure(rpr, "sz")
        set_attr(sz, "val", size)
        szcs = ensure(rpr, "szCs")
        set_attr(szcs, "val", size)
        b = rpr.find("w:b", NS)
        if bold and b is None:
            ET.SubElement(rpr, w("b"))
        if not bold and b is not None:
            rpr.remove(b)

    style(root, "a1", "\u5b8b\u4f53", "24", False, "480")
    style(root, "1", "\u9ed1\u4f53", "28", True, "0")
    style(root, "21", "\u5b8b\u4f53", "28", True, "0")
    style(root, "31", "\u5b8b\u4f53", "24", True, "0")
    style(root, "TOC1", "\u5b8b\u4f53", "24", True, "0")
    style(root, "TOC2", "\u5b8b\u4f53", "24", False, "0")
    style(root, "TOC3", "\u5b8b\u4f53", "24", False, "0")

    entries["word/styles.xml"] = serialize_xml(root)

    tmp_fd, tmp_name = tempfile.mkstemp(suffix=".docx", dir=str(path.parent))
    os.close(tmp_fd)
    with zipfile.ZipFile(tmp_name, "w", zipfile.ZIP_DEFLATED) as zout:
        for name, data in entries.items():
            zout.writestr(name, data)
    os.replace(tmp_name, path)


class Diagram:
    def __init__(self, doc, anchor, width: float, height: float):
        self.doc = doc
        self.anchor = anchor
        self.width = width
        self.height = height
        page_width = doc.PageSetup.PageWidth
        left_margin = doc.PageSetup.LeftMargin
        right_margin = doc.PageSetup.RightMargin
        self.base_x = max(0, (page_width - left_margin - right_margin - width) / 2)

    def place(self, item):
        item.RelativeHorizontalPosition = 0
        item.RelativeVerticalPosition = 2
        item.WrapFormat.Type = 4
        item.LockAnchor = 0
        try:
            item.LayoutInCell = -1
        except Exception:
            pass
        return item

    def shape(self, kind, x, y, width, height, text="", size=7.5, bold=False, underline=False):
        item = self.doc.Shapes.AddShape(kind, self.base_x + x, y, width, height, self.anchor)
        item.Fill.Visible = -1
        item.Fill.Solid()
        item.Fill.ForeColor.RGB = WHITE
        item.Fill.BackColor.RGB = WHITE
        item.Fill.Transparency = 0
        item.Line.Visible = -1
        item.Line.ForeColor.RGB = BLACK
        item.Line.Weight = 0.9
        try:
            item.Shadow.Visible = 0
        except Exception:
            pass
        if text:
            item.TextFrame.TextRange.Text = text
            item.TextFrame.TextRange.Font.NameFarEast = "\u5b8b\u4f53"
            item.TextFrame.TextRange.Font.NameAscii = "Times New Roman"
            item.TextFrame.TextRange.Font.NameOther = "Times New Roman"
            item.TextFrame.TextRange.Font.Size = size
            item.TextFrame.TextRange.Font.Bold = -1 if bold else 0
            item.TextFrame.TextRange.Font.Underline = -1 if underline else 0
            item.TextFrame.TextRange.Font.Color = BLACK
            item.TextFrame.TextRange.ParagraphFormat.Alignment = CENTER
            item.TextFrame.MarginLeft = 2
            item.TextFrame.MarginRight = 2
            item.TextFrame.MarginTop = 1.5
            item.TextFrame.MarginBottom = 1.5
            try:
                item.TextFrame.VerticalAnchor = 3
            except Exception:
                pass
        self.place(item)
        item.Left = self.base_x + x
        item.Top = y
        return item

    def label(self, x, y, width, height, text, size=6.5, bold=False):
        item = self.shape(RECT, x, y, width, height, text, size, bold)
        item.Fill.Visible = 0
        item.Line.Visible = 0
        return item

    def line(self, x1, y1, x2, y2, arrow=False):
        ax1, ax2 = self.base_x + x1, self.base_x + x2
        try:
            item = self.doc.Shapes.AddLine(ax1, y1, ax2, y2, self.anchor)
        except Exception:
            item = self.doc.Shapes.AddLine(ax1, y1, ax2, y2)
            item.Anchor.SetRange(self.anchor.Start, self.anchor.Start)
        item.Line.ForeColor.RGB = BLACK
        item.Line.Weight = 0.8
        try:
            item.Shadow.Visible = 0
        except Exception:
            pass
        if arrow:
            item.Line.EndArrowheadStyle = 3
        self.place(item)
        item.Left = self.base_x + min(x1, x2)
        item.Top = max(0, min(y1, y2))
        return item


def fmt_anchor(anchor, height: float) -> None:
    pf = anchor.ParagraphFormat
    pf.Alignment = CENTER
    pf.FirstLineIndent = 0
    pf.LineSpacingRule = LINE_EXACT
    pf.LineSpacing = height + 18
    pf.SpaceBefore = 0
    pf.SpaceAfter = 4


def fmt_caption(paragraph) -> None:
    paragraph.Format.Alignment = CENTER
    paragraph.Format.FirstLineIndent = 0
    paragraph.Format.LineSpacingRule = LINE_EXACT
    paragraph.Format.LineSpacing = 18
    paragraph.Format.SpaceBefore = 0
    paragraph.Format.SpaceAfter = 6
    paragraph.Range.Font.NameFarEast = "\u5b8b\u4f53"
    paragraph.Range.Font.NameAscii = "Times New Roman"
    paragraph.Range.Font.NameOther = "Times New Roman"
    paragraph.Range.Font.Size = 10.5
    paragraph.Range.Font.Bold = -1


def find_para(doc, caption: str):
    for i in range(1, doc.Paragraphs.Count + 1):
        p = doc.Paragraphs.Item(i)
        if caption in clean_text(p.Range.Text):
            return p
    raise RuntimeError(f"Caption not found: {caption}")


def insert_diagram(word, doc, caption: str, width: float, height: float, drawer) -> None:
    para = find_para(doc, caption)
    fmt_caption(para)
    para.Range.Select()
    word.Selection.Collapse(1)
    word.Selection.TypeParagraph()
    word.Selection.TypeText(" ")
    anchor = word.Selection.Paragraphs.Item(1).Range
    fmt_anchor(anchor, height)
    anchor.Font.Size = 1
    anchor.Font.Color = WHITE
    diagram = Diagram(doc, anchor, width, height)
    drawer(diagram)
    fmt_anchor(anchor, height)


def ent(d, x, y, text, wdt=62):
    return d.shape(RECT, x, y, wdt, 26, text, 7.5, True)


def rel(d, x, y, text, wdt=50):
    return d.shape(DIAMOND, x, y, wdt, 36, text, 6.7)


def attr(d, text, x, y, wdt=46):
    return d.shape(OVAL, x, y, wdt, 20, text, 6.2, text.startswith("id(PK)"), text.startswith("id(PK)"))


def draw_flow(d: Diagram) -> None:
    d.label(110, 0, 210, 14, "\u6570\u636e\u8f93\u5165 -> \u5904\u7406\u8fc7\u7a0b -> \u6570\u636e\u5b58\u50a8 -> \u8f93\u51fa\u7ed3\u679c", 7.5, True)
    d.shape(RECT, 12, 80, 58, 30, "\u7ba1\u7406\u5458", 8, True)
    d.shape(RECT, 12, 202, 58, 30, "\u6559\u5e08", 8, True)
    processes = [
        ("\u767b\u5f55\u8ba4\u8bc1", 100, 24),
        ("\u57fa\u7840\u6570\u636e\u7ef4\u62a4", 100, 82),
        ("\u4e1a\u52a1\u5ba1\u6838", 100, 140),
        ("\u7edf\u8ba1\u67e5\u8be2", 100, 198),
        ("\u667a\u80fd\u52a9\u624b", 214, 178),
    ]
    for idx, (text, x, y) in enumerate(processes, 1):
        d.shape(ROUND_RECT, x, y, 82, 34, f"P{idx}\n{text}", 7.1)
    stores = [
        "D1 \u7528\u6237\u8868", "D2 \u5b66\u751f\u8868", "D3 \u793e\u56e2\u8868",
        "D4 \u6210\u5458\u8868", "D5 \u7533\u8bf7\u8868", "D6 \u6d3b\u52a8\u8868",
        "D7 \u62a5\u540d\u8868", "D8 \u7ecf\u8d39\u8868", "D9 \u516c\u544a\u8868",
    ]
    for i, name in enumerate(stores):
        d.shape(RECT, 332, 18 + i * 25, 74, 19, name, 6.2)
    d.shape(RECT, 214, 246, 86, 28, "\u9875\u9762/\u62a5\u8868\nCSV \u5bfc\u51fa", 6.8)
    for y in [41, 99, 157, 215]:
        d.line(70, 95, 100, y, True)
    d.line(70, 217, 100, 157, True)
    d.line(182, 41, 332, 28, True)
    d.line(182, 99, 332, 53, True)
    d.line(182, 99, 332, 78, True)
    d.line(182, 157, 332, 128, True)
    d.line(182, 157, 332, 153, True)
    d.line(182, 215, 214, 260, True)
    d.line(296, 195, 332, 203, True)


def draw_structure(d: Diagram) -> None:
    d.shape(RECT, 138, 8, 154, 26, "\u9ad8\u6821\u793e\u56e2\u7ba1\u7406\u7cfb\u7edf", 8.5, True)
    heads = [
        ("\u7ba1\u7406\u5458\u7aef", 26),
        ("\u6559\u5e08\u5ba1\u6838\u7aef", 174),
        ("MySQL \u6570\u636e\u5e93", 322),
    ]
    for text, x in heads:
        d.shape(RECT, x, 58, 90, 24, text, 7.2, True)
        d.line(215, 34, x + 45, 58)
    modules = [
        ("\u5b66\u751f\u7ba1\u7406", 12, 112), ("\u793e\u56e2\u7ba1\u7406", 112, 112),
        ("\u6210\u5458\u7ba1\u7406", 212, 112), ("\u7533\u8bf7\u5ba1\u6838", 312, 112),
        ("\u6d3b\u52a8\u7ba1\u7406", 12, 164), ("\u62a5\u540d\u7ba1\u7406", 112, 164),
        ("\u7ecf\u8d39\u7ba1\u7406", 212, 164), ("\u516c\u544a\u7ba1\u7406", 312, 164),
        ("\u7edf\u8ba1\u5206\u6790", 62, 216), ("\u6570\u636e\u5bfc\u51fa", 162, 216),
        ("\u667a\u80fd\u52a9\u624b", 262, 216),
    ]
    for text, x, y in modules:
        d.shape(RECT, x, y, 82, 24, text, 7)
        d.line(215, 82, x + 41, y)
    d.shape(RECT, 18, 268, 394, 30, "User | Student | Club | Membership | Application | Activity | Registration | FundTransaction | Announcement", 6.1)


def draw_total_er(d: Diagram) -> None:
    for text, x, y in [
        ("\u5b66\u751f", 22, 64), ("\u793e\u56e2", 184, 64), ("\u6d3b\u52a8", 346, 64),
        ("\u7528\u6237", 22, 220), ("\u7ecf\u8d39", 184, 220), ("\u516c\u544a", 346, 220),
    ]:
        ent(d, x, y, text)
    for text, x, y, wdt in [
        ("\u5165\u793e\u7533\u8bf7", 104, 26, 58), ("\u6210\u5458\u5173\u7cfb", 104, 100, 58),
        ("\u53d1\u5e03", 270, 56, 50), ("\u62a5\u540d", 270, 132, 50),
        ("\u4ea7\u751f", 270, 220, 50), ("\u53d1\u5e03", 270, 288, 50),
        ("\u767b\u5f55", 104, 220, 50),
    ]:
        rel(d, x, y, text, wdt)
    lines = [
        (84, 77, 104, 44, "M", 82, 43), (162, 44, 184, 77, "N", 166, 43),
        (84, 77, 104, 118, "M", 82, 114), (162, 118, 184, 77, "N", 166, 114),
        (246, 77, 270, 74, "1", 250, 56), (320, 74, 346, 77, "N", 326, 56),
        (84, 77, 270, 150, "M", 132, 134), (320, 150, 376, 77, "N", 356, 118),
        (246, 233, 270, 238, "N", 250, 214), (320, 238, 376, 77, "1", 354, 134),
        (376, 233, 320, 306, "N", 356, 254), (270, 306, 246, 233, "1", 250, 254),
        (84, 233, 104, 238, "1", 84, 214), (154, 238, 184, 77, "N", 164, 180),
    ]
    for x1, y1, x2, y2, mark, lx, ly in lines:
        d.line(x1, y1, x2, y2)
        d.label(lx, ly, 14, 11, mark, 6)
    attrs = [
        ("id(PK)", 12, 20, 44), ("\u5b66\u53f7", 70, 20, 38), ("\u59d3\u540d", 12, 116, 38), ("\u4e13\u4e1a", 70, 116, 38),
        ("id(PK)", 174, 20, 44), ("\u540d\u79f0", 232, 20, 38), ("\u7c7b\u522b", 174, 116, 38), ("\u72b6\u6001", 232, 116, 38),
        ("id(PK)", 336, 20, 44), ("\u6807\u9898", 394, 20, 38), ("\u65f6\u95f4", 336, 116, 38), ("\u5bb9\u91cf", 394, 116, 38),
        ("id(PK)", 12, 182, 44), ("\u7528\u6237\u540d", 70, 182, 48), ("\u89d2\u8272", 42, 270, 38),
        ("id(PK)", 174, 182, 44), ("\u91d1\u989d", 232, 182, 38), ("\u7c7b\u578b", 174, 270, 38), ("\u5ba1\u6838\u72b6\u6001", 226, 270, 54),
        ("id(PK)", 336, 182, 44), ("\u6807\u9898", 394, 182, 38), ("\u7f6e\u9876", 336, 270, 38), ("\u53d1\u5e03\u65f6\u95f4", 386, 270, 58),
        ("\u7533\u8bf7\u72b6\u6001", 118, 74, 54), ("\u6210\u5458\u89d2\u8272", 118, 138, 54), ("\u62a5\u540d\u72b6\u6001", 302, 180, 54),
    ]
    for item in attrs:
        attr(d, *item)


def draw_member_er(d: Diagram) -> None:
    ent(d, 42, 60, "\u5b66\u751f")
    rel(d, 184, 54, "\u52a0\u5165")
    ent(d, 328, 60, "\u793e\u56e2")
    d.line(104, 73, 184, 73)
    d.line(234, 73, 328, 73)
    d.label(118, 52, 16, 11, "M")
    d.label(306, 52, 16, 11, "N")
    for item in [
        ("id(PK)", 32, 14, 44), ("\u5b66\u53f7", 88, 14, 38), ("\u59d3\u540d", 32, 110, 38), ("\u4e13\u4e1a", 88, 110, 38),
        ("\u89d2\u8272", 162, 14, 38), ("\u72b6\u6001", 220, 14, 38), ("\u52a0\u5165\u65f6\u95f4", 178, 110, 58),
        ("id(PK)", 318, 14, 44), ("\u540d\u79f0", 374, 14, 38), ("\u7c7b\u522b", 318, 110, 38), ("\u72b6\u6001", 374, 110, 38),
    ]:
        attr(d, *item)


def draw_apply_er(d: Diagram) -> None:
    ent(d, 42, 60, "\u5b66\u751f")
    rel(d, 174, 54, "\u63d0\u4ea4\u7533\u8bf7", 70)
    ent(d, 328, 60, "\u793e\u56e2")
    d.line(104, 73, 174, 73)
    d.line(244, 73, 328, 73)
    d.label(118, 52, 16, 11, "M")
    d.label(306, 52, 16, 11, "N")
    for item in [
        ("id(PK)", 32, 14, 44), ("\u5b66\u53f7", 88, 14, 38), ("\u59d3\u540d", 32, 110, 38),
        ("\u7533\u8bf7\u7406\u7531", 142, 14, 58), ("\u5ba1\u6838\u72b6\u6001", 220, 14, 58), ("\u5ba1\u6838\u4eba", 146, 110, 48), ("\u5ba1\u6838\u65f6\u95f4", 220, 110, 58),
        ("id(PK)", 318, 14, 44), ("\u540d\u79f0", 374, 14, 38), ("\u7c7b\u522b", 318, 110, 38),
    ]:
        attr(d, *item)


def draw_activity_er(d: Diagram) -> None:
    ent(d, 34, 24, "\u793e\u56e2")
    rel(d, 184, 18, "\u53d1\u5e03")
    ent(d, 334, 24, "\u6d3b\u52a8")
    d.line(96, 37, 184, 37)
    d.line(234, 37, 334, 37)
    d.label(112, 16, 16, 11, "1")
    d.label(310, 16, 16, 11, "N")
    ent(d, 34, 132, "\u5b66\u751f")
    rel(d, 184, 126, "\u62a5\u540d")
    d.line(96, 145, 184, 145)
    d.line(234, 145, 364, 50)
    d.label(112, 124, 16, 11, "M")
    d.label(306, 92, 16, 11, "N")
    for item in [
        ("id(PK)", 24, 68, 44), ("\u540d\u79f0", 80, 68, 38),
        ("id(PK)", 324, 68, 44), ("\u6807\u9898", 380, 68, 38), ("\u65f6\u95f4", 324, 108, 38), ("\u5bb9\u91cf", 380, 108, 38),
        ("id(PK)", 24, 178, 44), ("\u5b66\u53f7", 80, 178, 38), ("\u62a5\u540d\u72b6\u6001", 148, 178, 54), ("\u62a5\u540d\u65f6\u95f4", 220, 178, 54), ("\u5907\u6ce8", 292, 178, 38),
    ]:
        attr(d, *item)


def draw_fund_er(d: Diagram) -> None:
    ent(d, 36, 58, "\u7ecf\u8d39")
    ent(d, 186, 58, "\u793e\u56e2")
    ent(d, 336, 58, "\u516c\u544a")
    rel(d, 116, 52, "\u4ea7\u751f")
    rel(d, 266, 52, "\u53d1\u5e03")
    d.line(98, 71, 116, 71)
    d.line(166, 71, 186, 71)
    d.line(248, 71, 266, 71)
    d.line(316, 71, 336, 71)
    d.label(100, 50, 16, 11, "N")
    d.label(168, 50, 16, 11, "1")
    d.label(250, 50, 16, 11, "1")
    d.label(318, 50, 16, 11, "N")
    for item in [
        ("id(PK)", 26, 14, 44), ("\u91d1\u989d", 82, 14, 38), ("\u7c7b\u578b", 26, 108, 38), ("\u5ba1\u6838\u72b6\u6001", 76, 108, 54),
        ("id(PK)", 176, 14, 44), ("\u540d\u79f0", 232, 14, 38),
        ("id(PK)", 326, 14, 44), ("\u6807\u9898", 382, 14, 38), ("\u7f6e\u9876", 326, 108, 38), ("\u53d1\u5e03\u65f6\u95f4", 374, 108, 58),
    ]:
        attr(d, *item)


def adjust_inline_images(doc) -> None:
    for i in range(1, doc.InlineShapes.Count + 1):
        shape = doc.InlineShapes.Item(i)
        paragraph = shape.Range.Paragraphs.Item(1)
        pf = paragraph.Format
        pf.Alignment = CENTER
        pf.FirstLineIndent = 0
        pf.LineSpacingRule = LINE_AT_LEAST
        pf.LineSpacing = shape.Height + 12
        pf.SpaceBefore = 0
        pf.SpaceAfter = 6


def build_with_word(path: Path) -> None:
    word = win32.Dispatch("Word.Application")
    word.Visible = False
    word.DisplayAlerts = 0
    try:
        word.ScreenUpdating = False
    except Exception:
        pass
    doc = word.Documents.Open(str(path), ReadOnly=False, AddToRecentFiles=False)
    try:
        for caption, width, height, drawer in [
            (CAPTIONS[0], 430, 286, draw_flow),
            (CAPTIONS[1], 430, 306, draw_structure),
            (CAPTIONS[2], 440, 318, draw_total_er),
            (CAPTIONS[3], 430, 138, draw_member_er),
            (CAPTIONS[4], 430, 138, draw_apply_er),
            (CAPTIONS[5], 430, 200, draw_activity_er),
            (CAPTIONS[6], 430, 138, draw_fund_er),
        ]:
            print(f"draw {caption}", flush=True)
            insert_diagram(word, doc, caption, width, height, drawer)

        print("adjust inline images", flush=True)
        adjust_inline_images(doc)

        print("format captions", flush=True)
        for i in range(1, doc.Paragraphs.Count + 1):
            txt = clean_text(doc.Paragraphs.Item(i).Range.Text)
            if re.match(r"^(\u56fe|\u8868)\d+", txt):
                fmt_caption(doc.Paragraphs.Item(i))

        print("update toc", flush=True)
        for toc in doc.TablesOfContents:
            try:
                toc.UpdatePageNumbers()
            except Exception:
                toc.Update()
        print("save", flush=True)
        doc.Save()
    finally:
        doc.Close(False)
        word.Quit()


def main() -> None:
    if OUTPUT.exists():
        OUTPUT.unlink()
    shutil.copy2(SOURCE, OUTPUT)
    patch_document_xml(OUTPUT)
    patch_styles(OUTPUT)
    build_with_word(OUTPUT)
    patch_styles(OUTPUT)
    print(str(OUTPUT))


if __name__ == "__main__":
    main()
