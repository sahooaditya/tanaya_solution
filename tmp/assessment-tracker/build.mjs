import fs from "node:fs/promises";
import { Workbook, SpreadsheetFile } from "@oai/artifact-tool";

const workbook = Workbook.create({ defaultFont: "Helvetica Neue" });
const tracker = workbook.worksheets.add("Assessment Tracker");
const summary = workbook.worksheets.add("Summary");
const rows = [
  [
    "01",
    "Frontend architecture",
    "In progress",
    "To review",
    "Review role layouts and demonstration evidence",
  ],
  [
    "02",
    "Node.js / Express core API",
    "In progress",
    "To review",
    "Review API acceptance tests and documentation",
  ],
  [
    "03",
    "PostgreSQL data model",
    "In progress",
    "To review",
    "Review schema, migrations and evidence",
  ],
  [
    "04",
    "Authentication and authorization",
    "Not started",
    "To review",
    "Review handbook requirements",
  ],
  [
    "05",
    "Advanced Python processing",
    "Not started",
    "To review",
    "Build task activity reporting package",
  ],
  [
    "06",
    "FastAPI analytics service",
    "Not started",
    "To review",
    "Build project and workload analytics",
  ],
  [
    "07",
    "Real-time updates and job queues",
    "Not started",
    "To review",
    "Implement updates and background jobs",
  ],
  [
    "08",
    "Third-party integrations",
    "In progress",
    "To review",
    "Email added; review remaining integrations",
  ],
  [
    "09",
    "Docker and environments",
    "Not started",
    "To review",
    "Prepare container builds and Compose",
  ],
  [
    "10",
    "Git and engineering collaboration",
    "In progress",
    "To review",
    "Review commits and collaboration evidence",
  ],
  ["11", "CI/CD pipeline", "Not started", "To review", "Prepare GitHub Actions workflows"],
  ["12", "Testing strategy", "In progress", "To review", "Expand integration and end-to-end tests"],
  [
    "13",
    "API documentation",
    "Not started",
    "To review",
    "Publish API specifications and examples",
  ],
  [
    "14",
    "Production deployment",
    "Not started",
    "To review",
    "Prepare deployment and recovery evidence",
  ],
  [
    "15",
    "Architecture and incident response",
    "Not started",
    "To review",
    "Prepare diagrams and incident reports",
  ],
];
tracker.showGridLines = false;
tracker.getRange("B2").values = [["WorkSphere Assessment Tracker"]];
tracker.getRange("B2").format.font = {
  name: "Helvetica Neue",
  size: 16,
  bold: true,
  color: "#30245B",
};
tracker.getRange("B3").values = [
  ["Update the status dropdowns, target date, evidence and notes. Initial statuses are estimates."],
];
tracker.getRange("B3").format.font = {
  name: "Helvetica Neue",
  size: 10,
  italic: true,
  color: "#555A6E",
};
tracker.getRange("B5:I5").values = [
  [
    "ID",
    "Assessment",
    "Status",
    "AI extension status",
    "Next action",
    "Target date",
    "Evidence / link",
    "Notes",
  ],
];
tracker.getRange("B6:I20").values = rows.map((r) => [...r, null, null, null]);
tracker.getRange("B5:I5").format = {
  fill: "#49358B",
  font: { name: "Helvetica Neue", bold: true, color: "#FFFFFF", size: 10 },
};
tracker.getRange("B6:I20").format.font = { name: "Helvetica Neue", size: 10, color: "#25253B" };
tracker.getRange("D6:E20").dataValidation = {
  rule: { type: "list", values: ["To review", "Not started", "In progress", "Blocked", "Done"] },
};
for (const [label, fill, color] of [
  ["To review", "#F1F2F5", "#555A6E"],
  ["Not started", "#F1F2F5", "#555A6E"],
  ["In progress", "#DBEAFE", "#1D4ED8"],
  ["Blocked", "#FEE2E2", "#991B1B"],
  ["Done", "#DCFCE7", "#166534"],
]) {
  tracker
    .getRange("D6:E20")
    .conditionalFormats.addCustom(`=D6="${label}"`, { fill, font: { color } });
}
tracker.getRange("G6:G20").setNumberFormat("yyyy-mm-dd");
tracker.getRange("B6:B20").setNumberFormat("@");
for (const [column, width] of Object.entries({
  A: 3,
  B: 8,
  C: 39,
  D: 18,
  E: 21,
  F: 52,
  G: 16,
  H: 30,
  I: 36,
})) {
  tracker.getRange(`${column}1:${column}20`).format.columnWidth = width;
}
tracker.getRange("B5:I20").format.rowHeight = 24;
tracker.freezePanes.freezeRows(5);

summary.showGridLines = false;
summary.getRange("B2").values = [["WorkSphere Progress Summary"]];
summary.getRange("B2").format.font = {
  name: "Helvetica Neue",
  size: 16,
  bold: true,
  color: "#30245B",
};
summary.getRange("B5:D5").values = [["Status", "Core assessments", "AI extensions"]];
summary.getRange("B5:D5").format = {
  fill: "#49358B",
  font: { bold: true, color: "#FFFFFF", size: 10 },
};
const statuses = ["To review", "Not started", "In progress", "Blocked", "Done"];
summary.getRange("B6:B10").values = statuses.map((s) => [s]);
for (let r = 6; r <= 10; r++) {
  summary.getRange(`C${r}:D${r}`).formulas = [
    [`=COUNTIF('Assessment Tracker'!D6:D20,B${r})`, `=COUNTIF('Assessment Tracker'!E6:E20,B${r})`],
  ];
}
summary.getRange("B11").values = [["Total"]];
summary.getRange("C11:D11").formulas = [["=SUM(C6:C10)", "=SUM(D6:D10)"]];
summary.getRange("B11:D11").format.font = { bold: true, color: "#30245B" };
summary.getRange("B13").values = [["Core completion"]];
summary.getRange("C13").formulas = [["=C10/C11"]];
summary.getRange("C13").setNumberFormat("0%");
summary.getRange("B15").values = [
  ["Counts update when you change statuses on Assessment Tracker."],
];
summary.getRange("A1:A15").format.columnWidth = 3;
summary.getRange("B1:B15").format.columnWidth = 26;
summary.getRange("C1:D15").format.columnWidth = 23;
workbook.recalculate();
const out = "outputs/01a28ea1-3ae6-7dc1-99ed-d07b4ffc17b7";
await fs.mkdir(out, { recursive: true });
const file = await SpreadsheetFile.exportXlsx(workbook);
await file.save(`${out}/WorkSphere_Assessment_Tracker.xlsx`);
