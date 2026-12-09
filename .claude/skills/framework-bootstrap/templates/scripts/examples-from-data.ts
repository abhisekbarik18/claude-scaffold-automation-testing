// Prints a Gherkin "Examples:" table from Excel or JSON data so you can paste it into a Scenario Outline.
//   npx ts-node scripts/examples-from-data.ts login.xlsx Sheet1
//   npx ts-node scripts/examples-from-data.ts users.json list
import { ExcelData } from '../src/utils/excelReader';
import { JsonData } from '../src/utils/jsonReader';
import { TestData } from '../src/utils/testData';

(async () => {
  const [file, selector] = process.argv.slice(2);
  if (!file) { console.error('usage: examples-from-data <file.xlsx|file.json> [sheet|json.path]'); process.exit(1); }
  const rows = file.endsWith('.json') ? JsonData.rows(file, selector) : await ExcelData.rows(file, selector);
  console.log(TestData.toExamples(rows as Record<string, unknown>[]));
})();
