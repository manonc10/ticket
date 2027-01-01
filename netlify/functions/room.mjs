import { getStore } from '@netlify/blobs';
import { handle } from '../lib/room-core.mjs';

export default async (req) => handle(getStore({ name: 'rooms', consistency: 'strong' }), req);

export const config = { path: '/api/room' };
