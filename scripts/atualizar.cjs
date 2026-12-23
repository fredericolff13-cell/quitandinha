// Gera estoque.json a partir da planilha "Planograma completo" do sistema da loja.
// Uso: node scripts/atualizar.cjs <planilha.xlsx> <data-hora ISO da planilha>
const fs = require('fs'), path = require('path'), XLSX = require('xlsx');
const [, , arq, quando] = process.argv;
if (!arq || !quando || isNaN(new Date(quando))) { console.error('uso: node scripts/atualizar.cjs <planilha.xlsx> <ISO>'); process.exit(2); }
const raiz = path.join(__dirname, '..');
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const RULES = [['Cervejas e destilados',/cerveja|whisky|gin |vodka|vinho|heineken|brahma|stella/],
['Bebidas',/refrigerante|coca|pepsi|fanta|sprite|guarana|agua mineral|^agua|suco|energetic|monster|baly|gatorade|isotonic|powerade|cha /],
['Higiene e beleza',/shampoo|condicionador|fralda|escova dental|cotonete|gillette|absorvente|abs intimus|toalha umed|desodorante|antitrans|algodao|sabonete|creme dental|kit seda/],
['Limpeza e casa',/detergente|amaciante|downy|desinfetante|alcool|esponja|pano|sabao|saco (para )?lixo|ki-saco|filme pvc|pilha|acendedor|carvao|papel hig|pap hig|surflair|tenis/],
['Salgadinhos',/salgadinho|pringles|ruffles|lays|doritos|cheetos|cebolitos|yokitos|yokito|batata frita|torcida|pipoca|amend|tucs|tuca|crackers/],
['Doces e biscoitos',/chocolate|chiclete|trident|kit kat|bis |bis$|wafer|biscoito|bala|drops|halls|mentos|fini|tubes|bubbaloo|bombom|trento|pacoq|confeito|m&m|batom|galak|kinder|sonho de valsa|trakinas|barra de cereal|barras de cereal|adms|dentaduras|geleia|mel |cereal/],
['Frios e laticínios',/leite|queijo|manteiga|creme de leite|requeijao|iogurte/],
['Congelados',/pizza|hamburguer|sanduiche|lasanha|pao de alho|hotbowls|sorvete|picole|paleta/]];
const SMALL = new Set(['de','da','do','das','dos','e','com','sem','ao','a','em','c/']);
function tidy(s) {
  s = String(s).split(/\s+/).filter(Boolean).join(' ');
  const L = [...s].filter((c) => c.toLowerCase() !== c.toUpperCase());
  if (L.length && L.filter((c) => c === c.toUpperCase()).length / L.length > 0.7)
    s = s.toLowerCase().split(' ').map((x, i) => (i > 0 && SMALL.has(x)) || /^\d/.test(x) ? x : x.charAt(0).toUpperCase() + x.slice(1)).join(' ');
  return s;
}

global.window = {}; eval(fs.readFileSync(path.join(raiz, 'site/items.js'), 'utf8'));
const atualPath = path.join(raiz, 'estoque.json');
const atual = fs.existsSync(atualPath) ? JSON.parse(fs.readFileSync(atualPath, 'utf8')) : { itens: [] };
if (atual.atualizado && new Date(atual.atualizado) >= new Date(quando)) { console.log('SEM_MUDANCA: estoque.json ja e desta planilha ou mais novo'); process.exit(0); }
const catDe = new Map([...window.ITEMS, ...atual.itens].map((it) => [norm(it.n), it.c]));
const wb = XLSX.read(fs.readFileSync(arq), { type: 'buffer' });
const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
const hi = rows.findIndex((r) => r.some((c) => norm(c) === 'nome') && r.some((c) => norm(c).startsWith('qtd. atual')));
if (hi < 0) { console.error('ERRO: planilha sem as colunas Nome e Qtd. Atual'); process.exit(1); }
const h = rows[hi].map(norm);
const iN = h.indexOf('nome'), iQ = h.findIndex((c) => c.startsWith('qtd. atual')), iP = h.findIndex((c) => c.startsWith('preco')), iB = h.findIndex((c) => c.startsWith('codigo'));
if (iP < 0) { console.error('ERRO: planilha sem coluna de preco'); process.exit(1); }
const num = (v) => typeof v === 'number' ? v : Number(String(v).replace(/[^\d,.-]/g, '').replace(',', '.'));
const vistos = new Map(), itens = [];
const cod = (v) => { const d = String(v ?? '').replace(/\D/g, '').replace(/^0+/, ''); return d.length >= 6 && d.length <= 14 ? d : ''; };
for (const r of rows.slice(hi + 1)) {
  const nome = String(r[iN] || '').trim(), q = Math.floor(num(r[iQ])), p = num(r[iP]);
  if (!nome || !(q > 0) || !Number.isFinite(p) || p < 0) continue;
  const n = tidy(nome), k = norm(n), b = iB >= 0 ? cod(r[iB]) : '';
  if (vistos.has(k)) { const o = vistos.get(k); if (b && !(o.b || '').split(' ').includes(b)) o.b = o.b ? o.b + ' ' + b : b; continue; }
  let c = catDe.get(k); if (!c) c = (RULES.find(([, rx]) => rx.test(norm(nome))) || ['Mercearia'])[0];
  const it = { n, p: Math.round(p * 100) / 100, q, c }; if (b) it.b = b;
  vistos.set(k, it); itens.push(it);
}
if (itens.length < 50) { console.error('ERRO: so ' + itens.length + ' produtos com estoque; planilha suspeita, nada alterado'); process.exit(1); }
itens.sort((a, b) => norm(a.n).localeCompare(norm(b.n)));
fs.writeFileSync(atualPath, JSON.stringify({ atualizado: new Date(quando).toISOString(), arquivo: 'e-mail', itens }));
console.log('OK: ' + itens.length + ' produtos com estoque');
