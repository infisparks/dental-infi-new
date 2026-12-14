let visitPatient = null,
  patientQuery = "",
  pickerMode = 0;
const patientRx = (i) => rxList.filter((x) => x.p === i && x.branch === branch);
const todaysVisit = (i) =>
  appts.find(
    (x) =>
      x.p === i &&
      x.branch === branch &&
      x.date === today &&
      x.status !== "Cancelled",
  );
function formSuggestions() {
  const samples = {
    "Medical alerts": [
      "None recorded",
      "Latex allergy",
      "Allergy under review",
    ],
    Reason: [
      "Treatment review",
      "Crown fitting",
      "Routine review",
      "Discuss test results",
    ],
    Procedure: services,
    Treatment: services,
    Laboratory: ["Pearl Lab", "Smile Lab", "City Dental Lab"],
    Case: ["Crown", "Bridge", "Denture", "Retainer"],
    Type: ["PDF", "Consent", "Report", "Image"],
    Note: ["Initial consultation", "Patient history", "Review visit"],
    "Finding or procedure code": ["Existing filling", "Crown", "Review needed"],
    Task: ["Review lab reports", "Confirm appointments", "Sign notes"],
    Fee: ["500", "1000", "1500", "2000", "2500", "3000"],
    "Amount (₹)": ["500", "1000", "1500", "2000", "2500", "3000"],
  };
  D.querySelectorAll("form label input").forEach((el, i) => {
    let key = el.parentElement.firstChild.textContent.trim(),
      items = samples[key];
    if (!items) return;
    let id = "suggestions" + i;
    el.setAttribute("list", id);
    el.insertAdjacentHTML(
      "afterend",
      '<datalist id="' +
        id +
        '">' +
        items.map((t) => '<option value="' + esc(t) + '"></option>').join("") +
        "</datalist>",
    );
  });
}
function prescriptions() {
  if (visitPatient === null)
    return (
      heading(
        "Prescriptions",
        add("New patient", "reg()"),
        "Select a patient to see their prescriptions or start a new one.",
      ) +
      card(
        '<div class="patientSearch">' +
          row(
            I("Search", 20) +
              '<input id="findPerson" type="search" placeholder="Search by patient name, phone or ID" aria-label="Search patients" oninput="patientQuery=this.value;drawPatients()">',
          ) +
          "<div class=dategroup>" +
          ["All patients", "Today’s visits", "With prescriptions"]
            .map((s, i) =>
              B(
                s,
                "pickerMode=" + i + ";render()",
                pickerMode === i ? "selected" : "",
              ),
            )
            .join("") +
          "</div></div><div id=patientResults></div>",
        "",
      )
    );
  return (
    visitHeader() +
    card(
      "<div class=sectionTop>" +
        spread(
          "<h2>Prescription history</h2>",
          '<input type=search placeholder="Search prescriptions" oninput="rxFilter=this.value;drawRxList()" value="' +
            esc(rxFilter) +
            '">',
        ) +
        "</div><div id=rxList></div>",
      "",
    )
  );
}
function drawPatients() {
  let input = $("#findPerson");
  if (input.value !== patientQuery) input.value = patientQuery;
  const q = patientQuery.toLowerCase().replace(/[ #+-]/g, "");
  let ids = people
    .map((_, i) => i)
    .filter(
      (i) =>
        (people[i].name + " " + people[i].phone + " " + (1001 + i))
          .toLowerCase()
          .replace(/[ #+-]/g, "")
          .includes(q) &&
        (!pickerMode ||
          (pickerMode === 1 ? todaysVisit(i) : patientRx(i).length)),
    );
  window.selectPatientRow = (j) => selectVisit(ids[j]);
  $("#patientResults").innerHTML = ids.length
    ? table(
        "Patient|Phone|Today’s visit|Last prescription|",
        ids.map((i) => {
          let t = todaysVisit(i),
            last = patientRx(i)[0];
          return [
            person(i, "ID " + (1001 + i)),
            esc(people[i].phone),
            t ? "<b>" + clock(t.t) + "</b> · " + esc(t.service) : "—",
            last ? pretty(last.date) : "—",
            B(
              "Select",
              "event.stopPropagation();selectVisit(" + i + ")",
              "btn",
              "CircleUserRound",
            ),
          ];
        }),
        "selectPatientRow",
      )
    : "<div class=empty><h3>No matching patients</h3><p>Try a different name or register a new patient.</p>" +
      add("New patient", "reg()") +
      "</div>";
}
function selectVisit(i) {
  if (!people[i]) return go(11);
  visitPatient = p = i;
  rxFilter = "";
  go(11, -1);
}
const visitTools = {
  4: "Tooth chart",
  5: "Gum measurements",
  6: "Treatment plans",
  7: "Visit notes",
  8: "X-rays and photos",
  9: "Lab orders",
  10: "Documents",
};
function visitHeader() {
  const a = patient(),
    t = todaysVisit(p);
  let back =
    page === 11
      ? B("Change patient", "go(11)", "btn", "Users")
      : B("Back to prescriptions", "selectVisit(p)", "btn", "Pill");
  let toolsMenu =
    '<select class=moretools aria-label="Patient records" onchange="if(this.value)go(+this.value)"><option value="">More patient records</option>' +
    Object.entries(visitTools)
      .map(
        ([n, t]) =>
          '<option value="' +
          n +
          '" ' +
          (n == page ? "selected" : "") +
          ">" +
          t +
          "</option>",
      )
      .join("") +
    "</select>";
  return (
    "<div class=visitTop>" +
    heading(page == 11 ? "Prescriptions" : visitTools[page], back + toolsMenu) +
    card(
      spread(
        "<div class=visitIdentity>" +
          person(p, "ID " + (1001 + p) + " · " + a.phone) +
          "<div class=visitMeta><small>Medical alerts</small><br><b>" +
          esc(a.alert) +
          "</b></div>" +
          (t
            ? "<div class=visitMeta><small>Today · " +
              clock(t.t) +
              "</small><br><b>" +
              esc(t.service) +
              "</b></div>"
            : "") +
          "</div>",
        page === 11
          ? B("Write prescription", "newRx()", "primary", "Pencil")
          : "",
      ),
    ) +
    "</div>"
  );
}
function drawRxList() {
  let list = patientRx(p).filter((r) =>
    JSON.stringify({ ...r, strokes: undefined })
      .toLowerCase()
      .includes(rxFilter.toLowerCase()),
  );
  $("#rxList").innerHTML = list.length
    ? table(
        "Visit date|Reason|Medicines|Files|Follow-up|Status|Actions",
        list.map((x) => [
          pretty(x.date),
          esc(x.complaint || "Visit " + x.id),
          x.meds.filter((m) => m.name).length,
          x.files?.length || 0,
          x.follow ? pretty(x.follow) : "—",
          pill(x.status),
          tools(
            B("Open", "newRx(" + x.id + ")", "btn", "Pencil") +
              B("PDF", "exportSaved(" + x.id + ",false)", "btn", "Download") +
              B("Print", "exportSaved(" + x.id + ",true)", "btn", "Printer"),
          ),
        ]),
      )
    : '<div class=empty><span class="tile purple">' +
      I("FileText", 22) +
      "</span><h3>" +
      (rxFilter ? "No matching prescriptions" : "No previous prescriptions") +
      "</h3><p>" +
      (rxFilter
        ? "Try another search."
        : "Saved prescriptions for " +
          esc(patient().name) +
          " will appear here.") +
      "</p></div>";
}
function openVisitEditor() {
  draft.files ??= [];
  modal("Prescription · " + esc(people[draft.p].name), "");
  D.className = "wide";
  drawRx();
  D.scrollTop = 0;
}
const defaults = {
  sex: ["Female", "Male", "Other", "Prefer not to say"],
  doctor: ["Dr. Shadab Hashmi", "Dr. Simran Rao", "Dr. Kunal Patel"],
  qualification: ["BDS, Dental Surgeon", "MDS", "BDS, MDS"],
  reg: ["A-47355", "A-51204", "A-52890"],
  contact: ["+91 8433 716 158", "+91 00000 00002"],
  clinic: ["Dr. Shadab Hashmi Dental Clinic", "Andheri Dental Clinic"],
  address: [
    "Shop No. 4, 5, Tanwar Garden, Opp. Talao Pali, Shimla Park, Kausa, Mumbra, Thane - 400 612.",
    "Andheri East, Mumbai",
  ],
  complaint: [
    "Routine check-up",
    "Tooth pain",
    "Sensitivity",
    "Gum discomfort",
    "Broken tooth",
    "Follow-up visit",
    "Cleaning appointment",
  ],
  diagnosis: [
    "Routine examination",
    "Further assessment needed",
    "Tooth decay",
    "Sensitivity",
    "Gum swelling",
    "Chipped tooth",
  ],
  treatment: [
    "Consultation",
    "Dental cleaning",
    "Filling",
    "Crown fitting",
    "Root canal visit",
    "Review only",
  ],
  gums: [
    "Not examined",
    "Review needed",
    "Bleeding recorded",
    "Swelling recorded",
  ],
  plan: [
    "Routine review",
    "Discuss treatment options",
    "Cleaning appointment",
    "Crown review",
    "Referral appointment",
  ],
  clinicalNote: [
    "Patient history reviewed",
    "Treatment options discussed",
    "Awaiting previous records",
    "Review at next appointment",
  ],
  lab: ["Crown", "Bridge", "Retainer", "Denture", "Night guard"],
  labName: ["Pearl Lab", "Smile Lab", "City Dental Lab"],
  name: ["Demo tablet A", "Demo capsule B", "Demo rinse C", "Demo gel D"],
  strength: ["Sample strength A", "Sample strength B", "Sample strength C"],
  dose: ["1 tablet", "1 capsule", "5 mL", "10 mL"],
  route: ["By mouth", "Topical", "Rinse"],
  frequency: ["Once daily", "Twice daily", "Three times daily", "As directed"],
  duration: ["1 day", "3 days", "5 days", "7 days", "14 days"],
  timing: ["Morning", "Evening", "Before food", "After food", "At bedtime"],
  quantity: ["1", "2", "3", "5", "7", "10", "14", "21"],
  instructions: [
    "See written instructions",
    "Discussed during visit",
    "Refer to attached patient sheet",
  ],
  tests: [
    "Review previous reports",
    "Dental X-ray",
    "Full mouth X-ray",
    "Specialist consultation",
  ],
  advice: [
    "Bring previous reports to the next visit.",
    "Follow the instructions discussed during the visit.",
    "Contact the clinic to confirm your next appointment.",
  ],
  reason: [
    "Dental review",
    "Treatment review",
    "Crown fitting",
    "Check healing",
    "Discuss reports",
    "Routine check-up",
  ],
  notes: [
    "Patient questions discussed",
    "Reports pending",
    "Next visit to be confirmed",
    "See attached document",
  ],
};
const templates = ["Check-up", "Cleaning", "Follow-up"];
function visitTemplate() {
  return rxField("template", "Visit template", "text", "Search templates");
}
function rxField(key, label, type = "text", hint = "", index = -1) {
  if (type === "date") return previousField(key, label, type, hint, index);
  const v =
    key === "template"
      ? templates[draft.template] || ""
      : (index < 0 ? draft : draft.meds[index])[key] || "";
  const area = type === "area",
    full = area || ["instructions", "name", "address", "reason"].includes(key);
  const attrs = `autocomplete="off" aria-label="${esc(label)}" role="combobox" aria-autocomplete="list" aria-expanded="false" data-key="${key}" data-index="${index}" placeholder="${esc(hint || "Type " + label.toLowerCase())}"`;
  return `<div class="choice ${full ? "full" : ""}"><label>${label}<span class="rxEntry">${area ? '<textarea rows="2" ' + attrs + ">" + esc(v) + "</textarea>" : "<input " + attrs + ' value="' + esc(v) + '">'}${I("ChevronDown", 16)}</span></label></div>`;
}
let rxActive,
  rxOptions = [],
  rxCursor = -1;
function closeMatches() {
  if (rxActive) {
    rxActive.setAttribute("aria-expanded", "false");
    rxActive.removeAttribute("aria-activedescendant");
    rxActive.removeAttribute("aria-controls");
  }
  D.querySelector("#rxMatches")?.remove();
  rxActive = null;
}
function isMultiRxField(el, k) {
  return (
    el.tagName === "TEXTAREA" ||
    [
      "complaint",
      "diagnosis",
      "treatment",
      "gums",
      "plan",
      "clinicalNote",
      "tests",
      "advice",
      "notes",
    ].includes(k)
  );
}
function showMatches(el, filter) {
  closeMatches();
  const k = el.dataset.key,
    multi = isMultiRxField(el, k);
  const list =
    k === "doc"
      ? docs
      : k === "template"
        ? templates
        : [
            ...new Set([
              ...(favorites[branch + ":" + k] || []),
              ...(defaults[k] || []),
            ]),
          ];
  let q = "";
  if (filter) {
    if (multi) {
      const lastSep = Math.max(
        el.value.lastIndexOf("\n"),
        el.value.lastIndexOf(","),
      );
      const tail = el.value.slice(lastSep + 1);
      q = /^\s*$/.test(tail) || /\s+$/.test(tail) ? "" : tail.trim().toLowerCase();
    } else {
      q = el.value.trim().toLowerCase();
    }
  }
  const existingLines = multi
    ? el.value
        .split(/[\n,]+/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : [];
  rxOptions = list.filter(
    (t) =>
      t.toLowerCase().includes(q) &&
      (!multi || !existingLines.includes(t.toLowerCase())),
  );
  if (!rxOptions.length) return;
  rxActive = el;
  rxCursor = -1;
  const menu = document.createElement("div");
  menu.id = "rxMatches";
  menu.role = "listbox";
  menu.innerHTML = rxOptions
    .map(
      (t, i) =>
        '<div role="option" id="rxMatch' +
        i +
        '" data-n="' +
        i +
        '">' +
        esc(t) +
        "</div>",
    )
    .join("");
  menu.onmousedown = (e) => e.preventDefault();
  menu.onclick = (e) => {
    const item = e.target.closest("[data-n]");
    if (item) pickMatch(+item.dataset.n);
  };
  D.append(menu);
  el.setAttribute("aria-expanded", "true");
  el.setAttribute("aria-controls", menu.id);
  const r = el.getBoundingClientRect(),
    below = innerHeight - r.bottom - 12,
    above = r.top - 12,
    up = below < 205 && above > below;
  Object.assign(menu.style, {
    left: r.left + "px",
    width: r.width + "px",
    maxHeight: Math.min(225, up ? above : below) + "px",
    [up ? "bottom" : "top"]:
      (up ? innerHeight - r.top + 5 : r.bottom + 5) + "px",
  });
}
function autoSizeRx(el) {
  if (!el || el.tagName !== "TEXTAREA") return;
  el.style.height = "auto";
  el.style.height = Math.max(64, el.scrollHeight + 2) + "px";
}
function pickMatch(n) {
  const el = rxActive,
    k = el.dataset.key,
    t = rxOptions[n],
    multi = isMultiRxField(el, k);
  let nextVal = t;
  if (multi && el.value.trim()) {
    const lastSep = Math.max(
      el.value.lastIndexOf("\n"),
      el.value.lastIndexOf(","),
    );
    if (lastSep >= 0) {
      const prefix = el.value.slice(0, lastSep + 1);
      nextVal = prefix + (prefix.endsWith(",") ? " " : "") + t;
    } else if (/\s+$/.test(el.value)) {
      nextVal = el.value.trimEnd() + ", " + t;
    }
  }
  el.value = nextVal;
  autoSizeRx(el);
  closeMatches();
  el.blur();
  if (k === "doc") changeDentist(t);
  else if (k === "template") useTemplate(String(templates.indexOf(t)));
  else setRx(k, nextVal, +el.dataset.index);
}
for (const event of ["focusin", "click", "input", "keydown", "focusout"])
  D.addEventListener(event, (e) => {
    const el = e.target;
    if (!el.matches(".rxEntry [data-key]")) return;
    const k = el.dataset.key,
      lookup = k === "doc" || k === "template";
    if (event === "focusout") {
      closeMatches();
      if (lookup)
        el.value = k === "doc" ? draft.doc : templates[draft.template] || "";
    } else if (event === "focusin") {
      if (lookup) el.select();
      showMatches(el, false);
    } else if (event === "click") {
      if (rxActive !== el) showMatches(el, false);
    } else if (event === "input") {
      autoSizeRx(el);
      if (!lookup) setRx(k, el.value, +el.dataset.index);
      else if (k === "template" && !el.value) draft.template = "";
      showMatches(el, true);
    } else if (!e.isComposing) {
      if (e.key === "Escape" && rxActive) {
        e.preventDefault();
        closeMatches();
      }
      if (
        e.key === "Enter" &&
        rxActive &&
        (rxCursor >= 0 || el.tagName === "INPUT")
      ) {
        e.preventDefault();
        pickMatch(Math.max(0, rxCursor));
      }
      if (["ArrowDown", "ArrowUp"].includes(e.key)) {
        if (!rxActive) showMatches(el, true);
        if (!rxActive) return;
        e.preventDefault();
        const len = rxOptions.length;
        rxCursor =
          e.key === "ArrowDown"
            ? (rxCursor + 1) % len
            : rxCursor <= 0
              ? len - 1
              : rxCursor - 1;
        D.querySelectorAll("#rxMatches [role=option]").forEach((item, i) => {
          item.setAttribute("aria-selected", i === rxCursor);
          if (i === rxCursor) {
            el.setAttribute("aria-activedescendant", item.id);
            item.scrollIntoView({ block: "nearest" });
          }
        });
      }
    }
  });
D.addEventListener("scroll", closeMatches);
window.addEventListener("resize", closeMatches);
function useTemplate(v) {
  draft.template = v;
  if (v === "") return;
  const t = [
    ["Routine check-up", "Consultation"],
    ["Cleaning appointment", "Dental cleaning"],
    ["Follow-up visit", "Review only"],
  ][+v];
  draft.complaint = t[0];
  draft.treatment = t[1];
  drawRx();
}
function extraDetails() {
  return (
    '<details class="full visitExtra" ' +
    (draft.plan || draft.gums || draft.lab || draft.clinicalNote ? "open" : "") +
    "><summary>Gums, treatment plan & lab work <small>Optional</small></summary><div class=rxgrid>" +
    rxField("gums", "Gum / periodontal check", "area") +
    rxField("plan", "Treatment plan", "area") +
    rxField("clinicalNote", "Clinical notes", "area") +
    rxField("lab", "Lab order") +
    rxField("labName", "Laboratory") +
    rxField("labDue", "Lab due date", "date") +
    "</div></details>"
  );
}
function fileArea() {
  return (
    '<div class="full visitFiles"><label class=dropzone>' +
    I("FolderOpen", 20) +
    '<b>Attach X-rays, photos or documents</b><small>Choose one or more images or PDF files</small><input multiple type=file accept="image/*,application/pdf" onchange="attachVisit(this)"></label><div id=fileList></div></div>'
  );
}
function attachVisit(el) {
  for (let file of el.files) {
    if (!(file.type.startsWith("image/") || file.type === "application/pdf"))
      continue;
    draft.files.push({
      name: file.name,
      url: URL.createObjectURL(file),
      img: file.type.startsWith("image/"),
    });
  }
  el.value = "";
  renderFiles();
  paintRx();
}
function renderFiles() {
  $("#fileList").innerHTML =
    draft.files
      .map(
        (f, i) =>
          '<div class="row attachment">' +
          (f.img ? '<img src="' + f.url + '" alt="">' : I("FileText")) +
          '<a class=grow href="' +
          f.url +
          '" download="' +
          esc(f.name) +
          '">' +
          esc(f.name) +
          "</a>" +
          B(
            "Remove",
            "draft.files.splice(" + i + ",1);renderFiles();paintRx()",
            "link",
            "Trash2",
          ) +
          "</div>",
      )
      .join("") +
    (draft.files.length
      ? "<small>Files stay with this visit. The printed sheet lists their names.</small>"
      : "");
}
const favorites = {};
function rememberChoices(r) {
  for (let obj of [r, ...r.meds])
    for (let key of [
      "name",
      "strength",
      "dose",
      "route",
      "frequency",
      "timing",
      "quantity",
      "duration",
      "labName",
      "lab",
      "plan",
      "treatment",
      "reason",
      "complaint",
      "advice",
      "tests",
      "instructions",
    ]) {
      let v = obj[key]?.trim();
      if (!v || v.length > 100 || defaults[key]?.includes(v)) continue;
      const k = branch + ":" + key;
      favorites[k] = [...new Set([v, ...(favorites[k] || [])])].slice(0, 12);
    }
}
function doctorDetails(doc) {
  let i = Math.max(0, docs.indexOf(doc));
  return {
    doc,
    doctor: defaults.doctor[i],
    reg: defaults.reg[i],
    qualification: defaults.qualification[i] || "BDS, Dental Surgeon",
    contact: defaults.contact[branch] || defaults.contact[0],
    address: defaults.address[branch] || defaults.address[0],
    email: i === 0 ? "shadabhashmi7@gmail.com" : "",
    timings:
      i === 0
        ? "Mon–Sat · Mor: 11:00 AM–2:30 PM | Eve: 7:00 PM–10:30 PM"
        : "",
    ...clinicInfo[branch + doc],
  };
}
function saveVisitRecords(r) {
  let a = people[r.p];
  function merge(z, items) {
    return [
      ...items.map((y) => ({ ...y, rx: r.id, p: r.p })),
      ...(z || []).filter((y) => y.rx !== r.id),
    ];
  }
  a.images = merge(
    a.images,
    r.files.filter((f) => f.img),
  );
  for (let i of [7, 9, 10]) {
    let prev = page;
    page = i;
    data();
    page = prev;
  }
  a.list10 = merge(
    a.list10,
    r.files.map((f) => ({
      fields: [f.name, f.img ? "Image" : "PDF"],
      status: "Uploaded",
      url: f.url,
    })),
  );
  a.list7 = merge(
    a.list7,
    [r.clinicalNote, r.gums, r.plan].some(Boolean)
      ? [
          {
            fields: [
              "Visit " + r.id,
              [r.clinicalNote, r.gums, r.plan].filter(Boolean).join(" · "),
            ],
            status: "Draft",
          },
        ]
      : [],
  );
  records.list9 = merge(
    records.list9,
    r.lab
      ? [
          {
            fields: [r.lab, r.labName || "Unassigned", r.labDue || "Pending"],
            status: "Ordered",
          },
        ]
      : [],
  );
  a.entries = merge(
    a.entries,
    (r.teeth || []).map((t) => ({
      t,
      s: "",
      tag: "Visit",
      note: r.diagnosis || r.treatment || "Visit " + r.id,
    })),
  );
}
