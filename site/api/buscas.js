import { put, list } from '@vercel/blob';

// Cada busca vira um arquivo pequeno cujo nome guarda o termo (em hexadecimal) e se achou produto.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'POST') {
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
    body = body || {};
    const termo = String(body.termo || '').normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 60);
    if (termo.length < 2) return res.status(400).json({ erro: 'termo' });
    const achou = Number(body.resultados) > 0 ? 1 : 0;
    await put(`buscas/${Date.now()}_${achou}_${Buffer.from(termo, 'utf8').toString('hex')}.txt`, '1', {
      access: 'public', contentType: 'text/plain', addRandomSuffix: true
    });
    return res.status(201).json({ ok: true });
  }

  if (req.method === 'GET') {
    if (!process.env.CHAVE_DONO || req.headers['x-chave'] !== process.env.CHAVE_DONO) {
      return res.status(401).json({ erro: 'Chave inválida.' });
    }
    let cursor, blobs = [];
    do {
      const r = await list({ prefix: 'buscas/', cursor, limit: 1000 });
      blobs = blobs.concat(r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor && blobs.length < 20000);
    const buscas = [];
    for (const b of blobs) {
      const m = b.pathname.match(/^buscas\/(\d+)_([01])_([0-9a-f]+)(?:-[A-Za-z0-9]+)?\.txt$/);
      if (!m) continue;
      const termo = Buffer.from(m[3], 'hex').toString('utf8');
      buscas.push({ termo, achou: m[2] === '1', em: new Date(Number(m[1])).toISOString() });
    }
    return res.status(200).json({ total: buscas.length, buscas });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ erro: 'Método não permitido.' });
}
