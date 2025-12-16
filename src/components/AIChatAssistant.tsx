import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, Bot, User as UserIcon, Sparkles } from 'lucide-react';
import { GoogleGenerativeAI, FunctionDeclaration, SchemaType, Part } from "@google/generative-ai";
import { weatherService } from '../services/weatherService';
import { TemperatureUnit } from '../types';

interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface AIChatAssistantProps {
  unit: TemperatureUnit;
}

// Helper để tạo ID an toàn (fallback nếu crypto.randomUUID không hỗ trợ)
const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for older browsers
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

const WELCOME_MESSAGE_ID = 'welcome';
const GEMINI_MODEL_NAME = 'gemini-1.5-pro';
const MAX_FUNCTION_CALL_LOOPS = 3;

const AIChatAssistant: React.FC<AIChatAssistantProps> = ({ unit }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      id: WELCOME_MESSAGE_ID,
      text: 'Xin chào! Tôi là trợ lý AI của WeatherPro. Tôi có thể giúp gì cho bạn hôm nay?'
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  // --- Định nghĩa công cụ (Tools) ---
  const weatherToolDeclaration: FunctionDeclaration = {
    name: 'getWeather',
    description: 'Lấy nhiệt độ và thời tiết hiện tại.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        city: { type: SchemaType.STRING, description: 'Tên thành phố' },
        unit: { type: SchemaType.STRING, description: 'Đơn vị nhiệt độ, "C" cho Celsius hoặc "F" cho Fahrenheit' },
      },
      required: ['city'],
    },
  };

  const forecastToolDeclaration: FunctionDeclaration = {
    name: 'getForecast',
    description: 'Lấy dự báo thời tiết những ngày tới.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        city: { type: SchemaType.STRING, description: 'Tên thành phố' },
        unit: { type: SchemaType.STRING, description: 'Đơn vị nhiệt độ, "C" cho Celsius hoặc "F" cho Fahrenheit' },
      },
      required: ['city'],
    },
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = { id: generateId(), role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // 1. Lấy API Key chuẩn Vite
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey) throw new Error("Chưa cấu hình VITE_GEMINI_API_KEY trong .env.local");

      const genAI = new GoogleGenerativeAI(apiKey);
      
      // 2. Sử dụng Model 'gemini-1.5-pro'
      const model = genAI.getGenerativeModel({
        model: GEMINI_MODEL_NAME, 
        systemInstruction: `Bạn là trợ lý thời tiết WeatherPro thân thiện. Đơn vị nhiệt độ người dùng đang chọn là: ${unit === 'C' ? 'Celsius (°C)' : 'Fahrenheit (°F)'}.
        - Trò chuyện vui vẻ với người dùng.
        - Khi được hỏi về thời tiết, HÃY DÙNG TOOL để lấy số liệu thực tế.
        - Trả lời ngắn gọn bằng tiếng Việt.`,
        tools: [{ functionDeclarations: [weatherToolDeclaration, forecastToolDeclaration] }],
      });
      const chat = model.startChat({
        history: messages.filter(m => m.id !== WELCOME_MESSAGE_ID).map(m => ({
            role: m.role,
            parts: [{ text: m.text }]
        }))
      });

      let result = await chat.sendMessage(userMessage.text);
      let response = await result.response;
      
      // 3. Xử lý gọi hàm (Function Calling)
      let functionCalls = response.functionCalls();
      let loopCount = 0; // Giới hạn số lần gọi hàm để tránh vòng lặp vô hạn
      while (functionCalls && functionCalls.length > 0 && loopCount < MAX_FUNCTION_CALL_LOOPS) {
        loopCount++;
        const functionResponseParts: Part[] = [];

        for (const fc of functionCalls) {
          const args: any = fc.args;
          const city = args.city || "Vietnam"; 
          const functionUnit = (args.unit === 'F' ? 'F' : 'C') as TemperatureUnit;
          let functionResult: any = { error: "Lỗi lấy dữ liệu" };

          try {
            if (fc.name === 'getWeather') functionResult = await weatherService.getWeather(city, functionUnit);
            else if (fc.name === 'getForecast') functionResult = await weatherService.getForecast(city, functionUnit);
          } catch (e) { console.error(e); }

          functionResponseParts.push({
            functionResponse: { name: fc.name, response: { result: functionResult } }
          });
        }
        
        if (functionResponseParts.length > 0) {
           result = await chat.sendMessage(functionResponseParts);
           response = await result.response;
           functionCalls = response.functionCalls();
        }
      }

      const aiResponseText = response.text();
      setMessages(prev => [...prev, { id: generateId(), role: 'model', text: aiResponseText }]);

    } catch (error: any) {
      console.error("AI Error:", error);
      let msg = 'Lỗi kết nối AI. Vui lòng thử lại sau.';
      if (error.message?.includes('404')) msg = 'Model AI không tìm thấy (404). Vui lòng kiểm tra lại cấu hình model.';
      setMessages(prev => [...prev, { id: generateId(), role: 'model', text: msg }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  // ... (Phần return giao diện giữ nguyên như cũ, chỉ copy logic ở trên là đủ)
  // Để an toàn, tôi gửi full phần return ở dưới để bạn copy đè cho dễ:
  
  return (
    <>
      <button onClick={() => setIsOpen(true)} className={`fixed bottom-6 right-6 p-4 bg-gradient-to-r from-primary to-blue-600 text-white rounded-full shadow-2xl hover:scale-105 transition-all z-50 flex items-center gap-2 ${isOpen ? 'hidden' : 'flex'}`}>
        <Sparkles className="w-6 h-6" /> <span className="font-semibold hidden sm:inline">Trợ lý AI</span>
      </button>

      {isOpen && (
        <div className="fixed bottom-6 right-6 w-full max-w-[380px] h-[550px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-10 duration-300">
          <div className="bg-gradient-to-r from-primary to-blue-600 p-4 flex justify-between items-center text-white">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <div><h3 className="font-bold">Trợ lý WeatherPro</h3><p className="text-xs text-blue-100 flex items-center gap-1"><span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>Online • Gemini</p></div>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/20 rounded-lg" title="Đóng chat" aria-label="Đóng chat"><X className="w-5 h-5" /></button>
          </div>

          <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-slate-50 scrollbar-thin">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`flex max-w-[85%] gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-indigo-100 text-indigo-600' : 'bg-blue-100 text-primary'}`}>
                    {msg.role === 'user' ? <UserIcon size={14} /> : <Bot size={16} />}
                  </div>
                  <div className={`p-3 rounded-2xl text-sm leading-relaxed ${msg.role === 'user' ? 'bg-primary text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-200 shadow-sm rounded-tl-none'}`}>
                    {msg.text}
                  </div>
                </div>
              </div>
            ))}
            {isLoading && <div className="flex justify-start"><div className="bg-white p-3 rounded-2xl ml-10 border border-slate-200 shadow-sm"><Loader2 className="w-4 h-4 animate-spin text-primary" /></div></div>}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 bg-white border-t border-slate-100">
            <div className="flex items-center gap-2 bg-slate-50 p-1.5 rounded-full border border-slate-200 focus-within:border-primary">
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyPress} placeholder="Hỏi về thời tiết..." disabled={isLoading} className="flex-grow px-3 py-1.5 bg-transparent outline-none text-slate-700 text-sm" />
              <button onClick={handleSend} disabled={!input.trim() || isLoading} className="p-2 bg-primary text-white rounded-full hover:bg-blue-600 disabled:opacity-50" aria-label="Gửi tin nhắn"><Send className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default AIChatAssistant;