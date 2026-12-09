import { defineFunction } from '@aws-amplify/backend';

// Resolver for the incrementSplitCounter mutation. Runs in the data stack
// (resourceGroupName: 'data') so it can use the Amplify data client without
// a circular dependency.
export const incrementCounter = defineFunction({
  name: 'increment-counter',
  entry: './handler.ts',
  runtime: 22,
  timeoutSeconds: 10,
  memoryMB: 512,
  resourceGroupName: 'data',
});
