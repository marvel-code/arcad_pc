import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
} from 'date-fns';
import { ru } from 'date-fns/locale/ru';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import {
  calculatePaymentDueDate,
  calculateGracePeriodInfo,
} from '../utils/creditCardUtils';

export function PaymentCalendar() {
  const { expenses, cards } = useApp();
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const calendarStart = startOfWeek(monthStart, { locale: ru });
  const calendarEnd = endOfWeek(monthEnd, { locale: ru });

  const calendarDays = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd,
  });

  const expensesByDate = useMemo(() => {
    const map = new Map<string, typeof expenses>();
    expenses.forEach((expense) => {
      const key = format(expense.date, 'yyyy-MM-dd');
      const existing = map.get(key) || [];
      map.set(key, [...existing, expense]);
    });
    return map;
  }, [expenses]);

  const paymentDuesByDate = useMemo(() => {
    const map = new Map<string, Array<{ card: any; amount: number }>>();

    expenses.forEach((expense) => {
      if (!expense.creditCardId || expense.isPaid) return;

      const card = cards.find((c) => c.id === expense.creditCardId);
      if (!card) return;

      const dueDate = calculatePaymentDueDate(card, expense.date);
      const key = format(dueDate, 'yyyy-MM-dd');

      const existing = map.get(key) || [];
      const cardEntry = existing.find((e) => e.card.id === card.id);

      if (cardEntry) {
        cardEntry.amount += expense.amount;
      } else {
        existing.push({ card, amount: expense.amount });
      }

      map.set(key, existing);
    });

    return map;
  }, [expenses, cards]);

  const goToPreviousMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const goToNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const goToToday = () => setCurrentMonth(new Date());

  return (
    <div className="payment-calendar">
      <div className="calendar-header">
        <div className="calendar-title">
          <Calendar size={24} />
          <h2>Календарь платежей</h2>
        </div>
        <div className="calendar-controls">
          <button onClick={goToPreviousMonth} className="btn-icon">
            <ChevronLeft size={20} />
          </button>
          <button onClick={goToToday} className="btn-secondary">
            Сегодня
          </button>
          <button onClick={goToNextMonth} className="btn-icon">
            <ChevronRight size={20} />
          </button>
        </div>
        <h3 className="month-title">
          {format(currentMonth, 'LLLL yyyy', { locale: ru })}
        </h3>
      </div>

      <div className="calendar-grid">
        <div className="calendar-weekdays">
          {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((day) => (
            <div key={day} className="weekday">
              {day}
            </div>
          ))}
        </div>
        <div className="calendar-days">
          {calendarDays.map((day) => {
            const dateKey = format(day, 'yyyy-MM-dd');
            const dayExpenses = expensesByDate.get(dateKey) || [];
            const paymentsDue = paymentDuesByDate.get(dateKey) || [];
            const isCurrentMonth = day.getMonth() === currentMonth.getMonth();

            return (
              <CalendarDay
                key={dateKey}
                date={day}
                expenses={dayExpenses}
                paymentsDue={paymentsDue}
                isCurrentMonth={isCurrentMonth}
              />
            );
          })}
        </div>
      </div>

      <div className="calendar-legend">
        <div className="legend-item">
          <div className="legend-color expense"></div>
          <span>Расходы</span>
        </div>
        <div className="legend-item">
          <div className="legend-color payment-due"></div>
          <span>Платеж по карте</span>
        </div>
        <div className="legend-item">
          <div className="legend-color grace-period-end"></div>
          <span>Конец льготного периода</span>
        </div>
      </div>
    </div>
  );
}

interface CalendarDayProps {
  date: Date;
  expenses: any[];
  paymentsDue: Array<{ card: any; amount: number }>;
  isCurrentMonth: boolean;
}

function CalendarDay({
  date,
  expenses,
  paymentsDue,
  isCurrentMonth,
}: CalendarDayProps) {
  const [showDetails, setShowDetails] = useState(false);

  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const totalPayments = paymentsDue.reduce((sum, p) => sum + p.amount, 0);

  const hasExpenses = expenses.length > 0;
  const hasPayments = paymentsDue.length > 0;

  return (
    <div
      className={`calendar-day ${isCurrentMonth ? '' : 'other-month'} ${
        isToday(date) ? 'today' : ''
      } ${hasExpenses || hasPayments ? 'has-events' : ''}`}
      onClick={() => setShowDetails(!showDetails)}
    >
      <div className="day-number">{format(date, 'd')}</div>

      <div className="day-events">
        {hasExpenses && (
          <div className="event expense">
            <span className="event-amount">{totalExpenses.toFixed(0)} ₽</span>
          </div>
        )}
        {hasPayments && (
          <div className="event payment-due">
            <span className="event-amount">💳 {totalPayments.toFixed(0)} ₽</span>
          </div>
        )}
      </div>

      {showDetails && (hasExpenses || hasPayments) && (
        <div className="day-details" onClick={(e) => e.stopPropagation()}>
          {expenses.length > 0 && (
            <div className="details-section">
              <h4>Расходы:</h4>
              {expenses.map((exp) => (
                <div key={exp.id} className="detail-item">
                  <span className="detail-title">{exp.title}</span>
                  <span className="detail-amount">{exp.amount.toFixed(2)} ₽</span>
                </div>
              ))}
            </div>
          )}
          {paymentsDue.length > 0 && (
            <div className="details-section">
              <h4>Платежи по картам:</h4>
              {paymentsDue.map((payment) => (
                <div key={payment.card.id} className="detail-item">
                  <span
                    className="detail-card"
                    style={{ borderColor: payment.card.color }}
                  >
                    {payment.card.name}
                  </span>
                  <span className="detail-amount">
                    {payment.amount.toFixed(2)} ₽
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
