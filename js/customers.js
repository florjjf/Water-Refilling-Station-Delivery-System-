
const PER_PAGE = 6;

let filter = "all";
let query = "";
let page = 1;
let customers = [];
let editingCustomer = null;

const $ = id => document.getElementById(id);

const peso = n =>
  "₱" + Number(n || 0).toLocaleString("en-PH");

const el = (tag, text, cls) => {
  const element = document.createElement(tag);

  if (text != null) element.textContent = text;
  if (cls) element.className = cls;

  return element;
};

// LOAD CUSTOMERS FROM FLASK / SUPABASE
async function loadCustomers() {
  const loadingRow = el("tr");
  const loadingCell = el("td", "Loading customers...");
  loadingCell.colSpan = 6;
  loadingRow.append(loadingCell);
  $("rows").replaceChildren(loadingRow);

  try {
    const response = await fetch("/api/customers", {
      credentials: "same-origin"
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to load customers.");
    }

    customers = data;
    render();

  } catch (error) {
    console.error("Customer loading error:", error);

    const row = el("tr");
    const cell = el("td", error.message);
    cell.colSpan = 6;
    row.append(cell);

    $("rows").replaceChildren(row);
  }
}

// FILTER CUSTOMERS
function filtered() {
  const q = query.toLowerCase().replace(/\s/g, "");

  return customers.filter(c => {
    const matchesFilter =
      filter === "all" ||
      (filter === "balances" && c.balance > 0) ||
      (filter === "deposits" && c.deposits > 0);

    const matchesSearch =
      !q ||
      c.name.toLowerCase().includes(query.toLowerCase()) ||
      c.phone.replace(/\s/g, "").includes(q);

    return matchesFilter && matchesSearch;
  });
}

// DISPLAY CUSTOMERS
function render() {
  const list = filtered();

  const pages = Math.max(
    1,
    Math.ceil(list.length / PER_PAGE)
  );

  page = Math.min(page, pages);

  const slice = list.slice(
    (page - 1) * PER_PAGE,
    page * PER_PAGE
  );

  $("rows").replaceChildren(
    ...slice.map(c => {
      const tr = el("tr");

      const who = el("td", null, "cust");

      who.append(
        el("strong", c.name),
        el("small", c.id)
      );

      const link = el("a", "View profile");

      link.href =
        "customer.html?id=" +
        encodeURIComponent(c.id);

      // EDIT BUTTON
      const editButton = el("button", "Edit", "btn-outline");
      editButton.type = "button";
      editButton.style.marginLeft = "8px";

      editButton.addEventListener("click", () => {
        openEditCustomer(c.id);
      });

      const action = el("td");
      action.append(link, editButton);

      tr.append(
        who,
        el("td", c.phone),
        el("td", c.address),
        el("td", c.orders),
        el("td", peso(c.balance)),
        action
      );

      return tr;
    })
  );

  const from = list.length
    ? (page - 1) * PER_PAGE + 1
    : 0;

  const to = from + slice.length - 1;

  $("showing").textContent =
    `Showing ${from}-${Math.max(0, to)} of ${list.length} records`;

  $("pg").textContent = page;
  $("prev").disabled = page === 1;
  $("next").disabled = page === pages;

  // CUSTOMER STATISTICS
  const owing = customers.filter(c => c.balance > 0);

  $("cTotal").textContent = customers.length;

  // Order history is not connected yet.
  $("cActive").textContent = "—";

  $("cUnpaid").textContent = owing.length;

  $("cUnpaidNote").textContent =
    peso(owing.reduce((sum, c) => sum + Number(c.balance || 0), 0)) +
    " to collect";

  $("cCont").textContent =
    customers.reduce(
      (sum, c) => sum + Number(c.deposits || 0),
      0
    );

  $("cContNote").textContent =
    "in refundable deposits";
}

// FILTER TABS
$("chips").addEventListener("click", e => {
  const button = e.target.closest(".chip");

  if (!button) return;

  document.querySelectorAll(".chip").forEach(item => {
    item.classList.toggle("on", item === button);
  });

  filter = button.dataset.f;
  page = 1;

  render();
});

// SEARCH
$("q").addEventListener("input", e => {
  query = e.target.value.trim();
  page = 1;
  render();
});

// PAGINATION
$("prev").onclick = () => {
  if (page > 1) {
    page--;
    render();
  }
};

$("next").onclick = () => {
  const pages = Math.max(
    1,
    Math.ceil(filtered().length / PER_PAGE)
  );

  if (page < pages) {
    page++;
    render();
  }
};

// OPEN ADD CUSTOMER MODAL
$("addBtn").onclick = () => {
  editingCustomer = null;

  $("addForm").reset();
  $("formErr").hidden = true;

  $("modalTitle").textContent = "Add customer";
  $("saveCustomerBtn").textContent = "Save customer";

  $("dlg").showModal();
};

// OPEN EDIT CUSTOMER MODAL
function openEditCustomer(customerCode) {
  const customer = customers.find(c => c.id === customerCode);

  if (!customer) {
    alert("Customer not found.");
    return;
  }

  editingCustomer = customer;

  const form = $("addForm");

  form.elements.namedItem("name").value = customer.name;
  form.elements.namedItem("phone").value = customer.phone;
  form.elements.namedItem("address").value = customer.address;

  $("formErr").hidden = true;

  $("modalTitle").textContent = "Edit customer";
  $("saveCustomerBtn").textContent = "Update customer";

  $("dlg").showModal();
}

// CANCEL MODAL
$("cancel").onclick = () => {
  $("dlg").close();
};

// SAVE OR UPDATE CUSTOMER
$("addForm").addEventListener("submit", async e => {
  e.preventDefault();

  const form = e.target;

  const name = form.elements.namedItem("name").value.trim();
  const phone = form.elements.namedItem("phone").value.trim();
  const address = form.elements.namedItem("address").value.trim();

  const errorMessage = $("formErr");
  const submitButton = $("saveCustomerBtn");

  const isEditing = editingCustomer !== null;

  errorMessage.hidden = true;
  submitButton.disabled = true;
  submitButton.textContent = isEditing ? "Updating..." : "Saving...";

  try {
    const url = isEditing
      ? `/api/customers/${encodeURIComponent(editingCustomer.id)}`
      : "/api/customers";

    const response = await fetch(url, {
      method: isEditing ? "PUT" : "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name,
        phone,
        address
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to save customer.");
    }

    if (isEditing) {
      const updatedCustomer = data.customer || data;

      customers = customers.map(c =>
        c.id === editingCustomer.id
          ? { ...c, ...updatedCustomer }
          : c
      );

    } else {
      customers.unshift(data.customer);

      filter = "all";
      query = "";
      page = 1;

      $("q").value = "";

      document.querySelectorAll(".chip").forEach(button => {
        button.classList.toggle("on", button.dataset.f === "all");
      });
    }

    editingCustomer = null;

    render();
    $("dlg").close();
    form.reset();

  } catch (error) {
    console.error("Customer save error:", error);

    errorMessage.textContent = error.message;
    errorMessage.hidden = false;

  } finally {
    submitButton.disabled = false;
    submitButton.textContent = editingCustomer
      ? "Update customer"
      : "Save customer";
  }
});

// EXPORT FILTERED CUSTOMERS AS CSV
$("exportBtn").onclick = () => {
  const rows = [
    ["ID", "Name", "Phone", "Address", "Orders", "Balance"],

    ...filtered().map(c => [
      c.id,
      c.name,
      c.phone,
      c.address,
      c.orders,
      c.balance
    ])
  ];

  const csv = rows
    .map(row =>
      row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(",")
    )
    .join("\n");

  const blob = new Blob(
    ["\uFEFF" + csv],
    { type: "text/csv;charset=utf-8;" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;
  link.download = "customers.csv";
  link.click();

  URL.revokeObjectURL(url);
};

// INITIAL LOAD
loadCustomers();
