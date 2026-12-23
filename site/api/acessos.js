import { put, list } from '@vercel/blob';

// Cada visita vira um arquivo pequeno cujo nome guarda o horário. Nada identifica o visitante.
const TZ = 'America/Sao_Paulo';
const fDia = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const fHora = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' });

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'POST') {
    await put(`acessos/${Date.now()}.txt`, '1', { access: 'public', contentType: 'text/plain', addRandomSuffix: true });
    return res.status(201).json({ ok: true });
  }

  if (req.method === 'GET') {
    if (!process.env.CHAVE_DONO || req.headers['x-chave'] !== process.env.CHAVE_DONO) {
      return res.status(401).json({ erro: 'Chave inválida.' });
    }
    let cursor, blobs = [];
    do {
      const r = await list({ prefix: 'acessos/', cursor, limit: 1000 });
      blobs = blobs.concat(r.blobs);
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor && blobs.length < 50000);

    const agora = Date.now();
    const hoje = fDia.format(agora);
    const dias = [];
    for (let i = 13; i >= 0; i--) dias.push(fDia.format(agora - i * 86400000));
    const porDia = Object.fromEntries(dias.map((d) => [d, 0]));
    const porHora = Array(24).fill(0);
    let total = 0, nHoje = 0, semana = 0;
    for (const b of blobs) {
      const m = b.pathname.match(/^acessos\/(\d+)/);
      if (!m) continue;
      const ts = Number(m[1]);
      total++;
      const d = fDia.format(ts);
      if (d === hoje) nHoje++;
      if (agora - ts <= 7 * 86400000) semana++;
      if (d in porDia) porDia[d]++;
      porHora[Number(fHora.format(ts))]++;
    }
    return res.status(200).json({ total, hoje: nHoje, semana, porDia: dias.map((d) => ({ dia: d, n: porDia[d] })), porHora });
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ erro: 'Método não permitido.' });
}
