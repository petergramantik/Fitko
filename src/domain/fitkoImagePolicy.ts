// Explicit temporary exclusion of audited illustrations with misleading or ambiguous technique.
export const graphicsPendingCorrection:Readonly<Record<string,string>>=Object.freeze({
 "cable-pull-through-phases":"Nejednoznačné vedení lana mezi nohama.",
 "band-internal-rotation-phases":"Nejasné ukončení gumy u ruky.",
 "half-kneeling-hip-flexor-phases":"Fáze neodlišují podsazení pánve a protažení.",
 "reverse-crunch-phases":"Fáze neodlišují kontrolované stočení pánve.",
 "bird-dog-phases":"Nejasné přiřazení protilehlých končetin a návratu.",
 "dead-bug-phases":"Pohled neumožňuje ověřit protilehlé končetiny.",
 "lunge-phases":"Není jednoznačně znázorněn směr kroku.",
 "reverse-lunge-phases":"Není jednoznačně znázorněn směr zadního kroku."
});
export function pendingGraphicReason(asset:string):string|undefined{return Object.hasOwn(graphicsPendingCorrection,asset)?graphicsPendingCorrection[asset]:undefined;}

const advisoryExercises=new Set(["askling-glider","band-external-rotation","band-internal-rotation","side-lying-external-rotation","kb-snatch","kb-swing","kb-squat-press","forearm-wall-slide","half-kneeling-hip-flexor"]);
export function expertConsultationRecommended(exerciseId?:string):boolean{return !!exerciseId&&advisoryExercises.has(exerciseId);}
export const expertConsultationNote="Správnost provedení tohoto cviku je vhodné konzultovat s odborníkem.";
