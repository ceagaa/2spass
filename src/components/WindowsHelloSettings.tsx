import { useState, type FormEvent } from 'react'
import { Fingerprint } from 'lucide-react'
import { useToast } from '../context/ToastContext'
import { Button } from './ui/Button'
import { Input } from './ui/Input'

interface WindowsHelloSettingsProps {
  enabled: boolean
  onEnable: (masterPassword: string) => Promise<void>
  onDisable: () => Promise<void>
}

export function WindowsHelloSettings({
  enabled,
  onEnable,
  onDisable,
}: WindowsHelloSettingsProps) {
  const { toast } = useToast()
  const [masterPassword, setMasterPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await onEnable(masterPassword)
      setMasterPassword('')
      toast('Windows Hello configurado para este navegador.', 'success')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível configurar Windows Hello.')
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    setError(null)
    setBusy(true)
    try {
      await onDisable()
      toast('Desbloqueio com Windows Hello desativado.', 'success')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível desativar Windows Hello.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mt-5 border-t border-line pt-5">
      <div className="mb-3 flex items-center gap-2">
        <Fingerprint size={17} className="text-brand" />
        <h3 className="text-sm font-medium text-ink">Windows Hello</h3>
      </div>
      <p className="mb-3 text-xs text-ink-secondary">
        Use a biometria ou o PIN do Windows para desbloquear neste dispositivo. A senha mestra
        continua disponível como alternativa.
      </p>

      {enabled ? (
        <div className="space-y-2">
          <p className="text-xs text-success">Desbloqueio com Windows Hello ativo neste navegador.</p>
          <Button type="button" variant="secondary" size="sm" loading={busy} onClick={() => void disable()}>
            Desativar neste navegador
          </Button>
          <p className="text-xs text-ink-tertiary">
            A desativação remove a configuração do app; a credencial cadastrada é gerenciada pelo Windows.
          </p>
        </div>
      ) : (
        <form onSubmit={(event) => void submit(event)} className="space-y-3">
          <Input
            name="windows-hello-master"
            label="Confirme com sua senha mestra"
            type="password"
            autoComplete="current-password"
            value={masterPassword}
            onChange={(event) => setMasterPassword(event.target.value)}
            required
          />
          <Button type="submit" loading={busy} disabled={!masterPassword}>
            Ativar Windows Hello
          </Button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  )
}
