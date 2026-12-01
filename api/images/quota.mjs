import { handleVercelRequest } from '../../lib/vercel-handler.mjs';

export const maxDuration = 10;
export default { fetch: handleVercelRequest };
