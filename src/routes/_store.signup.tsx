import { createFileRoute } from '@tanstack/react-router';
import { CustomerAuth } from '@/components/auth/CustomerAuth';
import { pageMeta } from '@/components/layout/PageMeta';
export const Route = createFileRoute('/_store/signup')({
  staticData: { sitemap: false }, head: () => pageMeta('Create Your Account — RYFT', 'Join RYFT to save your favorites, delivery addresses, and orders.'), component: () => <CustomerAuth signup /> });
