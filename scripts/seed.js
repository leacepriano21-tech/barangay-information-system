// Resets the working data files (data/*.json) to the demo data in data/seed/.
// The app also creates any missing working file from data/seed/ on first run, so this is only
// needed to start over. Stop the server first.
// Usage: npm run seed
import { copyFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const dataDir = path.join(import.meta.dirname, '..', 'data');
const seedDir = path.join(dataDir, 'seed');

const files = (await readdir(seedDir)).filter((file) => file.endsWith('.json'));
await Promise.all(files.map((file) => copyFile(path.join(seedDir, file), path.join(dataDir, file))));
// The id counters belong to the data they numbered, so they start over with the demo data.
await rm(path.join(dataDir, 'counters.json'), { force: true });

console.log(`Reset ${files.length} data files from data/seed/: ${files.join(', ')} (id counters cleared)`);
