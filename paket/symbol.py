"""Zeichnet das App-Symbol (Kristall in der Schatulle) als SVG aus Pixeln."""
K = ["................", "......kkkk......", ".....kWggGk.....", "....kWWggGGk....", "...kWWgggGGGk...", "...kWgggggGGk...", "...kWgggggGGk...",
     "...kgggggGGDk...", "....kggGGGDk....", ".kkkkkgGGDkkkkk.", "kLLLLLkGDkLLLBBk", "kHBBBBBkkBBBBSSk", "kkkkkkkyykkkkkkk", "kHBBBBkyykBBBSSk", "kBBBBBBkkBBBBSDk", ".kkkkkkkkkkkkkk."]
F = dict(k="#22131a", W="#e9fff0", g="#86efa0", G="#3fb673", D="#1f7a4c", H="#ffe9ad", L="#efb65e", B="#cb8238", S="#8b4c25", y="#ffd66b")
r = ['<rect width="160" height="160" rx="26" fill="#d9ddec"/><rect x="5" y="5" width="150" height="150" rx="22" fill="url(#v)"/>']
for y, z in enumerate(K):
    for x, p in enumerate(z):
        if p in F:
            r.append(f'<rect x="{16 + x * 8}" y="{14 + y * 8}" width="8.05" height="8.05" fill="{F[p]}"/>')
print('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><defs><linearGradient id="v" x1="0" y1="0" x2="1" y2="1">'
      '<stop stop-color="#1b2fa8"/><stop offset=".5" stop-color="#0d1566"/><stop offset="1" stop-color="#04062b"/></linearGradient></defs>' + "".join(r) + "</svg>")
