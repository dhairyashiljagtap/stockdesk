const $ = selector => document.querySelector(selector);
const money = value => value.toLocaleString("en-IN", {style:"currency", currency:"INR"});
let products = [], orders = [], token, showOrders = false;

async function api(path, data) {
  const options = {headers: {Accept:"application/json"}};
  if (data) {
    options.method = "POST";
    options.headers["Content-Type"] = "application/json";
    options.headers["X-CSRF-TOKEN"] = token;
    options.body = JSON.stringify(data);
  }
  const response = await fetch("/api/" + path, options);
  if (response.redirected || [401,403].includes(response.status)) {
    location.assign("/login");
    throw Error("Please sign in again.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) throw Error(result?.message || "Check your input and try again.");
  return result;
}

async function refresh() {
  try {
    token = (await api("csrf")).token;
    [products, orders] = await Promise.all([api("products"), api("orders")]);
    $("#notice").textContent = "";
    render();
  } catch (error) {
    $("#notice").textContent = "Could not refresh. " + error.message;
  }
}

function render() {
  const active = orders.filter(o => !o.cancelled);
  const total = active.reduce((sum,o) => sum + o.total, 0);
  const metrics = [
    ["Products", products.length],
    ["Low or out of stock", products.filter(p => p.stock <= p.threshold).length],
    ["Active orders", active.length],
    ["Order value", money(total)]
  ];
  $("#metrics").innerHTML = metrics.map(([label,value]) =>
    "<article>" + label + "<b>" + value + "</b></article>").join("");
  $("#sell").disabled = !products.some(p => p.stock > 0);
  const headers = showOrders ? ["Order","Customer","Product","Qty","Total","Status","Action"]
                             : ["Product","SKU","Unit price","Stock","Status","Action"];
  $("thead").innerHTML = "<tr>" + headers.map(h => "<th>" + h + "</th>").join("") + "</tr>";
  const body = $("tbody");
  body.replaceChildren();
  const query = $("#search").value.trim().toLowerCase();
  for (const item of showOrders ? orders : products) {
    const values = showOrders
      ? ["#" + item.id, item.customer, item.item, item.quantity, money(item.total)]
      : [item.name, item.sku, money(item.price), item.stock];
    if (!values.join(" ").toLowerCase().includes(query)) continue;
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value;
    const badge = document.createElement("span");
    badge.textContent = showOrders ? (item.cancelled ? "Cancelled" : "Active")
      : (!item.stock ? "Out of stock" : item.stock <= item.threshold ? "Low stock" : "In stock");
    if (showOrders ? item.cancelled : item.stock <= item.threshold) badge.className = "warn";
    row.insertCell().append(badge);
    const action = row.insertCell();
    if (showOrders && item.cancelled) continue;
    const button = document.createElement("button");
    button.textContent = showOrders ? "Cancel" : "Restock";
    button.onclick = () => showOrders
      ? modal("Cancel order #" + item.id + "?", "orders/" + item.id + "/cancel",
          "This will return " + item.quantity + " units to stock.", "Confirm cancellation")
      : modal("Restock " + item.sku, "products/" + item.id + "/restock", quantity);
    action.append(button);
  }
  if (!body.rows.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = headers.length;
    cell.textContent = query ? "No matches found." : showOrders ? "No orders yet." : "Add your first product.";
  }
}

function switchTab(isOrders) {
  showOrders = isOrders;
  $("#search").value = "";
  $("#search").placeholder = isOrders ? "Search orders" : "Search inventory";
  $("#inventory").classList.toggle("active", !isOrders);
  $("#orders").classList.toggle("active", isOrders);
  render();
}
$("#inventory").onclick = () => switchTab(false);
$("#orders").onclick = () => switchTab(true);
$("#search").oninput = render;
$("#close").onclick = () => $("dialog").close();

function modal(title, path, fields, button = "Save") {
  $("#title").textContent = title;
  $("#fields").innerHTML = fields;
  $("#save").textContent = button;
  $("form p").textContent = "";
  $("form").onsubmit = async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.target));
    for (const key of ["quantity","price","productId","stock","threshold"]) {
      if (key in data) data[key] = Number(data[key]);
    }
    $("#save").disabled = true;
    $("#close").disabled = true;
    try {
      await api(path, data);
      $("dialog").close();
      switchTab(path.startsWith("orders"));
      await refresh();
    } catch (error) {
      $("form p").textContent = error.message;
    } finally {
      $("#save").disabled = false;
      $("#close").disabled = false;
    }
  };
  $("dialog").showModal();
}
const quantity = '<label>Quantity<input name="quantity" type="number" min="1" max="1000000" required></label>';
$("#add").onclick = () => modal("Add product", "products", [
  '<label>Product name<input name="name" maxlength="80" required></label>',
  '<label>SKU<input name="sku" pattern="[A-Za-z0-9_\\-]{1,24}" placeholder="KB-02" required></label>',
  '<label>Price (₹)<input name="price" type="number" min="0.01" step="0.01" required></label>',
  '<label>Initial stock<input name="stock" type="number" min="0" max="1000000" required></label>',
  '<label>Low stock threshold<input name="threshold" type="number" min="0" max="1000000" value="5" required></label>'
].join(""));
$("#sell").onclick = () => {
  modal("New order", "orders",
    '<label>Customer<input name="customer" maxlength="80" required></label>' +
    '<label>Product<select name="productId" required></select></label>' + quantity, "Place order");
  for (const p of products.filter(p => p.stock > 0)) {
    $("select").add(new Option(p.name + " • " + p.sku + " (" + p.stock + " left)", p.id));
  }
};
refresh();
