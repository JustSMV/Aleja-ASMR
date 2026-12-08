// Función de Vercel para el buzón de ideas y comentarios de Aleja ASMR.
// POST  /api/feedback            -> guarda un mensaje (público)
// GET   /api/feedback            -> lista mensajes (requiere cabecera x-admin-key = ADMIN_KEY)
// DELETE /api/feedback?id=...    -> borra un mensaje (requiere x-admin-key)
//
// Almacenamiento: Upstash Redis por REST, sin dependencias. Vercel crea estas variables al conectar
// la base de datos desde Storage: KV_REST_API_URL y KV_REST_API_TOKEN
// (también acepta UPSTASH_REDIS_REST_URL y UPSTASH_REDIS_REST_TOKEN).

const LIST = 'aleja:feedback';
const CATEGORIES = ['idea', 'caso', 'error', 'encanta', 'otro'];

function store() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

async function redis(cfg, command) {
  const r = await fetch(cfg.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  const data = await r.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

function clean(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (_) { return {}; } }
  return {};
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const cfg = store();
  if (!cfg) return res.status(503).json({ ok: false, error: 'not_configured' });

  try {
    if (req.method === 'POST') {
      const b = readBody(req);
      const message = clean(b.message, 1200);
      if (message.length < 3) return res.status(400).json({ ok: false, error: 'empty' });
      const ip = clean((req.headers['x-forwarded-for'] || '').split(',')[0], 64) || 'anon';
      const allowed = await redis(cfg, ['SET', `aleja:rl:${ip}`, '1', 'EX', '15', 'NX']);
      if (allowed !== 'OK') return res.status(429).json({ ok: false, error: 'slow_down' });
      const item = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
        at: new Date().toISOString(),
        category: CATEGORIES.includes(b.category) ? b.category : 'otro',
        rating: Math.max(0, Math.min(5, parseInt(b.rating, 10) || 0)),
        name: clean(b.name, 40),
        message,
        level: Math.max(0, Math.min(999, parseInt(b.level, 10) || 0)),
        device: clean(b.device, 80),
      };
      await redis(cfg, ['LPUSH', LIST, JSON.stringify(item)]);
      await redis(cfg, ['LTRIM', LIST, '0', '499']);
      return res.status(200).json({ ok: true, id: item.id });
    }

    const admin = process.env.ADMIN_KEY;
    const given = req.headers['x-admin-key'];
    if (!admin || !given || given !== admin) return res.status(401).json({ ok: false, error: 'unauthorized' });

    if (req.method === 'GET') {
      const raw = (await redis(cfg, ['LRANGE', LIST, '0', '499'])) || [];
      const items = raw.map((s) => { try { return JSON.parse(s); } catch (_) { return null; } }).filter(Boolean);
      return res.status(200).json({ ok: true, items });
    }

    if (req.method === 'DELETE') {
      const id = clean(req.query && req.query.id, 40);
      const raw = (await redis(cfg, ['LRANGE', LIST, '0', '499'])) || [];
      const hit = raw.find((s) => { try { return JSON.parse(s).id === id; } catch (_) { return false; } });
      if (hit) await redis(cfg, ['LREM', LIST, '1', hit]);
      return res.status(200).json({ ok: true, removed: !!hit });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ ok: false, error: 'method' });
  } catch (e) {
    return res.status(500).json({ ok: false, error: 'server' });
  }
};
