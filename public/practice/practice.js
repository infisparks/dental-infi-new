const today = iso(date),
  at = (n) => iso(day(n)),
  dObj = (d) => new Date(d + "T12:00"),
  offset = (d, n) => {
    let x = dObj(d);
    x.setDate(x.getDate() + n);
    return iso(x);
  },
  shortDate = (d) =>
    dObj(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
  pretty = (d) => shortDate(d) + " " + d.slice(0, 4);
let start = at(-6),
  end = today,
  fs = at(-30),
  fe = at(30),
  fdoc = "All providers",
  billDoc = "All providers",
  billService = "All services",
  billType = "All types",
  billPatient = "All patients",
  findFollow = "",
  series = 0;
const between = (x, a, b) => x.date >= a && x.date <= b;
for (let n = -55; n <= 0; n++) {
  let count = [5, 7, 6, 10, 8, 9, 12][(n + 56) % 7];
  for (let j = 0; j < count; j++) {
    let id = (Math.abs(n) * 5 + j) % 24,
      amount = 500 + ((((103 + n * 7 + j * 3) % 9) + 9) % 9) * 500,
      amountPaid = amount - ((j + n) % 3 ? 0 : 500);
    const a = { date: at(n), p: id, branch: 0, doc: docs[id % 3] };
    transactions.unshift({
      ...a,
      type: "Charge",
      value: amount,
      method: services[(id + 56 + n) % 8],
    });
    if (amountPaid)
      transactions.unshift({
        ...a,
        type: "Payment",
        value: -amountPaid,
        method: ["Cash", "Card", "UPI"][j % 3],
      });
  }
}
function syncBalances() {
  people.forEach(
    (x, i) =>
      (x.balance = totals(
        transactions.filter((t) => t.p == i && t.branch == branch),
      ).net),
  );
}
function totals(t) {
  let billed = 0,
    paid = 0;
  t.forEach((x) => (x.value > 0 ? (billed += x.value) : (paid -= x.value)));
  return { billed, paid, net: Math.round((billed - paid) * 100) / 100 };
}
function movements(a = start, b = end, id = null, dr = billDoc) {
  return transactions.filter(
    (x) =>
      x.branch == branch &&
      (id == null || x.p == id) &&
      between(x, a, b) &&
      (dr == "All providers" || x.doc == dr),
  );
}
function filteredBillingTx(a = start, b = end, id = null, dr = billDoc) {
  return movements(a, b, id, dr).filter((x) => {
    if (id == null && billPatient !== "All patients" && x.p != Number(billPatient))
      return false;
    if (
      billService !== "All services" &&
      !(x.method || "").toLowerCase().includes(billService.toLowerCase())
    )
      return false;
    if (billType === "Charges only" && x.value <= 0) return false;
    if (billType === "Payments only" && x.value >= 0) return false;
    return true;
  });
}
function selectRange(a, b, f = false) {
  if (!a || !b || a > b) {
    toast("Choose a start date on or before the end date");
    render();
    return;
  }
  if (f) {
    fs = a;
    fe = b;
  } else {
    start = a;
    end = b;
  }
  render();
}
function rangePanel() {
  form(
    "Date range",
    input("Start date", start, "date") +
      input("End date", end, "date") +
      sel("Provider", ["All providers", ...docs], billDoc) +
      tools(
        [1, 7, 30, 90]
          .map((n) =>
            B(
              n == 1 ? "Today" : "Last " + n + " days",
              "setRangeFields(" + n + ")",
            ),
          )
          .join(""),
      ),
    (a, b, dr) => {
      if (a > b) return "End date must be on or after the start date.";
      start = a;
      end = b;
      billDoc = dr;
    },
    "Apply dates",
  );
}
function setRangeFields(n) {
  let els = D.querySelectorAll("input");
  els[0].value = at(1 - n);
  els[1].value = today;
}
function rangeBar(f = false) {
  let a = f ? fs : start,
    b = f ? fe : end;
  return (
    "<div class=rangebar>" +
    input("Start date", a, "date").replace("<input", "<input id=fromDay") +
    input("End date", b, "date").replace("<input", "<input id=toDay") +
    B(
      "Apply",
      "selectRange($('#fromDay').value,$('#toDay').value," + f + ")",
      "primary",
      "Filter",
    ) +
    B("Today", "selectRange(today,today," + f + ")") +
    B(
      f ? "Next 7 days" : "Last 7 days",
      f ? "selectRange(today,at(6),true)" : "selectRange(at(-6),today)",
    ) +
    B(
      f ? "All dates" : "Last 30 days",
      f
        ? "selectRange('1900-01-01','2100-12-31',true)"
        : "selectRange(at(-29),today)",
    ) +
    '<label>Provider<select onchange="' +
    (f ? "fdoc" : "billDoc") +
    '=this.value;render()">' +
    options(["All providers", ...docs], f ? fdoc : billDoc) +
    "</select></label>" +
    (!f
      ? '<label>Service / Mode<select onchange="billService=this.value;render()">' +
        options(
          ["All services", ...services, "Cash", "UPI", "Card", "Bank transfer", "Package"],
          billService,
        ) +
        "</select></label>" +
        '<label>Type<select onchange="billType=this.value;render()">' +
        options(["All types", "Charges only", "Payments only"], billType) +
        "</select></label>" +
        (page == 13 && tab == 0
          ? '<label>Patient<select onchange="billPatient=this.value;render()"><option value="All patients"' +
            (billPatient == "All patients" ? " selected" : "") +
            ">All patients</option>" +
            people
              .map(
                (pt, idx) =>
                  '<option value="' +
                  idx +
                  '"' +
                  (String(billPatient) === String(idx) ? " selected" : "") +
                  ">" +
                  esc(pt.name) +
                  " (#" +
                  (1001 + idx) +
                  ")</option>",
              )
              .join("") +
            "</select></label>"
          : "") +
        (billDoc !== "All providers" ||
        billService !== "All services" ||
        billType !== "All types" ||
        billPatient !== "All patients"
          ? B(
              "Reset filters",
              "billDoc='All providers';billService='All services';billType='All types';billPatient='All patients';render()",
              "link",
            )
          : "")
      : "") +
    "</div>"
  );
}
let follows = [
  "Crown review",
  "Post-op check",
  "Aligner review",
  "Suture review",
  "Dental cleaning",
  "Treatment review",
  "Consultation",
  "Crown fitting",
  "Follow-up",
].map((reason, i) => ({
  p: [1, 0, 3, 2, 4, 6, 9, 5, 7][i],
  date: at([-1, 0, 0, 1, 2, 5, 7, 8, 14][i]),
  doc: docs[i % 3],
  branch: 0,
  status: "Pending",
  reason,
  notes: "",
}));
const due = (x) =>
    x.status != "Pending"
      ? x.status
      : x.date < today
        ? "Overdue"
        : x.date == today
          ? "Today"
          : "Upcoming",
  dueBadge = (x) =>
    '<span class="pill ' +
    ({
      Overdue: "pink",
      Today: "orange",
      Upcoming: "purple",
      Completed: "green",
      Booked: "blue",
    }[due(x)] || "") +
    '">' +
    (due(x) == "Upcoming" ? shortDate(x.date) : due(x)) +
    "</span>",
  pending = () =>
    follows
      .filter((x) => x.branch == branch && x.status == "Pending")
      .sort((a, b) => a.date.localeCompare(b.date));
function editFollow(i) {
  let x = follows[i];
  if (x) p = x.p;
  form(
    x ? "Follow-up details" : "New follow-up",
    choose() +
      input("Follow-up date", x?.date || today, "date") +
      sel("Dentist", docs, x?.doc) +
      input("Reason", x?.reason) +
      sel(
        "Status",
        ["Pending", "Booked", "Completed", "Cancelled"],
        x?.status,
      ) +
      (x
        ? tools(
            B(
              "Book appointment",
              "bookFollow(" + i + ")",
              "btn",
              "CalendarPlus",
            ) +
              B("Patient record", "pick(" + x.p + ")") +
              B(
                "Prescriptions",
                "selectVisit(+D.querySelector('select').value)",
              ),
          )
        : ""),
    (id, date, doc, reason, status) => {
      follows[i ?? follows.length] = {
        ...x,
        p: +id,
        date,
        doc,
        reason,
        status,
        branch,
      };
      if (x?.rx) {
        let r = rxList.find((y) => y.id == x.rx);
        if (r) {
          r.follow = date;
          r.reason = reason;
        }
      }
      if (page == 24) {
        fs = date < fs ? date : fs;
        fe = date > fe ? date : fe;
        tab = 0;
        findFollow = "";
      }
    },
  );
}
function bookFollow(i) {
  let x = follows[i];
  p = x.p;
  book(null, "17:00", x.doc, false, x);
}
function followPage() {
  let items = follows
      .filter(
        (x) =>
          x.branch == branch &&
          between(x, fs, fe) &&
          (fdoc == "All providers" || x.doc == fdoc),
      )
      .sort((a, b) => a.date.localeCompare(b.date)),
    states = [
      "All",
      "Overdue",
      "Today",
      "Upcoming",
      "Booked",
      "Completed",
      "Cancelled",
    ];
  window.drawFollows = () => {
    let a = items.filter(
      (x) =>
        (!tab || due(x) == states[tab]) &&
        (people[x.p].name + people[x.p].phone + x.reason)
          .toLowerCase()
          .includes(findFollow.toLowerCase()),
    );
    window.exportFollowList = () =>
      exportData(
        "Name|Phone|Date|Reason|Dentist|Status",
        a.map((x) => [
          people[x.p].name,
          people[x.p].phone,
          x.date,
          x.reason,
          x.doc,
          due(x),
        ]),
        "Follow-ups-" + fs + "-" + fe,
      );
    $("#followRows").innerHTML = table(
      "Patient|Due date|Reason|Dentist|Status|Actions",
      a.map((x) => {
        let i = follows.indexOf(x);
        return [
          person(x.p, people[x.p].phone),
          pretty(x.date),
          esc(x.reason),
          x.doc,
          dueBadge(x),
          tools(
            link("Details", "editFollow(" + i + ")") +
              B("Prescriptions", "selectVisit(" + x.p + ")", "btn", "Pill") +
              (x.status == "Pending"
                ? B("Book", "bookFollow(" + i + ")")
                : "") +
              (!["Completed", "Cancelled"].includes(x.status)
                ? B(
                    "Done",
                    "follows[" + i + "].status='Completed';render()",
                    "btn",
                    "Check",
                  )
                : ""),
          ),
        ];
      }),
    );
  };
  return (
    heading(
      "Follow-ups",
      add("New follow-up", "editFollow()"),
      "Track return visits and schedule the next appointment.",
    ) +
    rangeBar(true) +
    tabs(
      states.map(
        (s, i) => s + "  " + items.filter((x) => !i || due(x) == s).length,
      ),
    ) +
    card(
      "<div class=sectionTop>" +
        spread(
          '<input style="width:min(390px,100%)" value="' +
            esc(findFollow) +
            '" placeholder="Search name, phone or reason" oninput="findFollow=this.value;drawFollows()">',
          B("Export list", "exportFollowList()", "btn", "Download"),
        ) +
        "</div><div id=followRows></div>",
      "",
    )
  );
}
function followCard() {
  let a = pending().filter(
    (x) => billDoc == "All providers" || x.doc == billDoc,
  );
  return card(
    spread(
      row("<h2>Follow-ups</h2><span class=count>" + a.length + "</span>"),
      link(
        "View all",
        "fs='1900-01-01';fe='2100-12-31';findFollow='';fdoc=billDoc;go(24)",
      ),
    ) +
      (a
        .slice(0, 4)
        .map((x) =>
          B(
            person(x.p, x.reason) + dueBadge(x),
            "editFollow(" + follows.indexOf(x) + ")",
            "followrow",
          ),
        )
        .join("") || "<div class=empty>No pending follow-ups</div>"),
    "followCard",
  );
}
function financials(id = null) {
  let t = filteredBillingTx(start, end, id),
    sum = totals(t),
    opening = totals(filteredBillingTx("", offset(start, -1), id)).net;
  return {
    ...sum,
    opening,
    closing: opening + sum.net,
    t: t.sort((a, b) => b.date.localeCompare(a.date)),
  };
}
function figures(id = null, home = false) {
  let a = financials(id),
    visits = appts.filter(
      (x) =>
        x.branch == branch &&
        between(x, start, end) &&
        x.status != "Cancelled" &&
        (billDoc == "All providers" || x.doc == billDoc),
    ),
    duration = Math.round((dObj(end) - dObj(start)) / 86400000) + 1,
    b = totals(movements(offset(start, -duration), offset(start, -1), id)),
    prev = appts.filter(
      (x) =>
        x.branch == branch &&
        between(x, offset(start, -duration), offset(start, -1)) &&
        x.status != "Cancelled" &&
        (billDoc == "All providers" || x.doc == billDoc),
    ).length;
  let arr = [
    home
      ? ["Appointments", "CalendarDays", visits.length, prev, "Booked visits"]
      : [
          "Opening balance",
          "Wallet",
          a.opening,
          null,
          "Before " + shortDate(start),
        ],
    ["Total billing", "Receipt", a.billed, b.billed, "Charges in period"],
    ["Collected", "IndianRupee", a.paid, b.paid, "Payments received"],
    ["Outstanding", "Clock3", a.closing, null, "As of " + pretty(end)],
  ];
  return (
    "<div class=metrics>" +
    arr
      .map(([title, icon, num, base, note], i) => {
        let diff = base ? Math.round(((num - base) / base) * 100) : 0;
        return card(
          row("<span class=tile>" + I(icon, 19) + "</span>" + title) +
            "<div class=value>" +
            (i || !home ? money(num) : num) +
            "</div>" +
            (home ? sparkline(i) : "") +
            "<small>" +
            (base
              ? '<span class="delta ' +
                (diff < 0 ? "neg" : "") +
                '">' +
                I(diff < 0 ? "ArrowDownRight" : "ArrowUpRight", 13) +
                Math.abs(diff) +
                "%</span> vs prior period"
              : note) +
            "</small>",
          "metric " + ["purple", "blue", "green", "orange"][i],
        ).replace(
          '<section class="card',
          home
            ? '<section role="button" tabindex="0" onclick="openMetric(' +
                i +
                ')" onkeydown="if(event.key===\'Enter\')this.click()" class="card kpi-button'
            : '<section class="card',
        );
      })
      .join("") +
    "</div>"
  );
}
function buckets() {
  let n = Math.round((dObj(end) - dObj(start)) / 86400000) + 1,
    k = Math.min(n, 10);
  return Array.from({ length: k }, (_, i) => {
    let a = offset(start, Math.floor((i * n) / k)),
      b = offset(start, Math.floor(((i + 1) * n) / k) - 1),
      t = totals(movements(a, b));
    return {
      ...t,
      a,
      b,
      visits: appts.filter(
        (x) =>
          x.branch == branch &&
          between(x, a, b) &&
          x.status != "Cancelled" &&
          (billDoc == "All providers" || x.doc == billDoc),
      ).length,
      closing: totals(movements("", b)).net,
    };
  });
}
function curve(values, w, h, max) {
  let dx = w / (values.length - 1),
    y = (v) => h - (h * v) / max;
  if (values.length == 1) return "M0 " + y(values[0]) + "H" + w;
  return (
    "M0 " +
    y(values[0]) +
    values
      .slice(1)
      .map(
        (v, i) =>
          " C" +
          (i + 0.45) * dx +
          " " +
          y(values[i]) +
          " " +
          (i + 0.55) * dx +
          " " +
          y(v) +
          " " +
          (i + 1) * dx +
          " " +
          y(v),
      )
      .join("")
  );
}
function sparkline(i) {
  let v = buckets().map((x) => x[["visits", "billed", "paid", "closing"][i]]),
    d = curve(v, 100, 32, Math.max(...v, 1));
  return `<svg viewBox="-2 -3 104 43" class=spark><defs><linearGradient id="s${i}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".2"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${d}V41H0Z" fill="url(#s${i})"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>`;
}
function graph() {
  let data = buckets(),
    max =
      Math.ceil(
        Math.max(1, ...data.flatMap((x) => [x.billed, x.paid])) / 4000,
      ) * 4000;
  let paths = ["billed", "paid"]
    .map((k, i) => {
      let d = curve(
          data.map((x) => x[k]),
          600,
          150,
          max,
        ),
        c = i ? "#10ac8b" : "#6951e7";
      return `<path d="${d}V150H0Z" fill="url(#shade${i})"/><path d="${d}" stroke="${c}" stroke-width="2.6" vector-effect="non-scaling-stroke" fill="none"/>`;
    })
    .join("");
  let xx = (i) => (data.length == 1 ? 50 : (i * 100) / (data.length - 1));
  return card(
    spread(
      "<h2>Billing overview</h2>",
      '<div class=legend><span><i style="background:#6951e7"></i>Billed</span><span><i style="background:#10ac8b"></i>Collected</span></div>',
    ) +
      `<div class=trend><svg viewBox="0 0 600 150" preserveAspectRatio="none"><defs>${["#6951e7", "#10ac8b"].map((c, i) => '<linearGradient id="shade' + i + '" x2="0" y2="1"><stop stop-color="' + c + '" stop-opacity=".14"/><stop offset="1" stop-color="' + c + '" stop-opacity=".01"/></linearGradient>').join("")}</defs>${[0, 1, 2, 3, 4].map((i) => '<path stroke="#e4e7f1" stroke-dasharray="4 4" d="M0 ' + i * 37.5 + 'h600"/>').join("")}${paths}${data.map((x, i) => `<g class=hoverpoint><title>${shortDate(x.a)}${x.b != x.a ? " – " + shortDate(x.b) : ""} · Billed ${money(x.billed)} · Collected ${money(x.paid)}</title><rect x="${xx(i) * 6 - 260 / data.length}" width="${520 / data.length}" height="150" fill="transparent"/><path d="M${xx(i) * 6} 0v150" stroke="#a9a6ce" stroke-dasharray="4 4"/><circle cx="${xx(i) * 6}" cy="${150 - (150 * x.billed) / max}" r="5" fill="#6951e7" stroke="white" stroke-width="2"/></g>`).join("")}</svg>` +
      [0, 1, 2, 3, 4]
        .map(
          (i) =>
            '<span class=y style="top:calc(7px + ' +
            i * 45.5 +
            'px)">₹' +
            (i == 4 ? "0" : (max * (4 - i)) / 4000 + "k") +
            "</span>",
        )
        .join("") +
      data
        .map(
          (x, i) =>
            '<span class=x style="left:' +
            xx(i) +
            '%;white-space:nowrap">' +
            shortDate(x.a) +
            "</span>",
        )
        .join("") +
      "</div>",
    "graph",
  );
}
function dashboard() {
  return (
    figures(null, true) +
    "<div class=homegrid>" +
    graph() +
    followCard() +
    "</div>" +
    split(
      card(
        "<div class=sectionTop>" +
          spread(
            row(
              "<h2>" +
                (when == today
                  ? "Today’s appointments"
                  : shortDate(when) + " appointments") +
                "</h2><span class=count>" +
                list().length +
                "</span>",
            ),
            link("View schedule", "go(2)"),
          ) +
          "</div>" +
          agenda(true),
        "dash",
      ),
      stack(
        card(
          spread(
            row(
              "<h2>My tasks</h2><span class=count>" +
                tasks.filter((x) => !x[3]).length +
                "</span>",
            ),
            B(I("Plus"), "newTask()", "btn"),
          ) + taskList(),
        ) +
          card(
            '<img src="/tooth.svg" alt=""><h2>Daily huddle</h2><p>Review patient alerts and visit readiness.</p>' +
              B("Start huddle", "go(25)", "primary", "ClipboardCheck"),
            "hero",
          ),
      ),
    )
  );
}
function payment(type = "Payment") {
  let charge = type == "Charge";
  if (!charge) return collectSplit();
  form(
    charge ? "Add charge" : "Collect payment",
    choose() +
      input("Date", today, "date") +
      sel("Dentist", docs, billDoc) +
      input("Amount (₹)", charge ? "" : patient().balance || "", "number") +
      (charge
        ? input("Procedure")
        : sel("Method", ["Cash", "Card", "UPI", "Online link"])),
    (id, date, doc, v, method) => {
      let value = charge ? +v : -v;
      if (date > today) return "Use today or an earlier date.";
      if (
        !charge &&
        totals(movements("", date, +id, "All providers")).net + value < 0
      )
        return "Payment exceeds the balance on that date.";
      if (people[id].balance + value < 0)
        return "Payment exceeds the current balance.";
      transactions.unshift({ p: +id, date, branch, value, method, type, doc });
      p = +id;
      start = date < start ? date : start;
      end = date > end ? date : end;
      billDoc = "All providers";
      syncBalances();
    },
    charge ? "Record charge" : "Record payment",
  );
  D.querySelector("input[type=date]").max = today;
  if (!charge)
    D.querySelector("select").onchange = (e) => {
      D.querySelector("input[type=number]").value =
        people[e.target.value].balance || "";
    };
}
function exportData(h, a, fileName) {
  const csv = [h.split("|"), ...a]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[=+@-]/, "'")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  saveBlob(
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    "InfiDental-" + (fileName || start + "-" + end) + ".csv",
  );
}
function ledger(id = null) {
  let a = financials(id),
    h = "Date|Patient|Doctor|How Paid / Service|Billed|Paid",
    rows = a.t.map((x) => [
      x.date,
      people[x.p].name,
      x.doc,
      x.value < 0 ? "Paid via " + x.method : x.method,
      Math.max(0, x.value),
      Math.max(0, -x.value),
      x.value < 0 ? x.method : "",
    ]);
  const modeTotals = {};
  a.t.forEach((x) => {
    if (x.value < 0) {
      const m = x.method || "Other";
      modeTotals[m] = (modeTotals[m] || 0) + -x.value;
    }
  });
  const modeSummary = Object.entries(modeTotals)
    .map(([m, amt]) => esc(m) + ": " + money(amt))
    .join(" · ");
  window.exportLedger = () =>
    exportData(
      h,
      rows
        .map((r) => r.slice(0, 6))
        .concat([
          ["", "", "", "Total", a.billed, a.paid],
          ["", "", "", "Closing balance", a.closing, ""],
        ]),
    );
  return (
    table(
      h,
      rows.map(([d, n, doc, s, c, v, mode]) => [
        pretty(d),
        esc(n),
        doc,
        mode ? pill(mode) : esc(s),
        c ? money(c) : "—",
        v ? '<b style="color:#008667">' + money(v) + "</b>" : "—",
      ]),
    ) +
    "<div class=pad>" +
    spread(
      "<b>" +
        rows.length +
        " transactions</b>" +
        (modeSummary ? "<br><small>Payment breakdown: " + modeSummary + "</small>" : ""),
      tools(
        "<b>Total billed " +
          money(a.billed) +
          " · Paid " +
          money(a.paid) +
          "</b>",
      ),
    ) +
    "</div>"
  );
}
function billing() {
  let a = patient(),
    id = page == 12 ? p : null,
    scoped = tab == 2 ? p : id;
  return (
    heading(
      page == 12 ? "Patient billing" : "Billing & payments",
      B("Add charge", "payment('Charge')", "btn", "Plus") +
        B("Collect payment", "payment()", "primary", "IndianRupee"),
    ) +
    tabs(["Transactions", "Payment plans", "Statements", "Wallet"]) +
    (tab == 0 || tab == 2 ? rangeBar() + figures(scoped) : "") +
    card(
      stack(
        spread(
          scoped == null && tab == 0
            ? "<h2>Clinic transactions</h2>"
            : person(p, "Current balance · " + money(a.balance)),
          tools(
            (page == 13 && tab ? B("Switch patient", "paySelect()") : "") +
              (tab == 0 || tab == 2
                ? B("Download PDF", "downloadLedgerPdf()", "primary", "FileDown") +
                  B("Export CSV", "exportLedger()", "btn", "Download") +
                  B("Print", "printLedger()", "btn", "Printer")
                : ""),
          ),
        ) +
          (tab == 0 || tab == 2
            ? "<div id=ledger>" + ledger(scoped) + "</div>"
            : tab == 1
              ? add("Payment plan", "installments()") +
                table(
                  "Patient|Monthly amount|Months",
                  inst
                    .filter((x) => x.p == p)
                    .map((x) => [person(p), money(x.v), x.n]),
                )
              : stack(
                  "<p>Demo wallet · " +
                    (a.wallet ? "Visa •••• 1042" : "No payment method") +
                    "</p>" +
                    B(
                      a.wallet ? "Remove demo card" : "Add demo card",
                      "patient().wallet=!patient().wallet;render()",
                    ),
                )),
      ),
    )
  );
}
function downloadLedgerPdf() {
  if (typeof pdfBlob !== "function" || typeof saveBlob !== "function") {
    toast("PDF generator unavailable");
    return;
  }
  const id = page == 12 || tab == 2 ? p : null;
  const a = financials(id);
  const clinicName =
    (typeof defaults !== "undefined" && defaults.clinic[branch]) ||
    "Dr. Shadab Hashmi Dental Clinic";
  const clinicAddr =
    (typeof defaults !== "undefined" && defaults.address[branch]) || "";
  const clinicPhone =
    (typeof defaults !== "undefined" && defaults.contact[branch]) || "";

  const modeTotals = {};
  a.t.forEach((x) => {
    if (x.value < 0) {
      const m = x.method || "Other";
      modeTotals[m] = (modeTotals[m] || 0) + -x.value;
    }
  });
  const modeStr = Object.entries(modeTotals)
    .map(([m, amt]) => m + ": " + money(amt))
    .join("   ·   ");

  const pages = [];
  const ink = "#172846",
    purple = "#5f42d9",
    gray = "#52617a";
  let c, ctx, y;
  const setFont = (size, bold) => {
    ctx.font = (bold ? "650 " : "420 ") + size + "px Inter, sans-serif";
  };
  const drawTxt = (t, x, Y, size = 13, bold = false, color = ink) => {
    setFont(size, bold);
    ctx.fillStyle = color;
    ctx.fillText(String(t), x, Y);
  };
  const drawLine = (Y) => {
    ctx.fillStyle = "#dae0ec";
    ctx.fillRect(46, Y, 702, 1);
  };
  const startPage = () => {
    c = document.createElement("canvas");
    c.width = 1588;
    c.height = 2246;
    pages.push(c);
    ctx = c.getContext("2d");
    ctx.scale(2, 2);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 794, 1123);
    ctx.fillStyle = "#1c2947";
    ctx.fillRect(0, 0, 794, 9);
    ctx.fillStyle = purple;
    ctx.fillRect(0, 0, 194, 9);
    drawTxt(clinicName, 46, 48, 20, true, ink);
    drawTxt("BILLING & PAYMENT STATEMENT", 525, 46, 12, true, purple);
    if (clinicAddr || clinicPhone) {
      drawTxt(
        [clinicAddr, clinicPhone].filter(Boolean).join("  ·  ").slice(0, 96),
        46,
        68,
        11,
        false,
        gray,
      );
    }
    drawLine(82);
    y = 108;
  };
  const ensureSpace = (h) => {
    if (y + h > 1000) {
      startPage();
      drawTableHeader();
    }
  };
  const drawTableHeader = () => {
    ctx.fillStyle = "#f3f4fa";
    ctx.fillRect(46, y, 702, 26);
    ctx.strokeStyle = "#dfe4ef";
    ctx.strokeRect(46, y, 702, 26);
    drawTxt("Date", 54, y + 17, 11, true, gray);
    drawTxt("Patient", 140, y + 17, 11, true, gray);
    drawTxt("Doctor", 295, y + 17, 11, true, gray);
    drawTxt("Service / How Paid", 420, y + 17, 11, true, gray);
    drawTxt("Billed", 605, y + 17, 11, true, gray);
    drawTxt("Paid", 680, y + 17, 11, true, gray);
    y += 32;
  };

  startPage();
  const scopeTitle =
    id != null
      ? "Patient: " + people[id].name + " (#" + (1001 + id) + ")"
      : billPatient !== "All patients"
        ? "Patient: " + people[Number(billPatient)].name + " (#" + (1001 + Number(billPatient)) + ")"
        : "All Clinic Transactions · " + places[branch];
  drawTxt(scopeTitle, 46, y, 16, true, ink);
  y += 22;
  drawTxt(
    "Period: " +
      pretty(start) +
      " to " +
      pretty(end) +
      "   ·   Doctor: " +
      billDoc +
      "   ·   Service/Mode: " +
      billService +
      "   ·   Type: " +
      billType,
    46,
    y,
    12,
    false,
    gray,
  );
  y += 20;

  ctx.fillStyle = "#f7f8fc";
  ctx.fillRect(46, y, 702, modeStr ? 72 : 48);
  ctx.strokeStyle = "#e1e5ef";
  ctx.strokeRect(46, y, 702, modeStr ? 72 : 48);
  drawTxt("Opening: " + money(a.opening), 60, y + 28, 13, true, ink);
  drawTxt("Total Billed: " + money(a.billed), 230, y + 28, 13, true, ink);
  drawTxt("Total Paid: " + money(a.paid), 410, y + 28, 13, true, "#078266");
  drawTxt("Closing: " + money(a.closing), 580, y + 28, 13, true, purple);
  if (modeStr) {
    drawTxt("How Paid: " + modeStr.slice(0, 95), 60, y + 54, 11, false, gray);
  }
  y += (modeStr ? 72 : 48) + 18;

  drawTableHeader();
  if (!a.t.length) {
    drawTxt("No transactions match the selected date range and filters.", 54, y + 18, 13, false, gray);
    y += 30;
  } else {
    a.t.forEach((x) => {
      ensureSpace(28);
      const billed = x.value > 0 ? money(x.value) : "—";
      const paidAmt = x.value < 0 ? money(-x.value) : "—";
      const desc = x.value < 0 ? "Paid via " + x.method : x.method;
      drawTxt(pretty(x.date), 54, y + 15, 11, false, ink);
      drawTxt(String(people[x.p]?.name || "").slice(0, 22), 140, y + 15, 11, true, ink);
      drawTxt(String(x.doc || "").slice(0, 18), 295, y + 15, 11, false, gray);
      drawTxt(String(desc || "").slice(0, 26), 420, y + 15, 11, false, x.value < 0 ? "#078266" : ink);
      drawTxt(billed, 605, y + 15, 11, false, ink);
      drawTxt(paidAmt, 680, y + 15, 11, x.value < 0, x.value < 0 ? "#078266" : gray);
      ctx.fillStyle = "#eceff6";
      ctx.fillRect(46, y + 22, 702, 1);
      y += 25;
    });
  }

  pages.forEach((pg, idx) => {
    ctx = pg.getContext("2d");
    drawLine(1030);
    drawTxt(
      "Generated " + pretty(today) + "  ·  " + a.t.length + " transactions",
      46,
      1060,
      11,
      false,
      gray,
    );
    drawTxt("Page " + (idx + 1) + " of " + pages.length, 670, 1060, 11, false, gray);
  });

  saveBlob(
    pdfBlob(pages),
    "InfiDental-Billing-" + start + "-to-" + end + ".pdf",
  );
  toast("Downloaded billing statement PDF");
}
function printLedger() {
  let id = page == 12 || tab == 2 ? p : null,
    a = financials(id);
  $("#printout").innerHTML =
    "<div class=printledger><h1>InfiDental · " +
    places[branch] +
    "</h1><h2>" +
    (id == null ? "Clinic ledger" : esc(patient().name)) +
    "</h2><p>" +
    pretty(start) +
    " – " +
    pretty(end) +
    " · " +
    billDoc +
    "</p><p>Opening " +
    money(a.opening) +
    " · Billed " +
    money(a.billed) +
    " · Received " +
    money(a.paid) +
    " · Closing " +
    money(a.closing) +
    "</p>" +
    $("#ledger").innerHTML +
    "</div>";
  printOnly();
}
function reports() {
  let a = financials(),
    vis = appts.filter(
      (x) =>
        between(x, start, end) &&
        x.branch == branch &&
        x.status != "Cancelled" &&
        (billDoc == "All providers" || x.doc == billDoc),
    ),
    r = [...new Set(a.t.map((x) => x.date))].map((d) => {
      let t = totals(a.t.filter((x) => x.date == d));
      return [d, t.billed, t.paid, t.net];
    }),
    h = "Date|Billed (₹)|Collected (₹)|Net change (₹)";
  if (tab == 1) {
    h = "Dentist|Visits|Billed (₹)|Collected (₹)";
    r = docs
      .filter((d) => billDoc == "All providers" || d == billDoc)
      .map((d) => {
        let t = totals(a.t.filter((x) => x.doc == d));
        return [d, vis.filter((x) => x.doc == d).length, t.billed, t.paid];
      });
  }
  if (tab == 2) {
    h = "Date|Patient|Treatment|Dentist|Status";
    r = vis.map((x) => [x.date, people[x.p].name, x.service, x.doc, x.status]);
  }
  if (tab == 3) {
    h = "Due date|Patient|Reason|Dentist|Status";
    r = follows
      .filter(
        (x) =>
          between(x, start, end) &&
          x.branch == branch &&
          (billDoc == "All providers" || x.doc == billDoc),
      )
      .map((x) => [x.date, people[x.p].name, x.reason, x.doc, due(x)]);
  }
  if (tab == 4) {
    h = "Patient|Opening (₹)|Billed (₹)|Paid (₹)|Closing (₹)";
    r = people
      .map((x, i) => {
        let v = financials(i);
        return [x.name, v.opening, v.billed, v.paid, v.closing];
      })
      .filter((x) => x.slice(1).some(Boolean));
  }
  if (tab == 5) {
    h = "Age at end date|Patients|Amount due (₹)";
    let bands = ["0–30 days", "31–60 days", "61–90 days", "Over 90 days"].map(
      (n) => [n, new Set(), 0],
    );
    people.forEach((x, i) => {
      let tx = movements("", end, i),
        credit = totals(tx).paid;
      tx.filter((t) => t.value > 0)
        .sort((a, b) => a.date.localeCompare(b.date))
        .forEach((t) => {
          let used = Math.min(credit, t.value);
          credit -= used;
          if (t.value <= used || t.date < start) return;
          let age = Math.round((dObj(end) - dObj(t.date)) / 86400000),
            g = bands[age <= 30 ? 0 : age <= 60 ? 1 : age <= 90 ? 2 : 3];
          g[1].add(i);
          g[2] += t.value - used;
        });
    });
    r = bands.map(([n, ids, v]) => [n, ids.size, v]);
  }
  if (tab == 6) {
    h = "Decision|Plans|Total estimate (₹)";
    let plansByStatus = people
      .flatMap((x) => x.plans || [])
      .filter(
        (x) =>
          between(x, start, end) &&
          x.branch == branch &&
          (billDoc == "All providers" || x.doc == billDoc),
      );
    r = ["Draft", "Accepted", "Referred", "Declined"].map((s) => {
      let z = plansByStatus.filter((x) => x.status == s);
      return [
        s,
        z.length,
        z.flatMap((x) => x.items).reduce((n, v) => n + Number(v[1]), 0),
      ];
    });
  }
  if (tab == 7) {
    h = "Date|Patient|Procedure|Dentist";
    r = vis
      .filter((x) => x.status == "Completed")
      .map((x) => [x.date, people[x.p].name, x.service, x.doc]);
  }
  window.exportRows = () => exportData(h, r);
  return (
    heading("Reports", B("Export CSV", "exportRows()", "primary", "Download")) +
    rangeBar() +
    figures() +
    tabs([
      "Daily billing",
      "Dentists",
      "Appointments",
      "Follow-ups",
      "Patient balances",
      "A/R aging",
      "Case acceptance",
      "Completed visits",
    ]) +
    (tab == 5
      ? "<p>Unpaid charges raised in this period, aged at the end date. Payments are applied to the oldest charges first.</p>"
      : "") +
    card(
      table(
        h,
        r.map((a) => a.map(esc)),
      ),
      "",
    )
  );
}
function openMetric(i) {
  if (i === 0) go(21, 2);
  else if (i === 3) go(21, 4);
  else go(13);
}
