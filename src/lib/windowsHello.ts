import { fromBase64, hkdf, randomBytes, toBase64, utf8, type Bytes } from './crypto'
import type { WindowsHelloConfig } from './types'

const RP_NAME = '2sPass'
const PRF_CONTEXT = '2spass-windows-hello-v1'

function bytesFromBufferSource(value: BufferSource): Bytes {
  if (value instanceof ArrayBuffer) return new Uint8Array(value)
  return new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice()
}

function requirePRFCapability(): void {
  if (typeof window === 'undefined' || !window.isSecureContext) {
    throw new Error('Windows Hello exige uma conexão segura (HTTPS ou localhost).')
  }
  if (typeof PublicKeyCredential === 'undefined') {
    throw new Error('Este navegador não oferece suporte a Windows Hello.')
  }
}

async function getPRFOutput(config: WindowsHelloConfig): Promise<Bytes> {
  requirePRFCapability()
  const challenge = randomBytes(32)
  let assertion: Credential | null
  try {
    assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [
          {
            type: 'public-key',
            id: fromBase64(config.credentialId),
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 60_000,
        extensions: {
          prf: { eval: { first: fromBase64(config.prfSalt) } },
        },
      },
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      throw new Error('A autenticação Windows Hello foi cancelada ou expirou.')
    }
    throw error
  }
  if (!(assertion instanceof PublicKeyCredential)) {
    throw new Error('Não foi possível autenticar com Windows Hello.')
  }

  const output = assertion.getClientExtensionResults().prf?.results?.first
  if (!output) {
    throw new Error('Este autenticador não forneceu uma chave compatível com Windows Hello.')
  }
  return bytesFromBufferSource(output)
}

async function deriveWrappingKey(prfOutput: Bytes, userId: string): Promise<CryptoKey> {
  const raw = await hkdf(prfOutput, PRF_CONTEXT, utf8(userId), 32)
  try {
    return await crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, [
      'encrypt',
      'decrypt',
    ])
  } finally {
    raw.fill(0)
  }
}

export async function createWindowsHelloConfig(
  userId: string,
  email: string,
  rawEncryptionKey: Bytes,
): Promise<WindowsHelloConfig> {
  requirePRFCapability()
  if (typeof PublicKeyCredential.getClientCapabilities !== 'function') {
    throw new Error('Atualize o navegador para habilitar o desbloqueio com Windows Hello.')
  }
  const capabilities = await PublicKeyCredential.getClientCapabilities()
  if (capabilities['extension:prf'] !== true) {
    throw new Error('Este navegador ou dispositivo não oferece suporte ao desbloqueio seguro com Windows Hello.')
  }
  if (!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())) {
    throw new Error('Configure o Windows Hello neste dispositivo antes de ativar esta opção.')
  }

  const challenge = randomBytes(32)
  let credential: Credential | null
  try {
    credential = await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: { id: window.location.hostname, name: RP_NAME },
        user: {
          id: utf8(userId),
          name: email,
          displayName: email,
        },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          residentKey: 'required',
          userVerification: 'required',
        },
        attestation: 'none',
        timeout: 60_000,
        extensions: { prf: {} },
      },
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotAllowedError') {
      throw new Error('O cadastro do Windows Hello foi cancelado ou expirou.')
    }
    throw error
  }
  if (!(credential instanceof PublicKeyCredential)) {
    throw new Error('Não foi possível cadastrar o autenticador Windows Hello.')
  }
  if (credential.getClientExtensionResults().prf?.enabled !== true) {
    throw new Error('O autenticador selecionado não oferece suporte à proteção necessária para o cofre.')
  }

  const config: WindowsHelloConfig = {
    userId,
    credentialId: toBase64(new Uint8Array(credential.rawId)),
    prfSalt: toBase64(randomBytes(32)),
    wrappedKeyIv: '',
    wrappedEncryptionKey: '',
  }
  const prfOutput = await getPRFOutput(config)
  try {
    const wrappingKey = await deriveWrappingKey(prfOutput, userId)
    const iv = randomBytes(12)
    const wrapped = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: utf8(userId) },
      wrappingKey,
      rawEncryptionKey,
    )
    config.wrappedKeyIv = toBase64(iv)
    config.wrappedEncryptionKey = toBase64(new Uint8Array(wrapped))
    return config
  } finally {
    prfOutput.fill(0)
  }
}

export async function unwrapWindowsHelloKey(config: WindowsHelloConfig): Promise<Bytes> {
  const prfOutput = await getPRFOutput(config)
  try {
    const wrappingKey = await deriveWrappingKey(prfOutput, config.userId)
    const plaintext = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: fromBase64(config.wrappedKeyIv),
        additionalData: utf8(config.userId),
      },
      wrappingKey,
      fromBase64(config.wrappedEncryptionKey),
    )
    return new Uint8Array(plaintext)
  } catch {
    throw new Error('Windows Hello não conseguiu desbloquear o cofre. Use a senha mestra ou refaça a configuração.')
  } finally {
    prfOutput.fill(0)
  }
}
