import React, { useState, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Inventory from './components/Inventory';
import Transactions from './components/Transactions';
import Categories from './components/Categories';
import Reports from './components/Reports';
import StockList from './components/StockList';
import Login from './components/Login';
import SharePage from './components/SharePage';
import './styles/global.css';

const MainAppContent = () => {
  const { token, loading } = useAuth();

  // Navigation history stack for Back button
  const [tabHistory, setTabHistory] = useState(['dashboard']);
  const [quickActionItem, setQuickActionItem] = useState(null);
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState('');

  // Current active tab is always the last item in history
  const activeTab = tabHistory[tabHistory.length - 1];

  // Navigate to a new tab (push to history)
  const setActiveTab = useCallback((tab) => {
    setTabHistory(prev => {
      // Don't push the same tab twice in a row
      if (prev[prev.length - 1] === tab) return prev;
      // Keep history max 10 deep
      const next = [...prev, tab].slice(-10);
      return next;
    });
  }, []);

  // Go back to previous tab
  const goBack = useCallback(() => {
    setTabHistory(prev => {
      if (prev.length <= 1) return prev;
      return prev.slice(0, -1);
    });
  }, []);

  const canGoBack = tabHistory.length > 1;

  const triggerQuickPurchase = (item) => {
    setQuickActionItem(item);
    setActiveTab('inventory');
  };

  const clearQuickAction = () => {
    setQuickActionItem(null);
  };

  // Navigate to inventory filtered by a category (from Categories page)
  const navigateToCategory = (categoryName) => {
    setInventoryCategoryFilter(categoryName);
    setActiveTab('inventory');
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', width: '100vw' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  if (!token) {
    return <Login />;
  }

  return (
    <div className="app-container">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} canGoBack={canGoBack} goBack={goBack} />
      <main className="main-content">
        {activeTab === 'dashboard' && (
          <Dashboard setActiveTab={setActiveTab} triggerQuickPurchase={triggerQuickPurchase} />
        )}
        {activeTab === 'stocklist' && <StockList />}
        {activeTab === 'inventory' && (
          <Inventory
            quickActionItem={quickActionItem}
            clearQuickAction={clearQuickAction}
            initialCategoryFilter={inventoryCategoryFilter}
            onCategoryFilterConsumed={() => setInventoryCategoryFilter('')}
          />
        )}
        {activeTab === 'transactions' && <Transactions />}
        {activeTab === 'categories' && <Categories onCategoryClick={navigateToCategory} />}
        {activeTab === 'reports' && <Reports />}
        {activeTab === 'share' && <SharePage />}
      </main>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <MainAppContent />
    </AuthProvider>
  );
}

export default App;
