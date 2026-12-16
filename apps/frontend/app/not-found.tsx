import ProfileNotFound from './[domain]/not-found';

/**
 * Unmatched URLs, including unknown usernames (middleware routes those to a
 * path no route matches so they get a real 404 status), show the profile 404.
 */
export default ProfileNotFound;
