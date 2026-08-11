import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ArrowDownCircle, ArrowUpCircle, RefreshCw, PlusCircle, Calendar } from 'lucide-react';
import { formatDateTimeIST } from '../utils/dateUtils';

const Transactions = () => {
  const { authFetch } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states for manual adjustments
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [itemId, setItemId] = useState('');
  const [txQty, setTxQty] = useState(1);
  const [txNotes, setTxNotes] = useState('');
  const [txDirection, setTxDirection] = useState('increase'); // increase / decrease
  const [error, setError] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const txRes = await authFetch('/transactions');
      const txData = await txRes.json();
      setTransactions(txData);

      const itemsRes = await authFetch('/items');
      const itemsData = await itemsRes.json();
      setItems(itemsData);
      if (itemsData.length > 0) {
        setItemId(itemsData[0].id);
      }
    } catch (err) {
      console.error('Failed to load transaction data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateAdjustment = async (e) => {
    e.preventDefault();
    setError('');

    const selectedItem = items.find(i => i.id === parseInt(itemId));
    if (!selectedItem) {
      setError('Please select a valid product.');
      return;
    }

    if (txDirection === 'decrease' && selectedItem.quantity < txQty) {
      setError(`Insufficient stock for this adjustment. Available stock is ${selectedItem.quantity} units, but you attempted to write-off ${txQty} units.`);
      return;
    }

    // Adjustments are valued at cost price
    const price = selectedItem.unit_cost;

    try {
      const res = await authFetch('/transactions', {
        method: 'POST',
        body: JSON.stringify({
          item_id: selectedItem.id,
          type: 'ADJUSTMENT',
          quantity: parseInt(txQty),
          unit_price: price,
          notes: txNotes || 'Manual inventory audit correction',
          direction: txDirection
        })
      });

      if (res.ok) {
        setIsModalOpen(false);
        setTxQty(1);
        setTxNotes('');
        fetchData();
      } else {
        const errData = await res.json();
        setError(errData.error || 'Failed to record stock adjustment.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred during adjustment.');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Transactions Ledger</h1>
          <p>Complete historical log of all purchases, sales and stock adjustments</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={fetchData} title="Refresh Ledger">
            <RefreshCw size={16} />
            <span>Refresh</span>
          </button>
          <button className="btn btn-primary" onClick={() => setIsModalOpen(true)} disabled={items.length === 0}>
            <PlusCircle size={16} />
            <span>Manual Adjustment</span>
          </button>
        </div>
      </div>

      <div className="table-container">
        {loading ? (
          <div className="spinner"></div>
        ) : transactions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
            No transaction records found. Add stock items and record purchases or sales.
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date & Time (IST)</th>
                <th>Product</th>
                <th>Transaction Type</th>
                <th>Quantity</th>
                <th>Unit Rate</th>
                <th>Total Value</th>
                <th>Notes / Reference</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => {
                const isPurchase = tx.type === 'PURCHASE';
                const isSale = tx.type === 'SALE';

                let typeBadge = 'badge-info';
                let typeIcon = <RefreshCw size={14} style={{ marginRight: '4px' }} />;
                if (isPurchase) { typeBadge = 'badge-success'; typeIcon = <ArrowDownCircle size={14} style={{ marginRight: '4px' }} />; }
                else if (isSale) { typeBadge = 'badge-danger'; typeIcon = <ArrowUpCircle size={14} style={{ marginRight: '4px' }} />; }

                return (
                  <tr key={tx.id}>
                    <td style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: 'none' }}>
                      <Calendar size={14} style={{ color: 'var(--text-muted)' }} />
                      <span style={{ fontSize: '0.8rem' }}>{formatDateTimeIST(tx.date)}</span>
                    </td>
                    <td style={{ fontWeight: '600' }}>{tx.item_name}</td>
                    <td>
                      <span className={`badge ${typeBadge}`} style={{ display: 'inline-flex', alignItems: 'center' }}>
                        {typeIcon}
                        {tx.type === 'PURCHASE' ? 'Purchase IN' : tx.type === 'SALE' ? 'Sale OUT' : 'Adjustment'}
                      </span>
                    </td>
                    <td>{tx.quantity} units</td>
                    <td>₹{tx.unit_price.toFixed(2)}</td>
                    <td style={{ fontWeight: '700', color: isSale ? 'var(--success)' : isPurchase ? 'var(--danger)' : 'inherit' }}>
                      ₹{tx.total_price.toFixed(2)}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
                      {tx.notes || '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Manual Adjustment Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Record Stock Adjustment</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Use this to correct inventory counts, record damaged stock, or perform audit overrides.
            </p>
            {error && <div className="login-error" style={{ marginBottom: '1rem' }}><span>{error}</span></div>}
            <form onSubmit={handleCreateAdjustment}>
              <div className="form-group">
                <label>Select Product *</label>
                <select className="form-control" value={itemId} onChange={(e) => setItemId(e.target.value)} required>
                  {items.map(item => (
                    <option key={item.id} value={item.id}>{item.name} (Current Qty: {item.quantity})</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Adjustment Type *</label>
                  <select className="form-control" value={txDirection} onChange={(e) => setTxDirection(e.target.value)} required>
                    <option value="increase">Increase (+)</option>
                    <option value="decrease">Decrease (-)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Quantity *</label>
                  <input type="number" min="1" className="form-control" value={txQty} onChange={(e) => setTxQty(e.target.value)} required />
                </div>
              </div>
              <div className="form-group">
                <label>Reason / Audit Notes *</label>
                <textarea className="form-control" rows="3" placeholder="e.g. Audit correction, damaged stock write-off..." value={txNotes} onChange={(e) => setTxNotes(e.target.value)} required></textarea>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Apply Adjustment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transactions;
