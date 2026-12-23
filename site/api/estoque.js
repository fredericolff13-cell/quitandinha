import { put, list } from '@vercel/blob';

const CATS = ['Bebidas', 'Doces e biscoitos', 'Salgadinhos', 'Mercearia', 'Frios e laticínios', 'Congelados', 'Cervejas e destilados', 'Higiene e beleza', 'Limpeza e casa'];

async function ultimo() {
  let cursor, blobs = [];
  do {
    const r = await list({ prefix: 'estoque/', cursor, limit: 1000 });
    blobs = blobs.concat(r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  if (!blobs.length) return null;
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  const r = await fetch(blobs[0].url, { cache: 'no-store' });
  if (!r.ok) return null;
  return { ...(await r.json()), versoes: blobs.length };
}

const GITHUB = 'https://raw.githubusercontent.com/fredericolff13-cell/quitandinha/main/estoque.json';
async function doEmail() {
  try {
    const r = await fetch(GITHUB, { cache: 'no-store' });
    if (!r.ok) return null;
    const d = await r.json();
    return Array.isArray(d.itens) && d.itens.length ? d : null;
  } catch { return null; }
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
    try {
      const [a, b] = await Promise.all([ultimo().catch(() => null), doEmail()]);
      const d = !a ? b : !b ? a : (new Date(b.atualizado) > new Date(a.atualizado) ? b : a);
      if (!d) return res.status(404).json({ erro: 'Nenhum estoque enviado ainda.' });
      return res.status(200).json(d);
    } catch {
      return res.status(500).json({ erro: 'Falha ao ler o estoque.' });
    }
  }

  if (req.method === 'POST') {
    res.setHeader('Cache-Control', 'no-store');
    const chave = req.headers['x-chave'];
    if (!process.env.CHAVE_DONO || chave !== process.env.CHAVE_DONO) {
      return res.status(401).json({ erro: 'Chave inválida.' });
    }
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
    const bruto = Array.isArray(body?.itens) ? body.itens : [];
    if (bruto.length < 1 || bruto.length > 5000) return res.status(400).json({ erro: 'Lista de produtos vazia ou grande demais.' });
    const itens = [];
    for (const it of bruto) {
      const n = String(it?.n || '').replace(/\s+/g, ' ').trim().slice(0, 150);
      const p = Math.round(Number(it?.p) * 100) / 100;
      const q = Math.floor(Number(it?.q));
      const c = CATS.includes(it?.c) ? it.c : 'Mercearia';
      if (!n || !Number.isFinite(p) || p < 0 || p > 100000 || !Number.isFinite(q) || q < 1 || q > 100000) continue;
      const b = String(it?.b || '').split(/\s+/).map((x) => x.replace(/\D/g, '').replace(/^0+/, '')).filter((x) => x.length >= 6 && x.length <= 14).slice(0, 5).join(' ');
      itens.push(b ? { n, p, q, c, b } : { n, p, q, c });
    }
    if (!itens.length) return res.status(400).json({ erro: 'Nenhum produto válido na planilha.' });
    const atualizado = new Date().toISOString();
    const arquivo = String(body?.arquivo || '').slice(0, 120);
    await put(`estoque/${Date.now()}.json`, JSON.stringify({ atualizado, arquivo, itens }), {
      access: 'public', contentType: 'application/json', addRandomSuffix: true
    });
    return res.status(201).json({ ok: true, total: itens.length, atualizado });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ erro: 'Método não permitido.' });
}
