import React, { memo, startTransition, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  LayoutDashboard, Receipt, Utensils, Tags, History, BarChart3,
  Settings, Plus, Minus, Trash2, Printer, Search,
  Pencil, Save, X, Menu, CreditCard, LogOut, User, Lock, Eye, EyeOff,
  Sun, Moon, Mic, MicOff, Volume2, VolumeX
} from "lucide-react";
import { api } from "./api";
import { parseVoiceCommand } from "./voiceOrder";

const money = n => `₹${Number(n || 0).toFixed(2)}`;

function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState("ajay");
  const [password, setPassword] = useState("Ajay@1234");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await api.login(username, password);
      onLoginSuccess(user);
    } catch (err) {
      setError(err.message || "Invalid username or password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo"><img src="/images/logo.jpg" alt="AJ Billing" style={{ width: "64px", height: "64px", borderRadius: "50%", objectFit: "cover" }} /></div>
          <h1>AJ Billing</h1>
          <p>Owner Access Portal</p>
        </div>
        {error && <div className="login-error">⚠️ {error}</div>}
        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <label>Username</label>
            <div className="input-with-icon">
              <User size={18} />
              <input
                type="text"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </div>
          </div>
          <div className="input-group">
            <label>Password</label>
            <div className="input-with-icon">
              <Lock size={18} />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="toggle-pass"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" className="login-submit" disabled={loading}>
            {loading ? "Signing in..." : "Login to AJ Billing"}
          </button>
        </form>
        <div className="login-footer">
          <small>AJ Restaurant Management System</small>
        </div>
      </div>
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }
  componentDidCatch(error, errorInfo) {
    console.error("Navigation error caught:", error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "40px 20px", textAlign: "center", background: "#fff", borderRadius: "16px", margin: "20px auto", maxWidth: "600px", border: "1px solid #fee2e2" }}>
          <h2 style={{ color: "#dc2626", marginBottom: "8px" }}>⚠️ Something went wrong</h2>
          <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "20px" }}>{this.state.error?.message || "An unexpected rendering error occurred."}</p>
          <button className="primary" onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}>
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  const [user, setUser] = useState(() => api.getCurrentUser());
  const [page, setPage] = useState("billing");
  const [mobile, setMobile] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    const handleAuthInvalid = () => setUser(null);
    window.addEventListener("auth-invalid", handleAuthInvalid);
    return () => window.removeEventListener("auth-invalid", handleAuthInvalid);
  }, []);

  if (!user) {
    return <LoginPage onLoginSuccess={setUser} />;
  }

  const handleLogout = () => {
    api.logout();
    setUser(null);
  };

  const nav = [
    ["dashboard", "Dashboard", LayoutDashboard],
    ["billing", "New Bill", Receipt],
    ["items", "Food Items", Utensils],
    ["categories", "Categories", Tags],
    ["history", "Bill History", History],
    ["reports", "Reports", BarChart3],
    ["settings", "Settings", Settings],
  ];
  return <div className="app-shell">
    <aside className={"sidebar " + (mobile ? "open" : "")}>
      <div className="brand"><img src="/images/logo.jpg" alt="AJ Billing" style={{ width: "36px", height: "36px", borderRadius: "50%", objectFit: "cover" }} /><div><b>AJ Billing</b><small>Restaurant POS</small></div></div>
      <nav>{nav.map(([id, label, Icon]) => <button key={id} className={page === id ? "active" : ""} onClick={() => { startTransition(() => setPage(id)); setMobile(false) }}><Icon size={19} />{label}</button>)}</nav>
      <button className="logout" onClick={handleLogout} style={{ marginTop: "auto", cursor: "pointer" }}><LogOut size={18} /> Logout</button>
    </aside>
    {mobile && <div className="overlay" onClick={() => setMobile(false)} />}
    <main className="main">
      <header className="topbar">
        <button className="icon-btn mobile-menu" onClick={() => setMobile(true)}><Menu /></button>
        <div><h2>{nav.find(x => x[0] === page)?.[1]}</h2><span>{(() => { const d = new Date(); const dd = String(d.getDate()).padStart(2,'0'); const mm = String(d.getMonth()+1).padStart(2,'0'); const yyyy = d.getFullYear(); return `${dd}-${mm}-${yyyy}`; })()}</span></div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div className="theme-toggle">
            <button
              className={`theme-btn ${theme === "light" ? "active" : ""}`}
              onClick={() => setTheme("light")}
              title="Switch to Light Theme"
            >
              <Sun size={15} />
              <span>Light</span>
            </button>
            <button
              className={`theme-btn ${theme === "dark" ? "active" : ""}`}
              onClick={() => setTheme("dark")}
              title="Switch to Dark Theme"
            >
              <Moon size={15} />
              <span>Dark</span>
            </button>
          </div>
          <button className="avatar" title={`Logged in as ${user.name} (${user.role})`}>AJ</button>
          <div style={{ display: "flex", flexDirection: "column", fontSize: "13px", lineHeight: "1.2" }}>
            <span style={{ fontWeight: 700, color: "var(--text-main)" }}>{user.name}</span>
            <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>{user.role}</span>
          </div>
          <button className="secondary" onClick={handleLogout} style={{ padding: "6px 10px", fontSize: "12px", marginLeft: "6px" }} title="Logout">
            <LogOut size={14} />
          </button>
        </div>
      </header>
      <div className="content">
        <ErrorBoundary resetKey={page}>
          {page === "dashboard" && <Dashboard go={setPage} />}
          {page === "billing" && <Billing />}
          {page === "items" && <Items />}
          {page === "categories" && <Categories />}
          {page === "history" && <HistoryPage />}
          {page === "reports" && <Reports />}
          {page === "settings" && <SettingsPage />}
        </ErrorBoundary>
      </div>
    </main>
  </div>
}

function Dashboard({ go }) {
  const [data, setData] = useState(null);
  const [bills, setBills] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [dropdown, setDropdown] = useState(null); // bill.id of open dropdown
  const [viewBill, setViewBill] = useState(null); // bill to show in modal

  useEffect(() => {
    api.daily().then(setData).catch(console.error);
    api.bills().then(allBills => {
      const todayStr = new Date().toISOString().slice(0, 10);
      const todayBills = (allBills || []).filter(b => b.created_at && b.created_at.slice(0, 10) === todayStr);
      setBills(todayBills);
    }).catch(console.error);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!dropdown) return;
    const close = () => setDropdown(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [dropdown]);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  })();

  return (
    <div>
      <div className="welcome">
        <div><h1>{greeting} 👋</h1><p>Manage today's restaurant sales quickly.</p></div>
        <button className="primary" onClick={() => go("billing")}><Plus size={18} /> New Bill</button>
      </div>
      <div className="stats">
        <Stat title="Today's Sales" value={money(data?.summary?.total)} icon="₹" />
        <Stat title="Total Bills" value={data?.summary?.bills || 0} icon="🧾" />
        <Stat title="Cash Sales" value={money(data?.summary?.cash)} icon="💵" />
        <Stat title="UPI Sales" value={money(data?.summary?.upi)} icon="📱" />
      </div>

      {/* Today's Orders List */}
      <div className="panel" style={{ marginBottom: "18px" }}>
        <div className="panel-title" style={{ marginBottom: "14px" }}>
          <h3 style={{ margin: 0 }}>📋 Today's Orders ({bills.length})</h3>
        </div>
        {bills.length === 0 ? (
          <div style={{ textAlign: "center", padding: "30px 20px", color: "var(--text-muted)" }}>
            <Receipt size={36} style={{ opacity: 0.4, marginBottom: "8px" }} />
            <p style={{ margin: 0 }}>No orders printed today yet.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {bills.map((bill, idx) => (
              <div key={bill.id} style={{ border: "1px solid var(--border-color)", borderRadius: "10px", overflow: "visible", background: "var(--bg-card)" }}>

                {/* Order Header Row */}
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "14px 16px", background: expanded[bill.id] ? "var(--bg-subtle)" : "var(--bg-card)",
                  borderRadius: expanded[bill.id] ? "10px 10px 0 0" : "10px", gap: "12px"
                }}>
                  {/* Left: number badge + info */}
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1, minWidth: 0 }}>
                    <div style={{
                      width: "36px", height: "36px", borderRadius: "50%",
                      background: "var(--accent)", color: "#fff",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 700, fontSize: "14px", flexShrink: 0
                    }}>
                      {bills.length - idx}
                    </div>
                    <div style={{ textAlign: "left", minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: "14px", color: "var(--text-main)" }}>
                        Order {bills.length - idx}&nbsp;
                        <span style={{ fontSize: "12px", fontWeight: 400, color: "var(--text-muted)" }}>#{bill.bill_no}</span>
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                        {new Date(bill.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        &nbsp;·&nbsp;{bill.payment_method}
                        &nbsp;·&nbsp;{(bill.items || []).length} item{bill.items?.length !== 1 ? "s" : ""}
                      </div>
                    </div>
                  </div>

                  {/* Right: total + 3-dots */}
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
                    <span style={{ fontWeight: 700, fontSize: "16px", color: "var(--accent)" }}>
                      {money(bill.total)}
                    </span>

                    {/* 3-dots dropdown */}
                    <div style={{ position: "relative" }}>
                      <button
                        onClick={e => { e.stopPropagation(); setDropdown(dropdown === bill.id ? null : bill.id); }}
                        style={{
                          width: "32px", height: "32px", borderRadius: "8px",
                          background: "var(--bg-subtle)",
                          border: 0, cursor: "pointer", display: "flex", alignItems: "center",
                          justifyContent: "center", fontSize: "18px", color: "var(--text-main)",
                          letterSpacing: "1px", fontWeight: 700, transition: "background 0.15s"
                        }}
                        title="More options"
                      >
                        ···
                      </button>

                      {dropdown === bill.id && (
                        <div
                          onClick={e => e.stopPropagation()}
                          style={{
                            position: "absolute", right: 0, top: "38px", zIndex: 100,
                            background: "var(--bg-card)", border: "1px solid var(--border-color)",
                            borderRadius: "10px", boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
                            minWidth: "160px", overflow: "hidden"
                          }}
                        >
                          <button
                            onClick={() => {
                              setDropdown(null);
                              api.settings().then(s => printReceipt(bill, s));
                            }}
                            style={{
                              width: "100%", display: "flex", alignItems: "center", gap: "10px",
                              padding: "11px 14px", border: 0, background: "transparent",
                              cursor: "pointer", fontSize: "13px", fontWeight: 600, color: "var(--text-main)",
                              textAlign: "left", transition: "background 0.12s"
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = "var(--bg-subtle)"}
                            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                          >
                            <Printer size={15} /> Print Again
                          </button>
                          <div style={{ height: "1px", background: "var(--border-subtle)" }} />
                          <button
                            onClick={() => {
                              setDropdown(null);
                              setExpanded(prev => ({ ...prev, [bill.id]: !prev[bill.id] }));
                            }}
                            style={{
                              width: "100%", display: "flex", alignItems: "center", gap: "10px",
                              padding: "11px 14px", border: 0, background: "transparent",
                              cursor: "pointer", fontSize: "13px", fontWeight: 600, color: "var(--text-main)",
                              textAlign: "left", transition: "background 0.12s"
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = "var(--bg-subtle)"}
                            onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                          >
                            <Receipt size={15} /> {expanded[bill.id] ? "Hide Details" : "View Details"}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded items list */}
                {expanded[bill.id] && (
                  <div style={{ padding: "0 16px 14px", borderTop: "1px solid var(--border-subtle)" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", marginTop: "10px" }}>
                      <thead>
                        <tr>
                          <th style={{ textAlign: "left", padding: "7px 10px", fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", borderBottom: "1px solid var(--border-subtle)" }}>Item</th>
                          <th style={{ textAlign: "center", padding: "7px 10px", fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", borderBottom: "1px solid var(--border-subtle)" }}>Qty</th>
                          <th style={{ textAlign: "right", padding: "7px 10px", fontSize: "11px", color: "var(--text-muted)", fontWeight: 600, textTransform: "uppercase", borderBottom: "1px solid var(--border-subtle)" }}>Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(bill.items || []).map((item, i) => (
                          <tr key={i} style={{ background: i % 2 === 0 ? "var(--bg-subtle)" : "var(--bg-card)" }}>
                            <td style={{ padding: "9px 10px", fontSize: "13px", color: "var(--text-main)", fontWeight: 500, borderBottom: "1px solid var(--border-subtle)" }}>{item.item_name}</td>
                            <td style={{ padding: "9px 10px", fontSize: "13px", textAlign: "center", color: "var(--text-muted)", borderBottom: "1px solid var(--border-subtle)" }}>× {item.quantity}</td>
                            <td style={{ padding: "9px 10px", fontSize: "13px", textAlign: "right", fontWeight: 600, color: "var(--accent)", borderBottom: "1px solid var(--border-subtle)" }}>{money(item.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr>
                          <td colSpan={2} style={{ padding: "10px 10px 0", fontWeight: 700, fontSize: "13px", color: "var(--text-main)" }}>Total</td>
                          <td style={{ padding: "10px 10px 0", textAlign: "right", fontWeight: 700, fontSize: "15px", color: "var(--accent)" }}>{money(bill.total)}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


function Stat({ title, value, icon }) { return <div className="stat"><div className="stat-icon">{icon}</div><div><span>{title}</span><strong>{value}</strong></div></div> }

const ProductCard = memo(function ProductCard({ item, onAdd }) {
  return (
    <button className="product-card" onClick={() => onAdd(item)}>
      <img
        className="product-image"
        src={item.image}
        alt={item.name}
        width="86"
        height="86"
        loading="lazy"
        decoding="async"
      />
      <div className="product-name">{item.name}</div>
      <div className="product-price">₹{Number(item.price).toFixed(2)}</div>
    </button>
  );
});

function Billing() {
  const [items, setItems] = useState([]), [cats, setCats] = useState([]), [cat, setCat] = useState("All"), [search, setSearch] = useState("");
  const [cart, setCart] = useState([]), [payment, setPayment] = useState("Cash"), [settings, setSettings] = useState(null), [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true), [error, setError] = useState(null);
  const [showSplitModal, setShowSplitModal] = useState(false), [upiAmount, setUpiAmount] = useState(""), [cashAmount, setCashAmount] = useState("");
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [voiceSpeak, setVoiceSpeak] = useState(true);
  const [voiceFeedback, setVoiceFeedback] = useState(null);
  const [voiceManualText, setVoiceManualText] = useState("");
  const recognitionRef = useRef(null);
  const pendingInterimRef = useRef("");
  const gotFinalRef = useRef(false);
  const itemsRef = useRef(items);
  const catsRef = useRef(cats);
  const voiceSpeakRef = useRef(voiceSpeak);

  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { catsRef.current = cats; }, [cats]);
  useEffect(() => { voiceSpeakRef.current = voiceSpeak; }, [voiceSpeak]);

  const speechSupported = typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const speakFeedback = (text) => {
    if (!voiceSpeakRef.current || typeof window === "undefined" || !("speechSynthesis" in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.05;
      window.speechSynthesis.speak(utter);
    } catch {}
  };

  const stopVoiceAssistant = () => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }
    setListening(false);
    setInterimText("");
  };

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
    };
  }, []);

  const loadData = (forceReseed = false) => {
    setLoading(true);
    setError(null);
    Promise.all([api.items(forceReseed), api.categories(), api.settings()]).then(([i, c, s]) => {
      if (!Array.isArray(i)) {
        throw new Error("Invalid menu items response from server");
      }
      if (i.length === 0 && !forceReseed) {
        return loadData(true);
      }
      const normalized = i.map(item => ({
        ...item,
        available: item.available !== undefined && item.available !== null ? (item.available == 1 || item.available === true || item.available === "1" || item.available === "true" ? 1 : 0) : 1,
        image: item.image || "/images/food-placeholder.jpg"
      }));
      setItems(normalized);
      setCats(Array.isArray(c) ? c : []);
      setSettings(s);
      setCart(prevCart => {
        if (!prevCart || !prevCart.length) return [];
        return prevCart.map(cartItem => {
          const fresh = normalized.find(x => String(x.id) === String(cartItem.id));
          return fresh ? { ...cartItem, price: fresh.price, name: fresh.name, image: fresh.image } : cartItem;
        });
      });
    }).catch(err => {
      console.error("Failed to load billing data:", err);
      setError(err.message || "Failed to load data from server");
    }).finally(() => {
      setLoading(false);
    });
  };

  useEffect(() => { loadData(); }, []);

  const deferredCat = useDeferredValue(cat);
  const deferredSearch = useDeferredValue(search);

  const filtered = useMemo(() => items.filter(x => {
    const matchCat = !deferredCat || deferredCat === "All" || (x.category_name && x.category_name.trim().toLowerCase() === deferredCat.trim().toLowerCase()) || String(x.category_id) === String(deferredCat);
    const matchSearch = !deferredSearch || x.name.toLowerCase().includes(deferredSearch.toLowerCase());
    return matchCat && matchSearch;
  }), [items, deferredCat, deferredSearch]);

  const total = cart.reduce((s, x) => s + x.price * x.quantity, 0);

  const add = useCallback((item, qty = 1) => {
    const count = Math.max(1, Number(qty) || 1);
    setCart(c => {
      const found = c.find(x => x.id === item.id);
      return found
        ? c.map(x => x.id === item.id ? { ...x, price: item.price, name: item.name, image: item.image, quantity: x.quantity + count } : x)
        : [...c, { ...item, quantity: count }];
    });
  }, []);
  function change(id, d) { setCart(c => c.map(x => x.id === id ? { ...x, quantity: x.quantity + d } : x).filter(x => x.quantity > 0)) }

  function applyVoiceTranscript(transcript) {
    const cleaned = String(transcript || "").trim();
    if (!cleaned) return;
    if (/^(?:stop|stop\s+listening|stop\s+voice|done)$/i.test(cleaned)) {
      stopVoiceAssistant();
      setVoiceFeedback({ transcript: cleaned, message: "Voice assistant stopped.", tone: "info", suggestions: [] });
      return;
    }

    const parsed = parseVoiceCommand(cleaned, itemsRef.current, catsRef.current);

    if (parsed.type === "clear") {
      setCart([]);
      setVoiceFeedback({ transcript: cleaned, message: "Cleared current bill.", tone: "success", suggestions: [] });
      speakFeedback("Cleared current bill");
      return;
    }

    if (parsed.type === "filter") {
      setCat(parsed.category);
      setSearch(parsed.search || "");
      const label = parsed.category === "All" ? "all items" : parsed.category;
      setVoiceFeedback({ transcript: cleaned, message: `Showing ${label}.`, tone: "info", suggestions: [] });
      speakFeedback(`Showing ${label}`);
      return;
    }

    const { actions, suggestions, unmatched } = parsed;
    if (actions.length > 0) {
      setCart(prev => {
        let next = [...prev];
        for (const act of actions) {
          const idx = next.findIndex(x => x.id === act.item.id);
          if (act.action === "remove") {
            if (idx !== -1) {
              const newQty = next[idx].quantity - act.quantity;
              if (newQty <= 0) next.splice(idx, 1);
              else next[idx] = { ...next[idx], quantity: newQty };
            }
          } else {
            if (idx !== -1) {
              next[idx] = {
                ...next[idx],
                price: act.item.price,
                name: act.item.name,
                image: act.item.image,
                quantity: next[idx].quantity + act.quantity,
              };
            } else {
              next.push({ ...act.item, quantity: act.quantity });
            }
          }
        }
        return next;
      });

      const parts = actions.map(a => `${a.action === "remove" ? "Removed" : "Added"} ${a.quantity} × ${a.item.name}`);
      const summary = parts.join(", ");
      const extra = unmatched.length ? ` (Unmatched: ${unmatched.join(", ")})` : "";
      setVoiceFeedback({
        transcript: cleaned,
        message: `${summary}${extra}`,
        tone: unmatched.length ? "info" : "success",
        suggestions,
      });
      speakFeedback(parts.map(p => p.replace("×", "")).join(", "));
      return;
    }

    setVoiceFeedback({
      transcript: cleaned,
      message: unmatched.length ? `No menu item matched "${unmatched.join(", ")}".` : "Didn't catch any item name. Try again.",
      tone: "error",
      suggestions,
    });
  }

  function startRecognition(lang = "en-IN", isFallback = false) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return;

    // Cancel any ongoing speech synthesis so the mic never hears itself
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }

    const rec = new SpeechRec();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 3;

    pendingInterimRef.current = "";
    gotFinalRef.current = false;

    rec.onstart = () => {
      setListening(true);
      setInterimText("");
      setVoiceFeedback({
        transcript: "",
        message: "Listening... Speak clearly (e.g. \"2 butter naan and 1 chicken 65\")",
        tone: "info",
        suggestions: [],
      });
    };

    rec.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const text = res[0]?.transcript || "";
        if (res.isFinal) {
          gotFinalRef.current = true;
          pendingInterimRef.current = "";
          setInterimText("");
          applyVoiceTranscript(text);
        } else {
          interim += text;
        }
      }
      if (interim.trim()) {
        pendingInterimRef.current = interim.trim();
        setInterimText(interim.trim());
      }
    };

    rec.onerror = (event) => {
      if (event.error === "language-not-supported" && !isFallback) {
        startRecognition("en-US", true);
        return;
      }
      const msg =
        event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "Microphone permission denied. Allow microphone access in browser settings or type your order below."
          : event.error === "no-speech"
          ? "No speech detected. Tap Voice Order and speak closer to the mic, or type your order below."
          : event.error === "audio-capture"
          ? "No microphone found. Connect a microphone or type your order below."
          : event.error === "network"
          ? "Browser speech service failed (network/browser restriction). Try Google Chrome/Edge online, or type your order below."
          : event.error === "aborted"
          ? ""
          : `Voice error (${event.error}). You can type your order below.`;
      if (msg) {
        setVoiceFeedback({ transcript: "", message: msg, tone: "error", suggestions: [] });
      }
      setListening(false);
      setInterimText("");
      pendingInterimRef.current = "";
    };

    rec.onend = () => {
      setListening(false);
      setInterimText("");
      if (!gotFinalRef.current && pendingInterimRef.current) {
        const fallbackText = pendingInterimRef.current;
        pendingInterimRef.current = "";
        applyVoiceTranscript(fallbackText);
      }
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch (err) {
      setVoiceFeedback({ transcript: "", message: err.message || "Unable to start microphone.", tone: "error", suggestions: [] });
      setListening(false);
    }
  }

  function toggleVoiceAssistant() {
    if (!speechSupported) {
      setVoiceFeedback({
        transcript: "",
        message: "Live voice recognition is not supported in this browser (try Chrome or Edge), or type your order below.",
        tone: "error",
        suggestions: [],
      });
      return;
    }

    if (listening) {
      stopVoiceAssistant();
      return;
    }

    startRecognition("en-IN", false);
  }

  const handleSplitPayment = () => {
    const upi = Number(upiAmount) || 0;
    const cash = Number(cashAmount) || 0;
    if (upi + cash !== total) { return alert(`Total must equal ₹${total.toFixed(2)}`); }
    setPayment({ type: "Split", upi, cash });
    setShowSplitModal(false);
    setUpiAmount("");
    setCashAmount("");
  };

  async function savePrint() {
    if (!cart.length) return alert("Add items first");
    setSaving(true);
    try {
      const isSplit = typeof payment === "object";
      const paymentMethod = isSplit ? `Split: ₹${payment.upi.toFixed(2)} UPI + ₹${payment.cash.toFixed(2)} Cash` : payment;
      const billData = {
        items: cart,
        payment_method: paymentMethod,
        cash_amount: isSplit ? payment.cash : (payment === "Cash" ? total : 0),
        upi_amount: isSplit ? payment.upi : (payment === "UPI" ? total : 0),
        card_amount: !isSplit && payment === "Card" ? total : 0
      };
      const bill = await api.createBill(billData);
      const full = await api.bill(bill.id);
      const latestSettings = await api.settings();
      setSettings(latestSettings);
      setCart([]);
      setPayment("Cash");
      printReceipt(full, latestSettings);
    } catch (e) { alert(e.message) } finally { setSaving(false) }
  }

  return <>
    <div className="billing-grid">
      <section className="menu-panel billing-menu-shell">
        <div className="menu-toolbar">
          <div className="menu-search"><Search size={22} /><input placeholder="Search food..." value={search} onChange={e => setSearch(e.target.value)} /></div>
          <div className="voice-controls">
            <button
              type="button"
              className={`voice-btn ${listening ? "listening" : ""}`}
              onClick={toggleVoiceAssistant}
              title={listening ? "Stop voice order" : "Order by voice"}
            >
              {listening ? <MicOff size={18} /> : <Mic size={18} />}
              <span>{listening ? "Listening..." : "Voice Order"}</span>
            </button>
            <button
              type="button"
              className={`voice-mute-btn ${voiceSpeak ? "active" : ""}`}
              onClick={() => setVoiceSpeak(v => !v)}
              title={voiceSpeak ? "Voice reply On" : "Voice reply Off"}
            >
              {voiceSpeak ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
          </div>
        </div>
        {(listening || voiceFeedback) && (
          <div className={`voice-banner ${listening ? "listening" : voiceFeedback?.tone === "error" ? "error" : ""}`}>
            <div className="voice-banner-head">
              <div>
                <strong>{listening ? "🎙️ Voice Assistant Active" : "🎙️ Voice Assistant"}</strong>
                {interimText ? (
                  <span style={{ marginLeft: "8px", color: "var(--accent)" }}>"{interimText}..."</span>
                ) : voiceFeedback?.transcript ? (
                  <span style={{ marginLeft: "8px", color: "var(--text-muted)" }}>Heard: "{voiceFeedback.transcript}"</span>
                ) : null}
                {voiceFeedback?.message && (
                  <div style={{ marginTop: "4px", color: voiceFeedback.tone === "error" ? "#dc2626" : "var(--text-muted)", fontSize: "13px" }}>
                    {voiceFeedback.message}
                  </div>
                )}
              </div>
              {!listening && (
                <button
                  type="button"
                  onClick={() => setVoiceFeedback(null)}
                  style={{ background: "transparent", color: "var(--text-muted)", padding: "4px" }}
                  title="Dismiss"
                >
                  <X size={16} />
                </button>
              )}
            </div>
            {voiceFeedback?.suggestions?.length > 0 && (
              <div className="voice-suggestions">
                <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Did you mean:</span>
                {voiceFeedback.suggestions.map(s => (
                  <button
                    key={s.id}
                    type="button"
                    className="voice-suggest-chip"
                    onClick={() => {
                      add(s, 1);
                      setVoiceFeedback({ transcript: voiceFeedback.transcript, message: `Added 1 × ${s.name}`, tone: "success", suggestions: [] });
                    }}
                  >
                    + {s.name} (₹{Number(s.price).toFixed(0)})
                  </button>
                ))}
              </div>
            )}
            <form
              className="voice-quick-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (!voiceManualText.trim()) return;
                applyVoiceTranscript(voiceManualText);
                setVoiceManualText("");
              }}
            >
              <input
                type="text"
                placeholder='Type command if mic unavailable (e.g. "2 butter naan and 1 chicken 65")'
                value={voiceManualText}
                onChange={(e) => setVoiceManualText(e.target.value)}
              />
              <button type="submit">Apply</button>
            </form>
          </div>
        )}
        <div className="menu-chips">
          <button className={!cat || cat === "All" ? "chip active" : "chip"} onClick={() => startTransition(() => setCat("All"))}>All Items</button>
          {cats.map(c => <button className={cat === c.name || String(cat) === String(c.id) ? "chip active" : "chip"} key={c.id} onClick={() => startTransition(() => setCat(c.name))}>{c.name}</button>)}
        </div>
        <div className="product-grid">
          {loading ? (
            <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "40px 20px", color: "var(--text-muted)" }}>
              <p>Loading menu items...</p>
            </div>
          ) : error ? (
            <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "40px 20px", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "16px", color: "#991b1b" }}>
              <p style={{ fontWeight: 600, marginBottom: "8px" }}>⚠️ Unable to load menu items</p>
              <p style={{ fontSize: "14px", marginBottom: "16px" }}>{error}</p>
              <button className="primary" onClick={loadData}>Retry</button>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "40px 20px", background: "var(--bg-card)", borderRadius: "16px", color: "var(--text-muted)", border: "1px dashed var(--border-color)" }}>
              <Utensils size={40} style={{ marginBottom: "12px", opacity: 0.5, margin: "0 auto 12px" }} />
              <h3 style={{ fontSize: "18px", color: "var(--text-main)", marginBottom: "6px" }}>No food items found</h3>
              <p style={{ fontSize: "14px", margin: 0 }}>
                {search ? `No items match "${search}"` : cat && cat !== "All" ? `No items available under "${cat}"` : "No available food items in the database."}
              </p>
              <div style={{ marginTop: "16px", display: "flex", gap: "10px", justifyContent: "center" }}>
                {(search || (cat && cat !== "All")) && (
                  <button className="secondary" onClick={() => { setSearch(""); setCat("All"); }}>
                    Clear Filter & Show All
                  </button>
                )}
                <button className="primary" onClick={() => loadData(true)}>
                  Reload Menu Items
                </button>
              </div>
            </div>
          ) : (
            filtered.map(x => <ProductCard key={x.id} item={x} onAdd={add} />)
          )}
        </div>
      </section>
      <section className="cart-panel">
        <div className="cart-head"><h3>Current Bill</h3><span>{cart.reduce((s, x) => s + x.quantity, 0)} items</span></div>
        <div className="cart-items">{cart.length === 0 ? <div className="empty"><Receipt size={40} /><p>No items added</p><small>Select food items to start a bill.</small></div> : cart.map(x => <div className="cart-item" key={x.id}><div><b>{x.name}</b><small>{money(x.price)} each</small></div><div className="qty"><button onClick={() => change(x.id, -1)}><Minus size={14} /></button><b>{x.quantity}</b><button onClick={() => change(x.id, 1)}><Plus size={14} /></button></div><strong>{money(x.price * x.quantity)}</strong></div>)}</div>
        <div className="bill-bottom">
          <div className="total-line"><span>Subtotal</span><b>{money(total)}</b></div>
          <div className="total-line grand"><span>Total</span><b>{money(total)}</b></div>
          <div className="payment"><span>Payment</span><div><button className={payment === "Cash" ? "pay selected" : "pay"} onClick={() => setPayment("Cash")}>💵 Cash</button><button className={payment === "UPI" ? "pay selected" : "pay"} onClick={() => setPayment("UPI")}>📱 UPI</button><button className={typeof payment === "object" ? "pay selected" : "pay"} onClick={() => setShowSplitModal(true)}>🔄 Half</button></div></div>
          <div className="action-row"><button className="secondary" onClick={() => setCart([])}>Reset Orders</button><button disabled={saving || !cart.length} className="primary print" onClick={savePrint}><Printer size={18} />{saving ? "Saving..." : "Save & Print"}</button></div>
        </div>
      </section>
    </div>
    {showSplitModal && <Modal title="Split Payment" onClose={() => { setShowSplitModal(false); setUpiAmount(""); setCashAmount("") }}><form onSubmit={e => { e.preventDefault(); handleSplitPayment() }} className="form"><label>UPI Amount<input type="number" step="0.01" min="0" value={upiAmount} onChange={e => setUpiAmount(e.target.value)} required placeholder="Enter UPI amount" /></label><label>Cash Amount<input type="number" step="0.01" min="0" value={cashAmount} onChange={e => setCashAmount(e.target.value)} required placeholder="Enter Cash amount" /></label><div style={{ background: "var(--bg-subtle)", border: "1px solid var(--border-color)", padding: "12px", borderRadius: "8px", marginBottom: "16px", fontSize: "14px" }}><div>Total Amount: ₹{total.toFixed(2)}</div><div>UPI: ₹{(Number(upiAmount) || 0).toFixed(2)}</div><div>Cash: ₹{(Number(cashAmount) || 0).toFixed(2)}</div><div style={{ fontWeight: "bold", marginTop: "8px" }}>Sum: ₹{(Number(upiAmount || 0) + Number(cashAmount || 0)).toFixed(2)}</div></div><div className="action-row"><button type="button" className="secondary" onClick={() => { setShowSplitModal(false); setUpiAmount(""); setCashAmount("") }}>Cancel</button><button type="submit" className="primary">Confirm Split Payment</button></div></form></Modal>}
  </>
}

function Items() {
  const [items, setItems] = useState([]), [cats, setCats] = useState([]), [editing, setEditing] = useState(null), [show, setShow] = useState(false), [search, setSearch] = useState("");
  const load = () => {
    Promise.all([api.items(), api.categories()]).then(([i, c]) => { setItems(i || []); setCats(c || []) }).catch(console.error);
  };
  useEffect(() => { load(); }, []);
  const save = async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const body = {
      name: f.get("name"),
      category_id: f.get("category_id") || null,
      price: Number(f.get("price")),
      image: f.get("image") || "",
      available: f.get("available") === "on"
    };
    editing ? await api.editItem(editing.id, body) : await api.addItem(body);
    setShow(false);
    setEditing(null);
    load();
  };
  const deferredSearch = useDeferredValue(search);
  const list = useMemo(() => (items || []).filter(x => (x?.name || "").toLowerCase().includes((deferredSearch || "").toLowerCase())), [items, deferredSearch]);
  return <div><Toolbar title="Food Items" search={search} setSearch={setSearch} action={() => { setEditing(null); setShow(true) }} label="Add Item" />
    <div className="panel table-wrap"><table><thead><tr><th>Image</th><th>Item</th><th>Category</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead><tbody>{list.map(x => <tr key={x.id}><td><img src={x.image || "/images/food-placeholder.jpg"} alt={x.name} width="44" height="44" loading="lazy" decoding="async" style={{ width: 44, height: 44, borderRadius: "50%", objectFit: "cover" }} /></td><td>{x.name}</td><td>{x.category_name || "Uncategorized"}</td><td>{money(x.price)}</td><td><span className={x.available ? "badge success" : "badge"}>{x.available ? "Available" : "Unavailable"}</span></td><td className="actions"><button onClick={() => { setEditing(x); setShow(true) }}><Pencil size={16} /></button><button onClick={async () => { if (confirm("Delete item?")) { await api.deleteItem(x.id); load() } }}><Trash2 size={16} /></button></td></tr>)}</tbody></table></div>
    {show && <Modal title={editing ? "Edit Item" : "Add Food Item"} onClose={() => { setShow(false); setEditing(null) }}><form onSubmit={save} className="form"><label>Item Name<input name="name" defaultValue={editing?.name || ""} required /></label><label>Category<select name="category_id" defaultValue={editing?.category_id || ""}><option value="">Select category</option>{(cats || []).map(c => <option value={c.id} key={c.id}>{c.name}</option>)}</select></label><label>Price<input name="price" type="number" step="0.01" min="0" defaultValue={editing?.price || ""} required /></label><label>Image URL<input name="image" defaultValue={editing?.image || ""} placeholder="https://images.unsplash.com/..." /></label><label className="check"><input name="available" type="checkbox" defaultChecked={editing ? !!editing.available : true} /> Available</label><button className="primary"><Save size={17} /> Save Item</button></form></Modal>}</div>
}

function Categories() {
  const [cats, setCats] = useState([]), [name, setName] = useState(""), [editing, setEditing] = useState(null);
  const load = () => { api.categories().then(c => setCats(c || [])).catch(console.error); };
  useEffect(() => { load(); }, []);
  async function save() { if (!name.trim()) return; if (editing) await api.editCategory(editing.id, name); else await api.addCategory(name); setName(""); setEditing(null); load() }
  return <div><div className="panel category-add"><div><h3>{editing ? "Edit Category" : "Add Category"}</h3><p>Create menu categories.</p></div><div className="inline-form"><input placeholder="Category name" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === "Enter" && save()} /><button className="primary" onClick={save}><Plus size={17} />{editing ? "Update" : "Add"}</button>{editing && <button className="secondary" onClick={() => { setEditing(null); setName("") }}><X size={17} /></button>}</div></div>
    <div className="category-grid">{(cats || []).map(c => <div className="category-card" key={c.id}><span>🏷️</span><div><b>{c.name}</b><small>Menu category</small></div><div className="actions"><button onClick={() => { setEditing(c); setName(c.name) }}><Pencil size={16} /></button><button onClick={async () => { if (confirm("Delete category?")) { await api.deleteCategory(c.id); load() } }}><Trash2 size={16} /></button></div></div>)}</div></div>
}

function HistoryPage() {
  const [bills, setBills] = useState([]), [search, setSearch] = useState(""), [selected, setSelected] = useState(null);
  const load = () => { api.bills().then(b => setBills(b || [])).catch(console.error); };
  useEffect(() => { load(); }, []);
  const list = (bills || []).filter(x => (x?.bill_no || "").toLowerCase().includes((search || "").toLowerCase()));
  return <div><Toolbar title="Bill History" search={search} setSearch={setSearch} />
    <div className="panel table-wrap"><table><thead><tr><th>Bill No.</th><th>Date & Time</th><th>Payment</th><th>Amount</th><th>Action</th></tr></thead><tbody>{list.map(x => <tr key={x.id}><td><b>{x.bill_no}</b></td><td>{new Date(x.created_at).toLocaleString()}</td><td>{x.payment_method}</td><td>{money(x.total)}</td><td><button className="view-btn" onClick={async () => setSelected(await api.bill(x.id))}>View / Reprint</button></td></tr>)}</tbody></table></div>
    {selected && <BillModal bill={selected} onClose={() => setSelected(null)} />}</div>
}

function BillModal({ bill, onClose }) { const [s, setS] = useState(null); useEffect(() => { api.settings().then(setS).catch(console.error); }, []); return <Modal title={`Bill ${bill.bill_no}`} onClose={onClose}><div className="receipt-preview"><ReceiptContent bill={bill} settings={s} /></div><button className="primary full" onClick={() => printReceipt(bill, s)}><Printer size={17} /> Reprint Bill</button></Modal> }

function Reports() {
  const [data, setData] = useState(null); useEffect(() => { api.daily().then(setData).catch(console.error) }, []);
  return <div><div className="report-header"><div><h1>Today's Report</h1><p>Sales summary for today.</p></div><button className="secondary" onClick={() => window.print()}>Print Report</button></div><div className="stats"><Stat title="Total Sales" value={money(data?.summary?.total)} icon="₹" /><Stat title="Bills" value={data?.summary?.bills || 0} icon="🧾" /><Stat title="Cash" value={money(data?.summary?.cash)} icon="💵" /><Stat title="UPI" value={money(data?.summary?.upi)} icon="📱" /></div><div className="panel"><div className="panel-title"><h3>Top Selling Items</h3></div><div className="table-wrap"><table><thead><tr><th>Item</th><th>Qty Sold</th><th>Sales</th></tr></thead><tbody>{(data?.top || []).map(x => <tr key={x.name}><td>{x.name}</td><td>{x.quantity}</td><td>{money(x.amount)}</td></tr>)}</tbody></table></div></div></div>
}

function SettingsPage() {
  const [form, setForm] = useState(null);
  const [showClearModal, setShowClearModal] = useState(false);
  const [clearPassword, setClearPassword] = useState("");
  useEffect(() => { api.settings().then(setForm).catch(console.error); }, []);
  if (!form) return <div className="loading">Loading...</div>;
  const save = async e => { e.preventDefault(); await api.saveSettings(form); alert("Settings saved") };
  const handleClearData = async () => {
    if (!clearPassword) { return alert("Please enter password"); }
    try {
      await api.clearData(clearPassword);
      alert("All data cleared successfully!");
      setShowClearModal(false);
      setClearPassword("");
    } catch (e) {
      alert("Error: " + e.message);
    }
  };
  return <div className="settings-grid"><form className="panel form" onSubmit={save}><div><h3>Restaurant Information</h3><p>These details appear on printed receipts.</p></div><label>Restaurant Name<input value={form.restaurant_name} onChange={e => setForm({ ...form, restaurant_name: e.target.value })} /></label><label>Address<textarea value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} /></label><label>Phone<input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></label><label>Paper Size<select value={form.paper_size} onChange={e => setForm({ ...form, paper_size: e.target.value })}><option>80mm</option><option>58mm</option></select></label><button className="primary"><Save size={17} /> Save Settings</button></form><div className="panel"><h3>Printer Setup</h3><p>Install the thermal printer in Windows first.</p><div className="printer-box"><Printer size={38} /><b>Thermal Printer</b><span>Use an ESC/POS-compatible printer.</span><button className="secondary" onClick={() => printTest(form)}>Print Test Receipt</button></div></div><div className="panel"><h3>Danger Zone</h3><p>Clear all orders and bills data.</p><button className="secondary danger" onClick={() => setShowClearModal(true)}>Clear All Data</button></div>{showClearModal && <Modal title="Clear All Data" onClose={() => { setShowClearModal(false); setClearPassword("") }}><form onSubmit={e => { e.preventDefault(); handleClearData() }} className="form"><p style={{ color: "#d32f2f", fontWeight: "bold" }}>⚠️ This will permanently delete all orders and bills. This cannot be undone!</p><label>Enter Password to Confirm<input type="password" placeholder="Enter password" value={clearPassword} onChange={e => setClearPassword(e.target.value)} required autoFocus /></label><div className="action-row"><button type="button" className="secondary" onClick={() => { setShowClearModal(false); setClearPassword("") }}>Cancel</button><button type="submit" className="secondary danger">Clear All Data</button></div></form></Modal>}</div>
}

function Toolbar({ title, search, setSearch, action, label }) { return <div className="toolbar"><div><h1>{title}</h1><p>Manage your restaurant data.</p></div><div className="toolbar-actions">{search !== undefined && <div className="search"><Search size={18} /><input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} /></div>}{action && <button className="primary" onClick={action}><Plus size={18} />{label}</button>}</div></div> }

function Modal({ title, onClose, children }) { return <div className="modal-bg" onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="modal"><div className="modal-head"><h3>{title}</h3><button onClick={onClose}><X /></button></div>{children}</div></div> }

function getHeaderDetails(bill, settings) {
  const name = (bill?.restaurant_name && bill.restaurant_name.trim()) || (settings?.restaurant_name && settings.restaurant_name.trim()) || "AJ Restaurant";
  const address = (bill?.address && bill.address.trim()) || (settings?.address && settings.address.trim()) || "Main Road, Sudimalla, Telangana – 507123";
  const rawPhone = (bill?.phone && bill.phone.trim()) || (settings?.phone && settings.phone.trim()) || "9866330527";
  const phone = rawPhone.includes("📞") ? rawPhone : (rawPhone.includes("Ph") || rawPhone.includes("Mob")) ? rawPhone : `📞 ${rawPhone}`;
  return { name, address, phone };
}

function ReceiptContent({ bill, settings }) {
  const { name, address, phone } = getHeaderDetails(bill, settings);

  return (
    <div className="receipt">
      <div className="watermark">AJ</div>
      <div className="receipt-content">
        <h2>{name}</h2>
        <p style={{ whiteSpace: "pre-line" }}>{address}</p>
        <p>{phone}</p>
        <hr />
        <div>Bill: {bill.bill_no}</div>
        <div>{new Date(bill.created_at).toLocaleString()}</div>
        <hr />
        {bill.items?.map((x, i) => (
          <div className="rline" key={i}>
            <span>{x.item_name} x{x.quantity}</span>
            <span>{money(x.amount)}</span>
          </div>
        ))}
        <hr />
        <div className="rline bold">
          <span>TOTAL</span>
          <span>{money(bill.total)}</span>
        </div>
        <div className="center">Payment: {bill.payment_method}</div>
        <hr />
        <div className="center">Thank You! Visit Again</div>
      </div>
    </div>
  );
}

function printReceipt(bill, settings) {
  const html = `<!doctype html><html><head><title>${bill.bill_no}</title><style>@page{size:${settings?.paper_size || "80mm"} auto;margin:0}body{-webkit-print-color-adjust:exact;print-color-adjust:exact;font-family:Arial,sans-serif;width:${settings?.paper_size === "58mm" ? "58mm" : "80mm"};margin:0 auto;padding:5mm;box-sizing:border-box;font-size:12px}.receipt{position:relative;text-align:left;background:#fff;overflow:hidden;padding:10px 5px}.watermark{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);opacity:0.15;pointer-events:none;z-index:0;user-select:none;font-family:'Inter',Arial,sans-serif;font-size:110px;font-weight:900;-webkit-text-stroke:2px #000;color:#000;white-space:nowrap;letter-spacing:15px}.receipt-content{position:relative;z-index:1}.center{text-align:center}.receipt h2{text-align:center;margin:0 0 4px;font-size:18px}.receipt p{text-align:center;margin:2px 0;white-space:pre-line}.rline{display:flex;justify-content:space-between;gap:10px;margin:5px 0}.bold{font-weight:bold;font-size:15px}hr{border:0;border-top:1px dashed #000;margin:7px 0}</style></head><body>${buildReceiptHTML(bill, settings)}<script>window.onload=()=>{setTimeout(()=>{window.print();window.onafterprint=()=>window.close()},200)}<\/script></body></html>`;
  const w = window.open("", "_blank", "width=420,height=700");
  if (!w) return alert("Please allow popups for printing.");
  w.document.write(html);
  w.document.close();
}

function buildReceiptHTML(bill, settings) {
  const { name, address, phone } = getHeaderDetails(bill, settings);

  return `<div class="receipt">
<div class="watermark">AJ</div>
<div class="receipt-content">
<h2>${name}</h2>
<p style="white-space:pre-line;">${address}</p>
<p>${phone}</p>
<hr/>
<div>Bill: ${bill.bill_no}</div>
<div>${new Date(bill.created_at).toLocaleString()}</div>
<hr/>
${(bill.items || []).map(x => `<div class="rline"><span>${x.item_name} x${x.quantity}</span><span>${money(x.amount)}</span></div>`).join("")}
<hr/>
<div class="rline bold"><span>TOTAL</span><span>${money(bill.total)}</span></div>
<div class="center">Payment: ${bill.payment_method}</div>
<hr/>
<div class="center">Thank You! Visit Again</div>
</div>
</div>`;
}
function printTest(s) { const fake = { bill_no: "TEST", created_at: new Date().toISOString(), total: 0, payment_method: "TEST", items: [{ item_name: "Printer Test", quantity: 1, amount: 0 }] }; printReceipt(fake, s) }

export default function RootApp() {
  return (
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  );
}
