import React, { createContext, useState, useContext, ReactNode } from 'react';

interface AIChatContextType {
  currentCity: string | null;
  setCurrentCity: (city: string | null) => void;
}

const AIChatContext = createContext<AIChatContextType | undefined>(undefined);

export const AIChatProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentCity, setCurrentCity] = useState<string | null>(null);
  return (
    <AIChatContext.Provider value={{ currentCity, setCurrentCity }}>
      {children}
    </AIChatContext.Provider>
  );
};

export const useAIChat = () => {
  const context = useContext(AIChatContext);
  if (context === undefined) {
    throw new Error('useAIChat must be used within a AIChatProvider');
  }
  return context;
};