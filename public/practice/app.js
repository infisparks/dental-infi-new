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
    "Dashboard|Patients|Schedule|Digital forms|Dental chart|Perio chart|Treatment plans|Clinical notes|Imaging|Lab cases|Documents|Prescriptions|Billing|Payments|Insurance|Messages|Automations|Patient portal|Online booking|Marketing|Team|Reports|Settings|AI tools|Follow-ups|Daily huddle|Patient overview".split(
      "|",
    ),
  ico =
    "LayoutDashboard Users CalendarDays ClipboardList Stethoscope Activity ListChecks NotebookPen ScanLine FlaskConical FolderOpen Pill Receipt Wallet ShieldCheck MessageSquare CalendarClock CircleUserRound Globe Megaphone Users ChartNoAxesCombined Settings Sparkles CalendarClock ClipboardCheck CircleUserRound".split(
      " ",
    ),
  groups = {
    Workspace: [0, 2, 1, 11, 24, 15, 25],
    Finance: [12, 13, 14],
    Engagement: [3, 16, 17, 18, 19],
    Practice: [20, 21, 23],
  },
  places = ["Bandra", "Andheri"],
  docs = ["Dr. A. Mehta", "Dr. S. Rao", "Dr. K. Patel"],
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
function reg(edit = false) {
  let a = edit ? patient() : {};
  form(
    edit ? "Edit patient" : "New patient",
    input("Full name", a.name) +
      input("Date of birth", a.birth, "date") +
      input("Mobile", a.phone, "tel") +
      input("Medical alerts", a.alert || "None recorded") +
      sel("Contact preference", ["SMS", "Email", "Phone"], a.pref),
    (name, birth, phone, alert, pref) => {
      if (birth > iso(date)) return "Use a past date.";
      Object.assign(a, { name, birth, phone, alert, pref });
      if (!edit) {
        p = people.push({ ...a, balance: 0 }) - 1;
        if (page == 11) {
          visitPatient = p;
          rxFilter = "";
        } else page = 26;
      }
    },
  );
}
function directory() {
  return (
    heading("Patients", add("New patient", "reg()")) +
    card(
      '<input placeholder="Search name or phone" style="width:min(420px,100%)" oninput="filter=this.value;directoryRows()"><br><br><div id=directory></div>',
    )
  );
}
function directoryRows() {
  let ids = people
    .map((x, i) => i)
    .filter((i) =>
      (people[i].name + people[i].phone)
        .toLowerCase()
        .includes(filter.toLowerCase()),
    );
  window.openP = (j) => pick(ids[j]);
  $("#directory").innerHTML = table(
    "Patient|Record ID|Mobile|Alerts|Balance",
    ids.map((i) => [
      person(i),
      "#" + (1001 + i),
      esc(people[i].phone),
      esc(people[i].alert),
      money(people[i].balance),
    ]),
    "openP",
  );
}
function overview() {
  let a = patient();
  return split(
    card(
      spread("<h2>Visit history</h2>", bookBtn()) +
        table(
          "Date|Treatment|Status",
          appts
            .filter((x) => x.p == p)
            .map((x) => [x.date, esc(x.service), pill(x.status)]),
        ),
    ),
    card(
      stack(
        spread("<h2>Patient details</h2>", link("Edit", "reg(true)")) +
          "<p>Born " +
          a.birth +
          "<br>" +
          esc(a.phone) +
          " · " +
          (a.pref || "SMS") +
          "<br>" +
          esc(a.alert) +
          "</p><h3>Outstanding · " +
          money(a.balance) +
          "</h3>" +
          B("Collect payment", "payment()", "primary") +
          B("Add follow-up", "editFollow()") +
          B("Write message", "go(15)"),
      ),
    ),
  );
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
    "Aditi Mehta|Dentist|9 AM – 5 PM|Active",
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
  );
}
function sendMsg(e, t) {
  e.preventDefault();
  let v = e.target.querySelector("input").value.trim();
  if (v) (t ? teamChat : patient().chat).push(v);
  render();
}
function booking() {
  return (
    heading(
      "Online booking",
      add("Request booking", "book(null,undefined,undefined,true)"),
    ) +
    tabs(["Requests", "Booking page", "Booking rules"]) +
    (tab == 0
      ? card(
          table(
            "Patient|Visit|Date|Status|Review",
            requests.map((x, i) => [
              person(x.p),
              esc(x.service),
              x.date + " " + clock(x.t),
              pill(x.status),
              x.status == "Requested"
                ? link("Approve", "review(" + i + ",true)") +
                  link("Decline", "review(" + i + ",false)")
                : "Reviewed",
            ]),
          ),
        )
      : tab == 1
        ? portal(true)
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
            "<h2>Dr. Aditi Mehta</h2><p>" +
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
      team,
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
