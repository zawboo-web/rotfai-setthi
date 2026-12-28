#!/usr/bin/env python3
"""ตัดภาพสัตว์ 8 ท่าพื้นสีเดียว (4 คอลัมน์ 2 แถว เขียวหรือม่วงแดง) เป็น map/<ชนิด>.webp

ใช้: python3 tools/map_art/sprites.py elephant ภาพ.png     ต้องมี: pip install pillow numpy scipy
แถวบนเป็นตัวไม่มีหาง แถวล่างเป็นหาง แยกไว้ให้เกมแกว่งหางได้ · ขนาดช่องและจุดเท้าที่พิมพ์ออกมาต้องตรงกับ SPRITE ใน map/animals.js
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

INK = np.array([28, 43, 37])
OUT_PER_UNIT = 8
# scale: พิกเซลต้นฉบับต่อ 1 หน่วยกระดาน · around: ระยะ ซ้าย ขวา บน ล่าง รอบจุดเท้า · foot: จุดเท้าห่างจากขอบซ้ายของขาหลัง
# poses: ขอบซ้ายของขาหลัง, เส้นพื้น (ตัดเส้นขอบใต้เท้าออก ให้เข้ากับของอื่นบนแผนที่), แนวตัดหาง x, หางเริ่มที่ y (None = ไม่แยกหาง)
# tail_up: หางตั้งขึ้น ให้ตัดแนวนอนที่ y โดยเอาเฉพาะด้านซ้ายของ x · calm: ปรับสีเขียวสดให้นุ่มเข้ากับแผนที่
# low: ส่วนที่ยื่นต่ำกว่าเท้า {ท่า: (ตั้งแต่ x, เส้นพื้น)}
KINDS = {
    "elephant": dict(scale=9.8, around=(160, 248, 316, 20), foot=100, low={2: (1030, 390)}, poses=[
        (75, 374, 80, 255), (457, 374, 462, 255), (825, 374, 826, 255), (1225, 374, 1230, 255),
        (73, 884, 78, 762), (452, 884, 457, 765), (803, 868, 806, 745), (1183, 868, 1189, 745)]),
    "dino": dict(scale=11.2, around=(166, 246, 354, 16), foot=100, low={2: (985, 403)}, poses=[
        (90, 395, 92, 275), (461, 396, 463, 275), (808, 394, 810, 275), (1228, 398, 1230, 275),
        (90, 909, 92, 790), (459, 909, 461, 790), (811, 894, 813, 803), (1179, 894, 1181, 803)]),
    "naga": dict(scale=12.6, around=(142, 230, 408, 8), foot=107, low={}, tail_up=True, calm=(16, -32, 64), poses=[
        (80, 422, 118, 275), (463, 422, 502, 275), (801, 422, 873, 275), (1232, 422, 1270, 275),
        (79, 935, 113, 792), (463, 935, 501, 792), (844, 935, 878, 792), (1230, 935, 1264, 792)]),
    "mask": dict(scale=15, around=(166, 190, 454, 10), foot=0, low={}, poses=[
        (196, 468, None, None), (516, 460, None, None), (972, 460, None, None), (1350, 470, None, None),
        (189, 985, None, None), (584, 984, None, None), (963, 977, None, None), (1326, 977, None, None)]),
    # นกไม่มีพื้น จุดอ้างอิงคือกลางตัว
    "bird": dict(scale=14, around=(170, 162, 160, 200), foot=0, low={}, flying=True, poses=[
        (201 + n % 4 * 384, 245 + n // 4 * 512, None, None) for n in range(8)]),
}


def cut_key(rgb, calm=None):
    """คืนภาพโปร่งใส โดยถอดสีพื้นออกจากพิกเซลขอบที่ผสมกับพื้นหลัง"""
    c = rgb.astype(np.float32)
    key = np.median(c[:20].reshape(-1, 3), axis=0)
    r, g, b = np.moveaxis(c, 2, 0)
    if key[1] > key[0]:
        amount, full = g - np.maximum(r, b), key[1] - max(key[0], key[2])
    else:
        amount, full = np.minimum(r, b) - g, min(key[0], key[2]) - key[1]
    a = 1 - np.clip(amount / full, 0, 1)
    a = np.clip((a - .08) / .9, 0, 1)
    # ข้างในตัวทึบเสมอ แม้สีจะอมชมพูคล้ายพื้นหลัง และลดสีชมพูที่ซึมเข้ามา
    solid = nd.binary_erosion(a > .5, iterations=5)
    if key[1] < key[0]:
        c[..., 2] = np.where(solid & (np.minimum(r, b) - g > 10) & (r > b), g + 10, b)
    a[solid] = 1
    out = (c - (1 - a[..., None]) * key) / np.maximum(a[..., None], .05)
    out = np.clip(out, 0, 255)
    if calm:
        e = np.clip((out[..., 1] - np.maximum(out[..., 0], out[..., 2])) / 180, 0, 1)
        out = np.clip(out + e[..., None] * np.array(calm), 0, 255)
    out = INK + out * (255 - INK) / 255          # เส้นดำสนิทเป็นสีหมึกเดียวกับแผนที่
    return np.dstack([out, a * 255]).clip(0, 255).astype(np.uint8)


def main():
    kind, src = sys.argv[1:3]
    k = KINDS[kind]
    left, right, up, down = k["around"]
    rgba = cut_key(np.asarray(Image.open(src).convert("RGB")), k.get("calm"))
    lab, _ = nd.label(rgba[..., 3] > 100)
    cells = nd.find_objects(lab)
    big = [i + 1 for i, s in enumerate(cells) if (lab[s] == i + 1).sum() > 5000]
    mid = {i: [(s.start + s.stop) / 2 for s in cells[i - 1]] for i in big}
    px = OUT_PER_UNIT / k["scale"]
    w, h = round((left + right) * px), round((up + down) * px)
    rows = 2 if any(p[3] is not None for p in k["poses"]) else 1
    sheet = Image.new("RGBA", (w * 8, h * rows))
    for n, (leg, ground, tx, ty) in enumerate(k["poses"]):
        cx, cy = n % 4 * 384 + 192, n // 4 * 512 + 256
        mine = min(big, key=lambda i: abs(mid[i][1] - cx) + abs(mid[i][0] - cy))
        body = rgba.copy()
        body[~nd.binary_dilation(lab == mine, iterations=3)] = 0
        x0, low = k["low"].get(n, (body.shape[1], ground))
        if not k.get("flying"):
            body[ground:, :x0] = 0
            body[low:, x0:] = 0
        tail = np.zeros_like(body)
        if k.get("tail_up"):
            tail[:ty + 12, :tx] = body[:ty + 12, :tx]
            body[:ty - 4, :tx] = 0
            root = np.flatnonzero(tail[ty, :tx, 3] > 0)
            print(n, "tail root", round((root.mean() - leg - k["foot"]) / k["scale"], 1), round((ty - ground) / k["scale"], 1))
        elif ty is not None:
            cut = tx - 8                         # โคนหางซ่อนใต้ลำตัวเล็กน้อย แกว่งแล้วไม่เห็นรอยต่อ
            band = slice(ty, ty + 80)
            tail[band, :cut] = body[band, :cut]
            root = np.flatnonzero(body[band, cut, 3] > 0) + ty
            tail[root, cut:tx + 5] = body[root, cut:tx + 5]
            body[band, :cut] = 0
            print(n, "tail root", round((tx - leg - k["foot"]) / k["scale"], 1), round((root.mean() - ground) / k["scale"], 1))
        ox = leg + k["foot"]
        for row, part in enumerate((body, tail)[:rows]):
            # ย่อแบบคูณความทึบก่อน ขอบจึงไม่มีสีแปลกปน
            cell = Image.fromarray(part).crop((ox - left, ground - up, ox + right, ground + down)).convert("RGBa").resize((w, h), Image.LANCZOS)
            sheet.paste(cell.convert("RGBA"), (n * w, row * h))
    out = Path(__file__).resolve().parents[2] / "map" / f"{kind}.webp"
    sheet.save(out, quality=88, method=6)
    print(f"{out.name} {out.stat().st_size} bytes · w:{w / OUT_PER_UNIT} h:{h / OUT_PER_UNIT} x:{-left / k['scale']:.2f} y:{-up / k['scale']:.2f}")


if __name__ == "__main__":
    main()
