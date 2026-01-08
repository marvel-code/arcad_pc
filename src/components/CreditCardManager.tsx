import React, { useState } from 'react';
import { CreditCard } from '../types';
import { useApp } from '../context/AppContext';
import { CreditCardIcon, Plus, Trash2, Edit2, X } from 'lucide-react';
import { calculateGracePeriodInfo } from '../utils/creditCardUtils';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale/ru';

export function CreditCardManager() {
  const { cards, addCard, updateCard, deleteCard } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <div className="credit-card-manager">
      <div className="section-header">
        <h2>
          <CreditCardIcon size={24} />
          Кредитные карты
        </h2>
        <button
          className="btn-primary"
          onClick={() => setIsAdding(true)}
          disabled={isAdding}
        >
          <Plus size={18} />
          Добавить карту
        </button>
      </div>

      {isAdding && (
        <CardForm
          onSave={(card) => {
            addCard(card);
            setIsAdding(false);
          }}
          onCancel={() => setIsAdding(false)}
        />
      )}

      <div className="cards-grid">
        {cards.map((card) =>
          editingId === card.id ? (
            <CardForm
              key={card.id}
              card={card}
              onSave={(updatedCard) => {
                updateCard(card.id, updatedCard);
                setEditingId(null);
              }}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <CardDisplay
              key={card.id}
              card={card}
              onEdit={() => setEditingId(card.id)}
              onDelete={() => deleteCard(card.id)}
            />
          )
        )}
      </div>
    </div>
  );
}

interface CardFormProps {
  card?: CreditCard;
  onSave: (card: CreditCard) => void;
  onCancel: () => void;
}

function CardForm({ card, onSave, onCancel }: CardFormProps) {
  const [formData, setFormData] = useState<Partial<CreditCard>>(
    card || {
      name: '',
      bankName: '',
      lastFourDigits: '',
      billingDay: 1,
      gracePeriodDays: 50,
      paymentDueDay: 1,
      creditLimit: 0,
      currentBalance: 0,
      color: '#3b82f6',
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newCard: CreditCard = {
      id: card?.id || crypto.randomUUID(),
      name: formData.name || '',
      bankName: formData.bankName || '',
      lastFourDigits: formData.lastFourDigits || '',
      billingDay: formData.billingDay || 1,
      gracePeriodDays: formData.gracePeriodDays || 50,
      paymentDueDay: formData.paymentDueDay || 1,
      creditLimit: formData.creditLimit || 0,
      currentBalance: formData.currentBalance || 0,
      color: formData.color || '#3b82f6',
    };
    onSave(newCard);
  };

  return (
    <form className="card-form" onSubmit={handleSubmit}>
      <div className="form-header">
        <h3>{card ? 'Редактировать карту' : 'Новая карта'}</h3>
        <button type="button" onClick={onCancel} className="btn-icon">
          <X size={20} />
        </button>
      </div>

      <div className="form-grid">
        <div className="form-group">
          <label>Название карты *</label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Например: Основная карта"
            required
          />
        </div>

        <div className="form-group">
          <label>Банк *</label>
          <input
            type="text"
            value={formData.bankName}
            onChange={(e) =>
              setFormData({ ...formData, bankName: e.target.value })
            }
            placeholder="Название банка"
            required
          />
        </div>

        <div className="form-group">
          <label>Последние 4 цифры</label>
          <input
            type="text"
            maxLength={4}
            value={formData.lastFourDigits}
            onChange={(e) =>
              setFormData({ ...formData, lastFourDigits: e.target.value })
            }
            placeholder="1234"
          />
        </div>

        <div className="form-group">
          <label>Цвет</label>
          <input
            type="color"
            value={formData.color}
            onChange={(e) =>
              setFormData({ ...formData, color: e.target.value })
            }
          />
        </div>

        <div className="form-group">
          <label>День выставления счета *</label>
          <input
            type="number"
            min="1"
            max="31"
            value={formData.billingDay}
            onChange={(e) =>
              setFormData({ ...formData, billingDay: parseInt(e.target.value) })
            }
            required
          />
        </div>

        <div className="form-group">
          <label>Льготный период (дней) *</label>
          <input
            type="number"
            min="1"
            max="365"
            value={formData.gracePeriodDays}
            onChange={(e) =>
              setFormData({
                ...formData,
                gracePeriodDays: parseInt(e.target.value),
              })
            }
            required
          />
        </div>

        <div className="form-group">
          <label>Кредитный лимит *</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={formData.creditLimit}
            onChange={(e) =>
              setFormData({
                ...formData,
                creditLimit: parseFloat(e.target.value),
              })
            }
            required
          />
        </div>

        <div className="form-group">
          <label>Текущий баланс</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={formData.currentBalance}
            onChange={(e) =>
              setFormData({
                ...formData,
                currentBalance: parseFloat(e.target.value),
              })
            }
          />
        </div>
      </div>

      <div className="form-actions">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Отмена
        </button>
        <button type="submit" className="btn-primary">
          {card ? 'Сохранить' : 'Добавить'}
        </button>
      </div>
    </form>
  );
}

interface CardDisplayProps {
  card: CreditCard;
  onEdit: () => void;
  onDelete: () => void;
}

function CardDisplay({ card, onEdit, onDelete }: CardDisplayProps) {
  const gracePeriodInfo = calculateGracePeriodInfo(card);
  const availableCredit = card.creditLimit - card.currentBalance;
  const utilizationPercent = (card.currentBalance / card.creditLimit) * 100;

  return (
    <div className="card-display" style={{ borderLeftColor: card.color }}>
      <div className="card-header">
        <div>
          <h3>{card.name}</h3>
          <p className="card-bank">{card.bankName}</p>
          {card.lastFourDigits && (
            <p className="card-number">•••• {card.lastFourDigits}</p>
          )}
        </div>
        <div className="card-actions">
          <button onClick={onEdit} className="btn-icon">
            <Edit2 size={18} />
          </button>
          <button onClick={onDelete} className="btn-icon btn-danger">
            <Trash2 size={18} />
          </button>
        </div>
      </div>

      <div className="card-info">
        <div className="info-row">
          <span className="label">Доступный кредит:</span>
          <span className="value">{availableCredit.toFixed(2)} ₽</span>
        </div>
        <div className="info-row">
          <span className="label">Использовано:</span>
          <span className="value">
            {card.currentBalance.toFixed(2)} ₽ ({utilizationPercent.toFixed(0)}
            %)
          </span>
        </div>
        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${Math.min(utilizationPercent, 100)}%`,
              backgroundColor: utilizationPercent > 80 ? '#ef4444' : card.color,
            }}
          />
        </div>
      </div>

      <div className="grace-period-info">
        <h4>Льготный период</h4>
        <div className="info-row">
          <span className="label">Дней до конца:</span>
          <span
            className="value"
            style={{
              color: gracePeriodInfo.daysRemaining < 7 ? '#ef4444' : '#22c55e',
            }}
          >
            {gracePeriodInfo.daysRemaining} дней
          </span>
        </div>
        <div className="info-row">
          <span className="label">Конец периода:</span>
          <span className="value">
            {format(gracePeriodInfo.currentPeriodEnd, 'dd MMMM yyyy', {
              locale: ru,
            })}
          </span>
        </div>
        <div className="info-row">
          <span className="label">След. счет:</span>
          <span className="value">
            {format(gracePeriodInfo.nextBillingDate, 'dd MMMM yyyy', {
              locale: ru,
            })}
          </span>
        </div>
      </div>
    </div>
  );
}
