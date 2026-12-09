const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma');
const { authRequired } = require('../middleware/auth');
const { httpError } = require('../middleware/error');
const { receiptWhere, resolveReceiptScope, canWriteReceipt, memberSelfReceipt } = require('../lib/scope');
const { resolveWeekStart } = require('../lib/week');
const { receipt: serializeReceipt } = require('../lib/serialize');
const { logAudit } = require('../lib/audit');
const { ensureThankYou } = require('../lib/thanks');

const router = express.Router();
router.use(authRequired);

const proofSchema = z.object({
  name: z.string().min(1).max(255).optional().nullable(),
  type: z.string().min(1).max(120).optional().nullable(),
  size: z.number().int().nonnegative().optional().nullable(),
  data: z.string().min(1).optional().nullable(),
}).optional().nullable();

const createSchema = z.object({
  number: z.string().min(1).optional(),
  person: z.object({
    name: z.string().min(1),
    memberCode: z.string().optional().nullable(),
    userId: z.number().int().positive().optional().nullable(),
  }),
  type: z.string().min(1),
  value: z.number().nonnegative(),
  payment: z.enum(['dinheiro', 'pix', 'cartao']).optional(),
  sectorId: z.number().int().positive().optional().nullable(),
  congregationId: z.number().int().positive().optional().nullable(),
  date: z.string().optional(),
  status: z.string().optional(),
  comprovante: proofSchema,
  proofPending: z.boolean().optional(),
});

const updateSchema = z.object({
  person: z
    .object({
      name: z.string().min(1),
      memberCode: z.string().optional().nullable(),
      userId: z.number().int().positive().optional().nullable(),
    })
    .optional(),
  type: z.string().min(1).optional(),
  value: z.number().nonnegative().optional(),
  payment: z.enum(['dinheiro', 'pix', 'cartao']).optional(),
  date: z.string().optional(),
  status: z.string().optional(),
  number: z.string().min(1).optional(),
  comprovante: proofSchema,
  proofPending: z.boolean().optional(),
});

function generateNumber() {
  return String(Date.now()).slice(-8);
}

router.get('/', async (req, res, next) => {
  try {
    const where = receiptWhere(req.user);
    const { from, to, sectorId, congregationId, type, search, limit } = req.query;

    if (from || to) {
      where.date = {};
      if (from) where.date.gte = new Date(String(from));
      if (to) {
        const end = new Date(String(to));
        end.setHours(23, 59, 59, 999);
        where.date.lte = end;
      }
    }
    if (sectorId && req.user.role === 'sede') where.sectorId = Number(sectorId);
    if (congregationId && (req.user.role === 'sede' || req.user.role === 'tesoureiro_setor')) {
      where.congregationId = Number(congregationId);
    }
    if (type) where.type = String(type);
    if (search) where.personName = { contains: String(search), mode: 'insensitive' };

    const take = Math.min(Number(limit) || 200, 1000);
    const receipts = await prisma.receipt.findMany({ where, orderBy: { date: 'desc' }, take });
    res.json({ receipts: receipts.map(serializeReceipt) });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const receipt = await prisma.receipt.findFirst({ where: receiptWhere(req.user, { id: req.params.id }) });
    if (!receipt) throw httpError(404, 'Recebimento não encontrado');
    res.json({ receipt: serializeReceipt(receipt, true) });
  } catch (e) {
    next(e);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = createSchema.parse(req.body);
    const scope = await resolveReceiptScope(prisma, req.user, data);

    // Regra: n?o permitir lan?amento em movimento fechado (semana).
    const recDate = data.date ? new Date(data.date) : new Date();
    const { startOfWeekMonday, weekBounds } = require('../lib/week');
    const weekStart = startOfWeekMonday(recDate);
    const __weekRangeStart = new Date(weekStart); __weekRangeStart.setHours(0,0,0,0);
    const __weekRangeEnd = new Date(__weekRangeStart); __weekRangeEnd.setDate(__weekRangeEnd.getDate()+7);
    if (scope.congregationId) {
      const weekClosed = await prisma.weekClosure.findFirst({ where: { scope: 'congregacao', sectorId: scope.sectorId, congregationId: scope.congregationId, weekStart: { gte: __weekRangeStart, lt: __weekRangeEnd } } });
      if (weekClosed) throw httpError(400, 'Semana fechada para esta congrega??o. N?o ? poss?vel cadastrar recebimento em movimento fechado. Lance na pr?xima data aberta ou solicite reabertura ? inst?ncia superior.');
      if (scope.sectorId) {
        const sectorWeekClosed = await prisma.weekClosure.findFirst({ where: { scope: 'setor', sectorId: scope.sectorId, congregationId: null, weekStart: { gte: __weekRangeStart, lt: __weekRangeEnd } } });
        if (sectorWeekClosed) throw httpError(400, 'Semana do setor fechada. N?o ? poss?vel cadastrar recebimento em movimento fechado. Lance na pr?xima data aberta ou solicite reabertura ? inst?ncia superior.');
      }
    } else if (scope.sectorId) {
      const sectorWeekClosed = await prisma.weekClosure.findFirst({ where: { scope: 'setor', sectorId: scope.sectorId, congregationId: null, weekStart: { gte: __weekRangeStart, lt: __weekRangeEnd } } });
      if (sectorWeekClosed) throw httpError(400, 'Semana do setor fechada. N?o ? poss?vel cadastrar recebimento em movimento fechado. Lance na pr?xima data aberta ou solicite reabertura ? inst?ncia superior.');
    }

    let status = data.status || 'confirmado';
    let source = null;
    let createdById = req.user.sub;
    let personName = data.person?.name;
    let personMemberCode = data.person?.memberCode ?? null;
    let personUserId = data.person?.userId ?? null;
    let payment = data.payment || 'dinheiro';

    if (req.user.role === 'membro') {
      if (!req.user.memberCode) throw httpError(400, 'Membro sem código de identificação');
      const self = memberSelfReceipt(req.user);
      personName = self.person.name;
      personMemberCode = self.person.memberCode;
      personUserId = req.user.sub;
      payment = self.payment || 'pix';
      // Dízimo/oferta de casa entra como pendente até a tesouraria confirmar o PIX.
      status = 'pendente';
      source = 'membro';
    }

    const proof = data.comprovante || null;
    const proofPending = !!data.proofPending && !(proof && proof.data);
    const needsProof = payment === 'pix' || payment === 'cartao';
    if (needsProof && (!proof || !proof.data) && !proofPending) {
      throw httpError(400, 'Comprovante (foto) é obrigatório para recebimentos em PIX ou cartão. Se não for possível, marque para anexar depois.');
    }

    const receipt = await prisma.$transaction(async (tx) => {
      const created = await tx.receipt.create({
        data: {
          number: data.number || generateNumber(),
          personName,
          personMemberCode,
          personUserId,
          type: data.type,
          value: data.value,
          payment,
          status,
          source,
          proofName: proof?.name || null,
          proofType: proof?.type || null,
          proofSize: proof?.size != null ? Number(proof.size) : null,
          proofData: proof?.data || null,
          proofPending: proofPending,
          date: data.date ? new Date(data.date) : new Date(),
          sectorId: scope.sectorId,
          congregationId: scope.congregationId,
          createdById,
        },
      });
      // Dízimos confirmados de membros com celular entram na fila da sede.
      await ensureThankYou(tx, created, req.user);
      await logAudit(tx, {
        user: req.user,
        action: 'receipt.create',
        entity: 'Receipt',
        entityId: created.id,
        sectorId: created.sectorId,
        congregationId: created.congregationId,
        summary: `${created.type}: ${created.personName}`,
        after: { number: created.number, personName: created.personName, type: created.type, value: Number(created.value), payment: created.payment, status: created.status, hasProof: !!created.proofData },
      });
      return created;
    });
    res.status(201).json({ receipt: serializeReceipt(receipt, true) });
  } catch (e) {
    next(e);
  }
});

// Confirma o recebimento do PIX (dízimo/oferta declarado pelo membro).
router.put('/:id/confirm', async (req, res, next) => {
  try {
    const existing = await prisma.receipt.findUnique({ where: { id: req.params.id } });
    if (!existing) throw httpError(404, 'Recebimento não encontrado');
    if (!canWriteReceipt(req.user, existing)) throw httpError(403, 'Sem permissão para confirmar este recebimento');
    if (existing.status === 'confirmado') return res.json({ receipt: serializeReceipt(existing) });

    const receipt = await prisma.$transaction(async (tx) => {
      const updated = await tx.receipt.update({
        where: { id: existing.id },
        data: { status: 'confirmado', confirmedAt: new Date(), confirmedByEmail: req.user.email || null },
      });
      // A fila só nasce depois da confirmação do recebimento.
      await ensureThankYou(tx, updated, req.user);
      await logAudit(tx, {
        user: req.user,
        action: 'receipt.confirm',
        entity: 'Receipt',
        entityId: existing.id,
        sectorId: existing.sectorId,
        congregationId: existing.congregationId,
        summary: `Confirmação de PIX: ${existing.type} de ${existing.personName}`,
        before: { status: existing.status },
        after: { status: updated.status, confirmedByEmail: updated.confirmedByEmail },
      });
      return updated;
    });
    res.json({ receipt: serializeReceipt(receipt) });
  } catch (e) {
    next(e);
  }
});

const reviewSchema = z.object({
  reviewStatus: z.enum(['pending', 'reviewed', 'flagged', 'voided']).optional(),
  action: z.enum(['review', 'approve', 'flag', 'void', 'pending']).optional(),
  note: z.string().max(500).optional().nullable(),
});

function resolveReviewStatus(action, reviewStatus) {
  if (reviewStatus) return reviewStatus;
  if (action === 'approve' || action === 'review') return 'reviewed';
  if (action === 'flag') return 'flagged';
  if (action === 'void') return 'voided';
  if (action === 'pending') return 'pending';
  return null;
}

// Validação/conferência administrativa do lançamento (Fase 1 controle financeiro).
router.put('/:id/review', async (req, res, next) => {
  try {
    const data = reviewSchema.parse(req.body);
    const nextStatus = resolveReviewStatus(data.action, data.reviewStatus);
    if (!nextStatus) throw httpError(400, 'Informe action ou reviewStatus');
    const existing = await prisma.receipt.findUnique({ where: { id: req.params.id } });
    if (!existing) throw httpError(404, 'Recebimento não encontrado');
    if (!canWriteReceipt(req.user, existing)) throw httpError(403, 'Sem permissão para validar este recebimento');

    const receipt = await prisma.$transaction(async (tx) => {
      const updated = await tx.receipt.update({
        where: { id: existing.id },
        data: {
          reviewStatus: nextStatus,
          reviewedById: req.user.sub,
          reviewedByName: req.user.name || req.user.email || null,
          reviewedAt: new Date(),
          reviewNote: data.note ?? null,
        },
      });
      await logAudit(tx, {
        user: req.user,
        action: 'receipt.review',
        entity: 'Receipt',
        entityId: existing.id,
        sectorId: existing.sectorId,
        congregationId: existing.congregationId,
        summary: `Validação de ${existing.type}: ${nextStatus}`,
        before: { reviewStatus: existing.reviewStatus, reviewNote: existing.reviewNote ?? null },
        after: { reviewStatus: updated.reviewStatus, reviewNote: updated.reviewNote ?? null },
      });
      return updated;
    });
    res.json({ receipt: serializeReceipt(receipt) });
  } catch (e) {
    next(e);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const data = updateSchema.parse(req.body);
    const existing = await prisma.receipt.findUnique({ where: { id: req.params.id } });
    if (!existing) throw httpError(404, 'Recebimento não encontrado');
    if (!canWriteReceipt(req.user, existing)) throw httpError(403, 'Sem permissão para alterar este recebimento');

    const nextPayment = data.payment ?? existing.payment;
    const nextProof = (data.comprovante !== undefined) ? data.comprovante : null;
    const effectiveProofData = (data.comprovante !== undefined) ? (nextProof?.data || null) : (existing.proofData || null);
    const nextProofPending = (data.proofPending !== undefined) ? !!data.proofPending : !!existing.proofPending;
    const effectiveProofPending = !!nextProofPending && !effectiveProofData;
    if ((nextPayment === 'pix' || nextPayment === 'cartao') && !effectiveProofData && !effectiveProofPending) {
      throw httpError(400, 'Comprovante (foto) é obrigatório para recebimentos em PIX ou cartão. Se não for possível, marque para anexar depois.');
    }

    const receipt = await prisma.$transaction(async (tx) => {
      const updated = await tx.receipt.update({
        where: { id: req.params.id },
        data: {
          number: data.number ?? existing.number,
          personName: data.person?.name ?? existing.personName,
          personMemberCode: data.person ? data.person.memberCode ?? null : existing.personMemberCode,
          personUserId: data.person ? data.person.userId ?? null : existing.personUserId,
          type: data.type ?? existing.type,
          value: data.value ?? existing.value,
          payment: nextPayment,
          status: data.status ?? existing.status,
          date: data.date ? new Date(data.date) : existing.date,
          ...(data.comprovante !== undefined ? {
            proofName: nextProof?.name || null,
            proofType: nextProof?.type || null,
            proofSize: nextProof?.size != null ? Number(nextProof.size) : null,
            proofData: nextProof?.data || null,
          } : {}),
          ...((data.proofPending !== undefined || data.comprovante !== undefined) ? { proofPending: effectiveProofPending } : {}),
        },
      });
      await logAudit(tx, {
        user: req.user,
        action: 'receipt.update',
        entity: 'Receipt',
        entityId: existing.id,
        sectorId: existing.sectorId,
        congregationId: existing.congregationId,
        summary: `Alteração de ${existing.type}`,
        before: { number: existing.number, personName: existing.personName, type: existing.type, value: Number(existing.value), payment: existing.payment, status: existing.status },
        after: { number: updated.number, personName: updated.personName, type: updated.type, value: Number(updated.value), payment: updated.payment, status: updated.status, hasProof: !!updated.proofData },
      });
      return updated;
    });
    res.json({ receipt: serializeReceipt(receipt, true) });
  } catch (e) {
    next(e);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const existing = await prisma.receipt.findUnique({ where: { id: req.params.id } });
    if (!existing) throw httpError(404, 'Recebimento não encontrado');
    if (!canWriteReceipt(req.user, existing)) throw httpError(403, 'Sem permissão para excluir este recebimento');
    await prisma.$transaction(async (tx) => {
      await tx.receipt.delete({ where: { id: req.params.id } });
      await logAudit(tx, {
        user: req.user,
        action: 'receipt.delete',
        entity: 'Receipt',
        entityId: existing.id,
        sectorId: existing.sectorId,
        congregationId: existing.congregationId,
        summary: `Exclusão de ${existing.type}`,
        before: { number: existing.number, personName: existing.personName, type: existing.type, value: Number(existing.value), payment: existing.payment },
      });
    });
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
