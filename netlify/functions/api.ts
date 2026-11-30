import type { Handler, HandlerResponse } from '@netlify/functions';
import serverless from 'serverless-http';
import { createApp } from '../../server/app.ts';
import { connectDatabase } from '../../server/config/db.ts';
import { ensureEnvAdminIfConfigured, seedCatalogIfNeeded } from '../../server/utils/seedData.ts';

const app = createApp();
const handleRequest = serverless(app);
let initialization: Promise<void> | null = null;

function toApiGatewayEvent(event: Parameters<Handler>[0]) {
  const requestUrl = new URL(event.rawUrl);
  const functionPrefix = '/.netlify/functions/api';
  const rewrittenPath = requestUrl.pathname.startsWith(functionPrefix)
    ? requestUrl.pathname.slice(functionPrefix.length)
    : requestUrl.pathname;
  const path =
    rewrittenPath === '/api' || rewrittenPath.startsWith('/api/')
      ? rewrittenPath
      : `/api${rewrittenPath.startsWith('/') ? rewrittenPath : `/${rewrittenPath}`}`;

  return {
    ...event,
    path,
    requestContext: {
      identity: {
        sourceIp: event.headers['x-nf-client-connection-ip'] || '',
      },
      requestId: event.headers['x-nf-request-id'] || '',
    },
  };
}

async function initialize(): Promise<void> {
  if (!initialization) {
    initialization = (async () => {
      const connected = await connectDatabase();
      if (!connected) {
        throw new Error('Unable to connect to MongoDB Atlas.');
      }
      await seedCatalogIfNeeded();
      await ensureEnvAdminIfConfigured();
    })().catch((error: unknown) => {
      initialization = null;
      throw error;
    });
  }
  await initialization;
}

export const handler: Handler = async (event, context) => {
  await initialize();
  const response = await handleRequest(toApiGatewayEvent(event), context);
  if (
    typeof response !== 'object' ||
    response === null ||
    !('statusCode' in response) ||
    typeof response.statusCode !== 'number'
  ) {
    throw new Error('The API handler returned an invalid response.');
  }
  const result = response as {
    statusCode: number;
    headers?: HandlerResponse['headers'];
    multiValueHeaders?: HandlerResponse['multiValueHeaders'];
    body?: string;
    isBase64Encoded?: boolean;
  };
  return {
    statusCode: result.statusCode,
    headers: result.headers,
    multiValueHeaders: result.multiValueHeaders,
    body: result.body,
    isBase64Encoded: result.isBase64Encoded,
  };
};
