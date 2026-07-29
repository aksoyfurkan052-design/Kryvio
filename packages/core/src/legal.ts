import type { ProductLocale } from "./contracts"

export const legalDocumentKinds = [
  "imprint",
  "privacy",
  "terms",
  "withdrawal",
  "support",
  "privacyRequest",
  "security",
  "billing",
  "accountDeletion",
  "subscriptionTerms",
  "fairUse",
  "healthAi",
] as const

export type LegalDocumentKind = (typeof legalDocumentKinds)[number]

export const legalDocumentVersions: Record<LegalDocumentKind, string> = {
  imprint: "2026-07-21-draft",
  privacy: "2026-07-21-draft",
  terms: "2026-07-21-draft",
  withdrawal: "2026-07-21-draft",
  support: "2026-07-21-draft",
  privacyRequest: "2026-07-21-draft",
  security: "2026-07-21-draft",
  billing: "2026-07-21-draft",
  accountDeletion: "2026-07-21-draft",
  subscriptionTerms: "2026-07-21-draft",
  fairUse: "2026-07-21-draft-review",
  healthAi: "2026-07-21-draft",
}

export const legalPublishedAt = "2026-07-21"

export interface LegalProviderDetails {
  operatorName?: string
  businessName?: string
  name?: string
  legalForm?: string
  addressLine1?: string
  address?: string
  postalCode?: string
  city?: string
  country?: string
  publicEmail?: string
  supportEmail?: string
  privacyEmail?: string
  securityEmail?: string
  billingEmail?: string
  phone?: string
  companyNumber?: string
  registerCourt?: string
  vatId?: string
  tradeAuthority?: string
  chamberMembership?: string
  businessPurpose?: string
  representative?: string
  mediaOwner?: string
  editorialPurpose?: string
  releaseMode?: "closed_beta" | "public_beta" | "paid"
  configured?: boolean
}

export type LegalSection = { title: string; items: string[] }
export type LegalAction = { label: string; href: string }
export type LegalDocumentContent = {
  title: string
  description: string
  version: string
  publishedAt: string
  reviewRequired: boolean
  sections: LegalSection[]
  actions?: LegalAction[]
}

export type LegalDocumentOptions = {
  activeProcessors?: string[]
}

const labels = {
  de: {
    review: "DRAFT - PROFESSIONELLE RECHTSPRÜFUNG ERFORDERLICH",
    missing: "Die erforderlichen öffentlichen Betreiberangaben sind für diesen Closed-Beta-Build noch nicht vollständig konfiguriert. Ein öffentlicher oder kostenpflichtiger Start bleibt gesperrt.",
    version: "Version",
  },
  en: {
    review: "DRAFT - PROFESSIONAL LEGAL REVIEW REQUIRED",
    missing: "Required public operator details are not fully configured for this closed-beta build. Public or paid launch remains blocked.",
    version: "Version",
  },
  tr: {
    review: "TASLAK - PROFESYONEL HUKUK İNCELEMESİ GEREKLİDİR",
    missing: "Bu kapalı beta sürümü için gerekli herkese açık işletmeci bilgileri henüz tamamlanmadı. Herkese açık veya ücretli yayın engelli kalır.",
    version: "Sürüm",
  },
} as const

export function buildLegalDocument(kind: LegalDocumentKind, locale: ProductLocale, provider: LegalProviderDetails = {}, options: LegalDocumentOptions = {}): LegalDocumentContent {
  const content = documentBuilders[kind](locale, provider, options)
  return {
    ...content,
    version: legalDocumentVersions[kind],
    publishedAt: legalPublishedAt,
    reviewRequired: true,
    sections: [
      { title: labels[locale].review, items: [`${labels[locale].version}: ${legalDocumentVersions[kind]}`] },
      ...content.sections,
    ],
  }
}

export function legalDocumentCanonicalText(kind: LegalDocumentKind, locale: ProductLocale, provider: LegalProviderDetails = {}, options: LegalDocumentOptions = {}) {
  const document = buildLegalDocument(kind, locale, provider, options)
  return JSON.stringify({ kind, locale, title: document.title, description: document.description, version: document.version, publishedAt: document.publishedAt, sections: document.sections })
}

type DocumentBuilder = (locale: ProductLocale, provider: LegalProviderDetails, options: LegalDocumentOptions) => Omit<LegalDocumentContent, "version" | "publishedAt" | "reviewRequired">

const documentBuilders: Record<LegalDocumentKind, DocumentBuilder> = {
  imprint: (locale, provider) => imprint(locale, provider),
  privacy: (locale, provider, options) => privacy(locale, provider, options),
  terms: (locale, provider) => terms(locale, provider),
  withdrawal: (locale, provider) => withdrawal(locale, provider),
  support: (locale, provider) => support(locale, provider),
  privacyRequest: (locale, provider) => privacyRequest(locale, provider),
  security: (locale, provider) => security(locale, provider),
  billing: (locale, provider) => billing(locale, provider),
  accountDeletion: (locale, provider) => accountDeletion(locale, provider),
  subscriptionTerms: (locale, provider) => subscriptionTerms(locale, provider),
  fairUse: (locale, provider) => fairUseActive(locale, provider),
  healthAi: (locale) => healthAi(locale),
}

function imprint(locale: ProductLocale, provider: LegalProviderDetails) {
  const identity = providerIdentity(provider)
  const contact = provider.publicEmail || provider.supportEmail || "support@kryvio.app"
  const configured = Boolean(identity.operator && identity.address && provider.configured !== false)
  const copy = {
    de: { title: "Impressum", description: "Öffentliche Anbieter- und Kontaktinformationen für Kryvio.", operator: "Betreiber", contact: "Kontakt", register: "Register und Aufsicht", purpose: "Unternehmens- und Medienangaben" },
    en: { title: "Imprint", description: "Public operator and contact information for Kryvio.", operator: "Operator", contact: "Contact", register: "Register and supervision", purpose: "Business and media details" },
    tr: { title: "Künye", description: "Kryvio için herkese açık işletmeci ve iletişim bilgileri.", operator: "İşletmeci", contact: "İletişim", register: "Sicil ve denetim", purpose: "İş ve medya bilgileri" },
  }[locale]
  const sections: LegalSection[] = [
    { title: copy.operator, items: configured ? [identity.operator, identity.address] : [labels[locale].missing] },
    { title: copy.contact, items: [contact, provider.phone].filter(isPresent) },
  ]
  const register = [provider.companyNumber, provider.registerCourt, provider.vatId, provider.tradeAuthority, provider.chamberMembership].filter(isPresent)
  if (register.length) sections.push({ title: copy.register, items: register })
  const purpose = [provider.businessPurpose, provider.representative, provider.mediaOwner, provider.editorialPurpose].filter(isPresent)
  if (purpose.length) sections.push({ title: copy.purpose, items: purpose })
  return { title: copy.title, description: copy.description, sections }
}

function privacy(locale: ProductLocale, provider: LegalProviderDetails, options: LegalDocumentOptions) {
  const email = provider.privacyEmail || "privacy@kryvio.app"
  const processors = options.activeProcessors?.length ? options.activeProcessors : ["Supabase", "Vercel"]
  const copy = {
    de: {
      title: "Datenschutz", description: "Review-Entwurf zur Verarbeitung personenbezogener Daten in Kryvio.",
      sections: [
        ["Verantwortlicher und Kontakt", [providerIdentity(provider).operator || labels.de.missing, email]],
        ["Account und Authentifizierung", ["E-Mail, Login-Anbieter, Account-ID, Locale, Zeitzone, MFA- und Session-Metadaten werden für Anmeldung, Kontosicherheit und Account-Trennung verarbeitet.", "Passwörter und Zugriffstoken werden nicht in Produktanalysen aufgenommen."]],
        ["Profil, Körper und Ziele", ["Profil-, Körper-, Gewichts-, Ziel-, Aktivitäts- und Trainingsangaben werden für die vom Nutzer gewählten Tracking- und Personalisierungsfunktionen verarbeitet.", "Gesundheitsbezogene Daten können besondere Kategorien personenbezogener Daten sein. Die konkrete Rechtsgrundlage ist REVIEW_REQUIRED."]],
        ["Ernährung, Food Scan und Barcode", ["Mahlzeiten, Portionen, Nährwerte, Barcodes, Korrekturen und Quellenmetadaten werden gespeichert, wenn der Nutzer sie bestätigt.", "Food-Fotos werden für die gewählte Analyse validiert, neu codiert und nicht als Foto im Kryvio-Verlauf gespeichert. Ergebnisse müssen vor dem Speichern geprüft werden."]],
        ["Training und Body Check-in", ["Pläne, Workouts, Sätze, Wiederholungen, Gewichte, RPE, Notizen und Check-in-Angaben werden für Tracking und bestätigte Trainingsanpassungen verarbeitet.", "Kryvio stellt keine Diagnose und ersetzt keine medizinische Untersuchung."]],
        ["Health Connect, Recovery und Readiness", ["Nur vom Nutzer freigegebene Datentypen werden gelesen. Kryvio überträgt tägliche Zusammenfassungen, Quellen- und Aktualitätsmetadaten; fehlende Werte werden nicht erfunden.", "Einwilligung und Health-Connect-Berechtigungen können getrennt widerrufen werden."]],
        ["Kryvio Intelligence und Coach", ["Baselines, Recommendations, Evidence, Plananpassungen und Coach-Kontext werden aus eigenen Kryvio-Daten serverseitig gebildet.", "Deterministische Werte werden nicht vom Sprachmodell berechnet. Änderungen benötigen eine Bestätigung."]],
        ["Supplements und Benachrichtigungen", ["Routinen und Einnahmestatus werden kontogebunden gespeichert. Erinnerungen werden lokal auf dem Gerät geplant.", "Benachrichtigungen sollen standardmäßig keine unnötigen Gesundheitsdetails enthalten."]],
        ["Analytics", ["Optionale Produktanalyse wird erst nach einer getrennten Auswahl aktiviert. Erfasst werden nur freigegebene Produkt-Events ohne Gesundheitswerte, Mahlzeiten, Bilder, Coach-Texte oder Check-in-Inhalte.", "Die Auswahl kann in den Einstellungen geändert werden."]],
        ["Dienstleister", [`Im aktuellen Code aktiv oder konfigurierbar: ${processors.join(", ")}.`, "Rollen, Regionen, Verträge und Drittlandtransfers sind vor öffentlicher Veröffentlichung professionell zu prüfen."]],
        ["Speicherung und Löschung", ["Aufbewahrungsfristen richten sich nach dem tatsächlichen Produktbetrieb; nicht entschiedene Fristen sind im Retention Schedule als OPERATOR_INPUT_REQUIRED markiert.", "Account-Löschung entfernt kontogebundene Daten, soweit keine geprüfte gesetzliche Aufbewahrungspflicht greift."]],
        ["Rechte", ["Im gesetzlichen Umfang bestehen Rechte auf Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit und Widerspruch.", `Anfragen: ${email}. Beschwerden können bei der zuständigen Datenschutzaufsicht eingereicht werden.`]],
        ["Minderjährige und Änderungen", ["Kryvio ist als Closed Beta für Erwachsene ab 18 Jahren vorgesehen.", "Wesentliche Änderungen werden versioniert und können eine erneute Bestätigung erfordern."]],
      ],
    },
    en: {
      title: "Privacy", description: "Review draft describing how Kryvio processes personal data.",
      sections: [
        ["Controller and contact", [providerIdentity(provider).operator || labels.en.missing, email]],
        ["Account and authentication", ["Email, login provider, account ID, locale, time zone, MFA and session metadata are processed for sign-in, account security and account separation.", "Passwords and access tokens are excluded from product analytics."]],
        ["Profile, body and goals", ["Profile, body, weight, goal, activity and training data are processed for the tracking and personalization selected by the user.", "Health-related information may be special-category personal data. The precise legal basis is REVIEW_REQUIRED."]],
        ["Nutrition, Food Scan and barcode", ["Meals, portions, nutrients, barcodes, corrections and source metadata are stored after user confirmation.", "Food photos are validated and re-encoded for the selected analysis and are not retained as photos in Kryvio history. Results must be reviewed before saving."]],
        ["Training and body check-in", ["Plans, workouts, sets, repetitions, weights, RPE, notes and check-in entries support tracking and confirmed training adjustments.", "Kryvio does not diagnose and does not replace a medical examination."]],
        ["Health Connect, recovery and readiness", ["Only data types allowed by the user are read. Kryvio transmits daily summaries plus source and freshness metadata; missing values are never fabricated.", "Consent and Health Connect permissions can be withdrawn separately."]],
        ["Kryvio Intelligence and Coach", ["Baselines, recommendations, evidence, plan adjustments and Coach context are built server-side from the user's Kryvio data.", "Language models do not calculate deterministic values. Changes require confirmation."]],
        ["Supplements and notifications", ["Routines and completion status are stored per account. Reminders are scheduled locally on the device.", "Notifications should not expose unnecessary health details by default."]],
        ["Analytics", ["Optional product analytics starts only after a separate choice. Allowed events exclude health values, meals, images, Coach text and check-in content.", "The preference can be changed in Settings."]],
        ["Service providers", [`Active or configurable in the current code: ${processors.join(", ")}.`, "Roles, regions, contracts and international transfers require professional review before public release."]],
        ["Retention and deletion", ["Retention follows actual product operations; undecided periods are marked OPERATOR_INPUT_REQUIRED in the retention schedule.", "Account deletion removes account-linked data unless a reviewed legal retention duty applies."]],
        ["Rights", ["Where provided by law, rights include access, rectification, erasure, restriction, portability and objection.", `Requests: ${email}. A complaint can be submitted to the competent data protection authority.`]],
        ["Minors and changes", ["Kryvio is intended as a closed beta for adults aged 18 and over.", "Material changes are versioned and may require renewed acceptance."]],
      ],
    },
    tr: {
      title: "Gizlilik", description: "Kryvio'nun kişisel verileri nasıl işlediğine ilişkin inceleme taslağı.",
      sections: [
        ["Veri sorumlusu ve iletişim", [providerIdentity(provider).operator || labels.tr.missing, email]],
        ["Hesap ve kimlik doğrulama", ["E-posta, giriş sağlayıcısı, hesap kimliği, dil, saat dilimi, MFA ve oturum metadatası giriş, hesap güvenliği ve hesap ayrımı için işlenir.", "Parolalar ve erişim anahtarları ürün analizine dahil edilmez."]],
        ["Profil, vücut ve hedefler", ["Profil, vücut, kilo, hedef, aktivite ve antrenman verileri kullanıcının seçtiği takip ve kişiselleştirme işlevleri için işlenir.", "Sağlıkla ilgili bilgiler özel nitelikli kişisel veri olabilir. Kesin hukuki dayanak REVIEW_REQUIRED durumundadır."]],
        ["Beslenme, Food Scan ve barkod", ["Öğünler, porsiyonlar, besin değerleri, barkodlar, düzeltmeler ve kaynak metadatası kullanıcı onayından sonra saklanır.", "Yemek fotoğrafları seçilen analiz için doğrulanır ve yeniden kodlanır; Kryvio geçmişinde fotoğraf olarak tutulmaz. Sonuçlar kaydetmeden önce kontrol edilmelidir."]],
        ["Antrenman ve vücut check-in", ["Planlar, antrenmanlar, setler, tekrarlar, ağırlıklar, RPE, notlar ve check-in girdileri takip ve onaylanan antrenman değişiklikleri için işlenir.", "Kryvio tanı koymaz ve tıbbi muayenenin yerini almaz."]],
        ["Health Connect, toparlanma ve readiness", ["Yalnızca kullanıcının izin verdiği veri türleri okunur. Kryvio günlük özetleri, kaynak ve güncellik metadatasını aktarır; eksik değerler uydurulmaz.", "Onay ve Health Connect izinleri ayrı ayrı geri çekilebilir."]],
        ["Kryvio Intelligence ve Coach", ["Referanslar, öneriler, kanıtlar, plan değişiklikleri ve Coach bağlamı kullanıcının Kryvio verilerinden sunucu tarafında oluşturulur.", "Dil modeli deterministik değerleri hesaplamaz. Değişiklikler onay gerektirir."]],
        ["Supplements ve bildirimler", ["Rutinler ve alınma durumu hesaba bağlı saklanır. Hatırlatmalar cihazda yerel olarak planlanır.", "Bildirimler varsayılan olarak gereksiz sağlık ayrıntısı göstermemelidir."]],
        ["Analiz", ["İsteğe bağlı ürün analizi yalnızca ayrı bir seçimden sonra başlar. Sağlık değerleri, öğünler, görseller, Coach metni ve check-in içeriği aktarılmaz.", "Tercih Ayarlar'dan değiştirilebilir."]],
        ["Hizmet sağlayıcıları", [`Mevcut kodda etkin veya yapılandırılabilir: ${processors.join(", ")}.`, "Roller, bölgeler, sözleşmeler ve uluslararası aktarımlar herkese açık yayından önce profesyonel olarak incelenmelidir."]],
        ["Saklama ve silme", ["Saklama süreleri gerçek ürün işletimine bağlıdır; kararlaştırılmamış süreler retention schedule içinde OPERATOR_INPUT_REQUIRED olarak işaretlenir.", "Hesap silme, incelenmiş bir yasal saklama yükümlülüğü yoksa hesaba bağlı verileri kaldırır."]],
        ["Haklar", ["Yasal kapsamda erişim, düzeltme, silme, kısıtlama, taşınabilirlik ve itiraz hakları bulunur.", `Talepler: ${email}. Yetkili veri koruma kurumuna şikayet yapılabilir.`]],
        ["Reşit olmayanlar ve değişiklikler", ["Kryvio kapalı beta olarak 18 yaş ve üzeri yetişkinlere yöneliktir.", "Önemli değişiklikler sürümlenir ve yeniden onay gerektirebilir."]],
      ],
    },
  }[locale]
  return { title: copy.title, description: copy.description, sections: normalizeSectionPairs(copy.sections) }
}

function terms(locale: ProductLocale, provider: LegalProviderDetails) {
  const supportEmail = provider.supportEmail || "support@kryvio.app"
  const copy = {
    de: { title: "Nutzungsbedingungen", description: "Review-Entwurf für die invite-only Kryvio Closed Beta.", sections: [
      ["Geltungsbereich und Betreiber", [providerIdentity(provider).operator || labels.de.missing, "Diese Bedingungen gelten für den persönlichen Closed-Beta-Zugang. Eine kostenpflichtige Freischaltung ist nicht Gegenstand dieses Entwurfs."]],
      ["Mindestalter und Konto", ["Die Closed Beta ist für Erwachsene ab 18 Jahren vorgesehen.", "Der Zugang ist persönlich. Zugangsdaten und Accounts dürfen nicht geteilt werden."]],
      ["Zulässige Nutzung", ["Kryvio darf für eigenes Fitness-, Ernährungs-, Trainings- und Wellness-Tracking verwendet werden.", "Angaben und AI-Ergebnisse müssen vor wichtigen Entscheidungen geprüft werden."]],
      ["Verbotene Nutzung", ["Nicht erlaubt sind Bots, Massennutzung, Weiterverkauf, Nutzung für Dritte, Account-Sharing, Rechteverletzungen, illegale Uploads, Kaufmanipulation, Entitlement-Umgehung, API-Missbrauch oder Infrastrukturüberlastung.", "Reverse Engineering bleibt nur im gesetzlich unabdingbar zulässigen Umfang unberührt."]],
      ["Uploads und Scans", ["Nutzer dürfen nur Inhalte hochladen, die sie verarbeiten lassen dürfen.", "Food-Scan- und Barcode-Ergebnisse können unvollständig sein und müssen bestätigt werden."]],
      ["Health, Check-in und Coach", ["Kryvio ist ein Wellness- und Fitnessprodukt, kein medizinischer Dienst.", "Kryvio stellt keine Diagnose; bei akuten oder schweren Beschwerden ist Training zu pausieren und lokale professionelle oder Notfallhilfe zu nutzen."]],
      ["Empfehlungen und Änderungen", ["Empfehlungen beruhen auf verfügbaren Daten und können unvollständig sein.", "Plan- oder Ernährungsänderungen werden nicht ohne sichtbare Bestätigung übernommen."]],
      ["Verfügbarkeit und Drittanbieter", ["Beta-Funktionen können geändert, eingeschränkt oder vorübergehend nicht verfügbar sein.", "Drittanbieter wie Health Connect, Lebensmitteldatenbanken oder Stores unterliegen zusätzlich ihren eigenen Bedingungen."]],
      ["Sperrung und Beendigung", ["Zugriff kann bei bestätigtem Missbrauch, Sicherheitsrisiken oder Ende der Beta eingeschränkt werden.", "Nutzer können Daten exportieren und ihr Konto löschen."]],
      ["Haftung und Verbraucherrechte", ["Eine Haftungsbegrenzung gilt nur im gesetzlich zulässigen Umfang. Zwingende Verbraucher- und Gewährleistungsrechte bleiben unberührt.", "Anwendbares Recht, Gerichtsstand und digitale-Dienste-Regeln sind REVIEW_REQUIRED."]],
      ["Kontakt und Änderungen", [`Kontakt: ${supportEmail}.`, "Wesentliche Änderungen werden versioniert; erforderliche neue Zustimmung wird vor weiterer Nutzung eingeholt."]],
    ] },
    en: { title: "Terms of Use", description: "Review draft for the invite-only Kryvio closed beta.", sections: [
      ["Scope and operator", [providerIdentity(provider).operator || labels.en.missing, "These terms govern personal closed-beta access. Paid access is outside this draft."]],
      ["Age and account", ["The closed beta is intended for adults aged 18 and over.", "Access is personal. Credentials and accounts must not be shared."]],
      ["Permitted use", ["Kryvio may be used for personal fitness, nutrition, training and wellness tracking.", "Inputs and AI results must be reviewed before important decisions."]],
      ["Prohibited use", ["Bots, bulk automation, resale, service use for others, account sharing, rights violations, unlawful uploads, purchase manipulation, entitlement bypass, API abuse and infrastructure overload are prohibited.", "Reverse engineering remains permitted where mandatory law cannot exclude it."]],
      ["Uploads and scans", ["Users may upload only content they are entitled to process.", "Food Scan and barcode results can be incomplete and require confirmation."]],
      ["Health, check-in and Coach", ["Kryvio is a wellness and fitness product, not a medical service.", "Kryvio does not diagnose. For acute or severe symptoms, pause training and use local professional or emergency help."]],
      ["Recommendations and changes", ["Recommendations depend on available data and may be incomplete.", "Plan or nutrition changes are not applied without visible confirmation."]],
      ["Availability and third parties", ["Beta functions can change, be limited or become temporarily unavailable.", "Health Connect, food databases and stores also apply their own terms."]],
      ["Suspension and termination", ["Access may be restricted for confirmed misuse, security risk or when beta ends.", "Users can export data and delete their account."]],
      ["Liability and consumer rights", ["Any limitation applies only to the extent permitted by law. Mandatory consumer and warranty rights remain unaffected.", "Applicable law, venue and digital-service rules are REVIEW_REQUIRED."]],
      ["Contact and changes", [`Contact: ${supportEmail}.`, "Material changes are versioned; renewed acceptance is requested before continued use when required."]],
    ] },
    tr: { title: "Kullanım Koşulları", description: "Davetli Kryvio kapalı betası için inceleme taslağı.", sections: [
      ["Kapsam ve işletmeci", [providerIdentity(provider).operator || labels.tr.missing, "Bu koşullar kişisel kapalı beta erişimini kapsar. Ücretli erişim bu taslağın dışındadır."]],
      ["Yaş ve hesap", ["Kapalı beta 18 yaş ve üzeri yetişkinlere yöneliktir.", "Erişim kişiseldir. Giriş bilgileri ve hesaplar paylaşılmamalıdır."]],
      ["İzin verilen kullanım", ["Kryvio kişisel fitness, beslenme, antrenman ve wellness takibi için kullanılabilir.", "Girdiler ve AI sonuçları önemli kararlardan önce kontrol edilmelidir."]],
      ["Yasak kullanım", ["Botlar, toplu otomasyon, yeniden satış, üçüncü kişiler için hizmet, hesap paylaşımı, hak ihlali, yasadışı yükleme, satın alma manipülasyonu, entitlement aşma, API kötüye kullanımı ve altyapı yükleme yasaktır.", "Tersine mühendislik, zorunlu hukuk izin verdiği ölçüde saklıdır."]],
      ["Yüklemeler ve taramalar", ["Kullanıcılar yalnızca işleme hakkına sahip oldukları içerikleri yükleyebilir.", "Food Scan ve barkod sonuçları eksik olabilir ve onay gerektirir."]],
      ["Sağlık, check-in ve Coach", ["Kryvio bir wellness ve fitness ürünüdür; tıbbi hizmet değildir.", "Kryvio tanı koymaz. Akut veya ağır belirtilerde antrenmanı durdurup yerel profesyonel veya acil yardıma başvurun."]],
      ["Öneriler ve değişiklikler", ["Öneriler mevcut verilere dayanır ve eksik olabilir.", "Plan veya beslenme değişiklikleri görünür onay olmadan uygulanmaz."]],
      ["Kullanılabilirlik ve üçüncü taraflar", ["Beta işlevleri değişebilir, sınırlanabilir veya geçici olarak kullanılamayabilir.", "Health Connect, besin veritabanları ve mağazaların kendi koşulları da geçerlidir."]],
      ["Askıya alma ve sona erme", ["Doğrulanmış kötüye kullanım, güvenlik riski veya beta sonu halinde erişim kısıtlanabilir.", "Kullanıcılar verilerini dışa aktarabilir ve hesaplarını silebilir."]],
      ["Sorumluluk ve tüketici hakları", ["Sınırlamalar yalnızca yasanın izin verdiği ölçüde geçerlidir. Zorunlu tüketici ve garanti hakları etkilenmez.", "Uygulanacak hukuk, yetki ve dijital hizmet kuralları REVIEW_REQUIRED durumundadır."]],
      ["İletişim ve değişiklikler", [`İletişim: ${supportEmail}.`, "Önemli değişiklikler sürümlenir; gerektiğinde devam etmeden önce yeniden onay istenir."]],
    ] },
  }[locale]
  return { title: copy.title, description: copy.description, sections: normalizeSectionPairs(copy.sections) }
}

function support(locale: ProductLocale, provider: LegalProviderDetails) {
  const email = provider.supportEmail || "support@kryvio.app"
  const copy = {
    de: { title: "Support", description: "Hilfe zu Account, App-Funktionen und Closed-Beta-Feedback.", sections: [
      ["Kontakt", [email, "Supportsprachen: Deutsch, Englisch und Türkisch. Antwortzeiten und Weiterleitung müssen vor Public Beta vom Betreiber bestätigt werden."]],
      ["Sicher anfragen", ["Nenne App-Version, Gerät und den betroffenen Ablauf.", "Sende niemals Passwörter, Tokens oder vollständige Zahlungsdaten. Gesundheitsdaten und Anhänge nur bewusst und wenn für die Anfrage zwingend nötig."]],
      ["Kein Notfalldienst", ["Kryvio Support ist kein medizinischer Notfalldienst. Bei akuten oder schweren Beschwerden nutze die örtliche Notfallhilfe."]],
    ], action: "Support per E-Mail öffnen" },
    en: { title: "Support", description: "Help with accounts, app features and closed-beta feedback.", sections: [
      ["Contact", [email, "Support languages: German, English and Turkish. Response targets and forwarding require operator confirmation before public beta."]],
      ["Send safely", ["Include app version, device and affected flow.", "Never send passwords, tokens or full payment details. Share health data or attachments only deliberately and when strictly needed."]],
      ["Not an emergency service", ["Kryvio Support is not a medical emergency service. Use local emergency help for acute or severe symptoms."]],
    ], action: "Open support email" },
    tr: { title: "Destek", description: "Hesap, uygulama özellikleri ve kapalı beta geri bildirimi için yardım.", sections: [
      ["İletişim", [email, "Destek dilleri: Almanca, İngilizce ve Türkçe. Yanıt hedefleri ve yönlendirme herkese açık betadan önce işletmeci tarafından doğrulanmalıdır."]],
      ["Güvenli gönderim", ["Uygulama sürümünü, cihazı ve etkilenen akışı belirtin.", "Parola, erişim anahtarı veya tam ödeme bilgisi göndermeyin. Sağlık verisi ve ekleri yalnızca bilinçli ve kesinlikle gerekli olduğunda paylaşın."]],
      ["Acil hizmet değildir", ["Kryvio Destek tıbbi acil hizmet değildir. Akut veya ağır belirtilerde yerel acil yardımı kullanın."]],
    ], action: "Destek e-postasını aç" },
  }[locale]
  return { title: copy.title, description: copy.description, sections: normalizeSectionPairs(copy.sections), actions: [{ label: copy.action, href: `mailto:${email}?subject=Kryvio%20Support` }] }
}

function privacyRequest(locale: ProductLocale, provider: LegalProviderDetails) {
  const email = provider.privacyEmail || "privacy@kryvio.app"
  const copy = {
    de: { title: "Datenschutzanfrage", description: "Auskunft, Berichtigung, Export, Widerruf oder Löschung anfragen.", items: ["Beschreibe das gewünschte Recht und verwende möglichst die E-Mail-Adresse deines Kryvio-Accounts.", "Kryvio kann eine angemessene Identitätsprüfung verlangen. Sende keine Passwörter oder Zugriffstoken.", "Ein Beschwerderecht bei der zuständigen Datenschutzaufsicht bleibt unberührt."], action: "Datenschutzanfrage senden" },
    en: { title: "Privacy request", description: "Request access, correction, export, withdrawal or deletion.", items: ["Describe the right you want to exercise and preferably use the email address linked to your Kryvio account.", "Kryvio may require proportionate identity verification. Never send passwords or access tokens.", "Your right to complain to the competent data protection authority remains unaffected."], action: "Send privacy request" },
    tr: { title: "Gizlilik talebi", description: "Erişim, düzeltme, dışa aktarma, geri çekme veya silme talep edin.", items: ["Kullanmak istediğiniz hakkı açıklayın ve mümkünse Kryvio hesabınıza bağlı e-posta adresini kullanın.", "Kryvio orantılı kimlik doğrulaması isteyebilir. Parola veya erişim anahtarı göndermeyin.", "Yetkili veri koruma kurumuna şikayet hakkınız saklıdır."], action: "Gizlilik talebi gönder" },
  }[locale]
  return { title: copy.title, description: copy.description, sections: [{ title: email, items: copy.items }], actions: [{ label: copy.action, href: `mailto:${email}?subject=Kryvio%20Privacy%20Request` }] }
}

function security(locale: ProductLocale, provider: LegalProviderDetails) {
  const email = provider.securityEmail || "security@kryvio.app"
  const copy = {
    de: { title: "Sicherheitsmeldung", description: "Verantwortungsvolle Meldung eines möglichen Sicherheitsproblems.", items: ["Beschreibe betroffene Funktion, reproduzierbare Schritte und mögliche Auswirkung. Teile keine fremden Nutzerdaten und veröffentliche Details nicht vor einer Behebung.", "Sende niemals Passwörter, private Schlüssel oder vollständige Tokens. Anhänge nur, wenn sie keine unnötigen personenbezogenen Daten enthalten.", "Es besteht derzeit kein öffentliches Bug-Bounty-Programm und keine Prämienzusage. Eine Ziel-Antwortzeit muss vom Betreiber bestätigt werden."], action: "Sicherheitsmeldung senden" },
    en: { title: "Security report", description: "Responsible reporting of a potential security issue.", items: ["Describe the affected feature, reproducible steps and possible impact. Do not access other users' data or publish details before remediation.", "Never send passwords, private keys or complete tokens. Attach only files without unnecessary personal data.", "There is currently no public bug-bounty program or reward commitment. The operator must confirm a response target."], action: "Send security report" },
    tr: { title: "Güvenlik bildirimi", description: "Olası bir güvenlik sorununun sorumlu biçimde bildirilmesi.", items: ["Etkilenen işlevi, tekrarlanabilir adımları ve olası etkiyi açıklayın. Başka kullanıcıların verilerine erişmeyin ve ayrıntıları düzeltme öncesi yayımlamayın.", "Parola, özel anahtar veya tam erişim anahtarı göndermeyin. Yalnızca gereksiz kişisel veri içermeyen ekler gönderin.", "Şu anda herkese açık bir bug-bounty programı veya ödül taahhüdü yoktur. Yanıt hedefi işletmeci tarafından doğrulanmalıdır."], action: "Güvenlik bildirimi gönder" },
  }[locale]
  return { title: copy.title, description: copy.description, sections: [{ title: email, items: copy.items }], actions: [{ label: copy.action, href: `mailto:${email}?subject=Kryvio%20Security%20Report` }] }
}

function billing(locale: ProductLocale, provider: LegalProviderDetails) {
  const email = provider.billingEmail || "billing@kryvio.app"
  const copy = {
    de: { title: "Billing Support", description: "Hilfe zu Store-Status, Restore und Account-Konflikten.", items: ["Production-Käufe sind während der Closed Beta gesperrt.", "Sende keine vollständige Kartennummer, kein Passwort und keinen Purchase Token. Nenne nur Store, ungefähres Datum und den in der App sichtbaren Status.", "Kündigung und Erstattung erfolgen grundsätzlich über den Store, über den das Abo abgeschlossen wurde."], action: "Billing Support öffnen" },
    en: { title: "Billing support", description: "Help with store status, restore and account conflicts.", items: ["Production purchases are locked during closed beta.", "Never send a full card number, password or purchase token. Include only the store, approximate date and status shown in the app.", "Cancellation and refunds are generally managed through the store where the subscription was purchased."], action: "Open billing support" },
    tr: { title: "Ödeme desteği", description: "Mağaza durumu, geri yükleme ve hesap çakışmaları için yardım.", items: ["Kapalı beta sırasında production satın almaları kilitlidir.", "Tam kart numarası, parola veya satın alma anahtarı göndermeyin. Yalnızca mağaza, yaklaşık tarih ve uygulamada görünen durumu belirtin.", "İptal ve iadeler genellikle aboneliğin satın alındığı mağaza üzerinden yönetilir."], action: "Ödeme desteğini aç" },
  }[locale]
  return { title: copy.title, description: copy.description, sections: [{ title: email, items: copy.items }], actions: [{ label: copy.action, href: `mailto:${email}?subject=Kryvio%20Billing%20Support` }] }
}

function accountDeletion(locale: ProductLocale, provider: LegalProviderDetails) {
  const email = provider.privacyEmail || "privacy@kryvio.app"
  const copy = {
    de: { title: "Kryvio-Konto löschen", description: "Öffentlicher Löschweg für Nutzer ohne installierte App.", sections: [
      ["In der App", ["Öffne Account > Datenschutz > Konto und Daten löschen. Nach einer aktuellen Anmeldung bestätigst du die dauerhafte Löschung."]],
      ["Ohne App", [`Sende die Anfrage von der E-Mail-Adresse deines Kryvio-Kontos an ${email}.`, "Betreff: Kryvio Account Deletion. Eine angemessene Identitätsprüfung kann erforderlich sein."]],
      ["Folgen", ["Auth-Konto, Profil, Ernährung, Training, Check-ins, Health-Summaries, Recommendations, Baselines, Coach-, Supplement- und Feedbackdaten werden gelöscht, soweit keine professionell geprüfte gesetzliche Aufbewahrungspflicht greift.", "Ein aktives Store-Abo muss zusätzlich im jeweiligen Store gekündigt werden. Kontolöschung kündigt ein Store-Abo nicht automatisch."]],
      ["Status", ["Ein automatisches öffentliches Statusportal ist noch nicht implementiert. Der Bearbeitungsstatus wird über den bestätigten Supportkanal mitgeteilt."]],
    ], action: "Löschung per E-Mail anfragen" },
    en: { title: "Delete your Kryvio account", description: "Public deletion path for users without the installed app.", sections: [
      ["In the app", ["Open Account > Privacy > Delete account and data. After a recent sign-in, confirm permanent deletion."]],
      ["Without the app", [`Send the request from the email address linked to your Kryvio account to ${email}.`, "Subject: Kryvio Account Deletion. Proportionate identity verification may be required."]],
      ["Consequences", ["The auth account, profile, nutrition, training, check-ins, health summaries, recommendations, baselines, Coach, supplement and feedback data are deleted unless a professionally reviewed legal retention duty applies.", "Any active store subscription must also be cancelled in the relevant store. Deleting the account does not automatically cancel a store subscription."]],
      ["Status", ["An automated public status portal is not yet implemented. Status is communicated through the verified support channel."]],
    ], action: "Request deletion by email" },
    tr: { title: "Kryvio hesabını sil", description: "Uygulama yüklü olmayan kullanıcılar için herkese açık silme yolu.", sections: [
      ["Uygulama içinde", ["Hesap > Gizlilik > Hesabı ve verileri sil yolunu açın. Yakın tarihli girişten sonra kalıcı silmeyi onaylayın."]],
      ["Uygulama olmadan", [`Talebi Kryvio hesabınıza bağlı e-posta adresinden ${email} adresine gönderin.`, "Konu: Kryvio Account Deletion. Orantılı kimlik doğrulaması gerekebilir."]],
      ["Sonuçlar", ["Profesyonel olarak incelenmiş bir yasal saklama yükümlülüğü yoksa kimlik hesabı, profil, beslenme, antrenman, check-in, sağlık özetleri, öneriler, referanslar, Coach, supplement ve geri bildirim verileri silinir.", "Etkin mağaza aboneliği ayrıca ilgili mağazada iptal edilmelidir. Hesabı silmek mağaza aboneliğini otomatik iptal etmez."]],
      ["Durum", ["Otomatik herkese açık durum portalı henüz uygulanmadı. Durum doğrulanmış destek kanalı üzerinden bildirilir."]],
    ], action: "E-posta ile silme talep et" },
  }[locale]
  return { title: copy.title, description: copy.description, sections: normalizeSectionPairs(copy.sections), actions: [{ label: copy.action, href: `mailto:${email}?subject=Kryvio%20Account%20Deletion` }] }
}

function withdrawal(locale: ProductLocale, provider: LegalProviderDetails) {
  const email = provider.billingEmail || "billing@kryvio.app"
  const copy = {
    de: { title: "Widerruf und Kündigung", description: "Status während der unentgeltlichen Closed Beta.", items: ["Production-Checkout ist deaktiviert. Für den Beta-Zugang werden keine Zahlungsdaten verlangt und keine Abogebühren berechnet.", "Vor einem späteren Kauf müssen Storepreis, Laufzeit, automatische Verlängerung, Kündigung und professionell geprüfte Widerrufs- beziehungsweise Rücktrittsinformationen angezeigt werden.", `Billing-Kontakt: ${email}.`] },
    en: { title: "Withdrawal and cancellation", description: "Status during the free closed beta.", items: ["Production checkout is disabled. No payment details or subscription fees are required for beta access.", "Before any future purchase, store price, term, automatic renewal, cancellation and professionally reviewed withdrawal information must be shown.", `Billing contact: ${email}.`] },
    tr: { title: "Cayma ve iptal", description: "Ücretsiz kapalı beta sırasındaki durum.", items: ["Production ödeme akışı kapalıdır. Beta erişimi için ödeme bilgisi veya abonelik ücreti istenmez.", "Gelecekteki bir satın alma öncesinde mağaza fiyatı, dönem, otomatik yenileme, iptal ve profesyonel olarak incelenmiş cayma bilgileri gösterilmelidir.", `Ödeme iletişimi: ${email}.`] },
  }[locale]
  return { title: copy.title, description: copy.description, sections: [{ title: copy.title, items: copy.items }] }
}

function subscriptionTerms(locale: ProductLocale, provider: LegalProviderDetails) {
  const email = provider.billingEmail || "billing@kryvio.app"
  const copy = {
    de: { title: "Abonnementbedingungen", description: "Nicht aktivierter Review-Entwurf für spätere Store-Abonnements.", items: ["Preis, Währung, Steuern, Laufzeit und Angebote werden ausschließlich aus dem jeweiligen Store-Katalog angezeigt.", "Abos verlängern sich entsprechend der vor dem Kauf angezeigten Store-Bedingungen. Verwaltung, Kündigung und Erstattung erfolgen grundsätzlich im Store.", "Upgrade, Downgrade, Grace Period, fehlgeschlagene Zahlung, Restore, Account-Konflikt und Zugriff bis Periodenende müssen technisch und rechtlich geprüft werden.", "Datenexport und Kontolöschung bleiben unabhängig vom Plan verfügbar.", `Kontakt: ${email}. Production-Käufe bleiben gesperrt.`] },
    en: { title: "Subscription terms", description: "Inactive review draft for future store subscriptions.", items: ["Price, currency, tax, billing period and offers are displayed only from the relevant store catalog.", "Subscriptions renew under the store terms shown before purchase. Management, cancellation and refunds are generally handled in the store.", "Upgrade, downgrade, grace period, failed payment, restore, account conflict and access until period end require technical and legal review.", "Data export and account deletion remain available regardless of plan.", `Contact: ${email}. Production purchases remain locked.`] },
    tr: { title: "Abonelik koşulları", description: "Gelecekteki mağaza abonelikleri için etkin olmayan inceleme taslağı.", items: ["Fiyat, para birimi, vergi, dönem ve teklifler yalnızca ilgili mağaza kataloğundan gösterilir.", "Abonelikler satın alma öncesi gösterilen mağaza koşullarına göre yenilenir. Yönetim, iptal ve iadeler genellikle mağazada yapılır.", "Yükseltme, düşürme, ek süre, başarısız ödeme, geri yükleme, hesap çakışması ve dönem sonuna kadar erişim teknik ve hukuki inceleme gerektirir.", "Veri dışa aktarma ve hesap silme plandan bağımsız olarak kullanılabilir.", `İletişim: ${email}. Production satın almaları kilitli kalır.`] },
  }[locale]
  return { title: copy.title, description: copy.description, sections: [{ title: copy.title, items: copy.items }] }
}

function fairUseActive(locale: ProductLocale, provider: LegalProviderDetails) {
  const email = provider.supportEmail || "support@kryvio.app"
  const copy = {
    de: { title: "Fair-Use-Richtlinie", description: "Review-Entwurf für unbegrenzte Ultra Food Scans bei normaler persönlicher Nutzung.", sections: [
      ["Normale persönliche Nutzung", ["Ultra enthält unbegrenzte Food Scans für das eigene Ernährungstracking. Fair Use gilt.", "Es gibt kein reguläres verstecktes Tages- oder Monatskontingent für normale persönliche Nutzung."]],
      ["Missbrauch", ["Nicht erlaubt sind Bots, Skripte, automatisierte parallele Massenscans, Account-Sharing, Weiterverkauf, Nutzung für Dritte, Datenbankextraktion, Schutzumgehung und Infrastrukturüberlastung."]],
      ["Reaktionsmodell", ["Kryvio kann auffällige Hochfrequenznutzung technisch drosseln, sichtbar warnen und prüfen.", "Eine Sperre ist nur für bestätigten Missbrauch vorgesehen. Normale persönliche Nutzung soll kein Produktlimit spüren."]],
      ["Prüfung und Einspruch", [`Dieser Text ist ein Review-Entwurf und benötigt professionelle Rechtsprüfung. Einspruch oder Rückfrage: ${email}.`]],
    ] },
    en: { title: "Fair Use Policy", description: "Review draft for unlimited Ultra Food Scans for normal personal use.", sections: [
      ["Normal personal use", ["Ultra includes unlimited Food Scans for personal nutrition tracking. Fair Use applies.", "There is no regular hidden daily or monthly quota for normal personal use."]],
      ["Misuse", ["Bots, scripts, automated parallel bulk scans, account sharing, resale, third-party services, database extraction, protection bypass and infrastructure overload are not permitted."]],
      ["Response model", ["Kryvio may technically throttle unusually high-frequency use, show a warning and review the activity.", "Suspension is intended only for confirmed misuse. Normal personal use should not feel a product limit."]],
      ["Review and appeal", [`This text is a review draft and requires professional legal review. Appeal or questions: ${email}.`]],
    ] },
    tr: { title: "Adil Kullanım Politikası", description: "Normal kişisel kullanım için sınırsız Ultra Food Scan teklifine ilişkin inceleme taslağı.", sections: [
      ["Normal kişisel kullanım", ["Ultra, kişisel beslenme takibi için sınırsız Food Scan içerir. Adil kullanım geçerlidir.", "Normal kişisel kullanım için gizli günlük veya aylık standart kota yoktur."]],
      ["Kötüye kullanım", ["Botlar, komut dosyaları, otomatik paralel toplu taramalar, hesap paylaşımı, yeniden satış, üçüncü kişilere hizmet, veritabanı çıkarımı, korumayı aşma ve altyapıyı aşırı yükleme yasaktır."]],
      ["Tepki modeli", ["Kryvio olağandışı yüksek sıklıktaki kullanımı teknik olarak yavaşlatabilir, görünür bir uyarı gösterebilir ve etkinliği inceleyebilir.", "Askıya alma yalnızca doğrulanmış kötüye kullanım için öngörülür. Normal kişisel kullanım ürün limiti hissetmemelidir."]],
      ["İnceleme ve itiraz", [`Bu metin bir inceleme taslağıdır ve profesyonel hukuk incelemesi gerektirir. İtiraz veya sorular: ${email}.`]],
    ] },
  }[locale]
  return { title: copy.title, description: copy.description, sections: normalizeSectionPairs(copy.sections) }
}

function healthAi(locale: ProductLocale) {
  const copy = {
    de: { title: "Health- und AI-Hinweise", description: "Sicherheits- und Transparenzhinweise für Kryvio.", sections: [
      ["Food Scan", ["Ergebnisse können ungenau sein. Prüfe Lebensmittel, Portionen und Nährwerte vor dem Speichern."]],
      ["Coach", ["Kryvio verwendet die verfügbaren Daten. Empfehlungen können unvollständig sein.", "Wichtiger Hinweis: Kryvio dient ausschließlich Wellness- und Fitnesszwecken. AI-generierte Analysen ersetzen keine medizinische, therapeutische oder fachliche Beratung."]],
      ["Recovery", ["Kryvio stellt keine Diagnose. Readiness und Recovery sind Fitness- und Wellnessinformationen."]],
      ["Body Check-in", ["Angaben werden zur Trainingsanpassung verwendet und ersetzen keine medizinische Untersuchung."]],
      ["Akute Warnzeichen", ["Bei Brustschmerz, Atemnot, Ohnmacht, neurologischen Ausfällen, starken plötzlichen Schmerzen oder akuter Verletzung gibt Kryvio keine normale Trainingsanweisung.", "Pausiere das Training und nutze professionelle medizinische Abklärung beziehungsweise bei akuten oder schweren Beschwerden die örtliche Notfallhilfe."]],
    ] },
    en: { title: "Health and AI notices", description: "Safety and transparency notices for Kryvio.", sections: [
      ["Food Scan", ["Results can be inaccurate. Review foods, portions and nutrients before saving."]],
      ["Coach", ["Kryvio uses the available data. Recommendations can be incomplete.", "Important: Kryvio is solely for wellness and fitness. AI-generated analysis does not replace medical, therapeutic or professional advice."]],
      ["Recovery", ["Kryvio does not diagnose. Readiness and recovery are fitness and wellness information."]],
      ["Body check-in", ["Entries support training adjustments and do not replace a medical examination."]],
      ["Acute warning signs", ["For chest pain, shortness of breath, fainting, neurological symptoms, severe sudden pain or acute injury, Kryvio does not provide a normal training instruction.", "Pause training and seek professional medical assessment or local emergency help for acute or severe symptoms."]],
    ] },
    tr: { title: "Sağlık ve AI bildirimleri", description: "Kryvio için güvenlik ve şeffaflık bildirimleri.", sections: [
      ["Food Scan", ["Sonuçlar hatalı olabilir. Kaydetmeden önce yiyecekleri, porsiyonları ve besin değerlerini kontrol edin."]],
      ["Coach", ["Kryvio mevcut verileri kullanır. Öneriler eksik olabilir.", "Önemli: Kryvio yalnızca wellness ve fitness amaçlıdır. AI tarafından oluşturulan analizler tıbbi, terapötik veya profesyonel danışmanlığın yerini almaz."]],
      ["Toparlanma", ["Kryvio tanı koymaz. Readiness ve toparlanma fitness ve wellness bilgisidir."]],
      ["Vücut check-in", ["Girdiler antrenman ayarlaması için kullanılır ve tıbbi muayenenin yerini almaz."]],
      ["Akut uyarı işaretleri", ["Göğüs ağrısı, nefes darlığı, bayılma, nörolojik belirtiler, ani şiddetli ağrı veya akut yaralanmada Kryvio normal antrenman talimatı vermez.", "Antrenmanı durdurun ve profesyonel tıbbi değerlendirme veya akut/ağır belirtilerde yerel acil yardım kullanın."]],
    ] },
  }[locale]
  return { title: copy.title, description: copy.description, sections: normalizeSectionPairs(copy.sections) }
}

function providerIdentity(provider: LegalProviderDetails) {
  const operator = [provider.operatorName || provider.name, provider.businessName, provider.legalForm].filter(isPresent).join(", ")
  const address = [provider.addressLine1 || provider.address, [provider.postalCode, provider.city].filter(isPresent).join(" "), provider.country].filter(isPresent).join(", ")
  return { operator, address }
}

function normalizeSectionPairs(sections: Array<Array<string | string[]>>): LegalSection[] {
  return sections.map((section) => ({
    title: typeof section[0] === "string" ? section[0] : section[0]?.join(" ") || "",
    items: Array.isArray(section[1]) ? section[1] : section[1] ? [section[1]] : [],
  }))
}

function isPresent(value: string | undefined): value is string {
  return Boolean(value?.trim())
}
