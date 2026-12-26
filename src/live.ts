import type { World } from './sky/World';

/** The running sky, if there is one. The page works without it. */
export const live: { world: World | null } = { world: null };
