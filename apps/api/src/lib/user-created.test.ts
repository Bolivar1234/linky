import { handleUserCreated } from './user-created';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const findUser = vi.fn();
const findSubscription = vi.fn();
vi.mock('@/lib/db', () => ({
  default: {
    query: {
      user: { findFirst: (...args: unknown[]) => findUser(...args) },
      subscription: {
        findFirst: (...args: unknown[]) => findSubscription(...args),
      },
    },
  },
}));

const ensurePersonalOrganization = vi.fn();
vi.mock('@/modules/organizations/utils', () => ({
  ensurePersonalOrganization: (...args: unknown[]) =>
    ensurePersonalOrganization(...args),
}));

const createNewStripeCustomer = vi.fn();
vi.mock('@/modules/billing/utils/create-new-stripe-customer', () => ({
  createNewStripeCustomer: (...args: unknown[]) =>
    createNewStripeCustomer(...args),
}));

const createNewSubscription = vi.fn();
vi.mock('@/modules/billing/utils/create-new-subscription', () => ({
  createNewSubscription: (...args: unknown[]) => createNewSubscription(...args),
}));

beforeEach(() => {
  vi.clearAllMocks();
  findUser.mockResolvedValue({
    id: 'user-1',
    email: 'person@example.com',
    name: 'Person',
  });
  findSubscription.mockResolvedValue(undefined);
  ensurePersonalOrganization.mockResolvedValue({ id: 'org-1' });
  createNewStripeCustomer.mockResolvedValue({ id: 'cus_1' });
  createNewSubscription.mockResolvedValue({ id: 'sub_1' });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('handleUserCreated', () => {
  it('returns the org id and skips Stripe when STRIPE_API_SECRET_KEY is unset', async () => {
    vi.stubEnv('STRIPE_API_SECRET_KEY', '');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(handleUserCreated({ userId: 'user-1' })).resolves.toBe(
      'org-1'
    );

    expect(createNewStripeCustomer).not.toHaveBeenCalled();
    expect(createNewSubscription).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('creates the Stripe customer and subscription when the key is set', async () => {
    vi.stubEnv('STRIPE_API_SECRET_KEY', 'sk_test_dummy');

    await expect(handleUserCreated({ userId: 'user-1' })).resolves.toBe(
      'org-1'
    );

    expect(createNewStripeCustomer).toHaveBeenCalledTimes(1);
    expect(createNewSubscription).toHaveBeenCalledTimes(1);
    expect(createNewSubscription).toHaveBeenCalledWith(
      expect.objectContaining({
        stripeCustomerId: 'cus_1',
        referenceId: 'org-1',
      })
    );
  });
});
