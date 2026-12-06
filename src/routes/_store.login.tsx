import { createFileRoute } from '@tanstack/react-router';
import { CustomerAuth } from '@/components/auth/CustomerAuth';
import { pageMeta } from '@/components/layout/PageMeta';
export const Route = createFileRoute('/_store/login')({ head: () => pageMeta('Customer Login — RYFT', 'Sign in to RYFT with Google or a secure email link to manage your orders and saved accessories.'), component: CustomerAuth });
