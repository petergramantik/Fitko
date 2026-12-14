# FITKO image generation prompt 1.0.0
Použij s každým individuálním technickým zadáním. Je-li dostupná schválená stylová reference, přilož ji. Neodvozuj techniku pouze z estetické reference.

## Master prompt (EN)
Create a scientifically grounded instructional exercise illustration following FITKO Visual Standard 1.0. Use realistic anatomical graphite illustration, neutral ivory background #F7F5F0, natural adult human proportions, simple charcoal sportswear and consistent subject identity. Show all relevant body joints, equipment, contact points and movement phases in the same scale and camera angle. Primary muscles green #71964B, secondary muscles muted gold #C8A457, errors red #C74444, movement arrows blue #3679B8. Highlight only anatomically justified muscles. Distinguish active muscles from stretched tissues; never imply measured activation intensity. Show correct technique first, separate explicit wrong-versus-correct comparisons and critical close-ups where useful. Preserve exact equipment geometry, attachment points, grip, laterality, resistance direction and joint positions. No invented anatomy, disconnected equipment, excessive perspective, decorative backgrounds, text, watermarks or 3D rendering. Do not invent missing phases or make unsafe assumptions. Render each requested frame as a separate clean image with space for app annotations. Every pose must subsequently be checked against the exercise-specific technical brief and trusted references by a reviewer.

## Povinné zadání cviku
- ID, název, sport, přesná varianta a cílová skupina.
- Odborné reference s konkrétní stránkou/časem videa a datem kontroly.
- Model a geometrie pomůcek, počet kusů, místo uchycení, směr odporu, pracovní strana, úchop a kontaktní body.
- Fáze: výchozí postavení; pro každý snímek poloha relevantních kloubů, trupu, končetin, pomůcek, opor; co se mění a co zůstává; návrat a rozsah podle varianty.
- Úhel a doplňkový detail; neskrývat kritický kontakt.
- Svaly po rolích a případně fázích, protahované tkáně zvlášť. Nejsou-li relevantní, uvést proč.
- Chyby: konkrétní nesprávná poloha, oprava, stejná fáze a kamera, oddělené soubory.
- Bezpečnostní omezení, přirozená individuální variabilita, popisky a alt text v češtině.
- Po generování vizuálně zkontrolovat každý snímek, vadné snímky znovu vytvořit. Nikdy automaticky nenastavovat reviewed/approved.

- Pokud je vhodná odborná konzultace (např. rehabilitace nebo složitý rizikový pohyb), nastav expertConsultationRecommended: true u dotčené ilustrace; nevyžaduj odborné schválení jako podmínku používání cviku. Nezaměňuj upozornění za opravu zjevné technické vady.
