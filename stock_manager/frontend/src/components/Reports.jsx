import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatDateTimeIST, todayIST } from '../utils/dateUtils';
import { Printer, Download, FileText, BarChart2, RefreshCw, Package, TrendingDown, TrendingUp, AlertTriangle } from 'lucide-react';

const Reports = () => {
  const { authFetch, user } = useAuth();
  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeReport, setActiveReport] = useState('inventory'); // 'inventory' | 'transactions'
  const printRef = useRef(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [itemsRes, txRes] = await Promise.all([
        authFetch('/items'),
        authFetch('/transactions')
      ]);
      const itemsData = await itemsRes.json();
      const txData = await txRes.json();
      setItems(Array.isArray(itemsData) ? itemsData : []);
      setTransactions(Array.isArray(txData) ? txData : []);
    } catch (err) {
      console.error('Reports fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // ---- Summary Stats ----
  const totalStockValue = items.reduce((s, i) => s + i.quantity * i.unit_cost, 0);
  const totalItems = items.length;
  const lowStockItems = items.filter(i => i.quantity <= i.min_stock_level && i.quantity > 0);
  const outOfStock = items.filter(i => i.quantity === 0);
  const totalPurchases = transactions.filter(t => t.type === 'PURCHASE').reduce((s, t) => s + t.total_price, 0);
  const totalSales = transactions.filter(t => t.type === 'SALE').reduce((s, t) => s + t.total_price, 0);

  const formatDate = formatDateTimeIST;
  const today = todayIST();

  // ---- CSV Export ----
  const exportCSV = () => {
    let csv = '';
    if (activeReport === 'inventory') {
      csv = 'Item Name,Category,Quantity,Unit Cost (Rs),Stock Value (Rs),Supplier,Description\n';
      items.forEach(i => {
        csv += `"${i.name}","${i.category}",${i.quantity},${i.unit_cost.toFixed(2)},${(i.quantity * i.unit_cost).toFixed(2)},"${i.supplier || ''}","${i.description || ''}"\n`;
      });
    } else {
      csv = 'Date,Item Name,Type,Quantity,Unit Price (Rs),Total (Rs),Supplier,Invoice Ref,Notes\n';
      transactions.forEach(t => {
        csv += `"${formatDate(t.date)}","${t.item_name}","${t.type}",${t.quantity},${t.unit_price.toFixed(2)},${t.total_price.toFixed(2)},"${t.supplier_name || ''}","${t.invoice_ref || ''}","${t.notes || ''}"\n`;
      });
    }

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const filename = activeReport === 'inventory'
      ? `Inventory_Report_${new Date().toISOString().slice(0, 10)}.csv`
      : `Transactions_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  // ---- Print ----
  const handlePrint = () => {
    const content = printRef.current;
    if (!content) return;

    const printWindow = window.open('', '_blank', 'width=900,height=700');
    printWindow.document.write(`
      <html>
        <head>
          <title>${activeReport === 'inventory' ? 'Inventory Report' : 'Transactions Report'}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; color: #111; font-size: 12px; }
            h1 { font-size: 18px; margin-bottom: 4px; }
            .subtitle { color: #666; font-size: 11px; margin-bottom: 16px; }
            .stats { display: flex; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
            .stat-box { border: 1px solid #ddd; border-radius: 8px; padding: 10px 16px; min-width: 120px; }
            .stat-box .val { font-size: 18px; font-weight: 700; }
            .stat-box .lbl { font-size: 10px; color: #666; }
            table { width: 100%; border-collapse: collapse; }
            th { background: #f3f4f6; padding: 8px 10px; text-align: left; border: 1px solid #ddd; font-size: 11px; }
            td { padding: 6px 10px; border: 1px solid #ddd; vertical-align: top; }
            tr:nth-child(even) { background: #fafafa; }
            .purchase { color: #16a34a; font-weight: 600; }
            .sale { color: #dc2626; font-weight: 600; }
            .adjust { color: #d97706; font-weight: 600; }
            .footer { margin-top: 20px; font-size: 10px; color: #999; border-top: 1px solid #eee; padding-top: 8px; }
          </style>
        </head>
        <body>
          ${content.innerHTML}
          <div class="footer">Printed on ${new Date().toLocaleString('en-IN')} &nbsp;|&nbsp; StockManager Pro &nbsp;|&nbsp; User: ${user?.username || ''}</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 500);
  };

  return (
    <div>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0 }}>Reports & Export / अहवाल व निर्यात</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            View, print, or export your stock and transaction data. / साठा व व्यवहारांचे अहवाल पाहा, प्रिंट करा किंवा एक्सपोर्ट करा.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
          <button className="btn btn-secondary" onClick={exportCSV} disabled={loading}>
            <Download size={15} />
            <span>Export CSV / Excel</span>
          </button>
          <button className="btn btn-primary" onClick={handlePrint} disabled={loading}>
            <Printer size={15} />
            <span>Print / प्रिंट करा</span>
          </button>
        </div>
      </div>

      {/* Report Type Tabs */}
      <div style={{ display: 'flex', gap: '0', marginBottom: '1.5rem', background: 'var(--bg-secondary)', borderRadius: '10px', padding: '4px', width: 'fit-content', border: '1px solid var(--border)' }}>
        {[
          { id: 'inventory', label: 'Inventory Report / साठा अहवाल', icon: Package },
          { id: 'transactions', label: 'Transactions / व्यवहार', icon: FileText }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeReport === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveReport(tab.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '0.5rem 1rem', borderRadius: '8px', border: 'none',
                background: isActive ? 'var(--primary)' : 'transparent',
                color: isActive ? 'white' : 'var(--text-secondary)',
                fontWeight: isActive ? '600' : '400',
                cursor: 'pointer', fontSize: '0.85rem', transition: 'all 0.2s'
              }}
            >
              <Icon size={15} /> {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="spinner"></div>
      ) : (
        <div ref={printRef}>
          {/* ===== INVENTORY REPORT ===== */}
          {activeReport === 'inventory' && (
            <div>
              <h1 style={{ fontSize: '1.3rem', marginBottom: '4px' }}>📦 Inventory Stock Report / साठा अहवाल</h1>
              <div className="subtitle" style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '1.25rem' }}>
                As on: {today} &nbsp;|&nbsp; Total items: {totalItems}
              </div>

              {/* Summary Stats */}
              <div className="stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                {[
                  { label: 'Total Items / एकूण वस्तू', val: totalItems, icon: Package, color: 'var(--primary)' },
                  { label: 'Total Stock Value / एकूण साठा मूल्य', val: `₹${totalStockValue.toFixed(0)}`, icon: BarChart2, color: 'var(--success)' },
                  { label: 'Low Stock / कमी साठा', val: lowStockItems.length, icon: AlertTriangle, color: 'var(--warning)' },
                  { label: 'Out of Stock / साठा संपला', val: outOfStock.length, icon: TrendingDown, color: 'var(--danger)' },
                ].map((s, i) => {
                  const Icon = s.icon;
                  return (
                    <div key={i} className="stat-box" style={{
                      background: 'var(--bg-primary)', border: '1px solid var(--border)',
                      borderRadius: '10px', padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem'
                    }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: s.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Icon size={18} color={s.color} />
                      </div>
                      <div>
                        <div className="val" style={{ fontSize: '1.3rem', fontWeight: '700', color: s.color }}>{s.val}</div>
                        <div className="lbl" style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{s.label}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Inventory Table */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-secondary)' }}>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'left', border: '1px solid var(--border)' }}>#</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'left', border: '1px solid var(--border)' }}>Item Name / वस्तूचे नाव</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'left', border: '1px solid var(--border)' }}>Category / वर्ग</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'right', border: '1px solid var(--border)' }}>Qty / साठा</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'right', border: '1px solid var(--border)' }}>Cost/Unit (₹) / खरेदी दर</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'right', border: '1px solid var(--border)' }}>Stock Value (₹) / साठा मूल्य</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'left', border: '1px solid var(--border)' }}>Supplier / पुरवठादार</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'center', border: '1px solid var(--border)' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, idx) => {
                      const isOut = item.quantity === 0;
                      const isLow = item.quantity <= item.min_stock_level && !isOut;
                      return (
                        <tr key={item.id} style={{ background: idx % 2 === 0 ? 'transparent' : 'var(--bg-secondary)' }}>
                          <td style={{ padding: '0.6rem 0.75rem', border: '1px solid var(--border)', color: 'var(--text-muted)' }}>{idx + 1}</td>
                          <td style={{ padding: '0.6rem 0.75rem', border: '1px solid var(--border)', fontWeight: '600' }}>{item.name}</td>
                          <td style={{ padding: '0.6rem 0.75rem', border: '1px solid var(--border)' }}><span className="badge badge-info">{item.category}</span></td>
                          <td style={{ padding: '0.6rem 0.75rem', border: '1px solid var(--border)', textAlign: 'right', fontWeight: '700', color: isOut ? 'var(--danger)' : isLow ? 'var(--warning)' : 'inherit' }}>{item.quantity}</td>
                          <td style={{ padding: '0.6rem 0.75rem', border: '1px solid var(--border)', textAlign: 'right' }}>₹{item.unit_cost.toFixed(2)}</td>
                          <td style={{ padding: '0.6rem 0.75rem', border: '1px solid var(--border)', textAlign: 'right', fontWeight: '700' }}>₹{(item.quantity * item.unit_cost).toFixed(2)}</td>
                          <td style={{ padding: '0.6rem 0.75rem', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{item.supplier || '—'}</td>
                          <td style={{ padding: '0.6rem 0.75rem', border: '1px solid var(--border)', textAlign: 'center' }}>
                            {isOut
                              ? <span style={{ background: 'var(--danger)', color: 'white', borderRadius: '999px', padding: '2px 8px', fontSize: '0.7rem', fontWeight: '600' }}>Out of Stock</span>
                              : isLow
                              ? <span style={{ background: 'var(--warning)', color: 'white', borderRadius: '999px', padding: '2px 8px', fontSize: '0.7rem', fontWeight: '600' }}>Low Stock</span>
                              : <span style={{ background: 'var(--success)', color: 'white', borderRadius: '999px', padding: '2px 8px', fontSize: '0.7rem', fontWeight: '600' }}>In Stock</span>
                            }
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: 'var(--bg-secondary)', fontWeight: '700' }}>
                      <td colSpan={5} style={{ padding: '0.7rem 0.75rem', border: '1px solid var(--border)', textAlign: 'right' }}>
                        Total Stock Value / एकूण साठा मूल्य:
                      </td>
                      <td style={{ padding: '0.7rem 0.75rem', border: '1px solid var(--border)', textAlign: 'right', color: 'var(--success)', fontSize: '1rem' }}>
                        ₹{totalStockValue.toFixed(2)}
                      </td>
                      <td colSpan={2} style={{ border: '1px solid var(--border)' }}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* ===== TRANSACTIONS REPORT ===== */}
          {activeReport === 'transactions' && (
            <div>
              <h1 style={{ fontSize: '1.3rem', marginBottom: '4px' }}>📋 Transaction Ledger Report / व्यवहार नोंदवही</h1>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '1.25rem' }}>
                As on: {today} &nbsp;|&nbsp; Total transactions: {transactions.length}
              </div>

              {/* Summary Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                {[
                  { label: 'Total Purchases / एकूण खरेदी', val: `₹${totalPurchases.toFixed(0)}`, icon: TrendingUp, color: 'var(--success)' },
                  { label: 'Total Sales / एकूण विक्री', val: `₹${totalSales.toFixed(0)}`, icon: TrendingDown, color: 'var(--danger)' },
                  { label: 'Transactions / एकूण व्यवहार', val: transactions.length, icon: FileText, color: 'var(--primary)' },
                ].map((s, i) => {
                  const Icon = s.icon;
                  return (
                    <div key={i} style={{
                      background: 'var(--bg-primary)', border: '1px solid var(--border)',
                      borderRadius: '10px', padding: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem'
                    }}>
                      <div style={{ width: '36px', height: '36px', borderRadius: '8px', background: s.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <Icon size={18} color={s.color} />
                      </div>
                      <div>
                        <div style={{ fontSize: '1.3rem', fontWeight: '700', color: s.color }}>{s.val}</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{s.label}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Transactions Table */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-secondary)' }}>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'left', border: '1px solid var(--border)', whiteSpace: 'nowrap' }}>Date / दिनांक</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'left', border: '1px solid var(--border)' }}>Item / वस्तू</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'center', border: '1px solid var(--border)' }}>Type / प्रकार</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'right', border: '1px solid var(--border)' }}>Qty</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'right', border: '1px solid var(--border)' }}>Unit Price (₹)</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'right', border: '1px solid var(--border)' }}>Total (₹)</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'left', border: '1px solid var(--border)' }}>Supplier / पुरवठादार</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'left', border: '1px solid var(--border)' }}>Invoice Ref / बिल</th>
                      <th style={{ padding: '0.7rem 0.75rem', textAlign: 'left', border: '1px solid var(--border)' }}>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions.map((tx, idx) => {
                      const isPurchase = tx.type === 'PURCHASE';
                      const isSale = tx.type === 'SALE';
                      const color = isPurchase ? 'var(--success)' : isSale ? 'var(--danger)' : 'var(--warning)';
                      const sign = isPurchase ? '+' : isSale ? '−' : '±';
                      const typeClass = isPurchase ? 'purchase' : isSale ? 'sale' : 'adjust';
                      return (
                        <tr key={tx.id} style={{ background: idx % 2 === 0 ? 'transparent' : 'var(--bg-secondary)' }}>
                          <td style={{ padding: '0.55rem 0.75rem', border: '1px solid var(--border)', whiteSpace: 'nowrap' }}>{formatDate(tx.date)}</td>
                          <td style={{ padding: '0.55rem 0.75rem', border: '1px solid var(--border)', fontWeight: '600' }}>{tx.item_name}</td>
                          <td style={{ padding: '0.55rem 0.75rem', border: '1px solid var(--border)', textAlign: 'center' }}>
                            <span className={typeClass} style={{ color, fontWeight: '600', fontSize: '0.78rem' }}>
                              {sign} {tx.type}
                            </span>
                          </td>
                          <td style={{ padding: '0.55rem 0.75rem', border: '1px solid var(--border)', textAlign: 'right', fontWeight: '700', color }}>{sign}{tx.quantity}</td>
                          <td style={{ padding: '0.55rem 0.75rem', border: '1px solid var(--border)', textAlign: 'right' }}>₹{tx.unit_price.toFixed(2)}</td>
                          <td style={{ padding: '0.55rem 0.75rem', border: '1px solid var(--border)', textAlign: 'right', fontWeight: '700' }}>₹{tx.total_price.toFixed(2)}</td>
                          <td style={{ padding: '0.55rem 0.75rem', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{tx.supplier_name || '—'}</td>
                          <td style={{ padding: '0.55rem 0.75rem', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{tx.invoice_ref || '—'}</td>
                          <td style={{ padding: '0.55rem 0.75rem', border: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '0.78rem' }}>{tx.notes || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: 'var(--bg-secondary)', fontWeight: '700' }}>
                      <td colSpan={5} style={{ padding: '0.7rem 0.75rem', border: '1px solid var(--border)', textAlign: 'right' }}>Totals:</td>
                      <td style={{ padding: '0.7rem 0.75rem', border: '1px solid var(--border)', textAlign: 'right' }}>
                        <div style={{ color: 'var(--success)', fontSize: '0.78rem' }}>Purchases: ₹{totalPurchases.toFixed(2)}</div>
                        <div style={{ color: 'var(--danger)', fontSize: '0.78rem' }}>Sales: ₹{totalSales.toFixed(2)}</div>
                      </td>
                      <td colSpan={3} style={{ border: '1px solid var(--border)' }}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Reports;
