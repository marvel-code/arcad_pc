export interface CreditCard {
  id: string;
  name: string;
  bankName: string;
  lastFourDigits: string;
  billingDay: number; // День формирования счета (1-31)
  gracePeriodDays: number; // Длина льготного периода в днях
  paymentDueDay: number; // День платежа (1-31)
  creditLimit: number;
  currentBalance: number;
  color: string; // Цвет для визуализации
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: Date;
  isPaid: boolean;
  isPlanned: boolean;
  creditCardId?: string; // Если оплачено картой
  notes?: string;
  recurrence?: RecurrencePattern;
}

export type ExpenseCategory =
  | 'Продукты'
  | 'Транспорт'
  | 'Развлечения'
  | 'Коммунальные услуги'
  | 'Здоровье'
  | 'Образование'
  | 'Одежда'
  | 'Техника'
  | 'Другое';

export interface RecurrencePattern {
  type: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number; // Каждые N дней/недель/месяцев/лет
  endDate?: Date;
}

export interface PaymentCalendarDay {
  date: Date;
  expenses: Expense[];
  totalAmount: number;
  cardPaymentsDue: Array<{
    card: CreditCard;
    amount: number;
  }>;
}

export interface GracePeriodInfo {
  card: CreditCard;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  nextBillingDate: Date;
  daysRemaining: number;
  currentSpending: number;
  recommendedPurchaseWindow: {
    start: Date;
    end: Date;
  };
}
