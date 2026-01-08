import React, { createContext, useContext, useState, useEffect } from 'react';
import { CreditCard, Expense } from '../types';

interface AppContextType {
  cards: CreditCard[];
  expenses: Expense[];
  addCard: (card: CreditCard) => void;
  updateCard: (id: string, card: Partial<CreditCard>) => void;
  deleteCard: (id: string) => void;
  addExpense: (expense: Expense) => void;
  updateExpense: (id: string, expense: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEYS = {
  CARDS: 'payment_calendar_cards',
  EXPENSES: 'payment_calendar_expenses',
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [cards, setCards] = useState<CreditCard[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.CARDS);
    return stored ? JSON.parse(stored) : [];
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.EXPENSES);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Преобразуем строки дат обратно в объекты Date
      return parsed.map((exp: any) => ({
        ...exp,
        date: new Date(exp.date),
        recurrence: exp.recurrence
          ? {
              ...exp.recurrence,
              endDate: exp.recurrence.endDate
                ? new Date(exp.recurrence.endDate)
                : undefined,
            }
          : undefined,
      }));
    }
    return [];
  });

  // Сохраняем в localStorage при изменении
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(cards));
  }, [cards]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
  }, [expenses]);

  const addCard = (card: CreditCard) => {
    setCards((prev) => [...prev, card]);
  };

  const updateCard = (id: string, updates: Partial<CreditCard>) => {
    setCards((prev) =>
      prev.map((card) => (card.id === id ? { ...card, ...updates } : card))
    );
  };

  const deleteCard = (id: string) => {
    setCards((prev) => prev.filter((card) => card.id !== id));
  };

  const addExpense = (expense: Expense) => {
    setExpenses((prev) => [...prev, expense]);
  };

  const updateExpense = (id: string, updates: Partial<Expense>) => {
    setExpenses((prev) =>
      prev.map((exp) => (exp.id === id ? { ...exp, ...updates } : exp))
    );
  };

  const deleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((exp) => exp.id !== id));
  };

  return (
    <AppContext.Provider
      value={{
        cards,
        expenses,
        addCard,
        updateCard,
        deleteCard,
        addExpense,
        updateExpense,
        deleteExpense,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
}
