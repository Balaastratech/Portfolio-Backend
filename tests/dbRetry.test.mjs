import test from 'node:test';
import assert from 'node:assert/strict';
import { withOneRetry } from '../dist/src/utils/dbRetry.js';

test('returns the result without retrying when the first try works', async () => {
    let calls = 0;
    const value = await withOneRetry(async () => { calls += 1; return 'ok'; }, 1);
    assert.equal(value, 'ok');
    assert.equal(calls, 1);
});

test('retries once and succeeds when the first try fails', async () => {
    let calls = 0;
    const value = await withOneRetry(async () => {
        calls += 1;
        if (calls === 1) throw new Error('Connection terminated due to connection timeout');
        return 'ok';
    }, 1);
    assert.equal(value, 'ok');
    assert.equal(calls, 2);
});

test('throws after exactly two tries when both fail', async () => {
    let calls = 0;
    await assert.rejects(withOneRetry(async () => { calls += 1; throw new Error('down'); }, 1), /down/);
    assert.equal(calls, 2);
});
