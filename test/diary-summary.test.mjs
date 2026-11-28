import test from 'node:test';
import assert from 'node:assert/strict';

import { fetchDiarySummary, fetchEvidenceSummary } from '../src/lib/diary-summary.js';

test('evidence summary requests the full corpus without date bounds', async () => {
  const body = { firstDate: '2021-02-03', records: 6, barks: 4, recordedTimeBarkingSec: 190.25 };
  const result = await fetchEvidenceSummary({
    apiBase: 'https://public.example.test',
    fetchImpl: async (url) => {
      assert.equal(url.toString(), 'https://public.example.test/api/evidence-summary');
      return { ok: true, json: async () => body };
    },
  });
  assert.equal(result, body);
});

test('evidence summary handles an empty corpus and rejects errors or incomplete metrics', async () => {
  const body = { firstDate: null, records: 0, barks: 0, recordedTimeBarkingSec: 0 };
  assert.deepEqual(await fetchEvidenceSummary({
    fetchImpl: async () => ({ ok: true, json: async () => body }),
  }), body);
  await assert.rejects(fetchEvidenceSummary({
    fetchImpl: async () => ({ ok: false, status: 503, statusText: 'Unavailable' }),
  }), /Evidence summary request failed: 503/);
  await assert.rejects(fetchEvidenceSummary({
    fetchImpl: async () => ({ ok: true, json: async () => ({ totals: {} }) }),
  }), /invalid shape/);
});

test('diary summary requests an inclusive public date period', async () => {
  let requestedUrl;
  const body = {
    startDate: '2026-08-03',
    endDate: '2026-08-09',
    days: [],
    totals: { records: 0, disturbedTimeSec: 0, barks: 0 },
  };

  const result = await fetchDiarySummary({
    startDate: body.startDate,
    endDate: body.endDate,
    apiBase: 'https://public.example.test',
    fetchImpl: async (url) => {
      requestedUrl = url;
      return { ok: true, json: async () => body };
    },
  });

  assert.equal(
    requestedUrl.toString(),
    'https://public.example.test/api/diary-summary?startDate=2026-08-03&endDate=2026-08-09',
  );
  assert.equal(result, body);
});

test('diary summary rejects malformed responses', async () => {
  await assert.rejects(
    fetchDiarySummary({
      startDate: '2026-08-03',
      endDate: '2026-08-09',
      fetchImpl: async () => ({ ok: true, json: async () => ({ days: null }) }),
    }),
    /invalid shape/,
  );
});
