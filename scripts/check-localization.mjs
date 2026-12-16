import {readLocalization} from "./localization.mjs";
const options=process.argv.slice(2);
if(options.some(x=>!["--complete","--json"].includes(x)))throw Error("Usage: node scripts/check-localization.mjs [--complete] [--json]");
const {report}=readLocalization(options.includes("--complete"));
if(options.includes("--json"))console.log(JSON.stringify(report,null,2));
else {
 console.log("OpenSet: "+report.openSetCount+"/50; Free Exercise DB: "+report.fedbCount+"/887; imported records: "+report.translated+"/"+report.total+"; missing: "+report.missing.length);
 console.log("Translated nonempty descriptions: "+report.translatedDescriptions+"/932; source without description: "+report.sourceWithoutDescription.join(", "));
 for(const g of report.groups)console.log(g.file+": "+g.done+"/"+g.total);
 for(const w of report.warnings)console.warn("REVIEW: "+w);
 for(const e of report.errors)console.error("ERROR: "+e);
 console.log(report.errors.length?"FAIL":"PASS (structural checks only)");
}
process.exitCode=report.errors.length?1:0;
