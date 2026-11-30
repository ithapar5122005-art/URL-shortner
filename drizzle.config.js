import dotenv from 'dotenv';
import {defineConfig} from 'drizzle-kit';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const projectRoot = dirname(fileURLToPath(import.meta.url));

dotenv.config({path: resolve(projectRoot, '.env')});

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set in the project root .env file or environment.');
}

export default defineConfig({
    out: './drizzle',
    schema: resolve(projectRoot, 'models/index.js'),
    dialect: 'postgresql',
    dbCredentials: {
        url: databaseUrl,
    },
});