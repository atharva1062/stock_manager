import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  TrendingUp, DollarSign, Archive, AlertTriangle, 
  PlusCircle, RefreshCw, ShoppingCart, ArrowDownCircle, ArrowUpCircle 
} from 'lucide-react';
import '../styles/dashboard.css';

const Dashboard = ({ setActiveTab, triggerQuickPurchase }) => {
  const { authFetch } = useAuth();
  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTooltip, setActiveTooltip] = useState(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const itemsRes = await authFetch('/items');
      const itemsData = await itemsRes.json();
      setItems(itemsData);

      const transRes = await authFetch('/transactions');
      const transData = await transRes.json();
      setTransactions(transData);

      const catRes = await authFetch('/categories');
      const catData = await catRes.json();
      setCategories(catData);
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (loading) {
    return <div className="spinner"></div>;
  }

  // Calculations
  const totalItemsCount = items.length;
  const totalStockQuantity = items.reduce((acc, item) => acc + item.quantity, 0);
  const totalCostValue = items.reduce((acc, item) => acc + (item.quantity * item.unit_cost), 0);
  const totalRetailValue = items.reduce((acc, item) => acc + (item.quantity * item.selling_price), 0);
  const potentialProfit = totalRetailValue - totalCostValue;

  const lowStockItems = items.filter(item => item.quantity <= item.min_stock_level);
  const lowStockCount = lowStockItems.length;

  const recentTransactions = transactions.slice(0, 5);

  // Group by category for SVG chart
  const categoryValues = items.reduce((acc, item) => {
    const cat = item.category || 'Uncategorized';
    acc[cat] = (acc[cat] || 0) + (item.quantity * item.unit_cost);
    return acc;
  }, {});

  const chartData = Object.entries(categoryValues).map(([name, value]) => ({
    name,
    value: parseFloat(value.toFixed(2))
  }));

  const maxChartValue = Math.max(...chartData.map(d => d.value), 100);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ marginBottom: '0.25rem' }}>Dashboard Overview / डॅशबोर्ड विहंगावलोकन</h1>
          <p>Real-time analytics and stock statuses / रिअल-टाइम विश्लेषण आणि साठा स्थिती</p>
        </div>
        <button className="btn btn-secondary" onClick={fetchData} title="Refresh Dashboard">
          <RefreshCw size={16} />
          <span>Refresh / रिफ्रेश</span>
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="dashboard-grid">
        <div className="card kpi-card">
          <div className="kpi-icon">
            <Archive size={24} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Unique Products / एकूण वस्तू</span>
            <span className="kpi-value">{totalItemsCount}</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon success">
            <DollarSign size={24} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Total Inventory Cost / एकूण खरेदी मूल्य</span>
            <span className="kpi-value">₹{totalCostValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon success" style={{ backgroundColor: 'rgba(16, 185, 129, 0.15)' }}>
            <TrendingUp size={24} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Potential Revenue / संभाव्य विक्री</span>
            <span className="kpi-value">₹{totalRetailValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-icon warning">
            <AlertTriangle size={24} />
          </div>
          <div className="kpi-info">
            <span className="kpi-label">Low Stock Alerts / कमी साठा चेतावणी</span>
            <span className="kpi-value" style={{ color: lowStockCount > 0 ? 'var(--warning)' : 'inherit' }}>{lowStockCount}</span>
          </div>
        </div>
      </div>

      <div className="dashboard-details">
        {/* SVG Chart Card */}
        <div className="card chart-container">
          <div className="chart-header">
            <div>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Stock Value by Category / वर्गानुसार साठ्याचे मूल्य</h2>
              <p style={{ fontSize: '0.8rem' }}>Total cost value (₹) grouped by product category / वर्गानुसार एकूण साठा मूल्य (₹)</p>
            </div>
            <div className="chart-legend">
              <div className="legend-item">
                <span className="legend-color" style={{ backgroundColor: 'var(--primary)' }}></span>
                <span>Stock Value / साठा मूल्य</span>
              </div>
            </div>
          </div>

          <div className="chart-body">
            {chartData.length === 0 ? (
              <div className="empty-alert">No stock data available to display charts. / चार्ट दाखवण्यासाठी साठा डेटा उपलब्ध नाही.</div>
            ) : (
              <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                <svg className="chart-svg" viewBox="0 0 500 240" preserveAspectRatio="none">
                  {/* Grid Lines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
                    const y = 20 + ratio * 160;
                    const val = maxChartValue * (1 - ratio);
                    return (
                      <g key={index}>
                        <line x1="50" y1={y} x2="480" y2={y} className="chart-grid-line" />
                        <text x="45" y={y + 4} textAnchor="end" className="chart-axis-text">
                          ₹{Math.round(val)}
                        </text>
                      </g>
                    );
                  })}

                  {/* Bars */}
                  {chartData.map((d, index) => {
                    const barWidth = Math.min(30, 240 / chartData.length);
                    const gap = (400 / chartData.length) - barWidth;
                    const x = 70 + index * (barWidth + gap);
                    const barHeight = (d.value / maxChartValue) * 160;
                    const y = 180 - barHeight;

                    return (
                      <g key={d.name}>
                        <rect
                          x={x}
                          y={y}
                          width={barWidth}
                          height={barHeight}
                          className="chart-bar"
                          fill="var(--primary)"
                          onMouseEnter={(e) => {
                            const rect = e.target.getBoundingClientRect();
                            const containerRect = e.target.ownerSVGElement.parentNode.getBoundingClientRect();
                            setActiveTooltip({
                              name: d.name,
                              value: d.value,
                              x: rect.left - containerRect.left + (barWidth / 2),
                              y: rect.top - containerRect.top - 45
                            });
                          }}
                          onMouseLeave={() => setActiveTooltip(null)}
                        />
                        <text
                          x={x + barWidth / 2}
                          y="198"
                          textAnchor="middle"
                          className="chart-axis-text"
                          transform={`rotate(-15, ${x + barWidth / 2}, 198)`}
                        >
                          {d.name.length > 10 ? `${d.name.substring(0, 8)}...` : d.name}
                        </text>
                      </g>
                    );
                  })}
                  
                  {/* Bottom line */}
                  <line x1="50" y1="180" x2="480" y2="180" className="chart-axis-line" />
                </svg>

                {/* Tooltip */}
                <div 
                  className={`chart-tooltip ${activeTooltip ? 'active' : ''}`}
                  style={{
                    left: `${activeTooltip?.x}px`,
                    top: `${activeTooltip?.y}px`,
                    transform: `translate(-50%, 0) ${activeTooltip ? 'scale(1)' : 'scale(0.95)'}`
                  }}
                >
                  <strong style={{ color: '#fff' }}>{activeTooltip?.name}</strong>
                  <span style={{ color: 'var(--success)' }}>
                    Total Value / एकूण मूल्य: ₹{activeTooltip?.value.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Low Stock Warnings */}
        <div className="card low-stock-panel">
          <h2 style={{ fontSize: '1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertTriangle size={18} style={{ color: 'var(--danger)' }} />
            <span>Low Stock Alerts / कमी साठा चेतावणी</span>
          </h2>
          <p style={{ fontSize: '0.8rem' }}>Items running close to or below minimum limits / किमान मर्यादेपेक्षा कमी साठा असलेल्या वस्तू</p>

          <div className="low-stock-list">
            {lowStockItems.length === 0 ? (
              <div className="empty-alert" style={{ padding: '2rem 1rem' }}>
                <Archive size={28} style={{ color: 'var(--success)' }} />
                <span style={{ fontSize: '0.875rem' }}>All stock levels healthy. / सर्व साठा पातळी योग्य आहे.</span>
              </div>
            ) : (
              lowStockItems.map(item => (
                <div key={item.id} className="low-stock-item">
                  <div className="low-stock-info">
                    <span className="low-stock-name">{item.name}</span>
                    <span className="low-stock-qty">
                      Qty / साठा: {item.quantity} / Min / किमान: {item.min_stock_level}
                    </span>
                  </div>
                  <div className="low-stock-action">
                    <button onClick={() => triggerQuickPurchase(item)}>
                      Restock / खरेदी
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Ledger */}
      <div className="card recent-transactions-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 600 }}>Recent Activity Log / अलीकडील व्यवहार नोंद</h2>
            <p style={{ fontSize: '0.8rem' }}>Latest stock additions and deductions / अलीकडील साठा खरेदी-विक्री नोंदी</p>
          </div>
          <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => setActiveTab('transactions')}>
            View Full Ledger / पूर्ण नोंदवही पहा
          </button>
        </div>

        <div className="table-container">
          {recentTransactions.length === 0 ? (
            <div className="empty-alert" style={{ padding: '3rem 1rem' }}>
              No transactions recorded yet. Record a sale or purchase to see history. / अद्याप कोणत्याही व्यवहाराची नोंद नाही.
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Product / वस्तू</th>
                  <th>Activity / प्रकार</th>
                  <th>Quantity / संख्या</th>
                  <th>Rate / दर</th>
                  <th>Total Amount / एकूण रक्कम</th>
                  <th>Date / दिनांक</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((tx) => {
                  const isPurchase = tx.type === 'PURCHASE';
                  const isSale = tx.type === 'SALE';
                  let typeBadge = 'badge-info';
                  let txIcon = <RefreshCw size={14} />;

                  if (isPurchase) {
                    typeBadge = 'badge-success';
                    txIcon = <ArrowDownCircle size={14} style={{ marginRight: '4px' }} />;
                  } else if (isSale) {
                    typeBadge = 'badge-danger';
                    txIcon = <ArrowUpCircle size={14} style={{ marginRight: '4px' }} />;
                  }

                  return (
                    <tr key={tx.id}>
                      <td style={{ fontWeight: '600' }}>{tx.item_name}</td>
                      <td>
                        <span className={`badge ${typeBadge}`} style={{ display: 'inline-flex', alignItems: 'center' }}>
                          {txIcon}
                          {tx.type === 'PURCHASE' ? 'खरेदी (IN)' : tx.type === 'SALE' ? 'विक्री (OUT)' : 'समायोजन'}
                        </span>
                      </td>
                      <td>{tx.quantity} नग</td>
                      <td>₹{tx.unit_price.toFixed(2)}</td>
                      <td style={{ fontWeight: '600', color: isSale ? 'var(--success)' : 'inherit' }}>
                        ₹{tx.total_price.toFixed(2)}
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>
                        {new Date(tx.date).toLocaleDateString()} {new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
