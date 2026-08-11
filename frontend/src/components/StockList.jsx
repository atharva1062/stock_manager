import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Package, RefreshCw, Search, AlertTriangle, ChevronDown, ChevronUp, Tag } from 'lucide-react';

const StockList = () => {
  const { authFetch } = useAuth();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expandedCats, setExpandedCats] = useState({});

  const fetchData = async () => {
    setLoading(true);
    try {
      const [itemsRes, catRes] = await Promise.all([authFetch('/items'), authFetch('/categories')]);
      const itemsData = await itemsRes.json();
      const catData = await catRes.json();
      setItems(Array.isArray(itemsData) ? itemsData : []);
      setCategories(Array.isArray(catData) ? catData : []);
      const expanded = {};
      catData.forEach(c => { expanded[c.name] = true; });
      setExpandedCats(expanded);
    } catch (err) {
      console.error('StockList fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const toggleCat = (name) => setExpandedCats(prev => ({ ...prev, [name]: !prev[name] }));
  const expandAll = () => { const e = {}; categories.forEach(c => { e[c.name] = true; }); setExpandedCats(e); };
  const collapseAll = () => { const e = {}; categories.forEach(c => { e[c.name] = false; }); setExpandedCats(e); };

  const filteredItems = (catName) => items
    .filter(i => i.category === catName)
    .filter(i => !search || i.name.toLowerCase().includes(search.toLowerCase()) || (i.supplier || '').toLowerCase().includes(search.toLowerCase()));

  const totalItems = items.length;
  const totalValue = items.reduce((s, i) => s + i.quantity * i.unit_cost, 0);
  const lowCount = items.filter(i => i.quantity <= i.min_stock_level && i.quantity > 0).length;
  const outCount = items.filter(i => i.quantity === 0).length;
  const visibleCategories = categories.filter(c => filteredItems(c.name).length > 0 || !search);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Stock List</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>All stock items grouped by category</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
          <RefreshCw size={15} /> <span>Refresh</span>
        </button>
      </div>

      {/* Summary Chips */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        {[
          { label: `${totalItems} Total Items`, color: 'var(--primary)', bg: 'var(--primary)15' },
          { label: `₹${totalValue.toFixed(0)} Total Value`, color: 'var(--success)', bg: 'var(--success)18' },
          lowCount > 0 && { label: `${lowCount} Low Stock`, color: 'var(--warning)', bg: 'var(--warning)18' },
          outCount > 0 && { label: `${outCount} Out of Stock`, color: 'var(--danger)', bg: 'var(--danger)18' },
        ].filter(Boolean).map((chip, i) => (
          <span key={i} style={{ padding: '0.3rem 0.85rem', borderRadius: '999px', background: chip.bg, color: chip.color, fontWeight: '600', fontSize: '0.8rem', border: `1px solid ${chip.color}40` }}>
            {chip.label}
          </span>
        ))}
      </div>

      {/* Search + Expand/Collapse */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input type="text" className="form-control" style={{ paddingLeft: '34px' }} placeholder="Search items or suppliers..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={expandAll} style={{ padding: '0.4rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', cursor: 'pointer', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>+ Expand All</button>
        <button onClick={collapseAll} style={{ padding: '0.4rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border)', background: 'var(--bg-secondary)', cursor: 'pointer', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>− Collapse All</button>
      </div>

      {loading ? <div className="spinner"></div> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {visibleCategories.map(cat => {
            const catItems = filteredItems(cat.name);
            const isExpanded = expandedCats[cat.name];
            const catValue = catItems.reduce((s, i) => s + i.quantity * i.unit_cost, 0);

            return (
              <div key={cat.id} style={{ border: '1px solid var(--border)', borderRadius: '12px', overflow: 'hidden', background: 'var(--bg-primary)', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                {/* Category Header */}
                <button onClick={() => toggleCat(cat.name)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1.1rem', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, var(--primary), #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Tag size={16} color="white" />
                    </div>
                    <div>
                      <span style={{ fontWeight: '700', fontSize: '0.95rem' }}>{cat.name}</span>
                      <span style={{ marginLeft: '0.6rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>({catItems.length} items · ₹{catValue.toFixed(0)})</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                    {catItems.filter(i => i.quantity === 0).length > 0 && <span style={{ background: 'var(--danger)', color: 'white', borderRadius: '999px', padding: '1px 7px', fontSize: '0.68rem', fontWeight: '600' }}>{catItems.filter(i => i.quantity === 0).length} Out</span>}
                    {catItems.filter(i => i.quantity <= i.min_stock_level && i.quantity > 0).length > 0 && <span style={{ background: 'var(--warning)', color: 'white', borderRadius: '999px', padding: '1px 7px', fontSize: '0.68rem', fontWeight: '600' }}>{catItems.filter(i => i.quantity <= i.min_stock_level && i.quantity > 0).length} Low</span>}
                    {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                  </div>
                </button>

                {/* Items List */}
                {isExpanded && (
                  <div style={{ borderTop: '1px solid var(--border)' }}>
                    {catItems.length === 0 ? (
                      <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No items in this category.</div>
                    ) : (
                      catItems.map((item, idx) => {
                        const isOut = item.quantity === 0;
                        const isLow = !isOut && item.quantity <= item.min_stock_level;
                        return (
                          <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem 1.1rem', flexWrap: 'wrap', gap: '0.5rem', background: idx % 2 === 0 ? 'transparent' : 'var(--bg-secondary)', borderTop: idx === 0 ? 'none' : '1px solid var(--border)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: '180px' }}>
                              <div style={{ width: '36px', height: '36px', borderRadius: '8px', flexShrink: 0, background: isOut ? 'var(--danger)18' : isLow ? 'var(--warning)18' : 'var(--success)18', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <Package size={18} color={isOut ? 'var(--danger)' : isLow ? 'var(--warning)' : 'var(--success)'} />
                              </div>
                              <div>
                                <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>{item.name}</div>
                                {item.description && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{item.description}</div>}
                              </div>
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', minWidth: '120px' }}>
                              {item.supplier ? `Supplier: ${item.supplier}` : <span style={{ color: 'var(--text-muted)' }}>No supplier</span>}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
                              <div style={{ textAlign: 'center' }}>
                                <div style={{ fontWeight: '700', fontSize: '1.05rem', color: isOut ? 'var(--danger)' : isLow ? 'var(--warning)' : 'inherit' }}>{item.quantity}</div>
                                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>units</div>
                              </div>
                              <div style={{ textAlign: 'center' }}>
                                <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>₹{item.unit_cost.toFixed(2)}</div>
                                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>cost/unit</div>
                              </div>
                              <div style={{ textAlign: 'center' }}>
                                <div style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--primary)' }}>₹{(item.quantity * item.unit_cost).toFixed(0)}</div>
                                <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>total value</div>
                              </div>
                              <div>
                                {isOut ? <span style={{ display: 'flex', alignItems: 'center', gap: '3px', background: 'var(--danger)', color: 'white', borderRadius: '999px', padding: '3px 10px', fontSize: '0.72rem', fontWeight: '600' }}><AlertTriangle size={11} /> Out of Stock</span>
                                  : isLow ? <span style={{ display: 'flex', alignItems: 'center', gap: '3px', background: 'var(--warning)', color: 'white', borderRadius: '999px', padding: '3px 10px', fontSize: '0.72rem', fontWeight: '600' }}><AlertTriangle size={11} /> Low Stock</span>
                                  : <span style={{ background: 'var(--success)', color: 'white', borderRadius: '999px', padding: '3px 10px', fontSize: '0.72rem', fontWeight: '600' }}>✓ Available</span>}
                              </div>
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
          {visibleCategories.length === 0 && (
            <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
              <Package size={48} style={{ opacity: 0.2, marginBottom: '1rem' }} />
              <p>No items match your search.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default StockList;
