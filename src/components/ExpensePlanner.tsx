import React, { useState } from 'react';
import { Expense, ExpenseCategory } from '../types';
import { useApp } from '../context/AppContext';
import { Plus, Trash2, Edit2, X, DollarSign, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale/ru';
import { findBestCardForPurchase } from '../utils/creditCardUtils';

const CATEGORIES: ExpenseCategory[] = [
  'Продукты',
  'Транспорт',
  'Развлечения',
  'Коммунальные услуги',
  'Здоровье',
  'Образование',
  'Одежда',
  'Техника',
  'Другое',
];

export function ExpensePlanner() {
  const { expenses, cards, addExpense, updateExpense, deleteExpense } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'planned' | 'paid'>('all');

  const filteredExpenses = expenses.filter((exp) => {
    if (filter === 'planned') return exp.isPlanned && !exp.isPaid;
    if (filter === 'paid') return exp.isPaid;
    return true;
  });

  const totalPlanned = expenses
    .filter((e) => e.isPlanned && !e.isPaid)
    .reduce((sum, e) => sum + e.amount, 0);

  const totalPaid = expenses
    .filter((e) => e.isPaid)
    .reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="expense-planner">
      <div className="section-header">
        <h2>
          <DollarSign size={24} />
          Планирование расходов
        </h2>
        <button
          className="btn-primary"
          onClick={() => setIsAdding(true)}
          disabled={isAdding}
        >
          <Plus size={18} />
          Добавить расход
        </button>
      </div>

      <div className="expense-summary">
        <div className="summary-card">
          <span className="label">Запланировано</span>
          <span className="value planned">{totalPlanned.toFixed(2)} ₽</span>
        </div>
        <div className="summary-card">
          <span className="label">Оплачено</span>
          <span className="value paid">{totalPaid.toFixed(2)} ₽</span>
        </div>
      </div>

      <div className="filter-tabs">
        <button
          className={filter === 'all' ? 'active' : ''}
          onClick={() => setFilter('all')}
        >
          Все
        </button>
        <button
          className={filter === 'planned' ? 'active' : ''}
          onClick={() => setFilter('planned')}
        >
          Запланированные
        </button>
        <button
          className={filter === 'paid' ? 'active' : ''}
          onClick={() => setFilter('paid')}
        >
          Оплаченные
        </button>
      </div>

      {isAdding && (
        <ExpenseForm
          cards={cards}
          onSave={(expense) => {
            addExpense(expense);
            setIsAdding(false);
          }}
          onCancel={() => setIsAdding(false)}
        />
      )}

      <div className="expenses-list">
        {filteredExpenses.map((expense) =>
          editingId === expense.id ? (
            <ExpenseForm
              key={expense.id}
              expense={expense}
              cards={cards}
              onSave={(updatedExpense) => {
                updateExpense(expense.id, updatedExpense);
                setEditingId(null);
              }}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <ExpenseDisplay
              key={expense.id}
              expense={expense}
              cards={cards}
              onEdit={() => setEditingId(expense.id)}
              onDelete={() => deleteExpense(expense.id)}
              onTogglePaid={() =>
                updateExpense(expense.id, { isPaid: !expense.isPaid })
              }
            />
          )
        )}
      </div>
    </div>
  );
}

interface ExpenseFormProps {
  expense?: Expense;
  cards: any[];
  onSave: (expense: Expense) => void;
  onCancel: () => void;
}

function ExpenseForm({ expense, cards, onSave, onCancel }: ExpenseFormProps) {
  const [formData, setFormData] = useState<Partial<Expense>>(
    expense || {
      title: '',
      amount: 0,
      category: 'Другое',
      date: new Date(),
      isPaid: false,
      isPlanned: true,
      notes: '',
    }
  );

  const [showCardRecommendation, setShowCardRecommendation] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newExpense: Expense = {
      id: expense?.id || crypto.randomUUID(),
      title: formData.title || '',
      amount: formData.amount || 0,
      category: formData.category || 'Другое',
      date: formData.date || new Date(),
      isPaid: formData.isPaid || false,
      isPlanned: formData.isPlanned || true,
      creditCardId: formData.creditCardId,
      notes: formData.notes,
    };
    onSave(newExpense);
  };

  const recommendedCard = formData.amount && formData.date
    ? findBestCardForPurchase(cards, formData.date, formData.amount)
    : null;

  return (
    <form className="expense-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <h3>{expense ? 'Редактировать расход' : 'Новый расход'}</h3>
        <button type="button" onClick={onCancel} className="btn-icon">
          <X size={20} />
        </button>
      </div>

      <div className="form-grid">
        <div className="form-group span-2">
          <label>Название *</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) =>
              setFormData({ ...formData, title: e.target.value })
            }
            placeholder="Описание расхода"
            required
          />
        </div>

        <div className="form-group">
          <label>Сумма *</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={formData.amount}
            onChange={(e) =>
              setFormData({ ...formData, amount: parseFloat(e.target.value) })
            }
            required
          />
        </div>

        <div className="form-group">
          <label>Категория *</label>
          <select
            value={formData.category}
            onChange={(e) =>
              setFormData({
                ...formData,
                category: e.target.value as ExpenseCategory,
              })
            }
            required
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Дата *</label>
          <input
            type="date"
            value={
              formData.date
                ? format(formData.date, 'yyyy-MM-dd')
                : format(new Date(), 'yyyy-MM-dd')
            }
            onChange={(e) =>
              setFormData({ ...formData, date: new Date(e.target.value) })
            }
            required
          />
        </div>

        <div className="form-group">
          <label>Кредитная карта</label>
          <select
            value={formData.creditCardId || ''}
            onChange={(e) =>
              setFormData({ ...formData, creditCardId: e.target.value || undefined })
            }
          >
            <option value="">Без карты</option>
            {cards.map((card) => (
              <option key={card.id} value={card.id}>
                {card.name} ({card.bankName})
              </option>
            ))}
          </select>
          {recommendedCard && !formData.creditCardId && (
            <button
              type="button"
              className="btn-link"
              onClick={() => {
                setFormData({ ...formData, creditCardId: recommendedCard.id });
                setShowCardRecommendation(false);
              }}
            >
              💡 Рекомендуем: {recommendedCard.name}
            </button>
          )}
        </div>

        <div className="form-group span-2">
          <label>Заметки</label>
          <textarea
            value={formData.notes}
            onChange={(e) =>
              setFormData({ ...formData, notes: e.target.value })
            }
            placeholder="Дополнительная информация"
            rows={2}
          />
        </div>

        <div className="form-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={formData.isPlanned}
              onChange={(e) =>
                setFormData({ ...formData, isPlanned: e.target.checked })
              }
            />
            Запланированный расход
          </label>
        </div>

        <div className="form-group">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={formData.isPaid}
              onChange={(e) =>
                setFormData({ ...formData, isPaid: e.target.checked })
              }
            />
            Оплачено
          </label>
        </div>
      </div>

      <div className="form-actions">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Отмена
        </button>
        <button type="submit" className="btn-primary">
          {expense ? 'Сохранить' : 'Добавить'}
        </button>
      </div>
    </form>
  );
}

interface ExpenseDisplayProps {
  expense: Expense;
  cards: any[];
  onEdit: () => void;
  onDelete: () => void;
  onTogglePaid: () => void;
}

function ExpenseDisplay({
  expense,
  cards,
  onEdit,
  onDelete,
  onTogglePaid,
}: ExpenseDisplayProps) {
  const card = expense.creditCardId
    ? cards.find((c) => c.id === expense.creditCardId)
    : null;

  return (
    <div className={`expense-item ${expense.isPaid ? 'paid' : ''}`}>
      <div className="expense-main">
        <div className="expense-info">
          <h4>{expense.title}</h4>
          <div className="expense-meta">
            <span className="category">{expense.category}</span>
            <span className="date">
              {format(expense.date, 'dd MMMM yyyy', { locale: ru })}
            </span>
            {card && (
              <span className="card-badge" style={{ borderColor: card.color }}>
                {card.name}
              </span>
            )}
          </div>
          {expense.notes && <p className="notes">{expense.notes}</p>}
        </div>
        <div className="expense-actions">
          <span className="amount">{expense.amount.toFixed(2)} ₽</span>
          <div className="action-buttons">
            <button
              onClick={onTogglePaid}
              className={`btn-icon ${expense.isPaid ? 'active' : ''}`}
              title={expense.isPaid ? 'Отметить как неоплаченное' : 'Отметить как оплаченное'}
            >
              <CheckCircle size={18} />
            </button>
            <button onClick={onEdit} className="btn-icon">
              <Edit2 size={18} />
            </button>
            <button onClick={onDelete} className="btn-icon btn-danger">
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
