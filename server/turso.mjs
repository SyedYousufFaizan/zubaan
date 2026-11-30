import { readFile, readdir } from 'node:fs/promises';
import { ROOM } from './domain.mjs';

const migrations = new URL('../drizzle/', import.meta.url);

async function initialize(client) {
  const files = (await readdir(migrations)).filter(name => /^\d+_.+\.sql$/u.test(name)).sort();
  const statements = await Promise.all(files.map(name => readFile(new URL(name, migrations), 'utf8')));
  await client.executeMultiple(statements.join('\n'));
}

export function tursoStore(client) {
  let ready;
  async function execute(sql, ...args) {
    ready ??= initialize(client).catch(error => {
      ready = undefined;
      throw error;
    });
    await ready;
    return client.execute({ sql, args });
  }

  return {
    read: async () => (await execute('SELECT version, document FROM demo_job WHERE id = ?', ROOM)).rows[0],
    readTranslation: async key => (await execute('SELECT translation FROM term_translation WHERE cache_key = ?', key)).rows[0]?.translation,
    cacheTranslation: (key, value) => execute('INSERT OR IGNORE INTO term_translation (cache_key, translation) VALUES (?, ?)', key, value),
    async write(version, document) {
      const result = version === 0
        ? await execute('INSERT OR IGNORE INTO demo_job (id, version, document) VALUES (?, 1, ?)', ROOM, document)
        : await execute('UPDATE demo_job SET version = version + 1, document = ? WHERE id = ? AND version = ?', document, ROOM, version);
      return result.rowsAffected === 1;
    }
  };
}
