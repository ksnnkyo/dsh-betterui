import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOCK_CATALOG_ENTRIES, buildDslSchema } from '../lib/catalog-spec.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const schema = buildDslSchema();
await fs.writeFile(path.join(root, 'dsl.schema.json'), `${JSON.stringify(schema, null, 2)}\n`);
process.stdout.write(`Generated dsl.schema.json (${BLOCK_CATALOG_ENTRIES.length} blocks)\n`);
