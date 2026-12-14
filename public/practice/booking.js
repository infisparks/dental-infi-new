const paymentGroups = {
  "In person": ["Cash", "Cheque"],
  "UPI & wallets": [
    "UPI",
    "Google Pay",
    "PhonePe",
    "Paytm",
    "BHIM",
    "Mobile wallet",
  ],
  Cards: ["Credit card", "Debit card", "Prepaid card"],
  "Bank & online": [
    "Net banking",
    "Bank transfer",
    "IMPS",
    "NEFT",
    "RTGS",
    "Payment link",
    "Online payment",
    "Other",
  ],
};
const methodOptions = (m) =>
  Object.entries(paymentGroups)
    .map(
      ([group, items]) =>
        '<optgroup label="' + group + '">' + options(items, m) + "</optgroup>",
    )
    .join("");
const paise = (v) => Math.round(Number(v || 0) * 100),
  inr = (v) => money(v / 100),
  normalizeSearch = (s) =>
    String(s)
      .toLowerCase()
      .replace(/[\s().+#-]/g, ""),
  serviceKey = (s) => s.trim().toLowerCase().replace(/\s+/g, " ");
let bookingState;
function appointmentAmount(a) {
  if (a.fee == null) return "<small>Not billed</small>";
  const due =
    paise(a.fee) - a.payments.reduce((s, r) => s + paise(r.amount), 0);
  return (
    (due ? pill("Due " + inr(due)) : pill("Paid")) +
    "<br><small>" +
    money(a.fee) +
    "</small>"
  );
}
function bookingCombo(kind, title, hint) {
  return `<div class="bkCombo" id="${kind}Box"><label for="${kind}Search">${title}</label>
 <div class="bkInput">${I("Search", 17)}<input type=text id="${kind}Search" role=combobox aria-label="${title}" aria-expanded=false aria-controls="${kind}Choices" autocomplete=off placeholder="${hint}" maxlength=110><button type=button aria-label="Show ${title.toLowerCase()} options" onclick="showOptions('${kind}')">${I("ChevronDown", 16)}</button></div>
 <div role=listbox id="${kind}Choices" class="bkList" hidden></div><div class=bkSelection hidden></div></div>`;
}
function showOptions(kind) {
  let el = $("#" + kind + "Search");
  el.focus();
  el.dispatchEvent(new Event("input"));
}
function initCombo(kind, onChoose, onNew) {
  const field = $("#" + kind + "Search"),
    popup = $("#" + kind + "Choices"),
    panel = $("#" + kind + "Box"),
    selected = panel.querySelector(".bkSelection"),
    wrap = panel.querySelector(".bkInput"),
    isPerson = kind == "person";
  let rows = [],
    cursor = -1;
  function hide() {
    popup.hidden = true;
    field.setAttribute("aria-expanded", "false");
    field.removeAttribute("aria-activedescendant");
    cursor = -1;
  }
  function show() {
    let q = normalizeSearch(field.value);
    rows = (isPerson ? people : fees)
      .map((_, i) => i)
      .filter((i) =>
        isPerson
          ? [people[i].name, people[i].phone, 1001 + i, "ID" + (1001 + i)].some(
              (s) => normalizeSearch(s).includes(q),
            )
          : normalizeSearch(fees[i][0]).includes(q),
      );
    if (isPerson && q)
      rows.sort(
        (a, b) => Number(String(b + 1001) == q) - Number(String(a + 1001) == q),
      );
    const create =
      onNew &&
      (!q ||
        !rows.length ||
        (!isPerson &&
          !rows.some(
            (i) => serviceKey(fees[i][0]) == serviceKey(field.value),
          )));
    if (create) rows.push(-1);
    popup.innerHTML =
      rows
        .map(
          (i, j) =>
            `<div id="${kind}Opt${j}" role=option data-index="${j}" aria-selected=false>` +
            (i == -1
              ? row(
                  I("Plus", 17) +
                    "<b>" +
                    (isPerson ? "Register new patient" : "Create service") +
                    (q ? " · " + esc(field.value.trim()) : "") +
                    "</b>",
                )
              : isPerson
                ? person(i, "ID " + (1001 + i) + "  ·  " + people[i].phone)
                : spread(
                    "<b>" + esc(fees[i][0]) + "</b>",
                    "<span>" + money(fees[i][1]) + "</span>",
                  )) +
            "</div>",
        )
        .join("") || "<div class=bkNone>No matches</div>";
    popup.hidden = false;
    popup.scrollTop = 0;
    field.setAttribute("aria-expanded", "true");
    cursor = -1;
  }
  function chooseItem(i) {
    hide();
    if (i === -1) return onNew(field.value.trim());
    onChoose(i);
  }
  field.onfocus = show;
  field.onclick = show;
  field.oninput = show;
  field.onblur = () =>
    setTimeout(() => {
      if (!panel.contains(document.activeElement)) hide();
    }, 80);
  popup.onmousedown = (e) => e.preventDefault();
  popup.onclick = (e) => {
    let el = e.target.closest("[data-index]");
    if (el) chooseItem(rows[+el.dataset.index]);
  };
  field.onkeydown = (e) => {
    if (e.key == "Escape" && !popup.hidden) {
      e.preventDefault();
      e.stopPropagation();
      hide();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) return;
    e.preventDefault();
    if (popup.hidden) show();
    if (!rows.length) return;
    if (e.key == "Enter") {
      chooseItem(rows[cursor < 0 ? 0 : cursor]);
      return;
    }
    cursor =
      cursor < 0
        ? e.key == "ArrowDown"
          ? 0
          : rows.length - 1
        : (cursor + (e.key == "ArrowDown" ? 1 : -1) + rows.length) %
          rows.length;
    Array.from(popup.children).forEach((el, i) =>
      el.setAttribute("aria-selected", i === cursor),
    );
    let el = popup.children[cursor];
    field.setAttribute("aria-activedescendant", el.id);
    el.scrollIntoView({ block: "nearest" });
  };
  return {
    set(content, locked = false) {
      hide();
      wrap.hidden = true;
      selected.hidden = false;
      selected.innerHTML =
        content +
        (locked ? "" : "<button type=button class=link>Change</button>");
      if (!locked)
        selected.querySelector("button").onclick = () => {
          onChoose(null);
          this.clear();
        };
    },
    clear() {
      selected.hidden = true;
      wrap.hidden = false;
      field.value = "";
      field.focus();
    },
    close: hide,
  };
}
function patientSection() {
  return (
    '<div class="bkHead">' +
    row(I("CircleUserRound") + "<h3>Patient</h3>") +
    "<div id=bkPatientActions></div></div>" +
    bookingCombo(
      "person",
      "Find patient",
      "Type a name, phone number or patient ID",
    ) +
    "<div id=bkRegister hidden></div>"
  );
}
function initPatient(i, locked = false, canAdd = true) {
  const state = bookingState;
  function select(id) {
    state.patient = id;
    state.register = null;
    $("#bkRegister").hidden = true;
    $("#bkRegister").innerHTML = "";
    $("#personBox").hidden = false;
    $("#bkPatientActions").innerHTML =
      id == null
        ? canAdd
          ? link("+ New patient", "bookingState.registerPatient('')")
          : ""
        : link("View record", "pick(" + id + ")");
    if (id !== null)
      state.pc.set(
        person(id, "ID " + (1001 + id) + "  ·  " + people[id].phone),
        locked,
      );
    if (state.collect) refreshBalance();
  }
  state.registerPatient = (query) => {
    state.patient = null;
    state.register = true;
    state.pc.close();
    $("#personBox").hidden = true;
    $("#bkRegister").hidden = false;
    let digits = /^[+\d\s()-]+$/.test(query);
    $("#bkPatientActions").innerHTML = link(
      "Search existing",
      "bookingState.exitNew()",
    );
    $("#bkRegister").innerHTML =
      '<div class=bkPair><label>Full name<input id=regName required maxlength=90 value="' +
      esc(digits ? "" : query) +
      '" placeholder="Patient name"></label><label>Mobile number<input type=tel required id=regPhone maxlength=20 value="' +
      esc(digits ? query : "") +
      '" placeholder="10-digit number"></label></div><label>Date of birth (optional)<input type=date max="' +
      today +
      '" id=regBirth></label>';
    $("#regName").focus();
  };
  state.exitNew = () => {
    select(null);
    state.pc.clear();
  };
  state.pc = initCombo("person", select, canAdd ? state.registerPatient : null);
  select(i);
}
function initService(a, follow, online) {
  const state = bookingState;
  function select(i) {
    state.pendingService = null;
    state.service = i === null ? "" : fees[i][0];
    $("#serviceBox").hidden = false;
    $("#createService").hidden = true;
    $("#createService").innerHTML = "";
    $("#bkServiceActions").innerHTML = online
      ? ""
      : link("+ New service", "bookingState.createService('')");
    if (i !== null)
      state.sc.set(
        row(
          '<span class="tile purple">' +
            I("Stethoscope") +
            "</span><b>" +
            esc(state.service) +
            "</b>",
        ),
      );
    if (!online) {
      $("#bkTotal").value = i === null ? "" : fees[i][1];
      updateSplit();
    }
  }
  state.createService = (query) => {
    state.sc.close();
    state.service = "";
    $("#serviceBox").hidden = true;
    $("#createService").hidden = false;
    $("#bkServiceActions").innerHTML = link(
      "Choose existing",
      "bookingState.exitService()",
    );
    $("#createService").innerHTML =
      '<div class=bkPair><label>Service name<input id=bkNewService value="' +
      esc(query) +
      '" maxlength=80 placeholder="New service"></label><label>Default fee (₹)<input type=number step=.01 min=0 id=bkNewFee placeholder="0.00"></label></div><small>Saved in the fee schedule with this appointment.</small>' +
      B("Use this service", "bookingState.useService()", "btn", "Check");
    $("#bkNewService").focus();
  };
  state.exitService = () => {
    select(null);
    state.sc.clear();
  };
  state.useService = () => {
    let n = $("#bkNewService").value.trim(),
      v = $("#bkNewFee");
    if (!n) return failBooking("Enter a service name.", "#bkNewService");
    if (!v.value || !v.checkValidity())
      return failBooking("Enter a valid service fee.", "#bkNewFee");
    let i = fees.findIndex(([s]) => serviceKey(s) === serviceKey(n));
    if (i !== -1) {
      select(i);
      $("#bkTotal").value = v.value;
      updateSplit();
      return true;
    }
    state.pendingService = [n, +v.value];
    state.service = n;
    $("#createService").hidden = true;
    $("#createService").innerHTML = "";
    $("#serviceBox").hidden = false;
    $("#bkServiceActions").innerHTML = "";
    state.sc.set(
      row(
        '<span class="tile purple">' +
          I("Stethoscope") +
          "</span><b>" +
          esc(n) +
          '</b><span class="count">New</span>',
      ),
    );
    $("#bkTotal").value = v.value;
    $("#bkError").textContent = "";
    updateSplit();
    return true;
  };
  state.sc = initCombo("service", select, online ? null : state.createService);
  let initial = a?.service || (follow ? "Follow-up" : "");
  select(initial ? fees.findIndex(([n]) => n === initial) : null);
  if (!online && a) {
    $("#bkTotal").value = a.fee ?? "";
    updateSplit();
  }
}
function splitSection(collect = false) {
  return `<section class="bkSection bkPayments"><div class=bkHead>${row(I("Wallet") + "<h3>Payment</h3>")}${collect ? "" : B("Pay later", "clearSplit()", "link")}</div>
 ${collect ? '<div class=bkPair><label>Payment date<input type=date id=bkPayDate required max="' + today + '" value="' + today + '"></label><label>Dentist<select id=bkDoctor>' + options(docs, billDoc) + "</select></label></div><div id=bkBalance></div>" : ""}
 <div id=bkRows></div>
 <div class=bkMore>${B("Add more payment", "addSplit()", "link", "Plus")}${B("Pay in full", "fillRemaining()", "link")}</div>
 <div class=bkTotals aria-live=polite></div><small>${collect ? "Each method is recorded separately." : "Leave payment blank to pay later. A partial payment keeps the balance due."}</small></section>`;
}
function splitRows() {
  return [...D.querySelectorAll(".bkPayRow")].map((row) => ({
    method: row.querySelector("select").value,
    amount: row.querySelector("input").value,
  }));
}
function splitNumbers() {
  let total = bookingState.collect
      ? bookingState.balance
      : paise($("#bkTotal").value),
    paid = splitRows().reduce((s, x) => s + paise(x.amount), 0);
  return { total, paid, left: total - paid };
}
function updateSplit() {
  const { total, paid, left } = splitNumbers();
  $(".bkTotals").innerHTML = [
    ["Total", total],
    ["Paid", paid],
    [left < 0 ? "Overpaid" : "Balance due", Math.abs(left)],
  ]
    .map(
      ([k, v], i) =>
        "<div><small>" +
        k +
        '</small><b class="' +
        (i == 1 ? "bkGreen" : i == 2 && left ? "bkAmber" : "") +
        '">' +
        inr(v) +
        "</b></div>",
    )
    .join("");
  D.querySelectorAll(".bkPayRow").forEach((el, i) => {
    el.querySelector("select").setAttribute(
      "aria-label",
      "Payment method " + (i + 1),
    );
    el.querySelector("input").setAttribute(
      "aria-label",
      "Payment amount " + (i + 1),
    );
  });
}
function addSplit(method, amount) {
  let rows = splitRows();
  if (method == null) {
    method = rows.some((x) => x.method == "Cash") ? "UPI" : "Cash";
    amount = Math.max(0, splitNumbers().left) / 100 || "";
  }
  $("#bkRows").insertAdjacentHTML(
    "beforeend",
    "<div class=bkPayRow><label>Method<select>" +
      methodOptions(method) +
      '</select></label><label>Amount (₹)<input type=number inputmode=decimal min=0 step=.01 placeholder="0.00" value="' +
      esc(amount || "") +
      '" oninput="updateSplit()"></label><button type=button aria-label="Remove payment" onclick="this.parentElement.remove();updateSplit()">' +
      I("Trash2", 17) +
      "</button></div>",
  );
  updateSplit();
}
function clearSplit() {
  $("#bkRows").innerHTML = "";
  addSplit("Cash", "");
}
function fillRemaining() {
  if (!splitRows().length) addSplit("Cash", "");
  let els = [...D.querySelectorAll(".bkPayRow input")],
    last = els.at(-1);
  last.value = Math.max(0, splitNumbers().left + paise(last.value)) / 100;
  updateSplit();
}
function failBooking(message, field) {
  $("#bkError").textContent = message;
  if (field) $(field)?.focus();
  return false;
}
function bkFooter(title) {
  return (
    "<div class=bkFooter><div role=alert id=bkError></div><div class=spread><small>Demo only · No real payments</small>" +
    tools(
      B("Cancel", "D.close()", "btn") +
        "<button class=primary type=submit>" +
        I("Check", 17) +
        title +
        "</button>",
    ) +
    "</div></div>"
  );
}
function bkAddServiceRow(name = "", fee = "") {
  const container = $("#bkServiceRows");
  if (!container) return;
  container.insertAdjacentHTML(
    "beforeend",
    '<div class="regServiceRow" style="grid-template-columns:minmax(0,1fr) 120px 38px">' +
      '<label class=regSvcCombo>Service <span class=regRequired>*</span><input class=regSvcName autocomplete=off placeholder="Select or type service" value="' +
      esc(name) +
      '" onfocus="regShowSvcMenu(this)" oninput="bkServiceChanged(this)" onblur="regHideSvcMenu(this)"><div class=regSvcDropdown hidden></div></label>' +
      '<label>Fee (₹)<input class=regSvcFee type=number min=0 step=.01 inputmode=decimal placeholder="0.00" value="' +
      esc(fee) +
      '" oninput="bkSyncServiceTotal()"></label>' +
      '<button type=button class=regIconDel aria-label="Remove service" onclick="bkRemoveServiceRow(this)">' +
      I("X", 16) +
      "</button></div>",
  );
  bkSyncServiceTotal();
}
function bkRemoveServiceRow(btn) {
  const rows = D.querySelectorAll("#bkServiceRows .regServiceRow");
  if (rows.length <= 1) {
    const r = btn.closest(".regServiceRow");
    r.querySelector(".regSvcName").value = "";
    r.querySelector(".regSvcFee").value = "";
  } else {
    btn.closest(".regServiceRow").remove();
  }
  bkSyncServiceTotal();
}
function bkServiceChanged(inputEl) {
  const val = serviceKey(inputEl.value);
  const match = fees.find(([n]) => serviceKey(n) === val);
  if (match) {
    inputEl.closest(".regServiceRow").querySelector(".regSvcFee").value = match[1];
  }
  regShowSvcMenu(inputEl);
  bkSyncServiceTotal();
}
function bkSyncServiceTotal() {
  const totalEl = $("#bkTotal");
  if (!totalEl) return;
  const sum = [...D.querySelectorAll("#bkServiceRows .regSvcFee")].reduce(
    (s, el) => s + paise(el.value),
    0,
  );
  totalEl.value = sum ? (sum / 100).toFixed(2).replace(/\.00$/, "") : "";
  if (typeof updateSplit === "function") updateSplit();
}
function book(
  id,
  t = "17:00",
  doc = docs[0],
  online = false,
  follow = null,
  selected = null,
) {
  const a = appts.find((x) => x.id === id);
  let state = (bookingState = {
    a,
    online,
    follow,
    patient: null,
    service: "",
    balance: 0,
  });
  const dr = a?.doc || doc,
    dateValue =
      a?.date || (follow ? (follow.date < today ? today : follow.date) : when);
  let who =
    a?.p ?? follow?.p ?? selected ?? ([6, 17, 26].includes(page) ? p : null);
  const visit = `<section class=bkSection><div class=bkHead>${row(I("CalendarDays") + "<h3>Visit details</h3>")}</div><div class=bkPair>
 <label>Date<input id=bkDay type=date required value="${dateValue}"></label>
 <label>Time<input id=bkTime type=time required value="${a?.t || t}"></label>
 <label>Dentist<select id=bkDoctor onchange="$('#bkChair').value=this.selectedIndex+1">${options(docs, dr)}</select></label>
 <label>Chair<select id=bkChair>${options([1, 2, 3], a?.room || docs.indexOf(dr) + 1)}</select></label>
 ${online ? "" : "<label class=bkFull>Status<select id=bkStatus>" + options(["Scheduled", "Confirmed", "Checked in", "Waiting", "In chair", "Completed", "On hold", "Cancelled"], a?.status) + "</select></label>"}</div></section>`;
  modal(
    a
      ? "Appointment details"
      : online
        ? "Request appointment"
        : "New appointment",
    "<form id=bkForm><section class=bkSection>" +
      patientSection() +
      "</section><section class=bkSection><div class=bkHead>" +
      row(I("Stethoscope") + "<h3>Services</h3>") +
      B("+ Add Service", "bkAddServiceRow()", "link") +
      "</div>" +
      '<div id=bkServiceRows class=stack style="gap:10px"></div>' +
      (online
        ? ""
        : '<label style="margin-top:4px">Total Service Fee (₹)<input id=bkTotal type=number min=0 step=.01 inputmode=decimal placeholder="0.00" oninput="updateSplit()"></label>') +
      "</section>" +
      visit +
      (online ? "" : splitSection()) +
      bkFooter(
        online ? "Request booking" : a ? "Save changes" : "Book appointment",
      ) +
      "</form>",
  );
  D.className = "bookingDrawer";
  initPatient(
    who,
    !!follow || !!a?.payments?.length,
    !follow && !a?.payments?.length,
  );
  if (a?.services?.length) {
    a.services.forEach((s) => bkAddServiceRow(s.name, s.fee));
    if (!online && a.fee != null) {
      $("#bkTotal").value = a.fee;
    }
  } else {
    const initName = a?.service || (follow ? "Follow-up" : services[0] || "Consultation");
    const feeMatch = fees.find(([n]) => serviceKey(n) === serviceKey(initName));
    const initFee = a?.fee != null ? a.fee : feeMatch ? feeMatch[1] : "";
    bkAddServiceRow(initName, initFee);
  }
  if (!online) {
    if (a?.payments?.length)
      a.payments.forEach((r) => addSplit(r.method, r.amount));
    else addSplit("Cash", "");
    updateSplit();
  }
  $("#bkForm").onsubmit = (e) => {
    e.preventDefault();
    finishBooking();
  };
}
function finishBooking() {
  const state = bookingState,
    { a, online, follow } = state;
  let pid = state.patient,
    register = null;
  if (state.register) {
    let name = $("#regName").value.trim(),
      phone = $("#regPhone").value.trim(),
      digits = phone.replace(/\D/g, "");
    if (!name || digits.length < 10 || digits.length > 15)
      return failBooking(
        "Enter the patient’s name and a valid phone number.",
        "#regPhone",
      );
    register = {
      name,
      phone,
      birth: $("#regBirth").value,
      alert: "None recorded",
      balance: 0,
      pref: "SMS",
    };
    pid = people.length;
  }
  if (pid == null)
    return failBooking(
      "Select a patient from the search results.",
      "#personSearch",
    );
  const svcRows = [...D.querySelectorAll("#bkServiceRows .regServiceRow")].map(
    (rowEl) => ({
      name: rowEl.querySelector(".regSvcName").value.trim(),
      fee: Number(rowEl.querySelector(".regSvcFee").value || 0),
    }),
  );
  if (!svcRows.length || svcRows.some((s) => !s.name))
    return failBooking(
      "Enter a service name for every service row.",
      "#bkServiceRows .regSvcName",
    );
  state.service = svcRows.map((s) => s.name).join(", ");
  svcRows.forEach((s) => {
    if (!fees.some(([n]) => serviceKey(n) === serviceKey(s.name))) {
      fees.push([s.name, s.fee]);
      services.push(s.name);
    }
  });
  const date = $("#bkDay").value,
    t = $("#bkTime").value,
    doc = $("#bkDoctor").value,
    room = +$("#bkChair").value,
    status = online ? "Requested" : $("#bkStatus").value;
  if (
    !online &&
    status != "Cancelled" &&
    appts.some(
      (x) =>
        x !== a &&
        x.date == date &&
        x.t == t &&
        (x.doc == doc || x.room == room) &&
        x.branch == branch &&
        x.status != "Cancelled",
    )
  )
    return failBooking(
      "This dentist or chair is busy. Choose another time.",
      "#bkTime",
    );
  const obj = {
    p: pid,
    service: state.service,
    services: svcRows,
    date,
    t,
    doc,
    room,
    status,
    branch,
  };
  if (!online) {
    let { total, paid, left } = splitNumbers();
    if (left < 0)
      return failBooking(
        "Payment exceeds the service fee by " +
          inr(-left) +
          ". Check the amounts.",
      );
    if (status === "Cancelled" && paid)
      return failBooking(
        "Remove the payments before cancelling this demo appointment.",
      );
    obj.fee =
      status === "Cancelled" || !$("#bkTotal").value ? null : total / 100;
    obj.payments = splitRows()
      .filter((r) => paise(r.amount) > 0)
      .map((r) => ({ ...r, amount: +r.amount }));
    obj.id = a?.id ?? appts.length + 100;
  }
  if (register) people.push(register);
  if (state.pendingService) {
    fees.push(state.pendingService);
    services.push(state.service);
  }
  if (online) {
    requests.push(obj);
    tab = 0;
  } else {
    transactions = transactions.filter((x) => x.appointmentId !== obj.id);
    const common = { p: pid, branch, doc, date: today, appointmentId: obj.id };
    if (obj.fee > 0)
      transactions.unshift(
        { ...common, type: "Charge", method: state.service, value: obj.fee },
        ...obj.payments.map((r) => ({
          ...common,
          type: "Payment",
          method: r.method,
          value: -r.amount,
        })),
      );
    if (a) Object.assign(a, obj);
    else appts.push(obj);
    if (follow) {
      follow.status = "Booked";
      follow.date = date;
      follow.doc = doc;
      let r = rxList.find((y) => y.id === follow.rx);
      if (r) r.follow = date;
    }
    wait = wait.filter((j) => j !== pid);
    when = date;
    provider = "All providers";
  }
  p = pid;
  D.close();
  render();
  toast(
    online
      ? "Booking requested"
      : (a ? "Appointment updated" : "Appointment booked") +
          (obj.fee != null
            ? " · " +
              money(obj.payments.reduce((s, r) => s + r.amount, 0)) +
              " paid"
            : ""),
  );
}
function refreshBalance() {
  let id = bookingState.patient;
  bookingState.balance = id == null ? 0 : paise(people[id].balance);
  $("#bkBalance").textContent =
    id == null
      ? "Choose a patient to see the balance."
      : "Outstanding balance · " + inr(bookingState.balance);
  clearSplit();
}
function collectSplit() {
  bookingState = { collect: true, patient: null, balance: 0 };
  modal(
    "Collect payment",
    "<form id=bkForm><section class=bkSection>" +
      patientSection() +
      "</section>" +
      splitSection(true) +
      bkFooter("Record payment") +
      "</form>",
  );
  D.className = "bookingDrawer";
  initPatient(p, false, false);
  $("#bkPayDate").max = today;
  $("#bkForm").onsubmit = (e) => {
    e.preventDefault();
    let pid = bookingState.patient,
      date = $("#bkPayDate").value,
      doc = $("#bkDoctor").value;
    if (pid == null)
      return failBooking("Choose a patient first.", "#personSearch");
    let { paid, left } = splitNumbers();
    if (paid <= 0) return failBooking("Enter an amount to collect.");
    if (
      left < 0 ||
      paid > paise(totals(movements("", date, pid, "All providers")).net)
    )
      return failBooking("Payment exceeds the balance on this date.");
    transactions.unshift(
      ...splitRows()
        .filter((x) => +x.amount > 0)
        .map((r) => ({
          p: pid,
          branch,
          date,
          doc,
          type: "Payment",
          method: r.method,
          value: -r.amount,
        })),
    );
    p = pid;
    start = date < start ? date : start;
    end = date > end ? date : end;
    billDoc = "All providers";
    D.close();
    render();
    toast("Recorded " + inr(paid));
  };
}

const regTitles = [
  "Mr",
  "Mrs",
  "Ms",
  "Miss",
  "Master",
  "Baby",
  "Dr",
  "Prof",
  "Mx",
  "Rev",
  "Other",
];
const regPhoneCodes = ["+91", "+1", "+44", "+971", "+61", "+65"];
const regVisitCategories = [
  "First consultation",
  "Follow-up",
  "Routine checkup",
  "Procedure / Treatment",
  "Emergency",
];
const regServiceTypes = [
  "Service",
  "Consultation",
  "Procedure",
  "Medication",
  "Lab",
];
let regState = {};

function regSplitPhone(raw = "") {
  const s = String(raw || "").trim();
  const code = regPhoneCodes.find((c) => s.startsWith(c)) || "+91";
  const number = s.startsWith(code) ? s.slice(code.length).trim() : s;
  return { code, number };
}

function regDobToAge(dobStr) {
  if (!dobStr) return { age: "", unit: "Year" };
  const dob = new Date(dobStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  if (isNaN(dob.getTime()) || dob > now) return { age: "", unit: "Year" };
  let years = now.getFullYear() - dob.getFullYear();
  let months = now.getMonth() - dob.getMonth();
  let days = now.getDate() - dob.getDate();
  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
    days += prevMonth.getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years >= 1) return { age: years, unit: "Year" };
  if (months >= 1) return { age: months, unit: "Month" };
  return { age: Math.max(0, days), unit: "Day" };
}

function regAgeToDob(ageVal, unit) {
  const n = parseInt(ageVal, 10);
  if (isNaN(n) || n < 0) return "";
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  if (unit === "Year") d.setFullYear(d.getFullYear() - n);
  else if (unit === "Month") d.setMonth(d.getMonth() - n);
  else d.setDate(d.getDate() - n);
  return iso(d);
}

function regSyncAgeFromDob() {
  const dob = $("#regBirth")?.value;
  if (!dob) return;
  const { age, unit } = regDobToAge(dob);
  if (age !== "") {
    $("#regAge").value = age;
    $("#regAgeUnit").value = unit;
  }
}

function regSyncDobFromAge() {
  const age = $("#regAge")?.value;
  const unit = $("#regAgeUnit")?.value || "Year";
  if (age === "" || age == null) return;
  const computed = regAgeToDob(age, unit);
  if (computed) $("#regBirth").value = computed;
}

function regTitleChanged(title) {
  if (regState.genderManual) return;
  const g = $("#regGender");
  if (!g) return;
  if (title === "Mr" || title === "Master") g.value = "Male";
  else if (title === "Mrs" || title === "Ms" || title === "Miss")
    g.value = "Female";
}

function regRenderSearch(query = "") {
  const box = $("#regSearchResults");
  if (!box) return;
  const q = normalizeSearch(query);
  if (!q) {
    box.innerHTML = "";
    return;
  }
  const matches = people
    .map((pt, i) => ({ pt, i }))
    .filter(({ pt, i }) =>
      [pt.name, pt.phone, 1001 + i, "ID" + (1001 + i)].some((v) =>
        normalizeSearch(v).includes(q),
      ),
    )
    .slice(0, 6);
  box.innerHTML =
    matches
      .map(({ pt, i }) => {
        const meta = [
          pt.gender || "",
          pt.age ? pt.age + (pt.ageUnit ? pt.ageUnit[0].toLowerCase() : "y") : pt.birth ? regDobToAge(pt.birth).age + "y" : "",
        ]
          .filter(Boolean)
          .join(", ");
        return (
          '<button type=button class=regSearchItem onclick="regSelectExisting(' +
          i +
          ')">' +
          person(
            i,
            (meta ? meta + " · " : "") +
              "ID #" +
              (1001 + i) +
              " · " +
              pt.phone,
          ) +
          '<span class=link style="font-size:12px">Select →</span></button>'
        );
      })
      .join("") +
    '<button type=button class=regAddPatientBtn onclick="regStartNew(\'' +
    esc(query.trim()).replace(/'/g, "\\'") +
    '\')">+ Add New Patient "' +
    esc(query.trim()) +
    '"</button>';
}

function regPopulatePatientFields(pt = {}) {
  const { code, number } = regSplitPhone(pt.phone);
  $("#regTitle").value = pt.title || "Mr";
  $("#regName").value = pt.name || "";
  $("#regPhoneCode").value = code;
  $("#regPhone").value = number;
  $("#regGender").value = pt.gender || "Male";
  $("#regBirth").value = pt.birth || "";
  if (pt.age != null && pt.age !== "") {
    $("#regAge").value = pt.age;
    $("#regAgeUnit").value = pt.ageUnit || "Year";
  } else if (pt.birth) {
    regSyncAgeFromDob();
  } else {
    $("#regAge").value = "";
    $("#regAgeUnit").value = "Year";
  }
  $("#regAddress").value = pt.address || "";
  $("#regCountry").value = pt.country || "India";
  $("#regState").value = pt.state || "";
  $("#regAlert").value =
    pt.alert && pt.alert !== "None recorded" ? pt.alert : "";
}

function regSelectExisting(id) {
  regState.existingId = id;
  regState.genderManual = true;
  const pt = people[id];
  regPopulatePatientFields(pt);
  $("#regSearchResults").innerHTML = "";
  $("#regPatientSearch").value = "";
  $("#regSelectedBanner").hidden = false;
  $("#regSelectedBanner").innerHTML =
    spread(
      "<b>Existing patient selected:</b> " +
        esc(pt.name) +
        " (#" +
        (1001 + id) +
        ")",
      link("Clear / New patient", "regClearExisting()"),
    );
}

function regClearExisting() {
  regState.existingId = null;
  regState.genderManual = false;
  $("#regSelectedBanner").hidden = true;
  $("#regSelectedBanner").innerHTML = "";
  regPopulatePatientFields({});
}

function regStartNew(query = "") {
  regClearExisting();
  $("#regSearchResults").innerHTML = "";
  $("#regPatientSearch").value = "";
  const isDigits = /^[+\d\s()-]+$/.test(query);
  if (isDigits) {
    const { code, number } = regSplitPhone(query);
    $("#regPhoneCode").value = code;
    $("#regPhone").value = number;
    $("#regName").focus();
  } else {
    $("#regName").value = query;
    $("#regPhone").focus();
  }
}

function regAddServiceRow(name = "", type = "Service", fee = "") {
  const container = $("#regServiceRows");
  if (!container) return;
  container.insertAdjacentHTML(
    "beforeend",
    '<div class=regServiceRow>' +
      '<label class=regSvcCombo>Service Name <span class=regRequired>*</span><input class=regSvcName autocomplete=off placeholder="Select or type service" value="' +
      esc(name) +
      '" onfocus="regShowSvcMenu(this)" oninput="regServiceChanged(this)" onblur="regHideSvcMenu(this)"><div class=regSvcDropdown hidden></div></label>' +
      "<label>Type<select class=regSvcType>" +
      options(regServiceTypes, type) +
      "</select></label>" +
      '<label>Fee (₹) <span class=regRequired>*</span><input class=regSvcFee type=number min=0 step=.01 inputmode=decimal placeholder="0.00" value="' +
      esc(fee) +
      '" oninput="regUpdateTotals()"></label>' +
      '<button type=button class=regIconDel aria-label="Remove service" onclick="regRemoveServiceRow(this)">' +
      I("X", 16) +
      "</button></div>",
  );
  regUpdateTotals();
}

function regRemoveServiceRow(btn) {
  const rows = D.querySelectorAll(".regServiceRow");
  if (rows.length <= 1) {
    const rowEl = btn.closest(".regServiceRow");
    rowEl.querySelector(".regSvcName").value = "";
    rowEl.querySelector(".regSvcFee").value = "";
  } else {
    btn.closest(".regServiceRow").remove();
  }
  regUpdateTotals();
}

function regShowSvcMenu(inputEl) {
  const menu = inputEl.closest(".regSvcCombo")?.querySelector(".regSvcDropdown");
  if (!menu) return;
  const raw = inputEl.value.trim();
  const q = normalizeSearch(raw);
  const matches = fees
    .map(([name, fee], idx) => ({ name, fee, idx }))
    .filter((item) => !q || normalizeSearch(item.name).includes(q));
  const exactExists =
    raw && fees.some(([n]) => serviceKey(n) === serviceKey(raw));

  let html = matches
    .slice(0, 8)
    .map(
      (item) =>
        '<button type=button class=regSvcOpt onmousedown="event.preventDefault();regPickService(this,' +
        item.idx +
        ')"><span>' +
        esc(item.name) +
        "</span><small>" +
        money(item.fee) +
        "</small></button>",
    )
    .join("");

  if (raw && !exactExists) {
    html +=
      '<button type=button class="regSvcOpt add" onmousedown="event.preventDefault();regCreateServiceInline(this)">' +
      I("Plus", 15) +
      '<span>Add service "' +
      esc(raw) +
      '"</span></button>';
  }

  menu.innerHTML = html || '<div class=bkNone style="padding:8px">Type to add a new service</div>';
  menu.hidden = false;
}

function regHideSvcMenu(inputEl) {
  const menu = inputEl.closest(".regSvcCombo")?.querySelector(".regSvcDropdown");
  if (menu) menu.hidden = true;
}

function regPickService(btnEl, idx) {
  const rowEl = btnEl.closest(".regServiceRow");
  const nameInput = rowEl.querySelector(".regSvcName");
  const feeInput = rowEl.querySelector(".regSvcFee");
  nameInput.value = fees[idx][0];
  feeInput.value = fees[idx][1];
  regHideSvcMenu(nameInput);
  nameInput.blur();
  regUpdateTotals();
}

function regCreateServiceInline(btnEl) {
  const rowEl = btnEl.closest(".regServiceRow");
  const nameInput = rowEl.querySelector(".regSvcName");
  const feeInput = rowEl.querySelector(".regSvcFee");
  const name = nameInput.value.trim();
  if (!name) return;
  const feeVal = Number(feeInput.value || 0);
  if (!fees.some(([n]) => serviceKey(n) === serviceKey(name))) {
    fees.push([name, feeVal]);
    services.push(name);
  }
  nameInput.value = name;
  regHideSvcMenu(nameInput);
  feeInput.focus();
  regUpdateTotals();
  toast('Service "' + name + '" added');
}

function regServiceChanged(inputEl) {
  const val = serviceKey(inputEl.value);
  const match = fees.find(([n]) => serviceKey(n) === val);
  if (match) {
    const feeInput = inputEl.closest(".regServiceRow").querySelector(".regSvcFee");
    feeInput.value = match[1];
  }
  regShowSvcMenu(inputEl);
  regUpdateTotals();
}

function regAddPayRow(method = "Cash", amount = "") {
  const rowsEl = $("#regPayRows");
  if (!rowsEl) return;
  rowsEl.insertAdjacentHTML(
    "beforeend",
    "<div class=bkPayRow><label>Mode <span class=regRequired>*</span><select>" +
      methodOptions(method) +
      '</select></label><label>Amount (₹) <span class=regRequired>*</span><input type=number inputmode=decimal min=0 step=.01 placeholder="0.00" value="' +
      esc(amount) +
      '" oninput="regUpdateTotals()"></label><button type=button class=regIconDel aria-label="Remove payment" onclick="this.parentElement.remove();regUpdateTotals()">' +
      I("X", 16) +
      "</button></div>",
  );
  regUpdateTotals();
}

function regTogglePayAfter() {
  const checked = $("#regPayAfter")?.checked;
  const wrap = $("#regPayInputsWrap");
  const note = $("#regPayAfterNote");
  if (wrap) wrap.hidden = !!checked;
  if (note) note.hidden = !checked;
  regUpdateTotals();
}

function regFillFullPayment() {
  if (!$("#regPayRows")?.children.length) regAddPayRow("Cash", "");
  const rows = [...D.querySelectorAll("#regPayRows .bkPayRow input")];
  if (!rows.length) return;
  const { net, paid } = regGetTotals();
  const last = rows[rows.length - 1];
  const remaining = Math.max(0, net - paid + paise(last.value));
  last.value = remaining ? (remaining / 100).toFixed(2).replace(/\.00$/, "") : "";
  regUpdateTotals();
}

function regGetTotals() {
  const gross = [...D.querySelectorAll(".regSvcFee")].reduce(
    (s, el) => s + paise(el.value),
    0,
  );
  const discount = paise($("#regDiscount")?.value);
  const net = Math.max(0, gross - discount);
  const payAfter = !!$("#regPayAfter")?.checked;
  const paid = payAfter
    ? 0
    : [...D.querySelectorAll("#regPayRows .bkPayRow input")].reduce(
        (s, el) => s + paise(el.value),
        0,
      );
  return { gross, discount, net, paid, left: net - paid, payAfter };
}

function regUpdateTotals() {
  const totalEl = $("#regTotalFees");
  if (!totalEl) return;
  const { gross, discount, net, paid, left, payAfter } = regGetTotals();
  totalEl.value = inr(net);
  const summary = $("#regPaySummary");
  if (!summary) return;
  const remColor =
    left < 0 ? "#c93b55" : left === 0 ? "#078266" : "#ab6309";
  summary.innerHTML =
    '<div class=regSummaryRow><span>Services Fee</span><span>' +
    inr(gross) +
    "</span></div>" +
    '<div class=regSummaryRow><span>Discount</span><span>' +
    inr(Math.min(discount, gross)) +
    "</span></div>" +
    (payAfter
      ? '<div class="regSummaryRow total"><span>Amount Due After Treatment</span><span style="color:#ab6309">' +
        inr(net) +
        "</span></div>"
      : '<div class=regSummaryRow><span>Amount Paid</span><span class=bkGreen>' +
        inr(paid) +
        "</span></div>" +
        '<div class="regSummaryRow total"><span>' +
        (left < 0 ? "Overpaid" : "Remaining Amount") +
        '</span><span style="color:' +
        remColor +
        '">' +
        inr(Math.abs(left)) +
        "</span></div>");
}

function reg(edit = false) {
  const current = edit ? patient() : {};
  regState = {
    edit,
    existingId: edit ? p : null,
    genderManual: edit && !!current.gender,
  };
  const serviceOptionsHtml = fees
    .map(([name]) => '<option value="' + esc(name) + '">')
    .join("");
  const searchBlock = edit
    ? ""
    : '<section class=bkSection>' +
      '<label for=regPatientSearch>QUICK SEARCH EXISTING PATIENT DIRECTORY</label>' +
      '<div class=bkInput style="margin-top:0">' +
      I("Search", 17) +
      '<input id=regPatientSearch type=text autocomplete=off placeholder="Search by name, phone number or ID..." oninput="regRenderSearch(this.value)">' +
      "</div>" +
      '<div id=regSearchResults class=regSearchList></div>' +
      '<div id=regSelectedBanner class=regSubtleNote hidden></div>' +
      "</section>";

  const patientBlock =
    '<section class=bkSection>' +
    '<div class=regSectionTitle>I. Patient Information</div>' +
    '<div class=bkPair>' +
    "<label>Title<select id=regTitle onchange=\"regTitleChanged(this.value)\">" +
    options(regTitles, current.title || "Mr") +
    "</select></label>" +
    '<label>Full Name <span class=regRequired>*</span><input id=regName required maxlength=90 placeholder="Enter full name"></label>' +
    "<label>Phone Number <span class=regRequired>*</span><div class=regPhoneWrap><select id=regPhoneCode>" +
    options(regPhoneCodes, "+91") +
    '</select><input id=regPhone type=tel required maxlength=16 placeholder="9999999999"></div></label>' +
    "<label>Gender <span class=regRequired>*</span><select id=regGender onchange=\"regState.genderManual=true\">" +
    options(["Male", "Female", "Other"], current.gender || "Male") +
    "</select></label>" +
    '<label>Age <span class=regRequired>*</span><div class=regAgeWrap><input id=regAge type=number min=0 max=130 placeholder="25" oninput="regSyncDobFromAge()"><select id=regAgeUnit onchange="regSyncDobFromAge()">' +
    options(["Year", "Month", "Day"], current.ageUnit || "Year") +
    "</select></div></label>" +
    '<label>Date of Birth<input id=regBirth type=date max="' +
    today +
    '" onchange="regSyncAgeFromDob()"></label>' +
    '<label class=bkFull>Address<input id=regAddress maxlength=180 placeholder="Enter full address"></label>' +
    '<label>Country<input id=regCountry maxlength=60 placeholder="India"></label>' +
    '<label>State (Optional)<input id=regState maxlength=60 placeholder="e.g. Maharashtra"></label>' +
    '<label class=bkFull>Medical Alerts (Optional)<input id=regAlert maxlength=120 placeholder="None recorded (e.g. Latex allergy, Diabetes)"></label>' +
    "</div></section>";

  const visitBlock = edit
    ? ""
    : '<section class=bkSection>' +
      '<div class=regSectionTitle>II. Visit Details</div>' +
      '<div class=bkPair>' +
      '<label>Appointment Date <span class=regRequired>*</span><input id=regVisitDate type=date required value="' +
      today +
      '"></label>' +
      "<label>Clinic Name <span class=regRequired>*</span><select id=regClinic>" +
      options(places, places[branch]) +
      "</select></label>" +
      "<label>Doctor Name <span class=regRequired>*</span><select id=regDoctor>" +
      options(docs, docs[0]) +
      "</select></label>" +
      "<label>Visit Category <span class=regRequired>*</span><select id=regCategory>" +
      options(regVisitCategories, regVisitCategories[0]) +
      "</select></label>" +
      '<label class=bkFull>Reference<input id=regReference maxlength=100 placeholder="e.g. Walk-in, Dr. Sharma, Google"></label>' +
      "</div>" +
      '<div class=bkHead style="margin-top:4px">' +
      "<b>Services Selection</b>" +
      B("+ Add Service", "regAddServiceRow()", "link") +
      "</div>" +
      '<datalist id=regServiceList>' +
      serviceOptionsHtml +
      "</datalist>" +
      '<div id=regServiceRows class=stack style="gap:10px"></div>' +
      '<div class=bkPair>' +
      '<label>Discount Amount (₹)<input id=regDiscount type=number min=0 step=.01 inputmode=decimal value="0" oninput="regUpdateTotals()"></label>' +
      '<label>Total Fees (₹)<input id=regTotalFees type=text readonly value="₹0" style="background:#f6f8fc;font-weight:700"></label>' +
      "</div>" +
      "</section>";

  const paymentBlock = edit
    ? ""
    : '<section class=bkSection>' +
      '<div class=regSectionTitle>III. Payments & Summary</div>' +
      '<label class=regPayToggle><input id=regPayAfter type=checkbox onchange="regTogglePayAfter()"> Pay amount after treatment (enter amount after visit)</label>' +
      '<div id=regPayAfterNote class=regSubtleNote hidden>Payment inputs are hidden. This visit will be recorded with payment due after treatment so you can collect the amount after the visit.</div>' +
      '<div id=regPayInputsWrap class=stack style="gap:10px">' +
      '<div class=bkHead><b>Payment Rows</b><div class=tools>' +
      B("Pay in full", "regFillFullPayment()", "link") +
      B("+ Add More", "regAddPayRow()", "link") +
      "</div></div>" +
      '<div id=regPayRows class=stack style="gap:10px"></div>' +
      "</div>" +
      '<div id=regPaySummary class=regSummaryCard></div>' +
      "</section>";

  modal(
    edit ? "Edit Patient" : "New Patient Registration",
    "<form id=bkForm>" +
      searchBlock +
      patientBlock +
      visitBlock +
      paymentBlock +
      bkFooter(edit ? "Save Patient" : "Complete Registration") +
      "</form>",
  );
  D.className = "bookingDrawer regDrawer";

  if (edit) {
    regPopulatePatientFields(current);
  } else {
    regPopulatePatientFields({});
    regAddServiceRow(fees[0]?.[0] || "Consultation", "Consultation", fees[0]?.[1] ?? "");
    regAddPayRow("Cash", "");
    regUpdateTotals();
  }

  $("#bkForm").onsubmit = (e) => {
    e.preventDefault();
    finishReg();
  };
}

function finishReg() {
  const title = $("#regTitle").value;
  const name = $("#regName").value.trim();
  const phoneCode = $("#regPhoneCode").value;
  const phoneRaw = $("#regPhone").value.trim();
  const digits = phoneRaw.replace(/\D/g, "");
  const gender = $("#regGender").value;
  const ageVal = $("#regAge").value.trim();
  const ageUnit = $("#regAgeUnit").value;
  const birth = $("#regBirth").value;
  const address = $("#regAddress").value.trim();
  const country = $("#regCountry").value.trim() || "India";
  const state = $("#regState").value.trim();
  const alert = $("#regAlert").value.trim() || "None recorded";

  if (!name) return failBooking("Enter the patient's full name.", "#regName");
  if (digits.length < 10 || digits.length > 15)
    return failBooking("Enter a valid phone number (10-15 digits).", "#regPhone");
  if (!ageVal && !birth)
    return failBooking("Enter the patient's age or date of birth.", "#regAge");
  if (birth && birth > today)
    return failBooking("Date of birth must be in the past.", "#regBirth");

  const phone = phoneCode + " " + phoneRaw;
  const computedAge =
    ageVal !== "" ? Number(ageVal) : regDobToAge(birth).age;
  const patientPatch = {
    title,
    name,
    phone,
    gender,
    age: computedAge,
    ageUnit,
    birth: birth || regAgeToDob(computedAge, ageUnit),
    address,
    country,
    state,
    alert,
  };

  if (regState.edit) {
    Object.assign(people[p], patientPatch);
    D.close();
    render();
    toast("Patient details updated");
    return;
  }

  const visitDate = $("#regVisitDate").value;
  const clinicName = $("#regClinic").value;
  const doctor = $("#regDoctor").value;
  const category = $("#regCategory").value;
  const reference = $("#regReference").value.trim();

  if (!visitDate)
    return failBooking("Select an appointment date.", "#regVisitDate");

  const svcRows = [...D.querySelectorAll(".regServiceRow")].map((rowEl) => ({
    name: rowEl.querySelector(".regSvcName").value.trim(),
    type: rowEl.querySelector(".regSvcType").value,
    fee: Number(rowEl.querySelector(".regSvcFee").value || 0),
  }));
  if (!svcRows.length || svcRows.some((s) => !s.name))
    return failBooking("Enter a service name for every service row.", ".regSvcName");
  if (svcRows.some((s) => s.fee < 0 || isNaN(s.fee)))
    return failBooking("Enter a valid fee for every service.", ".regSvcFee");

  const { net, paid, left, payAfter } = regGetTotals();
  if (!payAfter && left < 0)
    return failBooking(
      "Payment exceeds total fees by " + inr(-left) + ". Check the amounts.",
    );

  const validPayments = payAfter
    ? []
    : [...D.querySelectorAll("#regPayRows .bkPayRow")]
        .map((rowEl) => ({
          method: rowEl.querySelector("select").value,
          amount: Number(rowEl.querySelector("input").value || 0),
        }))
        .filter((r) => paise(r.amount) > 0);

  let pid = regState.existingId;
  if (pid == null) {
    pid = people.push({ ...patientPatch, balance: 0, pref: "SMS" }) - 1;
  } else {
    Object.assign(people[pid], patientPatch);
  }

  svcRows.forEach((s) => {
    const existing = fees.find(([n]) => serviceKey(n) === serviceKey(s.name));
    if (!existing) {
      fees.push([s.name, s.fee]);
      services.push(s.name);
    } else if (!existing[1] && s.fee > 0) {
      existing[1] = s.fee;
    }
  });

  const selectedBranch = Math.max(0, places.indexOf(clinicName));
  const netFee = net / 100;
  const apptId = appts.length + 100;
  const primaryService = svcRows.map((s) => s.name).join(", ");
  const obj = {
    id: apptId,
    p: pid,
    service: primaryService,
    services: svcRows,
    date: visitDate,
    t: time(0),
    doc: doctor,
    room: 1 + Math.max(0, docs.indexOf(doctor)),
    status: visitDate > today ? "Scheduled" : "Checked in",
    branch: selectedBranch,
    category,
    reference,
    discount: Number($("#regDiscount").value || 0),
    fee: netFee > 0 ? netFee : null,
    payAfterTreatment: payAfter,
    payments: validPayments,
  };
  appts.push(obj);

  const common = {
    p: pid,
    branch: selectedBranch,
    doc: doctor,
    date: visitDate,
    appointmentId: apptId,
  };
  if (netFee > 0) {
    transactions.unshift({
      ...common,
      type: "Charge",
      method: primaryService,
      value: netFee,
    });
    if (validPayments.length) {
      transactions.unshift(
        ...validPayments.map((r) => ({
          ...common,
          type: "Payment",
          method: r.method,
          value: -r.amount,
        })),
      );
    }
  }
  if (typeof syncBalances === "function") syncBalances();

  branch = selectedBranch;
  p = pid;
  when = visitDate;
  if (page == 11) {
    visitPatient = p;
    rxFilter = "";
  }
  D.close();
  render();
  toast(
    payAfter
      ? "Registered · Pay after treatment"
      : "Registered · " +
          money(validPayments.reduce((s, r) => s + r.amount, 0)) +
          " paid",
  );
}

let pkgSequence = 1;
let packages = [
  {
    id: pkgSequence++,
    p: 0,
    branch: 0,
    name: "Root Canal + Crown Package",
    total: 3000,
    plannedVisits: 5,
    doc: docs[0],
    startDate: at(-10),
    payType: "per_visit",
    status: "Active",
    visits: [
      { date: at(-10), doc: docs[0], note: "Visit #1 · Access opening & X-ray", amount: 1000, mode: "Cash" },
      { date: at(-6), doc: docs[0], note: "Visit #2 · BMP & canal cleaning", amount: 500, mode: "UPI" },
      { date: at(-2), doc: docs[0], note: "Visit #3 · Obturation completed", amount: 500, mode: "UPI" },
    ],
  },
  {
    id: pkgSequence++,
    p: 1,
    branch: 0,
    name: "Orthodontic / Braces Package",
    total: 3000,
    plannedVisits: 6,
    doc: docs[0],
    startDate: at(-14),
    payType: "per_visit",
    status: "Active",
    visits: [
      { date: at(-14), doc: docs[0], note: "Visit #1 · Bracket bonding", amount: 1200, mode: "Card" },
      { date: at(-4), doc: docs[0], note: "Visit #2 · Wire tightening", amount: 600, mode: "Cash" },
    ],
  },
  {
    id: pkgSequence++,
    p: 2,
    branch: 0,
    name: "Full Mouth Scaling Package",
    total: 2000,
    plannedVisits: 2,
    doc: docs[0],
    startDate: at(-7),
    payType: "one_time",
    status: "Completed",
    visits: [
      { date: at(-7), doc: docs[0], note: "Visit #1 · Ultrasonic scaling", amount: 2000, mode: "UPI" },
      { date: at(-1), doc: docs[0], note: "Visit #2 · Polishing & gum check", amount: 0, mode: "Cash" },
    ],
  },
];
const pkgTemplates = [
  "Orthodontic / Braces Package",
  "Root Canal + Crown Package",
  "Dental Implant Package",
  "Smile Designing Package",
  "Full Mouth Scaling Package",
];

function pkgSummary(pkg) {
  const total = paise(pkg.total);
  const paid = pkg.visits.reduce((s, v) => s + paise(v.amount), 0);
  const remaining = Math.max(0, total - paid);
  const visitCount = pkg.visits.length;
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  return { total, paid, remaining, visitCount, pct };
}

function patientPackagesCard(pid) {
  const list = packages.filter((x) => x.p === pid);
  return card(
    stack(
      spread(
        "<h2>Treatment packages</h2>",
        add("Assign package", "openPackageModal(" + pid + ")"),
      ) +
        (list.length
          ? list
              .map((pkg) => {
                const s = pkgSummary(pkg);
                const visitsLabel = pkg.plannedVisits
                  ? s.visitCount + " / " + pkg.plannedVisits
                  : String(s.visitCount);
                return (
                  '<div class=pkgCard>' +
                  spread(
                    "<div><b>" +
                      esc(pkg.name) +
                      "</b><br><small>" +
                      esc(pkg.doc) +
                      " · " +
                      esc(places[pkg.branch] || places[0]) +
                      " · " +
                      (pkg.payType === "one_time"
                        ? "1-time payment"
                        : "Pay per visit") +
                      "</small></div>",
                    pill(pkg.status),
                  ) +
                  '<div class=pkgStats>' +
                  '<div class=pkgStat><small>Total Visits</small><b>' +
                  visitsLabel +
                  "</b></div>" +
                  '<div class=pkgStat><small>Paid</small><b class=bkGreen>' +
                  inr(s.paid) +
                  " / " +
                  inr(s.total) +
                  "</b></div>" +
                  '<div class=pkgStat><small>Remaining</small><b class="' +
                  (s.remaining ? "bkAmber" : "bkGreen") +
                  '">' +
                  inr(s.remaining) +
                  "</b></div>" +
                  "</div>" +
                  '<div class=pkgBar><span style="width:' +
                  s.pct +
                  '%"></span></div>' +
                  spread(
                    tools(
                      B(
                        "Log visit",
                        "openPackageVisitModal(" + pkg.id + ")",
                        "primary",
                        "Plus",
                      ) +
                        (pkg.status !== "Completed"
                          ? B(
                              "Mark complete",
                              "togglePackageStatus(" + pkg.id + ")",
                              "btn",
                            )
                          : B(
                              "Reopen",
                              "togglePackageStatus(" + pkg.id + ")",
                              "btn",
                            )),
                    ),
                    "<small>" + s.pct + "% paid</small>",
                  ) +
                  (pkg.visits.length
                    ? "<details><summary><b>Visit & payment log (" +
                      pkg.visits.length +
                      ")</b></summary><br>" +
                      table(
                        "Date|Doctor|Visit note|Paid",
                        pkg.visits
                          .slice()
                          .reverse()
                          .map((v) => [
                            v.date,
                            esc(v.doc),
                            esc(v.note || "Routine package visit"),
                            v.amount > 0
                              ? money(v.amount) + " (" + esc(v.mode) + ")"
                              : "₹0",
                          ]),
                      ) +
                      "</details>"
                    : "<small>No visits logged yet. Click Log visit to record a daily visit.</small>") +
                  "</div>"
                );
              })
              .join("")
          : "<p>No packages assigned yet. Assign a 1-time or pay-per-visit package to track visits and installments.</p>"),
    ),
  );
}

function togglePackageStatus(pkgId) {
  const pkg = packages.find((x) => x.id === pkgId);
  if (!pkg) return;
  pkg.status = pkg.status === "Completed" ? "Active" : "Completed";
  render();
  toast("Package marked " + pkg.status.toLowerCase());
}

function pkgTypeChanged() {
  const oneTime = $("#pkgPayOneTime")?.checked;
  const total = Number($("#pkgTotal")?.value || 0);
  const payInput = $("#pkgInitPay");
  if (!payInput) return;
  if (oneTime) {
    payInput.value = total > 0 ? total : "";
    payInput.readOnly = true;
  } else {
    payInput.readOnly = false;
    if (Number(payInput.value) === total) payInput.value = "";
  }
}

function openPackageModal(pid = p) {
  const pt = people[pid];
  if (!pt) return;
  const tplOptions = pkgTemplates
    .map((n) => '<option value="' + esc(n) + '">')
    .join("");
  modal(
    "Assign Treatment Package",
    "<form id=bkForm>" +
      '<section class=bkSection>' +
      person(pid, "ID #" + (1001 + pid) + " · " + pt.phone) +
      '<div class=bkPair>' +
      '<label class=bkFull>Package Name <span class=regRequired>*</span><input id=pkgName list=pkgTplList required maxlength=90 placeholder="e.g. Root Canal + Crown Package"></label>' +
      '<datalist id=pkgTplList>' +
      tplOptions +
      "</datalist>" +
      '<label>Total Package Amount (₹) <span class=regRequired>*</span><input id=pkgTotal type=number min=1 step=.01 required placeholder="2000" oninput="pkgTypeChanged()"></label>' +
      '<label>Planned Total Visits (Optional)<input id=pkgVisits type=number min=1 max=200 placeholder="e.g. 6"></label>' +
      "<label>Doctor <span class=regRequired>*</span><select id=pkgDoc>" +
      options(docs, docs[0]) +
      "</select></label>" +
      "<label>Clinic <span class=regRequired>*</span><select id=pkgClinic>" +
      options(places, places[branch]) +
      "</select></label>" +
      '<label>Start Date <span class=regRequired>*</span><input id=pkgDate type=date required value="' +
      today +
      '"></label>' +
      "</div></section>" +
      '<section class=bkSection>' +
      '<div class=regSectionTitle>Payment Plan</div>' +
      '<div class=pkgTypeGrid>' +
      '<label class=pkgTypeOption><input type=radio name=pkgPayType id=pkgPayPerVisit value="per_visit" checked onchange="pkgTypeChanged()"><div><b>Pay per visit / Installments</b><br><small>e.g. ₹300 on every visit</small></div></label>' +
      '<label class=pkgTypeOption><input type=radio name=pkgPayType id=pkgPayOneTime value="one_time" onchange="pkgTypeChanged()"><div><b>Pay in 1 time</b><br><small>Full package amount today</small></div></label>' +
      "</div>" +
      '<div class=bkPair>' +
      '<label>Payment Today (₹)<input id=pkgInitPay type=number min=0 step=.01 placeholder="0.00"></label>' +
      "<label>Payment Mode<select id=pkgMode>" +
      methodOptions("Cash") +
      "</select></label>" +
      "</div>" +
      '<label class=regPayToggle><input id=pkgLogFirst type=checkbox checked> Count today as Visit #1</label>' +
      "</section>" +
      bkFooter("Save Package") +
      "</form>",
  );
  D.className = "bookingDrawer";
  $("#bkForm").onsubmit = (e) => {
    e.preventDefault();
    const name = $("#pkgName").value.trim();
    const total = Number($("#pkgTotal").value || 0);
    const plannedVisitsRaw = $("#pkgVisits").value.trim();
    const plannedVisits = plannedVisitsRaw ? parseInt(plannedVisitsRaw, 10) : null;
    const doc = $("#pkgDoc").value;
    const selectedBranch = Math.max(0, places.indexOf($("#pkgClinic").value));
    const startDate = $("#pkgDate").value;
    const payType = $("#pkgPayOneTime").checked ? "one_time" : "per_visit";
    const initPay = Number($("#pkgInitPay").value || 0);
    const mode = $("#pkgMode").value;
    const logFirst = $("#pkgLogFirst").checked;

    if (!name) return failBooking("Enter a package name.", "#pkgName");
    if (total <= 0) return failBooking("Enter a valid package amount.", "#pkgTotal");
    if (initPay < 0 || paise(initPay) > paise(total))
      return failBooking("Initial payment cannot exceed total package amount.", "#pkgInitPay");

    const visits = [];
    if (logFirst || initPay > 0) {
      visits.push({
        date: startDate,
        doc,
        note: "Package started" + (logFirst ? " (Visit #1)" : ""),
        amount: initPay,
        mode,
      });
    }

    const pkg = {
      id: pkgSequence++,
      p: pid,
      branch: selectedBranch,
      name,
      total,
      plannedVisits,
      doc,
      startDate,
      payType,
      visits,
      status:
        paise(initPay) >= paise(total) && (!plannedVisits || visits.length >= plannedVisits)
          ? "Completed"
          : "Active",
    };
    packages.unshift(pkg);

    const common = { p: pid, branch: selectedBranch, doc, date: startDate };
    transactions.unshift({
      ...common,
      type: "Charge",
      method: "Package: " + name,
      value: total,
    });
    if (initPay > 0) {
      transactions.unshift({
        ...common,
        type: "Payment",
        method: mode,
        value: -initPay,
      });
    }
    if (typeof syncBalances === "function") syncBalances();

    branch = selectedBranch;
    p = pid;
    D.close();
    render();
    toast("Package assigned · " + money(initPay) + " paid");
  };
}

function openPackageVisitModal(pkgId) {
  const pkg = packages.find((x) => x.id === pkgId);
  if (!pkg) return;
  const s = pkgSummary(pkg);
  const remRupees = (s.remaining / 100).toFixed(2).replace(/\.00$/, "");
  modal(
    "Log Package Visit",
    "<form id=bkForm>" +
      '<section class=bkSection>' +
      spread(
        "<div><b>" + esc(pkg.name) + "</b><br><small>" + esc(people[pkg.p].name) + "</small></div>",
        pill("Visit #" + (s.visitCount + 1)),
      ) +
      '<div class=pkgStats>' +
      '<div class=pkgStat><small>Visits Logged</small><b>' +
      s.visitCount +
      (pkg.plannedVisits ? " / " + pkg.plannedVisits : "") +
      "</b></div>" +
      '<div class=pkgStat><small>Total Paid</small><b class=bkGreen>' +
      inr(s.paid) +
      "</b></div>" +
      '<div class=pkgStat><small>Remaining</small><b class="' +
      (s.remaining ? "bkAmber" : "bkGreen") +
      '">' +
      inr(s.remaining) +
      "</b></div>" +
      "</div>" +
      '<div class=bkPair>' +
      '<label>Visit Date <span class=regRequired>*</span><input id=pvDate type=date required value="' +
      today +
      '"></label>' +
      "<label>Doctor <span class=regRequired>*</span><select id=pvDoc>" +
      options(docs, pkg.doc) +
      "</select></label>" +
      '<label class=bkFull>Treatment / Visit Note<input id=pvNote maxlength=120 placeholder="e.g. Dressing, wire tightening, follow-up"></label>' +
      '<label>Payment on This Visit (₹)<input id=pvAmount type=number min=0 step=.01 placeholder="' +
      (s.remaining ? "e.g. 300" : "0.00") +
      '" value=""></label>' +
      "<label>Payment Mode<select id=pvMode>" +
      methodOptions("Cash") +
      "</select></label>" +
      "</div>" +
      (s.remaining
        ? "<small>Remaining balance: " + inr(s.remaining) + " (leave payment 0 if paying later or already paid in 1 time).</small>"
        : "<small>Package is already paid in full. Logging this visit updates visit count only.</small>") +
      "</section>" +
      bkFooter("Save Visit") +
      "</form>",
  );
  D.className = "bookingDrawer";
  $("#bkForm").onsubmit = (e) => {
    e.preventDefault();
    const visitDate = $("#pvDate").value;
    const doc = $("#pvDoc").value;
    const note = $("#pvNote").value.trim() || "Package visit #" + (s.visitCount + 1);
    const amount = Number($("#pvAmount").value || 0);
    const mode = $("#pvMode").value;

    if (!visitDate) return failBooking("Select a visit date.", "#pvDate");
    if (amount < 0) return failBooking("Enter a valid payment amount.", "#pvAmount");
    if (paise(amount) > s.remaining)
      return failBooking("Payment exceeds remaining package balance (" + inr(s.remaining) + ").", "#pvAmount");

    pkg.visits.push({ date: visitDate, doc, note, amount, mode });
    if (amount > 0) {
      transactions.unshift({
        p: pkg.p,
        branch: pkg.branch,
        doc,
        date: visitDate,
        type: "Payment",
        method: mode,
        value: -amount,
      });
      if (typeof syncBalances === "function") syncBalances();
    }
    const updated = pkgSummary(pkg);
    if (
      updated.remaining === 0 &&
      (!pkg.plannedVisits || updated.visitCount >= pkg.plannedVisits)
    ) {
      pkg.status = "Completed";
    }
    D.close();
    render();
    toast(
      "Visit #" +
        updated.visitCount +
        " logged" +
        (amount > 0 ? " · " + money(amount) + " paid" : ""),
    );
  };
}
