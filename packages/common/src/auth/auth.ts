import {
  magicLinkClient,
  organizationClient,
} from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

export {
  DEFAULT_POST_LOGIN_PATH,
  postLoginPath,
  loginCallback,
  safeRedirectPath,
} from './redirect';

export const auth = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  plugins: [organizationClient(), magicLinkClient()],
});
