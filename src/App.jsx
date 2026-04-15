import { Fragment, useState, useEffect } from "react";

// ─── DATABASE LAYER ──────────────────────────────────────────────────────────

const STATUS_FLOW = ["placed", "confirmed", "preparing", "on_the_way", "delivered"];
const STATUS_LABELS = { placed: "Order Placed", confirmed: "Confirmed", preparing: "Preparing", on_the_way: "On The Way", delivered: "Delivered" };
const STATUS_COLORS = { placed: "#f97316", confirmed: "#ef4444", preparing: "#f59e0b", on_the_way: "#0ea5e9", delivered: "#16a34a" };
const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const ADMIN_TOKEN_KEY = "admin_token";
const USD_TO_INR = 83;
const DELIVERY_FEE_USD = 2.99;
const RESTAURANT_IMAGES = {
  1: new URL("../resimages/img1.jpg", import.meta.url).href,
  2: new URL("../resimages/img2.jpg", import.meta.url).href,
  3: new URL("../resimages/img3.jpg", import.meta.url).href,
  4: new URL("../resimages/img4.jpg", import.meta.url).href,
  5: new URL("../resimages/img5.jpg", import.meta.url).href,
  6: new URL("../resimages/img6.jpg", import.meta.url).href,
  7: new URL("../resimages/img7.jpg", import.meta.url).href,
  8: new URL("../resimages/img8.jpg", import.meta.url).href,
  9: new URL("../resimages/img9.jpg", import.meta.url).href,
  10: new URL("../resimages/img10.jpg", import.meta.url).href,
};

function getItem(restaurants, restaurantId, itemId) {
  const r = restaurants.find(r => r.id === restaurantId);
  return r?.menu?.find(m => m.id === itemId);
}

function normalizeOrder(order) {
  return {
    id: order.id,
    customerId: order.customerId ?? order.customer_id ?? null,
    restaurantId: order.restaurantId ?? order.restaurant_id ?? null,
    items: Array.isArray(order.items) ? order.items : [],
    status: order.status || "placed",
    total: Number(order.total || 0),
    time: order.time || "-",
    deliveryPersonId: order.deliveryPersonId ?? order.delivery_person_id ?? null
  };
}

function formatINR(usdAmount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format((Number(usdAmount) || 0) * USD_TO_INR);
}

function vehicleCode(vehicle) {
  if (vehicle === "Bike") return "BK";
  if (vehicle === "Scooter") return "SC";
  return "CR";
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [adminToken, setAdminToken] = useState(localStorage.getItem(ADMIN_TOKEN_KEY) || "");
  const [authChecked, setAuthChecked] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [tab, setTab] = useState("restaurants");
  const [cart, setCart] = useState([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [notification, setNotification] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [restaurants, setRestaurants] = useState([])
  const [customers, setCustomers] = useState([])
  const [orders, setOrders] = useState([])
  const [deliveryPersons, setDeliveryPersons] = useState([])

  const authHeaders = adminToken ? { Authorization: `Bearer ${adminToken}` } : {};

  const clearAdminSession = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminToken("");
    setCart([]);
    setSelectedRestaurant(null);
    setActiveOrder(null);
    setCheckoutOpen(false);
    setCustomers([]);
    setOrders([]);
    setDeliveryPersons([]);
  };

  useEffect(() => {
    const verifySession = async () => {
      if (!adminToken) {
        setAuthChecked(true);
        return;
      }

      try {
        const res = await fetch(`${API_BASE}/admin/verify`, {
          headers: { Authorization: `Bearer ${adminToken}` }
        });

        if (!res.ok) {
          clearAdminSession();
        }
      } catch (err) {
        console.error("Error verifying admin session:", err);
        clearAdminSession();
      } finally {
        setAuthChecked(true);
      }
    };

    verifySession();
  }, [adminToken]);

  useEffect(() => {

    const fetchData = async () => {
      try {
        const restaurantsRes = await fetch(`${API_BASE}/restaurants`)
        if (!restaurantsRes.ok) throw new Error("Failed to fetch restaurants")
        const restaurantsData = await restaurantsRes.json()
        setRestaurants(restaurantsData)
      } catch (err) {
        console.error("Error fetching restaurants:", err)
        notify("Failed to load restaurants. Backend may not be running.", "warning")
      }

      try {
        const customersRes = await fetch(`${API_BASE}/customers`, { headers: authHeaders })
        if (customersRes.status === 401) {
          clearAdminSession();
          return;
        }
        if (!customersRes.ok) throw new Error("Failed to fetch customers")
        const customersData = await customersRes.json()
        setCustomers(customersData)
      } catch (err) {
        console.error("Error fetching customers:", err)
      }

      try {
        const ordersRes = await fetch(`${API_BASE}/orders`, { headers: authHeaders })
        if (ordersRes.status === 401) {
          clearAdminSession();
          return;
        }
        if (!ordersRes.ok) throw new Error("Failed to fetch orders")
        const ordersData = await ordersRes.json()
        setOrders((ordersData || []).map(normalizeOrder))
      } catch (err) {
        console.error("Error fetching orders:", err)
      }

      try {
        const deliveryRes = await fetch(`${API_BASE}/delivery`, { headers: authHeaders })
        if (deliveryRes.status === 401) {
          clearAdminSession();
          return;
        }
        if (!deliveryRes.ok) throw new Error("Failed to fetch delivery personnel")
        const deliveryData = await deliveryRes.json()
        setDeliveryPersons(deliveryData)
      } catch (err) {
        console.error("Error fetching delivery personnel:", err)
      }
    }

    if (authChecked && adminToken) {
      fetchData()
    }

  }, [adminToken, authChecked])

  const notify = (msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError("");
    setAuthLoading(true);

    try {
      const res = await fetch(`${API_BASE}/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm)
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }

      localStorage.setItem(ADMIN_TOKEN_KEY, data.token);
      setAdminToken(data.token);
      setLoginForm({ username: "", password: "" });
      setTab("restaurants");
      notify("Admin login successful");
    } catch (err) {
      setLoginError(err.message || "Invalid admin credentials");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    clearAdminSession();
    setLoginError("");
    notify("Logged out");
  };

  const addToCart = (item, restaurantId) => {
    if (cart.length && cart[0].restaurantId !== restaurantId) {
      notify("Clear your cart first to order from a different restaurant", "warning");
      return;
    }
    const existing = cart.find(c => c.id === item.id);
    if (existing) setCart(cart.map(c => c.id === item.id ? { ...c, qty: c.qty + 1 } : c));
    else setCart([...cart, { ...item, qty: 1, restaurantId }]);
    notify(`${item.name} added to cart`);
  };

  const removeFromCart = (id) => setCart(cart.filter(c => c.id !== id));

  const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

  const placeOrder = () => {
    const newOrder = {
      id: `ORD-${1000 + orders.length + 1}`,
      customerId: 1,
      restaurantId: cart[0].restaurantId,
      items: cart.map(c => ({ id: c.id, qty: c.qty })),
      status: "placed",
      total: cartTotal + DELIVERY_FEE_USD,
      time: new Date().toISOString().slice(0, 16).replace("T", " "),
      deliveryPersonId: null
    };
    setOrders([newOrder, ...orders]);
    setCart([]);
    setCheckoutOpen(false);
    setTab("orders");
    setActiveOrder(newOrder.id);
    notify(`Order ${newOrder.id} placed successfully`);
  };

  const updateOrderStatus = (orderId) => {
    setOrders(orders.map(o => {
      if (o.id !== orderId) return o;
      const idx = STATUS_FLOW.indexOf(o.status);
      if (idx >= STATUS_FLOW.length - 1) return o;
      const newStatus = STATUS_FLOW[idx + 1];
      const dp = newStatus === "on_the_way" ? deliveryPersons.find(d => d.status === "available")?.id : o.deliveryPersonId;
      return { ...o, status: newStatus, deliveryPersonId: dp || o.deliveryPersonId };
    }));
    notify("Order status updated");
  };

  const navItems = [
    { id: "restaurants", label: "Restaurants" },
    { id: "orders", label: "Orders", badge: orders.filter(o => o.status !== "delivered").length },
    { id: "customers", label: "Customers" },
    { id: "delivery", label: "Delivery" },
    { id: "analytics", label: "Analytics" },
  ];

  if (!authChecked) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", fontFamily: "'Poppins', 'Manrope', sans-serif", color: "#6b7280", background: "radial-gradient(circle at top right, #ffe5d6 0%, #fff8f3 35%, #fff 70%)" }}>
        Verifying admin session...
      </div>
    );
  }

  if (!adminToken) {
    return (
      <AdminLoginScreen
        loginForm={loginForm}
        setLoginForm={setLoginForm}
        onSubmit={handleLoginSubmit}
        isLoading={authLoading}
        error={loginError}
      />
    );
  }

  return (
    <div style={{ fontFamily: "'Poppins', 'Manrope', sans-serif", background: "radial-gradient(circle at top right, #ffe5d6 0%, #fff8f3 35%, #fff 70%)", minHeight: "100vh", color: "#1f2937" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Poppins:wght@400;500;600;700&display=swap');
        :root {
          --brand-primary: #fc8019;
          --brand-secondary: #ef4444;
          --text-main: #1f2937;
          --text-soft: #6b7280;
          --surface: #ffffff;
          --surface-soft: #fff7f1;
          --line: #ffe0cc;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-track { background: #fff3ea; }
        ::-webkit-scrollbar-thumb { background: #f9a26b; border-radius: 999px; }
        .card {
          background: linear-gradient(160deg, #ffffff 0%, #fff9f4 100%);
          border: 1px solid var(--line);
          border-radius: 18px;
          transition: all 0.25s ease;
          box-shadow: 0 10px 30px rgba(248, 128, 25, 0.07);
        }
        .card:hover { border-color: #f9b07e; transform: translateY(-3px); box-shadow: 0 16px 36px rgba(239, 68, 68, 0.12); }
        .btn-gold {
          background: linear-gradient(135deg, var(--brand-primary), var(--brand-secondary));
          color: #fff;
          border: none;
          border-radius: 12px;
          cursor: pointer;
          font-family: 'Poppins', sans-serif;
          font-weight: 600;
          transition: all 0.2s;
        }
        .btn-gold:hover { transform: translateY(-1px); box-shadow: 0 8px 22px rgba(239, 68, 68, 0.25); }
        .btn-outline {
          background: #fff;
          color: var(--brand-primary);
          border: 1px solid #f9c6a1;
          border-radius: 12px;
          cursor: pointer;
          font-family: 'Poppins', sans-serif;
          transition: all 0.2s;
        }
        .btn-outline:hover { background: #fff5ed; border-color: #f8aa74; }
        .tag { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-family: 'Poppins', sans-serif; font-weight: 500; }
        .fade-in { animation: fadeIn 0.4s ease; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes slideIn { from { opacity:0; transform:translateX(20px); } to { opacity:1; transform:translateX(0); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        .pulse { animation: pulse 2s infinite; }
        input, select { background: #fff; border: 1px solid #f9c6a1; border-radius: 10px; color: var(--text-main); padding: 8px 12px; font-family: 'Poppins', sans-serif; font-size: 13px; outline: none; }
        input:focus, select:focus { border-color: #fc8019; box-shadow: 0 0 0 3px rgba(252, 128, 25, 0.15); }
        select option { background: #fff; }
        table { width: 100%; border-collapse: collapse; font-family: 'Poppins', sans-serif; }
        th { color: #ef4444; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; padding: 12px 16px; border-bottom: 1px solid #ffe1ce; text-align: left; }
        td { padding: 14px 16px; border-bottom: 1px solid #fff0e6; font-size: 13px; color: #374151; vertical-align: middle; }
        tr:hover td { background: #fff9f5; }
        .top-nav { display: flex; gap: 4px; }
        .main-shell { max-width: 1280px; margin: 0 auto; padding: 28px 32px; }
        @media (max-width: 960px) {
          .top-nav { overflow-x: auto; scrollbar-width: none; }
          .top-nav::-webkit-scrollbar { display: none; }
          .main-shell { padding: 20px 16px; }
        }
      `}</style>

      {/* HEADER */}
      <header style={{ background: "linear-gradient(90deg, rgba(255,255,255,0.94) 0%, rgba(255,245,237,0.94) 100%)", borderBottom: "1px solid #ffd8c2", padding: "0 20px", minHeight: 72, display: "flex", flexWrap: "wrap", rowGap: 10, alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, backdropFilter: "blur(12px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 30, height: 30, borderRadius: 9, background: "linear-gradient(135deg,#fc8019,#ef4444)", boxShadow: "0 8px 18px rgba(252,128,25,0.35)" }} />
          <div>
            <div style={{ fontSize: 19, fontWeight: 800, color: "#fc8019", letterSpacing: "0.5px" }}>RAPID BITE</div>
            <div style={{ fontSize: 10, color: "#9a3412", fontFamily: "'Poppins'", letterSpacing: "2px", marginTop: -2 }}>INDIAN FOOD DELIVERY</div>
          </div>
        </div>

        <nav className="top-nav">
          {navItems.map(n => (
            <button key={n.id} onClick={() => setTab(n.id)} style={{ background: tab === n.id ? "linear-gradient(135deg, rgba(252,128,25,0.14), rgba(239,68,68,0.14))" : "transparent", border: tab === n.id ? "1px solid #f9b180" : "1px solid transparent", color: tab === n.id ? "#c2410c" : "#6b7280", borderRadius: 10, padding: "7px 14px", cursor: "pointer", fontFamily: "'Poppins'", fontSize: 13, fontWeight: 500, display: "flex", alignItems: "center", gap: 6, position: "relative", transition: "all 0.2s", whiteSpace: "nowrap" }}>
              {n.label}
              {n.badge > 0 && <span style={{ background: "#ef4444", color: "#fff", borderRadius: "50%", minWidth: 18, height: 18, fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, padding: "0 4px" }}>{n.badge}</span>}
            </button>
          ))}
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => setCheckoutOpen(true)} className="btn-gold" style={{ padding: "8px 20px", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
            Cart {cart.length > 0 && <span style={{ background: "rgba(255,255,255,0.25)", borderRadius: 8, padding: "1px 7px" }}>{cart.length}</span>}
          </button>
          <button className="btn-outline" onClick={handleLogout} style={{ padding: "8px 14px", fontSize: 12 }}>
            Logout
          </button>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg, #fed7aa, #fdba74)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontFamily: "'Poppins'", color: "#9a3412", fontWeight: 700 }}>ADM</div>
        </div>
      </header>

      {/* NOTIFICATION */}
      {notification && (
        <div style={{ position: "fixed", top: 88, right: 24, background: notification.type === "success" ? "linear-gradient(135deg,#16a34a,#15803d)" : "linear-gradient(135deg,#f59e0b,#ea580c)", color: "#fff", padding: "12px 20px", borderRadius: 12, zIndex: 999, fontFamily: "'Poppins'", fontSize: 13, fontWeight: 500, boxShadow: "0 8px 24px rgba(15,23,42,0.2)", animation: "slideIn 0.3s ease" }}>
          {notification.msg}
        </div>
      )}

      {/* CART MODAL */}
      {checkoutOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(6px)", padding: 16 }} onClick={() => setCheckoutOpen(false)}>
          <div className="fade-in" style={{ background: "linear-gradient(145deg, #fff, #fff7f2)", border: "1px solid #ffd8c2", borderRadius: 20, padding: 24, width: 480, maxWidth: "100%", maxHeight: "80vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 24, color: "#fc8019" }}>Your Order</div>
            {cart.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px 0", color: "#6b7280", fontFamily: "'Poppins'" }}>Your cart is empty</div>
            ) : (
              <>
                {cart.map(item => (
                  <div key={item.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid #ffe9db" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 34, height: 34, borderRadius: 10, background: "#ffe7d4", color: "#9a3412", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Poppins'", fontSize: 12, fontWeight: 700 }}>{item.name.slice(0, 2).toUpperCase()}</div>
                      <div>
                        <div style={{ fontFamily: "'Poppins'", fontSize: 14, fontWeight: 500, color: "#1f2937" }}>{item.name}</div>
                        <div style={{ fontFamily: "'Poppins'", fontSize: 12, color: "#6b7280" }}>x{item.qty} - {formatINR(item.price * item.qty)}</div>
                      </div>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} style={{ background: "rgba(239,68,68,0.12)", border: "none", color: "#b91c1c", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontSize: 12 }}>Remove</button>
                  </div>
                ))}
                <div style={{ marginTop: 20, padding: "16px 0", borderTop: "1px solid #ffd9c4" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'Poppins'", fontSize: 13, color: "#6b7280", marginBottom: 8 }}><span>Subtotal</span><span>{formatINR(cartTotal)}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'Poppins'", fontSize: 13, color: "#6b7280", marginBottom: 16 }}><span>Delivery Fee</span><span>{formatINR(DELIVERY_FEE_USD)}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'Poppins'", fontSize: 16, fontWeight: 700, color: "#c2410c" }}><span>Total</span><span>{formatINR(cartTotal + DELIVERY_FEE_USD)}</span></div>
                </div>
                <button className="btn-gold" onClick={placeOrder} style={{ width: "100%", padding: 14, fontSize: 15, borderRadius: 12, marginTop: 8 }}>
                  Place Order - {formatINR(cartTotal + DELIVERY_FEE_USD)}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="main-shell">

        {/* ── RESTAURANTS TAB ── */}
        {tab === "restaurants" && (
          <div className="fade-in">
            {selectedRestaurant ? (
              <RestaurantMenu restaurant={selectedRestaurant} onBack={() => setSelectedRestaurant(null)} onAdd={addToCart} cart={cart} />
            ) : (
              <>
                <div style={{ marginBottom: 32 }}>
                  <div style={{ fontSize: 32, fontWeight: 700, marginBottom: 8, color: "#111827" }}>Top Restaurants Near You</div>
                  <div style={{ fontFamily: "'Poppins'", color: "#6b7280", fontSize: 15 }}>Fast delivery from local favorites and trending kitchens</div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
                  {restaurants.map(r => (
                    <div key={r.id} className="card" style={{ cursor: "pointer", overflow: "hidden" }} onClick={async () => {
                      try {
                        const res = await fetch(`${API_BASE}/restaurants/${r.id}/menu`)
                        if (!res.ok) throw new Error("Failed to fetch menu")
                        const menu = await res.json()

                        setSelectedRestaurant({
                          ...r,
                          menu
                        })
                      } catch (err) {
                        console.error("Error fetching menu:", err)
                        notify("Failed to load menu", "warning")
                      }
                    }}>
                      <div style={{ height: 180, position: "relative", overflow: "hidden", background: `linear-gradient(135deg, ${r.cover}, #f97316)` }}>
                        {RESTAURANT_IMAGES[r.id] ? (
                          <img
                            src={RESTAURANT_IMAGES[r.id]}
                            alt={r.name}
                            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                          />
                        ) : (
                          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56 }}>
                            <div style={{ width: 58, height: 58, borderRadius: 16, background: "rgba(255,255,255,0.3)", color: "#7c2d12", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Poppins'", fontWeight: 700 }}>{r.name.slice(0, 2).toUpperCase()}</div>
                          </div>
                        )}
                        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.4) 100%)" }} />
                        <div style={{ position: "absolute", top: 12, right: 12, background: "rgba(17,24,39,0.62)", borderRadius: 20, padding: "4px 10px", fontFamily: "'Poppins'", fontSize: 12, color: "#fff", backdropFilter: "blur(8px)" }}>
                          Rating {r.rating}
                        </div>
                        <div style={{ position: "absolute", left: 12, bottom: 12, background: "rgba(17,24,39,0.62)", borderRadius: 16, padding: "4px 10px", fontFamily: "'Poppins'", fontSize: 11, color: "#fff", backdropFilter: "blur(8px)" }}>
                          {r.cuisine}
                        </div>
                      </div>
                      <div style={{ padding: "16px 20px" }}>
                        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{r.name}</div>
                        <div style={{ fontFamily: "'Poppins'", fontSize: 13, color: "#6b7280", marginBottom: 12 }}>{r.cuisine}</div>
                        <div style={{ display: "flex", gap: 12, fontFamily: "'Poppins'", fontSize: 12, color: "#6b7280", flexWrap: "wrap" }}>
                          <span>{r.deliveryTime} min</span>
                          <span>{formatINR(r.deliveryFee)} delivery</span>
                          <span>{r.menu?.length || "View"} items</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* ── ORDERS TAB ── */}
        {tab === "orders" && (
          <div className="fade-in">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
              <div>
                <div style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>Order Management</div>
                <div style={{ fontFamily: "'Poppins'", color: "#6b7280", fontSize: 15 }}>{orders.length} total orders - {orders.filter(o => o.status !== "delivered").length} active</div>
              </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <table>
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Restaurant</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Time</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map(order => {
                    const customer = customers.find(c => c.id === order.customerId);
                    const restaurant = restaurants.find(r => r.id === order.restaurantId);
                    const isActive = activeOrder === order.id;
                    return (
                      <Fragment key={order.id}>
                        <tr style={{ cursor: "pointer", background: isActive ? "rgba(252,128,25,0.08)" : undefined }} onClick={() => setActiveOrder(isActive ? null : order.id)}>
                          <td><span style={{ fontFamily: "'Poppins'", fontWeight: 600, color: "#c2410c" }}>{order.id}</span></td>
                          <td style={{ fontFamily: "'Poppins'" }}>{customer?.name}</td>
                          <td style={{ fontFamily: "'Poppins'" }}>{restaurant?.name}</td>
                          <td><span style={{ background: "rgba(252,128,25,0.1)", color: "#c2410c", borderRadius: 6, padding: "2px 8px", fontSize: 12, fontFamily: "'Poppins'" }}>{(order.items || []).reduce((s, i) => s + i.qty, 0)} items</span></td>
                          <td style={{ fontFamily: "'Poppins'", fontWeight: 600, color: "#111827" }}>{formatINR(order.total)}</td>
                          <td>
                            <span className="tag" style={{ background: `${STATUS_COLORS[order.status]}22`, color: STATUS_COLORS[order.status], border: `1px solid ${STATUS_COLORS[order.status]}44` }}>
                              {STATUS_LABELS[order.status]}
                            </span>
                          </td>
                          <td style={{ fontFamily: "'Poppins'", fontSize: 12, color: "#6b7280" }}>{order.time}</td>
                          <td>
                            {order.status !== "delivered" && (
                              <button className="btn-gold" onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id); }} style={{ padding: "5px 12px", fontSize: 11 }}>
                                Advance
                              </button>
                            )}
                          </td>
                        </tr>
                        {isActive && (
                          <tr>
                            <td colSpan={8} style={{ padding: 0 }}>
                              <OrderTracker
                                order={order}
                                deliveryPersons={deliveryPersons}
                                restaurants={restaurants}
                              />
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── CUSTOMERS TAB ── */}
        {tab === "customers" && (
          <div className="fade-in">
            <div style={{ marginBottom: 32 }}>
              <div style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>Customer Management</div>
              <div style={{ fontFamily: "'Poppins'", color: "#6b7280", fontSize: 15 }}>Manage and track your valued customers</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 20 }}>
              {customers.map(c => {
                const cOrders = orders.filter(o => o.customerId === c.id);
                const totalSpent = cOrders.reduce((s, o) => s + o.total, 0);
                return (
                  <div key={c.id} className="card" style={{ padding: 24 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
                      <div style={{ width: 52, height: 52, borderRadius: "50%", background: "linear-gradient(135deg, #fdba74, #fb7185)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 700, color: "#7f1d1d" }}>
                        {c.name[0]}
                      </div>
                      <div>
                        <div style={{ fontSize: 17, fontWeight: 700 }}>{c.name}</div>
                        <div style={{ fontFamily: "'Poppins'", fontSize: 12, color: "#6b7280" }}>{c.email}</div>
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                      {[["Orders", cOrders.length], ["Spent", formatINR(totalSpent)], ["Phone", c.phone.slice(-8)], ["Address", c.address.split(",")[0]]].map(([label, val]) => (
                        <div key={label} style={{ background: "#fff8f2", borderRadius: 10, padding: "10px 14px", border: "1px solid #ffe6d6" }}>
                          <div style={{ fontFamily: "'Poppins'", fontSize: 10, color: "#6b7280", marginBottom: 4 }}>{label}</div>
                          <div style={{ fontFamily: "'Poppins'", fontSize: 13, fontWeight: 600 }}>{val}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ borderTop: "1px solid #ffe6d6", paddingTop: 16 }}>
                      <div style={{ fontFamily: "'Poppins'", fontSize: 11, color: "#6b7280", marginBottom: 10 }}>RECENT ORDERS</div>
                      {cOrders.slice(0, 2).map(o => (
                        <div key={o.id} style={{ display: "flex", justifyContent: "space-between", fontFamily: "'Poppins'", fontSize: 12, padding: "6px 0", borderBottom: "1px solid #fff0e8" }}>
                          <span style={{ color: "#c2410c" }}>{o.id}</span>
                          <span className="tag" style={{ background: `${STATUS_COLORS[o.status]}22`, color: STATUS_COLORS[o.status] }}>{STATUS_LABELS[o.status]}</span>
                          <span style={{ color: "#6b7280" }}>{formatINR(o.total)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── DELIVERY TAB ── */}
        {tab === "delivery" && (
          <div className="fade-in">
            <div style={{ marginBottom: 32 }}>
              <div style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>Delivery Fleet</div>
              <div style={{ fontFamily: "'Poppins'", color: "#6b7280", fontSize: 15 }}>Real-time delivery personnel management</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
              {deliveryPersons.map(dp => {
                const activeDelivery = orders.find(o => o.deliveryPersonId === dp.id && o.status === "on_the_way");
                return (
                  <div key={dp.id} className="card" style={{ padding: 24 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <div style={{ width: 52, height: 52, borderRadius: "50%", background: dp.status === "available" ? "linear-gradient(135deg,#34d399,#059669)" : "linear-gradient(135deg,#f97316,#ea580c)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#fff", fontWeight: 700, fontFamily: "'Poppins'" }}>
                          {vehicleCode(dp.vehicle)}
                        </div>
                        <div>
                          <div style={{ fontSize: 16, fontWeight: 700 }}>{dp.name}</div>
                          <div style={{ fontFamily: "'Poppins'", fontSize: 12, color: "#6b7280" }}>{dp.vehicle} - {dp.phone}</div>
                        </div>
                      </div>
                      <span className="tag" style={{ background: dp.status === "available" ? "#10b98122" : "#f59e0b22", color: dp.status === "available" ? "#10b981" : "#f59e0b", border: `1px solid ${dp.status === "available" ? "#10b98144" : "#f59e0b44"}` }}>
                        {dp.status === "available" ? "Available" : "Delivering"}
                      </span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                      {[["Rating", dp.rating], ["Deliveries", dp.deliveries]].map(([l, v]) => (
                        <div key={l} style={{ background: "#fff8f2", borderRadius: 10, padding: "12px 14px", border: "1px solid #ffe6d6" }}>
                          <div style={{ fontFamily: "'Poppins'", fontSize: 11, color: "#6b7280" }}>{l}</div>
                          <div style={{ fontFamily: "'Poppins'", fontSize: 18, fontWeight: 700, color: "#c2410c", marginTop: 4 }}>{v}</div>
                        </div>
                      ))}
                    </div>
                    {activeDelivery && (
                      <div style={{ background: "#fff5ed", border: "1px solid #ffd9c2", borderRadius: 10, padding: "12px 14px" }}>
                        <div style={{ fontFamily: "'Poppins'", fontSize: 11, color: "#c2410c", marginBottom: 6 }}>CURRENT DELIVERY</div>
                        <div style={{ fontFamily: "'Poppins'", fontSize: 13, color: "#111827" }}>{activeDelivery.id}</div>
                        <div style={{ fontFamily: "'Poppins'", fontSize: 11, color: "#6b7280" }}>Est. 12 min remaining</div>
                      </div>
                    )}
                    <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                      <button className="btn-outline" style={{ flex: 1, padding: "8px", fontSize: 12 }}
                        onClick={() => {
                          setDeliveryPersons(dps => dps.map(d => d.id === dp.id ? { ...d, status: d.status === "available" ? "delivering" : "available" } : d));
                          notify(`${dp.name} status updated`);
                        }}>
                        Toggle Status
                      </button>
                      <button className="btn-outline" style={{ flex: 1, padding: "8px", fontSize: 12 }}>View Route</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── ANALYTICS TAB ── */}
        {tab === "analytics" && (
          <div className="fade-in">
            <div style={{ marginBottom: 32 }}>
              <div style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>Analytics Dashboard</div>
              <div style={{ fontFamily: "'Poppins'", color: "#6b7280", fontSize: 15 }}>Business performance at a glance</div>
            </div>
            <AnalyticsDashboard orders={orders} restaurants={restaurants} />
          </div>
        )}

      </main>
    </div>
  );
}

function AdminLoginScreen({ loginForm, setLoginForm, onSubmit, isLoading, error }) {
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20, background: "radial-gradient(circle at top right, #ffe5d6 0%, #fff8f3 35%, #fff 70%)", fontFamily: "'Poppins', 'Manrope', sans-serif" }}>
      <div style={{ width: 420, maxWidth: "100%", background: "linear-gradient(160deg, #ffffff 0%, #fff9f4 100%)", border: "1px solid #ffe0cc", borderRadius: 20, padding: 28, boxShadow: "0 14px 36px rgba(248, 128, 25, 0.12)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
          <div style={{ width: 30, height: 30, borderRadius: 9, background: "linear-gradient(135deg,#fc8019,#ef4444)", boxShadow: "0 8px 18px rgba(252,128,25,0.35)" }} />
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#fc8019" }}>RAPID BITE ADMIN</div>
            <div style={{ fontSize: 11, color: "#6b7280" }}>Sign in to manage dashboard operations</div>
          </div>
        </div>

        <form onSubmit={onSubmit} style={{ display: "grid", gap: 14 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", marginBottom: 6 }}>Username</div>
            <input
              type="text"
              value={loginForm.username}
              onChange={(e) => setLoginForm((prev) => ({ ...prev, username: e.target.value }))}
              placeholder="Enter admin username"
              style={{ width: "100%" }}
              required
            />
          </div>

          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", marginBottom: 6 }}>Password</div>
            <input
              type="password"
              value={loginForm.password}
              onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
              placeholder="Enter admin password"
              style={{ width: "100%" }}
              required
            />
          </div>

          {error && (
            <div style={{ fontSize: 12, color: "#b91c1c", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "8px 10px" }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={isLoading} style={{ background: "linear-gradient(135deg, #fc8019, #ef4444)", color: "#fff", border: "none", borderRadius: 12, padding: "11px 14px", fontFamily: "'Poppins'", fontWeight: 600, cursor: "pointer", opacity: isLoading ? 0.8 : 1 }}>
            {isLoading ? "Signing in..." : "Login as Admin"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── RESTAURANT MENU ──────────────────────────────────────────────────────────
function RestaurantMenu({ restaurant, onBack, onAdd, cart }) {
  const [category, setCategory] = useState("All");
  const categories = ["All", ...new Set(restaurant.menu.map(i => i.category))];
  const filtered = category === "All" ? restaurant.menu : restaurant.menu.filter(i => i.category === category);
  const cartCount = (id) => cart.find(c => c.id === id)?.qty || 0;

  return (
    <div className="fade-in">
      <button className="btn-outline" onClick={onBack} style={{ padding: "8px 16px", fontSize: 13, marginBottom: 24 }}>Back to Restaurants</button>
      <div style={{ background: `linear-gradient(135deg, ${restaurant.cover}, #f97316)`, borderRadius: 20, padding: "40px 32px", marginBottom: 28, display: "flex", alignItems: "center", gap: 24, border: "1px solid #ffd0b4" }}>
        <div style={{ width: 78, height: 78, borderRadius: 22, background: "rgba(255,255,255,0.3)", display: "flex", alignItems: "center", justifyContent: "center", color: "#7c2d12", fontFamily: "'Poppins'", fontSize: 26, fontWeight: 700 }}>
          {restaurant.name.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <div style={{ fontSize: 32, fontWeight: 700, marginBottom: 8, color: "#fff" }}>{restaurant.name}</div>
          <div style={{ fontFamily: "'Poppins'", color: "#ffedd5", marginBottom: 12 }}>{restaurant.cuisine} Cuisine</div>
          <div style={{ display: "flex", gap: 16, fontFamily: "'Poppins'", fontSize: 13, flexWrap: "wrap" }}>
            <span style={{ color: "#fff" }}>Rating {restaurant.rating}</span>
            <span style={{ color: "#ffedd5" }}>{restaurant.deliveryTime} min</span>
            <span style={{ color: "#ffedd5" }}>{formatINR(restaurant.deliveryFee)} delivery</span>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
        {categories.map(c => (
          <button key={c} onClick={() => setCategory(c)} className={category === c ? "btn-gold" : "btn-outline"} style={{ padding: "7px 18px", fontSize: 13 }}>{c}</button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
        {filtered.map(item => (
          <div key={item.id} className="card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div style={{ width: 42, height: 42, borderRadius: 12, background: "#ffe7d6", color: "#9a3412", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Poppins'", fontSize: 13, fontWeight: 700 }}>
                {item.name.slice(0, 2).toUpperCase()}
              </div>
              <span style={{ fontFamily: "'Poppins'", fontSize: 11, background: "rgba(252,128,25,0.1)", color: "#c2410c", borderRadius: 6, padding: "3px 8px" }}>{item.category}</span>
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{item.name}</div>
              <div style={{ fontFamily: "'Poppins'", fontSize: 12, color: "#6b7280" }}>{item.desc}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto" }}>
              <span style={{ fontFamily: "'Poppins'", fontSize: 18, fontWeight: 700, color: "#c2410c" }}>{formatINR(item.price)}</span>
              <button className="btn-gold" onClick={() => onAdd(item, restaurant.id)} style={{ padding: "7px 16px", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                + Add {cartCount(item.id) > 0 && <span style={{ background: "rgba(0,0,0,0.3)", borderRadius: 6, padding: "0 6px" }}>{cartCount(item.id)}</span>}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── ORDER TRACKER ────────────────────────────────────────────────────────────
function OrderTracker({ order, deliveryPersons, restaurants }) {
  const dp = deliveryPersons.find(d => d.id === order.deliveryPersonId);
  const currentStep = STATUS_FLOW.indexOf(order.status);
  const orderItems = Array.isArray(order.items) ? order.items : [];

  return (
    <div style={{ background: "#fffaf5", borderTop: "1px solid #ffe3d0", padding: "24px 32px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 24 }}>
        {/* STATUS STEPPER */}
        <div>
          <div style={{ fontFamily: "'Poppins'", fontSize: 11, color: "#6b7280", marginBottom: 16, letterSpacing: "1px" }}>ORDER PROGRESS</div>
          <div style={{ position: "relative" }}>
            {STATUS_FLOW.map((s, i) => (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: i < STATUS_FLOW.length - 1 ? 0 : 0 }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: i <= currentStep ? STATUS_COLORS[s] : "#e5e7eb", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, transition: "all 0.3s", zIndex: 1, color: i <= currentStep ? "#fff" : "#6b7280" }}>
                    {i < currentStep ? "OK" : i === currentStep ? "ON" : "--"}
                  </div>
                  {i < STATUS_FLOW.length - 1 && <div style={{ width: 2, height: 24, background: i < currentStep ? STATUS_COLORS[s] : "#d1d5db", transition: "all 0.3s" }} />}
                </div>
                <div style={{ fontFamily: "'Poppins'", fontSize: 13, color: i <= currentStep ? "#111827" : "#6b7280", fontWeight: i === currentStep ? 600 : 400, paddingBottom: i < STATUS_FLOW.length - 1 ? 24 : 0 }}>
                  {STATUS_LABELS[s]}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ORDER ITEMS */}
        <div>
          <div style={{ fontFamily: "'Poppins'", fontSize: 11, color: "#6b7280", marginBottom: 16, letterSpacing: "1px" }}>ORDER DETAILS</div>
          {orderItems.map(item => {
            const menuItem = getItem(restaurants, order.restaurantId, item.id);
            return menuItem ? (
              <div key={item.id} style={{ display: "flex", justifyContent: "space-between", fontFamily: "'Poppins'", fontSize: 13, padding: "6px 0", borderBottom: "1px solid #fff0e8" }}>
                <span>{menuItem.name} x{item.qty}</span>
                <span style={{ color: "#c2410c" }}>{formatINR(menuItem.price * item.qty)}</span>
              </div>
            ) : null;
          })}
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'Poppins'", fontSize: 14, fontWeight: 700, color: "#c2410c", marginTop: 12, paddingTop: 8, borderTop: "1px solid #ffd9c2" }}>
            <span>Total</span><span>{formatINR(order.total)}</span>
          </div>
        </div>

        {/* DELIVERY PERSON */}
        <div>
          <div style={{ fontFamily: "'Poppins'", fontSize: 11, color: "#6b7280", marginBottom: 16, letterSpacing: "1px" }}>DELIVERY AGENT</div>
          {dp ? (
            <div style={{ background: "#fff5ed", borderRadius: 12, padding: 16, border: "1px solid #ffd9c2" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: "50%", background: "linear-gradient(135deg,#fb923c,#ef4444)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: "#fff", fontWeight: 700, fontFamily: "'Poppins'" }}>
                  {vehicleCode(dp.vehicle)}
                </div>
                <div>
                  <div style={{ fontFamily: "'Poppins'", fontWeight: 600 }}>{dp.name}</div>
                  <div style={{ fontFamily: "'Poppins'", fontSize: 12, color: "#6b7280" }}>{dp.vehicle} - Rating {dp.rating}</div>
                </div>
              </div>
              <div style={{ fontFamily: "'Poppins'", fontSize: 12, color: "#6b7280" }}>Phone {dp.phone}</div>
              {order.status === "on_the_way" && (
                <div style={{ marginTop: 12, fontFamily: "'Poppins'", fontSize: 12, color: "#10b981" }} className="pulse">
                  En route - Est. 12 min away
                </div>
              )}
            </div>
          ) : (
            <div style={{ background: "#fff8f2", borderRadius: 12, padding: 16, fontFamily: "'Poppins'", fontSize: 13, color: "#6b7280", textAlign: "center" }}>
              Awaiting assignment...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── ANALYTICS DASHBOARD ─────────────────────────────────────────────────────
function AnalyticsDashboard({ orders, restaurants }) {
  const totalRevenue = orders.reduce((s, o) => s + o.total, 0);
  const deliveredCount = orders.filter(o => o.status === "delivered").length;
  const avgOrderValue = totalRevenue / orders.length;

  const restaurantRevenue = restaurants.map(r => ({
    name: r.name,
    revenue: orders.filter(o => o.restaurantId === r.id).reduce((s, o) => s + o.total, 0),
    orders: orders.filter(o => o.restaurantId === r.id).length
  })).sort((a, b) => b.revenue - a.revenue);

  const maxRevenue = Math.max(...restaurantRevenue.map(r => r.revenue));

  const statusCounts = STATUS_FLOW.map(s => ({ status: s, count: orders.filter(o => o.status === s).length }));

  return (
    <div>
      {/* KPI CARDS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 28 }}>
        {[
          { label: "Total Revenue", value: formatINR(totalRevenue), icon: "REV", color: "#c2410c" },
          { label: "Total Orders", value: orders.length, icon: "ORD", color: "#2563eb" },
          { label: "Delivered", value: deliveredCount, icon: "DEL", color: "#10b981" },
          { label: "Avg Order Value", value: formatINR(avgOrderValue || 0), icon: "AOV", color: "#ea580c" },
        ].map(kpi => (
          <div key={kpi.label} className="card" style={{ padding: 24 }}>
            <div style={{ fontSize: 11, marginBottom: 12, color: "#6b7280", fontFamily: "'Poppins'", fontWeight: 700, letterSpacing: "1px" }}>{kpi.icon}</div>
            <div style={{ fontFamily: "'Poppins'", fontSize: 28, fontWeight: 700, color: kpi.color, marginBottom: 4 }}>{kpi.value}</div>
            <div style={{ fontFamily: "'Poppins'", fontSize: 12, color: "#6b7280" }}>{kpi.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20 }}>
        {/* RESTAURANT PERFORMANCE */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontFamily: "'Poppins'", fontSize: 13, fontWeight: 600, color: "#c2410c", marginBottom: 20, letterSpacing: "1px" }}>RESTAURANT PERFORMANCE</div>
          {restaurantRevenue.map(r => (
            <div key={r.name} style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontFamily: "'Poppins'", fontSize: 14 }}>{r.name}</span>
                <div style={{ fontFamily: "'Poppins'", fontSize: 13 }}>
                  <span style={{ color: "#c2410c", fontWeight: 600 }}>{formatINR(r.revenue)}</span>
                  <span style={{ color: "#6b7280", marginLeft: 8 }}>{r.orders} orders</span>
                </div>
              </div>
              <div style={{ height: 8, background: "#ffefe4", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${maxRevenue ? (r.revenue / maxRevenue) * 100 : 0}%`, background: "linear-gradient(90deg, #fb923c, #ef4444)", borderRadius: 4, transition: "width 1s ease" }} />
              </div>
            </div>
          ))}
        </div>

        {/* ORDER STATUS BREAKDOWN */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontFamily: "'Poppins'", fontSize: 13, fontWeight: 600, color: "#c2410c", marginBottom: 20, letterSpacing: "1px" }}>ORDER STATUS</div>
          {statusCounts.map(s => (
            <div key={s.status} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid #fff0e8" }}>
              <span className="tag" style={{ background: `${STATUS_COLORS[s.status]}22`, color: STATUS_COLORS[s.status] }}>{STATUS_LABELS[s.status]}</span>
              <span style={{ fontFamily: "'Poppins'", fontSize: 20, fontWeight: 700, color: STATUS_COLORS[s.status] }}>{s.count}</span>
            </div>
          ))}
          <div style={{ marginTop: 20, padding: 16, background: "#fff5ed", borderRadius: 12, border: "1px solid #ffd9c2" }}>
            <div style={{ fontFamily: "'Poppins'", fontSize: 12, color: "#6b7280", marginBottom: 4 }}>Delivery Success Rate</div>
            <div style={{ fontFamily: "'Poppins'", fontSize: 28, fontWeight: 700, color: "#10b981" }}>{orders.length ? Math.round((deliveredCount / orders.length) * 100) : 0}%</div>
          </div>
        </div>
      </div>
    </div>
  );
}
