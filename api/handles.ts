import { Router } from "express";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { profiles, retiredHandles } from "@/db/schema";
import { handleSchema } from "@/api/auth";

const router = Router();

router.get("/availability", async (req, res) => {
  const query = z.object({ handle: handleSchema }).parse(req.query);

  const [profile] = await db
    .select({ handle: profiles.handle })
    .from(profiles)
    .where(eq(profiles.handle, query.handle))
    .limit(1);

  const [retired] = await db
    .select({ handle: retiredHandles.handle })
    .from(retiredHandles)
    .where(eq(retiredHandles.handle, query.handle))
    .limit(1);

  res.json({ available: !profile && !retired });
});

export default router;
