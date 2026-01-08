import React, { useState } from 'react';
import { AppProvider } from './context/AppContext';
import { CreditCardManager } from './components/CreditCardManager';
import { ExpensePlanner } from './components/ExpensePlanner';
import { PaymentCalendar } from './components/PaymentCalendar';
import './App.css';

type Tab = 'calendar' | 'expenses' | 'cards';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('calendar');

  return (
    <AppProvider>
      <div className="app">
        <header className="app-header">
          <h1>💳 Платежный календарь</h1>
          <p className="subtitle">
            Управление личными расходами с учетом льготных периодов кредитных карт
          </p>
        </header>

        <nav className="app-nav">
          <button
            className={`nav-button ${activeTab === 'calendar' ? 'active' : ''}`}
            onClick={() => setActiveTab('calendar')}
          >
            📅 Календарь
          </button>
          <button
            className={`nav-button ${activeTab === 'expenses' ? 'active' : ''}`}
            onClick={() => setActiveTab('expenses')}
          >
            💰 Расходы
          </button>
          <button
            className={`nav-button ${activeTab === 'cards' ? 'active' : ''}`}
            onClick={() => setActiveTab('cards')}
          >
            💳 Карты
          </button>
        </nav>

        <main className="app-main">
          {activeTab === 'calendar' && <PaymentCalendar />}
          {activeTab === 'expenses' && <ExpensePlanner />}
          {activeTab === 'cards' && <CreditCardManager />}
        </main>

        <footer className="app-footer">
          <p>
            Платежный календарь помогает планировать расходы и оптимизировать
            использование кредитных карт
          </p>
        </footer>
      </div>
    </AppProvider>
  );
}

export default App;
