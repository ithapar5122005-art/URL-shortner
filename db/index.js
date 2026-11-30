import dotenv from 'dotenv';
import {drizzle} from 'drizzle-orm/node-postgres';
import {Pool} from 'pg';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {urlsTable, usertable} from '../models/index.js';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({path: resolve(projectRoot, '.env')});

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set in the project root .env file or environment.');
}

const pool = new Pool({connectionString: databaseUrl});

export const db = drizzle(pool, {schema: {urlsTable, usertable}});
