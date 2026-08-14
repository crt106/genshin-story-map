"""头像归一化：裁剪透明边距并将内容居中到 128×128 画布。

侧脸头像原图（enka UI CDN）内容在画布内位置各异（偏左/偏下），
直接放进圆形裁剪（rounded-full）会脸偏、切边。本脚本按有效像素
（alpha > 24，忽略微弱辉光）求包围盒，裁剪后居中贴回 128×128 透明画布。

用法：python scripts/normalize-avatars.py
npm run fetch-avatars 抓新头像后需再跑一次本脚本。
"""
from pathlib import Path

from PIL import Image

SIZE = 128
AVATAR_DIR = Path(__file__).resolve().parent.parent / 'public' / 'avatars'


def normalize(path: Path) -> bool:
    im = Image.open(path).convert('RGBA')
    if im.size != (SIZE, SIZE):
        im = im.resize((SIZE, SIZE), Image.LANCZOS)
    mask = im.getchannel('A').point(lambda a: 255 if a > 24 else 0)
    bbox = mask.getbbox()
    if not bbox:
        return False
    content = im.crop(bbox)
    canvas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    canvas.paste(content, ((SIZE - content.width) // 2, (SIZE - content.height) // 2))
    canvas.save(path)
    return True


def main() -> None:
    changed = sum(normalize(p) for p in sorted(AVATAR_DIR.glob('*.png')))
    print(f'归一化完成：{changed} 个头像')


if __name__ == '__main__':
    main()
