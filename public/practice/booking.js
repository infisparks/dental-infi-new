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
      row(I("Stethoscope") + "<h3>Service</h3>") +
      '<div id=bkServiceActions></div></div><div class="' +
      (online ? "" : "bkServiceGrid") +
      '">' +
      bookingCombo("service", "Find service", "Type or choose a service") +
      (online
        ? ""
        : '<label>Service fee (₹)<input id=bkTotal type=number min=0 step=.01 inputmode=decimal placeholder="0.00" oninput="updateSplit()"></label>') +
      "</div><div id=createService hidden></div></section>" +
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
  initService(a, follow, online);
  if (!online) {
    if (a?.payments?.length)
      a.payments.forEach((r) => addSplit(r.method, r.amount));
    else addSplit("Cash", "");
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
  if (!$("#createService").hidden && !state.useService()) return;
  if (!state.service)
    return failBooking(
      "Select a service or create a new one.",
      "#serviceSearch",
    );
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
