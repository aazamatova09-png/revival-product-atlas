import { createFileRoute, redirect } from '@tanstack/react-router';
// Old address kept working for shared links.
export const Route = createFileRoute('/room')({ beforeLoad: () => { throw redirect({ to: '/match', statusCode: 301 }); } });
