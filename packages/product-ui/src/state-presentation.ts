import { formatTime, type ProductLocale } from "@kryvio/core"

export type ProductStateKind =
  | "loading"
  | "empty"
  | "no_result"
  | "offline"
  | "timeout"
  | "server_error"
  | "permission_denied"
  | "stale"
  | "reconnected"
  | "data_error"
  | "auth_error"
  | "error"

export type ProductStateContext =
  | "generic"
  | "bootstrap"
  | "nutrition_search"
  | "food_scan"
  | "barcode"
  | "coach"
  | "devices_sync"
  | "today_refresh"
  | "recovery_refresh"

export type ProductStatePresentation = {
  kind: ProductStateKind
  title: string
  body: string
  primaryActionLabel: string | null
  busyActionLabel: string
  secondaryActionLabel: string | null
  preservesContent: boolean
}

type StateCopy = {
  title: string
  body: string
  primaryActionLabel?: string
  secondaryActionLabel?: string
}

type StateActions = {
  retry: string
  retrying: string
  lastUpdatedAt: (time: string) => string
  viewSaved: string
  createFood: string
  enterManually: string
  openToday: string
  checkPermission: string
  signIn: string
}

const copy = {
  en: {
    actions: {
      retry: "Try again",
      retrying: "Trying again",
      lastUpdatedAt: (time: string) => `Last known update: ${time}.`,
      viewSaved: "View saved foods",
      createFood: "Create food",
      enterManually: "Enter manually",
      openToday: "Open Today",
      checkPermission: "Check permission",
      signIn: "Sign in again",
    },
    generic: {
      loading: { title: "Loading", body: "Your current data is being loaded." },
      empty: { title: "Nothing here yet", body: "Add the first entry to get started." },
      no_result: { title: "No result", body: "The request completed, but nothing matched." },
      offline: { title: "You're offline", body: "Existing data remains available while you reconnect." },
      timeout: { title: "This is taking longer than expected", body: "The request was stopped safely. Try again." },
      server_error: { title: "The service is unavailable", body: "Your existing data was not changed." },
      permission_denied: { title: "Permission required", body: "Allow access in system settings, then try again." },
      stale: { title: "Showing last known data", body: "Some information may no longer be current." },
      reconnected: { title: "Updated", body: "Your latest available data is visible." },
      data_error: { title: "Data could not be loaded", body: "Your sign-in remains valid." },
      auth_error: { title: "Your session has expired", body: "Sign in again to continue." },
      error: { title: "Something went wrong", body: "Your existing data was not changed." },
    },
    contexts: {
      bootstrap: {
        offline: { title: "You're offline", body: "Kryvio needs a connection to load your daily data. Your sign-in remains valid.", primaryActionLabel: "Try again" },
        timeout: { title: "Kryvio took too long to load", body: "The request was stopped safely. Your sign-in remains valid.", primaryActionLabel: "Try again" },
        server_error: { title: "Data could not be loaded", body: "Your sign-in remains valid. No local data was changed.", primaryActionLabel: "Try again" },
        data_error: { title: "Data could not be loaded", body: "Your sign-in remains valid. No local data was changed.", primaryActionLabel: "Try again" },
        auth_error: { title: "Your session has expired", body: "Sign in again to continue." },
      },
      nutrition_search: {
        offline: { title: "You're offline", body: "Your saved foods and recent meals are still available.", primaryActionLabel: "View saved foods", secondaryActionLabel: "Try again" },
        no_result: { title: "No matching food found", body: "Try another name or create a custom food.", primaryActionLabel: "Create food" },
        timeout: { title: "Food search took too long", body: "Saved foods remain available. Try the search again.", primaryActionLabel: "Try again", secondaryActionLabel: "View saved foods" },
        server_error: { title: "Food search is unavailable", body: "Saved foods and recent meals remain available.", primaryActionLabel: "Try again", secondaryActionLabel: "View saved foods" },
      },
      food_scan: {
        offline: { title: "You're offline", body: "Meal analysis needs a connection. Your image was not saved as a meal.", primaryActionLabel: "Try again", secondaryActionLabel: "Enter manually" },
        timeout: { title: "Meal analysis took too long", body: "Your image was not saved as a meal.", primaryActionLabel: "Try again", secondaryActionLabel: "Enter manually" },
        server_error: { title: "Meal analysis could not be completed", body: "Your image was not saved as a meal.", primaryActionLabel: "Try again", secondaryActionLabel: "Enter manually" },
        no_result: { title: "No food was identified", body: "Take another photo or enter the meal manually.", primaryActionLabel: "Try again", secondaryActionLabel: "Enter manually" },
        permission_denied: { title: "Camera permission required", body: "Allow camera access in system settings or choose an existing photo.", primaryActionLabel: "Check permission", secondaryActionLabel: "Enter manually" },
      },
      barcode: {
        offline: { title: "You're offline", body: "The barcode could not be looked up. Enter the product manually or try again when connected.", primaryActionLabel: "Try again", secondaryActionLabel: "Enter manually" },
        timeout: { title: "Barcode lookup took too long", body: "No product was opened. Try again or enter the code manually.", primaryActionLabel: "Try again", secondaryActionLabel: "Enter manually" },
        no_result: { title: "Product not found", body: "Check the barcode or enter the product manually.", primaryActionLabel: "Enter manually", secondaryActionLabel: "Try again" },
        server_error: { title: "Product lookup is unavailable", body: "No product was opened. Try again or enter it manually.", primaryActionLabel: "Try again", secondaryActionLabel: "Enter manually" },
        permission_denied: { title: "Camera permission required", body: "Allow camera access or enter the barcode manually.", primaryActionLabel: "Check permission", secondaryActionLabel: "Enter manually" },
      },
      coach: {
        offline: { title: "Kryvio Coach is offline", body: "Your current Today recommendation remains available.", primaryActionLabel: "Try again", secondaryActionLabel: "Open Today" },
        timeout: { title: "Kryvio Coach is taking longer than expected", body: "Your current Today recommendation remains available.", primaryActionLabel: "Try again", secondaryActionLabel: "Open Today" },
        server_error: { title: "Kryvio Coach could not answer", body: "Your current Today recommendation remains available. No changes were made.", primaryActionLabel: "Try again", secondaryActionLabel: "Open Today" },
      },
      devices_sync: {
        offline: { title: "You're offline", body: "Existing Health data remains visible. Reconnect before syncing new data.", primaryActionLabel: "Try again" },
        timeout: { title: "Health sync took too long", body: "Existing signal values remain visible. Try syncing again.", primaryActionLabel: "Try again" },
        server_error: { title: "Health sync could not be completed", body: "Existing signal values remain visible. Try again.", primaryActionLabel: "Try again" },
        permission_denied: { title: "Health permission required", body: "Review the missing permission in system settings.", primaryActionLabel: "Check permission" },
        stale: { title: "Some Health data is not current", body: "Last known values remain visible with their update time.", primaryActionLabel: "Try again" },
      },
      today_refresh: {
        offline: { title: "Today hasn't updated yet", body: "Your last known daily plan remains visible. Your sign-in is still valid.", primaryActionLabel: "Try again" },
        timeout: { title: "Today could not be refreshed yet", body: "Your last available plan remains visible. Your sign-in is still valid.", primaryActionLabel: "Try again" },
        data_error: { title: "Today could not be refreshed", body: "Your last available plan remains visible. Your sign-in is still valid.", primaryActionLabel: "Try again" },
        stale: { title: "Today uses last known data", body: "Some signals may no longer be current.", primaryActionLabel: "Try again" },
        reconnected: { title: "Updated", body: "Today now uses the latest available data." },
      },
      recovery_refresh: {
        offline: { title: "Recovery hasn't updated yet", body: "Your last known assessment remains visible. Your sign-in is still valid.", primaryActionLabel: "Try again" },
        timeout: { title: "Recovery could not be refreshed yet", body: "Your last available assessment remains visible. Your sign-in is still valid.", primaryActionLabel: "Try again" },
        data_error: { title: "Recovery could not be refreshed", body: "Your last available assessment remains visible. Your sign-in is still valid.", primaryActionLabel: "Try again" },
        stale: { title: "Recovery uses last known data", body: "Freshness remains visible for each signal.", primaryActionLabel: "Try again" },
        reconnected: { title: "Updated", body: "Recovery now uses the latest available data." },
      },
    },
  },
  de: {
    actions: {
      retry: "Erneut versuchen",
      retrying: "Erneuter Versuch läuft",
      lastUpdatedAt: (time: string) => `Letzter bekannter Stand: ${time}.`,
      viewSaved: "Gespeicherte Lebensmittel",
      createFood: "Lebensmittel erstellen",
      enterManually: "Manuell erfassen",
      openToday: "Heute öffnen",
      checkPermission: "Berechtigung prüfen",
      signIn: "Erneut anmelden",
    },
    generic: {
      loading: { title: "Wird geladen", body: "Deine aktuellen Daten werden geladen." },
      empty: { title: "Noch keine Daten", body: "Erstelle den ersten Eintrag, um zu beginnen." },
      no_result: { title: "Kein Ergebnis", body: "Die Anfrage war erfolgreich, aber es gab keinen Treffer." },
      offline: { title: "Du bist offline", body: "Vorhandene Daten bleiben verfügbar, während du die Verbindung wiederherstellst." },
      timeout: { title: "Das dauert länger als erwartet", body: "Die Anfrage wurde sicher beendet. Versuche es erneut." },
      server_error: { title: "Der Dienst ist nicht erreichbar", body: "Deine vorhandenen Daten wurden nicht verändert." },
      permission_denied: { title: "Berechtigung erforderlich", body: "Erlaube den Zugriff in den Systemeinstellungen und versuche es erneut." },
      stale: { title: "Letzte bekannte Daten", body: "Einige Informationen sind möglicherweise nicht mehr aktuell." },
      reconnected: { title: "Aktualisiert", body: "Die neuesten verfügbaren Daten sind sichtbar." },
      data_error: { title: "Daten konnten nicht geladen werden", body: "Deine Anmeldung ist weiterhin gültig." },
      auth_error: { title: "Deine Sitzung ist abgelaufen", body: "Melde dich erneut an, um fortzufahren." },
      error: { title: "Etwas ist schiefgelaufen", body: "Deine vorhandenen Daten wurden nicht verändert." },
    },
    contexts: {
      bootstrap: {
        offline: { title: "Du bist offline", body: "Kryvio benötigt eine Verbindung, um deine Tagesdaten zu laden. Deine Anmeldung bleibt gültig.", primaryActionLabel: "Erneut versuchen" },
        timeout: { title: "Kryvio braucht länger als erwartet", body: "Die Anfrage wurde sicher beendet. Deine Anmeldung bleibt gültig.", primaryActionLabel: "Erneut versuchen" },
        server_error: { title: "Daten konnten nicht geladen werden", body: "Deine Anmeldung bleibt gültig. Lokale Daten wurden nicht verändert.", primaryActionLabel: "Erneut versuchen" },
        data_error: { title: "Daten konnten nicht geladen werden", body: "Deine Anmeldung bleibt gültig. Lokale Daten wurden nicht verändert.", primaryActionLabel: "Erneut versuchen" },
        auth_error: { title: "Deine Sitzung ist abgelaufen", body: "Melde dich erneut an, um fortzufahren." },
      },
      nutrition_search: {
        offline: { title: "Du bist offline", body: "Deine gespeicherten Lebensmittel und letzten Mahlzeiten sind weiterhin verfügbar.", primaryActionLabel: "Gespeicherte Lebensmittel", secondaryActionLabel: "Erneut versuchen" },
        no_result: { title: "Kein passendes Lebensmittel gefunden", body: "Versuche einen anderen Namen oder erstelle ein eigenes Lebensmittel.", primaryActionLabel: "Lebensmittel erstellen" },
        timeout: { title: "Die Lebensmittelsuche dauert zu lange", body: "Gespeicherte Lebensmittel bleiben verfügbar. Versuche die Suche erneut.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Gespeicherte Lebensmittel" },
        server_error: { title: "Die Lebensmittelsuche ist nicht erreichbar", body: "Gespeicherte Lebensmittel und letzte Mahlzeiten bleiben verfügbar.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Gespeicherte Lebensmittel" },
      },
      food_scan: {
        offline: { title: "Du bist offline", body: "Die Mahlzeitenanalyse benötigt eine Verbindung. Dein Bild wurde nicht als Mahlzeit gespeichert.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Manuell erfassen" },
        timeout: { title: "Die Mahlzeitenanalyse dauert zu lange", body: "Dein Bild wurde nicht als Mahlzeit gespeichert.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Manuell erfassen" },
        server_error: { title: "Die Mahlzeit konnte nicht analysiert werden", body: "Dein Bild wurde nicht als Mahlzeit gespeichert.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Manuell erfassen" },
        no_result: { title: "Kein Lebensmittel erkannt", body: "Nimm ein neues Foto auf oder erfasse die Mahlzeit manuell.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Manuell erfassen" },
        permission_denied: { title: "Kameraberechtigung erforderlich", body: "Erlaube den Kamerazugriff in den Systemeinstellungen oder wähle ein vorhandenes Foto.", primaryActionLabel: "Berechtigung prüfen", secondaryActionLabel: "Manuell erfassen" },
      },
      barcode: {
        offline: { title: "Du bist offline", body: "Der Barcode konnte nicht aufgelöst werden. Erfasse das Produkt manuell oder versuche es mit Verbindung erneut.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Manuell erfassen" },
        timeout: { title: "Die Barcode-Suche dauert zu lange", body: "Es wurde kein Produkt geöffnet. Versuche es erneut oder gib den Code manuell ein.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Manuell erfassen" },
        no_result: { title: "Produkt nicht gefunden", body: "Prüfe den Barcode oder erfasse das Produkt manuell.", primaryActionLabel: "Manuell erfassen", secondaryActionLabel: "Erneut versuchen" },
        server_error: { title: "Die Produktsuche ist nicht erreichbar", body: "Es wurde kein Produkt geöffnet. Versuche es erneut oder erfasse es manuell.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Manuell erfassen" },
        permission_denied: { title: "Kameraberechtigung erforderlich", body: "Erlaube den Kamerazugriff oder gib den Barcode manuell ein.", primaryActionLabel: "Berechtigung prüfen", secondaryActionLabel: "Manuell erfassen" },
      },
      coach: {
        offline: { title: "Kryvio Coach ist offline", body: "Deine aktuelle Empfehlung auf Heute bleibt verfügbar.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Heute öffnen" },
        timeout: { title: "Kryvio Coach braucht länger als erwartet", body: "Deine aktuelle Empfehlung auf Heute bleibt verfügbar.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Heute öffnen" },
        server_error: { title: "Kryvio Coach konnte nicht antworten", body: "Deine aktuelle Empfehlung auf Heute bleibt verfügbar. Es wurden keine Änderungen vorgenommen.", primaryActionLabel: "Erneut versuchen", secondaryActionLabel: "Heute öffnen" },
      },
      devices_sync: {
        offline: { title: "Du bist offline", body: "Vorhandene Health-Daten bleiben sichtbar. Stelle vor dem nächsten Sync eine Verbindung her.", primaryActionLabel: "Erneut versuchen" },
        timeout: { title: "Health Sync dauert zu lange", body: "Vorhandene Signalwerte bleiben sichtbar. Versuche die Synchronisierung erneut.", primaryActionLabel: "Erneut versuchen" },
        server_error: { title: "Health Sync konnte nicht abgeschlossen werden", body: "Vorhandene Signalwerte bleiben sichtbar. Versuche es erneut.", primaryActionLabel: "Erneut versuchen" },
        permission_denied: { title: "Health-Berechtigung erforderlich", body: "Prüfe die fehlende Berechtigung in den Systemeinstellungen.", primaryActionLabel: "Berechtigung prüfen" },
        stale: { title: "Einige Health-Daten sind nicht aktuell", body: "Letzte bekannte Werte bleiben mit ihrem Aktualisierungszeitpunkt sichtbar.", primaryActionLabel: "Erneut versuchen" },
      },
      today_refresh: {
        offline: { title: "Heute konnte noch nicht aktualisiert werden", body: "Dein letzter bekannter Tagesplan bleibt sichtbar. Deine Anmeldung ist weiterhin gültig.", primaryActionLabel: "Erneut versuchen" },
        timeout: { title: "Heute konnte noch nicht aktualisiert werden", body: "Dein letzter Tagesplan bleibt sichtbar. Deine Anmeldung ist weiterhin gültig.", primaryActionLabel: "Erneut versuchen" },
        data_error: { title: "Heute konnte nicht aktualisiert werden", body: "Dein letzter Tagesplan bleibt sichtbar. Deine Anmeldung ist weiterhin gültig.", primaryActionLabel: "Erneut versuchen" },
        stale: { title: "Heute nutzt letzte bekannte Daten", body: "Einige Signale sind möglicherweise nicht mehr aktuell.", primaryActionLabel: "Erneut versuchen" },
        reconnected: { title: "Aktualisiert", body: "Heute verwendet jetzt die neuesten verfügbaren Daten." },
      },
      recovery_refresh: {
        offline: { title: "Erholung konnte noch nicht aktualisiert werden", body: "Deine letzte bekannte Einschätzung bleibt sichtbar. Deine Anmeldung ist weiterhin gültig.", primaryActionLabel: "Erneut versuchen" },
        timeout: { title: "Erholung konnte noch nicht aktualisiert werden", body: "Deine letzte Einschätzung bleibt sichtbar. Deine Anmeldung ist weiterhin gültig.", primaryActionLabel: "Erneut versuchen" },
        data_error: { title: "Erholung konnte nicht aktualisiert werden", body: "Deine letzte Einschätzung bleibt sichtbar. Deine Anmeldung ist weiterhin gültig.", primaryActionLabel: "Erneut versuchen" },
        stale: { title: "Erholung nutzt letzte bekannte Daten", body: "Die Aktualität bleibt für jedes Signal sichtbar.", primaryActionLabel: "Erneut versuchen" },
        reconnected: { title: "Aktualisiert", body: "Erholung verwendet jetzt die neuesten verfügbaren Daten." },
      },
    },
  },
  tr: {
    actions: {
      retry: "Tekrar dene",
      retrying: "Yeniden deneniyor",
      lastUpdatedAt: (time: string) => `Son bilinen güncelleme: ${time}.`,
      viewSaved: "Kayıtlı yiyecekler",
      createFood: "Yiyecek oluştur",
      enterManually: "Elle ekle",
      openToday: "Bugün'ü aç",
      checkPermission: "İzni kontrol et",
      signIn: "Yeniden giriş yap",
    },
    generic: {
      loading: { title: "Yükleniyor", body: "Güncel verilerin yükleniyor." },
      empty: { title: "Henüz veri yok", body: "Başlamak için ilk kaydı ekle." },
      no_result: { title: "Sonuç yok", body: "İstek tamamlandı ancak eşleşme bulunamadı." },
      offline: { title: "Çevrimdışısın", body: "Yeniden bağlanırken mevcut verilerin kullanılabilir kalır." },
      timeout: { title: "Bu işlem beklenenden uzun sürüyor", body: "İstek güvenli biçimde durduruldu. Tekrar dene." },
      server_error: { title: "Hizmete ulaşılamıyor", body: "Mevcut verilerin değiştirilmedi." },
      permission_denied: { title: "İzin gerekli", body: "Sistem ayarlarından erişime izin verip tekrar dene." },
      stale: { title: "Son bilinen veriler gösteriliyor", body: "Bazı bilgiler artık güncel olmayabilir." },
      reconnected: { title: "Güncellendi", body: "En son kullanılabilir verilerin görünür durumda." },
      data_error: { title: "Veriler yüklenemedi", body: "Oturumun hâlâ geçerli." },
      auth_error: { title: "Oturumun sona erdi", body: "Devam etmek için yeniden giriş yap." },
      error: { title: "Bir sorun oluştu", body: "Mevcut verilerin değiştirilmedi." },
    },
    contexts: {
      bootstrap: {
        offline: { title: "Çevrimdışısın", body: "Kryvio günlük verilerini yüklemek için bağlantıya ihtiyaç duyuyor. Oturumun hâlâ geçerli.", primaryActionLabel: "Tekrar dene" },
        timeout: { title: "Kryvio beklenenden uzun sürüyor", body: "İstek güvenli biçimde durduruldu. Oturumun hâlâ geçerli.", primaryActionLabel: "Tekrar dene" },
        server_error: { title: "Veriler yüklenemedi", body: "Oturumun hâlâ geçerli. Yerel verilerin değiştirilmedi.", primaryActionLabel: "Tekrar dene" },
        data_error: { title: "Veriler yüklenemedi", body: "Oturumun hâlâ geçerli. Yerel verilerin değiştirilmedi.", primaryActionLabel: "Tekrar dene" },
        auth_error: { title: "Oturumun sona erdi", body: "Devam etmek için yeniden giriş yap." },
      },
      nutrition_search: {
        offline: { title: "Çevrimdışısın", body: "Kayıtlı yiyeceklerin ve son öğünlerin hâlâ kullanılabilir.", primaryActionLabel: "Kayıtlı yiyecekler", secondaryActionLabel: "Tekrar dene" },
        no_result: { title: "Eşleşen yiyecek bulunamadı", body: "Başka bir ad dene veya özel bir yiyecek oluştur.", primaryActionLabel: "Yiyecek oluştur" },
        timeout: { title: "Yiyecek araması çok uzun sürüyor", body: "Kayıtlı yiyecekler kullanılabilir kalır. Aramayı tekrar dene.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Kayıtlı yiyecekler" },
        server_error: { title: "Yiyecek aramasına ulaşılamıyor", body: "Kayıtlı yiyeceklerin ve son öğünlerin kullanılabilir kalır.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Kayıtlı yiyecekler" },
      },
      food_scan: {
        offline: { title: "Çevrimdışısın", body: "Öğün analizi bağlantı gerektirir. Görselin öğün olarak kaydedilmedi.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Elle ekle" },
        timeout: { title: "Öğün analizi çok uzun sürüyor", body: "Görselin öğün olarak kaydedilmedi.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Elle ekle" },
        server_error: { title: "Öğün analizi tamamlanamadı", body: "Görselin öğün olarak kaydedilmedi.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Elle ekle" },
        no_result: { title: "Yiyecek algılanmadı", body: "Yeni bir fotoğraf çek veya öğünü elle ekle.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Elle ekle" },
        permission_denied: { title: "Kamera izni gerekli", body: "Sistem ayarlarında kameraya izin ver veya mevcut bir fotoğraf seç.", primaryActionLabel: "İzni kontrol et", secondaryActionLabel: "Elle ekle" },
      },
      barcode: {
        offline: { title: "Çevrimdışısın", body: "Barkod çözümlenemedi. Ürünü elle ekle veya bağlandıktan sonra tekrar dene.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Elle ekle" },
        timeout: { title: "Barkod araması çok uzun sürüyor", body: "Hiçbir ürün açılmadı. Tekrar dene veya kodu elle gir.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Elle ekle" },
        no_result: { title: "Ürün bulunamadı", body: "Barkodu kontrol et veya ürünü elle ekle.", primaryActionLabel: "Elle ekle", secondaryActionLabel: "Tekrar dene" },
        server_error: { title: "Ürün aramasına ulaşılamıyor", body: "Hiçbir ürün açılmadı. Tekrar dene veya ürünü elle ekle.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Elle ekle" },
        permission_denied: { title: "Kamera izni gerekli", body: "Kameraya izin ver veya barkodu elle gir.", primaryActionLabel: "İzni kontrol et", secondaryActionLabel: "Elle ekle" },
      },
      coach: {
        offline: { title: "Kryvio Koç çevrimdışı", body: "Bugün ekranındaki güncel önerin kullanılabilir kalır.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Bugün'ü aç" },
        timeout: { title: "Kryvio Koç beklenenden uzun sürüyor", body: "Bugün ekranındaki güncel önerin kullanılabilir kalır.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Bugün'ü aç" },
        server_error: { title: "Kryvio Koç yanıt veremedi", body: "Bugün ekranındaki güncel önerin kullanılabilir kalır. Hiçbir değişiklik yapılmadı.", primaryActionLabel: "Tekrar dene", secondaryActionLabel: "Bugün'ü aç" },
      },
      devices_sync: {
        offline: { title: "Çevrimdışısın", body: "Mevcut Health verileri görünür kalır. Yeni verileri eşitlemeden önce yeniden bağlan.", primaryActionLabel: "Tekrar dene" },
        timeout: { title: "Health eşitlemesi çok uzun sürüyor", body: "Mevcut sinyal değerleri görünür kalır. Eşitlemeyi tekrar dene.", primaryActionLabel: "Tekrar dene" },
        server_error: { title: "Health eşitlemesi tamamlanamadı", body: "Mevcut sinyal değerleri görünür kalır. Tekrar dene.", primaryActionLabel: "Tekrar dene" },
        permission_denied: { title: "Health izni gerekli", body: "Eksik izni sistem ayarlarından kontrol et.", primaryActionLabel: "İzni kontrol et" },
        stale: { title: "Bazı Health verileri güncel değil", body: "Son bilinen değerler güncelleme zamanlarıyla görünür kalır.", primaryActionLabel: "Tekrar dene" },
      },
      today_refresh: {
        offline: { title: "Bugün henüz güncellenemedi", body: "Son bilinen günlük planın görünür kalır. Oturumun hâlâ geçerli.", primaryActionLabel: "Tekrar dene" },
        timeout: { title: "Bugün henüz güncellenemedi", body: "Son günlük planın görünür kalır. Oturumun hâlâ geçerli.", primaryActionLabel: "Tekrar dene" },
        data_error: { title: "Bugün güncellenemedi", body: "Son günlük planın görünür kalır. Oturumun hâlâ geçerli.", primaryActionLabel: "Tekrar dene" },
        stale: { title: "Bugün son bilinen verileri kullanıyor", body: "Bazı sinyaller artık güncel olmayabilir.", primaryActionLabel: "Tekrar dene" },
        reconnected: { title: "Güncellendi", body: "Bugün artık en son kullanılabilir verileri kullanıyor." },
      },
      recovery_refresh: {
        offline: { title: "Toparlanma henüz güncellenemedi", body: "Son bilinen değerlendirmen görünür kalır. Oturumun hâlâ geçerli.", primaryActionLabel: "Tekrar dene" },
        timeout: { title: "Toparlanma henüz güncellenemedi", body: "Son değerlendirmen görünür kalır. Oturumun hâlâ geçerli.", primaryActionLabel: "Tekrar dene" },
        data_error: { title: "Toparlanma güncellenemedi", body: "Son değerlendirmen görünür kalır. Oturumun hâlâ geçerli.", primaryActionLabel: "Tekrar dene" },
        stale: { title: "Toparlanma son bilinen verileri kullanıyor", body: "Güncellik her sinyal için görünür kalır.", primaryActionLabel: "Tekrar dene" },
        reconnected: { title: "Güncellendi", body: "Toparlanma artık en son kullanılabilir verileri kullanıyor." },
      },
    },
  },
} as const

export function getProductStatePresentation(input: {
  locale: ProductLocale
  context?: ProductStateContext
  kind: ProductStateKind
  detail?: string | null
}): ProductStatePresentation {
  const localeCopy = copy[input.locale]
  const normalizedKind = normalizeKind(input.kind)
  const context = input.context ?? "generic"
  const contextual = context === "generic"
    ? undefined
    : (localeCopy.contexts[context] as Partial<Record<ProductStateKind, StateCopy>>)[normalizedKind]
  const generic = localeCopy.generic[normalizedKind as keyof typeof localeCopy.generic] as StateCopy
  const resolved = contextual ?? generic
  const body = input.detail ? `${resolved.body} ${input.detail}` : resolved.body

  return {
    kind: normalizedKind,
    title: resolved.title,
    body,
    primaryActionLabel: resolved.primaryActionLabel ?? defaultPrimaryAction(localeCopy.actions, normalizedKind),
    busyActionLabel: localeCopy.actions.retrying,
    secondaryActionLabel: resolved.secondaryActionLabel ?? null,
    preservesContent: ["offline", "timeout", "server_error", "stale", "data_error", "reconnected"].includes(normalizedKind),
  }
}

export function formatProductStateFreshness(locale: ProductLocale, value: string | null | undefined) {
  if (!value || Number.isNaN(new Date(value).getTime())) return null
  return copy[locale].actions.lastUpdatedAt(formatTime(value, locale))
}

export function classifyProductState(error: unknown, options: { online?: boolean; fallback?: ProductStateKind } = {}): ProductStateKind {
  if (options.online === false) return "offline"
  const record = errorRecord(error)
  const status = finiteNumber(record.status)
  const code = [record.code, record.serverCode, record.name, error instanceof Error ? error.message : null]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()

  if (status === 401 || /unauthorized|authentication_required|session_expired|auth_error/.test(code)) return "auth_error"
  if (status === 404 || /not_found|no_result|no matching|no_match/.test(code)) return "no_result"
  if (status === 403 || /permission_denied|permission denied|notallowederror|camera_denied|consent_required|permission_required/.test(code)) return "permission_denied"
  if (/aborterror|timeout|timed out|request_timeout|operation_timeout|scan_timeout/.test(code)) return "timeout"
  if (/offline|network_unavailable|networkerror|failed to fetch|load failed/.test(code)) return "offline"
  if (/stale/.test(code)) return "stale"
  return options.fallback ?? "server_error"
}

export function productStateRole(kind: ProductStateKind): "alert" | "status" {
  return ["error", "server_error", "permission_denied", "data_error", "auth_error"].includes(kind) ? "alert" : "status"
}

function normalizeKind(kind: ProductStateKind): ProductStateKind {
  return kind === "error" ? "server_error" : kind
}

function defaultPrimaryAction(actions: StateActions, kind: ProductStateKind) {
  if (["offline", "timeout", "server_error", "data_error", "stale"].includes(kind)) return actions.retry
  if (kind === "permission_denied") return actions.checkPermission
  if (kind === "auth_error") return actions.signIn
  return null
}

function errorRecord(error: unknown): Record<string, unknown> {
  if (typeof error === "object" && error !== null) return error as Record<string, unknown>
  return { code: error }
}

function finiteNumber(value: unknown) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}
