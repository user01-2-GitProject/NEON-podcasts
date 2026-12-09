// Shared constants — single source of truth for cross-cutting limits.
//
// Add a constant here instead of duplicating a magic number across files.
// If a value needs to diverge later, give it a distinct name; don't
// silently create another copy of the same number.

// Vercel caps request bodies at ~4.5 MB. We use 4 MB as a safe margin.
export const VERCEL_REQUEST_BODY_MAX_BYTES = 4 * 1024 * 1024;