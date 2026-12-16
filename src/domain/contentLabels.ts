// Display labels only. Equipment and muscle IDs remain stable in filters and files.
const labels:Record<string,string>={
 barbell:"Velká činka",squat_rack:"Dřepovací stojan",dumbbell:"Jednoručka",
 kettlebell:"Kettlebell",leg_press_machine:"Stroj na tlaky nohama",bench:"Lavice",
 box:"Bedna",incline_bench:"Šikmá lavice",dip_bars:"Bradla",cable_machine:"Kladkový stroj",
 pull_up_bar:"Hrazda",smith_machine:"Multipress",trx:"Závěsný systém TRX",
 leg_curl_machine:"Stroj na zakopávání",leg_extension_machine:"Stroj na předkopávání",
 farmer_handles:"Madla pro farmářskou chůzi",sled:"Zátěžové saně",treadmill:"Běžecký pás",
 rowing_machine:"Veslovací trenažér",stationary_bike:"Rotoped",jump_rope:"Švihadlo",
 elliptical:"Eliptický trenažér",machine:"Stroj",other:"Jiné vybavení",foam_roll:"Masážní válec",
 kettlebells:"Kettlebelly",cable:"Kladka",bands:"Odporové gumy",medicine_ball:"Medicinbal",
 exercise_ball:"Gymnastický míč",e_z_curl_bar:"Lomená osa EZ",bodyweight:"Vlastní váha",
 band:"Guma",rack:"Stojan",landmine:"Landmine",none:"Bez vybavení",
 quadriceps:"Přední strana stehen",glutes:"Hýždě",hamstrings:"Zadní strana stehen",
 spinal_erectors:"Vzpřimovače páteře",gastrocnemius:"Dvojhlavý sval lýtkový",soleus:"Hluboký sval lýtkový",
 pectorals:"Prsní svaly",anterior_deltoids:"Přední část ramen",triceps:"Triceps",
 upper_pectorals:"Horní část prsních svalů",lateral_deltoids:"Střední část ramen",
 lats:"Široký sval zádový",biceps:"Biceps",rhomboids:"Mezilopatkové svaly",rear_deltoids:"Zadní část ramen",
 rectus_abdominis:"Přímý břišní sval",transverse_abdominis:"Příčný břišní sval",obliques:"Šikmé břišní svaly",
 hip_flexors:"Ohybače kyčlí",forearms:"Předloktí",traps:"Trapézy",core:"Střed těla",calves:"Lýtka",
 shoulders:"Ramena",abdominals:"Břicho",adductors:"Přitahovače",chest:"Prsa",middle_back:"Střed zad",
 lower_back:"Bedra",neck:"Krk",abductors:"Odtahovače",abs:"Břicho",deltoids:"Deltové svaly",
 trapezius:"Trapézy",back:"Záda"
};
export function contentLabel(value:string,language:"cs"|"en"){
 if(!Object.hasOwn(labels,value))return value;
 if(language==="cs")return labels[value];
 if(value==="trx")return "TRX";
 if(value==="e_z_curl_bar")return "EZ curl bar";
 return value.replaceAll("_"," ");
}
