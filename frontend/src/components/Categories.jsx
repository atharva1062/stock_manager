import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { FolderPlus, Trash2, Plus, Tag, RefreshCw, ChevronDown, ChevronUp, ArrowRight, Package, AlertTriangle } from 'lucide-react';
import { formatDateShortIST } from '../utils/dateUtils';
import '../styles/inventory.css';

const Categories = ({ onCategoryClick }) => {
  const { authFetch } = useAuth();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [error, setError] = useState('');
  const [expandedCat, setExpandedCat] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const catRes = await authFetch('/categories');
      const catData = await catRes.json();
      setCategories(catData);
      const itemsRes = await authFetch('/items');
      setItems(await itemsRes.json());
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setError('');
    if (!catName) { setError('Category name is required.'); return; }
    try {
      const res = await authFetch('/categories', {
        method: 'POST',
        body: JSON.stringify({ name: catName, description: catDesc })
      });
      if (res.ok) {
        setIsModalOpen(false);
        setCatName(''); setCatDesc('');
        fetchData();
      } else {
        const errData = await res.json();
        setError(errData.error || 'Failed to create category.');
      }
    } catch (err) {
      setError('An error occurred.');
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category? All items in this category must be moved first.')) return;
    try {
      const res = await authFetch(`/categories/${id}`, { method: 'DELETE' });
      if (res.ok) { fetchData(); }
      else { const e = await res.json(); alert(e.error || 'Cannot delete category.'); }
    } catch (err) { console.error(err); }
  };

  const toggleExpand = (catId) => {
    setExpandedCat(prev => prev === catId ? null : catId);
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Stock Categories</h1>
          <p>Organise your stock items into categories for easier management</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
            <RefreshCw size={15} /> <span>Refresh</span>
          </button>
          <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
            <FolderPlus size={18} /> <span>Add Category</span>
          </button>
        </div>
      </div>

      {loading ? <div className="spinner"></div> : (
        <div>
          {categories.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
              <FolderPlus size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
              <p>No categories yet. Create one to organise your stock items.</p>
              <button className="btn btn-primary" style={{ marginTop: '1rem' }} onClick={() => setIsModalOpen(true)}>
                <Plus size={16} /> Add First Category
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '1.25rem' }}>
              {categories.map(cat => {
                const catItems = items.filter(i => i.category === cat.name);
                const totalValue = catItems.reduce((s, i) => s + i.quantity * i.unit_cost, 0);
                const lowCount = catItems.filter(i => i.quantity <= i.min_stock_level && i.quantity > 0).length;
                const outCount = catItems.filter(i => i.quantity === 0).length;
                const isExpanded = expandedCat === cat.id;

                return (
                  <div key={cat.id} style={{
                    border: '1px solid var(--border)', borderRadius: '14px',
                    background: 'var(--bg-primary)', overflow: 'hidden',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)', transition: 'box-shadow 0.2s'
                  }}>
                    {/* Category Card Header */}
                    <div style={{ padding: '1.1rem 1.2rem' }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <div style={{
                            width: '42px', height: '42px', borderRadius: '10px', flexShrink: 0,
                            background: 'linear-gradient(135deg, var(--primary), #6366f1)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}>
                            <Tag size={20} color="white" />
                          </div>
                          <div>
                            <div style={{ fontWeight: '700', fontSize: '1rem' }}>{cat.name}</div>
                            {cat.description && <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{cat.description}</div>}
                          </div>
                        </div>
                        <button onClick={() => handleDeleteCategory(cat.id)} style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          color: 'var(--text-muted)', padding: '4px', borderRadius: '6px'
                        }}>
                          <Trash2 size={16} />
                        </button>
                      </div>

                      {/* Stats Row */}
                      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                        <span style={{ padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: '600', background: 'var(--primary)15', color: 'var(--primary)', border: '1px solid var(--primary)30' }}>
                          {catItems.length} items
                        </span>
                        <span style={{ padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: '600', background: 'var(--success)15', color: 'var(--success)', border: '1px solid var(--success)30' }}>
                          ₹{totalValue.toFixed(0)} value
                        </span>
                        {lowCount > 0 && (
                          <span style={{ padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: '600', background: 'var(--warning)15', color: 'var(--warning)', border: '1px solid var(--warning)30' }}>
                            {lowCount} low stock
                          </span>
                        )}
                        {outCount > 0 && (
                          <span style={{ padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: '600', background: 'var(--danger)15', color: 'var(--danger)', border: '1px solid var(--danger)30' }}>
                            {outCount} out of stock
                          </span>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button onClick={() => toggleExpand(cat.id)} style={{
                          display: 'flex', alignItems: 'center', gap: '5px',
                          padding: '0.4rem 0.85rem', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '600',
                          border: '1px solid var(--border)', background: isExpanded ? 'var(--primary)' : 'var(--bg-secondary)',
                          color: isExpanded ? 'white' : 'var(--text-secondary)', cursor: 'pointer'
                        }}>
                          <Package size={14} />
                          {isExpanded ? 'Hide Stock List' : 'View Stock List'}
                          {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                        {onCategoryClick && (
                          <button onClick={() => onCategoryClick(cat.name)} style={{
                            display: 'flex', alignItems: 'center', gap: '5px',
                            padding: '0.4rem 0.85rem', borderRadius: '8px', fontSize: '0.8rem', fontWeight: '600',
                            border: '1px solid var(--primary)', background: 'transparent',
                            color: 'var(--primary)', cursor: 'pointer'
                          }}>
                            <ArrowRight size={14} /> Manage in Inventory
                          </button>
                        )}
                      </div>

                      {/* Footer Date */}
                      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.6rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                        <span>Created: {formatDateShortIST(cat.created_at)}</span>
                      </div>
                    </div>

                    {/* Expanded Stock List */}
                    {isExpanded && (
                      <div style={{ borderTop: '1px solid var(--border)' }}>
                        {catItems.length === 0 ? (
                          <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                            No items in this category yet.
                          </div>
                        ) : (
                          catItems.map((item, idx) => {
                            const isOut = item.quantity === 0;
                            const isLow = !isOut && item.quantity <= item.min_stock_level;
                            return (
                              <div key={item.id} style={{
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                padding: '0.6rem 1.1rem', gap: '0.5rem',
                                background: idx % 2 === 0 ? 'transparent' : 'var(--bg-secondary)',
                                borderTop: idx === 0 ? 'none' : '1px solid var(--border)'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
                                  <Package size={14} color={isOut ? 'var(--danger)' : isLow ? 'var(--warning)' : 'var(--success)'} />
                                  <span style={{ fontWeight: '600', fontSize: '0.85rem' }}>{item.name}</span>
                                </div>
                                <div style={{ display: 'flex', align: 'center', gap: '0.75rem', flexShrink: 0 }}>
                                  <span style={{ fontWeight: '700', color: isOut ? 'var(--danger)' : isLow ? 'var(--warning)' : 'inherit', fontSize: '0.85rem' }}>
                                    {item.quantity} units
                                  </span>
                                  <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>₹{item.unit_cost.toFixed(2)}</span>
                                  {isOut && <span style={{ fontSize: '0.7rem', fontWeight: '700', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '2px' }}><AlertTriangle size={10} /> OUT</span>}
                                  {isLow && <span style={{ fontSize: '0.7rem', fontWeight: '700', color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: '2px' }}><AlertTriangle size={10} /> LOW</span>}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add Category Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Add New Category</h2>
            {error && <div className="login-error" style={{ marginBottom: '1rem' }}><span>{error}</span></div>}
            <form onSubmit={handleCreateCategory}>
              <div className="form-group">
                <label>Category Name *</label>
                <input type="text" className="form-control" placeholder="e.g. Electronics, Clothing, Spares..." value={catName} onChange={e => setCatName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Description (optional)</label>
                <textarea className="form-control" rows="2" placeholder="Brief description of this category..." value={catDesc} onChange={e => setCatDesc(e.target.value)}></textarea>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => { setIsModalOpen(false); setError(''); }}>Cancel</button>
                <button type="submit" className="btn btn-primary"><Plus size={16} /> Create Category</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;
