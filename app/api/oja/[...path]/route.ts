import { makeHandler } from '@/lib/bff';

const handler = makeHandler({
  portal: 'buyer',
  roles: ['buyer'],
  wrongPortal: (role) => (role === 'worker' ? 'This is a worker account. Please sign in on the Oja worker portal.' : 'This account cannot sign in here.'),
});

export const dynamic = 'force-dynamic';
export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
