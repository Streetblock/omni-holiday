import { cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// Explicit build step for a static Pages deployment; runtime stays dependency-free.
const source = process.argv[2] ? resolve(process.argv[2]) : fileURLToPath(new URL('../../chronos-bridge/src/', import.meta.url));
const destination = fileURLToPath(new URL('../libs/chronos-bridge/src/', import.meta.url));
if (!existsSync(resolve(source, 'index.js'))) throw new Error('ChronosBridge src/index.js not found');
cpSync(source, destination, { recursive: true });
console.log('Synchronized ChronosBridge source into libs/chronos-bridge/src');
