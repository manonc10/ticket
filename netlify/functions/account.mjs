import { getStore } from '@netlify/blobs';
import { handleAccount } from '../lib/account-core.mjs';
export default async (req) => handleAccount(getStore({ name: 'accounts', consistency: 'strong' }), req, process.env.TICKET_ADMIN_KEY || '');
export const config = { path: '/api/account' };
