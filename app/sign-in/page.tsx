import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'
import { AuthShell } from '@/components/auth/auth-shell'
import { getCurrentUser } from '@/lib/session'

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to Quire with a demo account or your own email and password.',
}

export default async function SignInPage() {
  const user = await getCurrentUser()
  if (user) redirect('/docs')

  return (
    <AuthShell>
      <AuthForm mode="sign-in" />
    </AuthShell>
  )
}
