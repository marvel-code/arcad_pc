import { CreditCard, GracePeriodInfo, Expense } from '../types';
import {
  addDays,
  addMonths,
  differenceInDays,
  setDate,
  startOfDay,
  isBefore,
  isAfter,
  isSameDay,
} from 'date-fns';

/**
 * Вычисляет информацию о льготном периоде для кредитной карты
 */
export function calculateGracePeriodInfo(
  card: CreditCard,
  referenceDate: Date = new Date()
): GracePeriodInfo {
  const today = startOfDay(referenceDate);

  // Находим текущий период выставления счета
  let currentPeriodStart = setDate(today, card.billingDay);

  // Если день выставления счета еще не прошел в этом месяце
  if (isBefore(today, currentPeriodStart)) {
    currentPeriodStart = setDate(addMonths(today, -1), card.billingDay);
  }

  // Следующий день выставления счета
  const nextBillingDate = addMonths(currentPeriodStart, 1);

  // Конец льготного периода
  const currentPeriodEnd = addDays(currentPeriodStart, card.gracePeriodDays);

  // Сколько дней осталось до конца льготного периода
  const daysRemaining = differenceInDays(currentPeriodEnd, today);

  // Оптимальное окно для покупок - сразу после выставления счета
  // чтобы максимизировать льготный период
  const recommendedPurchaseWindow = {
    start: nextBillingDate,
    end: addDays(nextBillingDate, 5), // 5 дней после выставления счета
  };

  return {
    card,
    currentPeriodStart,
    currentPeriodEnd,
    nextBillingDate,
    daysRemaining,
    currentSpending: card.currentBalance,
    recommendedPurchaseWindow,
  };
}

/**
 * Определяет, попадает ли покупка в оптимальное окно для максимизации льготного периода
 */
export function isOptimalPurchaseTime(
  card: CreditCard,
  purchaseDate: Date
): boolean {
  const info = calculateGracePeriodInfo(card, purchaseDate);
  const { start, end } = info.recommendedPurchaseWindow;

  return (
    (isAfter(purchaseDate, start) || isSameDay(purchaseDate, start)) &&
    (isBefore(purchaseDate, end) || isSameDay(purchaseDate, end))
  );
}

/**
 * Рассчитывает дату платежа для покупки по карте
 */
export function calculatePaymentDueDate(
  card: CreditCard,
  purchaseDate: Date
): Date {
  const info = calculateGracePeriodInfo(card, purchaseDate);

  // Если покупка сделана до следующего выставления счета,
  // платеж должен быть сделан в конце текущего льготного периода
  if (isBefore(purchaseDate, info.nextBillingDate)) {
    return info.currentPeriodEnd;
  }

  // Иначе платеж в следующем периоде
  const nextPeriodInfo = calculateGracePeriodInfo(card, info.nextBillingDate);
  return nextPeriodInfo.currentPeriodEnd;
}

/**
 * Группирует расходы по картам для определенной даты платежа
 */
export function getExpensesByPaymentDate(
  expenses: Expense[],
  cards: CreditCard[],
  paymentDate: Date
): Map<string, Expense[]> {
  const cardExpenses = new Map<string, Expense[]>();

  expenses.forEach((expense) => {
    if (!expense.creditCardId) return;

    const card = cards.find((c) => c.id === expense.creditCardId);
    if (!card) return;

    const dueDate = calculatePaymentDueDate(card, expense.date);

    if (isSameDay(dueDate, paymentDate)) {
      const existing = cardExpenses.get(card.id) || [];
      cardExpenses.set(card.id, [...existing, expense]);
    }
  });

  return cardExpenses;
}

/**
 * Рассчитывает общую сумму к оплате по карте на определенную дату
 */
export function getTotalDueForCard(
  card: CreditCard,
  expenses: Expense[],
  dueDate: Date
): number {
  const cardExpenses = expenses.filter((expense) => {
    if (!expense.creditCardId || expense.creditCardId !== card.id) {
      return false;
    }

    const expenseDueDate = calculatePaymentDueDate(card, expense.date);
    return isSameDay(expenseDueDate, dueDate);
  });

  return cardExpenses.reduce((sum, expense) => sum + expense.amount, 0);
}

/**
 * Находит лучшую карту для покупки в указанную дату
 */
export function findBestCardForPurchase(
  cards: CreditCard[],
  purchaseDate: Date,
  amount: number
): CreditCard | null {
  // Фильтруем карты с достаточным лимитом
  const availableCards = cards.filter(
    (card) => card.creditLimit - card.currentBalance >= amount
  );

  if (availableCards.length === 0) return null;

  // Сортируем по количеству дней до конца льготного периода (по убыванию)
  // Выбираем карту с максимальным льготным периодом для этой покупки
  const sorted = availableCards
    .map((card) => ({
      card,
      info: calculateGracePeriodInfo(card, purchaseDate),
    }))
    .sort((a, b) => {
      const aDaysUntilPayment = differenceInDays(
        a.info.currentPeriodEnd,
        purchaseDate
      );
      const bDaysUntilPayment = differenceInDays(
        b.info.currentPeriodEnd,
        purchaseDate
      );
      return bDaysUntilPayment - aDaysUntilPayment;
    });

  return sorted[0].card;
}
