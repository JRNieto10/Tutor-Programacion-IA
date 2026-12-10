
'use client'

import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { FileText, X, Loader2 } from 'lucide-react'
import { TextArea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { useStore } from '@/store'
import useAIChatStreamHandler from '@/hooks/useAIStreamHandler'
import { useQueryState } from 'nuqs'
import Icon from '@/components/ui/icon'

const API_URL = 'http://localhost:7777'

const MAX_FILE_SIZE = 5 * 1024 * 1024

const ALLOWED_EXTENSIONS = [
  'pdf',
  'docx',
  'txt',
  'py',
  'csv'
]

type UploadedFile = {
  id: string
  nombre: string
  fragmentos: number
}

const ChatInput = () => {
  const { chatInputRef } = useStore()

  const authToken = useStore((state) => state.authToken)
  const isStreaming = useStore((state) => state.isStreaming)

  const { handleStreamResponse } = useAIChatStreamHandler()

  const [selectedAgent] = useQueryState('agent')
  const [teamId] = useQueryState('team')

  const [inputMessage, setInputMessage] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const isAgentSelected = Boolean(selectedAgent || teamId)

  const removeFile = () => {
    setSelectedFile(null)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleFileSelection = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0]

    if (!file) return

    const extension = file.name
      .split('.')
      .pop()
      ?.toLowerCase()

    if (
      !extension ||
      !ALLOWED_EXTENSIONS.includes(extension)
    ) {
      toast.error(
        'Formato no permitido. Usa PDF, DOCX, TXT, PY o CSV.'
      )
      event.target.value = ''
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.error('El archivo no puede superar los 5 MB.')
      event.target.value = ''
      return
    }

    if (file.size === 0) {
      toast.error('El archivo está vacío.')
      event.target.value = ''
      return
    }

    setSelectedFile(file)
    toast.success(`Archivo seleccionado: ${file.name}`)
  }

  const getToken = () => {
    const token = authToken || useStore.getState().authToken

    if (!token) {
      throw new Error(
        'No se encontró la sesión. Inicia sesión nuevamente.'
      )
    }

    return token
  }

  const getErrorMessage = async (
    response: Response
  ): Promise<string> => {
    try {
      const data = await response.json()

      if (typeof data.detail === 'string') {
        return data.detail
      }
    } catch {
      // Conservamos el código HTTP.
    }

    return `Error HTTP ${response.status}`
  }

  const uploadFile = async (
    file: File,
    token: string
  ): Promise<UploadedFile> => {
    const formData = new FormData()

    formData.append('archivo', file)

    const response = await fetch(
      `${API_URL}/archivos/subir`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      }
    )

    if (!response.ok) {
      throw new Error(await getErrorMessage(response))
    }

    return response.json()
  }

  const handleSubmit = async () => {
    if (isStreaming || isUploading || !isAgentSelected) {
      return
    }

    const currentMessage = inputMessage.trim()
    const currentFile = selectedFile

    if (!currentMessage && !currentFile) {
      return
    }

    setIsUploading(true)

    try {
      let messageForAgent = currentMessage

      if (currentFile) {
        const token = getToken()

        // Guardar e indexar el documento en PgVector.
        const uploadedFile = await uploadFile(
          currentFile,
          token
        )

        if (useStore.getState().authToken !== token) {
          throw new Error(
            'La sesión cambió durante la carga del documento.'
          )
        }

        // Preparar la pregunta del estudiante.
        const question =
          currentMessage ||
          'Analiza este archivo. Explica su contenido y funcionamiento.'

        // Enviar únicamente la pregunta y el ID del documento.
        messageForAgent = [
          question,
          '',
          `DOCUMENTO ADJUNTO: ${uploadedFile.id}`
        ].join('\n')

        toast.success(
          `Archivo "${uploadedFile.nombre}" indexado correctamente.`
        )
      }

      // Enviar la pregunta al agente.
      await handleStreamResponse(messageForAgent)

      setInputMessage('')

      if (currentFile) {
        removeFile()
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : String(error)
      )
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="relative mx-auto mb-1 flex w-full max-w-2xl flex-col gap-2 font-geist">

      {selectedFile && (
        <div className="flex w-full items-center justify-between rounded-xl border border-[#d9c7f5] bg-[#f3ebff] px-3 py-2">

          <div className="flex min-w-0 items-center gap-2">
            <FileText
              size={18}
              className="shrink-0 text-[#8056cc]"
            />

            <span className="truncate text-sm text-[#59417f]">
              {selectedFile.name}
            </span>
          </div>

          <button
            type="button"
            onClick={removeFile}
            disabled={isUploading}
            className="ml-2 rounded-md p-1 text-[#8056cc] hover:bg-[#e5d7fa]"
            title="Quitar archivo"
            aria-label="Quitar archivo"
          >
            <X size={18} />
          </button>

        </div>
      )}

      <div className="flex w-full items-end justify-center gap-x-2">

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt,.py,.csv"
          onChange={handleFileSelection}
          className="hidden"
        />

        <Button
          type="button"
          size="icon"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={
            !isAgentSelected ||
            isStreaming ||
            isUploading
          }
          className="shrink-0 rounded-xl p-5"
          title="Adjuntar archivo"
          aria-label="Adjuntar archivo"
        >
          <span aria-hidden="true">📎</span>
        </Button>

        <TextArea
          placeholder={
            isUploading
              ? 'Procesando solicitud...'
              : 'Escribe tu pregunta...'
          }
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              !e.nativeEvent.isComposing &&
              !e.shiftKey &&
              !isStreaming &&
              !isUploading
            ) {
              e.preventDefault()
              void handleSubmit()
            }
          }}
          className="w-full border border-accent bg-primaryAccent px-4 text-sm text-primary focus:border-accent"
          disabled={!isAgentSelected || isUploading}
          ref={chatInputRef}
        />

        <Button
          type="button"
          onClick={handleSubmit}
          disabled={
            !isAgentSelected ||
            (!inputMessage.trim() && !selectedFile) ||
            isStreaming ||
            isUploading
          }
          size="icon"
          className="rounded-xl bg-primary p-5 text-primaryAccent"
          aria-label="Enviar mensaje o archivo"
        >
          {isUploading ? (
            <Loader2
              size={20}
              className="animate-spin"
            />
          ) : (
            <Icon
              type="send"
              color="primaryAccent"
            />
          )}
        </Button>

      </div>
    </div>
  )
}

export default ChatInput
