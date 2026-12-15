import { getSession } from '@/app/lib/auth';
import { NewPageDialog } from '@/components/NewPageDialog';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function NewPage() {
  const session = await getSession({
    fetchOptions: { headers: await headers() },
  });

  // getSession resolves to { data, error }, never null: check the user.
  if (!session?.data?.user) {
    redirect('/login?redirectTo=/new');
  }

  return <NewPageDialog open={true} />;
}
