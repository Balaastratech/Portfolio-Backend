/**
 * Run a read once more if the first try fails (a sleeping serverless database
 * can miss the first connect). Only for idempotent reads: never wrap writes.
 */
export async function withOneRetry<T>(run: () => Promise<T>, pauseMs = 250): Promise<T> {
    try {
        return await run();
    } catch (firstError) {
        console.warn('Database read failed, retrying once:', firstError);
        await new Promise((resolve) => setTimeout(resolve, pauseMs));
        return run();
    }
}
