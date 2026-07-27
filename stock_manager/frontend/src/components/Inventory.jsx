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

  // Filters state
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  // Modals state
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [currentItem, setCurrentItem] = useState(null);
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [txType, setTxType] = useState('SALE');
  const [txItem, setTxItem] = useState(null);

  // History Modal state
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Form states - Item (no selling price)
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemQuantity, setItemQuantity] = useState(0);
  const [itemCost, setItemCost] = useState(0);
  const [itemSupplier, setItemSupplier] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemMinStock, setItemMinStock] = useState(5);

  // Form states - Transaction
  const [txQty, setTxQty] = useState(1);
  const [txUnitPrice, setTxUnitPrice] = useState(0);
  const [txSupplierName, setTxSupplierName] = useState('');
  const [txInvoiceRef, setTxInvoiceRef] = useState('');
  const [txNotes, setTxNotes] = useState('');
  const [txError, setTxError] = useState('');

  const fetchItems = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        search,
        category: categoryFilter,
        sortBy,
        order: sortOrder
      });
      const res = await authFetch(`/items?${queryParams}`);
      const data = await res.json();
      setItems(data);
    } catch (err) {
      console.error('Error fetching items:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await authFetch('/categories');
      const data = await res.json();
      setCategories(data);
    } catch (err) {
      console.error('Error fetching categories:', err);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [search, categoryFilter, sortBy, sortOrder]);

  useEffect(() => {
    fetchCategories();
  }, []);

  // Accept an external category filter (from Categories page click)
  useEffect(() => {
    if (initialCategoryFilter) {
      setCategoryFilter(initialCategoryFilter);
      if (onCategoryFilterConsumed) onCategoryFilterConsumed();
    }
  }, [initialCategoryFilter]);

  // Handle external Quick Action from Dashboard
  useEffect(() => {
    if (quickActionItem) {
      handleOpenTxModal('PURCHASE', quickActionItem);
      clearQuickAction();
    }
  }, [quickActionItem]);

  // Item Modal Actions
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
      setItemName('');
      setItemCategory(categories[0]?.name || '');
      setItemQuantity(0);
      setItemCost(0);
      setItemSupplier('');
      setItemDesc('');
      setItemMinStock(5);
    }
    setIsItemModalOpen(true);
  };

  const handleSaveItem = async (e) => {
    e.preventDefault();
    const payload = {
      name: itemName,
      category: itemCategory,
      quantity: parseInt(itemQuantity),
      unit_cost: parseFloat(itemCost),
      selling_price: 0,
      supplier: itemSupplier,
      description: itemDesc,
      min_stock_level: parseInt(itemMinStock)
    };

    try {
      let res;
      if (currentItem) {
        res = await authFetch(`/items/${currentItem.id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        res = await authFetch('/items', { method: 'POST', body: JSON.stringify(payload) });
      }
      if (res.ok) {
        setIsItemModalOpen(false);
        fetchItems();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Failed to save item');
      }
    } catch (err) {
      console.error(err);
      alert('An error occurred while saving.');
    }
  };

  const handleDeleteItem = async (id) => {
    if (!window.confirm('Are you sure you want to delete this stock item?')) return;
    try {
      const res = await authFetch(`/items/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchItems();
      } else {
        const err = await res.json();
        alert(err.error || 'Failed to delete item.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Transaction Modal Actions
  const handleOpenTxModal = (type, item) => {
    setTxType(type);
    setTxItem(item);
    setTxQty(1);
    setTxUnitPrice(item.unit_cost);
    setTxSupplierName(item.supplier || '');
    setTxInvoiceRef('');
    setTxNotes('');
    setTxError('');
    setIsTxModalOpen(true);
  };

  const handleSaveTransaction = async (e) => {
    e.preventDefault();
    setTxError('');

    if (txType === 'SALE' && txItem.quantity < txQty) {
      setTxError(`Insufficient stock. You only have ${txItem.quantity} units available.`);
      return;
    }

    try {
      const res = await authFetch('/transactions', {
        method: 'POST',
        body: JSON.stringify({
          item_id: txItem.id,
          type: txType,
          quantity: parseInt(txQty),
          unit_price: parseFloat(txUnitPrice),
          supplier_name: txSupplierName,
          invoice_ref: txInvoiceRef,
          notes: txNotes
        })
      });

      if (res.ok) {
        setIsTxModalOpen(false);
        fetchItems();
      } else {
        const errData = await res.json();
        setTxError(errData.error || 'Failed to process transaction.');
      }
    } catch (err) {
      console.error(err);
      setTxError('An error occurred.');
    }
  };

  // History Modal
  const handleOpenHistory = async (item) => {
    setIsHistoryModalOpen(true);
    setHistoryData(null);
    setHistoryLoading(true);
    try {
      const res = await authFetch(`/items/${item.id}/history`);
      const data = await res.json();
      setHistoryData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setHistoryLoading(false);
    }
  };



  return (
    <div>
      <div className="inventory-header">
        <div>
          <h1>Stock Inventory / साठा यादी</h1>
          <p>View, update, and manage your products / वस्तूची माहिती व साठा व्यवस्थापित करा</p>
        </div>
        <button className="btn btn-primary" onClick={() => handleOpenItemModal(null)}>
          <Plus size={18} />
          <span>Add Stock Item / नवीन वस्तू जोडा</span>
        </button>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="filters-bar">
        <div className="search-input-wrapper">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="form-control"
            placeholder="Search / वस्तू किंवा पुरवठादार शोधा..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <span>Category / वर्ग:</span>
          <select
            className="form-control filter-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories / सर्व वर्ग</option>
            {categories.map(c => (
              <option key={c.id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <span>Sort By / याद्वारे वर्गीकरण:</span>
          <select
            className="form-control filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="name">Product Name / वस्तूचे नाव</option>
            <option value="quantity">Stock Quantity / साठा संख्या</option>
            <option value="unit_cost">Unit Cost / खरेदी दर</option>
            <option value="created_at">Date Added / जोडलेला दिनांक</option>
          </select>
        </div>

        <div className="filter-group">
          <span>Order / क्रम:</span>
          <select
            className="form-control filter-select"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          >
            <option value="asc">Ascending / चढता क्रम</option>
            <option value="desc">Descending / उतरता क्रम</option>
          </select>
        </div>
      </div>

      {/* Table Container */}
      <div className="table-container">
        {loading ? (
          <div className="spinner"></div>
        ) : items.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
            No stock items found. / कोणतीही वस्तू सापडली नाही.
          </div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Product Info / वस्तूची माहिती</th>
                <th>Category / वर्ग</th>
                <th>Quantity / साठा</th>
                <th>Cost Price / खरेदी दर</th>
                <th>Supplier / पुरवठादार</th>
                <th>Stock Value / एकूण खरेदी किंमत</th>
                <th>Quick Actions / झटपट नोंदी</th>
                <th>History / इतिहास</th>
                <th>Actions / कृती</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const isLowStock = item.quantity <= item.min_stock_level;
                const isOutOfStock = item.quantity === 0;
                const stockVal = item.quantity * item.unit_cost;

                return (
                  <tr key={item.id}>
                    <td>
                      <div>
                        <div style={{ fontWeight: '600', fontSize: '0.925rem' }}>{item.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                          {item.description || 'No description / वर्णन नाही'}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-info">{item.category}</span>
                    </td>
                    <td>
                      <div>
                        <span style={{
                          fontWeight: '700',
                          fontSize: '1rem',
                          color: isOutOfStock ? 'var(--danger)' : isLowStock ? 'var(--warning)' : 'inherit'
                        }}>
                          {item.quantity} नग
                        </span>
                        {isOutOfStock ? (
                          <div style={{ fontSize: '0.7rem', color: 'var(--danger)', fontWeight: '600', textTransform: 'uppercase', marginTop: '2px' }}>
                            Out of Stock / साठा संपला
                          </div>
                        ) : isLowStock ? (
                          <div style={{ fontSize: '0.7rem', color: 'var(--warning)', fontWeight: '600', textTransform: 'uppercase', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '2px' }}>
                            <AlertTriangle size={10} /> Low Stock / कमी साठा
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td>₹{item.unit_cost.toFixed(2)}</td>
                    <td>{item.supplier || 'N/A'}</td>
                    <td style={{ fontWeight: '600' }}>₹{stockVal.toFixed(2)}</td>
                    <td>
                      <div className="actions-cell">
                        <button
                          className="btn btn-success"
                          style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                          onClick={() => handleOpenTxModal('PURCHASE', item)}
                        >
                          खरेदी (IN)
                        </button>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}
                          disabled={item.quantity === 0}
                          onClick={() => handleOpenTxModal('SALE', item)}
                        >
                          विक्री (OUT)
                        </button>
                      </div>
                    </td>
                    <td>
                      <button
                        className="btn-icon"
                        onClick={() => handleOpenHistory(item)}
                        title="View Stock History / साठा इतिहास पाहा"
                        style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--primary)', fontSize: '0.75rem', padding: '0.3rem 0.5rem', border: '1px solid var(--primary)', borderRadius: '6px', background: 'transparent', cursor: 'pointer' }}
                      >
                        <History size={14} /> इतिहास
                      </button>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button className="btn-icon" onClick={() => handleOpenItemModal(item)} title="Edit Item">
                          <Edit2 size={16} style={{ color: 'var(--text-secondary)' }} />
                        </button>
                        <button className="btn-icon" onClick={() => handleDeleteItem(item.id)} title="Delete Item">
                          <Trash2 size={16} style={{ color: 'var(--danger)' }} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* ===== Item Modal (Add/Edit) - No Selling Price ===== */}
      {isItemModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 style={{ marginBottom: '1.25rem' }}>
              {currentItem ? 'Edit Stock Item / साठा वस्तू सुधारणा' : 'Add Stock Item / नवीन वस्तू जोडणे'}
            </h2>
            <form onSubmit={handleSaveItem}>
              <div className="form-group">
                <label>Item Name / वस्तूचे नाव *</label>
                <input type="text" className="form-control" value={itemName} onChange={(e) => setItemName(e.target.value)} required />
              </div>

              <div className="form-group">
                <label>Stock Category / साठा वर्ग *</label>
                <select className="form-control" value={itemCategory} onChange={(e) => setItemCategory(e.target.value)} required>
                  {categories.map(c => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Unit Cost Price (₹) / खरेदी किंमत *</label>
                  <input type="number" step="0.01" className="form-control" value={itemCost} onChange={(e) => setItemCost(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Low Stock Limit / किमान साठा मर्यादा</label>
                  <input type="number" className="form-control" value={itemMinStock} onChange={(e) => setItemMinStock(e.target.value)} />
                </div>
              </div>

              {!currentItem && (
                <div className="form-group">
                  <label>Initial Stock Qty / सुरुवातीची संख्या</label>
                  <input type="number" className="form-control" value={itemQuantity} onChange={(e) => setItemQuantity(e.target.value)} />
                </div>
              )}
              {currentItem && (
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', padding: '0.5rem', background: 'var(--bg-secondary)', borderRadius: '6px', marginBottom: '0.75rem' }}>
                  ℹ️ Use Buy/Sell buttons to update stock quantity. / साठा बदलण्यासाठी खरेदी/विक्री बटणे वापरा.
                </div>
              )}

              <div className="form-group">
                <label>Default Supplier / मुख्य पुरवठादार</label>
                <input type="text" className="form-control" placeholder="Supplier name... / पुरवठादाराचे नाव..." value={itemSupplier} onChange={(e) => setItemSupplier(e.target.value)} />
              </div>

              <div className="form-group">
                <label>Description / वर्णन</label>
                <textarea className="form-control" rows="2" value={itemDesc} onChange={(e) => setItemDesc(e.target.value)}></textarea>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsItemModalOpen(false)}>Cancel / रद्द करा</button>
                <button type="submit" className="btn btn-primary">Save / जतन करा</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== Transaction Modal (Buy / Sell) ===== */}
      {isTxModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2 style={{ marginBottom: '0.25rem', color: txType === 'SALE' ? 'var(--danger)' : 'var(--success)' }}>
              {txType === 'SALE' ? 'Record Sale / विक्रीची नोंद (OUT)' : 'Record Purchase / खरेदीची नोंद (IN)'}
            </h2>
            <p style={{ fontSize: '0.875rem', marginBottom: '1.25rem', color: 'var(--text-secondary)' }}>
              वस्तू: <strong style={{ color: 'var(--text-primary)' }}>{txItem?.name}</strong> &nbsp;|&nbsp; उपलब्ध साठा: <strong>{txItem?.quantity} नग</strong>
            </p>

            {txError && (
              <div className="login-error" style={{ marginBottom: '1rem' }}>
                <span>{txError}</span>
              </div>
            )}

            <form onSubmit={handleSaveTransaction}>
              <div className="form-row">
                <div className="form-group">
                  <label>Quantity (नग) *</label>
                  <input type="number" min="1" className="form-control" value={txQty} onChange={(e) => setTxQty(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>{txType === 'SALE' ? 'Sale Price/unit (₹) / विक्री किंमत *' : 'Purchase Cost/unit (₹) / खरेदी किंमत *'}</label>
                  <input type="number" step="0.01" className="form-control" value={txUnitPrice} onChange={(e) => setTxUnitPrice(e.target.value)} required />
                </div>
              </div>

              <div className="form-group">
                <label>Total / एकूण किंमत</label>
                <input type="text" className="form-control" value={`₹${(txQty * txUnitPrice).toFixed(2)}`} disabled />
              </div>

              {/* Supplier name — shown for PURCHASE only */}
              {txType === 'PURCHASE' && (
                <div className="form-group">
                  <label>Supplier Name / पुरवठादाराचे नाव</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Ramesh Traders, ABC Suppliers..."
                    value={txSupplierName}
                    onChange={(e) => setTxSupplierName(e.target.value)}
                  />
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    Enter a different supplier if buying from a new source / वेगळ्या पुरवठादाराचे नाव टाका
                  </span>
                </div>
              )}

              <div className="form-group">
                <label>
                  {txType === 'PURCHASE' ? 'Supplier Invoice / Reference No / बिल क्रमांक' : 'Customer / Reference / ग्राहक / संदर्भ'}
                </label>
                <input
                  type="text"
                  className="form-control"
                  placeholder={txType === 'PURCHASE' ? 'Invoice no, PO number... / बिल क्रमांक...' : 'Customer name, order ref... / ग्राहकाचे नाव...'}
                  value={txInvoiceRef}
                  onChange={(e) => setTxInvoiceRef(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Notes / अतिरिक्त नोंद</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Any extra notes... / अतिरिक्त माहिती..."
                  value={txNotes}
                  onChange={(e) => setTxNotes(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsTxModalOpen(false)}>Cancel / रद्द करा</button>
                <button type="submit" className={`btn ${txType === 'SALE' ? 'btn-danger' : 'btn-success'}`}>
                  {txType === 'SALE' ? 'Complete Sale / विक्री पूर्ण करा' : 'Complete Purchase / खरेदी पूर्ण करा'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== Stock History Modal ===== */}
      {isHistoryModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '780px', width: '95%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <h2 style={{ margin: 0 }}>Stock History / साठा इतिहास</h2>
                {historyData && (
                  <p style={{ margin: '4px 0 0', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {historyData.item.name} &nbsp;|&nbsp; Current Stock / सध्याचा साठा: <strong style={{ color: 'var(--primary)' }}>{historyData.item.quantity} नग</strong>
                  </p>
                )}
              </div>
              <button className="btn-icon" onClick={() => setIsHistoryModalOpen(false)} style={{ marginTop: '4px' }}>
                <X size={20} />
              </button>
            </div>

            {historyLoading ? (
              <div className="spinner"></div>
            ) : historyData && historyData.history.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                No transaction history found for this item. / या वस्तूचा कोणताही इतिहास नाही.
              </div>
            ) : historyData ? (
              <div style={{ overflowX: 'auto', maxHeight: '420px', overflowY: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead style={{ position: 'sticky', top: 0, background: 'var(--bg-primary)', zIndex: 1 }}>
                    <tr>
                      <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', borderBottom: '1px solid var(--border)', whiteSpace: 'nowrap' }}>Date / दिनांक</th>
                      <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Type / प्रकार</th>
                      <th style={{ padding: '0.6rem 0.75rem', textAlign: 'right', borderBottom: '1px solid var(--border)' }}>Qty / संख्या</th>
                      <th style={{ padding: '0.6rem 0.75rem', textAlign: 'right', borderBottom: '1px solid var(--border)' }}>Unit Price / दर</th>
                      <th style={{ padding: '0.6rem 0.75rem', textAlign: 'right', borderBottom: '1px solid var(--border)' }}>Total / एकूण</th>
                      <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Supplier / पुरवठादार</th>
                      <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Ref / संदर्भ</th>
                      <th style={{ padding: '0.6rem 0.75rem', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>Notes / नोंद</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyData.history.map((tx, idx) => {
                      const isPurchase = tx.type === 'PURCHASE';
                      const isSale = tx.type === 'SALE';
                      const color = isPurchase ? 'var(--success)' : isSale ? 'var(--danger)' : 'var(--warning)';
                      const sign = isPurchase ? '+' : isSale ? '−' : '±';
                      const typeLabel = isPurchase ? 'खरेदी IN' : isSale ? 'विक्री OUT' : 'Adjustment';
                      return (
                        <tr key={tx.id} style={{ background: idx % 2 === 0 ? 'transparent' : 'var(--bg-secondary)' }}>
                          <td style={{ padding: '0.5rem 0.75rem', whiteSpace: 'nowrap' }}>{formatDateTimeIST(tx.date)}</td>
                          <td style={{ padding: '0.5rem 0.75rem' }}>
                            <span style={{ color, fontWeight: '600', fontSize: '0.8rem' }}>{sign} {typeLabel}</span>
                          </td>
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
              <button className="btn btn-secondary" onClick={() => setIsHistoryModalOpen(false)}>Close / बंद करा</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
