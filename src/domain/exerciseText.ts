import type {PlusLocale} from "./fitplus.ts";

export type ExerciseTextSection={label?:string;text:string};
export type ExercisePlanNote={label:string;text:string};

// Normalize formatting only, not meaning. Preserve numeric punctuation, negation,
// words, and diacritics; avoid similarity heuristics that could discard safety cues.
function normalized(text:string){
 return text.normalize("NFC").toLocaleLowerCase("cs").replace(/[.!?;:]+(?=\s|$)/gu," ").replace(/[\u2013\u2014]+/gu," ").replace(/\s+/gu," ").trim();
}
function contains(full:string,part:string){
 const a=normalized(full),b=normalized(part);
 return !!b&&(a===b||(" "+a+" ").includes(" "+b+" "));
}
function withoutTitle(text:string,name:string){
 const prefix=text.match(/^(.+?)\s*[:–—-]\s+([\s\S]+)$/u);
 return prefix&&normalized(prefix[1])===normalized(name)?prefix[2].trim():text.trim();
}
export function exerciseTextSections(name:string,description:string|undefined,guide:PlusLocale|undefined,notes:ExercisePlanNote[]=[]):ExerciseTextSection[]{
 const sections:ExerciseTextSection[]=[];
 const add=(label:string|undefined,text:string|undefined)=>{if(text?.trim())sections.push({label,text:text.trim()});};
 // Keep every available instructional field and every movement phase in its original
 // order. Do not silently drop a distinct warning or a phase that repeats a cue.
 add("Příprava",guide?.setup);
 for(const phase of guide?.phases??[])add(phase.title,phase.instruction);
 add("Dýchání",guide?.breathing);
 for(const cue of guide?.checkpoints??[])add("Kontrola provedení",cue);
 for(const mistake of guide?.mistakes??[])if(mistake.mistake)add("Častá chyba a náprava",mistake.mistake+"\n"+mistake.correction);
 for(const detail of guide?.details??[])add(detail.title,detail.instruction);
 for(const safety of guide?.safety??[])add("Bezpečnost",safety);
 for(const illustration of guide?.illustrations??[])add("Popis ilustrace",illustration.caption);
 add(undefined,guide?.mediaNote);
 const roles={primary:"hlavní",secondary:"vedlejší",stabilizer:"stabilizační",stretch:"protahované"};
 if(guide?.muscles?.length)add("Zapojené svaly",guide.muscles.map(m=>m.name+" ("+roles[m.role]+")").join(", "));
 const guideText=sections.map(s=>s.text).join(" ");
 const base=description?.trim()??"";
 const visibleNotes=distinctNotes(name,base,sections,notes);
 const showBase=!!base&&!contains(guideText,base)&&!sections.some(s=>contains(s.text,base))&&!visibleNotes.some(n=>!n.label.startsWith("Poznámka – série ")&&contains(n.text,base));
 if(showBase)sections.unshift({label:sections.length?"Základní popis":undefined,text:base});
 for(const n of visibleNotes)sections.push({label:!sections.length&&n.label==="Poznámka k cviku"?undefined:n.label,text:n.text});
 return sections;
}


function distinctNotes(name:string,base:string,sections:ExerciseTextSection[],notes:ExercisePlanNote[]){
 const guideText=sections.map(s=>s.text).join(" ");
 const clean=notes.map(n=>({...n,text:withoutTitle(n.text,name)})).filter(n=>n.text);
 // Keep a longer note when it contains an additional instruction.
 const unique=clean.filter((n,i)=>!clean.some((other,j)=>i!==j&&n.label===other.label&&contains(other.text,n.text)&&(!contains(n.text,other.text)||j<i)));
 return unique.filter(n=>!contains(guideText,n.text)&&!sections.some(s=>contains(s.text,n.text))&&!(base&&contains(base,n.text)));
}

export function additionalExerciseNotes(name:string,base:string,technique:PlusLocale|undefined,notes:ExercisePlanNote[]){
 return distinctNotes(name,base,exerciseTextSections(name,undefined,technique),notes);
}
