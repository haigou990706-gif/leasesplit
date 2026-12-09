import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import { getAmplifyDataClientConfig } from '@aws-amplify/backend/function/runtime';
import { env } from '$amplify/env/increment-counter';
import type { Schema } from '../../data/resource';

const { resourceConfig, libraryOptions } = await getAmplifyDataClientConfig(env);
Amplify.configure(resourceConfig, libraryOptions);
const client = generateClient<Schema>();

const COUNTER_KEY = 'global';
const MAX_PER_CALL = 500;

// Increments the public split counter by `by` (clamped to 1..500) and
// returns the new total. The counter stores only an aggregate integer:
// no file names, no file contents, no per-user data ever reach this API.
export const handler: Schema['incrementSplitCounter']['functionHandler'] = async (event) => {
  const raw = Math.floor(Number(event.arguments.by ?? 0));
  const by = Math.min(MAX_PER_CALL, Math.max(1, Number.isFinite(raw) ? raw : 1));

  const { data: existing } = await client.models.SplitCounter.get({ key: COUNTER_KEY });
  const next = (existing?.count ?? 0) + by;

  if (existing) {
    await client.models.SplitCounter.update({ key: COUNTER_KEY, count: next });
  } else {
    await client.models.SplitCounter.create({ key: COUNTER_KEY, count: next });
  }
  return next;
};
