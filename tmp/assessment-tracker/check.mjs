import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";
const path = "outputs/01a28ea1-3ae6-7dc1-99ed-d07b4ffc17b7/WorkSphere_Assessment_Tracker.xlsx";
const wb = await SpreadsheetFile.importXlsx(await FileBlob.load(path));
const sheet = wb.worksheets.getItem("Assessment Tracker");
console.log(
  JSON.stringify({
    first: sheet.getRange("B6:F6").values,
    last: sheet.getRange("B20:F20").values,
    validation: sheet.getRange("D6").dataValidation,
  }),
);
console.log(
  JSON.stringify({ summary: wb.worksheets.getItem("Summary").getRange("B6:D13").values }),
);
const preview = await wb.render({
  sheetName: "Assessment Tracker",
  autoCrop: "all",
  scale: 1,
  format: "png",
});
await fs.writeFile(
  "tmp/assessment-tracker/preview.png",
  new Uint8Array(await preview.arrayBuffer()),
);
