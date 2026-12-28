#!/usr/bin/env python3
"""รวมภาพของตกแต่งชนิดละ 4 เฟรมพื้นม่วงแดง (2 คอลัมน์ 2 แถว) เป็น map/props.webp และ map/props.js

ใช้: python3 tools/map_art/props.py โฟลเดอร์     อ่านไฟล์ <ชนิด>-codex-frames.png · ต้องมี: pip install pillow numpy scipy
ชื่อชนิดตรงกับ map/scenery.js ของที่มีในนี้จะแทนภาพเดิมใน scenery.webp ส่วนตำแหน่งบนแผนที่ใช้ของเดิม
"""
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from sprites import cut_key

PX = 8                  # พิกเซลในแผ่นรวมต่อ 1 หน่วยกระดาน
SHEET = 190             # ความกว้างแผ่นรวม หน่วยกระดาน
ROWS = [0, 250, 512, 760, 1024]          # แนวแบ่งแถวของแผ่นที่มี 4 ชนิด
# scale: พิกเซลต้นฉบับต่อ 1 หน่วย · feet: จุดยืนของแต่ละเฟรม · line: ความหนาเส้นขอบล่างที่ลบออก (0 = ไม่ลบ)
# at: ภาพที่มี 4 ชนิดในแผ่นเดียว บอกช่องแรก (คอลัมน์, แถว) ของชนิดนั้น
# use: เฟรมที่ใช้ · tone: ปรับสีสะท้อนแสงให้เข้ากับแผนที่ (สีเดิม, สีใหม่)
KINDS = {
    "tree": dict(src="trees-mount", at=(0, 0), scale=12.2, line=0, feet=[(193, 225), (559, 225), (193, 477), (556, 477)]),
    "pine": dict(src="trees-mount", at=(2, 0), scale=10.8, line=0, feet=[(961, 232), (1345, 232), (961, 488), (1345, 488)]),
    "palm": dict(src="trees-mount", at=(0, 2), scale=10.4, line=0, feet=[(191, 749), (575, 749), (191, 1005), (575, 1005)]),
    "mount": dict(src="trees-mount", at=(2, 2), scale=7.6, line=0, flat=True, feet=[(955, 721), (1338, 721), (955, 971), (1340, 971)]),
    "beach": dict(scale=17.5, line=9, feet=[(408, 471), (1104, 471), (408, 977), (1104, 977)]),
    "durian": dict(scale=17.5, line=0, flat=True, use=[0, 3], feet=[(437, 460), (0, 0), (0, 0), (1047, 955)],
                   tone=[((203, 245, 0), (190, 208, 62)), ((15, 222, 65), (70, 170, 90))]),
    "white": dict(scale=14, line=9, feet=[(385, 456), (1153, 456), (385, 969), (1153, 969)]),
    "bridge": dict(scale=18, line=9, use=[0], feet=[(384, 390), (1152, 390), (384, 903), (1152, 903)]),
    "bigchedi": dict(src="chedi", scale=14.5, line=8, feet=[(384, 466), (1152, 466), (384, 979), (1152, 979)]),
    "boat": dict(scale=17.2, line=0, feet=[(363, 390), (1126, 394), (363, 900), (1126, 902)]),
}


def retone(im, pairs):
    c = im[..., :3].astype(np.float32)
    out = c.copy()
    for src, dst in pairs:
        src = np.array([28, 43, 37]) + np.array(src) * (255 - np.array([28, 43, 37])) / 255
        w = np.clip(1.5 - np.linalg.norm(c - src, axis=2) / 90, 0, 1)
        out += w[..., None] * (np.array(dst) - src)
    im[..., :3] = out.clip(0, 255)


def drop_bottom_line(im, w, ground):
    """ลบเส้นขอบล่างหนา w เฉพาะช่วงติดพื้น โดยไล่ตามรูปทรงของฐาน"""
    a = im[..., 3]
    up = np.zeros_like(a)
    up[:-w] = a[w:]
    a[ground - 22:] = np.minimum(a, up)[ground - 22:]


def pack(cells):
    """เรียงภาพเป็นแถว คืนแผ่นรวมกับตำแหน่งแต่ละภาพ (พิกเซล)"""
    x = y = row = 0
    at = []
    for im in cells:
        if x + im.width > SHEET * PX:
            x, y, row = 0, y + row + PX, 0
        at.append((x, y))
        x += im.width + PX
        row = max(row, im.height)
    sheet = Image.new("RGBA", (SHEET * PX, -(-(y + row) // PX) * PX))
    for im, p in zip(cells, at):
        sheet.paste(im, p)
    return sheet, at


def main():
    src = Path(sys.argv[1])
    cells, info = [], []
    for kind, k in KINDS.items():
        im = cut_key(np.asarray(Image.open(src / f"{k.get('src', kind)}-codex-frames.png").convert("RGB")))
        if "tone" in k:
            retone(im, k["tone"])
        parts = []
        for n in range(4):
            if "at" in k:
                col, row = k["at"][0] + n % 2, k["at"][1] + n // 2
                cell = np.s_[ROWS[row]:ROWS[row + 1], col * 384:col * 384 + 384]
            else:
                cell = np.s_[n // 2 * 512:n // 2 * 512 + 512, n % 2 * 768:n % 2 * 768 + 768]
            f = np.zeros_like(im)
            f[cell] = im[cell]
            fx, fy = k["feet"][n]
            if k["line"]:
                drop_bottom_line(f, k["line"], fy)
            if k.get("flat"):
                f[fy:] = 0
            parts.append((kind, f, fx, fy))
        if kind == "bridge":            # รถไฟคือส่วนที่ต่างจากสะพานเปล่า แยกออกมาให้เกมเลื่อนเอง
            empty, full = parts[0][1][:512, :768], parts[2][1][512:, :768]
            diff = np.abs(empty.astype(int) - np.roll(full, -1, axis=0).astype(int)).max(2) > 60
            # ขยายก่อนแล้วหดกลับ จึงได้เส้นขอบที่ทับโครงสะพานพอดี ส่วนเศษบางรอบซุ้มหลุดไป
            solid = nd.binary_opening(nd.binary_fill_holes(nd.binary_closing(diff, iterations=5)), iterations=9)
            body = nd.binary_dilation(solid, iterations=5) & (full[..., 3] > 0)
            lab, _ = nd.label(nd.binary_opening(body, iterations=4))
            body = lab == np.bincount(lab[lab > 0]).argmax()
            train = np.zeros_like(im)
            train[512:, :768][body] = full[body]
            ys, xs = np.nonzero(body)
            print("train", xs.min(), xs.max(), ys.min() + 512, ys.max() + 512)
            parts = [parts[0], ("train", train, (xs.min() + xs.max()) // 2, 903)]
        if kind == "mount":             # แยกเมฆออกให้เกมเลื่อนเอง: เฟรมแรกเมฆอยู่ซ้าย เฟรมสุดท้ายเมฆอยู่ขวา ต่อครึ่งที่ไม่มีเมฆเข้าด้วยกัน
            (_, first, ax, ay), (_, last, bx, by) = parts[0], parts[3]
            clean = first.copy()
            clean[:, :ax - 90] = np.roll(last, (ay - by + 1, ax - bx), axis=(0, 1))[:, :ax - 90]
            over, cx, cy = parts[2][1], 971, 906
            lab, _ = nd.label(over[..., :3].min(2) > 225)
            body = nd.binary_dilation(nd.binary_fill_holes(lab == lab[cy, cx]), iterations=6)
            # สีน้ำตาลแดงที่ค้างอยู่ตามเส้นขอบและตีนเขาทำให้เป็นสีเทา
            rgb = clean[..., :3].astype(int)
            stain = rgb.sum(2) < 260
            stain[ay - 40:] |= (rgb[..., 0] - rgb[..., 2] > 6)[ay - 40:]
            clean[stain, :3] = rgb[stain].mean(1, keepdims=True).astype(np.uint8)
            clean[stain & (rgb.sum(2) < 130), :3] = (28, 43, 37)
            puff = np.zeros_like(im)
            puff[body] = over[body]
            parts = [("mount", clean, ax, ay), ("puff", puff, cx, cy)]
        for n, (name, f, fx, fy) in enumerate(parts):
            if name == kind and n not in k.get("use", range(4)):
                continue
            lab, _ = nd.label(f[..., 3] > 8)            # ทิ้งจุดเล็ก ๆ ที่หลงเหลือจากพื้นหลัง
            f[~np.isin(lab, np.flatnonzero(np.bincount(lab.ravel()) > 60)[1:])] = 0
            ys, xs = np.nonzero(f[..., 3] > 8)
            s = k["scale"]
            # ขอบเขตปัดเป็นหน่วยกระดานเต็ม ตำแหน่งในแผ่นรวมจึงไม่มีเศษ
            x0, y0 = int(np.floor((xs.min() - fx) / s)), int(np.floor((ys.min() - fy) / s))
            x1, y1 = int(np.ceil((xs.max() + 1 - fx) / s)), int(np.ceil((ys.max() + 1 - fy) / s))
            box = [round(v) for v in (fx + x0 * s, fy + y0 * s, fx + x1 * s, fy + y1 * s)]
            cells.append(Image.fromarray(f).crop(box).convert("RGBa").resize(((x1 - x0) * PX, (y1 - y0) * PX), Image.LANCZOS).convert("RGBA"))
            info.append((name, x1 - x0, y1 - y0, x0, y0))
    sheet, at = pack(cells)
    out = {}
    for (name, w, h, x0, y0), (x, y) in zip(info, at):
        out.setdefault(name, []).append([x // PX, y // PX, w, h, x0, y0])
    folder = Path(__file__).resolve().parents[2] / "map"
    sheet.save(folder / "props.webp", quality=88, method=6)
    (folder / "props.js").write_text(
        "// สร้างจาก tools/map_art/props.py อย่าแก้มือ\n// k: ชนิด [เฟรม: x,y,กว้าง,สูง ในแผ่นภาพ, มุมซ้ายบนเทียบจุดยืน]\n"
        f"const SCENEPROPS={{w:{SHEET},h:{sheet.height // PX},k:{json.dumps(out, separators=(',', ':'))}}};\n")
    print(sheet.size, (folder / "props.webp").stat().st_size)


if __name__ == "__main__":
    main()
