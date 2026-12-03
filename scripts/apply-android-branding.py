#!/usr/bin/env python3
from pathlib import Path
from PIL import Image
root = Path(__file__).resolve().parents[1]
src = root / 'assets' / 'david-ai-official-icon.png'
if not src.is_file():
    raise SystemExit('Missing assets/david-ai-official-icon.png')
im = Image.open(src).convert('RGBA')
if im.width != im.height:
    raise SystemExit('Official app icon must be square')
res = root / 'android/app/src/main/res'
for density, size in {'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}.items():
    d = res / f'mipmap-{density}'
    d.mkdir(parents=True, exist_ok=True)
    icon = im.resize((size,size), Image.Resampling.LANCZOS)
    icon.save(d/'ic_launcher.png', optimize=True)
    # Inset foreground keeps the complete logo visible under Android adaptive masks.
    foreground = Image.new('RGBA',(size,size),(0,0,0,0))
    inner = im.resize((int(size*.72),int(size*.72)), Image.Resampling.LANCZOS)
    foreground.alpha_composite(inner,((size-inner.width)//2,(size-inner.height)//2))
    foreground.save(d/'ic_launcher_foreground.png', optimize=True)
    icon.save(d/'ic_launcher_round.png', optimize=True)
values = res/'values'
values.mkdir(parents=True, exist_ok=True)
(values/'ic_launcher_background.xml').write_text('''<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="ic_launcher_background">#030711</color></resources>\n''', encoding='utf-8')
adaptive_dir = res/'mipmap-anydpi-v26'
adaptive_dir.mkdir(parents=True, exist_ok=True)
adaptive = '''<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n'''
(adaptive_dir/'ic_launcher.xml').write_text(adaptive, encoding='utf-8')
(adaptive_dir/'ic_launcher_round.xml').write_text(adaptive, encoding='utf-8')
print('Official DAVID AI launcher icons generated for all Android densities.')
