import { put, list } from '@vercel/blob';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};
    if (body.site) return res.status(200).json({ ok: true }); // campo-isca contra robôs
    const produto = String(body.produto || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (produto.length < 2) return res.status(400).json({ erro: 'Informe o produto.' });
    const em = new Date().toISOString();
    await put(`pedidos/${Date.now()}.json`, JSON.stringify({ produto, em }), {
      access: 'public', contentType: 'application/json', addRandomSuffix: true
    });
    return res.status(201).json({ ok: true });
  }

  if (req.method === 'GET') {
    const chave = req.headers['x-chave'];
    if (!process.env.CHAVE_DONO || chave !== process.env.CHAVE_DONO) {
      return res.status(401).json({ erro: 'Chave inválida.' });
    }
    let cursor, blobs = [];
    do {
      const r = await list({ prefix: 'pedidos/', cursor, limit: 1000 });
      blobs = blobs.concat(r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor && blobs.length < 5000);
    blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    const pedidos = await Promise.all(blobs.slice(0, 1000).map(async (b) => {
      try { const r = await fetch(b.url); return await r.json(); } catch { return null; }
    }));
    return res.status(200).json({ total: blobs.length, pedidos: pedidos.filter(Boolean) });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ erro: 'Método não permitido.' });
}
