(async () => {
  await window.userReady;
  const d = DEMO.deliveries.find(x => x.id === param("id"));
  if (!d) return notFound();
  const o = DEMO.orders.find(x => x.id === d.order);
  const c = DEMO.customers.find(x => x.code === o.customer);

  document.title = d.id + " · AguaVita";
  $("crumbId").textContent = d.id;
  $("dTitle").textContent = "Delivery " + d.id;
  $("dTags").replaceChildren(tag(d.status));
  $("orderLink").href = "order.html?id=" + encodeURIComponent(o.id);
  $("assignBtn").hidden = !!d.rider || d.status === "Delivered";

  // status history: only the three legal states, in order (Pending -> On route -> Delivered)
  const stages = [
    ["Pending",   "Scheduled",        "Order received and waiting for dispatch"],
    ["On route",  "Out for delivery", "Rider is on the way"],
    ["Delivered", "Delivered",        "Customer received the order"],
  ];
  const cur = stages.findIndex(s => s[0] === d.status);
  $("timeline").replaceChildren(...stages.map(([key, title, desc], i) => {
    const li = el("li", null, i < cur || d.status === "Delivered" ? "done" : i === cur ? "now" : "todo");
    li.append(el("strong", title), el("small", d.events[key] ? `${d.events[key]} · ${desc}` : desc));
    return li;
  }));

  // details
  $("kCustomer").textContent = c.name; $("kCustomer").href = "customer.html?id=" + encodeURIComponent(c.code);
  $("kAddr").textContent = c.address;
  $("kPhone").textContent = c.phone; $("kPhone").href = "tel:" + c.phone.replace(/\s/g, "");
  $("kRider").textContent = d.rider || "Not assigned";
  $("kRoute").textContent = d.route;
  $("kWhen").textContent = d.schedule;
  $("kItems").textContent = `${gallonsOf(o)} × ${o.items[0].name} (5 gallons)`;
  $("kPay").replaceChildren(tag(payStatus(o)));
  $("kNotes").textContent = o.notes || "No special instructions.";
})();
