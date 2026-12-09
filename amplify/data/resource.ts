import { type ClientSchema, a, defineData } from '@aws-amplify/backend';
import { incrementCounter } from '../functions/increment-counter/resource';

// LeaseSplit backend: a single anonymous, aggregate counter of how many
// contracts have been split with the tool. All PDF processing stays in the
// browser; the only value that ever reaches AWS is an integer count.
//
// - SplitCounter: one row (key = 'global'), publicly readable via API key,
//   writable only by the increment-counter Lambda (allow.resource).
// - incrementSplitCounter: public mutation handled by Lambda, which clamps
//   each increment to 1..500 so a single call cannot inflate the total.
//
// Services created by this schema: AppSync (GraphQL API), DynamoDB (table),
// Lambda (mutation resolver) — all within their AWS free tiers at this scale.
const schema = a.schema({
  SplitCounter: a
    .model({
      key: a.string().required(),
      count: a.integer().required().default(0),
    })
    .identifier(['key'])
    .authorization((allow) => [allow.publicApiKey().to(['read'])]),
  incrementSplitCounter: a
    .mutation()
    .arguments({ by: a.integer().required() })
    .returns(a.integer())
    .handler(a.handler.function(incrementCounter))
    .authorization((allow) => [allow.publicApiKey()]),
}).authorization((allow) => [allow.resource(incrementCounter)]);

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'apiKey',
    apiKeyAuthorizationMode: { expiresInDays: 365 },
  },
});
