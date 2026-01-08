import React, { useState, useRef, useEffect, useMemo } from 'react';
import { MessageCircle, X, Send, Loader2, Bot, User as UserIcon, Sparkles } from 'lucide-react';
import { GoogleGenerativeAI, FunctionDeclaration, SchemaType, Part, Content } from "@google/generative-ai";
import { weatherService } from '../services/weatherService';
import { TemperatureUnit } from '../types';
import { useAIChat } from '../contexts/AIChatContext';

interface Message {
  id: string;
  role: 'user' | 'model';
  displayText: string;
  parts: Part[];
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
const GEMINI_MODEL_NAME = 'gemini-1.5-flash'; // Sửa model theo yêu cầu
const MAX_FUNCTION_CALL_LOOPS = 3;

const AIChatAssistant: React.FC<AIChatAssistantProps> = ({ unit }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'model',
      id: WELCOME_MESSAGE_ID,
      displayText: 'Xin chào! Tôi là trợ lý AI của WeatherPro. Tôi có thể giúp gì cho bạn hôm nay?',
      parts: [{ text: 'Xin chào! Tôi là trợ lý AI của WeatherPro. Tôi có thể giúp gì cho bạn hôm nay?' }]
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { currentCity } = useAIChat(); // Lấy thành phố hiện tại từ context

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

  // --- Tối ưu hóa: Memoize AI model và config để tránh khởi tạo lại không cần thiết ---
  const genAI = useMemo(() => {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      console.error("Chưa cấu hình VITE_GEMINI_API_KEY trong .env.local");
      return null;
    }
    return new GoogleGenerativeAI(apiKey);
  }, []);

  const tools = useMemo(() => [{ functionDeclarations: [weatherToolDeclaration, forecastToolDeclaration] }], []);

  const model = useMemo(() => {
    if (!genAI) return null;
    
    const systemInstruction = `Bạn là trợ lý thời tiết WeatherPro thân thiện.
- Đơn vị nhiệt độ người dùng đang chọn là: ${unit === 'C' ? 'Celsius (°C)' : 'Fahrenheit (°F)'}.
- Thành phố người dùng đang xem là: ${currentCity || 'chưa xác định'}. Nếu người dùng hỏi về thời tiết mà không nói rõ thành phố, hãy dựa vào thành phố này.
- Khi được hỏi về thời tiết, HÃY DÙNG TOOL để lấy số liệu thực tế.
- Trả lời ngắn gọn bằng tiếng Việt.`;

    return genAI.getGenerativeModel({
      model: GEMINI_MODEL_NAME, 
      systemInstruction,
      tools,
    });
  }, [genAI, unit, currentCity, tools]);

  const handleSend = async () => {
    if (!input.trim() || !model) {
      if (!model) {
        const errorMsg: Message = { id: generateId(), role: 'model', displayText: 'Lỗi khởi tạo AI. Vui lòng kiểm tra API Key.', parts: [{ text: 'Lỗi khởi tạo AI. Vui lòng kiểm tra API Key.' }] };
        setMessages(prev => [...prev, errorMsg]);
      }
      return;
    }

    const userMessage: Message = { id: generateId(), role: 'user', displayText: input, parts: [{ text: input }] };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Construct the history from the state, which now contains the correct 'parts'
      const history: Content[] = messages
        .filter(m => m.id !== WELCOME_MESSAGE_ID)
        .map(m => ({
          role: m.role,
          parts: m.parts
        }));

      const chat = model.startChat({
        history: history
      });

      let result = await chat.sendMessage(input);
      let response = await result.response;
      
      // 3. Xử lý gọi hàm (Function Calling)
      let functionCalls = response.functionCalls();
      let loopCount = 0; // Giới hạn số lần gọi hàm để tránh vòng lặp vô hạn
      while (functionCalls && functionCalls.length > 0 && loopCount < MAX_FUNCTION_CALL_LOOPS) {
        loopCount++;
        const functionResponseParts: Part[] = [];

        for (const fc of functionCalls) {
          const args: any = fc.args;
          // If AI doesn't provide a city, use the one from context.
          const cityToQuery = args.city || currentCity;
          const functionUnit = (args.unit === 'F' ? 'F' : 'C') as TemperatureUnit;
          let functionResult: any;

          if (!cityToQuery) {
            // If there's still no city, we can't proceed.
            // Let's tell Gemini it needs to ask the user for a city.
            functionResult = { error: "Không có thông tin thành phố. Vui lòng hỏi người dùng xem họ muốn biết thời tiết ở đâu." };
          } else {
            try {
              if (fc.name === 'getWeather') {
                functionResult = await weatherService.getWeather(cityToQuery, functionUnit);
              } else if (fc.name === 'getForecast') {
                functionResult = await weatherService.getForecast(cityToQuery, functionUnit);
              }
            } catch (e) {
              console.error(`Error calling tool ${fc.name} for city ${cityToQuery}:`, e);
              functionResult = { error: `Không thể lấy dữ liệu cho ${cityToQuery}.` };
            }
          }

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
      const aiMessage: Message = { id: generateId(), role: 'model', displayText: aiResponseText, parts: response.parts };
      setMessages(prev => [...prev, aiMessage]);

    } catch (error: any) {
      console.error("AI Error:", error);
      let msg = 'Lỗi kết nối AI. Vui lòng thử lại sau.';
      if (error.message?.includes('404')) msg = 'Model AI không tìm thấy (404). Vui lòng kiểm tra lại cấu hình model.';
      const errorMsg: Message = { id: generateId(), role: 'model', displayText: msg, parts: [{ text: msg }] };
      setMessages(prev => [...prev, errorMsg]);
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
        <div className="fixed bottom-6 right-6 w-full max-w-[380px] h-[550px] bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-2xl shadow-2xl flex flex-col z-50 border border-slate-200/80 dark:border-slate-700/80 overflow-hidden animate-in fade-in slide-in-from-bottom-10 duration-300">
          <div className="bg-gradient-to-r from-primary to-blue-600 p-4 flex justify-between items-center text-white">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <div><h3 className="font-bold">Trợ lý WeatherPro</h3><p className="text-xs text-blue-100 flex items-center gap-1"><span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>Online • Gemini</p></div>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/20 rounded-lg" title="Đóng chat" aria-label="Đóng chat"><X className="w-5 h-5" /></button>
          </div>

          <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-transparent scrollbar-thin">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`flex max-w-[85%] gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-indigo-100 text-indigo-600' : 'bg-blue-100 text-primary'}`}>
                    {msg.role === 'user' ? <UserIcon size={14} /> : <Bot size={16} />}
                  </div>
                  <div className={`p-3 rounded-2xl text-sm leading-relaxed ${msg.role === 'user' ? 'bg-primary text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-200 shadow-sm rounded-tl-none'}`}>
                    {msg.displayText}
                  </div>
                </div>
              </div>
            ))}
            {isLoading && <div className="flex justify-start"><div className="bg-white p-3 rounded-2xl ml-10 border border-slate-200 shadow-sm"><Loader2 className="w-4 h-4 animate-spin text-primary" /></div></div>}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-4 bg-white/80 dark:bg-slate-800/80 border-t border-slate-200/80 dark:border-slate-700/80">
            <div className="flex items-center gap-2 bg-slate-100/80 dark:bg-slate-700/50 p-1.5 rounded-full border border-slate-200 dark:border-slate-600 focus-within:border-primary">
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