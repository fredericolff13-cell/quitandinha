#!/usr/bin/env python3
"""Gera os posts de Natal/Ano Novo da Minha Quitandinha com o estoque atual.

Uso: python3 posts/gerar_posts.py --estoque estoque.json --saida <pasta> [--canvas <canvas.json>] [--hoje AAAA-MM-DD]

Para cada post (posts/posts.json) escolhe os 4 primeiros produtos da lista que
ainda têm estoque, com o preço atual da planilha (itens da promoção do
churrasco saem com o preço da promoção até a data final). Escreve os .dc.html
dos posts de hoje em diante na pasta de saída e, com --canvas, atualiza as
legendas e o aviso de conferência no canvas.json. Imprime um resumo.
"""
import argparse, json, html, re, unicodedata, os, datetime
T={
 'verde':dict(bg='#24412b',kick='#efb93c',h1='#ffffff',sub='#f6e7b8',pillbg='#c2410c',pill='#ffffff',card='#fbf5e4',cardtxt='#1d2a20',price='#24412b',footbg='#efb93c',foot='#24412b',deco='#efb93c',brand='#f6e7b8',brand2='#efb93c'),
 'vermelho':dict(bg='#8f1d1d',kick='#f6e7b8',h1='#ffffff',sub='#f6e7b8',pillbg='#efb93c',pill='#24412b',card='#fbf5e4',cardtxt='#1d2a20',price='#8f1d1d',footbg='#24412b',foot='#f6e7b8',deco='#efb93c',brand='#f6e7b8',brand2='#efb93c'),
 'creme':dict(bg='#fbf5e4',kick='#c2410c',h1='#24412b',sub='#24412b',pillbg='#24412b',pill='#efb93c',card='#ffffff',cardtxt='#1d2a20',price='#24412b',footbg='#24412b',foot='#efb93c',deco='#efb93c',brand='#24412b',brand2='#c2410c'),
 'noite':dict(bg='#14213d',kick='#efb93c',h1='#ffffff',sub='#f6e7b8',pillbg='#efb93c',pill='#14213d',card='#fbf5e4',cardtxt='#1d2a20',price='#14213d',footbg='#efb93c',foot='#14213d',deco='#efb93c',brand='#f6e7b8',brand2='#efb93c'),
 'mostarda':dict(bg='#efb93c',kick='#8f1d1d',h1='#24412b',sub='#24412b',pillbg='#24412b',pill='#efb93c',card='#ffffff',cardtxt='#1d2a20',price='#24412b',footbg='#24412b',foot='#efb93c',deco='#24412b',brand='#24412b',brand2='#8f1d1d'),
}
ALC='Venda proibida para menores de 18 anos. Se beber, não dirija.'
e = html.escape
def nb(t): return re.sub(r'(\d) (g|kg|ml|L|m|un\.)\b', r'\1&#160;\2', t)
def size(t): return 92 if len(t)<=46 else 80 if len(t)<=58 else 70
def post(d,turno,tema,pill,kick,h1,itens,extra):
    c=T[tema]
    cards=''.join(f'''
      <div style="background: {c['card']}; color: {c['cardtxt']}; border-radius: 24px; padding: 24px 26px; display: flex; flex-direction: column; gap: 6px{'; border: 2px solid #e7dbb4' if tema in ('creme','mostarda') else ''}">
        <span style="font-size: 28px; font-weight: 700; line-height: 1.2">{nb(e(n))}</span>
        <b style="font-family: Fraunces, Georgia, serif; font-weight: 900; font-size: 60px; line-height: 1; color: {c['price']}">R$ {p}</b>
      </div>''' for n,p in itens)
    badge='' if extra!='promo' else f'''
  <div style="position: absolute; right: 56px; top: 150px; width: 170px; height: 170px; border-radius: 50%; background: #c2410c; color: #ffffff; display: flex; flex-direction: column; align-items: center; justify-content: center; transform: rotate(-10deg); box-shadow: 0 0 0 7px {c['bg']}, 0 0 0 12px #efb93c">
    <span style="font-family: Fraunces, Georgia, serif; font-weight: 900; font-size: 64px; line-height: 0.9">10%</span>
    <span style="font-size: 24px; font-weight: 800; letter-spacing: 5px">OFF</span>
  </div>'''
    aviso='' if extra!='alc' else f'\n    <span style="font-size: 20px; font-weight: 600; color: {c["sub"]}; margin-top: 2px">{ALC}</span>'
    padR='260px' if extra=='promo' else '64px'
    deco=f'<svg viewBox="0 0 400 400" width="520" height="520" aria-hidden="true" style="position: absolute; right: -120px; top: -140px; opacity: {"0.28" if tema=="noite" else "0.16"}"><path d="M200 20l40 120 128 4-102 76 38 124-104-74-104 74 38-124-102-76 128-4z" fill="{c["deco"]}"/></svg>'
    if tema=='noite':
        deco+=f'<svg viewBox="0 0 1080 300" width="1080" height="300" aria-hidden="true" style="position: absolute; left: 0; top: 0; opacity: 0.5"><circle cx="90" cy="40" r="3" fill="#f6e7b8"/><circle cx="260" cy="110" r="2" fill="#f6e7b8"/><circle cx="420" cy="30" r="3" fill="#efb93c"/><circle cx="600" cy="90" r="2" fill="#f6e7b8"/><circle cx="740" cy="24" r="3" fill="#f6e7b8"/><circle cx="520" cy="160" r="2" fill="#efb93c"/><circle cx="180" cy="200" r="2" fill="#f6e7b8"/></svg>'
    title=f'{d} {turno} · {pill}'
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>{e(title)}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,700;9..144,900&family=DM+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
body{{margin:0}}
</style>
</helmet>
<div style="width: 1080px; height: 1080px; box-sizing: border-box; position: relative; overflow: hidden; background: {c['bg']}; color: {c['h1']}; font-family: 'DM Sans', system-ui, sans-serif; display: flex; flex-direction: column">
  {deco}{badge}
  <div style="position: relative; padding: 56px 64px 0; display: flex; align-items: center; justify-content: space-between; gap: 20px">
    <div style="display: flex; align-items: center; gap: 14px">
      <svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true"><rect width="64" height="64" rx="16" fill="#2e5236"/><path d="M14 22 L22 12 H42 L50 22 Z" fill="#f6e7b8"/><path d="M14 22a6 6 0 0 0 12 0a6 6 0 0 0 12 0a6 6 0 0 0 12 0Z" fill="#f2d995"/><text x="32" y="50" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-weight="900" font-size="22" fill="#efb93c">MQ</text></svg>
      <div style="display: flex; flex-direction: column">
        <span style="font-family: Fraunces, Georgia, serif; font-weight: 900; font-size: 28px; color: {c['brand']}">Minha Quitandinha</span>
        <span style="font-size: 18px; font-weight: 600; color: {c['brand2']}">CASOF · aberto 24h</span>
      </div>
    </div>
    <span style="background: {c['pillbg']}; color: {c['pill']}; font-size: 20px; font-weight: 800; letter-spacing: 2px; text-transform: uppercase; padding: 10px 20px; border-radius: 999px{'; visibility: hidden' if extra=='promo' else ''}">{e(pill)}</span>
  </div>
  <div style="position: relative; padding: 20px 64px 0; display: flex; flex-direction: column; justify-content: center; gap: 20px; flex-grow: 1">
    <span style="font-size: 30px; font-weight: 800; color: {c['kick']}; padding-right: {padR}">{e(kick)}</span>
    <h1 style="margin: 0; font-family: Fraunces, Georgia, serif; font-weight: 900; font-size: {size(h1)}px; line-height: 0.98; color: {c['h1']}; padding-right: {'200px' if extra=='promo' else '0'}">{e(h1)}</h1>
    <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-top: 10px">{cards}
    </div>{aviso}
  </div>
  <div style="position: relative; margin-top: 24px; background: {c['footbg']}; color: {c['foot']}; padding: 22px 64px; display: flex; justify-content: space-between; align-items: center; gap: 16px; font-size: 24px; font-weight: 700">
    <span>Aberto 24h · Vila Militar</span>
    <span>mercadinho-casof.vercel.app</span>
  </div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":1080,"height":1080}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''

PROMO_ATE = '2027-01-04'
PROMO = {'carvao briqyete': 26.00, 'pao alho maturatta': 17.00, 'gel acendedor zulu': 14.30,
         'hamburguer aurora premium': 8.90, 'acendedor fogo pratico': 8.00}

def toks(s):
    s = unicodedata.normalize('NFD', str(s)).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'(\d+)[,.]?(\d*)\s*(ml|l|lt|lts|g|gr|kg)\b', lambda m: m.group(1) + m.group(2) + {'lt': 'l', 'lts': 'l', 'gr': 'g'}.get(m.group(3), m.group(3)), s)
    return set(re.findall(r'[a-z0-9]+', s))

def acha(busca, estoque):
    pal = busca.split()
    sim = toks(' '.join(w for w in pal if not w.startswith('-')))
    nao = set(w[1:] for w in pal if w.startswith('-'))
    for it in estoque:
        t = toks(it['n'])
        if it.get('q', 0) > 0 and sim <= t and not (nao & t):
            return it
    return None

def brl(v):
    return f"{v:,.2f}".replace(',', 'X').replace('.', ',').replace('X', '.')

def data_post(dia):
    d, m = map(int, dia.split('/'))
    return datetime.date(2027 if m == 1 else 2026, m, d)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--estoque', required=True); ap.add_argument('--saida', required=True)
    ap.add_argument('--canvas'); ap.add_argument('--hoje')
    ap.add_argument('--vivos', help='JSON {arquivo: sha256} dos posts como estao no canvas agora')
    a = ap.parse_args()
    hoje = datetime.date.fromisoformat(a.hoje) if a.hoje else (datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None) - datetime.timedelta(hours=3)).date()
    est = json.load(open(a.estoque, encoding='utf-8'))
    itens = est['itens']
    promo_ok = hoje.isoformat() <= PROMO_ATE
    posts = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'posts.json'), encoding='utf-8'))
    os.makedirs(a.saida, exist_ok=True)
    escritos, resumo, usados = [], [], {}
    import hashlib
    ult_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ultimos_sha.json')
    ultimos = json.load(open(ult_path)) if os.path.exists(ult_path) else {}
    vivos = json.load(open(a.vivos)) if a.vivos else {}
    for p in posts:
        if data_post(p['dia']) < hoje:
            continue
        escolhidos, faltam = [], []
        for rot, busca in p['produtos']:
            if len(escolhidos) == 4: break
            it = acha(busca, itens)
            if not it:
                faltam.append(rot); continue
            preco = PROMO[busca] if (promo_ok and busca in PROMO) else it['p']
            escolhidos.append((rot, brl(preco)))
        extra = p['extra'] if (p['extra'] != 'promo' or promo_ok) else None
        principais = [r for r, _ in p['produtos'][:4]]
        trocas = [r for r in principais if r not in [e for e, _ in escolhidos]]
        if len(escolhidos) < 2:
            resumo.append(f"ATENCAO {p['dia']} {p['turno']}: so {len(escolhidos)} produto(s) com estoque; post nao foi alterado")
            continue
        arq = p['arquivo']
        if arq in vivos and arq in ultimos and vivos[arq] != ultimos[arq]:
            resumo.append(f"{p['dia']} {p['turno']}: editado a mao no canvas; nao foi alterado")
            continue
        conteudo = post(p['dia'], p['turno'], p['tema'], p['selo'], p['chamada'], p['titulo'], escolhidos, extra)
        sha = hashlib.sha256(conteudo.encode('utf-8')).hexdigest()
        usados[arq] = escolhidos
        if vivos.get(arq) == sha:
            continue
        open(os.path.join(a.saida, arq), 'w', encoding='utf-8').write(conteudo)
        escritos.append(arq); ultimos[arq] = sha
        if trocas:
            resumo.append(f"{p['dia']} {p['turno']}: sem estoque {', '.join(trocas)} -> trocado por {', '.join(e for e, _ in escolhidos if e not in principais)}")
    if a.canvas:
        cv = json.load(open(a.canvas, encoding='utf-8'))
        notes = cv.setdefault('notes', {})
        quando = datetime.datetime.fromisoformat(est['atualizado'].replace('Z', '+00:00')) - datetime.timedelta(hours=3)
        notes['status'] = {'x': 2320, 'y': -720, 'w': 620, 'fill': 'blue',
                           'text': f"Produtos e preços conferidos com o estoque de {quando:%d/%m às %H:%M}. Posts de dias que já passaram não são mais atualizados."}
        for p in posts:
            if p['arquivo'] not in usados: continue
            nid = 'leg' + p['arquivo'].replace('.dc.html', '').replace('-', '_').replace('.', '_')
            if nid in notes:
                base = notes[nid]['text'].split('\n\nNo post:')[0]
                notes[nid]['text'] = base + '\n\nNo post: ' + ' · '.join(f"{r} R$ {v}" for r, v in usados[p['arquivo']])
        json.dump(cv, open(a.canvas, 'w', encoding='utf-8'), ensure_ascii=False)
    json.dump(ultimos, open(ult_path, 'w'), indent=1)
    print('ARQUIVOS: ' + ' '.join(escritos))
    print('\n'.join(resumo) if resumo else 'Todos os produtos dos posts continuam com estoque.')

if __name__ == '__main__':
    main()
