import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Wallet, 
  ArrowUpDown, 
  Layers, 
  Plus, 
  Trash2, 
  ArrowUpRight, 
  ArrowDownRight, 
  TrendingUp, 
  DollarSign, 
  Briefcase, 
  Activity, 
  ShoppingBag, 
  Smile, 
  AlertCircle,
  HelpCircle,
  X,
  CreditCard,
  GraduationCap,
  Zap,
  Home,
  Wifi,
  Utensils,
  Car,
  HeartPulse,
  Coffee,
  Compass,
  Tv,
  Gamepad2,
  PiggyBank,
  Heart,
  Award,
  ShieldAlert
} from 'lucide-react';

import { api } from './api';
import GlassPanel from './components/GlassPanel';
import WalletCard, { formatIDR } from './components/WalletCard';
import BudgetAlert from './components/BudgetAlert';

// Map icon string to Lucide icon components
const IconMap = {
  CreditCard, GraduationCap, Zap, Home, Wifi, ShieldAlert,
  Utensils, Car, HeartPulse, Coffee, Compass, Tv, Gamepad2,
  TrendingUp, PiggyBank, Heart, Briefcase, Award, Layers, Activity, ShoppingBag, Smile, DollarSign
};

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [dashboardData, setDashboardData] = useState({
    totalBalance: 0,
    monthlyIncome: 0,
    monthlyExpense: 0,
    allocation: [],
    budgets: []
  });
  const [wallets, setWallets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal States
  const [showTxModal, setShowTxModal] = useState(false);
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [showBudgetModal, setShowBudgetModal] = useState(false);

  // Form Field States
  const [txForm, setTxForm] = useState({
    wallet_id: '',
    category_id: '',
    amount: '',
    type: 'expense',
    date: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const [walletForm, setWalletForm] = useState({
    id: null, // set if editing
    name: '',
    balance: '',
    color: '#4F46E5'
  });

  const [budgetForm, setBudgetForm] = useState({
    category_id: '',
    limit_amount: ''
  });

  // Filter States for Transactions tab
  const [filterWallet, setFilterWallet] = useState('');
  const [filterCategory, setFilterCategory] = useState('');

  // Initial Fetch Data
  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [dash, w, cat, txs] = await Promise.all([
        api.getDashboard(),
        api.getWallets(),
        api.getCategories(),
        api.getTransactions()
      ]);

      setDashboardData(dash);
      setWallets(w);
      setCategories(cat);
      setTransactions(txs);
      
      // Set default form values
      if (w.length > 0) {
        setTxForm(prev => ({ ...prev, wallet_id: w[0].id }));
      }
      
      const expenseCats = cat.filter(c => c.type === 'expense' && c.parent_id !== null);
      if (expenseCats.length > 0) {
        setTxForm(prev => ({ ...prev, category_id: expenseCats[0].id }));
        setBudgetForm(prev => ({ ...prev, category_id: expenseCats[0].id }));
      } else if (cat.length > 0) {
        setTxForm(prev => ({ ...prev, category_id: cat[0].id }));
        setBudgetForm(prev => ({ ...prev, category_id: cat[0].id }));
      }
    } catch (err) {
      console.error(err);
      setError('Gagal memuat data dari server. Pastikan backend menyala.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Handle transaction type change inside form (adjust categories dropdown)
  const handleTxTypeChange = (type) => {
    const defaultCat = categories.find(c => c.type === type && c.parent_id !== null) || categories.find(c => c.type === type);
    setTxForm(prev => ({
      ...prev,
      type,
      category_id: defaultCat ? defaultCat.id : ''
    }));
  };

  // Submit Handlers
  const handleTxSubmit = async (e) => {
    e.preventDefault();
    if (!txForm.wallet_id || !txForm.category_id || !txForm.amount || !txForm.date) {
      alert('Harap isi semua kolom wajib.');
      return;
    }
    try {
      await api.createTransaction(txForm);
      setShowTxModal(false);
      // Reset form
      setTxForm(prev => ({
        ...prev,
        amount: '',
        notes: ''
      }));
      fetchData(); // Reload all statistics
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleWalletSubmit = async (e) => {
    e.preventDefault();
    if (!walletForm.name) {
      alert('Nama dompet wajib diisi.');
      return;
    }
    try {
      if (walletForm.id) {
        // Edit Mode
        await api.updateWallet(walletForm.id, {
          name: walletForm.name,
          balance: walletForm.balance ? parseFloat(walletForm.balance) : undefined,
          color: walletForm.color
        });
      } else {
        // Add Mode
        await api.createWallet({
          name: walletForm.name,
          balance: walletForm.balance ? parseFloat(walletForm.balance) : 0,
          color: walletForm.color
        });
      }
      setShowWalletModal(false);
      setWalletForm({ id: null, name: '', balance: '', color: '#4F46E5' });
      fetchData();
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleBudgetSubmit = async (e) => {
    e.preventDefault();
    if (!budgetForm.category_id || budgetForm.limit_amount === '') {
      alert('Kategori dan limit anggaran wajib diisi.');
      return;
    }
    try {
      await api.saveBudget({
        category_id: parseInt(budgetForm.category_id),
        limit_amount: parseFloat(budgetForm.limit_amount)
      });
      setShowBudgetModal(false);
      setBudgetForm(prev => ({ ...prev, limit_amount: '' }));
      fetchData();
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  // Delete Actions
  const handleTxDelete = async (id) => {
    if (confirm('Apakah Anda yakin ingin menghapus transaksi ini? Saldo dompet akan dikembalikan.')) {
      try {
        await api.deleteTransaction(id);
        fetchData();
      } catch (err) {
        alert(`Error: ${err.message}`);
      }
    }
  };

  const handleWalletDelete = async (id) => {
    if (confirm('Apakah Anda yakin ingin menghapus dompet ini? Semua data transaksi terkait mungkin akan terpengaruh.')) {
      try {
        await api.deleteWallet(id);
        fetchData();
      } catch (err) {
        alert(`Error: ${err.message}`);
      }
    }
  };

  const handleWalletEditClick = (wallet) => {
    setWalletForm({
      id: wallet.id,
      name: wallet.name,
      balance: wallet.balance,
      color: wallet.color
    });
    setShowWalletModal(true);
  };

  // Helpers
  const renderCategoryIcon = (iconName, color) => {
    const Component = IconMap[iconName] || HelpCircle;
    return <Component size={18} style={{ color }} />;
  };

  // Filtered transactions for Transactions Tab
  const filteredTxs = transactions.filter(t => {
    const matchWallet = filterWallet ? t.wallet_id === parseInt(filterWallet) : true;
    const matchCategory = filterCategory ? (t.category_id === parseInt(filterCategory) || t.parent_id === parseInt(filterCategory)) : true;
    return matchWallet && matchCategory;
  });

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <nav className="sidebar">
        <div className="sidebar-logo">
          <ArrowUpDown className="sidebar-logo-icon" size={24} />
          <span>FamiCash</span>
        </div>

        <ul className="sidebar-menu">
          <li 
            className={`menu-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </li>
          <li 
            className={`menu-item ${activeTab === 'transactions' ? 'active' : ''}`}
            onClick={() => setActiveTab('transactions')}
          >
            <ArrowUpDown size={18} />
            <span>Arus Kas Jurnal</span>
          </li>
          <li 
            className={`menu-item ${activeTab === 'categories' ? 'active' : ''}`}
            onClick={() => setActiveTab('categories')}
          >
            <Layers size={18} />
            <span>Pos Anggaran</span>
          </li>
        </ul>

        <div className="sidebar-footer">
          <div className="user-avatar">AB</div>
          <div className="user-info">
            <span className="user-name">Albirru</span>
            <span className="user-role">Administrator</span>
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <main className="main-content">
        {error && (
          <div style={{
            background: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            padding: '1rem',
            borderRadius: '12px',
            color: '#F87171',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem'
          }}>
            <AlertCircle size={20} />
            <span>{error}</span>
            <button className="btn-primary" style={{ marginLeft: 'auto', padding: '0.25rem 0.75rem', fontSize: '0.8rem' }} onClick={fetchData}>Hubungkan Kembali</button>
          </div>
        )}

        {loading ? (
          <div className="empty-state" style={{ height: '70vh' }}>
            <div style={{
              width: '40px',
              height: '40px',
              border: '3px solid rgba(255,255,255,0.1)',
              borderTopColor: 'hsl(var(--color-primary))',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            <p>Memuat data arus kas...</p>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        ) : (
          <>
            {/* ==============================================
                1. TAB: DASHBOARD
                ============================================== */}
            {activeTab === 'dashboard' && (
              <div className="fade-in">
                <header className="page-header">
                  <div className="page-title-group">
                    <h1>Ringkasan Finansial</h1>
                    <p>Pemantauan alokasi dana dan batas budget real-time.</p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <button className="btn-secondary" onClick={() => { setWalletForm({ id: null, name: '', balance: '', color: '#4F46E5' }); setShowWalletModal(true); }}>
                      <Plus size={16} /> Dompet Baru
                    </button>
                    <button className="btn-primary" onClick={() => setShowTxModal(true)}>
                      <Plus size={16} /> Catat Transaksi
                    </button>
                  </div>
                </header>

                {/* Dashboard Metrics */}
                <div className="summary-grid">
                  <GlassPanel>
                    <div className="metric-card">
                      <div className="metric-icon-container">
                        <Wallet size={24} />
                      </div>
                      <div className="metric-data">
                        <span className="metric-label">Total Saldo Aktif</span>
                        <span className="metric-value">{formatIDR(dashboardData.totalBalance)}</span>
                      </div>
                    </div>
                  </GlassPanel>

                  <GlassPanel>
                    <div className="metric-card">
                      <div className="metric-icon-container income">
                        <ArrowUpRight size={24} />
                      </div>
                      <div className="metric-data">
                        <span className="metric-label">Pemasukan Bulan Ini</span>
                        <span className="metric-value" style={{ color: 'hsl(var(--color-success))' }}>
                          +{formatIDR(dashboardData.monthlyIncome)}
                        </span>
                      </div>
                    </div>
                  </GlassPanel>

                  <GlassPanel>
                    <div className="metric-card">
                      <div className="metric-icon-container expense">
                        <ArrowDownRight size={24} />
                      </div>
                      <div className="metric-data">
                        <span className="metric-label">Pengeluaran Bulan Ini</span>
                        <span className="metric-value">
                          -{formatIDR(dashboardData.monthlyExpense)}
                        </span>
                      </div>
                    </div>
                  </GlassPanel>
                </div>

                {/* Multi-Wallet List */}
                <div style={{ marginBottom: '2.5rem' }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Wallet size={20} style={{ color: 'hsl(var(--color-accent))' }} />
                    Dompet & Rekening Aktif
                  </h2>
                  <div className="wallets-container">
                    {wallets.map(w => (
                      <WalletCard 
                        key={w.id} 
                        wallet={w} 
                        onEdit={handleWalletEditClick}
                        onDelete={handleWalletDelete}
                      />
                    ))}
                    {wallets.length === 0 && (
                      <div className="empty-state" style={{ gridColumn: '1 / -1', padding: '2rem' }}>
                        <p>Belum ada dompet terdaftar.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Split Dashboard Content */}
                <div className="dashboard-grid">
                  {/* Left Column: Recent Transactions */}
                  <GlassPanel title="Aktivitas Keuangan Terakhir" actions={
                    <button className="btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => setActiveTab('transactions')}>
                      Lihat Semua
                    </button>
                  }>
                    <div className="tx-list">
                      {transactions.slice(0, 10).map(t => (
                        <div key={t.id} className="tx-item">
                          <div className="tx-icon-container" style={{ backgroundColor: t.category_color || '#4B5563' }}>
                            {renderCategoryIcon(t.category_icon, '#fff')}
                          </div>
                          <div className="tx-details">
                            <span className="tx-cat-name">{t.category_name}</span>
                            <div className="tx-meta">
                              <span>{t.wallet_name}</span>
                              <span>•</span>
                              <span>{t.date}</span>
                              {t.notes && (
                                <>
                                  <span>•</span>
                                  <span className="tx-notes">"{t.notes}"</span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className={`tx-amount ${t.type}`}>
                            {t.type === 'income' ? '+' : '-'}{formatIDR(t.amount)}
                          </div>
                          <button className="tx-delete-btn" onClick={() => handleTxDelete(t.id)}>
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))}
                      {transactions.length === 0 && (
                        <div className="empty-state">
                          <p>Belum ada catatan transaksi.</p>
                        </div>
                      )}
                    </div>
                  </GlassPanel>

                  {/* Right Column: Budget Monitoring */}
                  <GlassPanel title="Monitor Anggaran Bulanan" actions={
                    <button className="btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }} onClick={() => { 
                      if (categories.length > 0) {
                        const defaultCat = categories.find(c => c.type === 'expense' && c.parent_id !== null) || categories[0];
                        setBudgetForm({ category_id: defaultCat.id, limit_amount: '' });
                      }
                      setShowBudgetModal(true); 
                    }}>
                      Atur Limit
                    </button>
                  }>
                    <div className="budget-widget-list">
                      {dashboardData.budgets.map(b => (
                        <BudgetAlert key={b.budget_id} budget={b} />
                      ))}
                      {dashboardData.budgets.length === 0 && (
                        <div className="empty-state" style={{ padding: '1.5rem 0' }}>
                          <p>Belum ada batas anggaran bulanan yang ditentukan.</p>
                        </div>
                      )}
                    </div>
                  </GlassPanel>
                </div>
              </div>
            )}

            {/* ==============================================
                2. TAB: ALL TRANSACTIONS
                ============================================== */}
            {activeTab === 'transactions' && (
              <div className="fade-in">
                <header className="page-header">
                  <div className="page-title-group">
                    <h1>Jurnal Transaksi Lengkap</h1>
                    <p>Kelola dan filter catatan arus kas keluarga secara detail.</p>
                  </div>
                  <button className="btn-primary" onClick={() => setShowTxModal(true)}>
                    <Plus size={16} /> Catat Transaksi
                  </button>
                </header>

                <GlassPanel title="Filter & Cari">
                  <div className="form-row" style={{ gridTemplateColumns: '1fr 1fr auto' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Berdasarkan Dompet</label>
                      <select 
                        className="form-control" 
                        value={filterWallet} 
                        onChange={(e) => setFilterWallet(e.target.value)}
                      >
                        <option value="">Semua Dompet</option>
                        {wallets.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label>Berdasarkan Pos Kategori</label>
                      <select 
                        className="form-control" 
                        value={filterCategory} 
                        onChange={(e) => setFilterCategory(e.target.value)}
                      >
                        <option value="">Semua Kategori</option>
                        {categories.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.parent_id ? `— ${c.name}` : c.name} ({c.type === 'income' ? 'Masuk' : 'Keluar'})
                          </option>
                        ))}
                      </select>
                    </div>
                    <button 
                      className="btn-secondary" 
                      style={{ alignSelf: 'flex-end', height: '40px' }}
                      onClick={() => { setFilterWallet(''); setFilterCategory(''); }}
                    >
                      Reset Filter
                    </button>
                  </div>
                </GlassPanel>

                <GlassPanel title={`Daftar Transaksi (${filteredTxs.length} item)`}>
                  <div className="tx-list" style={{ maxHeight: '600px' }}>
                    {filteredTxs.map(t => (
                      <div key={t.id} className="tx-item">
                        <div className="tx-icon-container" style={{ backgroundColor: t.category_color || '#4B5563' }}>
                          {renderCategoryIcon(t.category_icon, '#fff')}
                        </div>
                        <div className="tx-details">
                          <span className="tx-cat-name">{t.category_name}</span>
                          <div className="tx-meta">
                            <span style={{ fontWeight: 600, color: 'hsl(var(--text-secondary))' }}>
                              {t.parent_category_name || 'Kategori Utama'}
                            </span>
                            <span>•</span>
                            <span>{t.wallet_name}</span>
                            <span>•</span>
                            <span>{t.date}</span>
                            {t.notes && (
                              <>
                                <span>•</span>
                                <span className="tx-notes">"{t.notes}"</span>
                              </>
                            )}
                          </div>
                        </div>
                        <div className={`tx-amount ${t.type}`}>
                          {t.type === 'income' ? '+' : '-'}{formatIDR(t.amount)}
                        </div>
                        <button className="tx-delete-btn" onClick={() => handleTxDelete(t.id)}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                    {filteredTxs.length === 0 && (
                      <div className="empty-state">
                        <p>Tidak ada transaksi yang cocok dengan filter pencarian.</p>
                      </div>
                    )}
                  </div>
                </GlassPanel>
              </div>
            )}

            {/* ==============================================
                3. TAB: CATEGORIES & BUDGETS
                ============================================== */}
            {activeTab === 'categories' && (
              <div className="fade-in">
                <header className="page-header">
                  <div className="page-title-group">
                    <h1>Pos Kategori & Batas Anggaran</h1>
                    <p>Pos-pos pengeluaran keluarga multi-level dan batas pengeluaran bulanan.</p>
                  </div>
                  <button className="btn-primary" onClick={() => {
                    if (categories.length > 0) {
                      const defaultCat = categories.find(c => c.type === 'expense' && c.parent_id !== null) || categories[0];
                      setBudgetForm({ category_id: defaultCat.id, limit_amount: '' });
                    }
                    setShowBudgetModal(true);
                  }}>
                    <Plus size={16} /> Atur Anggaran
                  </button>
                </header>

                <div className="categories-grid">
                  {/* Tampilkan Pos Berdasarkan Kategori Utama (parent_id is null) */}
                  {categories.filter(c => c.parent_id === null).map(parent => {
                    const subs = categories.filter(c => c.parent_id === parent.id);
                    // Dapatkan limit budget kustom untuk kategori ini
                    const parentBudget = dashboardData.budgets.find(b => b.category_id === parent.id);
                    
                    return (
                      <GlassPanel key={parent.id} className="cat-group-card">
                        <div className="cat-parent-header" style={{ color: parent.color }}>
                          {renderCategoryIcon(parent.icon, parent.color)}
                          <span>{parent.name}</span>
                          <span style={{ fontSize: '0.75rem', fontWeight: 400, marginLeft: 'auto', opacity: 0.8, color: '#fff', padding: '0.15rem 0.4rem', borderRadius: '4px', backgroundColor: parent.type === 'income' ? 'hsl(var(--color-success))' : 'hsl(var(--color-primary))' }}>
                            {parent.type === 'income' ? 'Masuk' : 'Keluar'}
                          </span>
                        </div>
                        
                        <div className="cat-sub-list">
                          {subs.map(sub => {
                            const subBudget = dashboardData.budgets.find(b => b.category_id === sub.id);
                            return (
                              <div key={sub.id} className="cat-sub-item">
                                <div className="cat-sub-info">
                                  {renderCategoryIcon(sub.icon, parent.color)}
                                  <span>{sub.name}</span>
                                </div>
                                {subBudget && (
                                  <span style={{ 
                                    fontSize: '0.75rem', 
                                    padding: '0.15rem 0.40rem', 
                                    background: 'hsla(var(--color-primary), 0.1)', 
                                    border: '1px solid hsla(var(--color-primary), 0.2)',
                                    borderRadius: '6px',
                                    fontWeight: 600
                                  }}>
                                    L: {formatIDR(subBudget.limit_amount)}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                          {subs.length === 0 && (
                            <span style={{ color: 'hsl(var(--text-muted))', fontSize: '0.8rem', fontStyle: 'italic' }}>
                              Belum ada sub-kategori.
                            </span>
                          )}
                        </div>
                      </GlassPanel>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* ========================================================
          MODAL: ADD/EDIT TRANSACTION
          ======================================================== */}
      {showTxModal && (
        <div className="modal-overlay">
          <GlassPanel className="modal-container" title="Catat Arus Kas Baru" actions={
            <button className="tx-delete-btn" onClick={() => setShowTxModal(false)}><X size={20} /></button>
          }>
            <form onSubmit={handleTxSubmit}>
              {/* Type Switcher */}
              <div className="form-group">
                <label>Jenis Arus Kas</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <button 
                    type="button" 
                    className={`btn-secondary ${txForm.type === 'expense' ? 'btn-primary' : ''}`}
                    style={{ justifyContent: 'center' }}
                    onClick={() => handleTxTypeChange('expense')}
                  >
                    Pengeluaran
                  </button>
                  <button 
                    type="button" 
                    className={`btn-secondary ${txForm.type === 'income' ? 'btn-primary' : ''}`}
                    style={{ justifyContent: 'center' }}
                    onClick={() => handleTxTypeChange('income')}
                  >
                    Pemasukan
                  </button>
                </div>
              </div>

              {/* Wallet Select */}
              <div className="form-group">
                <label>Sumber Dompet / Rekening</label>
                <select 
                  className="form-control"
                  value={txForm.wallet_id}
                  onChange={(e) => setTxForm(prev => ({ ...prev, wallet_id: parseInt(e.target.value) }))}
                  required
                >
                  {wallets.map(w => <option key={w.id} value={w.id}>{w.name} (Saldo: {formatIDR(w.balance)})</option>)}
                  {wallets.length === 0 && <option value="">Belum ada dompet, buat terlebih dahulu</option>}
                </select>
              </div>

              {/* Category Select */}
              <div className="form-group">
                <label>Kategori Pos Anggaran</label>
                <select 
                  className="form-control"
                  value={txForm.category_id}
                  onChange={(e) => setTxForm(prev => ({ ...prev, category_id: parseInt(e.target.value) }))}
                  required
                >
                  {categories
                    .filter(c => c.type === txForm.type && c.parent_id !== null)
                    .map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              {/* Amount & Date row */}
              <div className="form-row">
                <div className="form-group">
                  <label>Nominal Rupiah (Rp)</label>
                  <input 
                    type="number" 
                    className="form-control"
                    placeholder="e.g. 50000"
                    value={txForm.amount}
                    onChange={(e) => setTxForm(prev => ({ ...prev, amount: e.target.value }))}
                    required
                    min="1"
                  />
                </div>
                <div className="form-group">
                  <label>Tanggal</label>
                  <input 
                    type="date" 
                    className="form-control"
                    value={txForm.date}
                    onChange={(e) => setTxForm(prev => ({ ...prev, date: e.target.value }))}
                    required
                  />
                </div>
              </div>

              {/* Notes */}
              <div className="form-group">
                <label>Catatan Tambahan (Keterangan)</label>
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="e.g. Beli kopi susu & camilan"
                  value={txForm.notes}
                  onChange={(e) => setTxForm(prev => ({ ...prev, notes: e.target.value }))}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowTxModal(false)}>Batal</button>
                <button type="submit" className="btn-primary">Simpan Transaksi</button>
              </div>
            </form>
          </GlassPanel>
        </div>
      )}

      {/* ========================================================
          MODAL: ADD/EDIT WALLET
          ======================================================== */}
      {showWalletModal && (
        <div className="modal-overlay">
          <GlassPanel className="modal-container" title={walletForm.id ? 'Edit Dompet' : 'Tambah Dompet Baru'} actions={
            <button className="tx-delete-btn" onClick={() => setShowWalletModal(false)}><X size={20} /></button>
          }>
            <form onSubmit={handleWalletSubmit}>
              <div className="form-group">
                <label>Nama Dompet / Rekening</label>
                <input 
                  type="text" 
                  className="form-control"
                  placeholder="e.g. BCA, OVO, Tunai Dapur"
                  value={walletForm.name}
                  onChange={(e) => setWalletForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                />
              </div>

              <div className="form-group">
                <label>Saldo {walletForm.id ? 'Saat Ini' : 'Awal'} (Rp)</label>
                <input 
                  type="number" 
                  className="form-control"
                  placeholder="e.g. 500000"
                  value={walletForm.balance}
                  onChange={(e) => setWalletForm(prev => ({ ...prev, balance: e.target.value }))}
                  min="0"
                />
              </div>

              <div className="form-group">
                <label>Aksen Warna Dompet</label>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <input 
                    type="color" 
                    className="form-control"
                    style={{ width: '50px', padding: '2px', height: '36px', cursor: 'pointer' }}
                    value={walletForm.color}
                    onChange={(e) => setWalletForm(prev => ({ ...prev, color: e.target.value }))}
                  />
                  <span style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>Warna ini mewakili aksen neon kartu Anda.</span>
                </div>
              </div>

              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowWalletModal(false)}>Batal</button>
                <button type="submit" className="btn-primary">{walletForm.id ? 'Simpan Perubahan' : 'Buat Dompet'}</button>
              </div>
            </form>
          </GlassPanel>
        </div>
      )}

      {/* ========================================================
          MODAL: SET/EDIT BUDGET
          ======================================================== */}
      {showBudgetModal && (
        <div className="modal-overlay">
          <GlassPanel className="modal-container" title="Batas Anggaran Bulanan" actions={
            <button className="tx-delete-btn" onClick={() => setShowBudgetModal(false)}><X size={20} /></button>
          }>
            <form onSubmit={handleBudgetSubmit}>
              <div className="form-group">
                <label>Pilih Pos Kategori Pengeluaran</label>
                <select 
                  className="form-control"
                  value={budgetForm.category_id}
                  onChange={(e) => setBudgetForm(prev => ({ ...prev, category_id: e.target.value }))}
                  required
                >
                  {categories
                    .filter(c => c.type === 'expense' && c.parent_id !== null)
                    .map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label>Batas Maksimal Pengeluaran (Rp/Bulan)</label>
                <input 
                  type="number" 
                  className="form-control"
                  placeholder="e.g. 1500000"
                  value={budgetForm.limit_amount}
                  onChange={(e) => setBudgetForm(prev => ({ ...prev, limit_amount: e.target.value }))}
                  required
                  min="1000"
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowBudgetModal(false)}>Batal</button>
                <button type="submit" className="btn-primary">Terapkan Limit</button>
              </div>
            </form>
          </GlassPanel>
        </div>
      )}
    </div>
  );
}

export default App;
