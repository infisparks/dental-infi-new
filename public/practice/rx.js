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
        clinic:
          (typeof defaults !== "undefined" && defaults.clinic[branch]) ||
          places[branch] + " Dental Clinic",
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
      '<div class=rxPatientBar>' +
        person(
          x.p,
          [
            "ID #" + (1001 + x.p),
            a.gender || x.sex,
            a.age ? a.age + (a.ageUnit ? a.ageUnit[0].toLowerCase() : "y") : "",
            a.phone,
          ]
            .filter(Boolean)
            .join(" · "),
        ) +
        '<div class=rxMetaChips>' +
        '<span class=rxChip>' + esc(pretty(x.date)) + "</span>" +
        '<span class=rxChip>' + esc(x.doc || x.doctor) + "</span>" +
        '<span class=rxChip>' + esc(x.clinic) + "</span>" +
        '<span class="pill ' +
        (a.alert == "None recorded" ? "green" : "orange") +
        '">' +
        esc(a.alert == "None recorded" ? "No alerts" : a.alert) +
        "</span>" +
        "</div></div>" +
        "<div class=rxgrid>" +
        visitTemplate() +
        "</div>",
    ),
  );
  let dentalChart = card(
    stack(
      spread(
        "<h3>" + I("Stethoscope", 19) + "Dental Chart & Affected Teeth</h3>",
        "<small>Upper (1–16) · Lower (32–17)</small>",
      ) + rxTeeth(),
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
  let medCell = (key, hint, m, i) =>
    '<td><span class="rxEntry"><input autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" data-key="' +
    key +
    '" data-index="' +
    i +
    '" placeholder="' +
    esc(hint) +
    '" value="' +
    esc(m[key] || "") +
    '">' +
    I("ChevronDown", 14) +
    "</span></td>";
  let medicines = card(
    spread(
      "<h3>" + I("Pill", 19) + "Rx / Medicines</h3>",
      B("Add medicine", "addMed()", "link", "Plus"),
    ) +
      (x.meds.length
        ? '<div class=rxMedTableWrap><table class=rxMedTable><thead><tr><th>#</th><th>Medicine</th><th>Dose</th><th>Frequency</th><th>Duration</th><th>Timing</th><th></th></tr></thead><tbody>' +
          x.meds
            .map(
              (m, i) =>
                "<tr><td><b>" +
                (i + 1) +
                "</b></td>" +
                medCell("name", "e.g. Amoxicillin 500mg", m, i) +
                medCell("dose", "1 tab", m, i) +
                medCell("frequency", "1-0-1", m, i) +
                medCell("duration", "5 days", m, i) +
                medCell("timing", "After food", m, i) +
                '<td><button type=button class=regIconDel style="width:32px;height:32px" aria-label="Remove medicine" onclick="draft.meds.splice(' +
                i +
                ',1);drawRx();paintRx()">' +
                I("Trash2", 15) +
                "</button></td></tr>",
            )
            .join("") +
          "</tbody></table></div>"
        : "<p>No medicines. You can save clinical notes or advice only.</p>") +
      '<div style="margin-top:10px">' +
      B("Add medicine", "addMed()", "btn", "Plus") +
      "</div>",
  );
  let clinical = rxSection(
    "Clinical Assessment",
    fields("complaint", "Chief complaint / reason for visit", "area") +
      fields("diagnosis", "Clinical findings / diagnosis", "area") +
      fields("treatment", "Treatment done today", "area") +
      extraDetails() +
      fileArea(),
  );
  let care = rxSection(
    "Advice & follow-up",
    fields("tests", "Investigations / X-rays / referrals", "area") +
      fields("advice", "Post-treatment instructions", "area") +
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
    stack(top + dentalChart + clinical + medicines + care + practitioner + inkSection()) +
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
  if (typeof autoSizeRx === "function")
    D.querySelectorAll(".rxEntry textarea").forEach(autoSizeRx);
  paintRx();
  D.scrollTop = y;
  markStep();
}
function addMed() {
  draft.meds.push({});
  drawRx();
  const input = D.querySelector(".rxMedTable tbody tr:last-child input");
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
  function section(title, v, asPoints = false) {
    if (!v?.trim()) return;
    space(65);
    y += 8;
    textBlock(title.toUpperCase(), 12, true, purple);
    if (asPoints) {
      const items = String(v)
        .split(/\n|(?<=[^0-9]),\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      items.forEach((item) => {
        textBlock("•  " + item, 14, false, ink, 8);
      });
    } else {
      textBlock(v);
    }
    y += 4;
  }
  pageStart();
  textBlock(r.clinic, 22, true);
  textBlock(
    [r.address, r.contact, r.email].filter(Boolean).join("  ·  "),
    12,
    false,
    gray,
  );
  if (r.timings)
    textBlock(r.timings, 12, false, gray);
  textBlock(
    [r.doctor, r.qualification, r.reg ? "Reg: " + r.reg : ""]
      .filter(Boolean)
      .join("  ·  "),
    15,
    true,
  );
  y += 6;
  line(y);
  y += 18;
  let computedAge =
    a.age != null && a.age !== ""
      ? a.age + " " + (a.ageUnit ? a.ageUnit.toLowerCase() + (a.age == 1 ? "" : "s") : "yrs")
      : a.birth
        ? Number(r.date.slice(0, 4)) -
          Number(a.birth.slice(0, 4)) -
          (r.date.slice(5) < a.birth.slice(5) ? 1 : 0) +
          " yrs"
        : "";
  space(110);
  const boxTop = y;
  const hasAlert = a.alert && a.alert != "None recorded";
  const boxHeight = (a.address ? 76 : 56) + (hasAlert ? 22 : 0);
  ctx.fillStyle = "#f7f8fc";
  ctx.fillRect(46, boxTop, 702, boxHeight);
  ctx.strokeStyle = "#e1e5ef";
  ctx.strokeRect(46, boxTop, 702, boxHeight);
  y = boxTop + 22;
  textBlock(
    [
      (a.title ? a.title + " " : "") + a.name,
      computedAge,
      a.gender || r.sex,
      "UHID #" + (1001 + r.p),
    ]
      .filter(Boolean)
      .join("   ·   "),
    16,
    true,
    ink,
    14,
  );
  textBlock(
    [a.phone, r.date && "Date: " + pretty(r.date)].filter(Boolean).join("   ·   "),
    13,
    false,
    gray,
    14,
  );
  if (a.address)
    textBlock("Address: " + a.address, 13, false, gray, 14);
  if (hasAlert)
    textBlock("Medical Alert: " + a.alert, 13, true, "#b43728", 14);
  y = boxTop + boxHeight + 18;

  section("Chief complaint / reason for visit", r.complaint, true);
  section("Clinical findings / diagnosis", r.diagnosis, true);
  if (r.teeth?.length) {
    space(112);
    y += 6;
    textBlock("DENTAL CHART / AFFECTED TEETH", 12, true, purple);
    textBlock("Selected Teeth: " + r.teeth.map((t) => "#" + t).join(", "), 14, true, ink);
    const drawMiniArch = (nums, archY) => {
      nums.forEach((n, idx) => {
        const xPos = 46 + idx * 42 + (idx >= 8 ? 14 : 0);
        const active = r.teeth.includes(n);
        ctx.fillStyle = active ? "#5f42d9" : "#f4f6fb";
        ctx.fillRect(xPos, archY, 36, 22);
        ctx.strokeStyle = active ? "#5f42d9" : "#d6dce8";
        ctx.strokeRect(xPos, archY, 36, 22);
        font(11, true);
        ctx.fillStyle = active ? "#ffffff" : "#4b5870";
        const tw = ctx.measureText(String(n)).width;
        ctx.fillText(String(n), xPos + (36 - tw) / 2, archY + 15);
      });
    };
    drawMiniArch(Array.from({ length: 16 }, (_, i) => i + 1), y);
    drawMiniArch(Array.from({ length: 16 }, (_, i) => 32 - i), y + 26);
    y += 60;
  }
  section("Treatment done today", r.treatment, true);
  section("Gum / periodontal check", r.gums, true);
  section("Treatment plan", r.plan, true);
  if (r.lab)
    section(
      "Lab work",
      [r.lab, r.labName, r.labDue && "Due: " + pretty(r.labDue)]
        .filter(Boolean)
        .join(" · "),
    );
  section("Clinical notes", r.clinicalNote, true);
  let meds = r.meds.filter((m) => Object.values(m).some(Boolean));
  if (meds.length) {
    space(110);
    y += 10;
    textBlock("Rx   /   PRESCRIBED MEDICINES", 15, true, purple);
    ctx.fillStyle = "#f3f4fa";
    ctx.fillRect(46, y, 702, 26);
    ctx.strokeStyle = "#dfe4ef";
    ctx.strokeRect(46, y, 702, 26);
    txt("#", 54, y + 17, 12, true, gray);
    txt("Medicine & Strength", 80, y + 17, 12, true, gray);
    txt("Dose / Route", 330, y + 17, 12, true, gray);
    txt("Frequency & Timing", 460, y + 17, 12, true, gray);
    txt("Duration / Qty", 620, y + 17, 12, true, gray);
    y += 34;
    meds.forEach((m, i) => {
      space(56);
      const medTitle = [m.name, m.strength].filter(Boolean).join(" · ") || "—";
      const doseRoute = [m.dose, m.route].filter(Boolean).join(" · ") || "—";
      const freqTime = [m.frequency, m.timing].filter(Boolean).join(" · ") || "—";
      const durQty = [m.duration, m.quantity].filter(Boolean).join(" · ") || "—";
      txt(String(i + 1) + ".", 54, y + 14, 13, true, ink);
      txt(medTitle.slice(0, 32), 80, y + 14, 13, true, ink);
      txt(doseRoute.slice(0, 18), 330, y + 14, 12, false, ink);
      txt(freqTime.slice(0, 22), 460, y + 14, 12, false, ink);
      txt(durQty.slice(0, 18), 620, y + 14, 12, false, ink);
      y += 22;
      if (m.instructions) {
        textBlock("Note: " + m.instructions, 12, false, gray, 34);
      }
      ctx.fillStyle = "#eceff6";
      ctx.fillRect(46, y + 2, 702, 1);
      y += 10;
    });
  }
  section("Investigations / referrals", r.tests, true);
  section("Advice & aftercare", r.advice, true);
  section("Notes", r.notes, true);
  if (r.files?.length)
    section("Attached files", r.files.map((f) => f.name).join(", "));
  section(
    "Follow-up",
    [r.follow && pretty(r.follow), r.reason].filter(Boolean).join("  ·  "),
  );
  if (r.strokes?.length) {
    space(435);
    textBlock("HANDWRITTEN NOTES", 12, true, purple);
    paintInk(ctx, r.strokes, 46, y, 696);
    y += 412;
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
        '<p>Use a pen, finger or mouse. Your notes appear on the PDF.</p><canvas class=inkpad width=1200 height=700 aria-label="Handwritten notes"></canvas>',
    ),
  );
}
function paintInk(ctx, strokes, x = 0, y = 0, w = 1200) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / 1200, w / 1200);
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#203e86";
  ctx.fillStyle = "#203e86";
  for (const stroke of strokes || []) {
    if (!stroke.length) continue;
    if (stroke.length === 1) {
      ctx.beginPath();
      ctx.arc(stroke[0][0], stroke[0][1], 1.75, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(stroke[0][0], stroke[0][1]);
    for (let i = 1; i < stroke.length - 1; i++) {
      const midX = (stroke[i][0] + stroke[i + 1][0]) / 2;
      const midY = (stroke[i][1] + stroke[i + 1][1]) / 2;
      ctx.quadraticCurveTo(stroke[i][0], stroke[i][1], midX, midY);
    }
    const last = stroke[stroke.length - 1];
    ctx.lineTo(last[0], last[1]);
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
let inkPreviewTimer;
function bindInk() {
  let c = D.querySelector(".inkpad"),
    id = null;
  if (!c) return;
  draft.strokes ??= [];
  function point(e) {
    let b = c.getBoundingClientRect();
    return [
      Math.round(((e.clientX - b.left) * c.width) / b.width),
      Math.round(((e.clientY - b.top) * c.height) / b.height),
    ];
  }
  redrawInk();
  c.ontouchstart = (e) => e.preventDefault();
  c.ondblclick = (e) => e.preventDefault();
  c.onpointerdown = (e) => {
    e.preventDefault();
    clearTimeout(inkPreviewTimer);
    id = e.pointerId;
    try {
      c.setPointerCapture(id);
    } catch {}
    const pt = point(e);
    draft.strokes.push([pt]);
    paintInk(c.getContext("2d"), [[pt]]);
  };
  c.onpointermove = (e) => {
    if (e.pointerId != id) return;
    e.preventDefault();
    let z = draft.strokes.at(-1);
    if (!z) return;
    const ctx2d = c.getContext("2d");
    const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of events) {
      const pt = point(ev);
      const prev = z.at(-1);
      if (prev && Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) < 2) continue;
      z.push(pt);
      if (z.length >= 3) {
        const p0 = z[z.length - 3];
        const p1 = z[z.length - 2];
        const p2 = pt;
        ctx2d.save();
        ctx2d.lineWidth = 3.5;
        ctx2d.lineCap = "round";
        ctx2d.lineJoin = "round";
        ctx2d.strokeStyle = "#203e86";
        ctx2d.beginPath();
        ctx2d.moveTo((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2);
        ctx2d.quadraticCurveTo(p1[0], p1[1], (p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2);
        ctx2d.stroke();
        ctx2d.restore();
      } else {
        paintInk(ctx2d, [z]);
      }
    }
  };
  const endStroke = (e) => {
    if (e.pointerId == id) {
      id = null;
      redrawInk();
      clearTimeout(inkPreviewTimer);
      inkPreviewTimer = setTimeout(() => {
        if (D.open && $("#papers")) paintRx();
      }, 350);
    }
  };
  c.onpointerup = c.onpointercancel = c.onlostpointercapture = endStroke;
}
function chooseTooth(n) {
  let list = draft.teeth || [];
  draft.teeth = list.includes(n)
    ? list.filter((x) => x != n)
    : [...list, n].sort((a, b) => a - b);
  D.querySelectorAll("[data-tooth]").forEach((x) =>
    x.classList.toggle("on", draft.teeth.includes(+x.dataset.tooth)),
  );
  const bar = $("#rxSelectedTeethBar");
  if (bar) bar.innerHTML = rxSelectedTeethHtml();
  paintRx();
}
function clearTeeth() {
  draft.teeth = [];
  D.querySelectorAll("[data-tooth]").forEach((x) => x.classList.remove("on"));
  const bar = $("#rxSelectedTeethBar");
  if (bar) bar.innerHTML = rxSelectedTeethHtml();
  paintRx();
}
function rxSelectedTeethHtml() {
  const list = draft.teeth || [];
  return list.length
    ? "<span><b>Selected Teeth:</b> " +
        list.map((t) => "#" + t).join(", ") +
        "</span>" +
        B("Clear", "clearTeeth()", "link")
    : "<span>Click any tooth above to mark affected or treated teeth</span>";
}
function rxTeeth() {
  const upper = Array.from({ length: 16 }, (_, i) => i + 1);
  const lower = Array.from({ length: 16 }, (_, i) => 32 - i);
  const renderRow = (nums, isLower) =>
    '<div class=rxArchRow>' +
    nums
      .map((n, idx) => {
        const art =
          typeof toothArt === "function"
            ? toothArt(idx, isLower)
            : "";
        const btn =
          '<button type=button data-tooth="' +
          n +
          '" class="rxToothBtn ' +
          (draft.teeth?.includes(n) ? "on" : "") +
          '" onclick="chooseTooth(' +
          n +
          ')">' +
          (isLower ? art + "<span>" + n + "</span>" : "<span>" + n + "</span>" + art) +
          "</button>";
        return idx === 8 ? '<div class=rxArchMid></div>' + btn : btn;
      })
      .join("") +
    "</div>";
  return (
    '<div class=rxArchWrap>' +
    renderRow(upper, false) +
    renderRow(lower, true) +
    "</div>" +
    '<div id=rxSelectedTeethBar class=rxSelectedBar>' +
    rxSelectedTeethHtml() +
    "</div>"
  );
}

function openPatientRx(pid, rxId = null) {
  p = pid;
  visitPatient = pid;
  page = 11;
  if (rxId != null) newRx(rxId);
  else newRx();
}

function patientRxHistoryCard(pid) {
  const list = rxList.filter((r) => r.p === pid && r.branch === branch);
  return card(
    stack(
      spread(
        "<h2>Prescription history</h2>",
        add("New prescription", "openPatientRx(" + pid + ")"),
      ) +
        (list.length
          ? table(
              "Date|Chief complaint / Diagnosis|Teeth|Medicines|Status|Actions",
              list.map((r) => [
                r.date,
                esc(r.complaint || r.diagnosis || "Dental consultation"),
                r.teeth?.length ? r.teeth.map((t) => "#" + t).join(", ") : "—",
                r.meds?.filter((m) => m.name).length
                  ? r.meds
                      .filter((m) => m.name)
                      .map((m) => esc(m.name))
                      .join(", ")
                  : "Advice only",
                pill(r.status || "Ready"),
                tools(
                  B("Open", "openPatientRx(" + pid + "," + r.id + ")", "link") +
                    B("Print", "exportSaved(" + r.id + ",true)", "link", "Printer"),
                ),
              ]),
            )
          : "<p>No prescriptions recorded yet for this patient.</p>"),
    ),
  );
}

(function seedPrescriptions() {
  if (rxList.length || typeof people === "undefined") return;
  const caseTemplates = [
    {
      teeth: [14, 15],
      complaint: "Severe throbbing pain in upper right back tooth",
      diagnosis: "Acute irreversible pulpitis (#14), Deep caries (#15)",
      treatment: "Access opening & pulp extirpation done for #14; temporary dressing placed",
      gums: "Mild localized gingivitis",
      plan: "Complete RCT #14 followed by Zirconia crown; composite restoration #15",
      tests: "IOPA X-ray #14, #15",
      advice: "Avoid chewing from right side. Warm saline rinses twice daily.",
      followOffset: 3,
      reason: "Obturation & crown prep",
      meds: [
        { name: "Augmentin 625 Duo", dose: "1 tab", frequency: "1-0-1", duration: "5 days", timing: "After food" },
        { name: "Zerodol-SP", dose: "1 tab", frequency: "1-0-1", duration: "3 days", timing: "After food" },
        { name: "Pan-D", dose: "1 cap", frequency: "1-0-0", duration: "5 days", timing: "Before breakfast" },
      ],
    },
    {
      teeth: [14],
      complaint: "Follow-up for root canal obturation",
      diagnosis: "Asymptomatic #14 post BMP",
      treatment: "Master cone check & obturation completed for #14",
      advice: "Crown preparation scheduled next visit.",
      followOffset: 7,
      reason: "Crown impression",
      meds: [
        { name: "Ibuprofen 400mg", dose: "1 tab", frequency: "SOS", duration: "2 days", timing: "After food" },
      ],
    },
    {
      teeth: [36],
      complaint: "Swelling and pain in lower left molar",
      diagnosis: "Periapical abscess #36",
      treatment: "Emergency drainage & occlusal relief",
      tests: "OPG / IOPA #36",
      advice: "Complete full antibiotic course. Apply cold compress if swelling persists.",
      followOffset: 5,
      reason: "Re-evaluation & RCT",
      meds: [
        { name: "Amoxicillin 500mg", dose: "1 cap", frequency: "1-1-1", duration: "5 days", timing: "After food" },
        { name: "Metronidazole 400mg", dose: "1 tab", frequency: "1-1-1", duration: "5 days", timing: "After food" },
        { name: "Paracetamol 650mg", dose: "1 tab", frequency: "1-0-1", duration: "3 days", timing: "After food" },
      ],
    },
    {
      teeth: [11, 21, 31, 41],
      complaint: "Bleeding gums & tartar build-up",
      diagnosis: "Generalized chronic gingivitis with calculus",
      treatment: "Full mouth ultrasonic scaling & polishing",
      advice: "Use soft-bristle toothbrush and chlorhexidine mouthwash for 7 days.",
      followOffset: 14,
      reason: "Gum healing check",
      meds: [
        { name: "Hexidine Mouthwash 0.2%", dose: "10 ml", frequency: "1-0-1", duration: "7 days", timing: "After brushing" },
      ],
    },
    {
      teeth: [48],
      complaint: "Impacted wisdom tooth pain",
      diagnosis: "Pericoronitis wrt partially erupted #48",
      treatment: "Surgical extraction of #48 under LA; 2 sutures placed",
      advice: "Bite on gauze for 45 mins. Soft cold diet for 24 hours. No spitting or straw.",
      followOffset: 7,
      reason: "Suture removal",
      meds: [
        { name: "Augmentin 625 Duo", dose: "1 tab", frequency: "1-0-1", duration: "5 days", timing: "After food" },
        { name: "Aceclofenac + Paracetamol", dose: "1 tab", frequency: "1-0-1", duration: "5 days", timing: "After food" },
        { name: "Pantoprazole 40mg", dose: "1 tab", frequency: "1-0-0", duration: "5 days", timing: "Before breakfast" },
      ],
    },
    {
      teeth: [24, 25],
      complaint: "Cold sensitivity in upper left premolars",
      diagnosis: "Cervical abrasion #24, #25",
      treatment: "GIC / Composite restoration done on #24, #25",
      advice: "Use desensitizing toothpaste twice daily.",
      followOffset: 30,
      reason: "Routine check-up",
      meds: [
        { name: "Sensodyne Repair & Protect", dose: "Pea size", frequency: "1-0-1", duration: "30 days", timing: "Brushing" },
      ],
    },
    {
      teeth: [16],
      complaint: "Food lodgement and mild pain",
      diagnosis: "Class II dental caries #16",
      treatment: "Composite restoration #16",
      advice: "Floss daily around restored tooth.",
      meds: [
        { name: "Paracetamol 500mg", dose: "1 tab", frequency: "SOS", duration: "2 days", timing: "After food" },
      ],
    },
  ];
  people.forEach((pt, pid) => {
    const count = 2 + ((pid * 3 + 1) % 6); // 2 to 7 prescriptions per patient
    for (let k = 0; k < count; k++) {
      const s = caseTemplates[(pid + k) % caseTemplates.length];
      const dayOffset = -(k * 5 + (pid % 4));
      const visitDate = typeof at === "function" ? at(dayOffset) : today;
      const followDate =
        s.followOffset != null && typeof at === "function"
          ? at(dayOffset + s.followOffset)
          : "";
      rxList.push({
        id: rxSequence++,
        p: pid,
        branch: 0,
        date: visitDate,
        clinic: "Dr. Shadab Hashmi Dental Clinic",
        doc: docs[0],
        doctor: "Dr. Shadab Hashmi",
        qualification: "BDS, Dental Surgeon",
        reg: "A-47355",
        contact: "+91 8433 716 158",
        address:
          "Shop No. 4, 5, Tanwar Garden, Opp. Talao Pali, Shimla Park, Kausa, Mumbra, Thane - 400 612.",
        email: "shadabhashmi7@gmail.com",
        timings: "Mon–Sat · Mor: 11:00 AM–2:30 PM | Eve: 7:00 PM–10:30 PM",
        teeth: s.teeth,
        complaint: s.complaint,
        diagnosis: s.diagnosis,
        treatment: s.treatment,
        gums: s.gums || "",
        plan: s.plan || "",
        tests: s.tests || "",
        advice: s.advice || "",
        follow: followDate,
        reason: s.reason || "",
        meds: s.meds.map((m) => ({ ...m })),
        files: [],
        strokes: [],
        status: "Ready",
        sex: pt.gender || "",
      });
    }
  });
})();
