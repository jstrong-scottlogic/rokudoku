/**
 * Mulberry32 - A simple, fast 32-bit PRNG
 * Returns a function that generates random numbers in [0, 1)
 */
export function mulberry32(seed: number): () => number {
    let state = seed;
    return function(): number {
        let t = state += 0x6D2B79F5;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

/**
 * Convert ISO date string (YYYY-MM-DD) to a numeric seed
 */
export function dateToSeed(dateStr: string): number {
    const parts = dateStr.split('-');
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    // Combine: YYYYMMDD as a single integer
    return year * 10000 + month * 100 + day;
}

/**
 * Get today's date in ISO format (YYYY-MM-DD)
 */
export function getTodayISO(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}
