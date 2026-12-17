// The viewer's referral query and fragment do not belong to the creator.
export function profileShareUrl(location: Pick<URL, 'origin' | 'pathname'>) {
  return location.origin + location.pathname;
}
