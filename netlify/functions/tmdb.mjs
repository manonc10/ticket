import { handleTmdb } from '../lib/tmdb-core.mjs';
export default async (req) => handleTmdb(req, process.env.TMDB_KEY || '');
export const config = { path: '/api/tmdb' };
