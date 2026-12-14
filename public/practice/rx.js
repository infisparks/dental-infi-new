let rxList = [],
  draft,
  rxSequence = 1,
  rxPages = [],
  previewTimer,
  rxFilter = "",
  clinicInfo = {};
const rxFields = [
  ["name", "Medicine / formulation", "e.g. medicine name"],
  ["strength", "Strength", "Strength and unit"],
  ["dose", "Dose", "Amount per dose"],
  ["route", "Route", "How to take"],
  ["frequency", "Frequency", "How often"],
  ["duration", "Duration", "Number of days"],
  ["timing", "Timing", "When to take"],
  ["quantity", "Quantity", "Total to dispense"],
  ["instructions", "Additional instructions", "Special directions"],
];
function newRx(id) {
  if (visitPatient === null || page !== 11 || p !== visitPatient) return go(11);
  const existing = rxList.find(
    (x) => x.id == id && x.p === visitPatient && x.branch === branch,
  );
  if (id != null && !existing) return;

  const dentist = todaysVisit(p)?.doc || docs[0];
  draft = existing
    ? structuredClone(existing)
    : {
        id: rxSequence++,
        p,
        branch,
        date: today,
        clinic: places[branch] + " Dental Clinic",
        ...doctorDetails(dentist),
        meds: [{}],
        status: "Draft",
        sex: patient().sex || "",
      };
  openVisitEditor();
}
function previousField(key, label, type = "text", hint = "", index = -1) {
  const v = esc((index < 0 ? draft : draft.meds[index])[key] || ""),
    attrs = `data-key="${key}" placeholder="${hint}" oninput="setRx('${key}',this.value,${index})"`;
  return (
    '<label class="' +
    (type == "area" ||
    ["instructions", "name", "address", "reason"].includes(key)
      ? "full"
      : "") +
    '">' +
    label +
    (type == "area"
      ? "<textarea " + attrs + ">" + v + "</textarea>"
      : '<input type="' + type + '" value="' + v + '" ' + attrs + ">") +
    "</label>"
  );
}
function setRx(k, v, i = -1) {
  (i < 0 ? draft : draft.meds[i])[k] = v;
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    if (D.open && $("#papers")) paintRx();
  }, 150);
}
function rxSection(title, content) {
  return card(
    stack(
      "<h3>" +
        I(title === "Visit details" ? "Stethoscope" : "CalendarClock", 19) +
        title +
        "</h3><div class=rxgrid>" +
        content +
        "</div>",
    ),
  );
}

function changeDentist(v) {
  Object.assign(draft, doctorDetails(v));
  drawRx();
}
function drawRx() {
  closeMatches();
  let expanded = [...D.querySelectorAll("details")].map((el) => el.open),
    y = D.scrollTop,
    x = draft,
    a = people[x.p],
    fields = rxField;
  let top = card(
    stack(
      spread(
        person(x.p, "ID " + (1001 + x.p) + " · " + a.phone),
        '<span class="pill ' +
          (a.alert == "None recorded" ? "green" : "orange") +
          '">' +
          esc(a.alert == "None recorded" ? "No alerts recorded" : a.alert) +
          "</span>",
      ) +
        "<div class=rxgrid>" +
        fields("date", "Visit date", "date") +
        fields("doc", "Dentist") +
        fields("sex", "Gender", "text", "Optional") +
        visitTemplate() +
        "</div>",
    ),
  );
  let practitioner = card(
    "<details><summary><b>Doctor & clinic details</b></summary><br><div class=rxgrid>" +
      fields("doctor", "Doctor name") +
      fields("qualification", "Qualification") +
      fields("reg", "Registration no.") +
      fields("contact", "Clinic phone") +
      fields("clinic", "Clinic name") +
      fields("address", "Clinic address") +
      "</div></details>",
  );
  let medicines = card(
    spread(
      "<h3>" + I("Pill", 19) + "Medicines</h3>",
      B("Add medicine", "addMed()", "link", "Plus"),
    ) +
      x.meds
        .map(
          (m, i) =>
            "<div class=medicine>" +
            spread(
              "<b>Medicine " + (i + 1) + "</b>",
              B(
                "Remove",
                "draft.meds.splice(" + i + ",1);drawRx()",
                "link",
                "Trash2",
              ),
            ) +
            "<div class=rxgrid>" +
            rxFields.map(([k, l, h]) => fields(k, l, "text", h, i)).join("") +
            "</div></div>",
        )
        .join("") +
      (x.meds.length
        ? B("Add another medicine", "addMed()", "btn", "Plus")
        : "<p>No medicines. You can save advice only.</p>"),
  );
  let clinical = rxSection(
    "Visit details",
    fields("complaint", "Reason for visit", "area") +
      fields("diagnosis", "Findings / diagnosis", "area") +
      fields("treatment", "Treatment today", "area") +
      extraDetails() +
      fileArea(),
  );
  let care = rxSection(
    "Advice & follow-up",
    fields("tests", "Tests or referrals", "area") +
      fields("advice", "Instructions for the patient", "area") +
      fields("follow", "Review date", "date") +
      '<div class="full radioTools">' +
      [3, 7, 14, 30]
        .map((n) => B("+" + n + " days", "reviewIn(" + n + ")", ""))
        .join("") +
      "</div>" +
      fields("reason", "Reason for review", "text", "Dental review") +
      fields("notes", "Additional notes", "area"),
  );
  D.innerHTML =
    D.firstElementChild.outerHTML +
    rxStepsBar() +
    "<div class=rxbody>" +
    stack(top + practitioner + clinical + medicines + care + inkSection()) +
    "<div class=rxpreview>" +
    spread(
      "<h3>Print preview</h3>",
      tools(
        "<small id=pageCount>A4</small>" +
          B("Back to editor", "jumpRx(5)", "link backEditor", "Pencil"),
      ),
    ) +
    "<div class=paperbox id=papers></div><p><small>Preview only · Use fictional patient details. Refreshing clears the session.</small></p></div></div><div class=rxfoot><p id=rxError class=rxerror></p>" +
    tools(
      B("Save draft", "commitRx('draft')", "btn", "Save") +
        B("Save", "commitRx('ready')", "btn", "Check") +
        B("Print", "commitRx('print')", "btn", "Printer") +
        B("Download PDF", "commitRx('pdf')", "primary", "FileDown"),
    ) +
    "</div>";
  D.querySelectorAll("details").forEach((el, i) => {
    if (expanded[i]) el.open = true;
  });
  renderFiles();
  bindInk();
  paintRx();
  D.scrollTop = y;
  markStep();
}
function addMed() {
  draft.meds.push({});
  drawRx();
  const input = D.querySelector(".medicine:last-of-type input");
  input?.scrollIntoView({ block: "center" });
  input?.focus({ preventScroll: true });
}
function commitRx(action) {
  let x = draft,
    err = (t) => {
      D.querySelector(".rxpreview")?.classList.remove("enlarged");
      $("#rxError").textContent = t;
    };
  if (!x.date || !x.doctor.trim() || !x.clinic.trim())
    return err("Enter a date, clinic and doctor name.");
  if (x.follow && x.follow < x.date)
    return err("The review date cannot be earlier than the visit.");
  if (
    action != "draft" &&
    x.meds.some((m) => !m.name?.trim() && Object.values(m).some(Boolean))
  )
    return err("Enter the name of each medicine or remove its row.");
  let r = structuredClone(x);
  if (action != "draft") {
    r.meds = r.meds.filter((m) => m.name?.trim());
    if (
      !r.meds.length &&
      !r.strokes?.length &&
      !r.files?.length &&
      ![
        r.advice,
        r.diagnosis,
        r.treatment,
        r.tests,
        r.notes,
        r.gums,
        r.plan,
        r.clinicalNote,
        r.lab,
        r.complaint,
      ].some((t) => t?.trim())
    )
      return err(
        "Write a medicine, clinical detail or advice before exporting.",
      );
  }
  r.status = action == "draft" ? "Draft" : "Ready";
  patient().sex = r.sex;
  rememberChoices(r);
  clinicInfo[branch + r.doc] = Object.fromEntries(
    [
      "doc",
      "doctor",
      "clinic",
      "qualification",
      "reg",
      "address",
      "contact",
    ].map((k) => [k, r[k]]),
  );
  rxList = [r, ...rxList.filter((z) => z.id != r.id)];
  let prev = follows.find((z) => z.rx == r.id);
  follows = follows.filter((z) => z.rx != r.id);
  if (r.follow) {
    follows.push({
      p: r.p,
      branch,
      rx: r.id,
      doc: r.doc,
      reason: r.reason || "Dental review",
      date: r.follow,
      status: prev?.date == r.follow ? prev.status : "Pending",
    });
    fs = r.follow < fs ? r.follow : fs;
    fe = r.follow > fe ? r.follow : fe;
    findFollow = "";
    fdoc = "All providers";
  }
  rxFilter = "";
  p = r.p;
  saveVisitRecords(r);
  selectVisit(r.p);
  if (action == "pdf" || action == "print")
    exportSaved(r.id, action == "print");
  toast(
    r.follow ? "Prescription saved · Follow-up added" : "Prescription saved",
  );
}
function paintRx() {
  rxPages = makePages(draft);
  $("#papers").replaceChildren(...rxPages);
  $("#pageCount").textContent =
    "A4 · " + rxPages.length + " page" + (rxPages.length == 1 ? "" : "s");
}
function makePages(r) {
  const pages = [],
    a = people[r.p],
    ink = "#172846",
    purple = "#5f42d9",
    gray = "#52617a";
  let c, y, ctx;
  const font = (size, bold) => {
    ctx.font = (bold ? "650 " : "420 ") + size + "px Inter, sans-serif";
  };
  function txt(t, x, Y, size = 14, b = false, color = ink) {
    font(size, b);
    ctx.fillStyle = color;
    ctx.fillText(t, x, Y);
  }
  function line(Y) {
    ctx.fillStyle = "#dae0ec";
    ctx.fillRect(46, Y, 702, 1);
  }
  function pageStart() {
    c = document.createElement("canvas");
    c.width = 1588;
    c.height = 2246;
    pages.push(c);
    ctx = c.getContext("2d");
    ctx.scale(2, 2);
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 794, 1123);
    ctx.fillStyle = "#1c2947";
    ctx.fillRect(0, 0, 794, 9);
    ctx.fillStyle = purple;
    ctx.fillRect(0, 0, 194, 9);
    txt("InfiDental", 46, 55, 25, true, ink);
    txt("PRESCRIPTION    /    RX-" + r.id, 526, 51, 13, true, gray);
    line(74);
    y = 103;
  }
  function space(h) {
    if (y + h > 994) pageStart();
  }
  function wrap(v, size, b, width = 696) {
    font(size, b);
    let lines = [];
    for (let paragraph of String(v).split("\n")) {
      let line = "";
      for (let w of paragraph.split(/\s+/)) {
        if (
          ctx.measureText((line ? line + " " : "") + w).width > width &&
          line
        ) {
          lines.push(line);
          line = "";
        }
        if (ctx.measureText(w).width > width) {
          for (let ch of w) {
            if (ctx.measureText(line + ch).width > width) {
              lines.push(line);
              line = "";
            }
            line += ch;
          }
        } else line += (line ? " " : "") + w;
      }
      lines.push(line);
    }
    return lines;
  }
  function textBlock(s, size = 15, b = false, color = ink, pad = 0) {
    if (!s) return;
    for (let t of wrap(s, size, b, 696 - pad)) {
      space(size + 8);
      txt(t, 46 + pad, y, size, b, color);
      y += size + 8;
    }
  }
  function section(title, v) {
    if (!v?.trim()) return;
    space(65);
    y += 8;
    textBlock(title.toUpperCase(), 12, true, purple);
    textBlock(v);
    y += 4;
  }
  pageStart();
  textBlock(r.clinic, 22, true);
  textBlock(
    [r.address, r.contact].filter(Boolean).join("  ·  "),
    13,
    false,
    gray,
  );
  textBlock(
    [r.doctor, r.qualification, r.reg ? "Reg. " + r.reg : ""]
      .filter(Boolean)
      .join("  ·  "),
    15,
    true,
  );
  y += 5;
  line(y);
  y += 28;
  let age =
    Number(r.date.slice(0, 4)) -
    Number(a.birth.slice(0, 4)) -
    (r.date.slice(5) < a.birth.slice(5) ? 1 : 0);
  space(84);
  textBlock(
    [
      a.name,
      a.birth && age >= 0 ? age + " yrs" : "",
      r.sex,
      "ID " + (1001 + r.p),
    ]
      .filter(Boolean)
      .join("   ·   "),
    17,
    true,
  );
  textBlock(
    [a.phone, r.date && pretty(r.date)].filter(Boolean).join("   ·   "),
    14,
    false,
    gray,
  );
  if (a.alert && a.alert != "None recorded")
    textBlock("Alert: " + a.alert, 14, true, "#ab4a34");
  section("Reason for visit", r.complaint);
  section("Diagnosis", r.diagnosis);
  if (r.teeth?.length) section("Select affected teeth", r.teeth.join(", "));
  section("Treatment", r.treatment);
  section("Gum check", r.gums);
  section("Treatment plan", r.plan);
  if (r.lab)
    section(
      "Lab work",
      [r.lab, r.labName, r.labDue && pretty(r.labDue)]
        .filter(Boolean)
        .join(" · "),
    );
  section("Visit notes", r.clinicalNote);
  let meds = r.meds.filter((m) => Object.values(m).some(Boolean));
  if (meds.length) {
    space(95);
    y += 12;
    textBlock("Rx   /   Medicines", 18, true, purple);
    meds.forEach((m, i) => {
      space(70);
      textBlock(
        i + 1 + ".  " + [m.name, m.strength].filter(Boolean).join("  ·  "),
        16,
        true,
      );
      textBlock(
        rxFields
          .slice(2, -1)
          .filter(([k]) => m[k])
          .map(([k, l]) => l + ": " + m[k])
          .join("   ·   "),
        14,
        false,
        ink,
        22,
      );
      textBlock(m.instructions, 14, false, gray, 22);
      y += 8;
    });
  }
  section("Investigations / referrals", r.tests);
  section("Advice & aftercare", r.advice);
  section("Notes", r.notes);
  if (r.files?.length)
    section("Attached files", r.files.map((f) => f.name).join(", "));
  section(
    "Follow-up",
    [r.follow && pretty(r.follow), r.reason].filter(Boolean).join("  ·  "),
  );
  if (r.strokes?.length) {
    space(272);
    textBlock("HANDWRITTEN NOTES", 12, true, purple);
    paintInk(ctx, r.strokes, 46, y, 696);
    y += 245;
  }
  pages.forEach((v, i) => {
    ctx = v.getContext("2d");
    line(1010);
    txt("Doctor’s signature", 558, 1071, 13, false, gray);
    txt("________________________", 550, 1054, 13, false, gray);
    txt("Demo · Not valid for dispensing", 46, 1047, 13, true, gray);
    txt(
      "RX-" + r.id + "    /    Page " + (i + 1) + " of " + pages.length,
      46,
      1071,
      12,
      false,
      gray,
    );
  });
  return pages;
}
function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function pdfBlob(pages) {
  const chunks = [],
    starts = [0],
    encoder = new TextEncoder();
  let length = 0;
  const push = (x) => {
    let bytes = typeof x == "string" ? encoder.encode(x) : x;
    chunks.push(bytes);
    length += bytes.length;
  };
  const obj = (n, v) => {
    starts[n] = length;
    push(n + " 0 obj\n" + v + "\nendobj\n");
  };
  push("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(
    2,
    "<< /Type /Pages /Count " +
      pages.length +
      " /Kids [" +
      pages.map((_, i) => 3 + 3 * i + " 0 R").join(" ") +
      "] >>",
  );
  pages.forEach((canvas, i) => {
    const n = 3 + 3 * i,
      bytes = Uint8Array.from(
        atob(canvas.toDataURL("image/jpeg", 0.96).split(",")[1]),
        (v) => v.charCodeAt(0),
      ),
      ops = "q 595.28 0 0 841.89 0 0 cm /Sheet Do Q\n";
    obj(
      n,
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Sheet " +
        (n + 1) +
        " 0 R >> >> /Contents " +
        (n + 2) +
        " 0 R >>",
    );
    starts[n + 1] = length;
    push(
      n +
        1 +
        " 0 obj\n<< /Type /XObject /Subtype /Image /Width " +
        canvas.width +
        " /Height " +
        canvas.height +
        " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
        bytes.length +
        " >>\nstream\n",
    );
    push(bytes);
    push("\nendstream\nendobj\n");
    obj(
      n + 2,
      "<< /Length " + ops.length + " >>\nstream\n" + ops + "endstream",
    );
  });
  let at = length;
  push("xref\n0 " + starts.length + "\n0000000000 65535 f \n");
  starts
    .slice(1)
    .forEach((n) => push(String(n).padStart(10, "0") + " 00000 n \n"));
  push(
    "trailer\n<< /Size " +
      starts.length +
      " /Root 1 0 R >>\nstartxref\n" +
      at +
      "\n%%EOF\n",
  );
  return new Blob(chunks, { type: "application/pdf" });
}
function printOnly() {
  document.body.classList.add("printing");
  window.print();
}
window.addEventListener("afterprint", () => {
  document.body.classList.remove("printing");
  $("#printout").replaceChildren();
});
function exportSaved(id, print) {
  let r = rxList.find((x) => x.id == id);
  if (r.status == "Draft") {
    newRx(id);
    commitRx(print ? "print" : "pdf");
    return;
  }
  let pages = makePages(r);
  if (print) {
    $("#printout").replaceChildren(...pages);
    printOnly();
  } else
    saveBlob(pdfBlob(pages), "InfiDental-RX-" + id + "-" + r.date + ".pdf");
}
const rxSteps = [
  "Patient",
  "Visit details",
  "Medicines",
  "Follow-up",
  "Handwriting",
  "Preview",
];
function jumpRx(i) {
  let target =
    i == 5
      ? D.querySelector(".rxpreview")
      : D.querySelectorAll(".rxbody>.stack>.card")[[0, 2, 3, 4, 5][i]];
  let preview = D.querySelector(".rxpreview");
  if (i == 5 && innerWidth > 1020) {
    D.querySelector(".paperbox").scrollTop = 0;
    preview.classList.toggle("enlarged");
    markStep();
    return;
  }
  preview.classList.remove("enlarged");
  if (target) target.scrollIntoView({ block: "start", behavior: "smooth" });
}
function rxStepsBar() {
  return (
    "<div class=rxsteps>" +
    rxSteps
      .map((s, i) =>
        B(
          s,
          "jumpRx(" + i + ")",
          i == 0 ? "on" : "",
          [
            "CircleUserRound",
            "Stethoscope",
            "Pill",
            "CalendarClock",
            "Pencil",
            "FileText",
          ][i],
        ),
      )
      .join("") +
    "</div>"
  );
}
function markStep() {
  let active = 0,
    els = [
      ...D.querySelectorAll(".rxbody>.stack>.card"),
      D.querySelector(".rxpreview"),
    ];
  if (!D.open || !D.classList.contains("wide")) return;
  els.forEach((el, i) => {
    if (
      el &&
      el.getBoundingClientRect().top < 185 &&
      (i < 6 || innerWidth <= 1020)
    )
      active = [0, 0, 1, 2, 3, 4, 5][i];
  });
  if (D.scrollHeight - D.scrollTop - D.clientHeight < 6)
    active = innerWidth > 1020 ? 4 : 5;
  if (D.querySelector(".enlarged")) active = 5;
  D.querySelectorAll(".rxsteps button").forEach((b, i) =>
    b.classList.toggle("on", active == i),
  );
}
D.addEventListener("scroll", markStep, { passive: true });
function reviewIn(n) {
  if (!draft.date) return;
  draft.follow = offset(draft.date, n);
  D.querySelector("input[data-key=follow]").value = draft.follow;
  paintRx();
}
function inkSection() {
  return card(
    stack(
      spread(
        row(
          '<span class="tile purple">' +
            I("Pencil") +
            "</span><h3>Handwritten notes</h3>",
        ),
        tools(
          B("Undo", "undoInk()", "link") + B("Clear", "clearInk()", "link"),
        ),
      ) +
        '<p>Use a pen, finger or mouse. Your notes appear on the PDF.</p><canvas class=inkpad width=1200 height=400 aria-label="Handwritten notes"></canvas>',
    ),
  );
}
function paintInk(ctx, strokes, x = 0, y = 0, w = 1200) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / 1200, w / 1200);
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#203e86";
  for (const stroke of strokes || []) {
    if (!stroke.length) continue;
    ctx.beginPath();
    ctx.moveTo(...stroke[0]);
    for (let pt of stroke) ctx.lineTo(...pt);
    ctx.lineTo(stroke.at(-1)[0] + 0.1, stroke.at(-1)[1] + 0.1);
    ctx.stroke();
  }
  ctx.restore();
}
function redrawInk() {
  let c = D.querySelector(".inkpad"),
    ctx = c.getContext("2d");
  ctx.clearRect(0, 0, c.width, c.height);
  paintInk(ctx, draft.strokes);
}
function undoInk() {
  draft.strokes?.pop();
  redrawInk();
  paintRx();
}
function clearInk() {
  draft.strokes = [];
  redrawInk();
  paintRx();
}
function bindInk() {
  let c = D.querySelector(".inkpad"),
    id = null;
  draft.strokes ??= [];
  function point(e) {
    let b = c.getBoundingClientRect();
    return [
      Math.round(((e.clientX - b.left) * 1200) / b.width),
      Math.round(((e.clientY - b.top) * 400) / b.height),
    ];
  }
  redrawInk();
  c.onpointerdown = (e) => {
    if (id != null) return;
    id = e.pointerId;
    c.setPointerCapture(id);
    draft.strokes.push([point(e)]);
    redrawInk();
  };
  c.onpointermove = (e) => {
    if (e.pointerId != id) return;
    let z = draft.strokes.at(-1);
    z.push(point(e));
    paintInk(c.getContext("2d"), [z.slice(-2)]);
  };
  c.onpointerup =
    c.onpointercancel =
    c.onlostpointercapture =
      (e) => {
        if (e.pointerId == id) {
          id = null;
          paintRx();
        }
      };
}
function chooseTooth(n) {
  let list = draft.teeth || [];
  draft.teeth = list.includes(n)
    ? list.filter((x) => x != n)
    : [...list, n].sort((a, b) => a - b);
  D.querySelectorAll("[data-tooth]").forEach((x) =>
    x.classList.toggle("on", draft.teeth.includes(+x.dataset.tooth)),
  );
  paintRx();
}
function rxTeeth() {
  return (
    '<details class="full teethpick"><summary>Select affected teeth</summary><div class="toothPickGrid">' +
    Array.from({ length: 32 }, (_, i) => {
      let n = i < 16 ? i + 1 : 48 - i;
      return (
        '<button type=button data-tooth="' +
        n +
        '" class="' +
        (draft.teeth?.includes(n) ? "on" : "") +
        '" onclick="chooseTooth(' +
        n +
        ')">' +
        n +
        "</button>"
      );
    }).join("") +
    "</div></details>"
  );
}
