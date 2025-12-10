import React, { useState } from 'react';
import './DonateModal.css';

function DonateModal({ onClose, onDonate, payUrl }) {
  const [sum, setSum] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrors({});

    if (!sum || parseFloat(sum) <= 0) {
      setErrors({ sum: ['Сумма должна быть больше 0'] });
      return;
    }

    setLoading(true);
    try {
      await onDonate(sum);
    } catch (error) {
      if (error.errors) {
        setErrors(error.errors);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>×</button>
        <h2>Задонатить</h2>
        
        {payUrl ? (
          <div className="pay-url-container">
            <p>Ссылка на оплату:</p>
            <a href={payUrl} target="_blank" rel="noopener noreferrer" className="pay-url">
              {payUrl}
            </a>
            <p className="pay-url-note">Ссылка исчезнет при закрытии окна</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Сумма</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={sum}
                onChange={(e) => {
                  setSum(e.target.value);
                  setErrors({ ...errors, sum: null });
                }}
                className={errors.sum ? 'error' : ''}
                placeholder="0.00"
              />
              {errors.sum && <div className="field-error">{errors.sum[0]}</div>}
            </div>

            <button type="submit" className="donate-submit-button" disabled={loading}>
              {loading ? 'Отправка...' : 'Отправить'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default DonateModal;

