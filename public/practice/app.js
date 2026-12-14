const $ = (q) => document.querySelector(q),
  D = $("#practice-drawer"),
  main = $("#practice-content"),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  I = (k, n = 18) =>
    `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[k]}</svg>`,
  B = (t, a, c = "btn", i = "") =>
    `<button type=button class="${c}" onclick="${a}">${i ? I(i, 17) : ""}${t}</button>`,
  add = (t, a) => B(t, a, "primary", "Plus"),
  link = (t, a) => B(t, a, "link"),
  card = (s, c = "pad") => `<section class="card ${c}">${s}</section>`,
  row = (s) => '<div class="row">' + s + "</div>",
  tools = (s) => '<div class="tools">' + s + "</div>",
  stack = (s) => '<div class="stack">' + s + "</div>",
  spread = (a, b) => '<div class="spread"><div>' + a + "</div>" + b + "</div>",
  split = (a, b) => '<div class="split">' + a + b + "</div>",
  heading = (t, b = "", sub = "") =>
    `<div class=title><div><h1>${t}</h1>${sub ? "<p>" + sub + "</p>" : ""}</div>${tools(b)}</div>`,
  pill = (t) =>
    `<span class="pill ${/Completed|Paid|Confirmed|Signed|Active|Approved|Ready|Received|Accepted|Resolved|Delivered/.test(t) ? "green" : /Pending|Waiting|Due|Review|Sent|Requested/.test(t) ? "orange" : /Checked in|Scheduled|In progress|Booked/.test(t) ? "blue" : /In chair|Planned/.test(t) ? "purple" : ""}">${t}</span>`,
  money = (n) => "₹" + Number(n).toLocaleString("en-IN"),
  colors = ["purple", "blue", "green", "orange", "pink"];
const names =
    "Dashboard|Patients|Schedule|Digital forms|Dental chart|Perio chart|Treatment plans|Clinical notes|Imaging|Lab cases|Documents|Prescriptions|Billing|Billing & payments|Insurance|Messages|Automations|Patient portal|Online booking|Marketing|Master data|Reports|Settings|AI tools|Follow-ups|Daily huddle|Patient overview".split(
      "|",
    ),
  ico =
    "LayoutDashboard Users CalendarDays ClipboardList Stethoscope Activity ListChecks NotebookPen ScanLine FlaskConical FolderOpen Pill Receipt Wallet ShieldCheck MessageSquare CalendarClock CircleUserRound Globe Megaphone Settings ChartNoAxesCombined Settings Sparkles CalendarClock ClipboardCheck CircleUserRound".split(
      " ",
    ),
  groups = {
    Workspace: [0, 1, 11, 24],
    Finance: [13, 14],
    Engagement: [18],
    Practice: [20, 23],
  },
  places = ["Mumbra, Thane", "Andheri"],
  docs = ["Dr. Shadab Hashmi", "Dr. S. Rao", "Dr. K. Patel"],
  people =
    "Aarav Sharma|Priya Kapoor|Rohan Verma|Sneha Iyer|Kabir Khan|Ananya Joshi|Arjun Nair|Meera Desai|Vikram Shah|Sara Ali|Neel Rao|Diya Gupta|Ishaan Das|Riya Singh|Dev Patel|Aditya Jain|Zoya Sheikh|Ravi Roy|Asha Kumar|Sam Paul|Karan Soni|Varun Kumar|Tara Seth|Simran Gill"
      .split("|")
      .map((name, i) => ({
        name,
        phone: "+91 00000 00" + (100 + i),
        birth: 1992 + (i % 12) + "-05-11",
        alert: i % 4 ? "None recorded" : "Latex allergy",
        balance: i % 3 ? 1500 : 3200,
      })),
  services = [
    "Dental cleaning",
    "Root canal",
    "Consultation",
    "Teeth whitening",
    "Crown fitting",
    "Follow-up",
    "Dental filling",
    "Orthodontics",
  ],
  statuses = [
    "Completed",
    "In chair",
    "Checked in",
    "Confirmed",
    "Waiting",
    "Confirmed",
    "Scheduled",
  ],
  tasks = [
    ["Review lab cases", "2 cases due today", 9],
    ["Sign clinical notes", "3 unsigned notes", 7],
    ["Follow up on payments", "4 pending payments", 13],
    ["Review booking requests", "2 new requests", 18],
  ],
  date = new Date(),
  day = (offset = 0) => {
    let d = new Date(date);
    d.setDate(d.getDate() + offset);
    return d;
  },
  iso = (d) =>
    [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, 0),
      String(d.getDate()).padStart(2, 0),
    ].join("-"),
  fmt = (d) =>
    d.toLocaleDateString("en-US", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  clock = (t) => {
    let [h, m] = t.split(":");
    return (h % 12 || 12) + ":" + m + (h < 12 ? " AM" : " PM");
  },
  time = (n) =>
    String(9 + Math.floor(n / 2)).padStart(2, "0") + (n % 2 ? ":30" : ":00");
let page = 0,
  p = 0,
  tab = 0,
  branch = 0,
  when = iso(date),
  insurance = false,
  ai = false,
  privacy = false,
  provider = "All providers",
  tooth = 14,
  primary = false,
  filter = "",
  timer,
  period = 0;
let appts = [-1, 0, 1].flatMap((o) =>
  people
    .slice(0, o ? 10 : 24)
    .map((_, i) => ({
      id: (o + 1) * 24 + i,
      p: i,
      date: iso(day(o)),
      t: time(i < 16 ? i : i - 9),
      service: services[(i < 16 ? i : i + 3) % 8],
      doc: docs[(i + Math.floor(i / 16) * 2) % 3],
      room: 1 + ((i + Math.floor(i / 16) * 2) % 3),
      status:
        o < 0 ? "Completed" : o ? "Confirmed" : statuses[i] || "Scheduled",
      branch: 0,
    })),
);
people[0].entries = [
  { t: 3, tag: "Completed", s: "O", note: "Sample restoration" },
  { t: 11, tag: "Planned", s: "M", note: "Review at next visit" },
  { t: 19, tag: "Watch", s: "B", note: "Review" },
  { t: 30, tag: "Completed", s: "O", note: "Sample restoration" },
];
const patient = () => people[p],
  avatar = (i) =>
    `<span class="avatar ${colors[[0, 4, 1, 3, 2][i % 5]]}">${esc(
      people[i].name
        .split(" ")
        .map((x) => x[0])
        .slice(0, 2)
        .join("")
        .toUpperCase(),
    )}</span>`,
  person = (i, sub = "") =>
    `<div class=person>${avatar(i)}<div><b>${esc(people[i].name)}</b>${sub ? "<br><small>" + esc(sub) + "</small>" : ""}</div></div>`,
  go = (i, j = 0) => {
    D.close();
    if (i === 11 && j !== -1) {
      visitPatient = null;
      patientQuery = "";
      pickerMode = 0;
    }
    if (i === 11) j = 0;
    page = i;
    tab = j;
    filter = "";
    if (innerWidth <= 1020) document.body.classList.remove("narrow");
    render();
    window.scrollTo(0, 0);
  },
  pick = (i, n = 26) => {
    p = i;
    go(n);
  },
  toast = (t) => {
    clearTimeout(timer);
    $("#practice-toast").textContent = t;
    timer = setTimeout(() => ($("#practice-toast").textContent = ""), 3000);
  },
  modal = (t, s) => {
    D.className = "";
    D.innerHTML =
      spread(
        "<h2>" + t + "</h2>",
        B(I("X"), "D.close()", "").replace(
          "<button",
          "<button aria-label=Close",
        ),
      ) +
      "<br>" +
      s;
    D.setAttribute("aria-label", t.replace(/<[^>]*>/g, ""));
    if (!D.open) D.showModal();
    D.scrollTop = 0;
  },
  input = (l, v = "", type = "text") =>
    `<label>${l}<input required type="${type}" value="${esc(v)}" ${type == "number" ? 'min="1" step=".01"' : ""}></label>`,
  options = (a, v) =>
    a
      .map((x, i) => `<option ${x == v ? "selected" : ""}>${esc(x)}</option>`)
      .join(""),
  sel = (l, a, v) => `<label>${l}<select>${options(a, v)}</select></label>`,
  choose = () =>
    `<label>Patient<select>${people.map((x, i) => `<option value="${i}" ${p == i ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>`,
  area = (l, v = "") =>
    `<label>${l}<textarea required>${esc(v)}</textarea></label>`;
function form(t, s, fn, action = "Save") {
  modal(
    t,
    "<form>" +
      s +
      '<small>Demo only · Use fictional details</small><p id=warn style="color:#ac3434"></p><button class=primary>' +
      action +
      "</button></form>",
  );
  formSuggestions();
  D.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    let a = [...D.querySelectorAll("input,select,textarea")].map((x) =>
      x.value.trim(),
    );
    if (a.includes(""))
      return ($("#warn").textContent = "Complete all fields.");
    let err = fn(...a);
    if (err) return ($("#warn").textContent = err);
    D.close();
    render();
    toast("Updated in this preview");
  };
}
function table(head, rows, action = "", cl = "responsive") {
  let h = head.split("|");
  return (
    '<div class=scroll><table class="' +
    cl +
    '"><thead><tr>' +
    h.map((t) => "<th>" + t + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r, i) =>
          `<tr ${action ? 'tabindex=0 onkeydown="if(event.key===\'Enter\')this.click()" onclick="' + action + "(" + i + ')"' : ""}>` +
          r
            .map((s, j) => '<td data-key="' + h[j] + '">' + s + "</td>")
            .join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table>" +
    (!rows.length
      ? "<center class=pad>No entries for this view</center>"
      : "") +
    "</div>"
  );
}
// Report client state to the React workspace. Feature modules retain their own DOM.
function nav() {
  window.infiDental.snapshot = {
    page,
    unread,
    clinic: places[branch],
    start,
    end,
    provider: billDoc,
    providers: docs,
    range: [1, 7, 30].find((n) => start === at(1 - n) && end === today) || 0,
    menu: Object.entries(groups).map(([name, ids]) => ({
      name,
      items: ids
        .filter(enabled)
        .map((id) => ({ id, label: names[id], icon: ico[id] })),
    })),
  };
  window.dispatchEvent(new Event("infidental:render"));
}
const enabled = (i) => (i == 14 ? insurance : i == 23 ? ai : true);
function search() {
  modal(
    "Quick search",
    '<input style="width:100%" placeholder="Patient, phone or module" oninput="results(this.value)"><div id=results></div>',
  );
  results("");
  D.querySelector("input").focus();
}
function results(q) {
  let match = (s) => s.toLowerCase().includes(q.toLowerCase());
  $("#results").innerHTML =
    "<p>Patients</p>" +
    people
      .map((x, i) =>
        match(x.name + x.phone) ? B(person(i), "pick(" + i + ")", "") : null,
      )
      .filter(Boolean)
      .slice(0, 5)
      .join("") +
    "<p>Modules</p>" +
    names
      .map((x, i) =>
        enabled(i) && (i < 4 || i > 10) && match(x)
          ? B(x, "go(" + i + ")", "", ico[i])
          : "",
      )
      .join("");
}
function locationMenu() {
  modal(
    "Choose clinic",
    places
      .map((v, i) =>
        B(
          v + " Clinic",
          "branch=" + i + ";go(0)",
          i == branch ? "on" : "",
          "Building2",
        ),
      )
      .join(""),
  );
}
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key == "k") {
    e.preventDefault();
    search();
  }
});
main.onclick = (e) => {
  if (innerWidth <= 1020) document.body.classList.remove("narrow");
};
const list = () =>
    appts
      .filter(
        (a) =>
          a.date == when &&
          a.branch == branch &&
          a.status != "Cancelled" &&
          (provider == "All providers" || a.doc == provider),
      )
      .sort((a, b) => a.t.localeCompare(b.t)),
  dateBtn = () =>
    B(
      fmt(new Date(when + "T12:00")) + I("ChevronDown", 14),
      "changeDay()",
      "btn",
      "CalendarDays",
    ),
  bookBtn = () => add("New appointment", "book()");
function changeDay() {
  form(
    "Choose date",
    input("Date", when, "date"),
    (v) => {
      when = v;
    },
    "Show date",
  );
}
function shift(n) {
  when = iso(new Date(new Date(when + "T12:00").getTime() + 86400000 * n));
  render();
}
function taskList() {
  return tasks
    .map(
      ([n, s, i, d], j) =>
        `<div class="row task"><input type=checkbox aria-label="${esc(n)}" ${d ? "checked" : ""} onchange="tasks[${j}][3]=this.checked;render()"><button style="padding:0;display:block;text-align:left" onclick="go(${i})"><b>${esc(n)}</b><br><small>${s}</small></button></div>`,
    )
    .join("");
}
function taskModal() {
  modal("Tasks & reminders", taskList() + add("Add task", "newTask()"));
}
function newTask() {
  form(
    "Add task",
    input("Task") +
      sel(
        "Related module",
        names.filter((_, i) => enabled(i)),
      ),
    (t, m) => {
      tasks.push([t, m, names.indexOf(m)]);
    },
  );
}
function agenda(short = false, huddle = false) {
  let a = list().slice(0, short ? 7 : 999);
  window.openVisit = (i) => book(a[i].id);
  return table(
    "Time|Patient|Treatment|" +
      (huddle ? "Readiness" : "Dentist") +
      "|Status" +
      (!short && !huddle ? "|Payment" : ""),
    a.map((x) => [
      clock(x.t),
      privacy ? "Patient " + (x.p + 1) : person(x.p),
      esc(x.service),
      huddle ? pill(x.p % 3 ? "Ready" : "Pending form") : x.doc,
      pill(x.status),
      ...(!short && !huddle ? [appointmentAmount(x)] : []),
    ]),
    "openVisit",
    short ? "" : "responsive",
  )
    .replaceAll(
      /<(td|th) data-key="Dentist"/g,
      '<$1 class=optional data-key="Dentist"',
    )
    .replace("<th>Dentist", "<th class=optional>Dentist");
}
const tabs = (a) =>
    "<div class=tabs>" +
    a
      .map((t, i) => B(t, "tab=" + i + ";render()", i == tab ? "on" : ""))
      .join("") +
    "</div>",
  ptabs = [26, 11, 12, 15],
  banner = () =>
    card(
      spread(
        person(p, "ID " + (1001 + p) + "  ·  " + patient().phone),
        tools(
          '<span style="color:#ae581f">' +
            esc(patient().alert) +
            "</span>" +
            B("Switch patient", "paySelect()"),
        ),
      ),
    ) +
    "<br><div class=tabs>" +
    ptabs
      .map((i) =>
        B(
          i == 26 ? "Overview" : names[i],
          i == 11 ? "selectVisit(p)" : "go(" + i + ")",
          page == i ? "on" : "",
        ),
      )
      .join("") +
    "</div>",
  prov = () =>
    `<select onchange="provider=this.value;render()">${options(["All providers", ...docs], provider)}</select>`;
let wait = [4, 7],
  requests = [3, 5].map((p, i) => ({
    p,
    date: iso(day(1)),
    t: time(i + 12),
    service: services[i],
    doc: docs[i],
    room: i + 1,
    status: "Requested",
    branch: 0,
  })),
  checks = [
    "Sign remaining notes",
    "Review unbilled visits",
    "Reconcile payments",
    "Check outstanding consent forms",
  ];
function schedule(h = false) {
  let a = list(),
    ds = docs.filter((x) => provider == "All providers" || x == provider);
  return (
    heading(
      names[page],
      tools(
        B("Today", "when=iso(date);render()") +
          B(I("ChevronLeft"), "shift(-1)") +
          dateBtn() +
          B(I("ChevronRight"), "shift(1)") +
          bookBtn(),
      ),
    ) +
    tabs(
      h
        ? ["Patient readiness", "End of day"]
        : ["Agenda", "Chair calendar", "ASAP waitlist", "Find a slot"],
    ) +
    card(
      spread(
        prov(),
        B(privacy ? "Show names" : "Privacy mode", "privacy=!privacy;render()"),
      ) +
        "<br>" +
        (h
          ? tab
            ? checks
                .map(
                  (x, i) =>
                    '<div class="row task"><input type=checkbox ' +
                    (done[i] ? "checked" : "") +
                    ' onchange="done[' +
                    i +
                    ']=this.checked">' +
                    x +
                    "</div>",
                )
                .join("")
            : agenda(false, true)
          : tab == 0
            ? agenda()
            : tab == 2
              ? add("Add to waitlist", "waitAdd()") +
                table(
                  "Patient|Action",
                  wait.map((i) => [
                    person(i),
                    link(
                      "Book visit",
                      "book(null,undefined,undefined,false,null," + i + ")",
                    ) +
                      link(
                        "Remove",
                        "wait.splice(" + wait.indexOf(i) + ",1);render()",
                      ),
                  ]),
                )
              : table(
                  "Time|" + ds.join("|"),
                  Array.from({ length: 20 }, (_, i) => [
                    clock(time(i)),
                    ...ds.map((d) => {
                      let x = a.find((x) => x.t == time(i) && x.doc == d);
                      return x
                        ? tab == 3
                          ? "Busy"
                          : B(
                              (privacy ? "Booked" : esc(people[x.p].name)) +
                                " · Chair " +
                                x.room,
                              "book(" + x.id + ")",
                              "on",
                            )
                        : link(
                            "+ Available",
                            "book(null,'" +
                              time(i) +
                              "',docs[" +
                              docs.indexOf(d) +
                              "])",
                          );
                    }),
                  ]),
                )),
    )
  );
}
let done = [];
function waitAdd() {
  form("ASAP waitlist", choose(), (i) => {
    if (!wait.includes(+i)) wait.push(+i);
  });
}
let patientDate = "";
function shiftPatientDate(n) {
  let base = patientDate ? new Date(patientDate + "T12:00") : new Date();
  base.setDate(base.getDate() + n);
  patientDate = iso(base);
  render();
}
function directory() {
  return (
    heading(
      "Patients",
      tools(
        B("All dates", "patientDate='';render()", patientDate ? "btn" : "primary") +
          B("Today", "patientDate=iso(date);render()", patientDate == iso(date) ? "primary" : "btn") +
          B(I("ChevronLeft"), "shiftPatientDate(-1)") +
          '<input type=date aria-label="Filter by date" value="' +
          esc(patientDate) +
          '" onchange="patientDate=this.value;render()">' +
          B(I("ChevronRight"), "shiftPatientDate(1)") +
          prov() +
          add("New patient", "reg()"),
      ),
    ) +
    card(
      '<div class=spread style="margin-bottom:14px"><input placeholder="Search name or phone" style="width:min(420px,100%)" oninput="filter=this.value;directoryRows()">' +
        (patientDate
          ? "<small>Showing patients with visits on <b>" + pretty(patientDate) + "</b></small>"
          : "<small>Showing all patients</small>") +
        "</div><div id=directory></div>",
    )
  );
}
function directoryRows() {
  const visitMap = new Map();
  appts.forEach((a) => {
    if (
      a.branch == branch &&
      a.status != "Cancelled" &&
      (!patientDate || a.date == patientDate) &&
      (provider == "All providers" || a.doc == provider)
    ) {
      if (!visitMap.has(a.p)) visitMap.set(a.p, a);
    }
  });
  let ids = people
    .map((x, i) => i)
    .filter((i) => {
      const qMatch = (people[i].name + people[i].phone)
        .toLowerCase()
        .includes(filter.toLowerCase());
      if (!qMatch) return false;
      if (patientDate || provider != "All providers") return visitMap.has(i);
      return true;
    });
  window.openP = (j) => pick(ids[j]);
  $("#directory").innerHTML = ids.length
    ? table(
        "Patient|Record ID|Mobile|" +
          (patientDate ? "Visit & Doctor|" : "") +
          "Alerts|Total Paid|Balance",
        ids.map((i) => {
          const v = visitMap.get(i);
          const paidAmt =
            typeof totals === "function"
              ? totals(transactions.filter((t) => t.p == i && t.branch == branch)).paid
              : 0;
          const row = [
            person(i),
            "#" + (1001 + i),
            esc(people[i].phone),
          ];
          if (patientDate) {
            row.push(
              v
                ? clock(v.t) + " · " + esc(v.service) + "<br><small>" + esc(v.doc) + "</small>"
                : "—",
            );
          }
          row.push(
            esc(people[i].alert),
            '<b style="color:#078266">' + money(paidAmt) + "</b>",
            money(people[i].balance),
          );
          return row;
        }),
        "openP",
      )
    : "<p>No matching patients" +
      (patientDate ? " for " + pretty(patientDate) : "") +
      ".</p>";
}
function overview() {
  let a = patient();
  const ptTotals =
    typeof totals === "function"
      ? totals(transactions.filter((t) => t.p == p && t.branch == branch))
      : { billed: 0, paid: 0, net: a.balance };
  const pkgCount =
    typeof packages !== "undefined"
      ? packages.filter((x) => x.p == p).length
      : 0;
  const rxCount =
    typeof rxList !== "undefined"
      ? rxList.filter((x) => x.p == p && x.branch == branch).length
      : 0;
  const ptAppts = appts.filter((x) => x.p == p);
  window.editPtAppt = (j) => book(ptAppts[j].id);
  return (
    card(
      '<div class=pkgStats style="grid-template-columns:repeat(auto-fit,minmax(130px,1fr))">' +
        '<div class=pkgStat><small>Total Billed</small><b>' +
        money(ptTotals.billed) +
        "</b></div>" +
        '<div class=pkgStat><small>Total Paid Till Date</small><b style="color:#078266">' +
        money(ptTotals.paid) +
        "</b></div>" +
        '<div class=pkgStat><small>Outstanding</small><b style="color:' +
        (a.balance > 0 ? "#ab6309" : "#078266") +
        '">' +
        money(a.balance) +
        "</b></div>" +
        '<div class=pkgStat><small>Packages</small><b>' +
        pkgCount +
        "</b></div>" +
        '<div class=pkgStat><small>Prescriptions</small><b>' +
        rxCount +
        "</b></div>" +
        "</div>",
    ) +
    "<br>" +
    split(
      stack(
        card(
          spread("<h2>Visit & service history</h2>", bookBtn()) +
            table(
              "Date|Services|Doctor|Amount|Status",
              ptAppts.map((x) => [
                x.date,
                esc(x.service),
                esc(x.doc || docs[0]),
                typeof appointmentAmount === "function"
                  ? appointmentAmount(x)
                  : "—",
                pill(x.status),
              ]),
              "editPtAppt",
            ),
        ) +
          (typeof patientPackagesCard === "function"
            ? patientPackagesCard(p)
            : "") +
          (typeof patientRxHistoryCard === "function"
            ? patientRxHistoryCard(p)
            : ""),
      ),
      card(
      stack(
        spread("<h2>Patient details</h2>", link("Edit", "reg(true)")) +
          "<p>" +
          (a.title ? esc(a.title) + " · " : "") +
          (a.gender ? esc(a.gender) + " · " : "") +
          (a.birth ? "Born " + esc(a.birth) : a.age ? esc(a.age) + " " + esc(a.ageUnit || "Year") : "") +
          "<br>" +
          esc(a.phone) +
          " · " +
          (a.pref || "SMS") +
          (a.address ? "<br>" + esc(a.address) : "") +
          "<br>" +
          esc(a.alert || "None recorded") +
          "</p><h3>Outstanding · " +
          money(a.balance) +
          "</h3>" +
          B("Collect payment", "payment()", "primary") +
          B("Add follow-up", "editFollow()") +
          B("Write message", "go(15)"),
      ),
    ),
  )
  ));
}
function toothArt(i, flip) {
  let n = i % 16;
  n = Math.min(n, 15 - n);
  let shape =
    n < 3
      ? "M6 55Q1 50 6 34L4 9Q6 -1 11 7L19 30L24 8Q29 -1 31 9L30 35Q39 56 26 57Q19 54 14 57Z"
      : n < 5
        ? "M9 56Q2 50 9 32L14 7Q18 -2 21 7L26 33Q34 50 25 56Z"
        : "M9 56Q4 54 9 36L15 7Q18 0 21 7L26 36Q32 54 26 56Z";
  return `<svg style="transform:scaleY(${flip ? -1 : 1})" viewBox="0 0 36 60"><path fill="var(--bg,#f2f4f8)" stroke="currentColor" stroke-width="1.3" d="${shape}"/><path d="M9 39Q18 43 27 39M13 47L18 50L23 47" stroke="currentColor" opacity=".6" fill="none"/></svg>`;
}
function chart() {
  let entries = (patient().entries ??= []),
    n = primary ? 10 : 16;
  return split(
    card(
      stack(
        spread(
          "<h2>Tooth chart</h2>",
          B(
            primary ? "Baby teeth" : "Adult teeth",
            "primary=!primary;tooth=primary?'A':14;render()",
          ),
        ) +
          '<div class=scroll><div class=chart style="grid-template-columns:repeat(' +
          n +
          ',1fr)">' +
          Array.from({ length: n * 2 }, (_, i) => {
            let j = i < n ? i + 1 : 3 * n - i,
              t = primary ? String.fromCharCode(64 + j) : j,
              tag = entries.find((x) => x.t == t)?.tag,
              im =
                tag == "Missing"
                  ? "×"
                  : toothArt((i % n) + (primary ? 3 : 0), i >= n);
            return B(
              i < n ? t + im : im + t,
              "tooth='" + t + "';render()",
              (tooth == t ? "on " : "") +
                ({
                  Watch: "orange",
                  Planned: "blue",
                  Completed: "green",
                  Missing: "pink",
                }[tag] || ""),
            );
          }).join("") +
          "</div></div>" +
          tools(
            ["Watch", "Planned", "Completed", "Missing"].map(pill).join(""),
          ),
      ),
    ),
    card(
      stack(
        "<h2>Tooth " +
          tooth +
          "</h2><p>Surfaces</p>" +
          tools(
            ["M", "O", "D", "B", "L", "I", "F"]
              .map((s) => B(s, "this.classList.toggle('on')", "btn surface"))
              .join(""),
          ) +
          add("Chart entry", "entry()") +
          "<h3>Tooth history</h3>" +
          (entries
            .filter((x) => x.t == tooth)
            .map(
              (x) =>
                "<div>" +
                pill(x.tag) +
                "<p>" +
                esc(x.note) +
                " · " +
                x.s +
                "</p></div>",
            )
            .join("") || "<p>No findings recorded</p>"),
      ),
    ),
  )
  );
}
function entry() {
  let s = [...document.querySelectorAll(".surface.on")]
    .map((b) => b.textContent)
    .join("");
  form(
    "Tooth " + tooth + " · " + (s || "All surfaces"),
    sel("Status", ["Watch", "Planned", "Completed", "Missing"]) +
      input("Finding or procedure code"),
    (tag, note) => {
      patient().entries.unshift({ t: tooth, s, tag, note });
    },
  );
}
function perio() {
  let a = (patient().exams ??= [{}]);
  return card(
    stack(
      spread(
        "<h2>Gum measurements</h2>",
        tools(
          B(tab ? "Latest exam" : "Compare exams", "tab=1-tab;render()") +
            add("New exam", "patient().exams.unshift({});tab=0;render()"),
        ),
      ) +
        "<p>Measure six points around each tooth in millimetres.</p>" +
        a
          .slice(0, tab ? 3 : 1)
          .map(
            (e, i) =>
              "<h3>Exam " +
              (a.length - i) +
              "</h3>" +
              table(
                "Tooth|MB|B|DB|ML|L|DL|Bleeding|Mobility",
                Array.from({ length: 32 }, (_, j) => [
                  j + 1,
                  ...Array.from({ length: 8 }, (_, k) => {
                    let key = j * 10 + k;
                    return `<input aria-label="Tooth ${j + 1}, site ${k + 1}" style="width:65px" type="${k == 6 ? "checkbox" : "number"}" min=0 max=20 ${i ? "disabled" : ""} ${k == 6 && e[key] ? "checked" : ""} value="${e[key] || ""}" onchange="patient().exams[${i}][${key}]=this.type=='checkbox'?this.checked:this.value">`;
                  }),
                ]),
                "",
                "",
              ),
          )
          .join(""),
    ),
  );
}
let records = {
  3: [
    "Form|Category|Status",
    "Medical history|Intake|Active",
    "Consent to treatment|Consent|Active",
    "Patient registration|Intake|Draft",
  ],
  7: ["Note|Details|Status", "Initial consultation|Review visit history|Draft"],
  9: [
    "Case|Laboratory|Due date|Status",
    "Zirconia crown|Pearl Lab|Tomorrow|Sent",
    "Retainer|Smile Lab|Today|Ready",
  ],
  10: ["Document|Type|Status", "Patient intake|Form|Signed"],
  11: [
    "Medication|Instructions|Status",
    "Sample medication|For interface preview only|Draft",
  ],
  14: [
    "Claim|Payer|Amount|Status",
    "CL-104|Sample Health|₹4,000|Review",
    "CL-105|Care Cover|₹2,100|Draft",
  ],
  16: [
    "Workflow|Trigger|Channel|Status",
    "Appointment reminder|24 hours before|SMS|Active",
    "Recall|6 months after visit|Email|Active",
    "Post-visit form|After checkout|SMS|Paused",
  ],
  19: [
    "Campaign|Audience|Channel|Status",
    "Review request|Recent visitors|SMS|Active",
    "December newsletter|All patients|Email|Draft",
  ],
  20: [
    "Team member|Role|Shift|Status",
    "Dr. Shadab Hashmi|BDS, Dental Surgeon|11 AM – 2:30 PM, 7 PM – 10:30 PM|Active",
    "Simran Rao|Dentist|10 AM – 6 PM|Active",
    "Kunal Patel|Dentist|9 AM – 5 PM|Active",
  ],
};
let actions = {
    3: "New form",
    7: "New note",
    9: "New lab case",
    10: "Upload document",
    11: "New prescription",
    14: "New claim",
    16: "New workflow",
    19: "New campaign",
    20: "Add member",
  },
  states = {
    3: ["Draft", "Active", "Archived"],
    7: ["Draft", "Signed"],
    9: ["Ordered", "Sent", "Ready", "Received", "Delivered"],
    10: ["Uploaded", "Signed", "Archived"],
    11: ["Draft", "Reviewed", "Cancelled"],
    14: ["Draft", "Review", "Submitted", "Denied", "Paid"],
    16: ["Active", "Paused"],
    19: ["Draft", "Active", "Completed"],
    20: ["Active", "Away"],
  };
function data() {
  let r = records[page],
    scoped = [7, 10, 11].includes(page);
  return ((scoped ? patient() : records)["list" + page] ??= r
    .slice(scoped && p > 3 ? 99 : 1)
    .map((s, i) => ({
      fields: s.split("|").slice(0, -1),
      status: s.split("|").at(-1),
      p: scoped ? p : i,
    })));
}
function recordsUI() {
  let all = data(),
    a = page == 9 ? all.filter((row) => row.p == p) : all,
    rel = [9, 14].includes(page);
  window.editMatchingRow = (i) => editRow(all.indexOf(a[i]));
  return card(
    stack(
      spread(
        "<h2>" +
          ({
            9: "Case tracker",
            14: "Claims queue",
            19: "Campaigns",
            20: "Staff directory",
            3: "Form library",
          }[page] || names[page]) +
          "</h2>",
        add(actions[page], "editRow()"),
      ) +
        table(
          (rel ? "Patient|" : "") + records[page][0],
          a.map((x) => [
            ...(rel ? [person(x.p)] : []),
            ...x.fields.map(
              (y) =>
                '<div style="max-width:400px;white-space:pre-wrap;overflow-wrap:anywhere">' +
                esc(y) +
                "</div>",
            ),
            pill(x.status),
          ]),
          "editMatchingRow",
        ),
    ),
  )
  );
}
function editRow(i) {
  let a = data(),
    x = a[i],
    fields = records[page][0].split("|").slice(0, -1),
    rel = [9, 14].includes(page),
    file = page == 10 && !x;
  if (x && rel) p = x.p;
  if (page == 7 && x?.status == "Signed")
    return modal(
      "Signed note",
      stack(
        "<b>" +
          esc(x.fields[0]) +
          "</b><p>" +
          esc(x.fields[1]) +
          "</p>" +
          add("Amendment", "editRow()"),
      ),
    );
  form(
    x ? names[page] : actions[page],
    (rel ? choose() : "") +
      (file ? "<label>Choose file<input type=file required></label>" : "") +
      fields
        .map((k, j) =>
          file && !j
            ? ""
            : k == "Details" || k == "Instructions"
              ? area(k, x?.fields[j] || "")
              : input(k, x?.fields[j], k == "Due date" && !x ? "date" : "text"),
        )
        .join("") +
      sel("Status", states[page], x?.status) +
      (x?.url ? '<a href="' + x.url + '" download>Download document</a>' : "") +
      (page == 3
        ? area(
            "Questions · one per line",
            x?.questions || "Full name\nMedical history",
          )
        : "") +
      (page == 19
        ? area("Message", x?.message || "Thank you for visiting our clinic.")
        : "") +
      (rel && x ? link("Patient overview", "go(26)") : ""),
    (...v) => {
      let id = rel ? +v.shift() : p,
        questions = page == 3 ? v.pop() : null,
        message = page == 19 ? v.pop() : null,
        status = v.pop(),
        url = x?.url;
      if (file) {
        let f = D.querySelector("[type=file]").files[0];
        v[0] = f.name;
        url = URL.createObjectURL(f);
      }
      a[i ?? a.length] = { fields: v, p: id, status, url, questions, message };
    },
  );
}
function forms() {
  data();
  return (
    tabs(["Templates", "Kiosk", "Submissions"]) +
    (tab == 0
      ? recordsUI()
      : tab == 1
        ? card(
            stack(
              "<h2>Patient check-in</h2>" +
                data()
                  .map((x, i) =>
                    x.status == "Active"
                      ? B(esc(x.fields[0]), "fill(" + i + ")")
                      : "",
                  )
                  .join(""),
            ),
          )
        : card(table("Patient|Form|Status", submissions)))
  );
}
let submissions = [];
function fill(i) {
  let x = records.list3[i];
  form(
    esc(x.fields[0]),
    choose() +
      (x.questions || "Full name\nMedical history")
        .split("\n")
        .filter(Boolean)
        .map((t) => input(esc(t)))
        .join("") +
      input("Type your name to sign"),
    (id) => {
      submissions.push([person(id), esc(x.fields[0]), pill("Signed")]);
      tab = 2;
    },
    "Submit form",
  );
}
let plans = () =>
  (patient().plans ??= [
    {
      name: "Option A",
      date: today,
      branch,
      doc: docs[0],
      items: [
        ["Consultation", 500],
        ["Restoration", 2800],
      ],
      status: "Draft",
    },
  ]);
function plan() {
  let a = plans();
  if (!a[tab]) tab = 0;
  let x = a[tab];
  return (
    tools(tabs(a.map((y) => esc(y.name))) + add("New plan", "createPlan()")) +
    split(
      card(
        stack(
          spread("<h2>Visit sequence</h2>", add("Add phase", "phase()")) +
            x.items
              .map(([n, c], i) =>
                card(
                  spread(
                    "<small>Visit " +
                      (i + 1) +
                      "</small><h3>" +
                      esc(n) +
                      "</h3><p>" +
                      money(c) +
                      "</p>",
                    tools(
                      (i ? link("Move up", "movePhase(" + i + ")") : "") +
                        B("Book", "book()"),
                    ),
                  ),
                ),
              )
              .join(""),
        ),
      ),
      card(
        stack(
          "<h2>Estimated total</h2><h1>" +
            money(x.items.reduce((s, y) => s + Number(y[1]), 0)) +
            "</h1><div>" +
            pill(x.status) +
            "</div>" +
            B("Present plan", "present()", "primary"),
        ),
      ),
    )
  );
}
function createPlan() {
  form("Treatment option", input("Name"), (name) => {
    tab =
      plans().push({
        name,
        date: today,
        branch,
        doc: docs[0],
        items: [],
        status: "Draft",
      }) - 1;
  });
}
function phase() {
  form(
    "Visit details",
    input("Treatment") + input("Fee (₹)", "", "number"),
    (n, c) => {
      plans()[tab].items.push([n, c]);
    },
  );
}
function movePhase(i) {
  let a = plans()[tab].items;
  a.splice(i - 1, 0, ...a.splice(i, 1));
  render();
}
function present() {
  let x = plans()[tab];
  form(
    esc(x.name),
    table(
      "Treatment|Fee",
      x.items.map(([n, c]) => [esc(n), money(c)]),
    ) +
      sel("Decision", ["Accepted", "Referred", "Declined"]) +
      input("Typed signature"),
    (s, n) => {
      x.status = s;
      x.signature = n;
      x.date = today;
    },
    "Sign decision",
  );
}
let rotation = 0,
  mirror = 1,
  light = 100,
  contrast = 100;
function imaging() {
  let imgs = (patient().images ??= []);
  return card(
    stack(
      spread(
        "<h2>Image viewer</h2>",
        B("Upload images", "$('#img').click()", "primary"),
      ) +
        '<input type=file multiple hidden id=img accept="image/*" onchange="uploadImg(this)">' +
        tools(
          [1, 2, 4]
            .map((n) =>
              B(
                n + " view",
                "tab=" + n + ";render()",
                n == (tab || 1) ? "on" : "btn",
              ),
            )
            .join("") +
            B("Rotate", "rotation+=90;render()") +
            B("Mirror", "mirror*=-1;render()") +
            B("Reset", "rotation=0;mirror=1;light=contrast=100;render()"),
        ) +
        '<div class=viewer style="grid-template-columns:repeat(' +
        (tab > 1 ? 2 : 1) +
        ',1fr)">' +
        (imgs
          .slice(0, tab || 1)
          .map(
            (x) =>
              '<img style="max-height:' +
              (tab == 4 ? 185 : 350) +
              "px;transform:rotate(" +
              rotation +
              "deg) scaleX(" +
              mirror +
              ");filter:brightness(" +
              light +
              "%) contrast(" +
              contrast +
              '%)" src="' +
              x.url +
              '">',
          )
          .join("") || "Upload a sample image to begin") +
        "</div>" +
        tools(
          ["Brightness", "Contrast"]
            .map(
              (l, i) =>
                "<label>" +
                l +
                '<input type=range min=20 max=200 value="' +
                (i ? contrast : light) +
                '" onchange="' +
                (i ? "contrast" : "light") +
                '=this.value;render()"></label>',
            )
            .join(""),
        ) +
        tools(
          imgs.map((x, i) => B(esc(x.name), "selectImg(" + i + ")")).join(""),
        ),
    ),
  )
  );
}
function uploadImg(el) {
  for (let f of el.files)
    if (f.type.startsWith("image/"))
      patient().images.unshift({ name: f.name, url: URL.createObjectURL(f) });
  render();
}
function selectImg(i) {
  let a = patient().images;
  a.unshift(...a.splice(i, 1));
  render();
}
let transactions = [],
  paid = () => totals(movements()).paid,
  inst = [];
function paySelect() {
  form("Select patient", choose(), (i) => {
    p = +i;
  });
}
function installments() {
  form(
    "Split balance · " + money(patient().balance),
    sel("Months", [2, 3, 6, 12]),
    (n) => {
      if (!patient().balance) return "No balance to split.";
      inst.push({ p, n, v: patient().balance / n });
    },
  );
}
let unread = 3,
  teamChat = ["Morning huddle at 9 AM."],
  chatFilter = "";
function messages(team = false) {
  let a = team
    ? teamChat
    : (patient().chat ??= ["Can I confirm my next appointment?"]);
  return split(
    card(
      stack(
        "<h2>" +
          (team ? "Clinic team" : esc(patient().name)) +
          "</h2>" +
          a
            .map(
              (x, i) =>
                '<div class="bubble ' +
                (i ? "mine" : "") +
                '">' +
                esc(x) +
                "</div>",
            )
            .join("") +
          '<form class=row onsubmit="sendMsg(event,' +
          team +
          ')"><input class=grow placeholder="Type a message…" required><button class=primary>' +
          I("Send") +
          " Send</button></form><small>Preview conversation only</small>",
      ),
    ),
    card(
      stack(
        team
          ? "<h3>Team channel</h3><p>All clinic members</p>"
          : "<h3>Conversations</h3>" +
              B("Find patient", "paySelect()") +
              people
                .slice(0, 6)
                .map((x, i) =>
                  B(
                    person(i),
                    "p=" + i + ";unread=Math.max(0,unread-1);render()",
                    p == i ? "on" : "",
                  ),
                )
                .join(""),
      ),
    ),
  )
  );
}
function sendMsg(e, t) {
  e.preventDefault();
  let v = e.target.querySelector("input").value.trim();
  if (v) (t ? teamChat : patient().chat).push(v);
  render();
}
let onlineDraft = {
  date: iso(date),
  t: "11:00",
  doc: docs[0],
  branch: 0,
  service: services[2] || "Consultation",
};
const clinicSlots = [
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
  "22:00",
];
function onlineBookingForm() {
  const d = onlineDraft;
  const taken = new Set(
    appts
      .filter(
        (x) =>
          x.branch == d.branch &&
          x.date == d.date &&
          x.doc == d.doc &&
          x.status != "Cancelled",
      )
      .map((x) => x.t),
  );
  return card(
    stack(
      spread(
        "<div><h2>Online Appointment Booking</h2><p>Fill in your details and pick an available time slot.</p></div>",
        pill(places[d.branch] || places[0]),
      ) +
        '<form id=onlineBookForm onsubmit="submitOnlineBooking(event)">' +
        '<div class=bkPair>' +
        '<label>Full Name <span class=regRequired>*</span><input id=obName required maxlength=90 placeholder="Enter your full name"></label>' +
        '<label>Phone Number <span class=regRequired>*</span><input id=obPhone type=tel required maxlength=16 placeholder="10-digit mobile number"></label>' +
        "<label>Gender<select id=obGender>" +
        options(["Male", "Female", "Other"], "Male") +
        "</select></label>" +
        '<label>Age<input id=obAge type=number min=1 max=120 placeholder="e.g. 28"></label>' +
        "<label>Clinic Location<select id=obBranch onchange=\"onlineDraft.branch=this.selectedIndex;render()\">" +
        options(places, places[d.branch]) +
        "</select></label>" +
        "<label>Doctor<select id=obDoc onchange=\"onlineDraft.doc=this.value;render()\">" +
        options(docs, d.doc) +
        "</select></label>" +
        "<label>Service / Reason <span class=regRequired>*</span><select id=obService onchange=\"onlineDraft.service=this.value\">" +
        options(services, d.service) +
        "</select></label>" +
        '<label>Preferred Date <span class=regRequired>*</span><input id=obDate type=date required min="' +
        iso(date) +
        '" value="' +
        esc(d.date) +
        '" onchange="onlineDraft.date=this.value;render()"></label>' +
        "</div>" +
        '<div style="margin-top:12px"><label style="display:block;margin-bottom:8px;font-weight:600;font-size:13px">Select Time Slot <span class=regRequired>*</span></label>' +
        '<div class=slotGrid>' +
        clinicSlots
          .map((t) => {
            const busy = taken.has(t);
            const active = d.t === t && !busy;
            return (
              '<button type=button class="slotBtn ' +
              (active ? "on" : "") +
              '" ' +
              (busy ? "disabled" : "") +
              ' onclick="onlineDraft.t=\'' +
              t +
              '\';render()">' +
              clock(t) +
              (busy ? " (Booked)" : "") +
              "</button>"
            );
          })
          .join("") +
        "</div></div>" +
        '<label style="display:block;margin-top:12px">Notes / Symptoms (Optional)<input id=obNote maxlength=160 placeholder="e.g. Toothache in lower right molar"></label>' +
        '<div style="margin-top:14px">' +
        '<button type=submit class=primary>' +
        I("Check", 17) +
        "Submit Booking Request</button></div></form>",
    ),
  );
}
function submitOnlineBooking(e) {
  e.preventDefault();
  const name = $("#obName").value.trim();
  const phone = $("#obPhone").value.trim();
  const gender = $("#obGender").value;
  const ageVal = $("#obAge").value.trim();
  const note = $("#obNote").value.trim();
  if (!name || phone.replace(/\D/g, "").length < 10)
    return toast("Enter a valid name and 10-digit phone number.");
  let pid = people.findIndex(
    (x) =>
      x.phone.replace(/\D/g, "").slice(-10) ===
      phone.replace(/\D/g, "").slice(-10),
  );
  if (pid === -1) {
    pid =
      people.push({
        name,
        phone: phone.startsWith("+") ? phone : "+91 " + phone,
        gender,
        age: ageVal ? Number(ageVal) : "",
        ageUnit: "Year",
        birth: "",
        alert: "None recorded",
        balance: 0,
        pref: "SMS",
      }) - 1;
  }
  requests.unshift({
    p: pid,
    service: onlineDraft.service,
    date: onlineDraft.date,
    t: onlineDraft.t,
    doc: onlineDraft.doc,
    room: 1 + Math.max(0, docs.indexOf(onlineDraft.doc)),
    branch: onlineDraft.branch,
    note,
    status: "Requested",
    source: "Online form",
  });
  tab = 0;
  render();
  toast("Online booking submitted for " + clock(onlineDraft.t));
}
function booking() {
  const pendingCount = requests.filter((x) => x.status === "Requested").length;
  return (
    heading(
      "Online booking",
      B(
        tab == 1 ? "View submissions (" + pendingCount + ")" : "Open booking form",
        "tab=" + (tab == 1 ? 0 : 1) + ";render()",
        "primary",
        tab == 1 ? "ListChecks" : "CalendarDays",
      ),
    ) +
    tabs([
      "Submissions (" + requests.length + ")",
      "Booking form",
      "Booking rules",
    ]) +
    (tab == 0
      ? card(
          requests.length
            ? table(
                "Patient|Service & Notes|Doctor & Clinic|Date & Slot|Status|Review",
                requests.map((x, i) => [
                  person(x.p, people[x.p]?.phone || ""),
                  esc(x.service) + (x.note ? "<br><small>" + esc(x.note) + "</small>" : ""),
                  esc(x.doc || docs[0]) + "<br><small>" + esc(places[x.branch ?? 0]) + "</small>",
                  x.date + " · " + clock(x.t),
                  pill(x.status),
                  x.status == "Requested"
                    ? link("Approve", "review(" + i + ",true)") +
                      link("Decline", "review(" + i + ",false)")
                    : "Reviewed",
                ]),
              )
            : "<p>No online bookings submitted yet.</p>",
        )
      : tab == 1
        ? onlineBookingForm()
        : preferences([
            "Allow new patients",
            "Require front desk approval",
            "Show available dentists",
          ]))
  );
}
function review(i, ok) {
  let a = requests[i];
  if (
    ok &&
    appts.some(
      (x) =>
        x.branch == a.branch &&
        x.date == a.date &&
        x.t == a.t &&
        (x.doc == a.doc || x.room == a.room) &&
        x.status != "Cancelled",
    )
  )
    return toast("Time unavailable. Choose a different slot.");
  a.status = ok ? "Confirmed" : "Declined";
  if (ok) appts.push({ ...a, id: appts.length + 100 });
  render();
}
function portal(bookOnly = false) {
  return card(
    stack(
      "<h2>" +
        places[branch] +
        " Dental Clinic</h2><p>Welcome, " +
        esc(patient().name) +
        "</p>" +
        B(
          "Request an appointment",
          "book(null,undefined,undefined,true)",
          "primary",
          "CalendarDays",
        ) +
        (bookOnly
          ? ""
          : tools(
              B("My forms", "go(3,1)") +
                B("Review treatment", "go(6)") +
                B("Pay " + money(patient().balance), "payment()") +
                B("Statements", "go(12,2)"),
            ) +
            table(
              "Visit|Date|Status",
              appts
                .filter((x) => x.p == p)
                .map((x) => [esc(x.service), x.date, pill(x.status)]),
            )),
    ),
    "pad",
  );
}
let clocked = false,
  goal = 75000,
  prefs = {},
  settings = [
    "Practice",
    "Modules",
    "Team access",
    "Security",
    "Audit log",
    "Fee schedule",
    "Templates",
  ],
  fees = services.map((x, i) => [x, 500 + 500 * i]),
  logItems = ["Demo session started"];
function preferences(a) {
  return card(
    a
      .map(
        (t) =>
          `<label class="row task"><input type=checkbox ${prefs[t] ? "checked" : ""} onchange="prefs['${t}']=this.checked;logItems.push('${t} updated')">${t}</label>`,
      )
      .join(""),
  );
}
function settingsUI() {
  return (
    heading("Settings") +
    tabs(settings) +
    [
      () =>
        card(
          stack(
            "<h2>" +
              places[branch] +
              " Clinic</h2><p>3 chairs · " +
              docs.join(", ") +
              "</p>" +
              tools(
                B("Change clinic", "locationMenu()") +
                  B("Schedule guides", "go(18,2)") +
                  B("Manage team", "go(20)"),
              ),
          ),
        ),
      () =>
        card(
          stack(
            "<h2>Optional modules</h2>" +
              ["Insurance & claims", "AI tools"]
                .map(
                  (x, i) =>
                    "<label class=row><input type=checkbox " +
                    ((i ? ai : insurance) ? "checked" : "") +
                    ' onchange="' +
                    (i ? "ai" : "insurance") +
                    "=this.checked;logItems.push('Module preference updated');render()\">" +
                    x +
                    "</label>",
                )
                .join(""),
          ),
        ),
      () =>
        preferences([
          "Dentists can sign notes",
          "Reception can collect payments",
          "Assistants can edit charts",
        ]),
      () =>
        preferences([
          "Require multi-factor authentication",
          "Lock idle screens",
          "Mask patient names",
        ]),
      () =>
        card(
          logItems.map((t) => "<div class=task>" + esc(t) + "</div>").join(""),
        ),
      () =>
        card(
          table(
            "Service|Fee",
            fees.map(([n, x]) => [esc(n), money(x)]),
            "editFee",
          ),
        ),
      () =>
        card(
          tools(
            B("Digital forms", "go(3)") +
              B("Workflow templates", "go(16)") +
              B("Campaigns", "go(19)"),
          ),
        ),
    ][tab]()
  );
}
function editFee(i) {
  form(esc(fees[i][0]), input("Fee", fees[i][1], "number"), (n) => {
    fees[i][1] = n;
  });
}
function team() {
  return (
    heading("Team") +
    tabs(["Directory", "Time clock", "Team chat", "Goals"]) +
    [
      recordsUI,
      () =>
        card(
          stack(
            "<h2>Dr. Shadab Hashmi</h2><p>" +
              (clocked ? "On shift since " + clocked : "Off shift") +
              "</p>" +
              B(
                clocked ? "Clock out" : "Clock in",
                "clocked=clocked?false:new Date().toLocaleTimeString();render()",
                "primary",
              ),
          ),
        ),
      () => messages(true),
      () =>
        card(
          stack(
            "<h2>Collection goal · " +
              money(goal) +
              '</h2><div class=bar><i style="width:' +
              (100 * paid()) / goal +
              '%"></i></div>' +
              B("Edit goal", "editGoal()"),
          ),
        ),
    ][tab]()
  );
}
function editGoal() {
  form("Team goal", input("Target (₹)", goal, "number"), (v) => {
    goal = v;
  });
}
function assistant() {
  return (
    heading("AI tools") +
    tabs([
      "Clinical scribe",
      "Voice perio",
      "Imaging overlays",
      "Claim matching",
      "Practice insights",
    ]) +
    card(
      stack(
        "<p>Simulated preview · No patient data is sent.</p><h2>" +
          [
            "Draft visit notes",
            "Capture measurements",
            "Review image layers",
            "Reconcile payments",
            "Ask about the schedule",
          ][tab] +
          "</h2>" +
          B("Show example", "example()", "primary") +
          "<div id=example></div>",
      ),
    )
  );
}
function example() {
  $("#example").innerHTML = [
    '<textarea style="width:100%">Visit summary · Routine review. Provider signature pending.</textarea>',
    "Tooth 14 · 3 / 2 / 3 · 2 / 2 / 3" + link("Open chart", "go(5)"),
    "Layer preview · Tooth 14" + link("View images", "go(8)"),
    "CL-104 · ₹4,000 · Review required",
    list().length + " visits scheduled for the selected day.",
  ][tab];
}
function masterData() {
  const addBtn =
    tab == 0
      ? add("Add Hospital / Clinic", "editClinicModal()")
      : tab == 1
        ? add("Add Doctor", "editDoctorModal()")
        : add("Add Service", "editServiceModal()");
  return (
    heading("Master Data", addBtn) +
    tabs(["Hospitals / Clinics", "Doctors", "Services & Prices"]) +
    (tab == 0
      ? card(
          table(
            "Location|Clinic / Hospital Name|Address|Phone|Actions",
            places.map((pl, i) => [
              "<b>" + esc(pl) + "</b>",
              esc((typeof defaults !== "undefined" && defaults.clinic[i]) || pl + " Dental Clinic"),
              esc((typeof defaults !== "undefined" && defaults.address[i]) || "—"),
              esc((typeof defaults !== "undefined" && defaults.contact[i]) || "—"),
              tools(
                B("Edit", "editClinicModal(" + i + ")", "link") +
                  (places.length > 1
                    ? B("Delete", "deleteClinic(" + i + ")", "link")
                    : ""),
              ),
            ]),
          ),
        )
      : tab == 1
        ? card(
            table(
              "Doctor Name|Qualification|Registration No.|Actions",
              docs.map((d, i) => [
                "<b>" + esc(d) + "</b>",
                esc((typeof defaults !== "undefined" && defaults.qualification[i]) || "BDS, Dental Surgeon"),
                esc((typeof defaults !== "undefined" && defaults.reg[i]) || "—"),
                tools(
                  B("Edit", "editDoctorModal(" + i + ")", "link") +
                    (docs.length > 1
                      ? B("Delete", "deleteDoctor(" + i + ")", "link")
                      : ""),
                ),
              ]),
            ),
          )
        : card(
            table(
              "Service Name|Price (₹)|Actions",
              fees.map(([n, price], i) => [
                "<b>" + esc(n) + "</b>",
                money(price),
                tools(
                  B("Edit", "editServiceModal(" + i + ")", "link") +
                    (fees.length > 1
                      ? B("Delete", "deleteService(" + i + ")", "link")
                      : ""),
                ),
              ]),
            ),
          ))
  );
}
function editClinicModal(idx = null) {
  const isEdit = idx != null;
  const curPlace = isEdit ? places[idx] : "";
  const curClinic = isEdit ? defaults.clinic[idx] || "" : "";
  const curAddr = isEdit ? defaults.address[idx] || "" : "";
  const curPhone = isEdit ? defaults.contact[idx] || "" : "";
  form(
    isEdit ? "Edit Hospital / Clinic" : "Add Hospital / Clinic",
    input("Location / Short Name", curPlace) +
      input("Full Clinic / Hospital Name", curClinic) +
      input("Address", curAddr) +
      input("Phone Number", curPhone, "tel"),
    (pl, cl, addr, ph) => {
      if (isEdit) {
        places[idx] = pl;
        defaults.clinic[idx] = cl;
        defaults.address[idx] = addr;
        defaults.contact[idx] = ph;
      } else {
        places.push(pl);
        defaults.clinic.push(cl);
        defaults.address.push(addr);
        defaults.contact.push(ph);
      }
    },
    isEdit ? "Save Changes" : "Add Clinic",
  );
}
function deleteClinic(idx) {
  if (places.length <= 1) return toast("At least one clinic is required.");
  places.splice(idx, 1);
  defaults.clinic.splice(idx, 1);
  defaults.address.splice(idx, 1);
  defaults.contact.splice(idx, 1);
  if (branch >= places.length) branch = 0;
  render();
  toast("Clinic deleted");
}
function editDoctorModal(idx = null) {
  const isEdit = idx != null;
  const curName = isEdit ? docs[idx] : "";
  const curQual = isEdit ? defaults.qualification[idx] || "BDS, Dental Surgeon" : "BDS, Dental Surgeon";
  const curReg = isEdit ? defaults.reg[idx] || "" : "";
  form(
    isEdit ? "Edit Doctor" : "Add Doctor",
    input("Doctor Name", curName) +
      input("Qualification", curQual) +
      input("Registration No.", curReg),
    (name, qual, regNo) => {
      if (isEdit) {
        docs[idx] = name;
        defaults.doctor[idx] = name;
        defaults.qualification[idx] = qual;
        defaults.reg[idx] = regNo;
      } else {
        docs.push(name);
        defaults.doctor.push(name);
        defaults.qualification.push(qual);
        defaults.reg.push(regNo);
      }
    },
    isEdit ? "Save Changes" : "Add Doctor",
  );
}
function deleteDoctor(idx) {
  if (docs.length <= 1) return toast("At least one doctor is required.");
  docs.splice(idx, 1);
  defaults.doctor.splice(idx, 1);
  defaults.qualification.splice(idx, 1);
  defaults.reg.splice(idx, 1);
  render();
  toast("Doctor deleted");
}
function editServiceModal(idx = null) {
  const isEdit = idx != null;
  const curName = isEdit ? fees[idx][0] : "";
  const curPrice = isEdit ? fees[idx][1] : "";
  form(
    isEdit ? "Edit Service" : "Add Service",
    input("Service Name", curName) +
      input("Price (₹)", curPrice, "number"),
    (name, price) => {
      const pVal = Number(price);
      if (isNaN(pVal) || pVal < 0) return "Enter a valid price.";
      if (isEdit) {
        const oldName = fees[idx][0];
        fees[idx] = [name, pVal];
        const sIdx = services.indexOf(oldName);
        if (sIdx !== -1) services[sIdx] = name;
      } else {
        fees.push([name, pVal]);
        if (!services.includes(name)) services.push(name);
      }
    },
    isEdit ? "Save Changes" : "Add Service",
  );
}
function deleteService(idx) {
  if (fees.length <= 1) return toast("At least one service is required.");
  const [name] = fees.splice(idx, 1)[0];
  const sIdx = services.indexOf(name);
  if (sIdx !== -1) services.splice(sIdx, 1);
  render();
  toast("Service deleted");
}
function render() {
  syncBalances();
  nav();
  let clinical = [12, 26].includes(page),
    views = [
      dashboard,
      directory,
      () => schedule(),
      forms,
      chart,
      perio,
      plan,
      recordsUI,
      imaging,
      recordsUI,
      recordsUI,
      prescriptions,
      billing,
      billing,
      recordsUI,
      messages,
      recordsUI,
      () => portal(),
      booking,
      recordsUI,
      masterData,
      reports,
      settingsUI,
      assistant,
      followPage,
      () => schedule(true),
      overview,
    ];
  main.innerHTML =
    (page >= 4 && page <= 10
      ? visitHeader()
      : clinical
        ? banner()
        : [3, 14, 15, 17, 19].includes(page)
          ? heading(
              names[page],
              page == 17 ? B("Switch patient", "paySelect()") : "",
            )
          : "") + views[page]();
  if (page == 1) directoryRows();
  if (page == 24) drawFollows();
  if (page == 11) {
    if (visitPatient === null) drawPatients();
    else drawRxList();
  }
  let active = $(".tabs .on");
  if (active)
    active.parentElement.scrollLeft =
      active.offsetLeft - active.parentElement.offsetLeft - 140;
}
