import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Search, Plus, Edit2, Trash2, AlertTriangle, History, X } from 'lucide-react';
import { formatDateTimeIST } from '../utils/dateUtils';
import '../styles/inventory.css';

const Inventory = ({ quickActionItem, clearQuickAction, initialCategoryFilter, onCategoryFilterConsumed }) => {
  const { authFetch } = useAuth();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txType, setTxType] = useState('SALE');
  const [txItem, setTxItem] = useState(null);

  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemQuantity, setItemQuantity] = useState(0);
  const [itemCost, setItemCost] = useState(0);
  const [itemSupplier, setItemSupplier] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemMinStock, setItemMinStock] = useState(5);

  const [txQty, setTxQty] = useState(1);
  const [txUnitPrice, setTxUnitPrice] = useState(0);
  const [txSupplierName, setTxSupplierName] = useState('');
  const [txInvoiceRef, setTxInvoiceRef] = useState('');
  const [txNotes, setTxNotes] = useState('');
  const [txError, setTxError] = useState('');

  const fetchItems = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({ search, category: categoryFilter, sortBy, order: sortOrder });
      const res = await authFetch(`/items?${queryParams}`);
      const data = await res.json();
      setItems(data);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const fetchCategories = async () => {
    try {
      const res = await authFetch('/categories');
      setCategories(await res.json());
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchItems(); }, [search, categoryFilter, sortBy, sortOrder]);
  useEffect(() => { fetchCategories(); }, []);

  useEffect(() => {
    if (initialCategoryFilter) {
      setCategoryFilter(initialCategoryFilter);
      if (onCategoryFilterConsumed) onCategoryFilterConsumed();
    }
  }, [initialCategoryFilter]);

  useEffect(() => {
    if (quickActionItem) {
      handleOpenTxModal('PURCHASE', quickActionItem);
      clearQuickAction();
    }
  }, [quickActionItem]);

  const handleOpenItemModal = (item = null) => {
    if (item) {
      setCurrentItem(item);
      setItemName(item.name);
      setItemCategory(item.category);
      setItemQuantity(item.quantity);
      setItemCost(item.unit_cost);
      setItemSupplier(item.supplier || '');
      setItemDesc(item.description || '');
      setItemMinStock(item.min_stock_level);
    } else {
      setCurrentItem(null);
      setItemName(''); setItemCategory(categories[0]?.name || '');
      setItemQuantity(0); setItemCost(0); setItemSupplier('');
      setItemDesc(''); setItemMinStock(5);
    }
    setIsItemModalOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    const payload = { name: itemName, category: itemCategory, quantity: parseInt(itemQuantity), unit_cost: parseFloat(itemCost), selling_price: 0, supplier: itemSupplier, description: itemDesc, min_stock_level: parseInt(itemMinStock) };
    try {
      let res;
      if (currentItem) {
        res = await authFetch(`/items/${currentItem.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        res = await authFetch('/items', { method: 'POST', body: JSON.stringify(payload) });
      }
      if (res.ok) { setIsItemModalOpen(false); fetchItems(); }
      else { const e = await res.json(); alert(e.error || 'Failed to save item'); }
    } catch (err) { console.error(err); alert('An error occurred.'); }
  };

  const handleDeleteItem = async (id) => {
    if (!window.confirm('Delete this stock item?')) return;
    try {
      const res = await authFetch(`/items/${id}`, { method: 'DELETE' });
      if (res.ok) fetchItems();
      else { const e = await res.json(); alert(e.error || 'Failed to delete.'); }
    } catch (err) { console.error(err); }
  };

  const handleOpenTxModal = (type, item) => {
    setTxType(type); setTxItem(item); setTxQty(1);
    setTxUnitPrice(item.unit_cost); setTxSupplierName(item.supplier || '');
    setTxInvoiceRef(''); setTxNotes(''); setTxError('');
    setIsTxModalOpen(true);
  };

  const handleSaveTransaction = async (e) => {
    e.preventDefault();
    setTxError('');
    if (txType === 'SALE' && txItem.quantity < txQty) {
      setTxError(`Insufficient stock. Only ${txItem.quantity} units available.`);
      return;
    }
    try {
      const res = await authFetch('/transactions', {
        method: 'POST',
        body: JSON.stringify({ item_id: txItem.id, type: txType, quantity: parseInt(txQty), unit_price: parseFloat(txUnitPrice), supplier_name: txSupplierName, invoice_ref: txInvoiceRef, notes: txNotes })
      });
      if (res.ok) { setIsTxModalOpen(false); fetchItems(); }
      else { const e = await res.json(); setTxError(e.error || 'Transaction failed.'); }
    } catch (err) { console.error(err); setTxError('An error occurred.'); }
  };

  const handleOpenHistory = async (item) => {
    setIsHistoryModalOpen(true); setHistoryData(null); setHistoryLoading(true);
    try {
      const res = await authFetch(`/items/${item.id}/history`);
      setHistoryData(await res.json());
    } catch (err) { console.error(err); }
    finally { setHistoryLoading(false); }
  };

  return (
    <div>
      <div className="inventory-header">
        <div>
          <h1>Stock Inventory</h1>
          <p>View, update and manage your products and stock levels</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenItemModal(null)}>
          <Plus size={18} /><span>Add Stock Item</span>
        </button>
      </div>

      <div className="filters-bar">
        <div className="search-input-wrapper">
          <Search size={18} className="search-icon" />
          <input type="text" className="form-control" placeholder="Search items or supplier..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="filter-group">
          <span>Category:</span>
          <select className="form-control filter-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
          </select>
        </div>
        <div className="filter-group">
          <span>Sort By:</span>
          <select className="form-control filter-select" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="name">Name</option>
            <option value="quantity">Quantity</option>
            <option value="unit_cost">Unit Cost</option>
            <option value="created_at">Date Added</option>
          </select>
        </div>
        <div className="filter-group">
          <span>Order:</span>
          <select className="form-control filter-select" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        {loading ? <div className="spinner"></div> : items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>No stock items found.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Product Info</th><th>Category</th><th>Quantity</th>
                <th>Cost Price</th><th>Supplier</th><th>Stock Value</th>
                <th>Quick Actions</th><th>History</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isLow = item.quantity <= item.min_stock_level;
                const isOut = item.quantity === 0;
                return (
                  <tr key={item.id}>
                    <td>
                      <div style={{ fontWeight: '600' }}>{item.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{item.description || 'No description'}</div>
                    </td>
                    <td><span className="badge badge-info">{item.category}</span></td>
                    <td>
                      <span style={{ fontWeight: '700', color: isOut ? 'var(--danger)' : isLow ? 'var(--warning)' : 'inherit' }}>{item.quantity} units</span>
                      {isOut ? <div style={{ fontSize: '0.7rem', color: 'var(--danger)', fontWeight: '600' }}>OUT OF STOCK</div>
                        : isLow ? <div style={{ fontSize: '0.7rem', color: 'var(--warning)', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '2px' }}><AlertTriangle size={10} /> LOW STOCK</div> : null}
                    </td>
                    <td>₹{item.unit_cost.toFixed(2)}</td>
                    <td>{item.supplier || 'N/A'}</td>
                    <td style={{ fontWeight: '600' }}>₹{(item.quantity * item.unit_cost).toFixed(2)}</td>
                    <td>
                      <div className="actions-cell">
                        <button className="btn btn-success" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} onClick={() => handleOpenTxModal('PURCHASE', item)}>Buy IN</button>
                        <button className="btn btn-danger" style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }} disabled={isOut} onClick={() => handleOpenTxModal('SALE', item)}>Sell OUT</button>
                      </div>
                    </td>
                    <td>
                      <button onClick={() => handleOpenHistory(item)} style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--primary)', fontSize: '0.75rem', padding: '0.3rem 0.5rem', border: '1px solid var(--primary)', borderRadius: '6px', background: 'transparent', cursor: 'pointer' }}>
                        <History size={14} /> History
                      </button>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button className="btn-icon" onClick={() => handleOpenItemModal(item)}><Edit2 size={16} style={{ color: 'var(--text-secondary)' }} /></button>
                        <button className="btn-icon" onClick={() => handleDeleteItem(item.id)}><Trash2 size={16} style={{ color: 'var(--danger)' }} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Item Modal */}
      {isItemModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>{currentItem ? 'Edit Stock Item' : 'Add Stock Item'}</h2>
            <form onSubmit={handleSaveItem}>
              <div className="form-group"><label>Item Name *</label><input type="text" className="form-control" value={itemName} onChange={e => setItemName(e.target.value)} required /></div>
              <div className="form-group">
                <label>Category *</label>
                <select className="form-control" value={itemCategory} onChange={e => setItemCategory(e.target.value)} required>
                  {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-row">
                <div className="form-group"><label>Unit Cost Price (₹) *</label><input type="number" step="0.01" className="form-control" value={itemCost} onChange={e => setItemCost(e.target.value)} required /></div>
                <div className="form-group"><label>Low Stock Alert Level</label><input type="number" className="form-control" value={itemMinStock} onChange={e => setItemMinStock(e.target.value)} /></div>
              </div>
              {!currentItem && <div className="form-group"><label>Initial Stock Quantity</label><input type="number" className="form-control" value={itemQuantity} onChange={e => setItemQuantity(e.target.value)} /></div>}
              {currentItem && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.5rem', background: 'var(--bg-secondary)', borderRadius: '6px', marginBottom: '0.75rem' }}>ℹ️ Use Buy/Sell buttons in the table to update stock quantity.</div>}
              <div className="form-group"><label>Default Supplier</label><input type="text" className="form-control" placeholder="Supplier name..." value={itemSupplier} onChange={e => setItemSupplier(e.target.value)} /></div>
              <div className="form-group"><label>Description</label><textarea className="form-control" rows="2" value={itemDesc} onChange={e => setItemDesc(e.target.value)}></textarea></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsItemModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Buy/Sell Transaction Modal */}
      {isTxModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 style={{ color: txType === 'SALE' ? 'var(--danger)' : 'var(--success)' }}>
              {txType === 'SALE' ? 'Record Sale (OUT)' : 'Record Purchase (IN)'}
            </h2>
            <p style={{ fontSize: '0.875rem', marginBottom: '1.25rem', color: 'var(--text-secondary)' }}>
              Item: <strong style={{ color: 'var(--text-primary)' }}>{txItem?.name}</strong> &nbsp;|&nbsp; Available: <strong>{txItem?.quantity} units</strong>
            </p>
            {txError && <div className="login-error" style={{ marginBottom: '1rem' }}><span>{txError}</span></div>}
            <form onSubmit={handleSaveTransaction}>
              <div className="form-row">
                <div className="form-group"><label>Quantity *</label><input type="number" min="1" className="form-control" value={txQty} onChange={e => setTxQty(e.target.value)} required /></div>
                <div className="form-group"><label>{txType === 'SALE' ? 'Sale Price / unit (₹) *' : 'Purchase Cost / unit (₹) *'}</label><input type="number" step="0.01" className="form-control" value={txUnitPrice} onChange={e => setTxUnitPrice(e.target.value)} required /></div>
              </div>
              <div className="form-group"><label>Total Amount</label><input type="text" className="form-control" value={`₹${(txQty * txUnitPrice).toFixed(2)}`} disabled /></div>
              {txType === 'PURCHASE' && (
                <div className="form-group">
                  <label>Supplier Name</label>
                  <input type="text" className="form-control" placeholder="e.g. Ramesh Traders..." value={txSupplierName} onChange={e => setTxSupplierName(e.target.value)} />
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Enter a different supplier if buying from a new source</span>
                </div>
              )}
              <div className="form-group">
                <label>{txType === 'PURCHASE' ? 'Invoice / Reference No.' : 'Customer / Reference'}</label>
                <input type="text" className="form-control" placeholder={txType === 'PURCHASE' ? 'Invoice no, PO number...' : 'Customer name, order ref...'} value={txInvoiceRef} onChange={e => setTxInvoiceRef(e.target.value)} />
              </div>
              <div className="form-group"><label>Notes</label><input type="text" className="form-control" placeholder="Any extra notes..." value={txNotes} onChange={e => setTxNotes(e.target.value)} /></div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsTxModalOpen(false)}>Cancel</button>
                <button type="submit" className={`btn ${txType === 'SALE' ? 'btn-danger' : 'btn-success'}`}>
                  {txType === 'SALE' ? 'Complete Sale' : 'Complete Purchase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock History Modal */}
      {isHistoryModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '780px', width: '95%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <h2 style={{ margin: 0 }}>Stock History</h2>
                {historyData && <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{historyData.item.name} | Current Stock: <strong style={{ color: 'var(--primary)' }}>{historyData.item.quantity} units</strong></p>}
              </div>
              <button className="btn-icon" onClick={() => setIsHistoryModalOpen(false)} style={{ marginTop: '4px' }}><X size={20} /></button>
            </div>
            {historyLoading ? <div className="spinner"></div>
              : historyData && historyData.history.length === 0 ? <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No transaction history for this item.</div>
              : historyData ? (
                <div style={{ overflowX: 'auto', maxHeight: '420px', overflowY: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-primary)', zIndex: 1 }}>
                      <tr>
                        {['Date & Time (IST)', 'Type', 'Qty', 'Unit Price', 'Total', 'Supplier', 'Ref / Invoice', 'Notes'].map(h => (
                          <th key={h} style={{ padding: '0.6rem 0.75rem', textAlign: 'left', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {historyData.history.map((tx, idx) => {
                        const isPurchase = tx.type === 'PURCHASE';
                        const isSale = tx.type === 'SALE';
                        const color = isPurchase ? 'var(--success)' : isSale ? 'var(--danger)' : 'var(--warning)';
                        const sign = isPurchase ? '+' : isSale ? '−' : '±';
                        const label = isPurchase ? 'Purchase IN' : isSale ? 'Sale OUT' : 'Adjustment';
                        return (
                          <tr key={tx.id} style={{ background: idx % 2 === 0 ? 'transparent' : 'var(--bg-secondary)' }}>
                            <td style={{ padding: '0.5rem 0.75rem', whiteSpace: 'nowrap' }}>{formatDateTimeIST(tx.date)}</td>
                            <td style={{ padding: '0.5rem 0.75rem' }}><span style={{ color, fontWeight: '600', fontSize: '0.8rem' }}>{sign} {label}</span></td>
                            <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', fontWeight: '700', color }}>{sign}{tx.quantity}</td>
                            <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right' }}>₹{tx.unit_price.toFixed(2)}</td>
                            <td style={{ padding: '0.5rem 0.75rem', textAlign: 'right', fontWeight: '600' }}>₹{tx.total_price.toFixed(2)}</td>
                            <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)' }}>{tx.supplier_name || '—'}</td>
                            <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-secondary)' }}>{tx.invoice_ref || '—'}</td>
                            <td style={{ padding: '0.5rem 0.75rem', color: 'var(--text-muted)', fontSize: '0.78rem' }}>{tx.notes || '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
              <button className="btn btn-secondary" onClick={() => setIsHistoryModalOpen(false)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
