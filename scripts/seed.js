// Resets the working data files (data/*.json) to the demo data in data/seed/.
// Usage: npm run seed
import { copyFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const dataDir = path.join(import.meta.dirname, '..', 'data');
const seedDir = path.join(dataDir, 'seed');

const files = (await readdir(seedDir)).filter((file) => file.endsWith('.json'));
await Promise.all(files.map((file) => copyFile(path.join(seedDir, file), path.join(dataDir, file))));

console.log(`Reset ${files.length} data files from data/seed/: ${files.join(', ')}`);
