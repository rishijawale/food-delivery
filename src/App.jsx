import { Fragment, useState, useEffect } from "react";

// ─── DATABASE LAYER ──────────────────────────────────────────────────────────

const STATUS_FLOW = ["placed", "confirmed", "preparing", "on_the_way", "delivered"];
const STATUS_LABELS = { placed: "Order Placed", confirmed: "Confirmed", preparing: "Preparing", on_the_way: "On The Way", delivered: "Delivered" };
const STATUS_COLORS = { placed: "#6366f1", confirmed: "#8b5cf6", preparing: "#f59e0b", on_the_way: "#10b981", delivered: "#22d3ee" };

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

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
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

  useEffect(() => {

    const fetchData = async () => {
      try {
        const restaurantsRes = await fetch("http://localhost:5000/api/restaurants")
        if (!restaurantsRes.ok) throw new Error("Failed to fetch restaurants")
        const restaurantsData = await restaurantsRes.json()
        setRestaurants(restaurantsData)
      } catch (err) {
        console.error("Error fetching restaurants:", err)
        notify("Failed to load restaurants. Backend may not be running.", "warning")
      }

      try {
        const customersRes = await fetch("http://localhost:5000/api/customers")
        if (!customersRes.ok) throw new Error("Failed to fetch customers")
        const customersData = await customersRes.json()
        setCustomers(customersData)
      } catch (err) {
        console.error("Error fetching customers:", err)
      }

      try {
        const ordersRes = await fetch("http://localhost:5000/api/orders")
        if (!ordersRes.ok) throw new Error("Failed to fetch orders")
        const ordersData = await ordersRes.json()
        setOrders((ordersData || []).map(normalizeOrder))
      } catch (err) {
        console.error("Error fetching orders:", err)
      }

      try {
        const deliveryRes = await fetch("http://localhost:5000/api/delivery")
        if (!deliveryRes.ok) throw new Error("Failed to fetch delivery personnel")
        const deliveryData = await deliveryRes.json()
        setDeliveryPersons(deliveryData)
      } catch (err) {
        console.error("Error fetching delivery personnel:", err)
      }
    }

    fetchData()

  }, [])

  const notify = (msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3000);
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
      total: cartTotal + 2.99,
      time: new Date().toISOString().slice(0, 16).replace("T", " "),
      deliveryPersonId: null
    };
    setOrders([newOrder, ...orders]);
    setCart([]);
    setCheckoutOpen(false);
    setTab("orders");
    setActiveOrder(newOrder.id);
    notify(`Order ${newOrder.id} placed successfully! 🎉`);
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
    { id: "restaurants", icon: "🏪", label: "Restaurants" },
    { id: "orders", icon: "📦", label: "Orders", badge: orders.filter(o => o.status !== "delivered").length },
    { id: "customers", icon: "👥", label: "Customers" },
    { id: "delivery", icon: "🛵", label: "Delivery" },
    { id: "analytics", icon: "📊", label: "Analytics" },
  ];

  return (
    <div style={{ fontFamily: "'Playfair Display', Georgia, serif", background: "#0a0a0f", minHeight: "100vh", color: "#f0e6d3" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #0a0a0f; } ::-webkit-scrollbar-thumb { background: #c9a96e; border-radius: 4px; }
        .card { background: linear-gradient(135deg, #12121a 0%, #1a1a26 100%); border: 1px solid rgba(201,169,110,0.15); border-radius: 16px; transition: all 0.3s ease; }
        .card:hover { border-color: rgba(201,169,110,0.4); transform: translateY(-2px); box-shadow: 0 12px 40px rgba(201,169,110,0.1); }
        .btn-gold { background: linear-gradient(135deg, #c9a96e, #f0d090); color: #0a0a0f; border: none; border-radius: 10px; cursor: pointer; font-family: 'DM Sans', sans-serif; font-weight: 600; transition: all 0.2s; }
        .btn-gold:hover { transform: scale(1.03); box-shadow: 0 6px 24px rgba(201,169,110,0.4); }
        .btn-outline { background: transparent; color: #c9a96e; border: 1px solid rgba(201,169,110,0.4); border-radius: 10px; cursor: pointer; font-family: 'DM Sans', sans-serif; transition: all 0.2s; }
        .btn-outline:hover { background: rgba(201,169,110,0.1); }
        .tag { display: inline-block; padding: 3px 10px; border-radius: 20px; font-size: 11px; font-family: 'DM Sans', sans-serif; font-weight: 500; }
        .fade-in { animation: fadeIn 0.4s ease; }
        @keyframes fadeIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        @keyframes slideIn { from { opacity:0; transform:translateX(20px); } to { opacity:1; transform:translateX(0); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
        .pulse { animation: pulse 2s infinite; }
        input, select { background: rgba(255,255,255,0.05); border: 1px solid rgba(201,169,110,0.2); border-radius: 8px; color: #f0e6d3; padding: 8px 12px; font-family: 'DM Sans', sans-serif; font-size: 13px; outline: none; }
        input:focus, select:focus { border-color: #c9a96e; }
        select option { background: #1a1a26; }
        table { width: 100%; border-collapse: collapse; font-family: 'DM Sans', sans-serif; }
        th { color: #c9a96e; font-weight: 500; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; padding: 12px 16px; border-bottom: 1px solid rgba(201,169,110,0.15); text-align: left; }
        td { padding: 14px 16px; border-bottom: 1px solid rgba(255,255,255,0.04); font-size: 13px; color: #d4c5b0; vertical-align: middle; }
        tr:hover td { background: rgba(201,169,110,0.04); }
      `}</style>

      {/* HEADER */}
      <header style={{ background: "linear-gradient(90deg, #0a0a0f 0%, #12121a 100%)", borderBottom: "1px solid rgba(201,169,110,0.2)", padding: "0 32px", height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100, backdropFilter: "blur(20px)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 28 }}>🍽️</span>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#c9a96e", letterSpacing: "0.5px" }}>SAVEUR</div>
            <div style={{ fontSize: 10, color: "#7a6a55", fontFamily: "'DM Sans'", letterSpacing: "3px", marginTop: -2 }}>FOOD DELIVERY</div>
          </div>
        </div>

        <nav style={{ display: "flex", gap: 4 }}>
          {navItems.map(n => (
            <button key={n.id} onClick={() => setTab(n.id)} style={{ background: tab === n.id ? "rgba(201,169,110,0.15)" : "transparent", border: tab === n.id ? "1px solid rgba(201,169,110,0.3)" : "1px solid transparent", color: tab === n.id ? "#c9a96e" : "#7a6a55", borderRadius: 10, padding: "7px 16px", cursor: "pointer", fontFamily: "'DM Sans'", fontSize: 13, fontWeight: 500, display: "flex", alignItems: "center", gap: 6, position: "relative", transition: "all 0.2s" }}>
              <span>{n.icon}</span> {n.label}
              {n.badge > 0 && <span style={{ background: "#c9a96e", color: "#0a0a0f", borderRadius: "50%", width: 16, height: 16, fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{n.badge}</span>}
            </button>
          ))}
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => setCheckoutOpen(true)} className="btn-gold" style={{ padding: "8px 20px", fontSize: 13, display: "flex", alignItems: "center", gap: 8 }}>
            🛒 Cart {cart.length > 0 && <span style={{ background: "rgba(0,0,0,0.3)", borderRadius: 8, padding: "1px 7px" }}>{cart.length}</span>}
          </button>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: "linear-gradient(135deg, #c9a96e, #f0d090)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>👤</div>
        </div>
      </header>

      {/* NOTIFICATION */}
      {notification && (
        <div style={{ position: "fixed", top: 80, right: 24, background: notification.type === "success" ? "linear-gradient(135deg,#10b981,#059669)" : "linear-gradient(135deg,#f59e0b,#d97706)", color: "#fff", padding: "12px 20px", borderRadius: 12, zIndex: 999, fontFamily: "'DM Sans'", fontSize: 13, fontWeight: 500, boxShadow: "0 8px 32px rgba(0,0,0,0.4)", animation: "slideIn 0.3s ease" }}>
          {notification.msg}
        </div>
      )}

      {/* CART MODAL */}
      {checkoutOpen && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(8px)" }} onClick={() => setCheckoutOpen(false)}>
          <div className="fade-in" style={{ background: "linear-gradient(135deg, #12121a, #1a1a26)", border: "1px solid rgba(201,169,110,0.3)", borderRadius: 20, padding: 32, width: 480, maxHeight: "80vh", overflowY: "auto" }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 24, color: "#c9a96e" }}>Your Order 🛒</div>
            {cart.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px 0", color: "#7a6a55", fontFamily: "'DM Sans'" }}>Your cart is empty</div>
            ) : (
              <>
                {cart.map(item => (
                  <div key={item.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid rgba(201,169,110,0.1)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span style={{ fontSize: 24 }}>{item.emoji}</span>
                      <div>
                        <div style={{ fontFamily: "'DM Sans'", fontSize: 14, fontWeight: 500 }}>{item.name}</div>
                        <div style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "#7a6a55" }}>×{item.qty} · ${(item.price * item.qty).toFixed(2)}</div>
                      </div>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} style={{ background: "rgba(255,80,80,0.15)", border: "none", color: "#ff5050", borderRadius: 8, padding: "4px 10px", cursor: "pointer", fontSize: 12 }}>✕</button>
                  </div>
                ))}
                <div style={{ marginTop: 20, padding: "16px 0", borderTop: "1px solid rgba(201,169,110,0.2)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Sans'", fontSize: 13, color: "#7a6a55", marginBottom: 8 }}><span>Subtotal</span><span>${cartTotal.toFixed(2)}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Sans'", fontSize: 13, color: "#7a6a55", marginBottom: 16 }}><span>Delivery Fee</span><span>$2.99</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Sans'", fontSize: 16, fontWeight: 700, color: "#c9a96e" }}><span>Total</span><span>${(cartTotal + 2.99).toFixed(2)}</span></div>
                </div>
                <button className="btn-gold" onClick={placeOrder} style={{ width: "100%", padding: 14, fontSize: 15, borderRadius: 12, marginTop: 8 }}>
                  Place Order · ${(cartTotal + 2.99).toFixed(2)}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main style={{ maxWidth: 1280, margin: "0 auto", padding: "28px 32px" }}>

        {/* ── RESTAURANTS TAB ── */}
        {tab === "restaurants" && (
          <div className="fade-in">
            {selectedRestaurant ? (
              <RestaurantMenu restaurant={selectedRestaurant} onBack={() => setSelectedRestaurant(null)} onAdd={addToCart} cart={cart} />
            ) : (
              <>
                <div style={{ marginBottom: 32 }}>
                  <div style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>Premium Restaurants</div>
                  <div style={{ fontFamily: "'DM Sans'", color: "#7a6a55", fontSize: 15 }}>Curated fine dining delivered to your door</div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
                  {restaurants.map(r => (
                    <div key={r.id} className="card" style={{ cursor: "pointer", overflow: "hidden" }} onClick={async () => {
                      try {
                        const res = await fetch(`http://localhost:5000/api/restaurants/${r.id}/menu`)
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
                      <div style={{ height: 120, background: `linear-gradient(135deg, ${r.cover}, #1a1a26)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56, position: "relative" }}>
                        {r.image}
                        <div style={{ position: "absolute", top: 12, right: 12, background: "rgba(0,0,0,0.5)", borderRadius: 20, padding: "4px 10px", fontFamily: "'DM Sans'", fontSize: 12, color: "#c9a96e", backdropFilter: "blur(8px)" }}>
                          ⭐ {r.rating}
                        </div>
                      </div>
                      <div style={{ padding: "16px 20px" }}>
                        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>{r.name}</div>
                        <div style={{ fontFamily: "'DM Sans'", fontSize: 13, color: "#7a6a55", marginBottom: 12 }}>{r.cuisine}</div>
                        <div style={{ display: "flex", gap: 12, fontFamily: "'DM Sans'", fontSize: 12, color: "#a89880" }}>
                          <span>⏱ {r.deliveryTime} min</span>
                          <span>🚴 ${r.deliveryFee} delivery</span>
                          <span>🍽 {r.menu?.length || "View"} items</span>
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
                <div style={{ fontFamily: "'DM Sans'", color: "#7a6a55", fontSize: 15 }}>{orders.length} total orders · {orders.filter(o => o.status !== "delivered").length} active</div>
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
                        <tr style={{ cursor: "pointer", background: isActive ? "rgba(201,169,110,0.05)" : undefined }} onClick={() => setActiveOrder(isActive ? null : order.id)}>
                          <td><span style={{ fontFamily: "'DM Sans'", fontWeight: 600, color: "#c9a96e" }}>{order.id}</span></td>
                          <td style={{ fontFamily: "'DM Sans'" }}>{customer?.name}</td>
                          <td style={{ fontFamily: "'DM Sans'" }}>{restaurant?.image} {restaurant?.name}</td>
                          <td><span style={{ background: "rgba(201,169,110,0.1)", color: "#c9a96e", borderRadius: 6, padding: "2px 8px", fontSize: 12, fontFamily: "'DM Sans'" }}>{(order.items || []).reduce((s, i) => s + i.qty, 0)} items</span></td>
                          <td style={{ fontFamily: "'DM Sans'", fontWeight: 600, color: "#f0e6d3" }}>${order.total.toFixed(2)}</td>
                          <td>
                            <span className="tag" style={{ background: `${STATUS_COLORS[order.status]}22`, color: STATUS_COLORS[order.status], border: `1px solid ${STATUS_COLORS[order.status]}44` }}>
                              {STATUS_LABELS[order.status]}
                            </span>
                          </td>
                          <td style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "#7a6a55" }}>{order.time}</td>
                          <td>
                            {order.status !== "delivered" && (
                              <button className="btn-gold" onClick={(e) => { e.stopPropagation(); updateOrderStatus(order.id); }} style={{ padding: "5px 12px", fontSize: 11 }}>
                                Advance →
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
              <div style={{ fontFamily: "'DM Sans'", color: "#7a6a55", fontSize: 15 }}>Manage and track your valued customers</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 20 }}>
              {customers.map(c => {
                const cOrders = orders.filter(o => o.customerId === c.id);
                const totalSpent = cOrders.reduce((s, o) => s + o.total, 0);
                return (
                  <div key={c.id} className="card" style={{ padding: 24 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 20 }}>
                      <div style={{ width: 52, height: 52, borderRadius: "50%", background: "linear-gradient(135deg, #c9a96e, #f0d090)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, fontWeight: 700, color: "#0a0a0f" }}>
                        {c.name[0]}
                      </div>
                      <div>
                        <div style={{ fontSize: 17, fontWeight: 700 }}>{c.name}</div>
                        <div style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "#7a6a55" }}>{c.email}</div>
                      </div>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
                      {[["📦 Orders", cOrders.length], ["💰 Spent", `$${totalSpent.toFixed(0)}`], ["📱 Phone", c.phone.slice(-8)], ["🏠 Address", c.address.split(",")[0]]].map(([label, val]) => (
                        <div key={label} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "10px 14px" }}>
                          <div style={{ fontFamily: "'DM Sans'", fontSize: 10, color: "#7a6a55", marginBottom: 4 }}>{label}</div>
                          <div style={{ fontFamily: "'DM Sans'", fontSize: 13, fontWeight: 600 }}>{val}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{ borderTop: "1px solid rgba(201,169,110,0.1)", paddingTop: 16 }}>
                      <div style={{ fontFamily: "'DM Sans'", fontSize: 11, color: "#7a6a55", marginBottom: 10 }}>RECENT ORDERS</div>
                      {cOrders.slice(0, 2).map(o => (
                        <div key={o.id} style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Sans'", fontSize: 12, padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                          <span style={{ color: "#c9a96e" }}>{o.id}</span>
                          <span className="tag" style={{ background: `${STATUS_COLORS[o.status]}22`, color: STATUS_COLORS[o.status] }}>{STATUS_LABELS[o.status]}</span>
                          <span style={{ color: "#a89880" }}>${o.total.toFixed(2)}</span>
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
              <div style={{ fontFamily: "'DM Sans'", color: "#7a6a55", fontSize: 15 }}>Real-time delivery personnel management</div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
              {deliveryPersons.map(dp => {
                const activeDelivery = orders.find(o => o.deliveryPersonId === dp.id && o.status === "on_the_way");
                return (
                  <div key={dp.id} className="card" style={{ padding: 24 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <div style={{ width: 52, height: 52, borderRadius: "50%", background: dp.status === "available" ? "linear-gradient(135deg,#10b981,#059669)" : "linear-gradient(135deg,#f59e0b,#d97706)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>
                          {dp.vehicle === "Bike" ? "🚴" : dp.vehicle === "Scooter" ? "🛵" : "🚗"}
                        </div>
                        <div>
                          <div style={{ fontSize: 16, fontWeight: 700 }}>{dp.name}</div>
                          <div style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "#7a6a55" }}>{dp.vehicle} · {dp.phone}</div>
                        </div>
                      </div>
                      <span className="tag" style={{ background: dp.status === "available" ? "#10b98122" : "#f59e0b22", color: dp.status === "available" ? "#10b981" : "#f59e0b", border: `1px solid ${dp.status === "available" ? "#10b98144" : "#f59e0b44"}` }}>
                        {dp.status === "available" ? "● Available" : "⟳ Delivering"}
                      </span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                      {[["⭐ Rating", dp.rating], ["📦 Deliveries", dp.deliveries]].map(([l, v]) => (
                        <div key={l} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 10, padding: "12px 14px" }}>
                          <div style={{ fontFamily: "'DM Sans'", fontSize: 11, color: "#7a6a55" }}>{l}</div>
                          <div style={{ fontFamily: "'DM Sans'", fontSize: 18, fontWeight: 700, color: "#c9a96e", marginTop: 4 }}>{v}</div>
                        </div>
                      ))}
                    </div>
                    {activeDelivery && (
                      <div style={{ background: "rgba(201,169,110,0.08)", border: "1px solid rgba(201,169,110,0.2)", borderRadius: 10, padding: "12px 14px" }}>
                        <div style={{ fontFamily: "'DM Sans'", fontSize: 11, color: "#c9a96e", marginBottom: 6 }}>CURRENT DELIVERY</div>
                        <div style={{ fontFamily: "'DM Sans'", fontSize: 13, color: "#f0e6d3" }}>{activeDelivery.id}</div>
                        <div style={{ fontFamily: "'DM Sans'", fontSize: 11, color: "#7a6a55" }}>Est. 12 min remaining</div>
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
              <div style={{ fontFamily: "'DM Sans'", color: "#7a6a55", fontSize: 15 }}>Business performance at a glance</div>
            </div>
            <AnalyticsDashboard orders={orders} restaurants={restaurants} />
          </div>
        )}

      </main>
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
      <button className="btn-outline" onClick={onBack} style={{ padding: "8px 16px", fontSize: 13, marginBottom: 24 }}>← Back to Restaurants</button>
      <div style={{ background: `linear-gradient(135deg, ${restaurant.cover}, #1a1a26)`, borderRadius: 20, padding: "40px 32px", marginBottom: 28, display: "flex", alignItems: "center", gap: 24, border: "1px solid rgba(201,169,110,0.15)" }}>
        <span style={{ fontSize: 72 }}>{restaurant.image}</span>
        <div>
          <div style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>{restaurant.name}</div>
          <div style={{ fontFamily: "'DM Sans'", color: "#a89880", marginBottom: 12 }}>{restaurant.cuisine} Cuisine</div>
          <div style={{ display: "flex", gap: 16, fontFamily: "'DM Sans'", fontSize: 13 }}>
            <span style={{ color: "#f59e0b" }}>⭐ {restaurant.rating}</span>
            <span style={{ color: "#a89880" }}>⏱ {restaurant.deliveryTime} min</span>
            <span style={{ color: "#a89880" }}>🚴 ${restaurant.deliveryFee} delivery</span>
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
              <span style={{ fontSize: 40 }}>{item.emoji}</span>
              <span style={{ fontFamily: "'DM Sans'", fontSize: 11, background: "rgba(201,169,110,0.1)", color: "#c9a96e", borderRadius: 6, padding: "3px 8px" }}>{item.category}</span>
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{item.name}</div>
              <div style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "#7a6a55" }}>{item.desc}</div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto" }}>
              <span style={{ fontFamily: "'DM Sans'", fontSize: 18, fontWeight: 700, color: "#c9a96e" }}>${item.price}</span>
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
    <div style={{ background: "rgba(201,169,110,0.04)", borderTop: "1px solid rgba(201,169,110,0.1)", padding: "24px 32px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 24 }}>
        {/* STATUS STEPPER */}
        <div>
          <div style={{ fontFamily: "'DM Sans'", fontSize: 11, color: "#7a6a55", marginBottom: 16, letterSpacing: "1px" }}>ORDER PROGRESS</div>
          <div style={{ position: "relative" }}>
            {STATUS_FLOW.map((s, i) => (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: i < STATUS_FLOW.length - 1 ? 0 : 0 }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: i <= currentStep ? STATUS_COLORS[s] : "rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, transition: "all 0.3s", zIndex: 1 }}>
                    {i < currentStep ? "✓" : i === currentStep ? "●" : "○"}
                  </div>
                  {i < STATUS_FLOW.length - 1 && <div style={{ width: 2, height: 24, background: i < currentStep ? STATUS_COLORS[s] : "rgba(255,255,255,0.08)", transition: "all 0.3s" }} />}
                </div>
                <div style={{ fontFamily: "'DM Sans'", fontSize: 13, color: i <= currentStep ? "#f0e6d3" : "#7a6a55", fontWeight: i === currentStep ? 600 : 400, paddingBottom: i < STATUS_FLOW.length - 1 ? 24 : 0 }}>
                  {STATUS_LABELS[s]}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ORDER ITEMS */}
        <div>
          <div style={{ fontFamily: "'DM Sans'", fontSize: 11, color: "#7a6a55", marginBottom: 16, letterSpacing: "1px" }}>ORDER DETAILS</div>
          {orderItems.map(item => {
            const menuItem = getItem(restaurants, order.restaurantId, item.id);
            return menuItem ? (
              <div key={item.id} style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Sans'", fontSize: 13, padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
                <span>{menuItem.emoji} {menuItem.name} ×{item.qty}</span>
                <span style={{ color: "#c9a96e" }}>${(menuItem.price * item.qty).toFixed(2)}</span>
              </div>
            ) : null;
          })}
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "'DM Sans'", fontSize: 14, fontWeight: 700, color: "#c9a96e", marginTop: 12, paddingTop: 8, borderTop: "1px solid rgba(201,169,110,0.2)" }}>
            <span>Total</span><span>${order.total.toFixed(2)}</span>
          </div>
        </div>

        {/* DELIVERY PERSON */}
        <div>
          <div style={{ fontFamily: "'DM Sans'", fontSize: 11, color: "#7a6a55", marginBottom: 16, letterSpacing: "1px" }}>DELIVERY AGENT</div>
          {dp ? (
            <div style={{ background: "rgba(201,169,110,0.08)", borderRadius: 12, padding: 16, border: "1px solid rgba(201,169,110,0.2)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: "50%", background: "linear-gradient(135deg,#c9a96e,#f0d090)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>
                  {dp.vehicle === "Bike" ? "🚴" : dp.vehicle === "Scooter" ? "🛵" : "🚗"}
                </div>
                <div>
                  <div style={{ fontFamily: "'DM Sans'", fontWeight: 600 }}>{dp.name}</div>
                  <div style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "#7a6a55" }}>{dp.vehicle} · ⭐ {dp.rating}</div>
                </div>
              </div>
              <div style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "#a89880" }}>📱 {dp.phone}</div>
              {order.status === "on_the_way" && (
                <div style={{ marginTop: 12, fontFamily: "'DM Sans'", fontSize: 12, color: "#10b981" }} className="pulse">
                  📍 En route — Est. 12 min away
                </div>
              )}
            </div>
          ) : (
            <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 16, fontFamily: "'DM Sans'", fontSize: 13, color: "#7a6a55", textAlign: "center" }}>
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
    name: r.name, emoji: r.image,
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
          { label: "Total Revenue", value: `$${totalRevenue.toFixed(2)}`, icon: "💰", color: "#c9a96e" },
          { label: "Total Orders", value: orders.length, icon: "📦", color: "#6366f1" },
          { label: "Delivered", value: deliveredCount, icon: "✅", color: "#10b981" },
          { label: "Avg Order Value", value: `$${avgOrderValue.toFixed(2)}`, icon: "📈", color: "#f59e0b" },
        ].map(kpi => (
          <div key={kpi.label} className="card" style={{ padding: 24 }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>{kpi.icon}</div>
            <div style={{ fontFamily: "'DM Sans'", fontSize: 28, fontWeight: 700, color: kpi.color, marginBottom: 4 }}>{kpi.value}</div>
            <div style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "#7a6a55" }}>{kpi.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 20 }}>
        {/* RESTAURANT PERFORMANCE */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontFamily: "'DM Sans'", fontSize: 13, fontWeight: 600, color: "#c9a96e", marginBottom: 20, letterSpacing: "1px" }}>RESTAURANT PERFORMANCE</div>
          {restaurantRevenue.map(r => (
            <div key={r.name} style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontFamily: "'DM Sans'", fontSize: 14 }}>{r.emoji} {r.name}</span>
                <div style={{ fontFamily: "'DM Sans'", fontSize: 13 }}>
                  <span style={{ color: "#c9a96e", fontWeight: 600 }}>${r.revenue.toFixed(2)}</span>
                  <span style={{ color: "#7a6a55", marginLeft: 8 }}>{r.orders} orders</span>
                </div>
              </div>
              <div style={{ height: 8, background: "rgba(255,255,255,0.05)", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${(r.revenue / maxRevenue) * 100}%`, background: "linear-gradient(90deg, #c9a96e, #f0d090)", borderRadius: 4, transition: "width 1s ease" }} />
              </div>
            </div>
          ))}
        </div>

        {/* ORDER STATUS BREAKDOWN */}
        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontFamily: "'DM Sans'", fontSize: 13, fontWeight: 600, color: "#c9a96e", marginBottom: 20, letterSpacing: "1px" }}>ORDER STATUS</div>
          {statusCounts.map(s => (
            <div key={s.status} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              <span className="tag" style={{ background: `${STATUS_COLORS[s.status]}22`, color: STATUS_COLORS[s.status] }}>{STATUS_LABELS[s.status]}</span>
              <span style={{ fontFamily: "'DM Sans'", fontSize: 20, fontWeight: 700, color: STATUS_COLORS[s.status] }}>{s.count}</span>
            </div>
          ))}
          <div style={{ marginTop: 20, padding: 16, background: "rgba(201,169,110,0.06)", borderRadius: 12, border: "1px solid rgba(201,169,110,0.15)" }}>
            <div style={{ fontFamily: "'DM Sans'", fontSize: 12, color: "#7a6a55", marginBottom: 4 }}>Delivery Success Rate</div>
            <div style={{ fontFamily: "'DM Sans'", fontSize: 28, fontWeight: 700, color: "#10b981" }}>{Math.round((deliveredCount / orders.length) * 100)}%</div>
          </div>
        </div>
      </div>
    </div>
  );
}
