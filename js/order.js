(async () => {
  await window.userReady;
  const o = DEMO.orders.find(x => x.id === (param("id") || "").replace(/^#/, ""));
  if (!o) return notFound();
  const c = DEMO.customers.find(x => x.code === o.customer);
  const d = deliveryOf(o);

  document.title = "Order #" + o.id + " · AguaVita";
  $("crumbId").textContent = "#" + o.id;
  $("oTitle").textContent = "Order #" + o.id;
  $("oWhen").textContent = "Placed " + o.when + ", 2026";
  $("oTags").replaceChildren(tag(deliveryStatus(o)), tag(payStatus(o)));

  // items
  const rows = o.items.map(i => [i.name + " · 5-gallon refill", i.qty, peso(i.price), peso(i.qty * i.price)]);
  if (o.newContainers) rows.push(["Container deposit (refundable)", o.newContainers, peso(DEMO.deposit), peso(depositOf(o))]);
  $("items").replaceChildren(...rows.map(r => { const tr = el("tr"); r.forEach(v => tr.append(el("td", v))); return tr; }));
  $("tSub").textContent = peso(subtotalOf(o));
  $("tDep").textContent = peso(depositOf(o));
  $("tTotal").textContent = peso(totalOf(o));
  $("tReturned").textContent = o.returned ? `${o.returned} returned` : "None returned";

  // customer + notes
  $("cName").textContent = c.name; $("cName").href = "customer.html?id=" + encodeURIComponent(c.code);
  $("cPhone").textContent = c.phone; $("cPhone").href = "tel:" + c.phone.replace(/\s/g, "");
  $("cAddr").textContent = c.address;
  $("oNotes").textContent = o.notes || "No notes for this order.";

  // payments
  const paid = paidOf(o), bal = balanceOf(o);
  $("pTotal").textContent = peso(totalOf(o));
  $("pPaid").textContent = peso(paid);
  $("pBal").textContent = peso(bal);
  $("pStatus").replaceChildren(tag(payStatus(o)));
  $("pList").replaceChildren(...o.payments.map(p => {
    const li = el("li"); const left = el("span", p.date); li.append(left, el("strong", peso(p.amount))); return li;
  }));
  $("pEmpty").hidden = o.payments.length > 0;
  $("payBtn").hidden = bal <= 0;

  // delivery
  if (d) {
    $("dStatus").replaceChildren(tag(d.status));
    $("dRider").textContent = d.rider || "Not assigned";
    $("dRoute").textContent = d.route;
    $("dWhen").textContent = d.schedule;
    $("dLink").href = "delivery.html?id=" + encodeURIComponent(d.id);
  } else {
    $("dStatus").replaceChildren(tag("Pending"));
    $("dRider").textContent = "Not assigned"; $("dRoute").textContent = "—"; $("dWhen").textContent = "—";
    $("dLink").textContent = "Assign delivery"; $("dLink").href = "deliveries.html";
  }

  $("printBtn").onclick = () => window.print();
})();
