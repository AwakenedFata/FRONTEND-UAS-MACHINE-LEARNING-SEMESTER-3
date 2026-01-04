import { useState, useEffect, useRef } from 'react'
import { Send, User, Loader2, AlertCircle, Menu, X, Trash2, Pencil, Check } from 'lucide-react'
import './App.css'

function App() {
  const [messages, setMessages] = useState([])
  const [inputMessage, setInputMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [sessionId, setSessionId] = useState('')
  const [error, setError] = useState(null)
  const [showSidebar, setShowSidebar] = useState(false)
  const [modelLoaded, setModelLoaded] = useState(false)
  const [editingIndex, setEditingIndex] = useState(null)
  const [editText, setEditText] = useState('')
  const [longPressIndex, setLongPressIndex] = useState(null)
  const [hoverIndex, setHoverIndex] = useState(null)
  
  const messagesEndRef = useRef(null)
  const longPressTimer = useRef(null)
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'

  useEffect(() => {
    const generateSessionId = () => {
      return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9)
    }
    setSessionId(generateSessionId())
    
    const initHealth = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/health`)
        const data = await response.json()
        setModelLoaded(data.model_loaded)
        
        if (!data.model_loaded) {
          setError('Model belum ditraining. Silakan hubungi admin.')
        }
      } catch {
        setError('Tidak dapat terhubung ke server.')
      }
    }

    initHealth()
    
    setMessages([{
      type: 'bot',
      text: 'Halo! Selamat datang di HLO\n\nAda yang bisa saya bantu? Silakan tanya tentang produk, harga, atau cara order!',
      timestamp: new Date().toISOString()
    }])
  }, [API_BASE_URL])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    const handleClickOutside = () => {
      setLongPressIndex(null)
    }
    document.addEventListener('click', handleClickOutside)
    return () => document.removeEventListener('click', handleClickOutside)
  }, [])

  const sendMessage = async (e, messageText = null, skipStateUpdate = false) => {
    if (e) e.preventDefault()
    
    const textToSend = messageText || inputMessage.trim()
    if (!textToSend || isLoading) return
    
    // Only update state if not skipping (not an edit)
    if (!skipStateUpdate) {
      const userMessage = {
        type: 'user',
        text: textToSend,
        timestamp: new Date().toISOString()
      }
      setMessages(prev => [...prev, userMessage])
      setInputMessage('')
    }
    
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: textToSend,
          session_id: sessionId
        })
      })

      const data = await response.json()

      if (data.success) {
        const botMessage = {
          type: 'bot',
          text: data.response,
          intent: data.intent,
          confidence: data.confidence,
          timestamp: data.timestamp
        }
        setMessages(prev => [...prev, botMessage])
      } else {
        throw new Error(data.message || 'Failed to get response')
      }
    } catch (err) {
      setError(err.message)
      
      setMessages(prev => [...prev, {
        type: 'error',
        text: 'Maaf, terjadi kesalahan. Silakan coba lagi.',
        timestamp: new Date().toISOString()
      }])
    } finally {
      setIsLoading(false)
    }
  }

  const clearAllChats = () => {
    setMessages([{
      type: 'bot',
      text: 'Semua chat telah dihapus. Ada yang bisa saya bantu?',
      timestamp: new Date().toISOString()
    }])
    setEditingIndex(null)
    setLongPressIndex(null)
    setHoverIndex(null)
  }

  const deleteMessage = (index) => {
    setMessages(prev => {
      const newMessages = [...prev]
      if (newMessages[index]?.type === 'user' && newMessages[index + 1]?.type === 'bot') {
        newMessages.splice(index, 2)
      } else {
        newMessages.splice(index, 1)
      }
      return newMessages.length === 0 ? [{
        type: 'bot',
        text: 'Ada yang bisa saya bantu?',
        timestamp: new Date().toISOString()
      }] : newMessages
    })
    setLongPressIndex(null)
  }

  const startEdit = (index, text) => {
    setEditingIndex(index)
    setEditText(text)
    setLongPressIndex(null)
    setHoverIndex(null)
  }

  const confirmEdit = async (index) => {
    if (!editText.trim()) return
    
    setMessages(prev => {
      const newMessages = [...prev]
      newMessages[index] = {
        ...newMessages[index],
        text: editText.trim()
      }
      if (newMessages[index + 1]?.type === 'bot') {
        newMessages.splice(index + 1, 1)
      }
      return newMessages
    })
    
    setEditingIndex(null)
    
    // Pass true to skip appending the user message again
    await sendMessage(null, editText.trim(), true)
  }

  const cancelEdit = () => {
    setEditingIndex(null)
    setEditText('')
  }

  const handleLongPressStart = (index) => {
    longPressTimer.current = setTimeout(() => {
      setLongPressIndex(index)
    }, 500)
  }

  const handleLongPressEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
    }
  }

  const formatTime = (timestamp) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="flex h-screen bg-dove-500">
      <div className={`${showSidebar ? 'translate-x-0' : '-translate-x-full'} fixed lg:relative lg:translate-x-0 w-72 bg-dove-400 transition-transform duration-300 ease-in-out z-50 flex flex-col h-full border-r border-dove-300/30`}>
        <div className="absolute inset-0 bg-gradient-to-b from-red-900/20 via-transparent to-red-900/10 pointer-events-none"></div>
        
        <div className="relative p-6 border-b border-dove-300/30">
          <div className="flex items-center justify-center">
            <div className="flex items-center justify-center gap-2 flex-1">
              <img src="/LOGO1.avif" alt="Logo 1" className="h-8 w-auto object-contain" />
              <span className="text-white font-bold text-lg">X</span>
              <img src="/HLOLOGO.avif" alt="HLO Logo" className="h-8 w-auto object-contain" />
            </div>
            <button onClick={() => setShowSidebar(false)} className="lg:hidden text-gray-400 hover:text-white absolute right-5">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-y-auto p-6 flex flex-col">
          <div className="flex-1">
            <div className="p-4 bg-red-900/20 rounded-lg border border-red-800/30 mb-6">
              <h4 className="text-sm font-semibold text-red-400 mb-2">Tips</h4>
              <ul className="text-xs text-red-300/80 space-y-1">
                <li>- Tanya tentang produk kaos</li>
                <li>- Cek harga merchandise</li>
                <li>- Cara order dan pembayaran</li>
                <li>- Info ongkir dan pengiriman</li>
              </ul>
            </div>
          </div>

          <button
            onClick={clearAllChats}
            className="w-full bg-dove-300/50 text-gray-300 py-2.5 px-4 rounded-lg hover:bg-red-900/30 hover:text-red-300 hover:border-red-700/50 transition-colors text-sm font-medium border border-dove-200/20"
          >
            Clear All Chats
          </button>
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="relative bg-dove-400 border-b border-dove-300/30 px-6 py-4">
          <div className="absolute inset-0 bg-gradient-to-r from-red-900/20 via-transparent to-red-900/10 pointer-events-none"></div>
          
          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setShowSidebar(true)}
                className="lg:hidden text-gray-400 hover:text-white"
              >
                <Menu className="w-6 h-6" />
              </button>
              <div className="w-12 h-12 rounded-full flex items-center justify-center overflow-hidden border-2 border-red-600/50 shadow-lg shadow-red-900/30">
                <img src="/HLOLOGO.avif" alt="HLO Logo" className="w-6 h-6 object-contain" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">NEXT COMMUNITY PROJECT!</h1>
                <p className="text-sm text-gray-400">
                  {modelLoaded ? '#WETOGETHER #OURALLCOMMUNITY' : 'Connecting...'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-4 bg-red-900/30 border border-red-700/50 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-red-400">Error</p>
              <p className="text-sm text-red-300 mt-1">{error}</p>
            </div>
            <button 
              onClick={() => setError(null)}
              className="text-red-500 hover:text-red-400"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        <div 
          className="flex-1 overflow-y-auto px-6 py-4 space-y-4 relative"
          style={{
            backgroundImage: 'url(/HLOXHOK.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
          }}
        >
          
          <div className="relative z-10 space-y-4">
            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex gap-3 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                onMouseEnter={() => setHoverIndex(index)}
                onMouseLeave={() => setHoverIndex(null)}
              >
                {message.type === 'bot' && (
                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border-2 border-red-600/50 shadow-lg shadow-red-900/30">
                    <img src="/HOKLOGO.png" alt="Bot" className="w-6 h-6 object-cover" />
                  </div>
                )}
                
                <div className={`max-w-2xl ${message.type === 'user' ? 'order-1' : 'order-2'}`}>
                  {editingIndex === index ? (
                    <div className="flex flex-col gap-2">
                      <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="bg-dove-500 text-white rounded-lg px-3 py-2 text-sm border border-red-600/50 focus:outline-none focus:ring-2 focus:ring-red-600/50 min-w-[200px]"
                        rows={2}
                        autoFocus
                      />
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={cancelEdit}
                          className="text-xs text-gray-400 hover:text-white px-2 py-1"
                        >
                          Batal
                        </button>
                        <button
                          onClick={() => confirmEdit(index)}
                          className="text-xs bg-red-600 text-white px-3 py-1 rounded hover:bg-red-500 flex items-center gap-1"
                        >
                          <Check className="w-3 h-3" /> Kirim
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div 
                      className={`relative rounded-2xl px-4 py-3 ${
                        message.type === 'user'
                          ? 'bg-gradient-to-r from-red-700 to-red-600 text-white'
                          : message.type === 'error'
                          ? 'bg-red-900/50 text-red-300 border border-red-700/50'
                          : 'bg-dove-300/90 backdrop-blur-sm text-gray-100 border border-dove-200/20'
                      }`}
                      onTouchStart={() => message.type === 'user' && handleLongPressStart(index)}
                      onTouchEnd={handleLongPressEnd}
                      onTouchCancel={handleLongPressEnd}
                    >
                      <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.text}</p>
                      
                      {message.intent && message.type === 'bot' && (
                        <div className="mt-2 pt-2 border-t border-dove-200/20">
                          <div className="flex items-center gap-2 text-xs text-gray-400">
                            <span>Intent: {message.intent}</span>
                            <span>-</span>
                            <span>Confidence: {(message.confidence * 100).toFixed(1)}%</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  <div className={`mt-1 flex items-center gap-2 ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                    {message.type === 'user' && !editingIndex && (
                      <div className={`flex items-center gap-1 transition-opacity duration-200 ${
                        hoverIndex === index || longPressIndex === index ? 'opacity-100' : 'opacity-0'
                      }`}>
                         <button
                            onClick={(e) => {
                              e.stopPropagation()
                              startEdit(index, message.text)
                            }}
                            className="p-1 hover:text-white text-gray-400 transition-colors"
                            title="Edit"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteMessage(index)
                            }}
                            className="p-1 hover:text-red-400 text-gray-400 transition-colors"
                            title="Hapus"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                      </div>
                    )}
                    <span className="text-xs text-gray-500">{formatTime(message.timestamp)}</span>
                  </div>
                </div>
                
                {message.type === 'user' && (
                  <div className="w-8 h-8 bg-dove-300 rounded-full flex items-center justify-center flex-shrink-0 border border-dove-200/30">
                    <User className="w-4 h-4 text-gray-300" />
                  </div>
                )}
              </div>
            ))}
            
            {isLoading && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden border-2 border-red-600/50 shadow-lg shadow-red-900/30">
                  <img src="/HOKLOGO.avif" alt="Bot" className="w-full h-full object-cover" />
                </div>
                <div className="bg-dove-300/90 backdrop-blur-sm rounded-2xl px-4 py-3 border border-dove-200/20">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-red-500" />
                    <span className="text-sm text-gray-400">Typing...</span>
                  </div>
                </div>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>
        </div>

        <div className="bg-dove-400 border-t border-dove-300/30 px-6 py-4">
          <form onSubmit={sendMessage} className="flex gap-3 items-center">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={modelLoaded ? "Ketik pesan Anda..." : "Menghubungkan..."}
              disabled={!modelLoaded || isLoading}
              className="flex-1 px-4 py-3 bg-dove-500 border border-dove-300/30 rounded-full text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-600/50 focus:border-transparent disabled:bg-dove-600 disabled:cursor-not-allowed h-12"
            />
            <button
              type="submit"
              disabled={!modelLoaded || isLoading || !inputMessage.trim()}
              className="bg-gradient-to-r from-red-700 to-red-600 text-white w-12 h-12 rounded-full hover:from-red-600 hover:to-red-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-900/30 flex items-center justify-center flex-shrink-0"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default App