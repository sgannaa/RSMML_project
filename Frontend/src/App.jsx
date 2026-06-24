/* eslint-disable no-unused-vars */
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { io } from 'socket.io-client';
import { contractsApi, vendorsApi, monitoringApi } from './api';
import { fillContractForm, fillVendorForm, setupMonthlyContractSelect, openModal, closeModal, readContractForm, readVendorForm, readMonthlyForm, clearContractForm, clearVendorForm } from './modalHelpers';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem('rsmml_token'));
  const [activePage, setActivePage] = useState(() => localStorage.getItem('rsmml_active_page') || 'dashboard');
  const [userRole, setUserRole] = useState(() => localStorage.getItem('rsmml_role') || 'Admin');

  const handleRoleChange = (role) => {
    setUserRole(role);
    localStorage.setItem('rsmml_role', role);
  };

  useEffect(() => {
    localStorage.setItem('rsmml_active_page', activePage);
  }, [activePage]);


  const [contracts, setContracts] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [monitoringContracts, setMonitoringContracts] = useState([]);
  const [loadingContracts, setLoadingContracts] = useState(false);
  const [loadingVendors, setLoadingVendors] = useState(false);
  const [loadingMonitoring, setLoadingMonitoring] = useState(false);
  const [sbuUnits, setSbuUnits] = useState(() => {
    const saved = localStorage.getItem('rsmml_sbu_units');
    return saved ? JSON.parse(saved) : [
      { name: 'Corporate Office', address: '4, Meera Marg, Udaipur - 313 004, Rajasthan - India', email: 'info.rsmml@rajasthan.gov.in', phone: '+91-294-2429763 to 67' },
      { name: 'SBU – Rock Phosphate', address: 'Panakmora Rockphosphate Mines, Panakmora, Udaipur-313 015, Rajasthan-India', email: 'mining@rajasthan.gov.in', phone: '+91-294-2342441-445' },
      { name: 'SBU – Lignite', address: 'Khanij Bhawan, Tilak Marg, Jaipur, Rajasthan-INDIA', email: 'jaipur.rsmml@rajasthan.gov.in', phone: '+91-141-2227945' },
      { name: 'SBU – Limestone', address: '5, West Patel Nagar, Circuit House Road, Jodhpur, Rajasthan-INDIA', email: 'jodhpur.rsmml@rajasthan.gov.in', phone: '+91-291-2551031' },
      { name: 'SBU – Gypsum', address: '32, Gandhi Nagar Scheme Bikaner, Rajasthan-INDIA', email: 'mining@rajasthan.gov.in', phone: '+91-151-2201171 to 175' }
    ];
  });

  useEffect(() => {
    localStorage.setItem('rsmml_sbu_units', JSON.stringify(sbuUnits));
  }, [sbuUnits]);

  const fetchAllData = useCallback(async () => { 
    setLoadingContracts(true);
    setLoadingVendors(true);
    setLoadingMonitoring(true);
    try {
      const [cRes, vRes, mRes] = await Promise.all([
        contractsApi.list(),
        vendorsApi.list(),
        monitoringApi.contracts()
      ]);
      setContracts(cRes.data.contracts || []);
      setVendors(vRes.data.vendors || []);
      setMonitoringContracts(mRes.data.contracts || []);
    } catch (e) {
      console.error('Fetch error:', e);
    } finally {
      setLoadingContracts(false);
      setLoadingVendors(false);
      setLoadingMonitoring(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;
    const t = setTimeout(() => {
      fetchAllData();
    }, 0);
    const socket = io('http://localhost:5001');
    socket.on('data:changed', fetchAllData);
    return () => {
      clearTimeout(t);
      socket.disconnect();
    };
  }, [isAuthenticated, fetchAllData]);

  const login = () => {
    localStorage.setItem('rsmml_token', 'mock-auth-token-rsmml');
    setIsAuthenticated(true);
  };
  const logout = () => {
    localStorage.removeItem('rsmml_token');
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return (
      <AuthScreen login={login} />
    );
  }

  return (
    <>
      <Dashboard
        activePage={activePage}
        setActivePage={setActivePage}
        logout={logout}
        contracts={contracts}
        vendors={vendors}
        monitoringContracts={monitoringContracts}
        loadingContracts={loadingContracts}
        loadingVendors={loadingVendors}
        loadingMonitoring={loadingMonitoring}
        sbuUnits={sbuUnits}
        setSbuUnits={setSbuUnits}
        fetchAllData={fetchAllData}
        userRole={userRole}
        handleRoleChange={handleRoleChange}
      />
      <Modals
        contracts={contracts}
        vendors={vendors}
        fetchAllData={fetchAllData}
        sbuUnits={sbuUnits}
        setSbuUnits={setSbuUnits}
        userRole={userRole}
      />
    </>
  );
}

function AuthScreen({ login }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const handleLogin = (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!email.trim()) {
      newErrors.email = 'Email address is required.';
    } else if (!emailRegex.test(email.trim())) {
      newErrors.email = 'Enter a valid email (e.g. name@rsmml.rajasthan.gov.in).';
    }
    if (!password.trim()) {
      newErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters.';
    }
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    setErrors({});
    login();
  };

  const errStyle = { color: '#EF4444', fontSize: '11.5px', marginTop: '4px', display: 'block', fontWeight: 500 };
  const inputErr = { borderColor: '#EF4444' };

  return (
    <div id="auth-screen">
      <div className="auth-left">
        <div className="auth-left-bg" /><div className="auth-left-grid" />
        <div className="auth-left-content">
          <div className="al-logo">
            <div className="al-logo-mark">R</div>
            <div className="al-logo-text">RSMML CMS<span>Contract Management System</span></div>
          </div>
          <div className="al-heading">Manage every<br />contract with<br /><em>precision</em></div>
          <div className="al-desc">A unified portal for Rajasthan State Mines &amp; Minerals Limited to track, monitor, and report on all contracts across every SBU — in real time.</div>
          <div className="al-cards">
            <div className="fl-card fl-card-1"><div className="fl-card-label">Active Contracts</div><div className="fl-card-val">142</div><div className="fl-card-sub"><span className="fl-card-dot" style={{ background: '#10B981' }} />23 under monitoring</div></div>
            <div className="fl-card fl-card-2"><div className="fl-card-label">Total Vendors</div><div className="fl-card-val">8,619</div><div className="fl-card-sub">Across 5 SBU units</div></div>
            <div className="fl-card fl-card-3"><div className="fl-card-label">Contract Value</div><div className="fl-card-val">₹48.6 Cr</div><div className="fl-card-sub"><span className="fl-card-dot" style={{ background: '#60A5FA' }} />FY 2024–25</div></div>
          </div>
        </div>
        <div className="al-bottom"><div className="al-stats"><div><div className="al-stat-val">17+</div><div className="al-stat-label">Years of operations</div></div><div><div class="al-stat-val">5</div><div className="al-stat-label">Strategic business units</div></div><div><div class="al-stat-val">100%</div><div className="al-stat-label">Paperless contracts</div></div></div></div>
      </div>
      <div className="auth-right">
        <div className="auth-form-wrap" id="auth-card">
          <div className="af-eyebrow"><span />Secure Portal Access</div>
          <div className="af-title">Welcome back</div>
          <div className="af-sub">Sign in with your RSMML credentials to continue.</div>

          <form id="form-login" onSubmit={handleLogin} noValidate>
            <div className="f">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="name@rsmml.rajasthan.gov.in"
                value={email}
                onChange={e => { setEmail(e.target.value); setErrors(p => ({ ...p, email: '' })); }}
                style={errors.email ? inputErr : {}}
              />
              {errors.email && <span style={errStyle}>⚠ {errors.email}</span>}
            </div>
            <div className="f">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => { setPassword(e.target.value); setErrors(p => ({ ...p, password: '' })); }}
                style={errors.password ? inputErr : {}}
              />
              {errors.password && <span style={errStyle}>⚠ {errors.password}</span>}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', fontSize: '12.5px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--ink2)', cursor: 'pointer', fontSize: '12.5px', fontWeight: 500 }}>
                <input type="checkbox" style={{ width: 'auto', padding: 0, accentColor: 'var(--blue)' }} /> Remember me
              </label>
              <a href="#" style={{ color: 'var(--blue)', textDecoration: 'none', fontWeight: 500 }}>Forgot password?</a>
            </div>
            <button type="submit" className="af-btn">Sign In to Dashboard →</button>
          </form>

          <div className="af-footer">© 2026 RSMML · <a href="#">Privacy Policy</a> · <a href="#">Support</a></div>
        </div>
      </div>
    </div>
  );
}

const emptyTableFilter = { q: '', status: '', sbu: '' };

function getCurrentFY() {
  const now = new Date();
  const startYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

function getContractFY(contract) {
  const raw = contract?.award_date || contract?.contract_date || contract?.start_date;
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  const startYear = date.getMonth() >= 3 ? date.getFullYear() : date.getFullYear() - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, '0')}`;
}

function formatFYLabel(fyKey) {
  if (fyKey === 'all') return 'All Financial Years';
  const [start] = fyKey.split('-');
  const end = String((Number(start) + 1) % 100).padStart(2, '0');
  return `FY ${start}–${end}`;
}

function formatFYShort(fyKey) {
  const [start] = fyKey.split('-');
  const end = String((Number(start) + 1) % 100).padStart(2, '0');
  return `FY ${String(start).slice(-2)}–${end}`;
}

function buildFYOptions(contracts) {
  const set = new Set();
  for (let y = 2019; y <= new Date().getFullYear() + 1; y++) {
    set.add(`${y}-${String((y + 1) % 100).padStart(2, '0')}`);
  }
  (contracts || []).forEach((c) => {
    const fy = getContractFY(c);
    if (fy) set.add(fy);
  });
  return ['all', ...[...set].sort((a, b) => b.localeCompare(a))];
}

function filterByFY(items, fy) {
  if (fy === 'all') return items || [];
  return (items || []).filter((item) => getContractFY(item) === fy);
}

function countContractsByStatus(list, statuses) {
  return (list || []).filter((c) => statuses.includes(c.contract_status)).length;
}

function natureCounts(contracts) {
  const pl = ['Mining', 'Transportation', 'Manpower', 'Civil', 'Equip. AMC', 'Service'];
  const counts = {
    Mining: 0,
    Transportation: 0,
    Manpower: 0,
    Civil: 0,
    'Equip. AMC': 0,
    Service: 0
  };
  (contracts || []).forEach((c) => {
    const type = (c.contract_type || c.nature_of_work || '').toLowerCase();
    if (type.includes('mining')) counts.Mining += 1;
    else if (type.includes('transport')) counts.Transportation += 1;
    else if (type.includes('manpower') || type.includes('man power')) counts.Manpower += 1;
    else if (type.includes('civil')) counts.Civil += 1;
    else if (type.includes('amc') || type.includes('equip')) counts['Equip. AMC'] += 1;
    else if (type.includes('service')) counts.Service += 1;
    else counts.Service += 1;
  });
  return pl.map((k) => counts[k]);
}

function sbuCounts(contracts) {
  const sbuNames = ['Corporate Office', 'SBU – Rock Phosphate', 'SBU – Lignite', 'SBU – Limestone', 'SBU – Gypsum'];
  return sbuNames.map((name) =>
    (contracts || []).filter((c) => c.department === name || c.sbu === name).length
  );
}

function lineChartMonthlyData(contracts, fy) {
  const months = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  const value = [0, 0, 0, 0, 0, 0];
  const payments = [0, 0, 0, 0, 0, 0];
  const emd = [0, 0, 0, 0, 0, 0];
  if (fy === 'all') {
    return { months, value, payments, emd };
  }
  const startYear = parseInt(fy.split('-')[0], 10);
  const monthMap = [
    { y: startYear, m: 9 },
    { y: startYear, m: 10 },
    { y: startYear, m: 11 },
    { y: startYear + 1, m: 0 },
    { y: startYear + 1, m: 1 },
    { y: startYear + 1, m: 2 }
  ];
  (contracts || []).forEach((c) => {
    const raw = c.award_date || c.contract_date || c.start_date;
    if (!raw) return;
    const d = new Date(raw);
    const idx = monthMap.findIndex((slot) => slot.y === d.getFullYear() && slot.m === d.getMonth());
    if (idx < 0) return;
    const cr = (Number(c.contract_value_inr) || 0) / 1e7;
    const paid = (Number(c.paid_amount_inr) || 0) / 1e7;
    const emdAmt = (Number(c.emd_amount_inr) || Number(c.retention_amount_inr) || 0) / 1e7;
    value[idx] += cr;
    payments[idx] += paid || cr * 0.85;
    emd[idx] += emdAmt;
  });
  const round = (arr) => arr.map((v) => Math.round(v * 10) / 10);
  return { months, value: round(value), payments: round(payments), emd: round(emd) };
}

function fyBarChartData(allContracts, selectedFY) {
  const awarded = ['Active', 'Approved'];
  const closed = ['Closed', 'Completed'];
  const pending = ['Pending'];
  if (selectedFY !== 'all') {
    const list = filterByFY(allContracts, selectedFY);
    return {
      labels: [formatFYShort(selectedFY)],
      awarded: [countContractsByStatus(list, awarded)],
      closed: [countContractsByStatus(list, closed)],
      pending: [countContractsByStatus(list, pending)]
    };
  }
  const keys = buildFYOptions(allContracts).filter((k) => k !== 'all').sort();
  return {
    labels: keys.map(formatFYShort),
    awarded: keys.map((fy) => countContractsByStatus(filterByFY(allContracts, fy), awarded)),
    closed: keys.map((fy) => countContractsByStatus(filterByFY(allContracts, fy), closed)),
    pending: keys.map((fy) => countContractsByStatus(filterByFY(allContracts, fy), pending))
  };
}

function textIncludes(haystack, term) {
  if (!term) return true;
  return String(haystack ?? '').toLowerCase().includes(term.toLowerCase().trim());
}

function TableFilterBar({ value, onChange, placeholder, statusOptions = [], sbuOptions = [], showStatus = true, showSbu = true }) {
  const hasActive = !!(value.q || value.status || value.sbu);
  return (
    <div className="tbl-filters">
      <svg width={14} height={14} fill="none" stroke="var(--muted)" strokeWidth="1.8" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
        <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
      </svg>
      <input
        type="text"
        placeholder={placeholder}
        value={value.q}
        onChange={(e) => onChange({ ...value, q: e.target.value })}
      />
      {showStatus && statusOptions.length > 0 && (
        <select value={value.status} onChange={(e) => onChange({ ...value, status: e.target.value })}>
          <option value="">All status</option>
          {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      )}
      {showSbu && sbuOptions.length > 0 && (
        <select value={value.sbu} onChange={(e) => onChange({ ...value, sbu: e.target.value })}>
          <option value="">All SBUs</option>
          {sbuOptions.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      )}
      {hasActive && (
        <button type="button" className="btn-secondary btn-sm" onClick={() => onChange(emptyTableFilter)}>Clear</button>
      )}
    </div>
  );
}

function Dashboard({
  activePage, setActivePage, logout, contracts, vendors, monitoringContracts,
  loadingContracts, loadingVendors, loadingMonitoring, sbuUnits, setSbuUnits, fetchAllData,
  userRole, handleRoleChange
}) {
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [contractFilter, setContractFilter] = useState(emptyTableFilter);
  const [vendorFilter, setVendorFilter] = useState(emptyTableFilter);
  const [monitoringFilter, setMonitoringFilter] = useState(emptyTableFilter);
  const [emdFilter, setEmdFilter] = useState(emptyTableFilter);
  const [selectedDashboardFY, setSelectedDashboardFY] = useState(
    () => localStorage.getItem('rsmml_dashboard_fy') || getCurrentFY()
  );
  const [activeLedgerReport, setActiveLedgerReport] = useState(() => localStorage.getItem('rsmml_active_ledger') || null);

  useEffect(() => {
    localStorage.setItem('rsmml_dashboard_fy', selectedDashboardFY);
  }, [selectedDashboardFY]);

  const dashboardFYOptions = useMemo(() => buildFYOptions(contracts), [contracts]);

  const dashboardContracts = useMemo(
    () => filterByFY(contracts, selectedDashboardFY),
    [contracts, selectedDashboardFY]
  );

  const dashboardMonitoring = useMemo(
    () => filterByFY(monitoringContracts, selectedDashboardFY),
    [monitoringContracts, selectedDashboardFY]
  );

  const dashboardVendorCount = useMemo(() => {
    const names = new Set(dashboardContracts.map((c) => c.vendor_name).filter(Boolean));
    return names.size || (selectedDashboardFY === 'all' ? vendors.length : 0);
  }, [dashboardContracts, vendors.length, selectedDashboardFY]);

  const dashboardFYLabel = formatFYLabel(selectedDashboardFY);
  const dashboardFYBadge = selectedDashboardFY === 'all' ? 'All years' : formatFYShort(selectedDashboardFY);

  const sbuFilterOptions = useMemo(() => {
    const fromUnits = (sbuUnits || []).map((u) => u.name);
    const fromContracts = (contracts || []).map((c) => c.department || c.sbu).filter(Boolean);
    return [...new Set([...fromUnits, ...fromContracts])].sort();
  }, [sbuUnits, contracts]);

  const contractStatusOptions = useMemo(
    () => [...new Set((contracts || []).map((c) => c.contract_status).filter(Boolean))].sort(),
    [contracts]
  );

  const vendorStatusOptions = useMemo(
    () => [...new Set((vendors || []).map((v) => v.status || 'Active').filter(Boolean))].sort(),
    [vendors]
  );

  const filteredContracts = useMemo(() => {
    return (contracts || []).filter((c) => {
      if (contractFilter.status && c.contract_status !== contractFilter.status) return false;
      if (contractFilter.sbu && (c.department || c.sbu) !== contractFilter.sbu) return false;
      const hay = [
        c.contract_number,
        c.contract_title,
        c.department,
        c.sbu,
        c.dloa_no,
        c.vendor_name,
        c.contract_status,
        c.contract_type,
        c.nature_of_work
      ].join(' ');
      return textIncludes(hay, contractFilter.q);
    });
  }, [contracts, contractFilter]);

  const filteredVendors = useMemo(() => {
    return (vendors || []).filter((v) => {
      if (vendorFilter.status && (v.status || 'Active') !== vendorFilter.status) return false;
      const hay = [
        v.vendor_name,
        v.vendor_code,
        v.vendor_category,
        v.pan_number,
        v.gst_number,
        v.email,
        v.contact_person,
        v.phone
      ].join(' ');
      return textIncludes(hay, vendorFilter.q);
    });
  }, [vendors, vendorFilter]);

  const filteredMonitoring = useMemo(() => {
    return (monitoringContracts || []).filter((c) => {
      if (monitoringFilter.sbu && (c.department || c.sbu) !== monitoringFilter.sbu) return false;
      const hay = [
        c.contract_number,
        c.department,
        c.sbu,
        c.contract_status,
        c.vendor_name
      ].join(' ');
      return textIncludes(hay, monitoringFilter.q);
    });
  }, [monitoringContracts, monitoringFilter]);

  const emdRows = useMemo(() => {
    const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '—');
    const staticEmd = [
      { id: 'emd-02', contractNo: 'Contract-02', sbu: 'Corporate Office', vendor: 'MAA Aparna Enterprises', emdAmount: 240000, submittedOn: '21-09-2018', dueForRefund: '21-03-2019', status: 'Pending' },
      { id: 'emd-04', contractNo: 'Contract-04', sbu: 'SBU – Lignite', vendor: 'Parmar Techno Shop', emdAmount: 95000, submittedOn: '16-03-2019', dueForRefund: '16-09-2019', status: 'Refunded' },
      { id: 'emd-41', contractNo: 'Contract-41', sbu: 'Rock Phosphate', vendor: 'MAA Aparna Enterprises', emdAmount: 420000, submittedOn: '12-09-2019', dueForRefund: '12-03-2020', status: 'Pending' },
      { id: 'emd-13', contractNo: 'Contract-13', sbu: 'SBU – Gypsum', vendor: 'Rajputana Services Ltd', emdAmount: 110000, submittedOn: '15-11-2018', dueForRefund: '15-05-2019', status: 'In Process' },
      { id: 'emd-22', contractNo: 'Contract-22', sbu: 'Corporate Office', vendor: 'Aravalli Constructions', emdAmount: 350000, submittedOn: '26-12-2018', dueForRefund: '26-06-2019', status: 'Pending' }
    ];
    const staticNos = new Set(staticEmd.map((r) => r.contractNo));
    const dynamicEmd = (contracts || [])
      .filter((c) => c.contract_number && !staticNos.has(c.contract_number) && (Number(c.emd_amount_inr) > 0 || Number(c.retention_amount_inr) > 0))
      .map((c) => ({
        id: c._id || c.contract_number,
        contractNo: c.contract_number,
        sbu: c.department || '—',
        vendor: c.vendor_name || '—',
        emdAmount: Number(c.emd_amount_inr) || Number(c.retention_amount_inr) || 0,
        submittedOn: fmtDate(c.contract_date || c.start_date),
        dueForRefund: fmtDate(c.end_date),
        status: c.contract_status === 'Closed' || c.contract_status === 'Completed' ? 'Refunded' : 'Pending',
        contractRef: c
      }));
    return [...staticEmd, ...dynamicEmd];
  }, [contracts]);

  const emdStatusOptions = useMemo(
    () => [...new Set(emdRows.map((r) => r.status))].sort(),
    [emdRows]
  );

  const filteredEmdRows = useMemo(() => {
    return emdRows.filter((r) => {
      if (emdFilter.status && r.status !== emdFilter.status) return false;
      if (emdFilter.sbu && r.sbu !== emdFilter.sbu) return false;
      const hay = [r.contractNo, r.sbu, r.vendor, r.status, String(r.emdAmount)].join(' ');
      return textIncludes(hay, emdFilter.q);
    });
  }, [emdRows, emdFilter]);

  const formatInr = (n) => `₹ ${Number(n).toLocaleString('en-IN')}`;

  const emdStatusDot = (status) => {
    if (status === 'Refunded') return 'sd-green';
    if (status === 'In Process') return 'sd-blue';
    return 'sd-amber';
  };

  useEffect(() => {
    if (activeLedgerReport) {
      localStorage.setItem('rsmml_active_ledger', activeLedgerReport);
    } else {
      localStorage.removeItem('rsmml_active_ledger');
    }
  }, [activeLedgerReport]);

  useEffect(() => {
    if (activePage !== 'mis') {
      setActiveLedgerReport(null);
    }
  }, [activePage]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') { setShowSearch(false); setSearchQuery(''); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    window.__cmsContracts__ = contracts;
    window.__cmsVendors__ = vendors;
    window.__cmsFetchAll__ = fetchAllData;
  }, [contracts, vendors, fetchAllData]);

  useEffect(() => {
    if (activePage !== 'dashboard') return;
    if (typeof window.Chart === 'undefined') return;

    const TTip = { backgroundColor: 'rgba(13,27,62,.92)', titleFont: { size: 12, weight: '600' }, bodyFont: { size: 11.5 }, padding: 11, cornerRadius: 9, caretSize: 5 };
    const Chart = window.Chart;
    Chart.defaults.color = '#8A97B5';
    Chart.defaults.borderColor = '#E8ECF4';
    Chart.defaults.font.family = "'Outfit', sans-serif";

    const instances = [];
    const barFY = fyBarChartData(contracts, selectedDashboardFY);

    const barEl = document.getElementById('barChart');
    if (barEl) {
      const chart = new Chart(barEl, {
        type: 'bar',
        data: {
          labels: barFY.labels,
          datasets: [
            { label: 'Awarded', data: barFY.awarded, backgroundColor: 'rgba(26,86,219,.82)', borderRadius: 5, borderSkipped: false, barPercentage: .6 },
            { label: 'Closed', data: barFY.closed, backgroundColor: 'rgba(16,185,129,.72)', borderRadius: 5, borderSkipped: false, barPercentage: .6 },
            { label: 'Pending', data: barFY.pending, backgroundColor: 'rgba(245,158,11,.78)', borderRadius: 5, borderSkipped: false, barPercentage: .6 }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
          plugins: { legend: { labels: { font: { size: 10.5 }, boxWidth: 9, padding: 12, usePointStyle: true, pointStyleWidth: 8 } }, tooltip: TTip },
          scales: { x: { grid: { display: false }, ticks: { font: { size: 10 } } }, y: { grid: { color: 'rgba(0,0,0,0.04)', drawTicks: false }, ticks: { font: { size: 10 }, padding: 5 }, beginAtZero: true } }
        }
      });
      instances.push(chart);
    }

    const pieEl = document.getElementById('pieChart');
    const legEl = document.getElementById('pie-leg');
    if (pieEl && legEl) {
      const pl = ['Mining', 'Transportation', 'Manpower', 'Civil', 'Equip. AMC', 'Service'];
      const rawData = natureCounts(dashboardContracts);
      const sum = rawData.reduce((a, b) => a + b, 0) || 1;
      const pd = rawData.map((v) => Math.round((v / sum) * 100));
      const finalPd = sum > 0 ? pd : [0, 0, 0, 0, 0, 0];
      const pc = ['#1A56DB', '#F59E0B', '#10B981', '#EF4444', '#7C3AED', '#0EA5E9'];

      const chart = new Chart(pieEl, {
        type: 'pie',
        data: { labels: pl, datasets: [{ data: finalPd, backgroundColor: pc, borderWidth: 2.5, borderColor: '#fff', hoverOffset: 10 }] },
        options: {
          responsive: true, maintainAspectRatio: false, animation: { animateRotate: true, duration: 850 },
          plugins: { legend: { display: false }, tooltip: { ...TTip, callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed}%` } } }
        }
      });
      instances.push(chart);

      legEl.innerHTML = '';
      pl.forEach((l, i) => {
        legEl.innerHTML += `<div class="leg-item"><div class="leg-dot" style="background:${pc[i]}"></div><span class="leg-lbl">${l}</span><span class="leg-pct">${finalPd[i]}%</span></div>`;
      });
    }

    const hbarEl = document.getElementById('hbarChart');
    if (hbarEl) {
      const fallbackCounts = sbuCounts(dashboardContracts);

      const chart = new Chart(hbarEl, {
        type: 'bar',
        data: {
          labels: ['Corporate Office', 'Rock Phosphate', 'Lignite', 'Limestone', 'Gypsum'],
          datasets: [{
            label: 'Active Contracts', data: fallbackCounts,
            backgroundColor: ['rgba(26,86,219,.75)', 'rgba(16,185,129,.75)', 'rgba(245,158,11,.75)', 'rgba(239,68,68,.72)', 'rgba(124,58,237,.72)'],
            borderRadius: 5, borderSkipped: false, barPercentage: .6
          }]
        },
        options: {
          indexAxis: 'y', responsive: true, maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: TTip },
          scales: {
            x: { grid: { color: 'rgba(0,0,0,0.04)', drawTicks: false }, ticks: { font: { size: 10 }, padding: 4 }, beginAtZero: true },
            y: { grid: { display: false }, ticks: { font: { size: 10 }, padding: 4 } }
          }
        }
      });
      instances.push(chart);
    }

    const lineEl = document.getElementById('lineChart');
    if (lineEl) {
      const lineData = lineChartMonthlyData(dashboardContracts, selectedDashboardFY);
      const chart = new Chart(lineEl, {
        type: 'line',
        data: {
          labels: lineData.months,
          datasets: [
            { label: 'Contract Value (₹ Cr)', data: lineData.value, borderColor: '#1A56DB', backgroundColor: 'rgba(26,86,219,.08)', tension: .42, fill: true, pointRadius: 4, pointBackgroundColor: '#1A56DB', pointBorderColor: '#fff', pointBorderWidth: 2, pointHoverRadius: 6, borderWidth: 2.5 },
            { label: 'Payments Released (₹ Cr)', data: lineData.payments, borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,.06)', tension: .42, fill: true, pointRadius: 4, pointBackgroundColor: '#10B981', pointBorderColor: '#fff', pointBorderWidth: 2, pointHoverRadius: 6, borderWidth: 2.5 },
            { label: 'EMD Outstanding (₹ Cr)', data: lineData.emd, borderColor: '#F59E0B', backgroundColor: 'rgba(245,158,11,.05)', tension: .42, fill: true, pointRadius: 4, pointBackgroundColor: '#F59E0B', pointBorderColor: '#fff', pointBorderWidth: 2, pointHoverRadius: 6, borderWidth: 2, borderDash: [5, 3] }
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false },
          plugins: { legend: { labels: { font: { size: 10.5 }, boxWidth: 9, padding: 10, usePointStyle: true, pointStyleWidth: 8 } }, tooltip: TTip },
          scales: {
            x: { grid: { display: false }, ticks: { font: { size: 10 } } },
            y: { grid: { color: 'rgba(0,0,0,0.04)', drawTicks: false }, ticks: { font: { size: 10 }, padding: 5, callback: v => '₹' + v + 'Cr' }, beginAtZero: true }
          }
        }
      });
      instances.push(chart);
    }

    return () => {
      instances.forEach(chart => chart.destroy());
    };
  }, [activePage, contracts, vendors, selectedDashboardFY, dashboardContracts]);

  const openContract = (c, viewOnly = false) => {
    window.__cmsEditingContract = c || null;
    window.__cmsContractViewOnly = viewOnly;
    if (window.onOpenContract) window.onOpenContract(c || null, viewOnly);
    if (c) setTimeout(() => fillContractForm(c), 50);
    else setTimeout(() => clearContractForm(), 50);
    openModal('modal-contract');
  };

  // Open contract by number and display basic details via alert
  const openContractByNumber = (contractNo, fallback) => {
    const found = (contracts || []).find(c => c.contract_number === contractNo);
    const info = (found ? {
      sbu: found.department || '',
      vendor: found.vendor_name || '',
      dueDate: found.end_date ? new Date(found.end_date).toLocaleDateString() : '',
      status: found.contract_status || ''
    } : {
      sbu: fallback.sbu || fallback.department || '',
      vendor: fallback.vendor || fallback.vendor_name || '',
      dueDate: fallback.dueForRefund || '',
      status: fallback.status || ''
    });
    alert(`SBU: ${info.sbu}\nVendor: ${info.vendor}\nDue Date: ${info.dueDate}\nStatus: ${info.status}`);
  };

  const openVendor = (v, viewOnly = false) => {
    window.__cmsEditingVendor = v || null;
    window.__cmsVendorViewOnly = viewOnly;
    if (window.onOpenVendor) window.onOpenVendor(v || null, viewOnly);
    if (v) setTimeout(() => fillVendorForm(v), 50);
    else setTimeout(() => clearVendorForm(), 50);
    openModal('modal-vendor');
  };

  const openMonthly = (c) => {
    window.__cmsMonthlyContract = c || null;
    setTimeout(() => setupMonthlyContractSelect(contracts, c), 50);
    openModal('modal-monthly');
  };

  const [showNotifications, setShowNotifications] = useState(false);

  const searchPages = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'contracts', label: 'Contracts' },
    { id: 'vendors', label: 'Vendors' },
    { id: 'monitoring', label: 'Monitoring' },
    { id: 'mis', label: 'MIS Reports' },
    { id: 'calendar', label: 'Expiry Calendar' },
    { id: 'emd', label: 'EMD Tracker' },
    { id: 'units', label: 'SBU Units' }
  ];

  const filteredPages = searchQuery.trim() === ''
    ? []
    : searchPages.filter(p => p.label.toLowerCase().includes(searchQuery.toLowerCase()));

  const handleSelectPage = (pageId) => {
    setActivePage(pageId);
    setSearchQuery('');
    setShowSearch(false);
  };

  const downloadReport = (e, reportName) => {
    e.stopPropagation();
    console.log('Downloading report:', reportName);

    const formatDate = (dateStr) => {
      if (!dateStr) return '—';
      try {
        const d = new Date(dateStr);
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('en-IN');
      } catch (err) {
        return dateStr;
      }
    };

    const escapeCSV = (val) => {
      if (val === null || val === undefined) return '';
      let str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        str = str.replace(/"/g, '""');
        return `"${str}"`;
      }
      return str;
    };

    const makeCSV = (headers, rows) => {
      const headerLine = headers.map(escapeCSV).join(',');
      const rowLines = rows.map(row => headers.map(h => escapeCSV(row[h])).join(','));
      return [headerLine, ...rowLines].join('\n');
    };

    let csvContent;
    const normalizedReport = reportName.trim().toLowerCase();

    if (normalizedReport.includes('contract summary')) {
      const headers = [
        'Contract Number', 'Title', 'Vendor Name', 'SBU/Department', 'Project Name',
        'Type', 'Status', 'Priority', 'Risk Level', 'Contract Date', 'Start Date',
        'End Date', 'Period', 'Value (INR)', 'Paid Amount (INR)', 'Balance Amount (INR)',
        'Progress %', 'Location', 'Engineer-in-Charge'
      ];

      const rows = (contracts || []).map(c => ({
        'Contract Number': c.contract_number || '—',
        'Title': c.contract_title || '—',
        'Vendor Name': c.vendor_name || '—',
        'SBU/Department': c.department || '—',
        'Project Name': c.project_name || '—',
        'Type': c.contract_type || '—',
        'Status': c.contract_status || '—',
        'Priority': c.priority_level || '—',
        'Risk Level': c.risk_level || '—',
        'Contract Date': formatDate(c.contract_date),
        'Start Date': formatDate(c.start_date),
        'End Date': formatDate(c.end_date),
        'Period': c.period_of_contract || '—',
        'Value (INR)': c.contract_value_inr !== undefined ? c.contract_value_inr : 0,
        'Paid Amount (INR)': c.paid_amount_inr !== undefined ? c.paid_amount_inr : 0,
        'Balance Amount (INR)': c.balance_amount_inr !== undefined ? c.balance_amount_inr : 0,
        'Progress %': c.contract_progress_percent !== undefined ? c.contract_progress_percent : 0,
        'Location': c.site_location || '—',
        'Engineer-in-Charge': c.engineer_in_charge || '—'
      }));

      csvContent = makeCSV(headers, rows);

    } else if (normalizedReport.includes('vendor performance')) {
      const headers = [
        'Vendor Name', 'Vendor Code', 'Contact Person', 'Email', 'Phone',
        'Address', 'GST Number', 'PAN Number', 'Category', 'Performance Rating',
        'Total Contracts', 'Total Business Value (INR)', 'Status'
      ];

      let rows;
      if (vendors && vendors.length > 0) {
        rows = vendors.map(v => ({
          'Vendor Name': v.vendor_name || '—',
          'Vendor Code': v.vendor_code || '—',
          'Contact Person': v.contact_person || '—',
          'Email': v.email || '—',
          'Phone': v.phone || '—',
          'Address': v.address || '—',
          'GST Number': v.gst_number || '—',
          'PAN Number': v.pan_number || '—',
          'Category': v.vendor_category || '—',
          'Performance Rating': v.performance_rating !== undefined ? v.performance_rating : 0,
          'Total Contracts': v.total_contracts !== undefined ? v.total_contracts : 0,
          'Total Business Value (INR)': v.total_business_value !== undefined ? v.total_business_value : 0,
          'Status': v.status || 'Active'
        }));
      } else {
        const vendorMap = {};
        (contracts || []).forEach(c => {
          if (!c.vendor_name) return;
          if (!vendorMap[c.vendor_name]) {
            vendorMap[c.vendor_name] = {
              'Vendor Name': c.vendor_name,
              'Vendor Code': '—',
              'Contact Person': '—',
              'Email': '—',
              'Phone': '—',
              'Address': '—',
              'GST Number': '—',
              'PAN Number': '—',
              'Category': '—',
              'Performance Rating': c.quality_score || 0,
              'Total Contracts': 0,
              'Total Business Value (INR)': 0,
              'Status': 'Active'
            };
          }
          vendorMap[c.vendor_name]['Total Contracts'] += 1;
          vendorMap[c.vendor_name]['Total Business Value (INR)'] += (c.contract_value_inr || 0);
        });
        rows = Object.values(vendorMap);
      }

      csvContent = makeCSV(headers, rows);

    } else if (normalizedReport.includes('expiry') || normalizedReport.includes('renewal')) {
      const headers = [
        'Contract Number', 'Title', 'Vendor Name', 'SBU/Department', 'Start Date', 'End Date', 'Remaining Days', 'Status'
      ];

      const rows = (contracts || []).map(c => {
        let remainingDays = 'N/A';
        if (c.end_date) {
          const rem = Math.ceil((new Date(c.end_date) - new Date()) / (1000 * 60 * 60 * 24));
          remainingDays = isNaN(rem) ? 'N/A' : rem;
        }
        return {
          'Contract Number': c.contract_number || '—',
          'Title': c.contract_title || '—',
          'Vendor Name': c.vendor_name || '—',
          'SBU/Department': c.department || '—',
          'Start Date': formatDate(c.start_date),
          'End Date': formatDate(c.end_date),
          'Remaining Days': remainingDays,
          'Status': c.contract_status || '—'
        };
      });

      csvContent = makeCSV(headers, rows);

    } else if (normalizedReport.includes('emd')) {
      const headers = [
        'Contract Number', 'SBU/Department', 'Vendor Name', 'EMD Amount (INR)', 'Submitted On', 'Due for Refund', 'Status'
      ];

      const staticEmd = [
        { 'Contract Number': 'Contract-02', 'SBU/Department': 'Corporate Office', 'Vendor Name': 'MAA Aparna Enterprises', 'EMD Amount (INR)': 240000, 'Submitted On': '21-09-2018', 'Due for Refund': '21-03-2019', 'Status': 'Pending' },
        { 'Contract Number': 'Contract-04', 'SBU/Department': 'SBU – Lignite', 'Vendor Name': 'Parmar Techno Shop', 'EMD Amount (INR)': 95000, 'Submitted On': '16-03-2019', 'Due for Refund': '16-09-2019', 'Status': 'Refunded' },
        { 'Contract Number': 'Contract-41', 'SBU/Department': 'Rock Phosphate', 'Vendor Name': 'MAA Aparna Enterprises', 'EMD Amount (INR)': 420000, 'Submitted On': '12-09-2019', 'Due for Refund': '12-03-2020', 'Status': 'Pending' },
        { 'Contract Number': 'Contract-13', 'SBU/Department': 'SBU – Gypsum', 'Vendor Name': 'Rajputana Services Ltd', 'EMD Amount (INR)': 110000, 'Submitted On': '15-11-2018', 'Due for Refund': '15-05-2019', 'Status': 'In Process' },
        { 'Contract Number': 'Contract-22', 'SBU/Department': 'Corporate Office', 'Vendor Name': 'Aravalli Constructions', 'EMD Amount (INR)': 350000, 'Submitted On': '26-12-2018', 'Due for Refund': '26-06-2019', 'Status': 'Pending' }
      ];

      const dynamicEmd = (contracts || []).filter(c => c.retention_amount_inr > 0).map(c => ({
        'Contract Number': c.contract_number || '—',
        'SBU/Department': c.department || 'Corporate Office',
        'Vendor Name': c.vendor_name || '—',
        'EMD Amount (INR)': c.retention_amount_inr,
        'Submitted On': c.contract_date ? formatDate(c.contract_date) : formatDate(c.start_date),
        'Due for Refund': c.end_date ? formatDate(c.end_date) : 'N/A',
        'Status': c.contract_status === 'Closed' || c.contract_status === 'Completed' ? 'Refunded' : 'Pending'
      }));

      const rows = [...staticEmd, ...dynamicEmd];
      csvContent = makeCSV(headers, rows);

    } else if (normalizedReport.includes('monitoring')) {
      const headers = [
        'Contract Number', 'SBU/Department', 'Contract Date', 'Duration (Months)', 'Award Date', 'Date of Expiry', 'Progress %', 'Status'
      ];

      const rows = (monitoringContracts || []).map(c => ({
        'Contract Number': c.contract_number || '—',
        'SBU/Department': c.department || '—',
        'Contract Date': formatDate(c.contract_date),
        'Duration (Months)': c.contract_duration_months || c.period_of_contract || '—',
        'Award Date': formatDate(c.award_date),
        'Date of Expiry': formatDate(c.end_date),
        'Progress %': c.contract_progress_percent || 0,
        'Status': c.contract_status || '—'
      }));

      csvContent = makeCSV(headers, rows);

    } else if (normalizedReport.includes('sbu')) {
      const headers = [
        'SBU Unit Name', 'Address', 'Email', 'Phone', 'Total Contracts', 'Total Value (INR)'
      ];

      const rows = (sbuUnits || []).map(unit => {
        const matchedContracts = (contracts || []).filter(c => c.department && c.department.toLowerCase().includes(unit.name.toLowerCase()));
        const totalVal = matchedContracts.reduce((sum, c) => sum + (c.contract_value_inr || 0), 0);
        return {
          'SBU Unit Name': unit.name,
          'Address': unit.address || '—',
          'Email': unit.email || '—',
          'Phone': unit.phone || '—',
          'Total Contracts': matchedContracts.length,
          'Total Value (INR)': totalVal
        };
      });

      csvContent = makeCSV(headers, rows);

    } else {
      const headers = ['Contract Number', 'Title', 'Vendor Name', 'SBU/Department', 'Status', 'Value (INR)'];
      const rows = (contracts || []).map(c => ({
        'Contract Number': c.contract_number || '—',
        'Title': c.contract_title || '—',
        'Vendor Name': c.vendor_name || '—',
        'SBU/Department': c.department || '—',
        'Status': c.contract_status || '—',
        'Value (INR)': c.contract_value_inr || 0
      }));
      csvContent = makeCSV(headers, rows);
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${reportName.replace(/\s+/g, '_').toLowerCase()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div onClick={(e) => {
      // Close dropdowns when clicking elsewhere
      if (!e.target.closest('.nt-dropdown') && !e.target.closest('.bell-trigger')) {
        setShowNotifications(false);
      }
      if (!e.target.closest('input') && !e.target.closest('.search-trigger') && !e.target.closest('.search-modal-content')) {
        setShowSearch(false);
      }
    }}>
      {showSearch && (
        <div
          className="search-overlay"
          onClick={(e) => { e.stopPropagation(); setShowSearch(false); }}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(15, 23, 42, 0.6)', zIndex: 999999,
            display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
            paddingTop: '12vh', backdropFilter: 'blur(6px)'
          }}
        >
          <div
            className="search-modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#fff', width: '90%', maxWidth: '600px',
              borderRadius: '16px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              overflow: 'hidden', display: 'flex', flexDirection: 'column',
              animation: 'slideDown 0.2s ease-out forwards',
              border: '1px solid var(--border)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', padding: '16px 24px', borderBottom: '1px solid var(--border)' }}>
              <svg width={22} height={22} fill="none" stroke="var(--blue)" strokeWidth="2.5" viewBox="0 0 24 24" style={{ marginRight: '16px' }}><circle cx={11} cy={11} r={8} /><line x1={21} y1={21} x2="16.65" y2="16.65" /></svg>
              <input
                type="text"
                placeholder="Search pages (e.g. Dashboard, Contracts...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredPages.length > 0) {
                    handleSelectPage(filteredPages[0].id);
                  }
                }}
                style={{
                  flex: 1, border: 'none', fontSize: '18px', outline: 'none', color: 'var(--ink)',
                  background: 'transparent', padding: '8px 0'
                }}
                autoFocus
              />
              <div style={{ fontSize: '11px', padding: '4px 8px', background: 'var(--off)', border: '1px solid var(--border2)', borderRadius: '6px', color: 'var(--muted)', marginLeft: '12px', fontWeight: 600 }}>ESC</div>
            </div>

            <div style={{ padding: '12px 0', maxHeight: '400px', overflowY: 'auto' }}>
              <div style={{ padding: '8px 24px 12px', fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--muted)' }}>
                {searchQuery.trim() === '' ? 'Quick Links' : 'Search Results'}
              </div>
              {(searchQuery.trim() === '' ? searchPages.slice(0, 5) : filteredPages).length > 0 ? (
                (searchQuery.trim() === '' ? searchPages.slice(0, 5) : filteredPages).map((page, idx) => (
                  <div
                    key={page.id}
                    onClick={(e) => { e.stopPropagation(); handleSelectPage(page.id); }}
                    style={{
                      padding: '14px 24px', cursor: 'pointer', fontSize: '15px', color: 'var(--ink)',
                      display: 'flex', alignItems: 'center', transition: 'all 0.2s',
                      borderLeft: '3px solid transparent',
                      background: idx === 0 && searchQuery.trim() !== '' ? 'var(--blue-lt)' : 'transparent',
                      borderLeftColor: idx === 0 && searchQuery.trim() !== '' ? 'var(--blue)' : 'transparent'
                    }}
                    onMouseOver={(e) => { e.currentTarget.style.background = 'var(--blue-lt)'; e.currentTarget.style.borderLeftColor = 'var(--blue)'; }}
                    onMouseOut={(e) => { if (idx !== 0 || searchQuery.trim() === '') { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderLeftColor = 'transparent'; } }}
                  >
                    <svg width={18} height={18} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{ marginRight: '16px', color: idx === 0 && searchQuery.trim() !== '' ? 'var(--blue)' : 'var(--muted)' }}><polyline points="9 18 15 12 9 6" /></svg>
                    {page.label}
                  </div>
                ))
              ) : (
                <div style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--muted)', fontSize: '15px' }}>
                  No pages found matching "<strong style={{ color: 'var(--ink)' }}>{searchQuery}</strong>"
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <div id="app">
        {/* TOP NAV */}
        <nav className="topnav">
          <div className="tn-logo">
            <div className="tn-logo-mark">R</div>
            <div className="tn-logo-text">RSMML CMS<span>Contract Portal v2.0</span></div>
          </div>
          <div className="tn-sep" />
          <div className="tn-nav">
            <button className={`tn-link ${activePage === 'dashboard' ? 'active' : ''}`} onClick={() => setActivePage('dashboard')}>
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x={3} y={3} width={7} height={7} rx="1.5" /><rect x={14} y={3} width={7} height={7} rx="1.5" /><rect x={3} y={14} width={7} height={7} rx="1.5" /><rect x={14} y={14} width={7} height={7} rx="1.5" /></svg>
              Dashboard
            </button>
            <button className={`tn-link ${activePage === 'contracts' ? 'active' : ''}`} onClick={() => setActivePage('contracts')}>
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
              Contracts
            </button>
            <button className={`tn-link ${activePage === 'vendors' ? 'active' : ''}`} onClick={() => setActivePage('vendors')}>
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx={12} cy={8} r={4} /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg>
              Vendors
            </button>
            <button className={`tn-link ${activePage === 'monitoring' ? 'active' : ''}`} onClick={() => setActivePage('monitoring')}>
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>
              Monitoring
            </button>
            <button className={`tn-link ${activePage === 'mis' ? 'active' : ''}`} onClick={() => setActivePage('mis')}>
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><line x1={18} y1={20} x2={18} y2={10} /><line x1={12} y1={20} x2={12} y2={4} /><line x1={6} y1={20} x2={6} y2={14} /></svg>
              MIS Reports
            </button>
            <button className={`tn-link ${activePage === 'calendar' ? 'active' : ''}`} onClick={() => setActivePage('calendar')}>
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><rect x={3} y={4} width={18} height={18} rx={2} /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
              Expiry Calendar
            </button>
            <button className={`tn-link ${activePage === 'emd' ? 'active' : ''}`} onClick={() => setActivePage('emd')}>
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><line x1={12} y1={1} x2={12} y2={23} /><path d="M17 5H9.5a3.5 3.5 0 100 7h5a3.5 3.5 0 110 7H6" /></svg>
              EMD Tracker
            </button>
            <button className={`tn-link ${activePage === 'units' ? 'active' : ''}`} onClick={() => setActivePage('units')}>
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
              SBU Units
            </button>
          </div>
          <div className="tn-right">
            <div className="tn-link" style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--off)', border: '1.5px solid var(--border)', padding: '6px 10px', height: '32px', borderRadius: 'var(--r)', marginRight: '8px' }}>
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" style={{ width: '13px', height: '13px', color: 'var(--muted)' }}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
              <select
                value={userRole}
                onChange={(e) => handleRoleChange(e.target.value)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--ink2)',
                  fontFamily: "'Outfit', sans-serif",
                  fontSize: '12.5px',
                  fontWeight: '600',
                  outline: 'none',
                  cursor: 'pointer',
                  paddingRight: '14px',
                  appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6' fill='none' stroke='%238A97B5' stroke-width='1.8'><path d='M1 1l3.5 3.5L8 1'/></svg>")`,
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'right center',
                  backgroundSize: '8px 5px'
                }}
              >
                <option value="Admin">Admin</option>
                <option value="User">User</option>
              </select>
            </div>
            <div
              className="tn-icon bell-trigger"
              title="Notifications"
              onClick={(e) => { e.stopPropagation(); setShowNotifications(!showNotifications); }}
            >
              <svg width={13} height={13} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" /></svg>
              <div className="tn-dot" />

              {showNotifications && (
                <div className="nt-dropdown" onClick={(e) => e.stopPropagation()}>
                  <div className="nt-hdr">
                    <div className="nt-title">Notifications <span className="nt-badge-new">3 NEW</span></div>
                    <a href="#" className="nt-mark-read" onClick={(e) => { e.preventDefault(); }}>Mark all read</a>
                  </div>
                  <div className="nt-list">
                    <div className="nt-item" onClick={() => { setActivePage('calendar'); setShowNotifications(false); setTimeout(() => { const day = document.getElementById('cal-day-19'); if (day) { day.scrollIntoView({ behavior: 'smooth', block: 'center' }); day.style.background = 'rgba(26,86,219,0.1)'; setTimeout(() => { window.openModal('modal-action'); day.style.background = ''; }, 800); } }, 300); }}>
                      <div className="nt-icon-wrap" style={{ background: 'rgba(245,158,11,0.1)' }}>
                        <div className="nt-icon-dot" style={{ background: 'var(--amber)' }} />
                      </div>
                      <div className="nt-content">
                        <div className="nt-item-title">Contract Expiring Soon</div>
                        <div className="nt-item-desc">Contract #CON-2024-089 expires in 7 days. Renewal action required.</div>
                        <div className="nt-item-time">2 hours ago</div>
                      </div>
                      <div className="nt-unread-dot" />
                    </div>

                    <div className="nt-item">
                      <div className="nt-icon-wrap" style={{ background: 'rgba(239,68,68,0.1)' }}>
                        <div className="nt-icon-dot" style={{ background: 'var(--red)' }} />
                      </div>
                      <div className="nt-content">
                        <div className="nt-item-title">EMD Due</div>
                        <div className="nt-item-desc">Earnest Money Deposit for Vendor RJ-VEN-2201 is overdue by 3 days.</div>
                        <div className="nt-item-time">5 hours ago</div>
                      </div>
                      <div className="nt-unread-dot" />
                    </div>

                    <div className="nt-item">
                      <div className="nt-icon-wrap" style={{ background: 'rgba(26,86,219,0.1)' }}>
                        <div className="nt-icon-dot" style={{ background: 'var(--blue)' }} />
                      </div>
                      <div className="nt-content">
                        <div className="nt-item-title">MIS Report Ready</div>
                        <div className="nt-item-desc">Monthly MIS report for April 2025 has been generated and is ready.</div>
                        <div className="nt-item-time">1 day ago</div>
                      </div>
                      <div className="nt-unread-dot" />
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div
              className="tn-icon search-trigger"
              style={{ position: 'relative', cursor: 'pointer' }}
              onClick={(e) => { e.stopPropagation(); setShowSearch(!showSearch); }}
            >
              <svg width={13} height={13} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx={11} cy={11} r={8} /><line x1={21} y1={21} x2="16.65" y2="16.65" /></svg>
            </div>
            <button className="tn-link-danger" onClick={logout}>
              <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
              </svg>
              <span>Sign Out</span>
            </button>
          </div>
        </nav>
        {/* PAGE CONTAINER */}
        <div className="page-wrap">
          {/* ═══ DASHBOARD ═══ */}
          <div id="pg-dashboard" className={`page ${activePage === 'dashboard' ? 'active' : ''}`} style={{ display: activePage === 'dashboard' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
            <div className="dash-inner">
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexShrink: 0, gap: 16, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 2 }}>Home / Dashboard</div>
                  <div style={{ fontFamily: '"Playfair Display",serif', fontSize: 19, fontWeight: 700, color: 'var(--navy)' }}>Operations Dashboard</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--muted)', marginTop: 1 }}>Rajasthan State Mines &amp; Minerals Limited — {dashboardFYLabel}</div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 220 }}>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.05em' }}>Financial Year</label>
                  <select
                    value={selectedDashboardFY}
                    onChange={(e) => setSelectedDashboardFY(e.target.value)}
                    style={{
                      padding: '9px 12px',
                      border: '1.5px solid var(--border)',
                      borderRadius: 'var(--r)',
                      fontFamily: '"Outfit",sans-serif',
                      fontSize: 13,
                      fontWeight: 600,
                      color: 'var(--ink)',
                      background: 'var(--white)',
                      cursor: 'pointer',
                      outline: 'none'
                    }}
                  >
                    {dashboardFYOptions.map((fy) => (
                      <option key={fy} value={fy}>{formatFYLabel(fy)}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="kpi-row">
                <div className="kpi">
                  <div className="kpi-accent ka-blue" />
                  <div className="kpi-icon ki-blue"><svg width={17} height={17} fill="none" stroke="#1A56DB" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx={12} cy={8} r={4} /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg></div>
                  <div><div className="kpi-val" id="v1">{dashboardVendorCount}</div><div className="kpi-label">Registered Vendors</div><div className="kpi-delta kd-up">{dashboardFYBadge}</div></div>
                </div>
                <div className="kpi">
                  <div className="kpi-accent ka-green" />
                  <div className="kpi-icon ki-green"><svg width={17} height={17} fill="none" stroke="#10B981" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /></svg></div>
                  <div><div className="kpi-val" id="v2">{dashboardContracts.length}</div><div className="kpi-label">Registered Contracts</div><div className="kpi-delta kd-up">{dashboardFYBadge}</div></div>
                </div>
                <div className="kpi">
                  <div className="kpi-accent ka-amber" />
                  <div className="kpi-icon ki-amber"><svg width={17} height={17} fill="none" stroke="#F59E0B" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx={12} cy={12} r={10} /><polyline points="12 6 12 12 16 14" /></svg></div>
                  <div><div className="kpi-val" id="v3">{countContractsByStatus(dashboardContracts, ['Pending'])}</div><div className="kpi-label">Pending Contract</div><div className="kpi-delta kd-dn">{dashboardFYBadge}</div></div>
                </div>
                <div className="kpi">
                  <div className="kpi-accent ka-red" />
                  <div className="kpi-icon ki-red"><svg width={17} height={17} fill="none" stroke="#EF4444" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg></div>
                  <div><div className="kpi-val" id="v4">{dashboardMonitoring.length || countContractsByStatus(dashboardContracts, ['Under Monitoring', 'Monitoring'])}</div><div className="kpi-label">Contract Under Monitoring</div><div className="kpi-delta kd-nu">{dashboardFYBadge}</div></div>
                </div>
              </div>
              <div className="charts-grid">
                <div className="card">
                  <div className="card-head">
                    <div>
                      <div className="ch-title">Contract Activity by Financial Year</div>
                      <div className="ch-sub">Awarded · Closed · Pending — {dashboardFYLabel}</div>
                    </div><span className="ch-badge cbb">{dashboardFYBadge}</span>
                  </div>
                  <div className="chart-wrap"><canvas id="barChart" /></div>
                </div>
                <div className="card">
                  <div className="card-head">
                    <div>
                      <div className="ch-title">Nature of Work</div>
                      <div className="ch-sub">Contract distribution by category</div>
                    </div><span className="ch-badge cba">{dashboardFYBadge}</span>
                  </div>
                  <div className="pie-body">
                    <div className="pie-wrap"><canvas id="pieChart" /></div>
                    <div className="pie-legend" id="pie-leg" />
                  </div>
                </div>
                <div className="card">
                  <div className="card-head">
                    <div>
                      <div className="ch-title">Contracts by SBU Unit</div>
                      <div className="ch-sub">Active count per business unit</div>
                    </div><span className="ch-badge cbg">{dashboardFYBadge}</span>
                  </div>
                  <div className="chart-wrap"><canvas id="hbarChart" /></div>
                </div>
                <div className="card">
                  <div className="card-head">
                    <div>
                      <div className="ch-title">Contract Value Trend</div>
                      <div className="ch-sub">Value · Payments · EMD (₹ Cr)</div>
                    </div><span className="ch-badge cbv">{dashboardFYBadge}</span>
                  </div>
                  <div className="chart-wrap"><canvas id="lineChart" /></div>
                </div>
              </div>
            </div>
          </div>{/* /dashboard */}
          {/* ═══ CONTRACTS PAGE ═══ */}
          <div id="pg-contracts" className={`page ${activePage === 'contracts' ? 'active' : ''}`} style={{ display: activePage === 'contracts' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
            <div className="pg-inner">
              <div className="pg-hdr">
                <div>
                  <div className="pg-bc"><a onClick={() => setActivePage('dashboard')}>Home</a><span>/</span><span>Contracts</span></div>
                  <div className="pg-title">Contract Management</div>
                  <div className="pg-sub">View, add and manage all registered contracts</div>
                </div>
                <button className="btn-primary" onClick={() => openContract(null)}>
                  <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><line x1={12} y1={5} x2={12} y2={19} /><line x1={5} y1={12} x2={19} y2={12} /></svg>
                  Add Contract
                </button>
              </div>
              <div className="tbl-wrap">
                <div className="tbl-top">
                  <TableFilterBar
                    value={contractFilter}
                    onChange={setContractFilter}
                    placeholder="Filter by contract no, SBU, DLOA, vendor..."
                    statusOptions={contractStatusOptions}
                    sbuOptions={sbuFilterOptions}
                  />
                  <span className="tbl-filter-hint">
                    {loadingContracts ? '' : `${filteredContracts.length} of ${contracts.length}`}
                  </span>
                </div>
                <table>
                  <thead><tr><th>Status</th><th>SBU</th><th>Contract No</th><th>Contract Date</th><th>DLOA No</th><th>DLOA Date</th><th>Award Date</th><th>Action</th></tr></thead>
                  <tbody>
                    {loadingContracts ? (
                      <tr><td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted)' }}>Loading contracts...</td></tr>
                    ) : contracts.length === 0 ? (
                      <tr><td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted)' }}>No contracts found in database.</td></tr>
                    ) : filteredContracts.length === 0 ? (
                      <tr><td colSpan={8} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted)' }}>No contracts match your filters.</td></tr>
                    ) : filteredContracts.map((c, i) => (
                      <tr key={c._id || i}>
                        <td><span className={`status-dot ${c.contract_status === 'Active' || c.contract_status === 'Approved' ? 'sd-green' : c.contract_status === 'Pending' ? 'sd-amber' : 'sd-red'}`} /></td>
                        <td>{c.department || c.sbu || '—'}</td>
                        <td className="mono">{c.contract_number || c.contractNo || '—'}</td>
                        <td>{c.contract_date ? new Date(c.contract_date).toLocaleDateString('en-IN') : '—'}</td>
                        <td>{c.dloa_no || '—'}</td>
                        <td>{c.dloa_date ? new Date(c.dloa_date).toLocaleDateString('en-IN') : '—'}</td>
                        <td>{c.award_date ? new Date(c.award_date).toLocaleDateString('en-IN') : '—'}</td>
                        <td><span style={{ display: 'flex', gap: 6 }}>
                          <button className="btn-icon" onClick={() => openContract(c, true)} title="View"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx={12} cy={12} r={3} /></svg></button>
                          <button
                            className="btn-icon"
                            onClick={() => {
                              if (userRole !== 'Admin') {
                                alert('Permission Denied: Only Admin can update/edit contracts.');
                                return;
                              }
                              openContract(c, false);
                            }}
                            title="Edit"
                            style={{
                              opacity: userRole === 'Admin' ? 1 : 0.5,
                              cursor: userRole === 'Admin' ? 'pointer' : 'not-allowed'
                            }}
                          >
                            <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                          </button>
                        </span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>

              </div>
            </div>
          </div>{/* /contracts */}
          {/* ═══ VENDORS PAGE ═══ */}
          <div id="pg-vendors" className={`page ${activePage === 'vendors' ? 'active' : ''}`} style={{ display: activePage === 'vendors' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
            <div className="pg-inner">
              <div className="pg-hdr">
                <div>
                  <div className="pg-bc"><a onClick={() => setActivePage('dashboard')}>Home</a><span>/</span><span>Vendors</span></div>
                  <div className="pg-title">Vendor Directory</div>
                  <div className="pg-sub">{vendors.length} registered vendors across all SBU units</div>
                </div>
                <button className="btn-primary" onClick={() => openVendor(null)}>
                  <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><line x1={12} y1={5} x2={12} y2={19} /><line x1={5} y1={12} x2={19} y2={12} /></svg>
                  Add Vendor
                </button>
              </div>
              <div className="tbl-wrap">
                <div className="tbl-top">
                  <TableFilterBar
                    value={vendorFilter}
                    onChange={setVendorFilter}
                    placeholder="Filter by vendor name, PAN, GST, email..."
                    statusOptions={vendorStatusOptions}
                    showSbu={false}
                  />
                  <span className="tbl-filter-hint">
                    {loadingVendors ? '' : `${filteredVendors.length} of ${vendors.length}`}
                  </span>
                </div>
                <table>
                  <thead><tr><th>Status</th><th>Vendor Name</th><th>Description</th><th>PAN</th><th>GST</th><th>Action</th></tr></thead>
                  <tbody>
                    {loadingVendors ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted)' }}>Loading vendors...</td></tr>
                    ) : vendors.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted)' }}>No vendors found.</td></tr>
                    ) : filteredVendors.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted)' }}>No vendors match your filters.</td></tr>
                    ) : filteredVendors.map((v, i) => (
                      <tr key={v._id || i}>
                        <td><span className="status-dot sd-green" /></td>
                        <td style={{ fontWeight: 500, color: 'var(--ink)' }}>{v.vendor_name}</td>
                        <td>{v.vendor_category || '—'}</td>
                        <td className="mono">{v.pan_number || '—'}</td>
                        <td className="mono">{v.gst_number || '—'}</td>
                        <td><span style={{ display: 'flex', gap: 6 }}>
                          <button className="btn-icon" onClick={() => openVendor(v, true)} title="View"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx={12} cy={12} r={3} /></svg></button>
                          <button
                            className="btn-icon"
                            onClick={() => {
                              if (userRole !== 'Admin') {
                                alert('Permission Denied: Only Admin can update/edit vendors.');
                                return;
                              }
                              openVendor(v, false);
                            }}
                            title="Edit"
                            style={{
                              opacity: userRole === 'Admin' ? 1 : 0.5,
                              cursor: userRole === 'Admin' ? 'pointer' : 'not-allowed'
                            }}
                          >
                            <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                          </button>
                        </span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>

              </div>
            </div>
          </div>{/* /vendors */}
          {/* ═══ MONITORING PAGE ═══ */}
          <div id="pg-monitoring" className={`page ${activePage === 'monitoring' ? 'active' : ''}`} style={{ display: activePage === 'monitoring' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
            <div className="pg-inner">
              <div className="pg-hdr">
                <div>
                  <div className="pg-bc"><a onClick={() => setActivePage('dashboard')}>Home</a><span>/</span><span>Contract Details Monitoring</span></div>
                  <div className="pg-title">Initiated Contracts for Monitoring</div>
                  <div className="pg-sub">Contracts currently under active monitoring</div>
                </div>
                <button className="btn-primary" onClick={() => openMonthly(null)}>
                  <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><line x1={12} y1={5} x2={12} y2={19} /><line x1={5} y1={12} x2={19} y2={12} /></svg>
                  Enter Monthly Data
                </button>
              </div>
              <div className="tbl-wrap">
                <div className="tbl-top">
                  <TableFilterBar
                    value={monitoringFilter}
                    onChange={setMonitoringFilter}
                    placeholder="Filter by contract no, SBU..."
                    showStatus={false}
                    sbuOptions={sbuFilterOptions}
                  />
                  <span className="tbl-filter-hint">
                    {loadingMonitoring ? '' : `${filteredMonitoring.length} of ${monitoringContracts.length}`}
                  </span>
                </div>
                <table>
                  <thead><tr><th>Contract No</th><th>SBU</th><th>Contract Date</th><th>Duration (Months)</th><th>Award Date</th><th>Date of Expiry</th><th>Action</th></tr></thead>
                  <tbody>
                    {loadingMonitoring ? (
                      <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted)' }}>Loading...</td></tr>
                    ) : monitoringContracts.length === 0 ? (
                      <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted)' }}>No contracts under monitoring.</td></tr>
                    ) : filteredMonitoring.length === 0 ? (
                      <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted)' }}>No records match your filters.</td></tr>
                    ) : filteredMonitoring.map((c, i) => (
                      <tr key={c._id || i}>
                        <td className="mono">{c.contract_number || '—'}</td>
                        <td>{c.department || '—'}</td>
                        <td>{c.contract_date ? new Date(c.contract_date).toLocaleDateString('en-IN') : '—'}</td>
                        <td>{c.contract_duration_months || '—'}</td>
                        <td>{c.award_date ? new Date(c.award_date).toLocaleDateString('en-IN') : '—'}</td>
                        <td>{c.end_date ? new Date(c.end_date).toLocaleDateString('en-IN') : '—'}</td>
                        <td><span style={{ display: 'flex', gap: 6 }}>
                          <button className="btn-icon" onClick={() => openContract(c, true)} title="View"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx={12} cy={12} r={3} /></svg></button>
                          <button className="btn-icon" onClick={() => openMonthly(c)} title="Enter Data"><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><line x1={12} y1={5} x2={12} y2={19} /><line x1={5} y1={12} x2={19} y2={12} /></svg></button>
                        </span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>

              </div>
            </div>
          </div>{/* /monitoring */}
          {/* ═══ MIS REPORTS ═══ */}
          <div id="pg-mis" className={`page ${activePage === 'mis' ? 'active' : ''}`} style={{ display: activePage === 'mis' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
            {activeLedgerReport ? (
              <LedgerReport
                reportName={activeLedgerReport}
                onBack={() => setActiveLedgerReport(null)}
                contracts={contracts}
                vendors={vendors}
              />
            ) : (
              <div className="pg-inner">
                <div className="pg-hdr">
                  <div>
                    <div className="pg-bc"><a onClick={() => setActivePage('dashboard')}>Home</a><span>/</span><span>MIS Reports</span></div>
                    <div className="pg-title">MIS Reports</div>
                    <div className="pg-sub">Generate and download management information reports</div>
                  </div>
                </div>
                <div className="mis-grid">
                  <div className="mis-card" onClick={() => setActiveLedgerReport('Contract Summary')}><div className="mis-icon" style={{ background: 'rgba(26,86,219,.1)' }}><svg width={20} height={20} fill="none" stroke="#1A56DB" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1={9} y1={13} x2={15} y2={13} /><line x1={9} y1={17} x2={15} y2={17} /></svg></div><div className="mis-title">Contract Summary Report</div><div className="mis-desc">Summary of all contracts by SBU, status and financial year</div></div>
                  <div className="mis-card" onClick={() => setActiveLedgerReport('Vendor Performance')}><div className="mis-icon" style={{ background: 'rgba(16,185,129,.1)' }}><svg width={20} height={20} fill="none" stroke="#10B981" strokeWidth="1.8" viewBox="0 0 24 24"><line x1={18} y1={20} x2={18} y2={10} /><line x1={12} y1={20} x2={12} y2={4} /><line x1={6} y1={20} x2={6} y2={14} /></svg></div><div className="mis-title">Vendor Performance Report</div><div className="mis-desc">Vendor-wise contract activity and compliance metrics</div></div>
                  <div className="mis-card" onClick={() => setActiveLedgerReport('Expiry and Renewal')}><div className="mis-icon" style={{ background: 'rgba(245,158,11,.1)' }}><svg width={20} height={20} fill="none" stroke="#F59E0B" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx={12} cy={12} r={10} /><polyline points="12 6 12 12 16 14" /></svg></div><div className="mis-title">Expiry &amp; Renewal Report</div><div className="mis-desc">Contracts expiring in 30, 60, 90 days with renewal status</div></div>
                  <div className="mis-card" onClick={() => setActiveLedgerReport('EMD Outstanding')}><div className="mis-icon" style={{ background: 'rgba(124,58,237,.1)' }}><svg width={20} height={20} fill="none" stroke="#7C3AED" strokeWidth="1.8" viewBox="0 0 24 24"><line x1={12} y1={1} x2={12} y2={23} /><path d="M17 5H9.5a3.5 3.5 0 100 7h5a3.5 3.5 0 110 7H6" /></svg></div><div className="mis-title">EMD Outstanding Report</div><div className="mis-desc">Pending EMD refund status across all vendors and contracts</div></div>
                  <div className="mis-card" onClick={() => setActiveLedgerReport('Monitoring Progress')}><div className="mis-icon" style={{ background: 'rgba(239,68,68,.1)' }}><svg width={20} height={20} fill="none" stroke="#EF4444" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg></div><div className="mis-title">Monitoring Progress Report</div><div className="mis-desc">Monthly progress and achievement against schedule</div></div>
                  <div className="mis-card" onClick={() => setActiveLedgerReport('SBU Unit')}><div className="mis-icon" style={{ background: 'rgba(14,165,233,.1)' }}><svg width={20} height={20} fill="none" stroke="#0EA5E9" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx={9} cy={7} r={4} /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg></div><div className="mis-title">SBU Unit-wise Report</div><div className="mis-desc">Contracts and vendor activity broken down by each SBU</div></div>
                </div>
              </div>
            )}
          </div>{/* /mis */}
          {/* ═══ EXPIRY CALENDAR ═══ */}
          <div id="pg-calendar" className={`page ${activePage === 'calendar' ? 'active' : ''}`} style={{ display: activePage === 'calendar' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
            <div className="pg-inner">
              <div className="pg-hdr">
                <div>
                  <div className="pg-bc"><a onClick={() => setActivePage('dashboard')}>Home</a><span>/</span><span>Expiry Calendar</span></div>
                  <div className="pg-title">Contract Expiry Calendar</div>
                  <div className="pg-sub">May 2026 — Contracts expiring this month</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn-secondary btn-sm">‹ Previous</button>
                  <button className="btn-secondary btn-sm">Next ›</button>
                </div>
              </div>
              <div className="tbl-wrap" style={{ overflow: 'hidden' }}>
                <div className="cal-grid">
                  <div className="cal-hdr">Sun</div><div className="cal-hdr">Mon</div><div className="cal-hdr">Tue</div><div className="cal-hdr">Wed</div><div className="cal-hdr">Thu</div><div className="cal-hdr">Fri</div><div className="cal-hdr">Sat</div>
                  <div className="cal-cell" style={{ background: 'var(--off)' }} /><div className="cal-cell" style={{ background: 'var(--off)' }} /><div className="cal-cell" style={{ background: 'var(--off)' }} /><div className="cal-cell" style={{ background: 'var(--off)' }} />
                  <div className="cal-cell"><div className="cal-num">1</div></div>
                  <div className="cal-cell"><div className="cal-num">2</div></div>
                  <div className="cal-cell"><div className="cal-num">3</div></div>
                  <div className="cal-cell"><div className="cal-num">4</div></div>
                  <div className="cal-cell"><div className="cal-num">5</div></div>
                  <div className="cal-cell"><div className="cal-num">6</div></div>
                  <div className="cal-cell"><div className="cal-num">7</div></div>
                  <div className="cal-cell"><div className="cal-num">8</div></div>
                  <div className="cal-cell"><div className="cal-num">9</div></div>
                  <div className="cal-cell"><div className="cal-num">10</div><div className="cal-event">Contract-02 (Corp)</div></div>
                  <div className="cal-cell"><div className="cal-num">11</div></div>
                  <div className="cal-cell"><div className="cal-num">12</div><div className="cal-event">Contract-12 (Limestone)</div></div>
                  <div className="cal-cell"><div className="cal-num">13</div></div>
                  <div className="cal-cell"><div className="cal-num">14</div></div>
                  <div className="cal-cell"><div className="cal-num">15</div><div className="cal-event cal-event-blue">Contract-13 (Gypsum)</div><div className="cal-event">Contract-16 (Lignite)</div></div>
                  <div className="cal-cell"><div className="cal-num">16</div></div>
                  <div className="cal-cell"><div className="cal-num">17</div></div>
                  <div className="cal-cell"><div className="cal-num">18</div></div>
                  <div className="cal-cell" id="cal-day-19" style={{ position: 'relative' }} onClick={() => window.openModal('modal-action')}>
                    <div className="cal-num">19</div>
                    <div className="cal-event" style={{ background: 'rgba(245,158,11,0.15)', color: 'var(--amber)', cursor: 'pointer' }}>#CON-2024-089</div>
                  </div>
                  <div className="cal-cell"><div className="cal-num">20</div><div className="cal-event">Contract-22 (Corp)</div></div>
                  <div className="cal-cell"><div className="cal-num">21</div></div>
                  <div className="cal-cell"><div className="cal-num">22</div></div>
                  <div className="cal-cell"><div className="cal-num">23</div></div>
                  <div className="cal-cell"><div className="cal-num">24</div></div>
                  <div className="cal-cell"><div className="cal-num">25</div><div className="cal-event cal-event-blue">Contract-41 (Rock Ph.)</div></div>
                  <div className="cal-cell"><div className="cal-num">26</div></div>
                  <div className="cal-cell"><div className="cal-num">27</div></div>
                  <div className="cal-cell"><div className="cal-num">28</div></div>
                  <div className="cal-cell"><div className="cal-num">29</div></div>
                  <div className="cal-cell"><div className="cal-num">30</div></div>
                  <div className="cal-cell"><div className="cal-num">31</div></div>
                  <div className="cal-cell" style={{ background: 'var(--off)' }} /><div className="cal-cell" style={{ background: 'var(--off)' }} /><div className="cal-cell" style={{ background: 'var(--off)' }} />
                </div>
              </div>
            </div>
          </div>{/* /calendar */}
          {/* ═══ EMD TRACKER ═══ */}
          <div id="pg-emd" className={`page ${activePage === 'emd' ? 'active' : ''}`} style={{ display: activePage === 'emd' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
            <div className="pg-inner">
              <div className="pg-hdr">
                <div>
                  <div className="pg-bc"><a onClick={() => setActivePage('dashboard')}>Home</a><span>/</span><span>EMD Tracker</span></div>
                  <div className="pg-title">EMD Tracker</div>
                  <div className="pg-sub">Earnest Money Deposit status across all contracts</div>
                </div>
              </div>
              <div className="tbl-wrap">
                <div className="tbl-top">
                  <TableFilterBar
                    value={emdFilter}
                    onChange={setEmdFilter}
                    placeholder="Filter by contract no, vendor, SBU..."
                    statusOptions={emdStatusOptions}
                    sbuOptions={[...new Set(emdRows.map((r) => r.sbu))].sort()}
                  />
                  <span className="tbl-filter-hint">{`${filteredEmdRows.length} of ${emdRows.length}`}</span>
                </div>
                <table>
                  <thead><tr><th>Contract No</th><th>SBU</th><th>Vendor Name</th><th>EMD Amount (₹)</th><th>Submitted On</th><th>Due for Refund</th><th>Status</th></tr></thead>
                  <tbody>
                    {filteredEmdRows.length === 0 ? (
                      <tr><td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: 'var(--muted)' }}>No EMD records match your filters.</td></tr>
                    ) : filteredEmdRows.map((r) => (
                      <tr key={r.id}>
                        <td
                          className="mono clickable"
                          onClick={() => {
                            const found = r.contractRef || contracts.find((c) => c.contract_number === r.contractNo);
                            if (found) openContract(found, true);
                            else openContractByNumber(r.contractNo, { sbu: r.sbu, vendor: r.vendor, emdAmount: r.emdAmount, submittedOn: r.submittedOn, dueForRefund: r.dueForRefund, status: r.status });
                          }}
                        >
                          {r.contractNo}
                        </td>
                        <td>{r.sbu}</td>
                        <td>{r.vendor}</td>
                        <td style={{ fontFamily: '"DM Mono",monospace' }}>{formatInr(r.emdAmount)}</td>
                        <td>{r.submittedOn}</td>
                        <td>{r.dueForRefund}</td>
                        <td><span className={`status-dot ${emdStatusDot(r.status)}`} style={{ marginRight: 6 }} />{r.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

              </div>
            </div>
          </div>{/* /emd */}
          {/* ═══ SBU UNITS ═══ */}
          <div id="pg-units" className={`page ${activePage === 'units' ? 'active' : ''}`} style={{ display: activePage === 'units' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
            <div className="pg-inner">
              <div className="pg-hdr">
                <div>
                  <div className="pg-bc"><a onClick={() => setActivePage('dashboard')}>Home</a><span>/</span><span>SBU Units</span></div>
                  <div className="pg-title">Strategic Business Units</div>
                  <div className="pg-sub">{sbuUnits.length} active SBU units under RSMML</div>
                </div>
                <button className="btn-primary" onClick={() => {
                  window.__openAddSBUModal__ && window.__openAddSBUModal__();
                }}>
                  <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><line x1={12} y1={5} x2={12} y2={19} /><line x1={5} y1={12} x2={19} y2={12} /></svg>
                  Add Unit
                </button>
              </div>
              <div className="tbl-wrap">
                <table>
                  <thead><tr><th>#</th><th>SBU</th><th>SBU Address</th><th>Email ID</th><th>Phone No</th><th>Action</th></tr></thead>
                  <tbody>
                    {sbuUnits.map((u, i) => (
                      <tr key={i}>
                        <td>{i + 1}</td>
                        <td style={{ fontWeight: 600, color: 'var(--ink)' }}>{u.name}</td>
                        <td>{u.address}</td>
                        <td style={{ fontSize: 12, color: 'var(--blue)' }}>{u.email || '—'}</td>
                        <td className="mono">{u.phone || '—'}</td>
                         <td>
                           <span style={{ display: 'flex', gap: 6 }}>
                             <button
                               className="btn-icon"
                               title="Edit"
                               onClick={() => {
                                 if (userRole !== 'Admin') {
                                   alert('Permission Denied: Only Admin can update/edit SBU units.');
                                   return;
                                 }
                                 window.openSBUModal(u.name, u.address, u.email, u.phone, i);
                               }}
                               style={{
                                 opacity: userRole === 'Admin' ? 1 : 0.5,
                                 cursor: userRole === 'Admin' ? 'pointer' : 'not-allowed'
                               }}
                             >
                               <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                             </button>
                             <button
                               className="btn-icon"
                               title="Delete"
                               onClick={() => {
                                 if (userRole !== 'Admin') {
                                   alert('Permission Denied: Only Admin can delete SBU units.');
                                   return;
                                 }
                                 if (window.confirm(`Are you sure you want to delete SBU Unit "${u.name}"?`)) {
                                   setSbuUnits((prev) => prev.filter((_, idx) => idx !== i));
                                 }
                               }}
                               style={{
                                 color: 'var(--red)',
                                 opacity: userRole === 'Admin' ? 1 : 0.5,
                                 cursor: userRole === 'Admin' ? 'pointer' : 'not-allowed'
                               }}
                             >
                               <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                             </button>
                           </span>
                         </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

              </div>
            </div>
          </div>{/* /units */}
        </div>{/* /page-wrap */}
      </div>

    </div>
  );
}

function Modals({ contracts, vendors, fetchAllData, sbuUnits, setSbuUnits, userRole }) {
  const [participants, setParticipants] = React.useState([]);
  const [selectedTenderer, setSelectedTenderer] = React.useState('');
  const [newParticipant, setNewParticipant] = React.useState({ name: '', bid: '' });
  const [showAddParticipant, setShowAddParticipant] = React.useState(false);
  const [participantSuggestions, setParticipantSuggestions] = React.useState([]);
  const [showParticipantSuggestions, setShowParticipantSuggestions] = React.useState(false);
  const [suggestHighlight, setSuggestHighlight] = React.useState(-1);
  const [suggestLoading, setSuggestLoading] = React.useState(false);
  const participantSearchTimer = useRef(null);
  const participantSuggestBlurTimer = useRef(null);
  const [unitForm, setUnitForm] = React.useState({ name: '', address: '', email: '', phone: '' });
  const [editingUnitIndex, setEditingUnitIndex] = React.useState(null);
  const [activeContractTab, setActiveContractTab] = React.useState('ct1');
  const [activeEditingContract, setActiveEditingContract] = React.useState(null);
  const [activeEditingVendor, setActiveEditingVendor] = React.useState(null);
  const [viewOnly, setViewOnly] = React.useState(false);
  const [contractPeriodMonths, setContractPeriodMonths] = React.useState(0);
  const [contractNature, setContractNature] = React.useState('Man Power');
  const [scheduleEntries, setScheduleEntries] = React.useState([]);

  // ── Proper schedule templates keyed by Nature of Contract ──────────────────
  const scheduleTemplates = {
    'Man Power': [
      'Mobilization of manpower — recruitment screening, documentation & induction training',
      'Deployment of manpower at designated work sites; attendance & biometric system setup',
      'First monthly review — attendance audit, performance check & KPI baseline establishment',
      'Skill assessment & on-the-job training; statutory compliance verification (ESI / PF)',
      'Manpower strength optimization — gap analysis & additional deployment if required',
      'Half-yearly performance appraisal & compliance audit; salary reconciliation review',
      'Rotation of duty assignments & domain-specific refresher training sessions',
      'Third-quarter headcount review — retention analysis & grievance redressal drive',
      'Statutory compliance audit — wage registers, ESI / PF challan & labour license renewal',
      'Performance enhancement plan implementation; supervisory effectiveness review',
      'Pre-closure documentation — service records, attendance logs & HR compliance check',
      'Final performance evaluation, staff handover formalities & contract closure report',
    ],
    'Mining': [
      'Site mobilization — machinery deployment, safety induction & statutory clearances',
      'Topsoil stripping & overburden removal; haul road construction & mine dewatering',
      'Drilling & blasting operations — Phase 1; ore identification, sampling & assay',
      'Ore extraction & primary crushing — Phase 1; stockpile management & weighbridge setup',
      'Haul road maintenance, drainage works & first slope stability monitoring cycle',
      'Environmental & safety compliance audit — half-yearly review; dust & noise mitigation',
      'Drilling & blasting operations — Phase 2; second ore bench development',
      'Ore extraction & stockpiling — Phase 2; weighbridge reconciliation & grade control',
      'Geotechnical review — slope stability, subsidence monitoring & dewatering operations',
      'Equipment maintenance drive & downtime reduction initiative; production target review',
      'Operational audit — extraction volumes, safety incident log & compliance status',
      'Progressive mine restoration, site cleanup, void filling & contract closure report',
    ],
    'Transportation': [
      'Fleet mobilization — vehicle fitness certification, route survey & driver induction',
      'Trial runs on all designated routes; GPS tracking activation & trip logging setup',
      'Regular transportation operations — Route A; daily trip report system commissioning',
      'Route B operations activated; fuel consumption monitoring & Quarter 1 performance review',
      'First preventive maintenance cycle — tyres, brakes, engine oil & load compliance check',
      'Half-yearly audit — tonnage records, trip registers, fuel consumption & SLA review',
      'Peak-load logistics planning — additional fleet deployment & route capacity assessment',
      'Driver safety refresher training & defensive driving certification renewal',
      'Route optimization review — cost-per-tonne analysis & alternate route feasibility',
      'Emergency logistics protocol drill; vehicle breakdown response time review',
      'Pre-closure fleet inspection — mechanical condition documentation & insurance renewal',
      'Final trip reconciliation, trip register audit & contract completion report submission',
    ],
    'Civil': [
      'Site survey & layout marking; resource mobilization & temporary facility setup',
      'Foundation excavation & earthwork; soil testing, compaction & anti-termite treatment',
      'Reinforcement (rebar) work & concrete pouring — foundation raft / footing level',
      'Column & beam construction — ground floor; shuttering, casting & de-shuttering cycle',
      'Brickwork & masonry — ground floor; lintel casting, window frame & door frame fixing',
      'Mid-term structural quality audit — cube test results, alignment & safety inspection',
      'Slab casting — first floor level; curing schedule & post-pour crack inspection',
      'Plastering, external cement rendering & waterproofing of roof slab',
      'Electrical conduit laying, plumbing rough-in & HVAC duct installation',
      'Flooring & wall tiling; internal painting — first & second coat application',
      'Final painting, fixtures installation, sanitary fittings & snag list preparation',
      'Snag list closure, final quality inspection, authority approvals & handover certificate',
    ],
    'Equipment AMC': [
      'Baseline inspection — comprehensive health assessment of all AMC equipment; defect logging',
      'Preventive maintenance cycle 1 — mechanical systems (lubrication, alignment, wear parts)',
      'Preventive maintenance cycle 1 — electrical & control systems (panels, sensors, wiring)',
      'Calibration & performance testing post-PM cycle 1; Quarter 1 equipment health report',
      'Corrective maintenance for reported breakdowns; critical spare parts replenishment',
      'Mid-term AMC audit — equipment availability %, MTTR, MTBF & downtime root-cause analysis',
      'Preventive maintenance cycle 2 — mechanical systems; updated maintenance log submission',
      'Preventive maintenance cycle 2 — electrical & instrumentation systems check',
      'Annual overhaul of critical equipment — strip-down inspection, rebuild & load testing',
      'Post-overhaul performance verification, safety certification & operator sign-off',
      'Documentation audit — maintenance work orders, spares consumption & warranty records',
      'End-of-contract equipment condition assessment; handover report & future recommendations',
    ],
    'Service': [
      'Contract commencement — team mobilization, scope alignment & SLA / KPI finalization',
      'Service delivery initiation; baseline KPI measurement & reporting dashboard setup',
      'First monthly performance review — service quality, SLA adherence & issue resolution log',
      'Process optimization & workflow improvement based on Month 3 feedback & observations',
      'Stakeholder feedback survey & quality assurance audit; corrective action plan issuance',
      'Half-yearly service review — SLA compliance, escalation trends & cost variance analysis',
      'Service continuity planning; resource review & surge-demand capacity assessment',
      'Quality assurance deep-dive — documentation accuracy, SOPs & data integrity check',
      'Third quarterly performance review — improvement plan implementation vs. actuals',
      'Escalation resolution drive; service enhancement initiatives & client satisfaction review',
      'Pre-closure audit — final documentation, data handover preparation & exit checklist',
      'Contract closure — final performance report, knowledge transfer session & formal sign-off',
    ],
  };

  // Continuation label for months beyond the 12-entry template
  const continuationLabel = (nature, monthNum) => {
    const map = {
      'Man Power': `Ongoing manpower deployment — attendance audit, wage compliance & monthly performance review`,
      'Mining': `Ongoing ore extraction operations — production monitoring, safety audit & environmental compliance`,
      'Transportation': `Ongoing transportation operations — trip monitoring, vehicle PM & SLA performance review`,
      'Civil': `Ongoing construction activities — quality checks, progress monitoring & site safety audit`,
      'Equipment AMC': `Scheduled preventive maintenance & breakdown response — equipment health monitoring & log update`,
      'Service': `Ongoing service delivery — SLA monitoring, quality audit & continuous improvement drive`,
    };
    const base = map[nature] || 'Ongoing contract activities — progress review & compliance monitoring';
    return base;
  };

  // Build schedule array for a given nature + month count
  const generateScheduleForNature = (nature, months) => {
    const template = scheduleTemplates[nature] || scheduleTemplates['Service'];
    return Array.from({ length: months }, (_, i) =>
      i < template.length ? template[i] : continuationLabel(nature, i + 1)
    );
  };

  // Helper: parse a period string like "12 months" → 12
  const parsePeriodMonths = (val) => {
    if (!val) return 0;
    const num = parseInt(val, 10);
    return isNaN(num) ? 0 : Math.min(Math.max(num, 0), 120);
  };

  const handleNatureChange = (e) => {
    const nature = e.target.value;
    setContractNature(nature);
    if (contractPeriodMonths > 0) {
      setScheduleEntries(generateScheduleForNature(nature, contractPeriodMonths));
    }
  };

  const handlePeriodChange = (e) => {
    const val = e.target.value;
    // propagate change to hidden DOM input that modalHelpers.js reads
    const hiddenInput = document.getElementById('contract-period-input');
    if (hiddenInput) hiddenInput.value = val;
    const months = parsePeriodMonths(val);
    setContractPeriodMonths(months);
    if (months > 0) {
      setScheduleEntries(generateScheduleForNature(contractNature, months));
    } else {
      setScheduleEntries([]);
    }
  };

  const viewValueStyle = {
    padding: '8px 12px',
    background: 'var(--off)',
    border: '1.5px solid var(--border)',
    borderRadius: 'var(--r)',
    fontFamily: '"Outfit",sans-serif',
    fontSize: '13px',
    color: 'var(--ink)',
    fontWeight: '500',
    minHeight: '38px',
    display: 'flex',
    alignItems: 'center'
  };

  // React states to track contract & corrigendum documents
  const [contractDoc, setContractDoc] = React.useState({ url: '', name: '' });
  const [corrigendumDoc, setCorrigendumDoc] = React.useState({ url: '', name: '' });
  const [dloaDoc, setDloaDoc] = React.useState({ url: '', name: '' });
  const [otherDoc, setOtherDoc] = React.useState({ url: '', name: '' });
  const [uploadingContract, setUploadingContract] = React.useState(false);
  const [uploadingCorrigendum, setUploadingCorrigendum] = React.useState(false);
  const [uploadingDloa, setUploadingDloa] = React.useState(false);
  const [uploadingOther, setUploadingOther] = React.useState(false);

  React.useEffect(() => {
    if (activeEditingContract) {
      localStorage.setItem('rsmml_active_contract_tab', activeContractTab);
    }
  }, [activeContractTab, activeEditingContract]);

  React.useEffect(() => {
    window.resetContractTab = () => setActiveContractTab('ct1');
    window.openModal = openModal;
    
    const originalCloseModal = closeModal;
    
    const persistModalState = (modalId, editingObj, viewOnlyVal, activeTabId) => {
      if (modalId) {
        localStorage.setItem('rsmml_open_modal', modalId);
        localStorage.setItem('rsmml_modal_view_only', viewOnlyVal ? 'true' : 'false');
        if (modalId === 'modal-contract') {
          localStorage.setItem('rsmml_editing_contract', JSON.stringify(editingObj));
          localStorage.setItem('rsmml_active_contract_tab', activeTabId || 'ct1');
        } else if (modalId === 'modal-vendor') {
          localStorage.setItem('rsmml_editing_vendor', JSON.stringify(editingObj));
        }
      } else {
        localStorage.removeItem('rsmml_open_modal');
        localStorage.removeItem('rsmml_modal_view_only');
        localStorage.removeItem('rsmml_editing_contract');
        localStorage.removeItem('rsmml_editing_vendor');
        localStorage.removeItem('rsmml_active_contract_tab');
        localStorage.removeItem('rsmml_draft_contract');
        localStorage.removeItem('rsmml_draft_vendor');
      }
    };

    window.closeModal = (id) => {
      if (id === 'modal-contract') setActiveEditingContract(null);
      if (id === 'modal-vendor') setActiveEditingVendor(null);
      persistModalState(null);
      if (originalCloseModal) originalCloseModal(id);
    };

    window.onOpenContract = (c, isViewOnly) => {
      setActiveEditingContract(c);
      setViewOnly(!!isViewOnly);
      persistModalState('modal-contract', c, !!isViewOnly, activeContractTab);

      if (c) {
        // Parse period
        const periodStr = c.period_of_contract || '';
        const months = parsePeriodMonths(periodStr);
        setContractPeriodMonths(months);

        // Get nature
        let natureVal = '';
        if (c.contract_title && c.contract_title.endsWith(' Contract')) {
          natureVal = c.contract_title.replace(' Contract', '');
        } else if (c.nature_of_work) {
          natureVal = c.nature_of_work;
        } else {
          natureVal = 'Service';
        }
        setContractNature(natureVal);

        // Get schedule entries
        if (c.tentative_schedule && Array.isArray(c.tentative_schedule) && c.tentative_schedule.length > 0) {
          setScheduleEntries(c.tentative_schedule);
        } else {
          // Fallback to legacy slab1-slab5 or generate
          const legacy = [c.slab1, c.slab2, c.slab3, c.slab4, c.slab5].filter(Boolean);
          if (legacy.length > 0) {
            const entries = Array.from({ length: months }, (_, idx) => legacy[idx] || '');
            setScheduleEntries(entries);
          } else {
            setScheduleEntries(generateScheduleForNature(natureVal, months));
          }
        }
      } else {
        setContractPeriodMonths(0);
        setContractNature('Man Power');
        setScheduleEntries([]);
      }

      setParticipants(c?.tender_participants || []);
      setSelectedTenderer(c?.vendor_name || '');
      setShowAddParticipant(false);
      setNewParticipant({ name: '', bid: '' });
      setParticipantSuggestions([]);
      setShowParticipantSuggestions(false);
      setSuggestHighlight(-1);
      setContractDoc({ url: c?.contract_document_url || '', name: c?.contract_document_name || '' });
      setCorrigendumDoc({ url: c?.corrigendum_document_url || '', name: c?.corrigendum_document_name || '' });
      setDloaDoc({ url: c?.dloa_document_url || '', name: c?.dloa_document_name || '' });
      setOtherDoc({ url: c?.other_document_url || '', name: c?.other_document_name || '' });
    };
    window.onOpenVendor = (v, isViewOnly) => {
      setActiveEditingVendor(v);
      setViewOnly(!!isViewOnly);
      persistModalState('modal-vendor', v, !!isViewOnly, null);
    };

    window.__openAddSBUModal__ = () => {
      setUnitForm({ name: '', address: '', email: '', phone: '' });
      setEditingUnitIndex(null);
      openModal('modal-unit');
    };
    window.openSBUModal = (name, address, email, phone, index) => {
      setUnitForm({ name: name || '', address: address || '', email: email || '', phone: phone || '' });
      setEditingUnitIndex(index !== undefined ? index : null);
      openModal('modal-unit');
    };

    // Keep React states in sync with native form-filling helper (modalHelpers.js)
    window.updateContractDocsUI = (cUrl, cName, corrUrl, corrName, dloaUrl, dloaName, otherUrl, otherName) => {
      setContractDoc({ url: cUrl, name: cName });
      setCorrigendumDoc({ url: corrUrl, name: corrName });
      setDloaDoc({ url: dloaUrl || '', name: dloaName || '' });
      setOtherDoc({ url: otherUrl || '', name: otherName || '' });
    };

    // Auto-save form inputs to drafts dynamically on typing
    const saveDrafts = () => {
      const contractModal = document.getElementById('modal-contract');
      if (contractModal && contractModal.classList.contains('open')) {
        const isView = localStorage.getItem('rsmml_modal_view_only') === 'true';
        if (!isView) {
          const payload = readContractForm();
          if (payload) {
            localStorage.setItem('rsmml_draft_contract', JSON.stringify(payload));
          }
        }
      }
      const vendorModal = document.getElementById('modal-vendor');
      if (vendorModal && vendorModal.classList.contains('open')) {
        const isView = localStorage.getItem('rsmml_modal_view_only') === 'true';
        if (!isView) {
          const payload = readVendorForm();
          if (payload) {
            localStorage.setItem('rsmml_draft_vendor', JSON.stringify(payload));
          }
        }
      }
    };

    document.addEventListener('input', saveDrafts);
    document.addEventListener('change', saveDrafts);

    // Initial restore logic from localStorage on page mount
    const savedOpenModal = localStorage.getItem('rsmml_open_modal');
    const savedViewOnly = localStorage.getItem('rsmml_modal_view_only') === 'true';
    
    if (savedOpenModal === 'modal-contract') {
      const contractStr = localStorage.getItem('rsmml_editing_contract');
      const contract = contractStr ? JSON.parse(contractStr) : null;
      const savedTab = localStorage.getItem('rsmml_active_contract_tab') || 'ct1';
      
      setActiveEditingContract(contract);
      setViewOnly(savedViewOnly);
      setActiveContractTab(savedTab);
      
      setTimeout(() => {
        if (window.onOpenContract) window.onOpenContract(contract, savedViewOnly);
        openModal('modal-contract');
        const draftStr = localStorage.getItem('rsmml_draft_contract');
        if (draftStr && !savedViewOnly) {
          fillContractForm(JSON.parse(draftStr));
        } else if (contract) {
          fillContractForm(contract);
        }
      }, 100);
    } else if (savedOpenModal === 'modal-vendor') {
      const vendorStr = localStorage.getItem('rsmml_editing_vendor');
      const vendor = vendorStr ? JSON.parse(vendorStr) : null;
      
      setActiveEditingVendor(vendor);
      setViewOnly(savedViewOnly);
      
      setTimeout(() => {
        openModal('modal-vendor');
        const draftStr = localStorage.getItem('rsmml_draft_vendor');
        if (draftStr && !savedViewOnly) {
          fillVendorForm(JSON.parse(draftStr));
        } else if (vendor) {
          fillVendorForm(vendor);
        }
      }, 100);
    }

    return () => {
      document.removeEventListener('input', saveDrafts);
      document.removeEventListener('change', saveDrafts);
      window.updateContractDocsUI = null;
      window.onOpenContract = null;
      window.onOpenVendor = null;
      window.closeModal = originalCloseModal;
    };
  }, []);

  const docFieldMap = {
    contract: { urlId: 'contract-doc-url-input', nameId: 'contract-doc-name-input', fileId: 'contract-doc-file-input', setDoc: setContractDoc },
    corrigendum: { urlId: 'corrigendum-doc-url-input', nameId: 'corrigendum-doc-name-input', fileId: 'corrigendum-doc-file-input', setDoc: setCorrigendumDoc },
    dloa: { urlId: 'dloa-doc-url-input', nameId: 'dloa-doc-name-input', fileId: 'dloa-doc-file-input', setDoc: setDloaDoc },
    other: { urlId: 'other-doc-url-input', nameId: 'other-doc-name-input', fileId: 'other-doc-file-input', setDoc: setOtherDoc }
  };

  const handleFileUpload = async (event, type) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('document', file);
    const fields = docFieldMap[type];
    if (!fields) return;

    const setUploading = {
      contract: setUploadingContract,
      corrigendum: setUploadingCorrigendum,
      dloa: setUploadingDloa,
      other: setUploadingOther
    }[type];

    setUploading(true);
    try {
      const res = await contractsApi.uploadDoc(formData);
      const { url, name } = res.data;
      const docInput = document.getElementById(fields.urlId);
      const docNameInput = document.getElementById(fields.nameId);
      if (docInput) docInput.value = url;
      if (docNameInput) docNameInput.value = name;
      fields.setDoc({ url, name });
    } catch (err) {
      console.error(`Error uploading ${type} document:`, err);
      alert(`Failed to upload document. Please try again.`);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveFile = (type) => {
    const fields = docFieldMap[type];
    if (!fields) return;
    const docInput = document.getElementById(fields.urlId);
    const docNameInput = document.getElementById(fields.nameId);
    const fileInput = document.getElementById(fields.fileId);
    if (docInput) docInput.value = '';
    if (docNameInput) docNameInput.value = '';
    if (fileInput) fileInput.value = '';
    fields.setDoc({ url: '', name: '' });
  };

  const renderDocUploadBlock = ({ label, doc, uploading, fileInputId, type, emptyLabel }) => {
    if (uploading) {
      return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 20px', border: '1.5px dashed var(--blue)', borderRadius: 'var(--r-md)', background: 'rgba(26,86,219,0.02)', minHeight: '100px' }}>
          <div className="spinner" style={{ marginBottom: 12 }} />
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--blue)' }}>Uploading {label}...</div>
        </div>
      );
    }
    if (doc.url) {
      return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', border: '1.5px solid #22c55e', borderRadius: 'var(--r-md)', background: 'rgba(34,197,94,0.03)', minHeight: '72px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 10, color: '#22c55e', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</div>
            <a href={`http://localhost:5001${doc.url}`} target="_blank" rel="noopener noreferrer" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--navy)', textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
              {doc.name || 'document.pdf'}
            </a>
          </div>
          <div style={{ display: 'flex', gap: 8, marginLeft: 12 }}>
            <a href={`http://localhost:5001${doc.url}`} target="_blank" rel="noopener noreferrer" className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12, textDecoration: 'none' }}>View</a>
            {!viewOnly && (
              <button className="btn-secondary" style={{ color: 'var(--red)', borderColor: 'rgba(239,68,68,.3)', padding: '6px 12px', fontSize: 12 }} onClick={() => handleRemoveFile(type)}>Remove</button>
            )}
          </div>
        </div>
      );
    }
    if (viewOnly) {
      return (
        <div style={{ border: '1.5px dashed var(--border2)', borderRadius: 'var(--r-md)', padding: '20px', textAlign: 'center', background: 'var(--off)', color: 'var(--muted)', fontSize: 13 }}>
          {emptyLabel || `No ${label} uploaded`}
        </div>
      );
    }
    return (
      <div
        style={{ border: '1.5px dashed var(--border2)', borderRadius: 'var(--r-md)', padding: '20px', textAlign: 'center', background: 'var(--off)', cursor: 'pointer' }}
        onClick={() => document.getElementById(fileInputId)?.click()}
        onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--blue)'; }}
        onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border2)'; }}
      >
        <svg width={24} height={24} fill="none" stroke="var(--muted)" strokeWidth="1.5" viewBox="0 0 24 24" style={{ margin: '0 auto 6px' }}>
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1={12} y1={3} x2={12} y2={15} />
        </svg>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink2)' }}>{label}</div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>Click to upload (PDF, Word, max 10MB)</div>
      </div>
    );
  };

  React.useEffect(() => {
    // Only run this logic if the contract modal is open
    const modal = document.getElementById('modal-contract');
    if (!modal) return;

    // Helper to find input by its label text
    const getElByLabel = (labelText, selector = 'input, select, textarea') => {
      const labels = modal.getElementsByTagName('label');
      for (let i = 0; i < labels.length; i++) {
        if (labels[i].textContent.toLowerCase().includes(labelText.toLowerCase())) {
          const parentF = labels[i].parentElement;
          const el = parentF?.querySelector(selector);
          if (el) return el;
        }
      }
      return null;
    };

    const periodInput = getElByLabel('Period of Contract');
    const dateInput = getElByLabel('Contract Date');
    const closedInput = getElByLabel('Closed Date');
    const qtyInput = getElByLabel('Quantity Off Work');
    const typeSelect = getElByLabel('Type of Contract', 'select');
    const natureSelect = getElByLabel('Nature of Contract', 'select');

    // Slabs are inputs inside the grid container that has Slab labels
    const slabInputs = [];
    const spanSlab1 = Array.from(modal.getElementsByTagName('span')).find(s => s.textContent.includes('Slab 1:'));
    if (spanSlab1) {
      const gridContainer = spanSlab1.parentElement;
      if (gridContainer) {
        const inputs = gridContainer.getElementsByTagName('input');
        for (let i = 0; i < inputs.length; i++) {
          slabInputs.push(inputs[i]);
        }
      }
    }

    let lastType = '';
    let lastNature = '';
    let lastPeriod = '';
    let lastQty = 0;
    let isInitial = true;

    const updateCalculations = () => {
      const typeVal = typeSelect?.value || 'Quantity Based Contract';
      const natureVal = natureSelect?.value || 'Service';
      const periodVal = periodInput?.value || '';
      const dateVal = dateInput?.value || '';
      const qtyVal = Number(qtyInput?.value) || 120000;

      // Extract numeric months (e.g. "24 months" or "12" or "2 years")
      let months = parseInt(periodVal.replace(/\D/g, '')) || 0;
      if (periodVal.toLowerCase().includes('year')) {
        months = months * 12;
      }
      if (!months) return; // do not calculate if period is empty or invalid

      // Calculate Closed Date
      if (dateVal && closedInput) {
        const contractDate = new Date(dateVal);
        if (!isNaN(contractDate.getTime())) {
          contractDate.setMonth(contractDate.getMonth() + months);
          closedInput.value = contractDate.toISOString().slice(0, 10);
        }
      }

      // Check if this is the initial run on modal open
      if (isInitial) {
        isInitial = false;

        // Store initial values
        lastType = typeVal;
        lastNature = natureVal;
        lastPeriod = periodVal;
        lastQty = qtyVal;

        // Check if slab inputs are already populated
        const hasSavedSlabs = slabInputs.some(input => input.value && input.value.trim() !== '');

        // If there are already saved slabs, do NOT overwrite them on initial run
        if (hasSavedSlabs) {
          return;
        }
      } else {
        // For subsequent runs, check if any key field changed
        const changed = (
          typeVal !== lastType ||
          natureVal !== lastNature ||
          periodVal !== lastPeriod ||
          qtyVal !== lastQty
        );

        if (!changed) {
          return;
        }

        // Update stored values
        lastType = typeVal;
        lastNature = natureVal;
        lastPeriod = periodVal;
        lastQty = qtyVal;
      }

      // Generate Tentative Slabs
      if (slabInputs.length >= 5) {
        let m1 = Math.max(1, Math.round(months * 0.2));
        let m2 = Math.max(m1 + 1, Math.round(months * 0.4));
        let m3 = Math.max(m2 + 1, Math.round(months * 0.6));
        let m4 = Math.max(m3 + 1, Math.round(months * 0.8));
        let m5 = Math.max(m4 + 1, months);

        const normalizedType = typeVal.toLowerCase().replace(/[\s-]/g, '');
        const normalizedNature = natureVal.toLowerCase().replace(/[\s-]/g, '');

        // Define percentage splits based on Type of Contract
        const typePercentages = {
          quantitybasedcontract: [0.12, 0.23, 0.30, 0.20, 0.15],
          workorder: [0.10, 0.20, 0.30, 0.20, 0.20],
          ratecontract: [0.20, 0.20, 0.20, 0.20, 0.20],
          servicecontract: [0.15, 0.20, 0.25, 0.25, 0.15]
        };

        const p = typePercentages[normalizedType] || [0.15, 0.25, 0.25, 0.20, 0.15];

        // Define custom slab descriptions and target unit based on Nature of Contract
        const natureTemplates = {
          mining: {
            unit: 'Tons',
            slabs: [
              'Site Prep & Excavation',
              'Overburden Removal',
              'Peak Extraction',
              'Ore Recovery',
              'Reclamation & Restoration'
            ]
          },
          transportation: {
            unit: 'Tons Transported',
            slabs: [
              'Route Survey & Mobilization',
              'Phase 1 Logistics Dispatch',
              'Peak Volume Cargo Haulage',
              'Phase 2 Distribution Operations',
              'Reconciliation & Demobilization'
            ]
          },
          manpower: {
            unit: 'Man-hours',
            slabs: [
              'Recruitment & Safety Training',
              'Phase 1 Shift Deployment',
              'Peak Resource Operations',
              'Staff Rotation & Audit',
              'Final Demobilization'
            ]
          },
          civil: {
            unit: 'Sqm Completed',
            slabs: [
              'Excavation & Foundations',
              'RCC & Brickwork Structure',
              'Finishing & MEP Installation',
              'Quality Control & Defect Check',
              'Final Handover & Landscaping'
            ]
          },
          equipmentamc: {
            unit: 'Units Maintained',
            slabs: [
              'Asset Tagging & Audit',
              'Quarterly Service Routines',
              'Mid-term Overhaul & Testing',
              'Breakdown Support Operations',
              'Annual Calibration & Renewal'
            ]
          },
          service: {
            unit: 'Tasks Completed',
            slabs: [
              'SLA Setup & Onboarding',
              'Phase 1 Service Delivery',
              'Peak Service Execution',
              'Quality Assurance & Audit',
              'Handback & SLA Review'
            ]
          }
        };

        const template = natureTemplates[normalizedNature] || natureTemplates.service;

        const getFormattedTarget = (pct, q, unit) => {
          const formattedQ = q.toLocaleString();
          const formattedPct = Math.round(pct * 100);

          switch (normalizedType) {
            case 'workorder':
              return `Target: ${formattedPct}% Milestone (${formattedQ} ${unit})`;
            case 'ratecontract':
              return `Target: ${formattedQ} ${unit} at agreed rates`;
            case 'servicecontract':
              return `Target: ${formattedQ} ${unit} / ${formattedPct}% SLA Compliance`;
            case 'quantitybasedcontract':
            default:
              return `Target: ${formattedQ} ${unit}`;
          }
        };

        const q1 = Math.round(qtyVal * p[0]);
        const q2 = Math.round(qtyVal * p[1]);
        const q3 = Math.round(qtyVal * p[2]);
        const q4 = Math.round(qtyVal * p[3]);
        const q5 = Math.max(0, qtyVal - (q1 + q2 + q3 + q4));

        const target1 = getFormattedTarget(p[0], q1, template.unit);
        const target2 = getFormattedTarget(p[1], q2, template.unit);
        const target3 = getFormattedTarget(p[2], q3, template.unit);
        const target4 = getFormattedTarget(p[3], q4, template.unit);
        const target5 = getFormattedTarget(p[4], q5, template.unit);

        slabInputs[0].value = `Months 1 to ${m1}: ${template.slabs[0]} (${target1})`;
        slabInputs[1].value = `Months ${m1+1} to ${m2}: ${template.slabs[1]} (${target2})`;
        slabInputs[2].value = `Months ${m2+1} to ${m3}: ${template.slabs[2]} (${target3})`;
        slabInputs[3].value = `Months ${m3+1} to ${m4}: ${template.slabs[3]} (${target4})`;
        slabInputs[4].value = `Months ${m4+1} to ${m5}: ${template.slabs[4]} (${target5})`;
      }
    };

    if (periodInput) periodInput.addEventListener('input', updateCalculations);
    if (dateInput) dateInput.addEventListener('input', updateCalculations);
    if (qtyInput) qtyInput.addEventListener('input', updateCalculations);
    if (typeSelect) {
      typeSelect.addEventListener('change', updateCalculations);
      typeSelect.addEventListener('input', updateCalculations);
    }
    if (natureSelect) {
      natureSelect.addEventListener('change', updateCalculations);
      natureSelect.addEventListener('input', updateCalculations);
    }

    // Also run on timeout to handle initial values set by fillContractForm
    const t = setTimeout(updateCalculations, 100);

    return () => {
      clearTimeout(t);
      if (periodInput) periodInput.removeEventListener('input', updateCalculations);
      if (dateInput) dateInput.removeEventListener('input', updateCalculations);
      if (qtyInput) qtyInput.removeEventListener('input', updateCalculations);
      if (typeSelect) {
        typeSelect.removeEventListener('change', updateCalculations);
        typeSelect.removeEventListener('input', updateCalculations);
      }
      if (natureSelect) {
        natureSelect.removeEventListener('change', updateCalculations);
        natureSelect.removeEventListener('input', updateCalculations);
      }
    };
  }, [activeContractTab]);

  const handleSaveUnit = () => {
    if (!unitForm.name.trim() || !unitForm.address.trim()) {
      alert('SBU Name and Address are required.');
      return;
    }
    if (editingUnitIndex !== null && userRole !== 'Admin') {
      alert('Permission Denied: Only Admin can update SBU units.');
      return;
    }
    const unit = { name: unitForm.name.trim(), address: unitForm.address.trim(), email: unitForm.email.trim(), phone: unitForm.phone.trim() };
    if (editingUnitIndex !== null) {
      setSbuUnits((prev) => {
        const next = [...prev];
        next[editingUnitIndex] = unit;
        return next;
      });
    } else {
      setSbuUnits((prev) => [...prev, unit]);
    }
    window.closeModal('modal-unit');
  };

  const handleSaveContract = async () => {
    const payload = readContractForm();
    if (!payload?.contract_number || !payload?.contract_title) {
      alert('Contract ID and description are required.');
      return;
    }
    if (selectedTenderer) {
      payload.vendor_name = selectedTenderer;
    }
    payload.tender_participants = participants;
    try {
      const editing = window.__cmsEditingContract;
      if (editing?._id) {
        if (userRole !== 'Admin') {
          alert('Permission Denied: Only Admin can update contracts.');
          return;
        }
        await contractsApi.update(editing._id, payload);
      } else {
        await contractsApi.create(payload);
      }
      await fetchAllData();
      
      localStorage.removeItem('rsmml_open_modal');
      localStorage.removeItem('rsmml_modal_view_only');
      localStorage.removeItem('rsmml_editing_contract');
      localStorage.removeItem('rsmml_active_contract_tab');
      localStorage.removeItem('rsmml_draft_contract');

      closeModal('modal-contract');
      window.__cmsEditingContract = null;
      if (window.onOpenContract) window.onOpenContract(null);
      alert('Contract saved successfully.');
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to save contract');
    }
  };

  const handleSaveVendor = async () => {
    const payload = readVendorForm();
    if (!payload?.vendor_name) {
      alert('Vendor name is required.');
      return;
    }
    try {
      const editing = window.__cmsEditingVendor;
      if (editing?._id) {
        if (userRole !== 'Admin') {
          alert('Permission Denied: Only Admin can update vendors.');
          return;
        }
        await vendorsApi.update(editing._id, payload);
      } else {
        await vendorsApi.create(payload);
      }
      await fetchAllData();

      localStorage.removeItem('rsmml_open_modal');
      localStorage.removeItem('rsmml_modal_view_only');
      localStorage.removeItem('rsmml_editing_vendor');
      localStorage.removeItem('rsmml_draft_vendor');

      closeModal('modal-vendor');
      window.__cmsEditingVendor = null;
      if (window.onOpenVendor) window.onOpenVendor(null);
      alert('Vendor saved successfully.');
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to save vendor');
    }
  };

  const handleSaveMonthly = async () => {
    const payload = readMonthlyForm();
    if (!payload?.contract_id) {
      alert('Please select a contract.');
      return;
    }
    try {
      await monitoringApi.createProgress(payload);
      await fetchAllData();
      closeModal('modal-monthly');
      alert('Monthly data saved.');
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to save monthly data');
    }
  };

  const handleStartMonitoring = async () => {
    const id = window.__cmsEditingContract?._id;
    if (!id) { alert('Save the contract first.'); return; }
    try {
      await monitoringApi.start(id);
      await fetchAllData();
      closeModal('modal-confirm');
      alert('Monitoring started for this contract.');
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to start monitoring');
    }
  };

  const localVendorSuggestions = (q) => {
    const prefix = q.toLowerCase();
    return (vendors || [])
      .filter((v) => v.vendor_name && v.vendor_name.toLowerCase().startsWith(prefix))
      .slice(0, 10)
      .map((v) => ({
        name: v.vendor_name,
        bid: v.total_business_value
          ? `₹ ${Number(v.total_business_value).toLocaleString('en-IN')}`
          : '',
        contact_person: v.contact_person || '',
        phone: v.phone || '',
        email: v.email || '',
        source: 'vendor'
      }));
  };

  const applyParticipantSuggestion = (s) => {
    setNewParticipant({
      name: s.name,
      bid: s.bid && s.bid !== '—' ? s.bid : ''
    });
    setShowParticipantSuggestions(false);
    setSuggestHighlight(-1);
  };

  const fetchParticipantSuggestions = async (q) => {
    if (q.length < 1) {
      setParticipantSuggestions([]);
      setShowParticipantSuggestions(false);
      return;
    }
    setSuggestLoading(true);
    try {
      const res = await vendorsApi.searchParticipants(q);
      const list = res.data?.suggestions || [];
      setParticipantSuggestions(list.length ? list : localVendorSuggestions(q));
      setShowParticipantSuggestions(true);
      setSuggestHighlight(-1);
    } catch {
      setParticipantSuggestions(localVendorSuggestions(q));
      setShowParticipantSuggestions(true);
      setSuggestHighlight(-1);
    } finally {
      setSuggestLoading(false);
    }
  };

  const handleParticipantNameChange = (e) => {
    const value = e.target.value;
    setNewParticipant((prev) => ({ ...prev, name: value }));
    if (participantSearchTimer.current) clearTimeout(participantSearchTimer.current);
    if (value.trim().length < 1) {
      setParticipantSuggestions([]);
      setShowParticipantSuggestions(false);
      return;
    }
    participantSearchTimer.current = setTimeout(() => {
      fetchParticipantSuggestions(value.trim());
    }, 250);
  };

  const handleParticipantNameKeyDown = (e) => {
    if (!showParticipantSuggestions || participantSuggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSuggestHighlight((i) => (i < participantSuggestions.length - 1 ? i + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSuggestHighlight((i) => (i > 0 ? i - 1 : participantSuggestions.length - 1));
    } else if (e.key === 'Enter' && suggestHighlight >= 0) {
      e.preventDefault();
      applyParticipantSuggestion(participantSuggestions[suggestHighlight]);
    } else if (e.key === 'Escape') {
      setShowParticipantSuggestions(false);
    }
  };

  React.useEffect(() => () => {
    if (participantSearchTimer.current) clearTimeout(participantSearchTimer.current);
    if (participantSuggestBlurTimer.current) clearTimeout(participantSuggestBlurTimer.current);
  }, []);

  const removeParticipant = (idx) => {
    if (userRole !== 'Admin') {
      alert('Permission Denied: Only Admin can delete participants.');
      return;
    }
    const p = participants[idx];
    if (window.confirm(`Are you sure you want to delete "${p.name}" from participants? This action cannot be undone.`)) {
      setParticipants(prev => prev.filter((_, i) => i !== idx));
      if (selectedTenderer === p.name) setSelectedTenderer('');
    }
  };

  const addParticipant = () => {
    if (!newParticipant.name.trim()) { alert('Please enter a participant name.'); return; }
    setParticipants(prev => [...prev, { name: newParticipant.name.trim(), bid: newParticipant.bid.trim() || '—' }]);
    setNewParticipant({ name: '', bid: '' });
    setShowAddParticipant(false);
    setParticipantSuggestions([]);
    setShowParticipantSuggestions(false);
  };

  return (
    <>
      <div>
        {/* CONTRACT DETAIL MODAL */}
        <div id="modal-contract" className="modal-overlay">
          <div className="modal">
            <div className="modal-hdr">
              <div><div className="modal-title">Contract Details</div><div className="modal-sub">Home / Contracts / Contract Details</div></div>
              <button className="modal-close" onClick={() => window.closeModal('modal-contract')}><svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><line x1={18} y1={6} x2={6} y2={18} /><line x1={6} y1={6} x2={18} y2={18} /></svg></button>
            </div>
            <div className="ctabs">
              <button className={`ctab ${activeContractTab === 'ct1' ? 'active' : ''}`} onClick={() => setActiveContractTab('ct1')}><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /></svg>Contract Details</button>
              <button className={`ctab ${activeContractTab === 'ct2' ? 'active' : ''}`} onClick={() => setActiveContractTab('ct2')}><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>Documents</button>
              <button className={`ctab ${activeContractTab === 'ct3' ? 'active' : ''}`} onClick={() => setActiveContractTab('ct3')}><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx={9} cy={7} r={4} /></svg>Participants</button>
              <button className={`ctab ${activeContractTab === 'ct4' ? 'active' : ''}`} onClick={() => setActiveContractTab('ct4')}><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12" /></svg>Successful Tenderer</button>
              <button className={`ctab ${activeContractTab === 'ct5' ? 'active' : ''}`} onClick={() => setActiveContractTab('ct5')}><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx={12} cy={8} r={4} /><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" /></svg>EIC</button>
              <button className={`ctab ${activeContractTab === 'ct6' ? 'active' : ''}`} onClick={() => setActiveContractTab('ct6')}><svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>Monitoring</button>
            </div>
            <div className="modal-body" style={{ padding: 0, overflowY: 'auto', flex: 1 }}>
              {/* Tab 1: Contract Details */}
              <div id="ct1" className={`ctab-panel ${activeContractTab === 'ct1' ? 'active' : ''}`}>
                <div className="f-row f-3" style={{ marginBottom: '.85rem' }}>
                  <div className="f" style={{ marginBottom: 0 }}><label>SBU <span style={{ color: 'var(--red)' }}>*</span></label><input placeholder="e.g. SBU – Wind Power" disabled={viewOnly} /></div>
                  <div className="f" style={{ marginBottom: 0 }}><label>Contract ID <span style={{ color: 'var(--red)' }}>*</span></label><input placeholder="e.g. Contract-04" disabled={viewOnly} /></div>
                  <div className="f" style={{ marginBottom: 0 }}><label>Contract Date <span style={{ color: 'var(--red)' }}>*</span></label><input type="date" disabled={viewOnly} /></div>
                </div>
                <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                  <div className="f" style={{ marginBottom: 0 }}>
                    <label>Type of Contract <span style={{ color: 'var(--red)' }}>*</span></label>
                    <select style={{ display: viewOnly ? 'none' : 'block' }} disabled={viewOnly}>
                      <option>Quantity Based Contract</option>
                      <option>Work Order</option>
                      <option>Rate Contract</option>
                      <option>Service Contract</option>
                    </select>
                    {viewOnly && (
                      <div style={viewValueStyle}>
                        {activeEditingContract?.contract_type || '—'}
                      </div>
                    )}
                  </div>
                  <div className="f" style={{ marginBottom: 0 }}>
                    <label>Nature of Contract <span style={{ color: 'var(--red)' }}>*</span></label>
                    <select
                      style={{ display: viewOnly ? 'none' : 'block' }}
                      disabled={viewOnly}
                      value={contractNature}
                      onChange={handleNatureChange}
                    >
                      <option>Man Power</option>
                      <option>Mining</option>
                      <option>Transportation</option>
                      <option>Civil</option>
                      <option>Equipment AMC</option>
                      <option>Service</option>
                    </select>
                    {viewOnly && (
                      <div style={viewValueStyle}>
                        {activeEditingContract?.nature_of_work || contractNature || '—'}
                      </div>
                    )}
                  </div>
                </div>
                <div className="f"><label>Contract Description</label><textarea rows={3} placeholder="Operation of Canteen at RSMML Corporate Office..." defaultValue={""} disabled={viewOnly} /></div>
                <div className="f-row f-3" style={{ marginBottom: '.85rem' }}>
                  <div className="f" style={{ marginBottom: 0 }}>
                    <label>Period of Contract <span style={{ color: 'var(--red)' }}>*</span></label>
                    {/* Hidden input for modalHelpers.js DOM reads */}
                    <input type="hidden" id="contract-period-input" />
                    <input
                      id="contract-period-display"
                      placeholder="e.g. 12 months"
                      disabled={viewOnly}
                      onChange={handlePeriodChange}
                    />
                  </div>
                  <div className="f" style={{ marginBottom: 0 }}><label>Value of Contract (₹) <span style={{ color: 'var(--red)' }}>*</span></label><input type="number" placeholder={100000} disabled={viewOnly} /></div>
                  <div className="f" style={{ marginBottom: 0 }}><label>EMD Amount (₹) <span style={{ color: 'var(--red)' }}>*</span></label><input type="number" placeholder={0} disabled={viewOnly} /></div>
                </div>
                <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                  <div className="f" style={{ marginBottom: 0 }}><label>Closed Date</label><input type="date" disabled={viewOnly} /></div>
                  <div className="f" style={{ marginBottom: 0 }}><label>Quantity Off Work <span style={{ color: 'var(--red)' }}>*</span></label><input type="number" placeholder={120000} disabled={viewOnly} /></div>
                </div>
                <div className="section-label" style={{ marginTop: 4 }}>Tentative Schedule for Contract Period</div>
                {contractPeriodMonths === 0 ? (
                  <div style={{ color: 'var(--muted)', fontSize: 13, padding: '12px 0', fontStyle: 'italic' }}>
                    Enter the <strong>Period of Contract</strong> above (e.g. "12 months") to generate the monthly schedule.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '6px 12px', alignItems: 'center', fontSize: 13, maxHeight: 320, overflowY: 'auto', paddingRight: 4 }}>
                    {scheduleEntries.map((val, i) => (
                      <React.Fragment key={i}>
                        <span style={{ color: 'var(--muted)', fontSize: 12, whiteSpace: 'nowrap', fontWeight: 600 }}>Month {i + 1}:</span>
                        <input
                          placeholder={`Tentative schedule for Month ${i + 1}`}
                          value={val}
                          disabled={viewOnly}
                          onChange={e => {
                            const updated = [...scheduleEntries];
                            updated[i] = e.target.value;
                            setScheduleEntries(updated);
                          }}
                          style={{ padding: '7px 10px', border: '1.5px solid var(--border)', borderRadius: 'var(--r)', fontFamily: '"Outfit",sans-serif', fontSize: 13, outline: 'none', transition: '.2s', background: viewOnly ? 'var(--off)' : '#fff' }}
                        />
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>
              {/* Tab 2: Documents */}
              <div id="ct2" className={`ctab-panel ${activeContractTab === 'ct2' ? 'active' : ''}`}>
                <div className="section-label">Upload Required Documents</div>
                
                {/* Hidden DOM inputs for modalHelpers.js integration */}
                <input type="hidden" id="contract-doc-url-input" value={contractDoc.url || ''} readOnly />
                <input type="hidden" id="contract-doc-name-input" value={contractDoc.name || ''} readOnly />
                <input type="hidden" id="corrigendum-doc-url-input" value={corrigendumDoc.url || ''} readOnly />
                <input type="hidden" id="corrigendum-doc-name-input" value={corrigendumDoc.name || ''} readOnly />
                <input type="hidden" id="other-doc-url-input" value={otherDoc.url || ''} readOnly />
                <input type="hidden" id="other-doc-name-input" value={otherDoc.name || ''} readOnly />

                {/* Hidden File Picker Inputs */}
                <input 
                  type="file" 
                  id="contract-doc-file-input" 
                  accept=".pdf,.doc,.docx" 
                  style={{ display: 'none' }} 
                  onChange={(e) => handleFileUpload(e, 'contract')} 
                />
                <input 
                  type="file" 
                  id="corrigendum-doc-file-input" 
                  accept=".pdf,.doc,.docx" 
                  style={{ display: 'none' }} 
                  onChange={(e) => handleFileUpload(e, 'corrigendum')} 
                />
                <input
                  type="file"
                  id="other-doc-file-input"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  style={{ display: 'none' }}
                  onChange={(e) => handleFileUpload(e, 'other')}
                />

                <div style={{ display: 'grid', gap: 12 }}>
                  {/* CONTRACT DOCUMENT ZONE */}
                  {uploadingContract ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 20px', border: '1.5px dashed var(--blue)', borderRadius: 'var(--r-md)', background: 'rgba(26,86,219,0.02)', minHeight: '120px' }}>
                      <div className="spinner" style={{ marginBottom: 12 }}></div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--blue)' }}>Uploading Contract Document...</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Please wait while the file is processed.</div>
                    </div>
                  ) : contractDoc.url ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', border: '1.5px solid #22c55e', borderRadius: 'var(--r-md)', background: 'rgba(34,197,94,0.03)', minHeight: '80px', transition: 'all 0.2s ease' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: '50%', background: 'rgba(34,197,94,0.1)', color: '#22c55e', flexShrink: 0 }}>
                          <svg width={18} height={18} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                          </svg>
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 10, color: '#22c55e', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Contract Document</div>
                          <a 
                            href={`http://localhost:5001${contractDoc.url}`} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--navy)', textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}
                          >
                            {contractDoc.name || 'contract_document.pdf'}
                          </a>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginLeft: 12 }}>
                        <a 
                          href={`http://localhost:5001${contractDoc.url}`} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="btn-secondary" 
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12, textDecoration: 'none', height: 'fit-content' }}
                        >
                          <svg width={12} height={12} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                          View
                        </a>
                        {!viewOnly && (
                          <button 
                            className="btn-secondary" 
                            style={{ color: 'var(--red)', borderColor: 'rgba(239,68,68,.3)', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12, height: 'fit-content' }} 
                            onClick={() => handleRemoveFile('contract')}
                          >
                            <svg width={12} height={12} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                            </svg>
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ) : viewOnly ? (
                    <div style={{ border: '1.5px dashed var(--border2)', borderRadius: 'var(--r-md)', padding: '24px 20px', textAlign: 'center', background: 'var(--off)', minHeight: '120px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width={28} height={28} fill="none" stroke="var(--muted)" strokeWidth="1.5" viewBox="0 0 24 24" style={{ marginBottom: 8 }}>
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)' }}>No Contract Document Uploaded</div>
                    </div>
                  ) : (
                    <div 
                      style={{ border: '1.5px dashed var(--border2)', borderRadius: 'var(--r-md)', padding: '24px 20px', textAlign: 'center', background: 'var(--off)', cursor: 'pointer', transition: 'all 0.2s ease', minHeight: '120px' }} 
                      onClick={() => document.getElementById('contract-doc-file-input').click()}
                      onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--blue)'; e.currentTarget.style.background = 'rgba(26,86,219,0.01)'; }}
                      onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border2)'; e.currentTarget.style.background = 'var(--off)'; }}
                    >
                      <svg width={28} height={28} fill="none" stroke="var(--muted)" strokeWidth="1.5" viewBox="0 0 24 24" style={{ margin: '0 auto 8px' }}>
                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1={12} y1={3} x2={12} y2={15} />
                      </svg>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink2)' }}>Contract Document</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>Click to upload or drag and drop (PDF, Word, max 10MB)</div>
                    </div>
                  )}

                  {/* CORRIGENDUM DOCUMENT ZONE */}
                  {uploadingCorrigendum ? (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '24px 20px', border: '1.5px dashed var(--blue)', borderRadius: 'var(--r-md)', background: 'rgba(26,86,219,0.02)', minHeight: '120px' }}>
                      <div className="spinner" style={{ marginBottom: 12 }}></div>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--blue)' }}>Uploading Corrigendum Document...</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Please wait while the file is processed.</div>
                    </div>
                  ) : corrigendumDoc.url ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', border: '1.5px solid #22c55e', borderRadius: 'var(--r-md)', background: 'rgba(34,197,94,0.03)', minHeight: '80px', transition: 'all 0.2s ease' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 36, height: 36, borderRadius: '50%', background: 'rgba(34,197,94,0.1)', color: '#22c55e', flexShrink: 0 }}>
                          <svg width={18} height={18} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                          </svg>
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 10, color: '#22c55e', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Corrigendum Document</div>
                          <a 
                            href={`http://localhost:5001${corrigendumDoc.url}`} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--navy)', textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}
                          >
                            {corrigendumDoc.name || 'corrigendum_document.pdf'}
                          </a>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginLeft: 12 }}>
                        <a 
                          href={`http://localhost:5001${corrigendumDoc.url}`} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="btn-secondary" 
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12, textDecoration: 'none', height: 'fit-content' }}
                        >
                          <svg width={12} height={12} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                          View
                        </a>
                        {!viewOnly && (
                          <button 
                            className="btn-secondary" 
                            style={{ color: 'var(--red)', borderColor: 'rgba(239,68,68,.3)', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12, height: 'fit-content' }} 
                            onClick={() => handleRemoveFile('corrigendum')}
                          >
                            <svg width={12} height={12} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                            </svg>
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  ) : viewOnly ? (
                    <div style={{ border: '1.5px dashed var(--border2)', borderRadius: 'var(--r-md)', padding: '24px 20px', textAlign: 'center', background: 'var(--off)', minHeight: '120px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width={28} height={28} fill="none" stroke="var(--muted)" strokeWidth="1.5" viewBox="0 0 24 24" style={{ marginBottom: 8 }}>
                        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                      </svg>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--muted)' }}>No Corrigendum Document Uploaded</div>
                    </div>
                  ) : (
                    <div 
                      style={{ border: '1.5px dashed var(--border2)', borderRadius: 'var(--r-md)', padding: '24px 20px', textAlign: 'center', background: 'var(--off)', cursor: 'pointer', transition: 'all 0.2s ease', minHeight: '120px' }} 
                      onClick={() => document.getElementById('corrigendum-doc-file-input').click()}
                      onMouseOver={(e) => { e.currentTarget.style.borderColor = 'var(--blue)'; e.currentTarget.style.background = 'rgba(26,86,219,0.01)'; }}
                      onMouseOut={(e) => { e.currentTarget.style.borderColor = 'var(--border2)'; e.currentTarget.style.background = 'var(--off)'; }}
                    >
                      <svg width={28} height={28} fill="none" stroke="var(--muted)" strokeWidth="1.5" viewBox="0 0 24 24" style={{ margin: '0 auto 8px' }}>
                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1={12} y1={3} x2={12} y2={15} />
                      </svg>
                      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink2)' }}>Corrigendum Document</div>
                      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>Click to upload (PDF, Word, max 10MB)</div>
                    </div>
                  )}

                  <div className="section-label" style={{ marginTop: 8 }}>Other Documents (Optional)</div>
                  {renderDocUploadBlock({
                    label: 'Other Document',
                    doc: otherDoc,
                    uploading: uploadingOther,
                    fileInputId: 'other-doc-file-input',
                    type: 'other',
                    emptyLabel: 'No other document uploaded'
                  })}
                </div>
              </div>
              {/* Tab 3: Participants */}
              <div id="ct3" className={`ctab-panel ${activeContractTab === 'ct3' ? 'active' : ''}`}>
                <div className="section-label">Tender Participants</div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead><tr style={{ background: 'var(--off)', borderBottom: '1px solid var(--border)' }}><th style={{ padding: '9px 12px', fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--muted)', textAlign: 'left' }}>Sno</th><th style={{ padding: '9px 12px', fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--muted)', textAlign: 'left' }}>Participant Name</th><th style={{ padding: '9px 12px', fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--muted)', textAlign: 'left' }}>Bid</th><th style={{ padding: '9px 12px', fontSize: '10.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'var(--muted)', textAlign: 'right' }}>Action</th></tr></thead>
                  <tbody>
                    {participants.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ padding: '20px 12px', textAlign: 'center', color: 'var(--muted)', fontSize: 13 }}>
                          No participants yet. Click &quot;Add Participant&quot; to add tender bidders.
                        </td>
                      </tr>
                    ) : (
                      participants.map((p, i) => (
                        <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '10px 12px' }}>{i + 1}</td>
                          <td style={{ padding: '10px 12px' }}>{p.name}</td>
                          <td style={{ padding: '10px 12px' }}>{p.bid}</td>
                          <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                            {!viewOnly && (
                              <button
                                className="btn-secondary"
                                style={{
                                  color: 'var(--red)',
                                  borderColor: 'rgba(239,68,68,.3)',
                                  opacity: userRole === 'Admin' ? 1 : 0.5,
                                  cursor: userRole === 'Admin' ? 'pointer' : 'not-allowed'
                                }}
                                onClick={() => removeParticipant(i)}
                              >
                                <svg fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24" width={12} height={12}><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" /></svg>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
                {showAddParticipant && (
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto auto', gap: 8, marginTop: 12, alignItems: 'start' }}>
                    <div style={{ position: 'relative' }}>
                      <input
                        placeholder="Participant Name * (type to search)"
                        value={newParticipant.name}
                        onChange={handleParticipantNameChange}
                        onKeyDown={handleParticipantNameKeyDown}
                        onFocus={() => {
                          if (newParticipant.name.trim().length >= 1) {
                            fetchParticipantSuggestions(newParticipant.name.trim());
                          }
                        }}
                        onBlur={() => {
                          participantSuggestBlurTimer.current = setTimeout(() => {
                            setShowParticipantSuggestions(false);
                          }, 180);
                        }}
                        autoComplete="off"
                        style={{ padding: '8px 10px', border: '1.5px solid var(--border)', borderRadius: 'var(--r)', fontFamily: '"Outfit",sans-serif', fontSize: 13, outline: 'none', transition: '.2s', width: '100%' }}
                      />
                      {showParticipantSuggestions && participantSuggestions.length > 0 && (
                        <ul
                          style={{
                            position: 'absolute',
                            top: '100%',
                            left: 0,
                            right: 0,
                            margin: '4px 0 0',
                            padding: 0,
                            listStyle: 'none',
                            background: 'var(--white)',
                            border: '1px solid var(--border)',
                            borderRadius: 'var(--r)',
                            boxShadow: 'var(--sh-md)',
                            maxHeight: 220,
                            overflowY: 'auto',
                            zIndex: 50
                          }}
                        >
                          {participantSuggestions.map((s, i) => (
                            <li
                              key={`${s.name}-${i}`}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => applyParticipantSuggestion(s)}
                              onMouseEnter={() => setSuggestHighlight(i)}
                              style={{
                                padding: '9px 12px',
                                cursor: 'pointer',
                                fontSize: 13,
                                borderBottom: '1px solid var(--border)',
                                background: suggestHighlight === i ? 'var(--blue-lt)' : 'var(--white)'
                              }}
                            >
                              <div style={{ fontWeight: 600, color: 'var(--ink)' }}>{s.name}</div>
                              {s.bid && (
                                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{s.bid}</div>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                      {suggestLoading && newParticipant.name.trim().length >= 1 && (
                        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Searching…</div>
                      )}
                    </div>
                    <input
                      placeholder="Bid Amount"
                      value={newParticipant.bid}
                      onChange={e => setNewParticipant(prev => ({ ...prev, bid: e.target.value }))}
                      style={{ padding: '8px 10px', border: '1.5px solid var(--border)', borderRadius: 'var(--r)', fontFamily: '"Outfit",sans-serif', fontSize: 13, outline: 'none', transition: '.2s' }}
                    />
                    <button className="btn-primary" style={{ padding: '8px 14px', fontSize: 13, whiteSpace: 'nowrap' }} onClick={addParticipant}>Add</button>
                    <button className="btn-secondary" style={{ padding: '8px 12px', fontSize: 13 }} onClick={() => { setShowAddParticipant(false); setNewParticipant({ name: '', bid: '' }); setParticipantSuggestions([]); setShowParticipantSuggestions(false); }}>Cancel</button>
                  </div>
                )}
                {!viewOnly && (
                  <button className="btn-secondary" style={{ marginTop: 12 }} onClick={() => setShowAddParticipant(true)}><svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" width={13} height={13}><line x1={12} y1={5} x2={12} y2={19} /><line x1={5} y1={12} x2={19} y2={12} /></svg> Add Participant</button>
                )}
              </div>
              {/* Tab 4: Successful Tenderer */}
              <div id="ct4" className={`ctab-panel ${activeContractTab === 'ct4' ? 'active' : ''}`}>
                <div className="section-label">Successful Tenderer Details</div>
                <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                  <div className="f" style={{ marginBottom: 0 }}>
                    <label>Tenderer Name</label>
                    <select
                      style={{ display: viewOnly ? 'none' : 'block' }}
                      disabled={viewOnly || participants.length === 0}
                      value={selectedTenderer}
                      onChange={e => setSelectedTenderer(e.target.value)}
                    >
                      <option value="">
                        {participants.length === 0
                          ? 'Add participants first (Participants tab)'
                          : '-- Select from Participants --'}
                      </option>
                      {participants.map((p, i) => (
                        <option key={i} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                    {!viewOnly && participants.length === 0 && (
                      <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 6 }}>
                        Successful tenderer must be chosen from participants you add in the previous tab.
                      </div>
                    )}
                    {viewOnly && (
                      <div style={viewValueStyle}>{activeEditingContract?.vendor_name || '—'}</div>
                    )}
                  </div>
                  <div className="f" style={{ marginBottom: 0 }}><label>Contact Person</label><input placeholder="Full name" disabled={viewOnly} /></div>
                </div>
                <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                  <div className="f" style={{ marginBottom: 0 }}><label>DLOA No</label><input placeholder="DLOA number" disabled={viewOnly} /></div>
                  <div className="f" style={{ marginBottom: 0 }}><label>DLOA Date</label><input type="date" disabled={viewOnly} /></div>
                </div>
                <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                  <div className="f" style={{ marginBottom: 0 }}><label>Award Date</label><input type="date" disabled={viewOnly} /></div>
                  <div className="f" style={{ marginBottom: 0 }}><label>Awarded Value (₹)</label><input type="number" placeholder={0} disabled={viewOnly} /></div>
                </div>
                <input type="hidden" id="dloa-doc-url-input" value={dloaDoc.url || ''} readOnly />
                <input type="hidden" id="dloa-doc-name-input" value={dloaDoc.name || ''} readOnly />
                <input
                  type="file"
                  id="dloa-doc-file-input"
                  accept=".pdf,.doc,.docx"
                  style={{ display: 'none' }}
                  onChange={(e) => handleFileUpload(e, 'dloa')}
                />
                <div className="f" style={{ marginBottom: '.85rem' }}>
                  <label>DLOA Document</label>
                  {renderDocUploadBlock({
                    label: 'DLOA Upload',
                    doc: dloaDoc,
                    uploading: uploadingDloa,
                    fileInputId: 'dloa-doc-file-input',
                    type: 'dloa',
                    emptyLabel: 'No DLOA document uploaded'
                  })}
                </div>
                <div className="f"><label>Remarks</label><textarea rows={3} placeholder="Additional notes..." defaultValue={""} disabled={viewOnly} /></div>
              </div>
              {/* Tab 5: EIC */}
              <div id="ct5" className={`ctab-panel ${activeContractTab === 'ct5' ? 'active' : ''}`}>
                <div className="section-label">Engineer-in-Charge (EIC) Information</div>
                <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                  <div className="f" style={{ marginBottom: 0 }}><label>EIC Name <span style={{ color: 'var(--red)' }}>*</span></label><input placeholder="Full name" disabled={viewOnly} /></div>
                  <div className="f" style={{ marginBottom: 0 }}><label>Employee ID</label><input placeholder="EMP-XXXXX" disabled={viewOnly} /></div>
                </div>
                <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                  <div className="f" style={{ marginBottom: 0 }}><label>Designation</label><input placeholder="e.g. Assistant Manager" disabled={viewOnly} /></div>
                  <div className="f" style={{ marginBottom: 0 }}><label>Mobile No</label><input placeholder="98XXXXXXXX" disabled={viewOnly} /></div>
                </div>
                <div className="f"><label>Email Address</label><input type="email" placeholder="eic@rsmml.rajasthan.gov.in" disabled={viewOnly} /></div>
                <div className="f"><label>SBU</label><input placeholder="e.g. SBU – Wind Power" disabled={viewOnly} /></div>
              </div>
              {/* Tab 6: Monitoring */}
              <div id="ct6" className={`ctab-panel ${activeContractTab === 'ct6' ? 'active' : ''}`}>
                <div className="section-label">Contract Monitoring</div>
                {!viewOnly && (
                  <div style={{ background: 'var(--blue-lt)', border: '1px solid var(--blue-md)', borderRadius: 'var(--r-md)', padding: '14px 16px', marginBottom: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--blue)', marginBottom: 4 }}>Initiate Monitoring</div>
                    <div style={{ fontSize: 12, color: 'var(--ink2)', marginBottom: 12 }}>Once monitoring is started, a monthly tracking table will be created for this contract's duration. EIC will enter data each month.</div>
                    <button className="btn-primary" onClick={() => window.openModal('modal-confirm')}>▶ Start Monitoring</button>
                  </div>
                )}
                <div className="section-label">Monthly Progress Log</div>
                <div style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No monitoring data yet. Start monitoring to begin tracking.</div>
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn-secondary" onClick={() => window.closeModal('modal-contract')}>{viewOnly ? 'Close' : 'Cancel'}</button>
              {viewOnly ? (
                <div style={{ color: 'var(--blue)', fontSize: '12px', fontWeight: '600', padding: '8px 12px', background: 'rgba(26,86,219,0.08)', borderRadius: 'var(--r)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                  Viewing in Read-Only Mode
                </div>
              ) : (!activeEditingContract || userRole === 'Admin') ? (
                <button className="btn-primary" onClick={handleSaveContract}>
                  <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" width={13} height={13}>
                    <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v14a2 2 0 01-2 2z" />
                    <polyline points="17 21 17 13 7 13 7 21" />
                    <polyline points="7 3 7 8 15 8" />
                  </svg>
                  {activeEditingContract ? 'Update Contract Details' : 'Save Contract Details'}
                </button>
              ) : (
                <div style={{ color: 'var(--red)', fontSize: '12px', fontWeight: '600', padding: '8px 12px', background: 'rgba(239,68,68,0.08)', borderRadius: 'var(--r)' }}>
                  ⚠️ Read-Only Mode (Only Admin can update)
                </div>
              )}
            </div>
          </div>
        </div>

        {/* VENDOR DETAIL MODAL */}
        <div id="modal-vendor" className="modal-overlay">
          <div className="modal">
            <div className="modal-hdr">
              <div><div className="modal-title">Vendor / Firm Details</div><div className="modal-sub">Home / Vendors / Vendor Details</div></div>
              <button className="modal-close" onClick={() => window.closeModal('modal-vendor')}><svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><line x1={18} y1={6} x2={6} y2={18} /><line x1={6} y1={6} x2={18} y2={18} /></svg></button>
            </div>
            <div className="modal-body">
              <div className="section-label">Company / Firm Details</div>
              <div className="f-row f-3" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}><label>Name of Firm / Company</label><input placeholder="Full firm name" disabled={viewOnly} /></div>
                <div className="f" style={{ marginBottom: 0 }}>
                  <label>Type of Firm</label>
                  <select style={{ display: viewOnly ? 'none' : 'block' }} disabled={viewOnly}><option>Others</option><option>Proprietorship</option><option>Partnership</option><option>Private Limited</option><option>Public Limited</option></select>
                  {viewOnly && <div style={viewValueStyle}>{activeEditingVendor?.firm_type || '—'}</div>}
                </div>
                <div className="f" style={{ marginBottom: 0 }}>
                  <label>Is your Firm MSME?</label>
                  <select style={{ display: viewOnly ? 'none' : 'block' }} disabled={viewOnly}><option>No</option><option>Yes</option></select>
                  {viewOnly && <div style={viewValueStyle}>{activeEditingVendor?.msme || '—'}</div>}
                </div>
              </div>
              <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}><label>PAN No <span style={{ color: 'var(--red)' }}>*</span></label><input placeholder="AAAAA0000A" disabled={viewOnly} /></div>
                <div className="f" style={{ marginBottom: 0 }}><label>GSTIN</label><input placeholder="29AAAAA0000A1ZX" disabled={viewOnly} /></div>
              </div>
              <div className="f"><label>Brief Description of Business</label><textarea rows={2} placeholder="Describe the nature of business..." defaultValue={""} disabled={viewOnly} /></div>
              <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}><label>SSO Code with Phone No</label><input placeholder="SSO Code — Phone No" disabled={viewOnly} /></div>
                <div className="f" style={{ marginBottom: 0 }}><label>Type of Service Provided</label><input placeholder="e.g. Mining, Transportation" disabled={viewOnly} /></div>
              </div>
              <div className="section-label">Address Details</div>
              <div className="f"><label>Address</label><textarea rows={2} placeholder="Full address" defaultValue={""} disabled={viewOnly} /></div>
              <div className="f-row f-3" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}><label>State</label><input placeholder="Rajasthan" disabled={viewOnly} /></div>
                <div className="f" style={{ marginBottom: 0 }}><label>District</label><input placeholder="District" disabled={viewOnly} /></div>
                <div className="f" style={{ marginBottom: 0 }}><label>City</label><input placeholder="City" disabled={viewOnly} /></div>
              </div>
              <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}><label>PIN Code</label><input placeholder="000000" disabled={viewOnly} /></div>
                <div className="f" style={{ marginBottom: 0 }}><label>Country</label><input defaultValue="India" disabled={viewOnly} /></div>
              </div>
              <div className="section-label">Bank Details</div>
              <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}><label>Bank Account No</label><input placeholder="Account number" disabled={viewOnly} /></div>
                <div className="f" style={{ marginBottom: 0 }}><label>IFSC Code</label><input placeholder="IFSC Code" disabled={viewOnly} /></div>
              </div>
              <div className="section-label">Contact Details</div>
              <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}><label>Name of Contact Person</label><input placeholder="Full name" disabled={viewOnly} /></div>
                <div className="f" style={{ marginBottom: 0 }}><label>Designation of Contact Person</label><input placeholder="Designation" disabled={viewOnly} /></div>
              </div>
              <div className="f-row f-3" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}><label>E-mail ID</label><input type="email" placeholder="email@firm.com" disabled={viewOnly} /></div>
                <div className="f" style={{ marginBottom: 0 }}><label>Mobile No</label><input placeholder="98XXXXXXXX" disabled={viewOnly} /></div>
                <div className="f" style={{ marginBottom: 0 }}><label>Alternate Mobile</label><input placeholder="98XXXXXXXX" disabled={viewOnly} /></div>
              </div>
              <div className="section-label">Documents</div>
              <div className="f-row f-1" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}>
                  <label>Upload DLOA Document (Verify Agreement)</label>
                  {!viewOnly && (
                    <input type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" style={{ padding: '6px', background: '#fff' }} />
                  )}
                  {!viewOnly && (
                    <div style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px' }}>Upload DLOA to verify if it was received during the agreement.</div>
                  )}
                  {viewOnly && (
                    <div style={{ ...viewValueStyle, color: 'var(--muted)', fontStyle: 'italic' }}>No document uploaded</div>
                  )}
                </div>
              </div>
            </div>
            <div className="modal-foot">
              <button className="btn-secondary" onClick={() => window.closeModal('modal-vendor')}>{viewOnly ? 'Close' : 'Cancel'}</button>
              {viewOnly ? (
                <div style={{ color: 'var(--blue)', fontSize: '12px', fontWeight: '600', padding: '8px 12px', background: 'rgba(26,86,219,0.08)', borderRadius: 'var(--r)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <svg width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
                  Viewing in Read-Only Mode
                </div>
              ) : (!activeEditingVendor || userRole === 'Admin') ? (
                <button className="btn-primary" onClick={handleSaveVendor}>
                  <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" width={13} height={13}>
                    <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v14a2 2 0 01-2 2z" />
                    <polyline points="17 21 17 13 7 13 7 21" />
                    <polyline points="7 3 7 8 15 8" />
                  </svg>
                  {activeEditingVendor ? 'Update Vendor' : 'Save Vendor'}
                </button>
              ) : (
                <div style={{ color: 'var(--red)', fontSize: '12px', fontWeight: '600', padding: '8px 12px', background: 'rgba(239,68,68,0.08)', borderRadius: 'var(--r)' }}>
                  ⚠️ Read-Only Mode (Only Admin can update)
                </div>
              )}
            </div>
          </div>
        </div>

        {/* MONTHLY DATA ENTRY MODAL */}
        <div id="modal-monthly" className="modal-overlay">
          <div className="modal modal-sm">
            <div className="modal-hdr">
              <div><div className="modal-title">Enter Monthly Contract Data</div><div className="modal-sub">EIC monthly progress entry</div></div>
              <button className="modal-close" onClick={() => window.closeModal('modal-monthly')}><svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><line x1={18} y1={6} x2={6} y2={18} /><line x1={6} y1={6} x2={18} y2={18} /></svg></button>
            </div>
            <div className="modal-body">
              <div className="f"><label>SBU <span style={{ color: 'var(--red)' }}>*</span></label><input readOnly style={{ background: 'var(--off)' }} placeholder="SBU name" /></div>
              <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}><label>Contract No <span style={{ color: 'var(--red)' }}>*</span></label><select><option>Contract-02</option><option>Contract-04</option><option>Contract-41</option><option>Contract-17</option></select></div>
                <div className="f" style={{ marginBottom: 0 }}><label>Contract Type</label><input defaultValue="Quantity Based" readOnly style={{ background: 'var(--off)' }} /></div>
              </div>
              <div className="f-row f-2" style={{ marginBottom: '.85rem' }}>
                <div className="f" style={{ marginBottom: 0 }}><label>Is Contract Month <span style={{ color: 'var(--red)' }}>*</span></label><select><option>Month 1</option><option>Month 2</option><option>Month 3</option><option>Month 4</option><option>Month 5</option><option>Month 6</option></select></div>
                <div className="f" style={{ marginBottom: 0 }}><label>Scheduled Month Qty <span style={{ color: 'var(--red)' }}>*</span></label><input type="number" placeholder="e.g. 40000" /></div>
              </div>
              <div className="f"><label>Actual Quantity Achieved</label><input type="number" placeholder="Actual quantity this month" /></div>
              <div className="f"><label>Remarks</label><textarea rows={3} placeholder="Due to months of March..." defaultValue={""} /></div>
            </div>
            <div className="modal-foot">
              <button className="btn-secondary" onClick={() => window.closeModal('modal-monthly')}>Reset</button>
              <button className="btn-primary" onClick={handleSaveMonthly}>Save Entry</button>
            </div>
          </div>
        </div>

        {/* SBU UNIT MODAL */}
        <div id="modal-unit" className="modal-overlay">
          <div className="modal modal-sm">
            <div className="modal-hdr">
              <div><div className="modal-title">Add SBU Unit</div><div className="modal-sub">SBU master record</div></div>
              <button className="modal-close" onClick={() => window.closeModal('modal-unit')}><svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><line x1={18} y1={6} x2={6} y2={18} /><line x1={6} y1={6} x2={18} y2={18} /></svg></button>
            </div>
            <div className="modal-body">
              <div className="f"><label>SBU Name <span style={{ color: 'var(--red)' }}>*</span></label><input placeholder="e.g. SBU – Rock Phosphate" value={unitForm.name} onChange={e => setUnitForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div className="f"><label>SBU Address <span style={{ color: 'var(--red)' }}>*</span></label><textarea rows={3} placeholder="Full address" value={unitForm.address} onChange={e => setUnitForm(f => ({ ...f, address: e.target.value }))} /></div>
              <div className="f"><label>Email ID</label><input type="email" placeholder="sbu@rajasthan.gov.in" value={unitForm.email} onChange={e => setUnitForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="f"><label>Phone No</label><input placeholder="+91-XXX-XXXXXXX" value={unitForm.phone} onChange={e => setUnitForm(f => ({ ...f, phone: e.target.value }))} /></div>
            </div>
            <div className="modal-foot">
              <button className="btn-secondary" onClick={() => window.closeModal('modal-unit')}>Cancel</button>
              <button className="btn-primary" onClick={handleSaveUnit}>Save Unit</button>
            </div>
          </div>
        </div>

        {/* CONFIRM MONITORING MODAL */}
        <div id="modal-confirm" className="modal-overlay">
          <div className="modal modal-sm">
            <div className="modal-hdr">
              <div><div className="modal-title">Confirmation</div></div>
              <button className="modal-close" onClick={() => window.closeModal('modal-confirm')}><svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><line x1={18} y1={6} x2={6} y2={18} /><line x1={6} y1={6} x2={18} y2={18} /></svg></button>
            </div>
            <div className="modal-body" style={{ textAlign: 'center', padding: '30px 24px' }}>
              <div style={{ width: 52, height: 52, background: 'rgba(245,158,11,.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
                <svg width={24} height={24} fill="none" stroke="var(--amber)" strokeWidth="1.8" viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12" /></svg>
              </div>
              <div style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--navy)', marginBottom: 6 }}>Start Contract Monitoring?</div>
              <div style={{ fontSize: 13, color: 'var(--muted)' }}>Do you want to start monitoring for this contract? A monthly tracking schedule will be created.</div>
            </div>
            <div className="modal-foot" style={{ justifyContent: 'center' }}>
              <button className="btn-secondary" onClick={() => window.closeModal('modal-confirm')}>Cancel</button>
              <button className="btn-primary" onClick={handleStartMonitoring}>Yes, Start Monitoring</button>
            </div>
          </div>
        </div>

        {/* CONTRACT ACTION MODAL */}
        <div id="modal-action" className="modal-overlay">
          <div className="modal modal-sm">
            <div className="modal-hdr">
              <div>
                <div className="modal-title">Contract Action: #CON-2024-089</div>
              </div>
              <button className="modal-close" onClick={() => window.closeModal('modal-action')}><svg width={14} height={14} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><line x1={18} y1={6} x2={6} y2={18} /><line x1={6} y1={6} x2={18} y2={18} /></svg></button>
            </div>
            <div className="modal-body" style={{ padding: 24 }}>
              <div style={{ fontSize: '13.5px', color: 'var(--ink2)', marginBottom: 16 }}>This contract is expiring on <strong>19 May 2026</strong>. Please select the next action:</div>
              <div style={{ display: 'grid', gap: 12 }}>
                <button className="btn-primary" style={{ background: 'var(--green)', boxShadow: '0 2px 8px rgba(16,185,129,.3)' }} onClick={() => { window.closeModal('modal-action'); alert('Contract Renewed Successfully!'); }}>
                  <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" width={14} height={14} style={{ marginRight: 6 }}><path d="M23 4v6h-6M1 20v-6h6" /><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" /></svg>
                  Renew Contract
                </button>
                <button className="btn-primary" style={{ background: 'var(--red)', boxShadow: '0 2px 8px rgba(239,68,68,.3)' }} onClick={() => { window.closeModal('modal-action'); alert('Contract Terminated.'); }}>
                  <svg fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" width={14} height={14} style={{ marginRight: 6 }}><path d="M18.36 6.64a9 9 0 11-12.73 0M12 2v10" /></svg>
                  Terminate Contract
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function LedgerReport({ reportName, onBack, contracts, vendors }) {
  const [selectedEntity, setSelectedEntity] = useState(() => localStorage.getItem(`rsmml_ledger_entity_${reportName}`) || '');
  const [fromDate, setFromDate] = useState(() => localStorage.getItem(`rsmml_ledger_from_${reportName}`) || '2026-04-01');
  const [toDate, setToDate] = useState(() => localStorage.getItem(`rsmml_ledger_to_${reportName}`) || '2026-05-22');
  const [ledgerRows, setLedgerRows] = useState([]);
  const [selectedName, setSelectedName] = useState('');

  useEffect(() => {
    if (selectedEntity) localStorage.setItem(`rsmml_ledger_entity_${reportName}`, selectedEntity);
  }, [selectedEntity, reportName]);

  useEffect(() => {
    localStorage.setItem(`rsmml_ledger_from_${reportName}`, fromDate);
  }, [fromDate, reportName]);

  useEffect(() => {
    localStorage.setItem(`rsmml_ledger_to_${reportName}`, toDate);
  }, [toDate, reportName]);

  // Get options depending on reportName
  const getOptions = () => {
    if (reportName.toLowerCase().includes('vendor') || reportName.toLowerCase().includes('emd')) {
      return vendors.map(v => ({ id: v.vendor_name, label: v.vendor_name }));
    }
    return contracts.map(c => ({ id: c.contract_number, label: `${c.contract_number} - ${c.contract_title}` }));
  };

  const options = getOptions();

  // Initialize selected entity if empty
  useEffect(() => {
    if (options.length > 0 && !selectedEntity) {
      setSelectedEntity(options[0].id);
      setSelectedName(options[0].label);
    } else if (options.length === 0 && !selectedEntity) {
      setSelectedEntity('JAGDAMBA PHOSPHATE, KOTA (AAACJ9748D)');
      setSelectedName('JAGDAMBA PHOSPHATE, KOTA (AAACJ9748D)');
    }
  }, [options, selectedEntity]);

  const handleEntityChange = (e) => {
    const val = e.target.value;
    setSelectedEntity(val);
    const matched = options.find(o => o.id === val);
    setSelectedName(matched ? matched.label : val);
  };

  const handleView = () => {
    const generated = [];
    let baseValue = 2664690; // Default matching screenshot exactly

    if (reportName.toLowerCase().includes('vendor') || reportName.toLowerCase().includes('emd')) {
      const v = vendors.find(item => item.vendor_name === selectedEntity);
      if (v) {
        baseValue = v.total_business_value || 2500000;
      }
    } else {
      const c = contracts.find(item => item.contract_number === selectedEntity);
      if (c) {
        baseValue = c.contract_value_inr || 3000000;
      }
    }

    // Opening balance row
    generated.push({
      sno: '',
      particulars: 'Opening Balance',
      instDate: fromDate,
      dueDate: '',
      debit: 0
    });

    // Receipt row
    generated.push({
      sno: '1',
      particulars: `Transaction against receipt no. SR-PHOS/${Math.floor(2000 + Math.random() * 1000)}/${Math.floor(100 + Math.random() * 100)}`,
      instDate: '2026-04-18',
      dueDate: '',
      debit: 0
    });

    // Dynamic invoice rows totaling to baseValue
    const invoiceCount = 6;
    let remaining = baseValue;
    const dateRange = [
      '2026-04-18',
      '2026-04-18',
      '2026-04-19',
      '2026-04-19',
      '2026-04-23',
      '2026-04-23'
    ];

    for (let i = 0; i < invoiceCount; i++) {
      let chunk;
      if (i === invoiceCount - 1) {
        chunk = remaining;
      } else {
        const ideal = baseValue / invoiceCount;
        chunk = Math.round(ideal * (0.85 + Math.random() * 0.3));
        remaining -= chunk;
      }

      generated.push({
        sno: String(i + 2),
        particulars: `Against Invoice - PHOS/2827/${3102 + i * 14} of Product - 31.54% P2O5 Beneficiate Rock phosphate`,
        instDate: dateRange[i] || fromDate,
        dueDate: '',
        debit: chunk
      });
    }

    setLedgerRows(generated);
  };

  useEffect(() => {
    handleView();
  }, [selectedEntity, fromDate, toDate]);

  const formatIndianCurrency = (num) => {
    if (num === 0) return '00.00';
    const x = Math.round(num).toString();
    let lastThree = x.substring(x.length - 3);
    const otherNumbers = x.substring(0, x.length - 3);
    if (otherNumbers !== '') lastThree = ',' + lastThree;
    const res = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + lastThree;
    return res + '.00';
  };

  const totalDebit = ledgerRows.reduce((sum, r) => sum + r.debit, 0);

  return (
    <div className="pg-inner" style={{ background: '#F7F8FC', minHeight: '100%', overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexShrink: 0 }}>
        <button className="btn-secondary btn-sm" onClick={onBack} style={{ fontWeight: '700' }}>
          ← Back to Reports
        </button>
        <button className="btn-primary btn-sm" onClick={() => alert('PDF / CSV generation triggered.')}>
          Export / Download
        </button>
      </div>

      <div style={{
        border: '1px solid #C4CDDF',
        borderRadius: '8px',
        padding: '24px',
        boxShadow: 'var(--sh-md)',
        background: '#fff'
      }}>
        {/* RSMML Official Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', paddingBottom: '16px', borderBottom: '2.5px solid #C4CDDF' }}>
          <div style={{
            width: '54px',
            height: '54px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--blue), var(--cyan))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: '22px',
            fontWeight: '800',
            fontFamily: "'Playfair Display', serif",
            boxShadow: '0 4px 12px rgba(26,86,219,0.25)',
            flexShrink: 0
          }}>R</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--navy)', letterSpacing: '0.01em' }}>Rajasthan State Mines and Minerals Limited (RSMML)</div>
            <div style={{ fontSize: '11px', color: 'var(--muted)', lineHeight: '1.4', marginTop: '3px' }}>
              Phosphate Mine, SBU & PC Rock Phosphate - Jhamarkotra Mines, Udaipur - 313015<br />
              Tel/Fax: +91-294-2342441-43, Email: minephos[at]rsmml[dot]gov[dot]in | CIN No.: U14109RJ1949SGC000505, GST No.: 08AAACR7857H1Z0
            </div>
          </div>
        </div>

        {/* Ledger Title */}
        <div style={{ margin: '14px 0', fontSize: '14px', fontWeight: '700', color: '#3A4A6B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Customer Ledger ({reportName})
        </div>

        {/* Filters Panel matching Screenshot */}
        <div style={{
          background: 'var(--off)',
          border: '1.5px solid var(--border)',
          borderRadius: 'var(--r)',
          padding: '16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: '16px',
          marginBottom: '20px'
        }}>
          <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--ink2)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {reportName.toLowerCase().includes('vendor') || reportName.toLowerCase().includes('emd') ? 'Vendor / Firm Name' : 'Contract / Description'}
            </label>
            {options.length > 0 ? (
              <select
                value={selectedEntity}
                onChange={handleEntityChange}
                style={{
                  padding: '8px 12px',
                  border: '1.5px solid var(--border)',
                  borderRadius: 'var(--r)',
                  background: '#fff',
                  fontFamily: "'Outfit', sans-serif",
                  fontSize: '13px',
                  outline: 'none',
                  color: 'var(--ink)'
                }}
              >
                {options.map(o => (
                  <option key={o.id} value={o.id}>{o.label}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={selectedEntity}
                onChange={(e) => { setSelectedEntity(e.target.value); setSelectedName(e.target.value); }}
                style={{
                  padding: '8px 12px',
                  border: '1.5px solid var(--border)',
                  borderRadius: 'var(--r)',
                  background: '#fff',
                  fontFamily: "'Outfit', sans-serif",
                  fontSize: '13px',
                  outline: 'none',
                  color: 'var(--ink)'
                }}
              />
            )}
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--ink2)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                style={{
                  padding: '8px 12px',
                  border: '1.5px solid var(--border)',
                  borderRadius: 'var(--r)',
                  background: '#fff',
                  fontFamily: "'Outfit', sans-serif",
                  fontSize: '13px',
                  outline: 'none'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'var(--ink2)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                style={{
                  padding: '8px 12px',
                  border: '1.5px solid var(--border)',
                  borderRadius: 'var(--r)',
                  background: '#fff',
                  fontFamily: "'Outfit', sans-serif",
                  fontSize: '13px',
                  outline: 'none'
                }}
              />
            </div>

            <button className="btn-secondary" onClick={handleView} style={{ padding: '8px 20px', fontWeight: '700', height: '37px', border: '1.5px solid #C4CDDF', background: 'var(--white)', color: 'var(--ink)' }}>
              VIEW
            </button>
          </div>
        </div>

        {/* Selected Entity Name Row */}
        <div style={{
          fontSize: '12px',
          fontWeight: '700',
          color: 'var(--navy)',
          padding: '8px 12px',
          borderBottom: '1px solid #C4CDDF',
          marginBottom: '16px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '24px'
        }}>
          <div>Customer / Entity Name: <span style={{ color: 'var(--blue)' }}>{selectedName}</span></div>
          <div>From: <span style={{ color: 'var(--blue)' }}>{new Date(fromDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span></div>
          <div>To: <span style={{ color: 'var(--blue)' }}>{new Date(toDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span></div>
        </div>

        {/* Ledger Grid Data Table */}
        <div className="tbl-wrap" style={{ border: '1px solid #C4CDDF', borderRadius: '4px', overflow: 'hidden' }}>
          <table style={{ borderCollapse: 'collapse', width: '100%' }}>
            <thead>
              <tr style={{ background: 'var(--off)', borderBottom: '2px solid #C4CDDF' }}>
                <th style={{ padding: '10px 12px', fontSize: '11px', fontWeight: '700', color: 'var(--ink2)', borderRight: '1px solid #C4CDDF', width: '60px' }}>S.No.</th>
                <th style={{ padding: '10px 12px', fontSize: '11px', fontWeight: '700', color: 'var(--ink2)', borderRight: '1px solid #C4CDDF' }}>Particulars</th>
                <th style={{ padding: '10px 12px', fontSize: '11px', fontWeight: '700', color: 'var(--ink2)', borderRight: '1px solid #C4CDDF', width: '130px' }}>Inst. Date</th>
                <th style={{ padding: '10px 12px', fontSize: '11px', fontWeight: '700', color: 'var(--ink2)', borderRight: '1px solid #C4CDDF', width: '130px' }}>Due Date</th>
                <th style={{ padding: '10px 12px', fontSize: '11px', fontWeight: '700', color: 'var(--ink2)', textAlign: 'right', width: '150px' }}>Debit (₹)</th>
              </tr>
            </thead>
            <tbody>
              {ledgerRows.map((row, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #C4CDDF', background: i % 2 === 0 ? '#fff' : '#F8FAFC' }}>
                  <td style={{ padding: '10px 12px', fontSize: '12px', borderRight: '1px solid #C4CDDF', color: 'var(--muted)', textAlign: 'center' }}>{row.sno || '—'}</td>
                  <td style={{ padding: '10px 12px', fontSize: '12.5px', borderRight: '1px solid #C4CDDF', color: 'var(--ink2)', fontWeight: row.particulars === 'Opening Balance' ? '600' : '400' }}>{row.particulars}</td>
                  <td style={{ padding: '10px 12px', fontSize: '12px', borderRight: '1px solid #C4CDDF', color: 'var(--ink2)', fontFamily: "'DM Mono', monospace" }}>
                    {row.instDate ? new Date(row.instDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </td>
                  <td style={{ padding: '10px 12px', fontSize: '12px', borderRight: '1px solid #C4CDDF', color: 'var(--ink2)', fontFamily: "'DM Mono', monospace" }}>
                    {row.dueDate ? new Date(row.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </td>
                  <td style={{ padding: '10px 12px', fontSize: '13px', color: 'var(--ink)', fontWeight: row.sno ? '500' : '400', fontFamily: "'DM Mono', monospace", textAlign: 'right' }}>
                    {row.debit > 0 ? formatIndianCurrency(row.debit) : '00.00'}
                  </td>
                </tr>
              ))}
              <tr style={{ background: '#EEF2F6', borderTop: '2px solid #C4CDDF', fontWeight: '700' }}>
                <td colSpan={4} style={{ padding: '12px', fontSize: '12.5px', color: 'var(--navy)', borderRight: '1px solid #C4CDDF' }}>Total</td>
                <td style={{ padding: '12px', fontSize: '13.5px', color: 'var(--navy)', fontFamily: "'DM Mono', monospace", textAlign: 'right' }}>
                  {formatIndianCurrency(totalDebit)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
