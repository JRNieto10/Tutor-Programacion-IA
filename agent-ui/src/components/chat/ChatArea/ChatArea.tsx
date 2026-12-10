'use client'

import ChatInput from './ChatInput'
import MessageArea from './MessageArea'

const ChatArea = () => {
  return (
    <main className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl bg-[#faf7ff]">

      {/* Conversación con desplazamiento independiente */}
      <div className="min-h-0 flex-1 overflow-hidden">
        <MessageArea />
      </div>

      {/* Campo de escritura siempre visible */}
      <div className="shrink-0 border-t border-[#e9ddff] bg-white px-4 py-4">
        <ChatInput />
      </div>

    </main>
  )
}

export default ChatArea