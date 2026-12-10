'use client'

import { useStore } from '@/store'
import Messages from './Messages'

const MessageArea = () => {
  const { messages } = useStore()

  return (
    <div className="h-full min-h-0 w-full overflow-y-auto overscroll-contain px-4 py-6">
      {messages.length === 0 ? (
        <div className="flex min-h-full flex-col items-center justify-center text-center">
          <div className="mb-5 text-5xl">💜</div>

          <h2 className="mb-3 max-w-md text-2xl font-bold text-[#7852bc]">
            ¡Bienvenido a tu espacio de aprendizaje!
          </h2>

          <p className="max-w-lg text-sm leading-7 text-[#8976a4]">
            Soy tu Tutor de Programación con inteligencia artificial.
            Puedo ayudarte a comprender Python, resolver dudas,
            consultar información y aprender mediante ejemplos.
          </p>

          <div className="mt-6 rounded-2xl bg-[#f3ecff] px-5 py-4 text-sm text-[#68469f]">
            ✨ Escribe tu primera pregunta para comenzar.
          </div>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-2xl space-y-9 pb-8">
          <Messages messages={messages} />
        </div>
      )}
    </div>
  )
}

export default MessageArea