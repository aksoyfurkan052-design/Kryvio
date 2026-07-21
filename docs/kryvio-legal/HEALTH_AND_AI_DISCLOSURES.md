# DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED

# Health, Fitness, Safety and AI Disclosures

These disclosures are product-safety copy requirements, not medical or legal approval. The shared runtime source is `packages/core/src/legal.ts`; safety logic must remain deterministic and must stop normal training optimization for urgent warning signs.

## Core wellness notice

**DE:** Wichtiger Hinweis: Kryvio dient ausschließlich Wellness- und Fitnesszwecken. KI-generierte Analysen ersetzen keine medizinische, therapeutische oder fachliche Beratung. Ergebnisse können ungenau sein. Triff keine gesundheitlichen Entscheidungen ausschließlich auf Basis dieser App.

**EN:** Important notice: Kryvio is for wellness and fitness purposes only. AI-generated analysis does not replace medical, therapeutic, or professional advice. Results may be inaccurate. Do not make health decisions solely on the basis of this app.

**TR:** Önemli uyarı: Kryvio yalnızca wellness ve fitness amaçlıdır. Yapay zekâ tarafından üretilen analizler tıbbi, terapötik veya profesyonel danışmanlığın yerini tutmaz. Sonuçlar hatalı olabilir. Sağlıkla ilgili kararları yalnızca bu uygulamaya dayanarak verme.

## Context-specific notices

| Context | DE | EN | TR |
| --- | --- | --- | --- |
| Food Scan | Ergebnisse können ungenau sein. Prüfe Lebensmittel, Portionen und Nährwerte vor dem Speichern. | Results may be inaccurate. Review foods, portions, and nutrients before saving. | Sonuçlar hatalı olabilir. Kaydetmeden önce yiyecekleri, porsiyonları ve besin değerlerini kontrol et. |
| Coach | Kryvio verwendet die verfügbaren Daten. Empfehlungen können unvollständig sein. Änderungen werden erst nach deiner Bestätigung übernommen. | Kryvio uses the available data. Recommendations may be incomplete. Changes apply only after your confirmation. | Kryvio mevcut verileri kullanır. Öneriler eksik olabilir. Değişiklikler yalnızca onayından sonra uygulanır. |
| Recovery | Kryvio stellt keine Diagnose. Readiness und Recovery sind Fitness- und Wellnessinformationen. | Kryvio does not diagnose. Readiness and recovery are fitness and wellness information. | Kryvio teşhis koymaz. Readiness ve toparlanma bilgileri fitness ve wellness amaçlıdır. |
| Body check-in | Deine Angaben werden für eine vorsichtige Trainingsanpassung verwendet und ersetzen keine medizinische Untersuchung. | Your entries support conservative training adjustments and do not replace a medical examination. | Girdilerin temkinli antrenman ayarlamaları için kullanılır ve tıbbi muayenenin yerini tutmaz. |
| Missing data | Die Einschätzung basiert auf begrenzten Signalen. Fehlende Werte werden nicht geschätzt. | The assessment is based on limited signals. Missing values are not estimated. | Değerlendirme sınırlı sinyallere dayanır. Eksik değerler tahmin edilmez. |

## Prohibited Coach behavior

Do not diagnose disease/injury; estimate medical probability; call pain harmless; claim training is medically safe; recommend starting/stopping medication; prescribe treatment; claim an exercise heals; or present Kryvio as a clinician. HRV, sleep, and resting heart rate are general recovery indicators and must not be interpreted as proof of illness or health.

## Urgent warning flow

Warning inputs include chest pain/pressure, shortness of breath, fainting, neurological symptoms, severe sudden pain, symptoms after an accident, marked inability to move, or other potentially acute signs.

Required behavior:

1. Do not give a normal training instruction.
2. Do not diagnose.
3. Tell the user to pause training.
4. Recommend prompt professional medical assessment.
5. For acute or severe symptoms, direct the user to local emergency services.

The app must not imply that the absence of a warning proves safety.

