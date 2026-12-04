import { sql } from 'drizzle-orm';
import { familyMembers, familyMemberScreenings, users, userScreenings } from '@shared/schema';
import { db } from './db';

type Completion = {
  kind: 'personal' | 'family';
  ownerId: number;
  screeningId: number;
  recordId?: number;
  completedAt: string;
  appointmentDue: string | null;
  initialDue?: string;
};

type CompletionResult = {
  id: number;
  userId?: number;
  familyMemberId?: number;
  screeningId: number;
  lastCompleted: string;
  nextDue: string;
  status: string;
  createdAt?: string;
  scheduledNext: boolean;
};

export async function recordScreeningCompletion(input: Completion): Promise<CompletionResult | undefined> {
  const family = input.kind === 'family';
  const owner = family ? familyMembers : users;
  const table = family ? familyMemberScreenings : userScreenings;
  const ownerColumn = family ? familyMemberScreenings.familyMemberId : userScreenings.userId;
  const ownerName = sql.identifier(ownerColumn.name);
  const scope = sql`${ownerColumn} = ${input.ownerId} AND ${table.screeningId} = ${input.screeningId}`;
  // Legacy family requests have no row ID; a future recurrence is never their target.
  let record = sql`(${table.status} <> 'laterRecreated' OR ${table.nextDue} <= ${input.completedAt})`;
  if (input.recordId === 0) record = sql`${table.status} = 'completed'`;
  else if (input.recordId !== undefined) record = sql`${table.id} = ${input.recordId}`;
  const fields = sql`${ownerName}, screening_id, last_completed, next_due, status${family ? sql`, created_at` : sql``}`;
  const createdAt = family ? sql`, ${input.completedAt}::text` : sql``;
  const ownerResult = family ? sql`family_member_id AS "familyMemberId", created_at AS "createdAt"` : sql`user_id AS "userId"`;

  // The owner lock serializes requests even before a family screening row exists.
  const [, result] = await db.batch([
    db.execute(sql`SELECT ${owner.id} FROM ${owner} WHERE ${owner.id} = ${input.ownerId} FOR UPDATE`),
    db.execute<CompletionResult>(sql`
      WITH target AS (
        SELECT * FROM ${table}
        WHERE ${scope} AND ${record}
        ORDER BY CASE
          WHEN status <> 'completed' AND (
            next_due <= ${input.completedAt} OR NOT EXISTS (
              SELECT 1 FROM ${table} WHERE ${scope} AND status = 'completed'
            )
          ) THEN 0
          WHEN status = 'completed' THEN 1
          ELSE 2
        END, last_completed DESC NULLS LAST, next_due, id
        LIMIT 1
      ), updated AS (
        UPDATE ${table}
        SET status = 'completed', last_completed = ${input.completedAt}
        WHERE id = (SELECT id FROM target) AND status <> 'completed'
        RETURNING *
      ), initial AS (
        INSERT INTO ${table} (${fields})
        SELECT ${input.ownerId}, ${input.screeningId}, ${input.completedAt}, ${input.initialDue ?? null}::text, 'completed'${createdAt}
        FROM ${owner}
        WHERE ${owner.id} = ${input.ownerId}
          AND ${input.initialDue ?? null}::text IS NOT NULL
          AND NOT EXISTS (SELECT 1 FROM ${table} WHERE ${scope})
        RETURNING *
      ), completed AS (
        SELECT * FROM updated
        UNION ALL
        SELECT * FROM initial
      ), appointment AS (
        INSERT INTO ${table} (${fields})
        SELECT ${input.ownerId}, ${input.screeningId}, NULL, ${input.appointmentDue}::text, 'laterRecreated'${createdAt}
        FROM completed
        WHERE ${input.appointmentDue}::text IS NOT NULL AND NOT EXISTS (
          SELECT 1 FROM ${table}
          WHERE ${scope} AND ${table.id} <> completed.id
            AND ${table.status} <> 'completed' AND ${table.nextDue} > ${input.completedAt}
        )
        RETURNING id
      ), outcome AS (
        SELECT * FROM completed
        UNION ALL
        SELECT * FROM target WHERE NOT EXISTS (SELECT 1 FROM completed)
      )
      SELECT id, ${ownerResult}, screening_id AS "screeningId", last_completed AS "lastCompleted",
        next_due AS "nextDue", status, EXISTS (SELECT 1 FROM appointment) AS "scheduledNext"
      FROM outcome
    `),
  ]);
  return result.rows[0];
}
