import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Screen } from '@/components/ui/Screen'
import { useAuth } from './authContext'
import { ErrorText } from '@/components/ui/ErrorText'

export function LoginScreen({ error }: { error?: string }) {
  const { signIn } = useAuth()
  const [pending, setPending] = useState(false)

  const onSignIn = async () => {
    setPending(true)
    await signIn()
    setPending(false)
  }

  return (
    <Screen title="mLogistic">
      <div className="m-auto flex w-full max-w-xs flex-col items-center gap-6 text-center">
        <img src="./favicon.svg" alt="" className="size-24" />
        <p className="text-muted">
          Présence au bureau, trajets vélo et récaps, avec ton compte Marmelab.
        </p>
        <Button
          variant="primary"
          className="w-full"
          disabled={pending}
          onClick={() => void onSignIn()}
        >
          {pending ? 'Connexion...' : 'Se connecter avec Google'}
        </Button>
        <ErrorText message={error} />
      </div>
    </Screen>
  )
}
