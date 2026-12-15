import { defaultTeamName, getTeamDisplayName } from './index';
import { describe, expect, it } from 'vitest';

const user = { name: 'Vale', email: 'vale@example.com' };

describe('getTeamDisplayName', () => {
  it('shows the team name', () => {
    expect(getTeamDisplayName({ id: 'org-1', name: 'Personal' }, user)).toBe(
      'Personal'
    );
  });

  it('never shows a UUID or cuid used as a name', () => {
    expect(
      getTeamDisplayName(
        {
          id: '6f1c2d4e-1111-4a2b-9c3d-0123456789ab',
          name: '6f1c2d4e-1111-4a2b-9c3d-0123456789ab',
        },
        user
      )
    ).toBe('Vale');
    expect(
      getTeamDisplayName(
        { id: 'x', name: 'clx2abcdefghijklmnopqrstu' },
        { email: 'vale@example.com' }
      )
    ).toBe('vale@example.com');
  });

  it('falls back to the user name, then email, when the team has no name', () => {
    expect(getTeamDisplayName({ id: 'org-1', name: '  ' }, user)).toBe('Vale');
    expect(
      getTeamDisplayName(
        { id: 'org-1', name: null },
        { name: '', email: 'a@b.co' }
      )
    ).toBe('a@b.co');
    expect(getTeamDisplayName(undefined, undefined)).toBe('Personal');
  });
});

describe('defaultTeamName', () => {
  it('names a personal team after its owner', () => {
    expect(defaultTeamName({ type: 'personal', owner: user })).toBe('Vale');
  });

  it('uses the email local part when the owner has no name', () => {
    expect(
      defaultTeamName({
        type: 'personal',
        owner: { name: '', email: 'new.user@example.com' },
      })
    ).toBe('new.user');
  });

  it('falls back to Personal and My Team', () => {
    expect(defaultTeamName({ type: 'personal', owner: null })).toBe('Personal');
    expect(defaultTeamName({ type: 'team', owner: user })).toBe('My Team');
  });
});
