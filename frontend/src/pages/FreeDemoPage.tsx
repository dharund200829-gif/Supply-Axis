import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

// Mock Data for Demo
const INITIAL_PRODUCTS = [
  { id: '1', sku: 'ST-SHEET-01', name: 'Heavy Duty Steel Sheets', category: 'Raw Materials', warehouse: 'Chennai Hub', stock: 80, price: 12000, reorder_point: 50 },
  { id: '2', sku: 'COP-WIRE-08', name: 'Insulated Copper Wires', category: 'Raw Materials', warehouse: 'Bangalore Depot', stock: 8, price: 8500, reorder_point: 20 },
  { id: '3', sku: 'BOX-DW-12', name: 'Double-Walled Cardboard Boxes', category: 'Packaging', warehouse: 'Coimbatore Hub', stock: 1200, price: 45, reorder_point: 500 },
  { id: '4', sku: 'LBL-SHIP-02', name: 'Premium Shipping Labels', category: 'Packaging', warehouse: 'Coimbatore Hub', stock: 50, price: 12, reorder_point: 100 },
  { id: '5', sku: 'MTR-AC-90', name: 'AC Induction Motors 90W', category: 'Electronics', warehouse: 'Chennai Hub', stock: 15, price: 42000, reorder_point: 5 },
  { id: '6', sku: 'PLC-MOD-04', name: 'Programmable Logic Controller', category: 'Electronics', warehouse: 'Bangalore Depot', stock: 4, price: 110000, reorder_point: 5 }
];

const WAREHOUSES = [
  { id: '1', name: 'Chennai Hub', location: 'Industrial Estate, Ambattur', manager: 'Poovarasan K.', capacity: 10000, occupancy: 82, status: 'Active' },
  { id: '2', name: 'Coimbatore Hub', location: 'Avinashi Road, Peelamedu', manager: 'Harine S.', capacity: 25000, occupancy: 38, status: 'Active' },
  { id: '3', name: 'Bangalore Depot', location: 'Electronic City, Phase II', manager: 'Dharun S.', capacity: 5000, occupancy: 91, status: 'Active' }
];

const SUPPLIERS = [
  { id: '1', name: 'Apex Metals Corp', contact: 'Vijay K.', email: 'info@apexmetals.com', phone: '+91 94432 10987', category: 'Raw Materials', rating: 4.8, status: 'Active' },
  { id: '2', name: 'Vortex Packaging Ltd', contact: 'Anjali Nair', email: 'orders@vortexpack.com', phone: '+91 88701 23456', category: 'Packaging', rating: 4.2, status: 'Active' },
  { id: '3', name: 'Indus Electronics Co', contact: 'Suresh Kumar', email: 'sales@induselec.in', phone: '+91 90033 44556', category: 'Electronics', rating: 4.9, status: 'Active' }
];

const ACTIVITIES = [
  { id: 1, time_display: '5 mins ago', type: 'create', message: 'User admin created warehouse Bangalore Depot', user: 'admin' },
  { id: 2, time_display: '2 hours ago', type: 'update', message: 'User rajesh01 adjusted stock for PLC-MOD-04 (+2)', user: 'rajesh01' },
  { id: 3, time_display: '5 hours ago', type: 'delete', message: 'User admin deleted obsolete product item ST-SHEET-OLD', user: 'admin' }
];

const INQUIRIES = [
  { id: 1, date: '2026-07-05', name: 'Rakesh Patel', email: 'rakesh@patelsteel.com', company: 'Patel Steel Corp', service: 'Warehouse Control', message: 'Interested in connecting 3 regional Chennai hubs to track real-time occupancy.' },
  { id: 2, date: '2026-07-04', name: 'Meera Rao', email: 'meera@vortex.co', company: 'Vortex Tech', service: 'Inventory Management', message: 'Need API credentials for sync with our existing ERP ledger.' }
];

export const FreeDemoPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'inventory' | 'warehouses' | 'suppliers' | 'reports'>('dashboard');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Toggle Theme Simulator
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Format helper
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Star rating helper
  const renderStars = (rating: number) => {
    const stars = [];
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;
    for (let i = 1; i <= 5; i++) {
      if (i <= full) stars.push(<i className="fa-solid fa-star text-amber" key={i}></i>);
      else if (i === full + 1 && half) stars.push(<i className="fa-solid fa-star-half-stroke text-amber" key={i}></i>);
      else stars.push(<i className="fa-regular fa-star text-secondary" key={i}></i>);
    }
    return <div className="stars-row">{stars}</div>;
  };

  // Products calculations
  const filteredProducts = INITIAL_PRODUCTS.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === '' || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const totalValuation = INITIAL_PRODUCTS.reduce((sum, p) => sum + (p.stock * p.price), 0);
  const lowStockCount = INITIAL_PRODUCTS.filter(p => p.stock <= p.reorder_point).length;

  // Chart data calculations
  const getCategoryChartData = () => {
    const dataObj: Record<string, number> = {};
    INITIAL_PRODUCTS.forEach(p => {
      dataObj[p.category] = (dataObj[p.category] || 0) + (p.stock * p.price);
    });
    return {
      labels: Object.keys(dataObj),
      datasets: [
        {
          label: 'Asset Value (₹)',
          data: Object.values(dataObj),
          backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
          borderWidth: 1,
        },
      ],
    };
  };

  const getQtyChartData = () => {
    const categories = Array.from(new Set(INITIAL_PRODUCTS.map(p => p.category)));
    const quantities = categories.map(cat => {
      return INITIAL_PRODUCTS.filter(p => p.category === cat).reduce((sum, p) => sum + p.stock, 0);
    });
    return {
      labels: categories,
      datasets: [
        {
          label: 'Total Units Stocked',
          data: quantities,
          backgroundColor: '#3b82f6',
          borderRadius: 6,
        }
      ]
    };
  };

  const getCapacityChartData = () => {
    return {
      labels: WAREHOUSES.map(w => w.name),
      datasets: [
        {
          label: 'Storage Capacity (Max Units)',
          data: WAREHOUSES.map(w => w.capacity),
          backgroundColor: '#10b981',
          borderRadius: 6,
        }
      ]
    };
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      y: { grid: { color: 'rgba(255,255,255,0.05)' } },
      x: { grid: { display: false } }
    }
  };

  return (
    <div className="dashboard-body">
      {/* Top Banner Notice */}
      <div style={{
        background: 'linear-gradient(90deg, #6366f1, #3b82f6)',
        color: '#ffffff',
        padding: '10px 20px',
        textAlign: 'center',
        fontSize: '14px',
        fontWeight: 600,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        zIndex: 1000,
        position: 'relative',
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
      }}>
        <span>💡 SupplyAxis Live Demo Sandbox — Click around to explore modules in Read-Only Mode. No account required.</span>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button 
            onClick={() => navigate('/login')} 
            style={{ padding: '4px 12px', background: '#ffffff', color: '#1e293b', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}
          >
            Access Portal
          </button>
          <button 
            onClick={() => navigate('/')} 
            style={{ padding: '4px 12px', background: 'rgba(255,255,255,0.2)', color: '#ffffff', border: '1px solid #ffffff', borderRadius: '4px', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}
          >
            Home Site
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, minHeight: 'calc(100vh - 42px)' }}>
        {/* Mock Sidebar */}
        <div className={`sidebar ${sidebarOpen ? 'show' : ''}`} style={{ borderRight: '1px solid var(--border-color)', top: '42px', height: 'calc(100vh - 42px)' }}>
          <div className="sidebar-logo">
            <i className="fa-solid fa-compass"></i>
            <span>SupplyAxis</span>
          </div>
          <div className="sidebar-menu">
            <button onClick={() => { setCurrentTab('dashboard'); setSidebarOpen(false); }} className={`menu-item ${currentTab === 'dashboard' ? 'active' : ''}`} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}>
              <i className="fa-solid fa-chart-pie"></i> Dashboard
            </button>
            <button onClick={() => { setCurrentTab('inventory'); setSidebarOpen(false); }} className={`menu-item ${currentTab === 'inventory' ? 'active' : ''}`} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}>
              <i className="fa-solid fa-box"></i> Inventory Catalog
            </button>
            <button onClick={() => { setCurrentTab('warehouses'); setSidebarOpen(false); }} className={`menu-item ${currentTab === 'warehouses' ? 'active' : ''}`} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}>
              <i className="fa-solid fa-warehouse"></i> Warehouses
            </button>
            <button onClick={() => { setCurrentTab('suppliers'); setSidebarOpen(false); }} className={`menu-item ${currentTab === 'suppliers' ? 'active' : ''}`} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}>
              <i className="fa-solid fa-truck-field"></i> Suppliers
            </button>
            <button onClick={() => { setCurrentTab('reports'); setSidebarOpen(false); }} className={`menu-item ${currentTab === 'reports' ? 'active' : ''}`} style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}>
              <i className="fa-solid fa-chart-simple"></i> Reports & Logs
            </button>
          </div>
          <div className="sidebar-footer">
            <button onClick={() => navigate('/')} className="menu-item" style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}>
              <i className="fa-solid fa-house"></i> Public Homepage
            </button>
          </div>
        </div>

        {/* Mock Main Panel */}
        <main className="main-panel" style={{ flex: 1, padding: '24px' }}>
          {/* Mock Topbar */}
          <div className="topbar" style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button className="mobile-toggle" onClick={() => setSidebarOpen(!sidebarOpen)} style={{ background: 'none', border: 'none', color: 'var(--text-primary)', fontSize: '20px', cursor: 'pointer' }}>
                <i className="fa-solid fa-bars"></i>
              </button>
              <h1 style={{ textTransform: 'capitalize' }}>
                {currentTab === 'dashboard' && 'Operations Telemetry Dashboard'}
                {currentTab === 'inventory' && 'Inventory Catalog Ledger'}
                {currentTab === 'warehouses' && 'Warehouse Capacity Monitor'}
                {currentTab === 'suppliers' && 'Integrated Suppliers Directory'}
                {currentTab === 'reports' && 'Valuation Reports & Audit Log'}
              </h1>
            </div>

            <div className="topbar-actions">
              <button onClick={toggleTheme} className="action-btn" title="Toggle theme (Light/Dark)" style={{ borderRadius: '50%', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: '1px solid var(--border-color)', color: 'var(--text-primary)', cursor: 'pointer' }}>
                <i className={`fa-solid ${theme === 'dark' ? 'fa-sun' : 'fa-moon'}`}></i>
              </button>
              <div className="profile-dropdown">
                <div className="profile-trigger" style={{ cursor: 'default', background: 'none' }}>
                  <div className="avatar" style={{ background: 'var(--primary)', color: '#ffffff', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>D</div>
                  <span className="user-name">Demo Visitor (Admin)</span>
                  <i className="fa-solid fa-chevron-down" style={{ opacity: 0.3 }}></i>
                </div>
              </div>
            </div>
          </div>

          {/* TAB CONTENT: DASHBOARD */}
          {currentTab === 'dashboard' && (
            <div>
              {/* Telemetry Metrics */}
              <div className="metrics-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                <div className="metric-card">
                  <div className="metric-info">
                    <h3>Tracked SKU Codes</h3>
                    <div className="metric-value">{INITIAL_PRODUCTS.length}</div>
                  </div>
                  <div className="metric-icon blue"><i className="fa-solid fa-box"></i></div>
                </div>

                <div className="metric-card">
                  <div className="metric-info">
                    <h3>Stock Alarms Triggered</h3>
                    <div className="metric-value" style={{ color: 'var(--danger)' }}>{lowStockCount}</div>
                  </div>
                  <div className="metric-icon red"><i className="fa-solid fa-triangle-exclamation"></i></div>
                </div>

                <div className="metric-card">
                  <div className="metric-info">
                    <h3>Total Inventory Value</h3>
                    <div className="metric-value">{formatCurrency(totalValuation)}</div>
                  </div>
                  <div className="metric-icon green"><i className="fa-solid fa-hand-holding-dollar"></i></div>
                </div>

                <div className="metric-card">
                  <div className="metric-info">
                    <h3>Active Hubs</h3>
                    <div className="metric-value">{WAREHOUSES.length}</div>
                  </div>
                  <div className="metric-icon amber"><i className="fa-solid fa-warehouse"></i></div>
                </div>
              </div>

              {/* Chart Grid */}
              <div className="dashboard-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginBottom: '24px' }}>
                <div className="panel-card">
                  <div className="panel-header">
                    <h2>Inventory Value by Category</h2>
                    <i className="fa-solid fa-chart-pie text-secondary"></i>
                  </div>
                  <div className="chart-container" style={{ height: '260px', position: 'relative' }}>
                    <Doughnut data={getCategoryChartData()} options={{ maintainAspectRatio: false }} />
                  </div>
                </div>

                {/* Simulated activity log */}
                <div className="panel-card">
                  <div className="panel-header">
                    <h2>Recent Actions Feed</h2>
                    <i className="fa-solid fa-clock-rotate-left text-secondary"></i>
                  </div>
                  <div className="activity-list">
                    {ACTIVITIES.map(act => (
                      <div className="activity-item" key={act.id} style={{ display: 'flex', gap: '12px', padding: '10px 0', borderBottom: '1px solid var(--border-color)' }}>
                        <div className="activity-body">
                          <div className="activity-text" style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{act.message}</div>
                          <div className="activity-time" style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                            {act.time_display} &bull; by <strong>{act.user}</strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Stock warnings alert list */}
              <div className="panel-card">
                <div className="panel-header">
                  <h2>Safety Reorder Alerts Watchlist</h2>
                  <span className="badge-status warning">Needs attention</span>
                </div>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Product SKU</th>
                        <th>Name</th>
                        <th>Category</th>
                        <th>Warehouse</th>
                        <th>Stock Available</th>
                        <th>Reorder Level</th>
                      </tr>
                    </thead>
                    <tbody>
                      {INITIAL_PRODUCTS.filter(p => p.stock <= p.reorder_point).map(p => (
                        <tr key={p.id}>
                          <td><strong>{p.sku}</strong></td>
                          <td>{p.name}</td>
                          <td>{p.category}</td>
                          <td>{p.warehouse}</td>
                          <td style={{ color: 'var(--danger)', fontWeight: 'bold' }}>{p.stock} units</td>
                          <td>{p.reorder_point}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB CONTENT: INVENTORY */}
          {currentTab === 'inventory' && (
            <div>
              <div className="controls-bar" style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', marginBottom: '20px', flexWrap: 'wrap' }}>
                <div className="search-box" style={{ flex: 1, minWidth: '260px' }}>
                  <i className="fa-solid fa-magnifying-glass"></i>
                  <input
                    type="text"
                    placeholder="Search mock inventory by SKU or product name..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>

                <div className="filter-group" style={{ display: 'flex', gap: '12px' }}>
                  <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
                    <option value="">All Categories</option>
                    <option value="Raw Materials">Raw Materials</option>
                    <option value="Packaging">Packaging</option>
                    <option value="Electronics">Electronics</option>
                  </select>

                  <button className="btn-primary" onClick={() => alert('Editing actions are locked in read-only sandbox mode!')} style={{ opacity: 0.6 }}>
                    <i className="fa-solid fa-plus"></i> Add Product
                  </button>
                </div>
              </div>

              <div className="panel-card">
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>SKU</th>
                        <th>Product Name</th>
                        <th>Category</th>
                        <th>Warehouse Location</th>
                        <th>Available Stock</th>
                        <th>Unit Price</th>
                        <th>Valuation</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ textAlign: 'center', padding: '24px' }}>No items match filter criteria.</td>
                        </tr>
                      ) : (
                        filteredProducts.map(p => {
                          const isLow = p.stock <= p.reorder_point;
                          return (
                            <tr key={p.id}>
                              <td><strong>{p.sku}</strong></td>
                              <td>{p.name}</td>
                              <td>{p.category}</td>
                              <td>{p.warehouse}</td>
                              <td style={{ color: isLow ? 'var(--danger)' : 'inherit', fontWeight: isLow ? 700 : 'normal' }}>{p.stock}</td>
                              <td>{formatCurrency(p.price)}</td>
                              <td>{formatCurrency(p.stock * p.price)}</td>
                              <td>
                                <span className={`badge-status ${isLow ? 'inactive' : 'active'}`}>{isLow ? 'Low Stock' : 'Optimal'}</span>
                              </td>
                              <td>
                                <button className="btn-icon" onClick={() => alert('Edits are locked in Demo Mode')}><i className="fa-solid fa-pen"></i></button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB CONTENT: WAREHOUSES */}
          {currentTab === 'warehouses' && (
            <div className="warehouse-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
              {WAREHOUSES.map(w => (
                <div className="warehouse-card" key={w.id} style={{ border: '1px solid var(--border-color)', borderRadius: '12px', padding: '20px', background: 'var(--bg-card)' }}>
                  <div className="warehouse-card-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h3>{w.name}</h3>
                      <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{w.location}</span>
                    </div>
                    <span className="badge-status active">{w.status}</span>
                  </div>

                  <div className="warehouse-stat" style={{ marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                      <span>Occupancy Density</span>
                      <strong>{w.occupancy}%</strong>
                    </div>
                    <div className="progress-bar-bg" style={{ height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div className="progress-bar" style={{ height: '100%', width: `${w.occupancy}%`, background: w.occupancy > 80 ? 'var(--danger)' : 'var(--success)' }}></div>
                    </div>
                  </div>

                  <div className="warehouse-meta" style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div><i className="fa-solid fa-user-tie"></i> Manager: <strong>{w.manager}</strong></div>
                    <div><i className="fa-solid fa-cubes"></i> Total Volume: <strong>{w.capacity.toLocaleString()} units</strong></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB CONTENT: SUPPLIERS */}
          {currentTab === 'suppliers' && (
            <div className="panel-card">
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Supplier Name</th>
                      <th>Contact Person</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Category</th>
                      <th>Service Rating</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SUPPLIERS.map(s => (
                      <tr key={s.id}>
                        <td><strong>{s.name}</strong></td>
                        <td>{s.contact}</td>
                        <td>{s.email}</td>
                        <td>{s.phone}</td>
                        <td>{s.category}</td>
                        <td>{renderStars(s.rating)}</td>
                        <td><span className="badge-status active">{s.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB CONTENT: REPORTS */}
          {currentTab === 'reports' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '24px' }}>
                <div className="panel-card">
                  <div className="panel-header">
                    <h2>Stock Volume by Category</h2>
                  </div>
                  <div style={{ height: '240px' }}>
                    <Bar data={getQtyChartData()} options={chartOptions} />
                  </div>
                </div>

                <div className="panel-card">
                  <div className="panel-header">
                    <h2>Warehouse Depots Volume Capacities</h2>
                  </div>
                  <div style={{ height: '240px' }}>
                    <Bar data={getCapacityChartData()} options={chartOptions} />
                  </div>
                </div>
              </div>

              {/* Master inquiries */}
              <div className="panel-card" style={{ marginBottom: '24px' }}>
                <div className="panel-header">
                  <h2>Customer Inquiries Ledger</h2>
                  <i className="fa-solid fa-inbox text-secondary"></i>
                </div>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Sender</th>
                        <th>Email</th>
                        <th>Company</th>
                        <th>Service Area</th>
                        <th>Message Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {INQUIRIES.map(i => (
                        <tr key={i.id}>
                          <td><strong>{i.date}</strong></td>
                          <td>{i.name}</td>
                          <td>{i.email}</td>
                          <td>{i.company}</td>
                          <td><span className="badge-status active">{i.service}</span></td>
                          <td>{i.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
