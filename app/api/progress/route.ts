import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { backupEntries, isEntry, object } from '../../progress';

export const dynamic = 'force-dynamic';

function reply(data: unknown, status = 200) {
  return Response.json(data, {status, headers: {'Cache-Control': 'no-store'}});
}

async function loadEntries(db: D1Database, userId: string) {
  const {results} = await db.prepare('SELECT key, value FROM progress_entries WHERE user_id = ?')
    .bind(userId).all<{key: string; value: string}>();
  return Object.fromEntries(results.map(({key, value}) => [key, JSON.parse(value)]));
}

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return reply({error: 'unauthenticated'}, 401);
  if (!env.DB) return reply({error: 'storage_unavailable'}, 503);
  return reply({entries: await loadEntries(env.DB, user.userId)});
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return reply({error: 'unauthenticated'}, 401);
  if (!env.DB) return reply({error: 'storage_unavailable'}, 503);
  const database = env.DB;

  const body = await request.text();
  if (new TextEncoder().encode(body).length > 1500000) return reply({error: 'too_large'}, 413);
  let data: unknown;
  try { data = JSON.parse(body); }
  catch { return reply({error: 'invalid_json'}, 400); }
  if (!object(data)) return reply({error: 'invalid_request'}, 400);

  if (data.action === 'import') {
    const entries = backupEntries({version: 2, entries: data.entries});
    if (!entries) return reply({error: 'invalid_backup'}, 400);

    await database.prepare(`
      INSERT OR IGNORE INTO progress_entries (user_id, key, value)
      SELECT ?1, key, value FROM json_each(?2)
    `).bind(user.userId, JSON.stringify(Object.fromEntries(
      Object.entries(entries).map(([key, value]) => [key, JSON.stringify(value)]),
    ))).run();
    return reply({entries: await loadEntries(database, user.userId)});
  }

  if (data.action !== 'set' || typeof data.key !== 'string' || !isEntry(data.key, data.value)) {
    return reply({error: 'invalid_entry'}, 400);
  }
  await database.prepare(`
    INSERT INTO progress_entries (user_id, key, value) VALUES (?1, ?2, ?3)
    ON CONFLICT (user_id, key) DO UPDATE SET value = excluded.value
  `).bind(user.userId, data.key, JSON.stringify(data.value)).run();
  return reply({saved: true});
}
