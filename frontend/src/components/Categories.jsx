import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { FolderPlus, Trash2, Plus, Tag, RefreshCw, ChevronDown, ChevronUp, ArrowRight, Package } from 'lucide-react';
import { formatDateShortIST } from '../utils/dateUtils';
import '../styles/inventory.css';

const Categories = ({ onCategoryClick }) => {
  const { authFetch } = useAuth();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [error, setError] = useState('');

  // Which category's stock list is expanded
  const [expandedCat, setExpandedCat] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const catRes = await authFetch('/categories');
      const catData = await catRes.json();
      setCategories(catData);

      const itemsRes = await authFetch('/items');
      const itemsData = await itemsRes.json();
      setItems(itemsData);
    } catch (err) {
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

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
        setCatName('');
        setCatDesc('');
        fetchData();
      } else {
        const errData = await res.json();
        setError(errData.error || 'Failed to create category.');
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred.');
    }
  };

  const handleDeleteCategory = async (cat) => {
    const itemCount = items.filter(item => item.category === cat.name).length;
    if (itemCount > 0) {
      alert(`Cannot delete "${cat.name}". It has ${itemCount} stock item(s). Please reassign them first.`);
      return;
    }
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      const res = await authFetch(`/categories/${cat.id}`, { method: 'DELETE' });
      if (res.ok) fetchData();
      else { const errData = await res.json(); alert(errData.error || 'Failed to delete.'); }
    } catch (err) { console.error(err); }
  };

  const getCategoryItems = (name) => items.filter(item => item.category === name);

  const toggleExpand = (catId) => {
    setExpandedCat(prev => prev === catId ? null : catId);
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Stock Categories / साठा वर्ग</h1>
          <p>Organize stocks into categories. Click a category to see all its items. / साठा वर्गानुसार पाहा.</p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-secondary" onClick={fetchData} title="Refresh">
            <RefreshCw size={16} />
            <span>Refresh / रिफ्रेश</span>
          </button>
          <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
            <Plus size={16} />
            <span>New Category / नवीन वर्ग</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="spinner"></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {categories.map((cat) => {
            const catItems = getCategoryItems(cat.name);
            const isExpanded = expandedCat === cat.id;
            const totalValue = catItems.reduce((sum, i) => sum + i.quantity * i.unit_cost, 0);
            const lowStockCount = catItems.filter(i => i.quantity <= i.min_stock_level).length;

            return (
              <div key={cat.id} style={{
                background: 'var(--bg-primary)',
                border: '1px solid var(--border)',
                borderRadius: '12px',
                overflow: 'hidden',
                boxShadow: '0 1px 4px rgba(0,0,0,0.06)'
              }}>
                {/* Category Card Header */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem 1.25rem',
                  gap: '1rem',
                  flexWrap: 'wrap'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: 1 }}>
                    <div style={{
                      width: '40px', height: '40px', borderRadius: '10px',
                      background: 'linear-gradient(135deg, var(--primary), var(--primary-dark, #4338ca))',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                    }}>
                      <FolderPlus size={20} color="white" />
                    </div>
                    <div>
                      <div style={{ fontWeight: '700', fontSize: '1rem' }}>{cat.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {cat.description || 'No description / वर्णन नाही'}
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--primary)' }}>{catItems.length}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Items / वस्तू</div>
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: '1.25rem', fontWeight: '700' }}>₹{totalValue.toFixed(0)}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Total Value / एकूण मूल्य</div>
                    </div>
                    {lowStockCount > 0 && (
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ fontSize: '1.25rem', fontWeight: '700', color: 'var(--warning)' }}>{lowStockCount}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--warning)' }}>Low Stock / कमी साठा</div>
                      </div>
                    )}
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    {/* Go to Inventory filtered by this category */}
                    {onCategoryClick && catItems.length > 0 && (
                      <button
                        onClick={() => onCategoryClick(cat.name)}
                        title="View all items in Inventory / यादीत पाहा"
                        style={{
                          display: 'flex', alignItems: 'center', gap: '4px',
                          padding: '0.35rem 0.75rem', borderRadius: '8px',
                          background: 'var(--primary)', color: 'white', border: 'none',
                          fontSize: '0.78rem', cursor: 'pointer', fontWeight: '600'
                        }}
                      >
                        <ArrowRight size={14} /> Inventory
                      </button>
                    )}
                    {/* Expand/Collapse item list */}
                    {catItems.length > 0 && (
                      <button
                        onClick={() => toggleExpand(cat.id)}
                        title={isExpanded ? 'Hide stock list' : 'Show stock list / यादी पाहा'}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '4px',
                          padding: '0.35rem 0.75rem', borderRadius: '8px',
                          background: 'var(--bg-secondary)', color: 'var(--text-primary)', border: '1px solid var(--border)',
                          fontSize: '0.78rem', cursor: 'pointer', fontWeight: '600'
                        }}
                      >
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        {isExpanded ? 'Hide / लपवा' : 'Stocks / साठा यादी'}
                      </button>
                    )}
                    <button
                      className="btn-icon"
                      onClick={() => handleDeleteCategory(cat)}
                      title="Delete Category"
                      style={{ padding: '0.35rem' }}
                    >
                      <Trash2 size={16} style={{ color: 'var(--text-muted)' }} />
                    </button>
                  </div>
                </div>

                {/* Expandable Stock List */}
                {isExpanded && catItems.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--border)', overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                      <thead>
                        <tr style={{ background: 'var(--bg-secondary)' }}>
                          <th style={{ padding: '0.6rem 1rem', textAlign: 'left', fontWeight: '600', color: 'var(--text-secondary)' }}>Item / वस्तू</th>
                          <th style={{ padding: '0.6rem 1rem', textAlign: 'right', fontWeight: '600', color: 'var(--text-secondary)' }}>Qty / साठा</th>
                          <th style={{ padding: '0.6rem 1rem', textAlign: 'right', fontWeight: '600', color: 'var(--text-secondary)' }}>Cost / दर</th>
                          <th style={{ padding: '0.6rem 1rem', textAlign: 'right', fontWeight: '600', color: 'var(--text-secondary)' }}>Total Value / मूल्य</th>
                          <th style={{ padding: '0.6rem 1rem', textAlign: 'left', fontWeight: '600', color: 'var(--text-secondary)' }}>Supplier / पुरवठादार</th>
                          <th style={{ padding: '0.6rem 1rem', textAlign: 'center', fontWeight: '600', color: 'var(--text-secondary)' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {catItems.map((item, idx) => {
                          const isOut = item.quantity === 0;
                          const isLow = item.quantity <= item.min_stock_level && !isOut;
                          return (
                            <tr key={item.id} style={{ background: idx % 2 === 0 ? 'transparent' : 'rgba(0,0,0,0.02)', borderTop: '1px solid var(--border)' }}>
                              <td style={{ padding: '0.6rem 1rem' }}>
                                <div style={{ fontWeight: '600' }}>{item.name}</div>
                                {item.description && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{item.description}</div>}
                              </td>
                              <td style={{ padding: '0.6rem 1rem', textAlign: 'right', fontWeight: '700', color: isOut ? 'var(--danger)' : isLow ? 'var(--warning)' : 'inherit' }}>
                                {item.quantity} नग
                              </td>
                              <td style={{ padding: '0.6rem 1rem', textAlign: 'right' }}>₹{item.unit_cost.toFixed(2)}</td>
                              <td style={{ padding: '0.6rem 1rem', textAlign: 'right', fontWeight: '600' }}>₹{(item.quantity * item.unit_cost).toFixed(2)}</td>
                              <td style={{ padding: '0.6rem 1rem', color: 'var(--text-secondary)' }}>{item.supplier || '—'}</td>
                              <td style={{ padding: '0.6rem 1rem', textAlign: 'center' }}>
                                {isOut ? (
                                  <span style={{ background: 'var(--danger)', color: 'white', borderRadius: '999px', padding: '2px 8px', fontSize: '0.7rem', fontWeight: '600' }}>Out of Stock</span>
                                ) : isLow ? (
                                  <span style={{ background: 'var(--warning)', color: 'white', borderRadius: '999px', padding: '2px 8px', fontSize: '0.7rem', fontWeight: '600' }}>Low Stock</span>
                                ) : (
                                  <span style={{ background: 'var(--success)', color: 'white', borderRadius: '999px', padding: '2px 8px', fontSize: '0.7rem', fontWeight: '600' }}>In Stock</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Footer */}
                <div style={{
                  padding: '0.6rem 1.25rem',
                  borderTop: isExpanded ? 'none' : '1px solid var(--border)',
                  background: 'var(--bg-secondary)',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  fontSize: '0.75rem', color: 'var(--text-muted)'
                }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Tag size={11} /> {catItems.length} items / वस्तू
                  </span>
                  <span>Created / तारीख: {formatDateShortIST(cat.created_at)}</span>
                </div>
              </div>
            );
          })}

          {categories.length === 0 && (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              <Package size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
              <p>No categories yet. Create your first category! / अजून कोणताही वर्ग नाही.</p>
            </div>
          )}
        </div>
      )}

      {/* New Category Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Add Category / नवीन वर्ग जोडा</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              Create a new category to organise your stock items. / साठा वर्गीकरणासाठी नवीन वर्ग तयार करा.
            </p>

            {error && (
              <div className="login-error" style={{ marginBottom: '1rem' }}>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateCategory}>
              <div className="form-group">
                <label>Category Name / वर्गाचे नाव *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Spare Parts, Electronics... / उदा. सुटे भाग..."
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Description / वर्णन</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="Describe the category... / वर्गाचे सविस्तर वर्णन..."
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                ></textarea>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel / रद्द करा</button>
                <button type="submit" className="btn btn-primary">Create / तयार करा</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;
