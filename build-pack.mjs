import {examples} from './web/tasks.js';
import fs from 'node:fs';
const out=fs.createWriteStream(process.argv[2]||'BRIE-Reasoning.jsonl');
for(const item of examples())out.write(JSON.stringify(item)+'\n');
out.end();
