"""data.json dosyasını yeniler.
Kullanım: python3 -I veri_yaz.py <katalog dökümü> <kontrol dökümü> <haber dökümü>
Dökümler satır başına bir JSON belgedir ({id, data, ...}). Kişisel takip listesi buraya verilmez."""
import json, os, re, sys

ALAN = {'id','ad','tur','sehir','mekan','kurum','tarih','saat','bitis','seans','durum','satisTarihi','satis','aciklama','one','eklenme','ilk','cocuk'}
kok = os.path.dirname(os.path.abspath(__file__))

def oku(yol):
    d = {}
    for satir in open(yol, encoding='utf-8'):
        satir = satir.strip()
        if satir.startswith('{'):
            b = json.loads(satir)
            if 'id' in b and isinstance(b.get('data'), dict):
                d[b['id']] = b['data']
    return d

kat, kon, hab = (oku(y) for y in sys.argv[1:4])
if 'son' not in kon or 'kurumlar' not in kon or 'liste' not in hab:
    sys.exit('Eksik belge: kontrol/son, kontrol/kurumlar ya da haber/liste yok. Dosya değiştirilmedi.')
katalog, sayi = [], 0
for grup in sorted(kat):
    if not re.fullmatch(r'\d{4}-\d\d(-[a-z])?|sergi|sinema', grup):
        sys.exit(f'Beklenmeyen katalog belgesi: {grup}. Dosya değiştirilmedi.')
    it = {k: {a: v for a, v in e.items() if a in ALAN} for k, e in kat[grup]['items'].items()}
    sayi += len(it)
    katalog.append({'id': grup, 'items': it})
yol = os.path.join(kok, 'data.json')
eski = sum(len(g['items']) for g in json.load(open(yol, encoding='utf-8'))['katalog']) if os.path.exists(yol) else 0
if sayi < 50 or sayi < eski * .5:
    sys.exit(f'Liste şüpheli biçimde kısa ({eski} -> {sayi}). Dosya değiştirilmedi.')
json.dump({'katalog': katalog, 'haber': hab['liste'], 'kontrol': kon['son'], 'kurumlar': kon['kurumlar']},
          open(yol, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{sayi} gösterim yazıldı (önceki {eski}).')
