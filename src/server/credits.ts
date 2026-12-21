import type { AppEnv } from "./env";

export const CREDIT_PACK_MINUTES = 200;
export const CREDIT_PACK_PLAN = "credits_200" as const;
export type CreditPackPlan = typeof CREDIT_PACK_PLAN;

export type CreditSummary = {
  availableMinutes: number;
  nextExpiryAt: string | null;
};

export type CreditReservation = {
  id: string;
  userId: string;
  reservedMinutes: number;
};

type GrantRow = {
  id: string;
  remaining_minutes: number;
  status: "active" | "refunded" | "disputed" | "expired";
  expires_at: string;
};

type AllocationRow = {
  grant_id: string;
  minutes: number;
  remaining_minutes: number;
  status: GrantRow["status"];
  expires_at: string;
};

export function billableCreditMinutes(durationSeconds: number): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return 0;
  return Math.ceil(durationSeconds / 60);
}

export function planCreditAllocations(
  grants: Array<{ id: string; remainingMinutes: number }>,
  requestedMinutes: number,
): Array<{ grantId: string; minutes: number; expectedRemaining: number }> | null {
  if (!Number.isSafeInteger(requestedMinutes) || requestedMinutes <= 0) return null;
  let needed = requestedMinutes;
  const allocations: Array<{ grantId: string; minutes: number; expectedRemaining: number }> = [];
  for (const grant of grants) {
    if (needed === 0) break;
    if (!Number.isSafeInteger(grant.remainingMinutes) || grant.remainingMinutes <= 0) continue;
    const minutes = Math.min(grant.remainingMinutes, needed);
    allocations.push({
      grantId: grant.id,
      minutes,
      expectedRemaining: grant.remainingMinutes,
    });
    needed -= minutes;
  }
  return needed === 0 ? allocations : null;
}

export async function getCreditSummary(env: AppEnv, userId: string): Promise<CreditSummary> {
  const row = await env.DB.prepare(
    `SELECT COALESCE(SUM(remaining_minutes), 0) AS available_minutes,
            MIN(CASE WHEN remaining_minutes > 0 THEN expires_at END) AS next_expiry_at
       FROM credit_grants
      WHERE user_id = ?1 AND status = 'active'
        AND datetime(expires_at) > CURRENT_TIMESTAMP`,
  )
    .bind(userId)
    .first<{ available_minutes: number; next_expiry_at: string | null }>();
  return {
    availableMinutes: Number(row?.available_minutes ?? 0),
    nextExpiryAt: row?.next_expiry_at ?? null,
  };
}

/**
 * True while the user holds an unexpired credit-pack grant with minutes
 * remaining. Export gating accepts an active pack on its own: the pack is
 * what the upgrade prompt sells as unlocking SRT/VTT export, and requiring a
 * credit job id there would leave pack buyers with no working unlock path.
 */
export async function hasActiveCreditPack(env: AppEnv, userId: string): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT 1 FROM credit_grants
      WHERE user_id = ?1 AND status = 'active' AND remaining_minutes > 0
        AND datetime(expires_at) > CURRENT_TIMESTAMP
      LIMIT 1`,
  )
    .bind(userId)
    .first();
  return Boolean(row);
}

export async function grantCreditPack(
  env: AppEnv,
  input: {
    userId: string;
    requestId: string;
    productId: string;
    providerOrderId: string | null;
  },
): Promise<boolean> {
  const grantId = `credit_grant_${crypto.randomUUID()}`;
  const result = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO credit_grants
         (id, user_id, order_request_id, provider_order_id, product_id,
          purchased_minutes, remaining_minutes, status, expires_at, created_at, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?6, 'active',
               datetime('now', '+12 months'), CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT(order_request_id) DO NOTHING`,
    ).bind(
      grantId,
      input.userId,
      input.requestId,
      input.providerOrderId,
      input.productId,
      CREDIT_PACK_MINUTES,
    ),
    env.DB.prepare(
      `INSERT INTO credit_ledger
         (id, user_id, grant_id, order_request_id, delta_minutes, event_type,
          idempotency_key, created_at)
       SELECT ?1, ?2, id, ?3, ?4, 'purchase', ?5, CURRENT_TIMESTAMP
         FROM credit_grants
        WHERE order_request_id = ?3
       ON CONFLICT(idempotency_key) DO NOTHING`,
    ).bind(
      `credit_ledger_${crypto.randomUUID()}`,
      input.userId,
      input.requestId,
      CREDIT_PACK_MINUTES,
      `purchase:${input.requestId}`,
    ),
  ]);
  return (result[0]?.meta.changes ?? 0) > 0;
}

async function activeGrants(env: AppEnv, userId: string): Promise<GrantRow[]> {
  const result = await env.DB.prepare(
    `SELECT id, remaining_minutes, status, expires_at
       FROM credit_grants
      WHERE user_id = ?1 AND status = 'active' AND remaining_minutes > 0
        AND datetime(expires_at) > CURRENT_TIMESTAMP
      ORDER BY datetime(expires_at), created_at, id`,
  )
    .bind(userId)
    .all<GrantRow>();
  return result.results;
}

export async function reserveCreditMinutes(
  env: AppEnv,
  userId: string,
  requestedMinutes: number,
): Promise<CreditReservation | null> {
  const grants = await activeGrants(env, userId);
  const allocations = planCreditAllocations(
    grants.map((grant) => ({ id: grant.id, remainingMinutes: grant.remaining_minutes })),
    requestedMinutes,
  );
  if (!allocations) return null;

  const reservationId = `credit_res_${crypto.randomUUID()}`;
  const statements: D1PreparedStatement[] = [
    env.DB.prepare(
      `INSERT INTO credit_reservations
         (id, user_id, reserved_minutes, status, created_at, updated_at)
       VALUES (?1, ?2, ?3, 'reserved', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
    ).bind(reservationId, userId, requestedMinutes),
  ];
  for (const allocation of allocations) {
    statements.push(
      env.DB.prepare(
        `UPDATE credit_grants
            SET remaining_minutes = CASE
                  WHEN status = 'active'
                   AND datetime(expires_at) > CURRENT_TIMESTAMP
                   AND remaining_minutes = ?2
                  THEN remaining_minutes - ?3
                  ELSE -1
                END,
                updated_at = CURRENT_TIMESTAMP
          WHERE id = ?1 AND user_id = ?4`,
      ).bind(
        allocation.grantId,
        allocation.expectedRemaining,
        allocation.minutes,
        userId,
      ),
      env.DB.prepare(
        `INSERT INTO credit_reservation_allocations (reservation_id, grant_id, minutes)
         VALUES (?1, ?2, ?3)`,
      ).bind(reservationId, allocation.grantId, allocation.minutes),
    );
  }
  statements.push(
    env.DB.prepare(
      `INSERT INTO credit_ledger
         (id, user_id, reservation_id, delta_minutes, event_type, idempotency_key, created_at)
       VALUES (?1, ?2, ?3, ?4, 'reserve', ?5, CURRENT_TIMESTAMP)`,
    ).bind(
      `credit_ledger_${crypto.randomUUID()}`,
      userId,
      reservationId,
      -requestedMinutes,
      `reserve:${reservationId}`,
    ),
  );

  try {
    await env.DB.batch(statements);
    return { id: reservationId, userId, reservedMinutes: requestedMinutes };
  } catch (error) {
    console.warn("credit reservation conflict", { userId, requestedMinutes, error });
    return null;
  }
}

async function reservationAllocations(
  env: AppEnv,
  reservationId: string,
): Promise<AllocationRow[]> {
  const result = await env.DB.prepare(
    `SELECT a.grant_id, a.minutes, g.remaining_minutes, g.status, g.expires_at
       FROM credit_reservation_allocations a
       JOIN credit_grants g ON g.id = a.grant_id
      WHERE a.reservation_id = ?1
      ORDER BY datetime(g.expires_at) DESC, g.created_at DESC, g.id DESC`,
  )
    .bind(reservationId)
    .all<AllocationRow>();
  return result.results;
}

async function shrinkReservation(
  env: AppEnv,
  reservation: CreditReservation,
  targetMinutes: number,
): Promise<CreditReservation> {
  const releaseMinutes = reservation.reservedMinutes - targetMinutes;
  if (releaseMinutes <= 0) return reservation;
  const allocations = await reservationAllocations(env, reservation.id);
  let remainingToRelease = releaseMinutes;
  const statements: D1PreparedStatement[] = [];
  let restoredMinutes = 0;
  for (const allocation of allocations) {
    if (remainingToRelease === 0) break;
    const minutes = Math.min(allocation.minutes, remainingToRelease);
    if (allocation.status === "active" && new Date(allocation.expires_at).getTime() > Date.now()) {
      statements.push(
        env.DB.prepare(
          `UPDATE credit_grants
              SET remaining_minutes = remaining_minutes + ?2, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?1 AND status = 'active' AND datetime(expires_at) > CURRENT_TIMESTAMP`,
        ).bind(allocation.grant_id, minutes),
      );
      restoredMinutes += minutes;
    }
    if (minutes === allocation.minutes) {
      statements.push(
        env.DB.prepare(
          `DELETE FROM credit_reservation_allocations
            WHERE reservation_id = ?1 AND grant_id = ?2 AND minutes = ?3`,
        ).bind(reservation.id, allocation.grant_id, allocation.minutes),
      );
    } else {
      statements.push(
        env.DB.prepare(
          `UPDATE credit_reservation_allocations SET minutes = minutes - ?3
            WHERE reservation_id = ?1 AND grant_id = ?2 AND minutes = ?4`,
        ).bind(reservation.id, allocation.grant_id, minutes, allocation.minutes),
      );
    }
    remainingToRelease -= minutes;
  }
  if (remainingToRelease !== 0) throw new Error("Credit reservation allocations are inconsistent");
  statements.push(
    env.DB.prepare(
      `UPDATE credit_reservations
          SET reserved_minutes = CASE
                WHEN status = 'reserved' AND reserved_minutes = ?4 THEN ?2
                ELSE -1
              END,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = ?1 AND user_id = ?3`,
    ).bind(reservation.id, targetMinutes, reservation.userId, reservation.reservedMinutes),
  );
  if (restoredMinutes > 0) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO credit_ledger
           (id, user_id, reservation_id, delta_minutes, event_type, idempotency_key, created_at)
         VALUES (?1, ?2, ?3, ?4, 'release', ?5, CURRENT_TIMESTAMP)`,
      ).bind(
        `credit_ledger_${crypto.randomUUID()}`,
        reservation.userId,
        reservation.id,
        restoredMinutes,
        `resize:${reservation.id}:${targetMinutes}`,
      ),
    );
  }
  await env.DB.batch(statements);
  return { ...reservation, reservedMinutes: targetMinutes };
}

async function growReservation(
  env: AppEnv,
  reservation: CreditReservation,
  targetMinutes: number,
): Promise<CreditReservation | null> {
  const additionalMinutes = targetMinutes - reservation.reservedMinutes;
  if (additionalMinutes <= 0) return reservation;
  const grants = await activeGrants(env, reservation.userId);
  const allocations = planCreditAllocations(
    grants.map((grant) => ({ id: grant.id, remainingMinutes: grant.remaining_minutes })),
    additionalMinutes,
  );
  if (!allocations) return null;
  const statements: D1PreparedStatement[] = [];
  for (const allocation of allocations) {
    statements.push(
      env.DB.prepare(
        `UPDATE credit_grants
            SET remaining_minutes = CASE
                  WHEN status = 'active'
                   AND datetime(expires_at) > CURRENT_TIMESTAMP
                   AND remaining_minutes = ?2
                  THEN remaining_minutes - ?3
                  ELSE -1
                END,
                updated_at = CURRENT_TIMESTAMP
          WHERE id = ?1 AND user_id = ?4`,
      ).bind(
        allocation.grantId,
        allocation.expectedRemaining,
        allocation.minutes,
        reservation.userId,
      ),
      env.DB.prepare(
        `INSERT INTO credit_reservation_allocations (reservation_id, grant_id, minutes)
         VALUES (?1, ?2, ?3)
         ON CONFLICT(reservation_id, grant_id) DO UPDATE SET minutes = minutes + excluded.minutes`,
      ).bind(reservation.id, allocation.grantId, allocation.minutes),
    );
  }
  statements.push(
    env.DB.prepare(
      `UPDATE credit_reservations
          SET reserved_minutes = CASE
                WHEN status = 'reserved' AND reserved_minutes = ?4 THEN ?2
                ELSE -1
              END,
              updated_at = CURRENT_TIMESTAMP
        WHERE id = ?1 AND user_id = ?3`,
    ).bind(reservation.id, targetMinutes, reservation.userId, reservation.reservedMinutes),
    env.DB.prepare(
      `INSERT INTO credit_ledger
         (id, user_id, reservation_id, delta_minutes, event_type, idempotency_key, created_at)
       VALUES (?1, ?2, ?3, ?4, 'reserve', ?5, CURRENT_TIMESTAMP)`,
    ).bind(
      `credit_ledger_${crypto.randomUUID()}`,
      reservation.userId,
      reservation.id,
      -additionalMinutes,
      `resize:${reservation.id}:${targetMinutes}`,
    ),
  );
  try {
    await env.DB.batch(statements);
    return { ...reservation, reservedMinutes: targetMinutes };
  } catch (error) {
    console.warn("credit reservation resize conflict", {
      userId: reservation.userId,
      reservationId: reservation.id,
      targetMinutes,
      error,
    });
    return null;
  }
}

export async function releaseCreditReservation(
  env: AppEnv,
  reservation: CreditReservation,
): Promise<void> {
  const row = await env.DB.prepare(
    `SELECT status, reserved_minutes FROM credit_reservations
      WHERE id = ?1 AND user_id = ?2`,
  )
    .bind(reservation.id, reservation.userId)
    .first<{ status: string; reserved_minutes: number }>();
  if (!row || row.status !== "reserved") return;
  const shrunk = await shrinkReservation(
    env,
    { ...reservation, reservedMinutes: row.reserved_minutes },
    0,
  );
  await env.DB.prepare(
    `UPDATE credit_reservations SET status = 'released', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?1 AND user_id = ?2 AND status = 'reserved' AND reserved_minutes = ?3`,
  )
    .bind(reservation.id, reservation.userId, shrunk.reservedMinutes)
    .run();
}

export async function consumeCreditReservation(
  env: AppEnv,
  reservation: CreditReservation,
  actualMinutes: number,
): Promise<{ creditJobId: string } | null> {
  if (!Number.isSafeInteger(actualMinutes) || actualMinutes <= 0) return null;
  const grown =
    actualMinutes > reservation.reservedMinutes
      ? await growReservation(env, reservation, actualMinutes)
      : reservation;
  if (!grown) return null;
  const adjusted = await shrinkReservation(env, grown, actualMinutes);
  const creditJobId = `credit_job_${crypto.randomUUID()}`;
  const result = await env.DB.batch([
    env.DB.prepare(
      `UPDATE credit_reservations
          SET status = 'consumed', updated_at = CURRENT_TIMESTAMP
        WHERE id = ?1 AND user_id = ?2 AND status = 'reserved' AND reserved_minutes = ?3
          AND NOT EXISTS (
            SELECT 1
              FROM credit_reservation_allocations a
              JOIN credit_grants g ON g.id = a.grant_id
             WHERE a.reservation_id = ?1
               AND (g.status <> 'active' OR datetime(g.expires_at) <= CURRENT_TIMESTAMP)
          )`,
    ).bind(adjusted.id, adjusted.userId, actualMinutes),
    env.DB.prepare(
      `INSERT INTO credit_jobs
         (id, user_id, reservation_id, billed_minutes, translation_used, created_at)
       SELECT ?1, ?2, ?3, ?4, 0, CURRENT_TIMESTAMP
        WHERE EXISTS (
          SELECT 1 FROM credit_reservations
           WHERE id = ?3 AND user_id = ?2 AND status = 'consumed'
        )
       ON CONFLICT(reservation_id) DO NOTHING`,
    ).bind(creditJobId, adjusted.userId, adjusted.id, actualMinutes),
    env.DB.prepare(
      `INSERT INTO credit_ledger
         (id, user_id, reservation_id, delta_minutes, event_type, idempotency_key, created_at)
       VALUES (?1, ?2, ?3, 0, 'consume', ?4, CURRENT_TIMESTAMP)
       ON CONFLICT(idempotency_key) DO NOTHING`,
    ).bind(
      `credit_ledger_${crypto.randomUUID()}`,
      adjusted.userId,
      adjusted.id,
      `consume:${adjusted.id}`,
    ),
  ]);
  return (result[0]?.meta.changes ?? 0) > 0 ? { creditJobId } : null;
}

export async function canAccessCreditJob(
  env: AppEnv,
  userId: string,
  creditJobId: string | null | undefined,
): Promise<boolean> {
  if (!creditJobId) return false;
  const row = await env.DB.prepare(
    `SELECT 1 FROM credit_jobs WHERE id = ?1 AND user_id = ?2
        AND NOT EXISTS (SELECT 1 FROM credit_reservation_allocations a
          JOIN credit_grants g ON g.id = a.grant_id
          WHERE a.reservation_id = credit_jobs.reservation_id AND g.status IN ('refunded','disputed'))
        LIMIT 1`,
  )
    .bind(creditJobId, userId)
    .first();
  return Boolean(row);
}

export async function claimCreditTranslation(
  env: AppEnv,
  userId: string,
  creditJobId: string | null | undefined,
): Promise<boolean> {
  if (!creditJobId) return false;
  const result = await env.DB.prepare(
    `UPDATE credit_jobs SET translation_used = 1
      WHERE id = ?1 AND user_id = ?2 AND translation_used = 0
        AND NOT EXISTS (SELECT 1 FROM credit_reservation_allocations a
          JOIN credit_grants g ON g.id = a.grant_id
          WHERE a.reservation_id = credit_jobs.reservation_id AND g.status IN ('refunded','disputed'))`,
  )
    .bind(creditJobId, userId)
    .run();
  return result.meta.changes > 0;
}

export async function releaseCreditTranslationClaim(
  env: AppEnv,
  userId: string,
  creditJobId: string,
): Promise<void> {
  await env.DB.prepare(
    `UPDATE credit_jobs SET translation_used = 0
      WHERE id = ?1 AND user_id = ?2 AND translation_used = 1`,
  )
    .bind(creditJobId, userId)
    .run();
}

export async function revokeCreditGrantByProviderOrder(
  env: AppEnv,
  providerOrderId: string,
  reason: "refund" | "dispute",
): Promise<boolean> {
  const grant = await env.DB.prepare(
    `SELECT id, user_id, order_request_id, remaining_minutes
       FROM credit_grants
      WHERE provider_order_id = ?1 AND status = 'active' LIMIT 1`,
  )
    .bind(providerOrderId)
    .first<{
      id: string;
      user_id: string;
      order_request_id: string;
      remaining_minutes: number;
    }>();
  if (!grant) return false;
  const result = await env.DB.batch([
    env.DB.prepare(
      `UPDATE credit_grants
          SET status = ?2, remaining_minutes = 0, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?1 AND status = 'active' AND remaining_minutes = ?3`,
    ).bind(grant.id, reason === "refund" ? "refunded" : "disputed", grant.remaining_minutes),
    env.DB.prepare(
      `INSERT INTO credit_ledger
         (id, user_id, grant_id, order_request_id, delta_minutes, event_type,
          idempotency_key, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, CURRENT_TIMESTAMP)
       ON CONFLICT(idempotency_key) DO NOTHING`,
    ).bind(
      `credit_ledger_${crypto.randomUUID()}`,
      grant.user_id,
      grant.id,
      grant.order_request_id,
      -grant.remaining_minutes,
      reason,
      `${reason}:${providerOrderId}`,
    ),
  ]);
  return (result[0]?.meta.changes ?? 0) > 0;
}

export async function revokeCreditGrantByProviderTransaction(
  env: AppEnv,
  providerTransactionId: string,
  reason: "refund" | "dispute",
): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT g.provider_order_id
       FROM credit_grants g
       JOIN orders o ON o.request_id = g.order_request_id
      WHERE o.provider_transaction_id = ?1 AND g.status = 'active' LIMIT 1`,
  )
    .bind(providerTransactionId)
    .first<{ provider_order_id: string | null }>();
  return row?.provider_order_id
    ? revokeCreditGrantByProviderOrder(env, row.provider_order_id, reason)
    : false;
}
