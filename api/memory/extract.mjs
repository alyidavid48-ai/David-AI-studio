import { handleVercelRequest } from '../../lib/vercel-handler.mjs';

export const maxDuration = 60;
export default { fetch: handleVercelRequest };
