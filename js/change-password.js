const form = document.getElementById("pwForm");
const $ = id => document.getElementById(id);

// ---- show / hide toggles ----
document.querySelectorAll(".pw-field button").forEach(b => b.addEventListener("click", () => {
  const input = b.previousElementSibling, show = input.type === "password";
  input.type = show ? "text" : "password"; b.textContent = show ? "Hide" : "Show";
}));

// ---- live rules (the server checks the same rules again) ----
const rules = {
  len:   p => p.length >= 8,
  mix:   p => /[A-Za-z]/.test(p) && /\d/.test(p),
  diff:  (p, cur) => p.length > 0 && p !== cur,
  match: (p, cur, again) => p.length > 0 && p === again,
};
function check() {
  const cur = $("current").value, p = $("newpw").value, again = $("again").value;
  let all = true;
  document.querySelectorAll(".rules li").forEach(li => {
    const ok = rules[li.dataset.rule](p, cur, again);
    li.classList.toggle("ok", ok); all = all && ok;
  });
  return all && cur.length > 0;
}
["current", "newpw", "again"].forEach(id => $(id).addEventListener("input", check));

form.addEventListener("submit", async e => {
  e.preventDefault();
  const err = $("err"), btn = $("submit"); err.hidden = true;
  if (!check()) { err.textContent = "Please meet every rule below before saving."; err.hidden = false; return; }
  btn.disabled = true;
  try {
    const res = await fetch("/api/change-password", {
      method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current_password: $("current").value, new_password: $("newpw").value })
    });
    // No backend yet (a static server like Live Server answers 404/405/501): show the demo result.
    if ([404, 405, 501].includes(res.status)) { $("done").hidden = false; form.hidden = true; return; }
    if (res.status === 401) throw new Error("Your current password is incorrect.");
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || "Could not change the password.");
    const { role } = await res.json();
    location.href = role === "rider" ? "my-deliveries.html" : "dashboard.html";
  } catch (ex) {
    // Offline demo: no API yet, so just show where the user would go next.
    if (ex instanceof TypeError) { $("done").hidden = false; form.hidden = true; return; }
    err.textContent = ex.message; err.hidden = false;
  } finally { btn.disabled = false; }
});
