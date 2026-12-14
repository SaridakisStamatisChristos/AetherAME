import { analyze } from "./kernel.js";
const source = process.argv.slice(2).join(" ");
try { if (!source) throw new Error('Usage: npm run ame -- "expression = expression"'); console.log(JSON.stringify(analyze(source), null, 2)); } catch (error) { console.error(error.message); process.exitCode = 1; }
