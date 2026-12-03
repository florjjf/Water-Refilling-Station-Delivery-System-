
(async () => {
  // Wait until the user session is ready
  if (window.userReady) {
    await window.userReady;
  }

  const $ = (id) => document.getElementById(id);

  // Get customer ID from the URL
  const customerCode = new URLSearchParams(window.location.search).get("id");

  if (!customerCode) {
    document.querySelector(".content").textContent =
      "Customer ID is missing. Please return to the Customers page.";
    return;
  }

  function peso(amount) {
    return "₱" + Number(amount || 0).toLocaleString("en-PH", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  try {
    // Retrieve customer information from Flask API
    const response = await fetch(
      `/api/customers/${encodeURIComponent(customerCode)}`,
      {
        method: "GET",
        credentials: "same-origin"
      }
    );

    const customer = await response.json();

    if (!response.ok) {
      throw new Error(customer.message || "Unable to retrieve customer.");
    }

    // Customer information
    document.title = customer.name + " · AguaVita";

    $("crumbName").textContent = customer.name;
    $("initials").textContent = customer.name
      .split(" ")
      .map(word => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    $("cName").textContent = customer.name;
    $("cCode").textContent = customer.id;
    $("cAddr").textContent = customer.address;

    $("cPhone").textContent = customer.phone;
    $("cPhone").href =
      "tel:" + customer.phone.replace(/\s/g, "");

    $("newOrder").href =
      "new-order.html?customer=" +
      encodeURIComponent(customer.id);

    // Statistics
    $("kOrders").textContent = customer.orders ?? 0;
    $("kOrdersNote").textContent = "No orders recorded yet";

    $("kBalance").textContent = peso(customer.balance);
    $("kBalanceNote").textContent = "No outstanding balance";

    $("kContainers").textContent = customer.deposits ?? 0;
    $("kContainersNote").textContent = "No containers recorded yet";

    $("kLast").textContent = "—";
    $("kLastNote").textContent = "No orders yet";

    // Order history
    $("ordersBody").replaceChildren();

    const orderRow = document.createElement("tr");
    const orderCell = document.createElement("td");

    orderCell.colSpan = 6;
    orderCell.textContent = "No orders recorded yet.";
    orderCell.className = "empty";

    orderRow.appendChild(orderCell);
    $("ordersBody").appendChild(orderRow);

    // Payment history
    $("payBody").replaceChildren();
    $("payEmpty").hidden = false;

    // Container deposits
    $("depBody").replaceChildren();
    $("depEmpty").hidden = false;

  } catch (error) {
    console.error("CUSTOMER PROFILE ERROR:", error);

    $("cName").textContent = "Unable to load customer";
    $("crumbName").textContent = "Error";

    $("ordersBody").textContent = "";
    $("payBody").textContent = "";
    $("depBody").textContent = "";

    $("payEmpty").hidden = false;
    $("depEmpty").hidden = false;

    $("ordersBody").innerHTML =
      `<tr><td colspan="6" class="empty"></td></tr>`;

    $("ordersBody").querySelector("td").textContent =
      error.message || "Something went wrong. Please try again.";
  }
})();
