const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma');
const { authRequired } = require('../middleware/auth');
const { httpError } = require('../middleware/error');

const router = express.Router();
router.use(authRequired);

const putSchema = z.object({
  key: z.string().min(1).max(80),
  value: z.string().max(500),
});

// GET /api/settings?keys=expense_alert_ratio,other
router.get('/', async (req, res, next) => {
  try {
    const keys = String(req.query.keys || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 50);
    const where = keys.length ? { key: { in: keys } } : undefined;
    const rows = await prisma.systemSetting.findMany({ where, orderBy: { key: 'asc' } });
    const items = {};
    for (const r of rows) items[r.key] = r.value;
    res.json({ data: { items } });
  } catch (e) { next(e); }
});

// PUT /api/settings  { key, value }  (sede only)
router.put('/', async (req, res, next) => {
  try {
    const role = String(req.user?.role || '');
    if (!['sede', 'admin_sede', 'tesoureiro_sede'].includes(role)) {
      throw httpError(403, 'Apenas a sede pode alterar esta configuração');
    }
    const body = putSchema.parse(req.body || {});
    const allowed = new Set(['expense_alert_ratio']);
    if (!allowed.has(body.key)) throw httpError(400, 'Configuração inválida');

    if (body.key === 'expense_alert_ratio') {
      const n = parseFloat(String(body.value).replace(',', '.'));
      const ratio = (n > 1 && n <= 100) ? (n / 100) : n;
      if (!isFinite(ratio) || ratio <= 0 || ratio > 1) throw httpError(400, 'Percentual inválido (use 1 a 100)');
      body.value = String(ratio);
    }

    const row = await prisma.systemSetting.upsert({
      where: { key: body.key },
      update: { value: body.value, updatedByUserId: req.user?.sub || null },
      create: { key: body.key, value: body.value, updatedByUserId: req.user?.sub || null },
    });
    res.json({ data: { key: row.key, value: row.value } });
  } catch (e) { next(e); }
});

module.exports = router;
