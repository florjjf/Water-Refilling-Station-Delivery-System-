// DEMO DATA + helpers for the detail pages (customer.html, order.html, delivery.html).
// The values match the sample rows on the list pages.
// In the real system, replace each lookup with an API call:
//   GET /api/customers/<code>   GET /api/orders/<id>   GET /api/deliveries/<id>
// and keep the helper functions below, which only do calculations.

const DEMO = {
  deposit: 150,                       // per container; later from GET /api/settings
  customers: [
    { code:"CUS-001", name:"Maria Dela Cruz", phone:"0917 234 5601", address:"Purok 2, Brgy. 10", orders:24 },
    { code:"CUS-002", name:"Jose Mendoza",    phone:"0918 345 6702", address:"Purok 1, Brgy. 10", orders:18 },
    { code:"CUS-003", name:"Rosa Garcia",     phone:"0919 456 7803", address:"Purok 4, Brgy. 10", orders:12 },
    { code:"CUS-004", name:"Benjie Ramos",    phone:"0920 567 8904", address:"Purok 3, Brgy. 10", orders:31 },
    { code:"CUS-005", name:"Lita Fernandez",  phone:"0921 678 9005", address:"Purok 5, Brgy. 10", orders:16 },
    { code:"CUS-006", name:"Ana Villanueva",  phone:"0922 789 0106", address:"Purok 6, Brgy. 10", orders:9  },
  ],
  orders: [
    { id:"WR-1048", customer:"CUS-001", when:"Nov 20, 10:42 AM", items:[{ name:"Purified water", qty:4, price:35 }],
      newContainers:0, returned:4, notes:"Please deliver to the blue gate. Collect 4 empty containers.", delivery:"DEL-048", payments:[] },
    { id:"WR-1047", customer:"CUS-002", when:"Nov 20, 10:30 AM", items:[{ name:"Purified water", qty:6, price:35 }],
      newContainers:0, returned:6, notes:"", delivery:"DEL-047", payments:[{ date:"Nov 20, 10:35 AM", amount:210 }] },
    { id:"WR-1046", customer:"CUS-003", when:"Nov 20, 10:15 AM", items:[{ name:"Purified water", qty:3, price:35 }],
      newContainers:0, returned:3, notes:"", delivery:"DEL-046", payments:[] },
    { id:"WR-1045", customer:"CUS-004", when:"Nov 20, 9:58 AM", items:[{ name:"Purified water", qty:8, price:35 }],
      newContainers:0, returned:8, notes:"", delivery:"DEL-045", payments:[{ date:"Nov 20, 10:10 AM", amount:280 }] },
    { id:"WR-1044", customer:"CUS-005", when:"Nov 20, 9:45 AM", items:[{ name:"Purified water", qty:5, price:35 }],
      newContainers:0, returned:5, notes:"Call when you arrive.", delivery:"DEL-044", payments:[{ date:"Nov 20, 9:50 AM", amount:100 }] },
    { id:"WR-1043", customer:"CUS-006", when:"Nov 20, 9:30 AM", items:[{ name:"Purified water", qty:2, price:35 }],
      newContainers:0, returned:2, notes:"", delivery:"DEL-043", payments:[{ date:"Nov 20, 9:40 AM", amount:70 }] },
    // older orders for Maria, so her profile has history
    { id:"WR-1031", customer:"CUS-001", when:"Nov 18, 1:20 PM", items:[{ name:"Purified water", qty:4, price:35 }],
      newContainers:4, returned:0, notes:"First order. Four new containers.", delivery:"DEL-031", payments:[{ date:"Nov 18, 2:10 PM", amount:740 }] },
    { id:"WR-1022", customer:"CUS-001", when:"Nov 15, 8:30 AM", items:[{ name:"Purified water", qty:3, price:35 }],
      newContainers:0, returned:3, notes:"", delivery:"DEL-022", payments:[{ date:"Nov 15, 9:15 AM", amount:105 }] },
  ],
  deliveries: [
    { id:"DEL-048", order:"WR-1048", rider:"Mark Santos", route:"Route A · Purok 1–2", schedule:"Nov 20, 11:00 AM", status:"On route",
      events:{ "Pending":"Nov 20, 10:42 AM", "On route":"Nov 20, 10:55 AM" } },
    { id:"DEL-047", order:"WR-1047", rider:"Mark Santos", route:"Route A · Purok 1–2", schedule:"Nov 20, 10:30 AM", status:"Delivered",
      events:{ "Pending":"Nov 20, 10:30 AM", "On route":"Nov 20, 10:34 AM", "Delivered":"Nov 20, 10:52 AM" } },
    { id:"DEL-046", order:"WR-1046", rider:null, route:"Route B · Purok 3–4", schedule:"Nov 20, 11:30 AM", status:"Pending",
      events:{ "Pending":"Nov 20, 10:15 AM" } },
    { id:"DEL-045", order:"WR-1045", rider:"Carlo Reyes", route:"Route B · Purok 3–4", schedule:"Nov 20, 10:00 AM", status:"Delivered",
      events:{ "Pending":"Nov 20, 9:58 AM", "On route":"Nov 20, 10:02 AM", "Delivered":"Nov 20, 10:20 AM" } },
    { id:"DEL-044", order:"WR-1044", rider:"Ana Cruz", route:"Route C · Purok 5–6", schedule:"Nov 20, 11:00 AM", status:"On route",
      events:{ "Pending":"Nov 20, 9:45 AM", "On route":"Nov 20, 10:40 AM" } },
    { id:"DEL-043", order:"WR-1043", rider:"Ana Cruz", route:"Route C · Purok 5–6", schedule:"Nov 20, 9:30 AM", status:"Delivered",
      events:{ "Pending":"Nov 20, 9:30 AM", "On route":"Nov 20, 9:34 AM", "Delivered":"Nov 20, 9:45 AM" } },
    { id:"DEL-031", order:"WR-1031", rider:"Mark Santos", route:"Route A · Purok 1–2", schedule:"Nov 18, 2:00 PM", status:"Delivered",
      events:{ "Pending":"Nov 18, 1:20 PM", "On route":"Nov 18, 1:45 PM", "Delivered":"Nov 18, 2:10 PM" } },
    { id:"DEL-022", order:"WR-1022", rider:"Mark Santos", route:"Route A · Purok 1–2", schedule:"Nov 15, 9:00 AM", status:"Delivered",
      events:{ "Pending":"Nov 15, 8:30 AM", "On route":"Nov 15, 8:50 AM", "Delivered":"Nov 15, 9:15 AM" } },
  ],
  deposits: [
    { id:"DEP-024", customer:"CUS-001", qty:4, date:"Nov 18, 2026", status:"Held" },
    { id:"DEP-023", customer:"CUS-002", qty:2, date:"Nov 17, 2026", status:"Held" },
    { id:"DEP-022", customer:"CUS-003", qty:3, date:"Nov 16, 2026", status:"Held" },
    { id:"DEP-021", customer:"CUS-004", qty:2, date:"Nov 15, 2026", status:"Held" },
    { id:"DEP-020", customer:"CUS-005", qty:1, date:"Nov 14, 2026", status:"Held" },
    { id:"DEP-019", customer:"CUS-006", qty:2, date:"Nov 13, 2026", status:"Refunded" },
  ],
};

// ---- helpers (calculations only; the server must repeat these checks) ----
const $ = id => document.getElementById(id);
const el = (t, text, cls) => { const e = document.createElement(t); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const peso = n => "₱" + n.toLocaleString("en-PH");
const subtotalOf = o => o.items.reduce((s, i) => s + i.qty * i.price, 0);
const depositOf  = o => o.newContainers * DEMO.deposit;
const totalOf    = o => subtotalOf(o) + depositOf(o);
const paidOf     = o => o.payments.reduce((s, p) => s + p.amount, 0);
const balanceOf  = o => totalOf(o) - paidOf(o);
const payStatus  = o => paidOf(o) <= 0 ? "Unpaid" : paidOf(o) < totalOf(o) ? "Partial" : "Paid";   // derived, never typed in
const deliveryOf = o => DEMO.deliveries.find(d => d.id === o.delivery) || null;
const deliveryStatus = o => (deliveryOf(o) || {}).status || "Pending";
const gallonsOf  = o => o.items.reduce((s, i) => s + i.qty, 0);
const TAG = { "Pending":"amber", "On route":"blue", "Delivered":"green", "Unpaid":"amber", "Partial":"amber", "Paid":"green", "Held":"amber", "Refunded":"green" };
const tag = text => el("span", text, "tag " + (TAG[text] || ""));
const cell = (...nodes) => { const td = el("td"); td.append(...nodes); return td; };
const linkTo = (text, href) => { const a = el("a", text); a.href = href; return a; };
const notFound = () => location.replace("error.html?code=404");
const param = name => new URLSearchParams(location.search).get(name);
