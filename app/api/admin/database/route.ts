import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/lib/db';
import { getDatabaseTable, getDatabaseTableInfo, getDatabaseTables } from '@/lib/database-console';
import { recordStaffActivity, requireSuperAdmin } from '@/lib/rbac';

const jsonObjectSchema = z.record(z.string(), z.unknown());

function valueExpression(type: string, value: unknown) {
  if (value === null) return sql`NULL`;
  if (type === 'json') return sql`${JSON.stringify(value)}::jsonb`;
  return sql`${value}`;
}

function selection(columns: Array<{ property: string; name: string; hidden: boolean }>) {
  const visible = columns.filter((column) => !column.hidden);
  return sql.join(visible.map((column) =>
    sql`${sql.identifier(column.name)} AS ${sql.identifier(column.property)}`,
  ), sql`, `);
}

async function readJson(request: NextRequest) {
  try {
    return { ok: true as const, value: await request.json() };
  } catch {
    return { ok: false as const };
  }
}

function databaseErrorResponse(error: unknown) {
  const code = typeof error === 'object' && error !== null && 'code' in error
    ? (error as { code?: unknown }).code
    : undefined;
  if (code === '23505') return NextResponse.json({ error: 'A record with one of these unique values already exists.' }, { status: 409 });
  if (code === '23503') return NextResponse.json({ error: 'A related record prevents this change. Check the linked records first.' }, { status: 409 });
  if (code === '23502' || (typeof code === 'string' && code.startsWith('22'))) {
    return NextResponse.json({ error: 'The database rejected one or more values. Check required fields and data types.' }, { status: 400 });
  }
  console.error('Super Admin database console operation failed', error);
  return NextResponse.json({ error: 'Database operation failed. Check the server logs and try again.' }, { status: 500 });
}

export async function GET(request: NextRequest) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;

  const tableKey = request.nextUrl.searchParams.get('table');
  if (!tableKey) return NextResponse.json({ tables: getDatabaseTables() });
  const config = getDatabaseTable(tableKey);
  const info = getDatabaseTableInfo(tableKey);
  if (!config || !info) return NextResponse.json({ error: 'Unknown database table.' }, { status: 404 });

  const parsedLimit = Number(request.nextUrl.searchParams.get('limit') ?? 100);
  const parsedOffset = Number(request.nextUrl.searchParams.get('offset') ?? 0);
  const limit = Number.isInteger(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 100;
  const offset = Number.isInteger(parsedOffset) ? Math.min(Math.max(parsedOffset, 0), 100000) : 0;
  const result = await db.execute(sql`
    SELECT ${selection(info.columns)}
    FROM ${sql.identifier(info.name)}
    ORDER BY ${sql.identifier(info.primaryKeyColumn)}
    LIMIT ${limit} OFFSET ${offset}
  `);
  return NextResponse.json({
    table: { key: info.key, label: info.label, primaryKey: info.primaryKey, columns: info.columns.filter((column) => !column.hidden) },
    rows: result.rows,
    limit,
    offset,
  });
}

export async function POST(request: NextRequest) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;
  const body = await readJson(request);
  if (!body.ok) return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const parsed = z.object({ table: z.string(), data: jsonObjectSchema }).safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: 'Provide a table and a JSON object for the new record.' }, { status: 400 });
  const info = getDatabaseTableInfo(parsed.data.table);
  if (!info) return NextResponse.json({ error: 'Unknown database table.' }, { status: 404 });

  const input = { ...parsed.data.data };
  if (parsed.data.table === 'carts') input.token = randomUUID();
  const columns = info.columns.filter((column) => (
    Object.prototype.hasOwnProperty.call(input, column.property)
    && (!column.hidden || (parsed.data.table === 'carts' && column.property === 'token'))
    && !(column.property === info.primaryKey && column.hasDefault)
  ));
  const allowed = new Set(info.columns
    .filter((column) => !column.hidden)
    .filter((column) => !(column.property === info.primaryKey && column.hasDefault))
    .map((column) => column.property));
  const invalidFields = Object.keys(parsed.data.data).filter((key) => !allowed.has(key));
  if (invalidFields.length) {
    return NextResponse.json({ error: `Fields cannot be set: ${invalidFields.join(', ')}` }, { status: 400 });
  }
  if (!columns.length) return NextResponse.json({ error: 'Provide at least one field for the new record.' }, { status: 400 });

  let result: { rows: Record<string, unknown>[] };
  try {
    result = await db.execute(sql`
      INSERT INTO ${sql.identifier(info.name)}
        (${sql.join(columns.map((column) => sql.identifier(column.name)), sql`, `)})
      VALUES
        (${sql.join(columns.map((column) => valueExpression(column.type, input[column.property])), sql`, `)})
      RETURNING ${sql.identifier(info.primaryKeyColumn)} AS ${sql.identifier(info.primaryKey)}
    `);
  } catch (error) {
    return databaseErrorResponse(error);
  }
  const created = result.rows[0] as Record<string, unknown> | undefined;
  if (!created) throw new Error('Database insert did not return the created record identifier.');
  await recordStaffActivity(guard.userId, 'create', info.key, String(created[info.primaryKey]));
  return NextResponse.json({ success: true, id: created[info.primaryKey] }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;
  const tableKey = request.nextUrl.searchParams.get('table') ?? '';
  const id = request.nextUrl.searchParams.get('id');
  const info = getDatabaseTableInfo(tableKey);
  if (!info) return NextResponse.json({ error: 'Unknown database table.' }, { status: 404 });
  if (!id) return NextResponse.json({ error: 'A record identifier is required.' }, { status: 400 });

  const body = await readJson(request);
  if (!body.ok) return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  const parsed = z.object({ data: jsonObjectSchema }).safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: 'Provide a JSON object containing the fields to update.' }, { status: 400 });
  const columns = info.columns.filter((column) => (
    !column.hidden && column.property !== info.primaryKey
    && Object.prototype.hasOwnProperty.call(parsed.data.data, column.property)
  ));
  const allowed = new Set(info.columns
    .filter((column) => !column.hidden && column.property !== info.primaryKey)
    .map((column) => column.property));
  const invalidFields = Object.keys(parsed.data.data).filter((key) => !allowed.has(key));
  if (invalidFields.length) {
    return NextResponse.json({ error: `Fields cannot be updated: ${invalidFields.join(', ')}` }, { status: 400 });
  }
  if (!columns.length) return NextResponse.json({ error: 'Provide at least one editable field.' }, { status: 400 });

  let result: { rows: Record<string, unknown>[] };
  try {
    result = await db.execute(sql`
      UPDATE ${sql.identifier(info.name)}
      SET ${sql.join(columns.map((column) =>
        sql`${sql.identifier(column.name)} = ${valueExpression(column.type, parsed.data.data[column.property])}`,
      ), sql`, `)}
      WHERE ${sql.identifier(info.primaryKeyColumn)} = ${id}
      RETURNING ${sql.identifier(info.primaryKeyColumn)} AS ${sql.identifier(info.primaryKey)}
    `);
  } catch (error) {
    return databaseErrorResponse(error);
  }
  const updated = result.rows[0] as Record<string, unknown> | undefined;
  if (!updated) return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
  await recordStaffActivity(guard.userId, 'update', info.key, String(updated[info.primaryKey]));
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireSuperAdmin();
  if (!guard.ok) return guard.response;
  const tableKey = request.nextUrl.searchParams.get('table') ?? '';
  const id = request.nextUrl.searchParams.get('id');
  const info = getDatabaseTableInfo(tableKey);
  if (!info) return NextResponse.json({ error: 'Unknown database table.' }, { status: 404 });
  if (!id) return NextResponse.json({ error: 'A record identifier is required.' }, { status: 400 });

  let result: { rows: Record<string, unknown>[] };
  try {
    result = await db.execute(sql`
      DELETE FROM ${sql.identifier(info.name)}
      WHERE ${sql.identifier(info.primaryKeyColumn)} = ${id}
      RETURNING ${sql.identifier(info.primaryKeyColumn)} AS ${sql.identifier(info.primaryKey)}
    `);
  } catch (error) {
    return databaseErrorResponse(error);
  }
  const deleted = result.rows[0] as Record<string, unknown> | undefined;
  if (!deleted) return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
  await recordStaffActivity(guard.userId, 'delete', info.key, String(deleted[info.primaryKey]));
  return NextResponse.json({ success: true });
}
