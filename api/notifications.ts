import { Router } from "express";
import { z } from "zod";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { notifications, profiles } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { HttpError } from "@/lib/http";

const router = Router();
router.use(requireAuth);

const listSchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

router.get("/", async (req, res) => {
  const userId = req.userId ?? "";
  const { limit, offset } = listSchema.parse(req.query);

  // Buscar = entregar. Notificações pendentes são marcadas como entregues
  // quando o usuário as busca (o agendamento por delivery_hour fica para o cron).
  await db
    .update(notifications)
    .set({ deliveredAt: new Date() })
    .where(
      and(eq(notifications.recipientId, userId), isNull(notifications.deliveredAt)),
    );

  const rows = await db
    .select({
      id: notifications.id,
      type: notifications.type,
      postId: notifications.postId,
      payload: notifications.payload,
      createdAt: notifications.createdAt,
      readAt: notifications.readAt,
      actor: {
        handle: profiles.handle,
        displayName: profiles.displayName,
        avatarUrl: profiles.avatarUrl,
      },
    })
    .from(notifications)
    .leftJoin(profiles, eq(profiles.userId, notifications.actorId))
    .where(eq(notifications.recipientId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit)
    .offset(offset);

  res.json({
    notifications: rows,
    nextOffset: rows.length === limit ? offset + limit : null,
  });
});

router.patch("/read-all", async (req, res) => {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(notifications.recipientId, req.userId ?? ""),
        isNull(notifications.readAt),
      ),
    );

  res.json({ read: true });
});

router.patch("/:id/read", async (req, res) => {
  const id = z.string().uuid("Id de notificação inválido").parse(String(req.params.id));

  const [updated] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      and(eq(notifications.id, id), eq(notifications.recipientId, req.userId ?? "")),
    )
    .returning({ id: notifications.id, readAt: notifications.readAt });

  if (!updated) throw new HttpError(404, "Notificação não encontrada");

  res.json({ id: updated.id, readAt: updated.readAt });
});

export default router;
