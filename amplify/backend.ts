import { defineBackend } from '@aws-amplify/backend';
import { BillingMode } from 'aws-cdk-lib/aws-dynamodb';
import { data } from './data/resource';
import { incrementCounter } from './functions/increment-counter/resource';

const backend = defineBackend({ data, incrementCounter });

// Keep the counter table strictly inside the DynamoDB Always Free tier:
// provisioned 5 RCU / 5 WCU (free allowance is 25/25 + 25 GB) instead of
// on-demand billing. A one-row counter needs nowhere near 5 writes/second.
const counterTable = backend.data.resources.cfnResources.amplifyDynamoDbTables['SplitCounter'];
counterTable.billingMode = BillingMode.PROVISIONED;
counterTable.provisionedThroughput = { readCapacityUnits: 5, writeCapacityUnits: 5 };
