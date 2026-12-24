# joins screenshots side by side: python3 tools/sheet.py out.png a.png b.png ...
import sys
from PIL import Image
H=900; ims=[Image.open(p).convert('RGB') for p in sys.argv[2:]]; ims=[i.resize((round(i.width*H/i.height),H)) for i in ims]
c=Image.new('RGB',(sum(i.width for i in ims),H)); x=0
for i in ims: c.paste(i,(x,0)); x+=i.width
c.save(sys.argv[1])
