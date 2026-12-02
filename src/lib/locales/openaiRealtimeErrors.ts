import { effectiveUiLanguage, type ResolvedUiLanguage } from "../i18n";

const copy = {
  "en": {
    openai_realtime_session_expired: "OpenAI Realtime session expired.",
    openai_realtime_permission_denied: "OpenAI denied access. Check project permissions and region.",
    openai_realtime_quota_exhausted: "OpenAI quota or credit balance is exhausted. Check billing and usage.",
    openai_realtime_rate_limited: "OpenAI has limited requests. Wait and check the usage limits.",
    openai_realtime_model_unavailable: "The requested OpenAI model or endpoint is unavailable.",
    openai_realtime_invalid_request: "OpenAI rejected the session parameters.",
    openai_realtime_service_error: "OpenAI reported a service error. Try again shortly.",
  },
  "zh": {
    openai_realtime_session_expired: "OpenAI 实时会话已到期。",
    openai_realtime_permission_denied: "OpenAI 拒绝了访问。请检查项目权限和地区。",
    openai_realtime_quota_exhausted: "OpenAI 额度或余额已用完。请检查计费和用量。",
    openai_realtime_rate_limited: "OpenAI 限制了请求。请稍后重试并查看用量限制。",
    openai_realtime_model_unavailable: "所请求的 OpenAI 模型或接口不可用。",
    openai_realtime_invalid_request: "OpenAI 拒绝了会话参数。",
    openai_realtime_service_error: "OpenAI 服务发生错误，请稍后重试。",
  },
  "zh-TW": {
    openai_realtime_session_expired: "OpenAI 即時工作階段已到期。",
    openai_realtime_permission_denied: "OpenAI 拒絕存取。請檢查專案權限和地區。",
    openai_realtime_quota_exhausted: "OpenAI 額度或餘額已用完。請檢查帳務和用量。",
    openai_realtime_rate_limited: "OpenAI 限制了請求。請稍後重試並查看用量限制。",
    openai_realtime_model_unavailable: "所請求的 OpenAI 模型或端點無法使用。",
    openai_realtime_invalid_request: "OpenAI 拒絕了工作階段參數。",
    openai_realtime_service_error: "OpenAI 服務發生錯誤，請稍後重試。",
  },
  "ja": {
    openai_realtime_session_expired: "OpenAI のリアルタイムセッションの有効期限が切れました。",
    openai_realtime_permission_denied: "OpenAI がアクセスを拒否しました。プロジェクトの権限と地域を確認してください。",
    openai_realtime_quota_exhausted: "OpenAI の利用枠または残高を使い切りました。請求情報と使用量を確認してください。",
    openai_realtime_rate_limited: "OpenAI がリクエストを制限しました。しばらく待ってから利用制限を確認してください。",
    openai_realtime_model_unavailable: "指定した OpenAI モデルまたはエンドポイントは利用できません。",
    openai_realtime_invalid_request: "OpenAI がセッションの設定を拒否しました。",
    openai_realtime_service_error: "OpenAI のサービスでエラーが発生しました。しばらくしてから再試行してください。",
  },
  "de": {
    openai_realtime_session_expired: "Die OpenAI-Echtzeitsitzung ist abgelaufen.",
    openai_realtime_permission_denied: "OpenAI hat den Zugriff verweigert. Prüfe Projektberechtigungen und Region.",
    openai_realtime_quota_exhausted: "Das OpenAI-Kontingent oder Guthaben ist aufgebraucht. Prüfe Abrechnung und Nutzung.",
    openai_realtime_rate_limited: "OpenAI hat Anfragen begrenzt. Warte kurz und prüfe die Nutzungslimits.",
    openai_realtime_model_unavailable: "Das angeforderte OpenAI-Modell oder der Endpunkt ist nicht verfügbar.",
    openai_realtime_invalid_request: "OpenAI hat die Sitzungsparameter abgelehnt.",
    openai_realtime_service_error: "Bei OpenAI ist ein Dienstfehler aufgetreten. Versuche es in Kürze erneut.",
  },
  "fr": {
    openai_realtime_session_expired: "La session OpenAI en temps réel a expiré.",
    openai_realtime_permission_denied: "OpenAI a refusé l’accès. Vérifiez les autorisations du projet et la région.",
    openai_realtime_quota_exhausted: "Le quota ou le crédit OpenAI est épuisé. Vérifiez la facturation et l’utilisation.",
    openai_realtime_rate_limited: "OpenAI a limité les requêtes. Patientez et vérifiez les limites d’utilisation.",
    openai_realtime_model_unavailable: "Le modèle ou le point de terminaison OpenAI demandé est indisponible.",
    openai_realtime_invalid_request: "OpenAI a refusé les paramètres de la session.",
    openai_realtime_service_error: "OpenAI a signalé une erreur de service. Réessayez dans un instant.",
  },
  "ko": {
    openai_realtime_session_expired: "OpenAI 실시간 세션이 만료되었습니다.",
    openai_realtime_permission_denied: "OpenAI에서 액세스를 거부했습니다. 프로젝트 권한과 지역을 확인하세요.",
    openai_realtime_quota_exhausted: "OpenAI 할당량이나 잔액이 소진되었습니다. 결제와 사용량을 확인하세요.",
    openai_realtime_rate_limited: "OpenAI에서 요청을 제한했습니다. 잠시 기다린 뒤 사용량 한도를 확인하세요.",
    openai_realtime_model_unavailable: "요청한 OpenAI 모델 또는 엔드포인트를 사용할 수 없습니다.",
    openai_realtime_invalid_request: "OpenAI에서 세션 매개변수를 거부했습니다.",
    openai_realtime_service_error: "OpenAI 서비스에 오류가 발생했습니다. 잠시 후 다시 시도하세요.",
  },
  "th": {
    openai_realtime_session_expired: "เซสชันเรียลไทม์ของ OpenAI หมดอายุแล้ว",
    openai_realtime_permission_denied: "OpenAI ปฏิเสธการเข้าถึง โปรดตรวจสอบสิทธิ์ของโปรเจกต์และภูมิภาค",
    openai_realtime_quota_exhausted: "โควตาหรือเครดิต OpenAI หมดแล้ว โปรดตรวจสอบการเรียกเก็บเงินและการใช้งาน",
    openai_realtime_rate_limited: "OpenAI จำกัดคำขอ โปรดรอสักครู่และตรวจสอบขีดจำกัดการใช้งาน",
    openai_realtime_model_unavailable: "ไม่สามารถใช้โมเดลหรือปลายทางของ OpenAI ที่ขอได้",
    openai_realtime_invalid_request: "OpenAI ปฏิเสธพารามิเตอร์ของเซสชัน",
    openai_realtime_service_error: "เกิดข้อผิดพลาดในบริการ OpenAI โปรดลองอีกครั้งในอีกสักครู่",
  },
  "ru": {
    openai_realtime_session_expired: "Сеанс OpenAI в реальном времени истёк.",
    openai_realtime_permission_denied: "OpenAI отказал в доступе. Проверьте права проекта и регион.",
    openai_realtime_quota_exhausted: "Квота или баланс OpenAI исчерпаны. Проверьте оплату и использование.",
    openai_realtime_rate_limited: "OpenAI ограничил запросы. Подождите и проверьте лимиты использования.",
    openai_realtime_model_unavailable: "Запрошенная модель или точка подключения OpenAI недоступна.",
    openai_realtime_invalid_request: "OpenAI отклонил параметры сеанса.",
    openai_realtime_service_error: "Ошибка сервиса OpenAI. Повторите попытку чуть позже.",
  },
  "es": {
    openai_realtime_session_expired: "La sesión en tiempo real de OpenAI ha caducado.",
    openai_realtime_permission_denied: "OpenAI denegó el acceso. Comprueba los permisos del proyecto y la región.",
    openai_realtime_quota_exhausted: "Se agotó la cuota o el saldo de OpenAI. Comprueba la facturación y el uso.",
    openai_realtime_rate_limited: "OpenAI ha limitado las solicitudes. Espera un momento y revisa los límites de uso.",
    openai_realtime_model_unavailable: "El modelo o punto de conexión de OpenAI solicitado no está disponible.",
    openai_realtime_invalid_request: "OpenAI rechazó los parámetros de la sesión.",
    openai_realtime_service_error: "OpenAI informó de un error del servicio. Inténtalo de nuevo en breve.",
  },
  "pt-BR": {
    openai_realtime_session_expired: "A sessão em tempo real da OpenAI expirou.",
    openai_realtime_permission_denied: "A OpenAI negou o acesso. Verifique as permissões do projeto e a região.",
    openai_realtime_quota_exhausted: "A cota ou o saldo da OpenAI foi esgotado. Verifique a cobrança e o uso.",
    openai_realtime_rate_limited: "A OpenAI limitou as solicitações. Aguarde e verifique os limites de uso.",
    openai_realtime_model_unavailable: "O modelo ou endpoint da OpenAI solicitado não está disponível.",
    openai_realtime_invalid_request: "A OpenAI rejeitou os parâmetros da sessão.",
    openai_realtime_service_error: "A OpenAI relatou um erro de serviço. Tente novamente em instantes.",
  },
  "it": {
    openai_realtime_session_expired: "La sessione OpenAI in tempo reale è scaduta.",
    openai_realtime_permission_denied: "OpenAI ha negato l’accesso. Controlla le autorizzazioni del progetto e la regione.",
    openai_realtime_quota_exhausted: "La quota o il credito OpenAI è esaurito. Controlla fatturazione e utilizzo.",
    openai_realtime_rate_limited: "OpenAI ha limitato le richieste. Attendi e controlla i limiti di utilizzo.",
    openai_realtime_model_unavailable: "Il modello o l’endpoint OpenAI richiesto non è disponibile.",
    openai_realtime_invalid_request: "OpenAI ha rifiutato i parametri della sessione.",
    openai_realtime_service_error: "OpenAI ha segnalato un errore del servizio. Riprova tra poco.",
  },
  "vi": {
    openai_realtime_session_expired: "Phiên OpenAI thời gian thực đã hết hạn.",
    openai_realtime_permission_denied: "OpenAI đã từ chối quyền truy cập. Hãy kiểm tra quyền dự án và khu vực.",
    openai_realtime_quota_exhausted: "Hạn mức hoặc số dư OpenAI đã hết. Hãy kiểm tra thanh toán và mức sử dụng.",
    openai_realtime_rate_limited: "OpenAI đã giới hạn yêu cầu. Hãy đợi một lát và kiểm tra giới hạn sử dụng.",
    openai_realtime_model_unavailable: "Mô hình hoặc điểm cuối OpenAI được yêu cầu không khả dụng.",
    openai_realtime_invalid_request: "OpenAI đã từ chối tham số phiên.",
    openai_realtime_service_error: "OpenAI báo lỗi dịch vụ. Vui lòng thử lại sau ít phút.",
  },
  "id": {
    openai_realtime_session_expired: "Sesi OpenAI Realtime telah kedaluwarsa.",
    openai_realtime_permission_denied: "OpenAI menolak akses. Periksa izin proyek dan wilayah.",
    openai_realtime_quota_exhausted: "Kuota atau saldo OpenAI telah habis. Periksa penagihan dan penggunaan.",
    openai_realtime_rate_limited: "OpenAI membatasi permintaan. Tunggu sebentar dan periksa batas penggunaan.",
    openai_realtime_model_unavailable: "Model atau endpoint OpenAI yang diminta tidak tersedia.",
    openai_realtime_invalid_request: "OpenAI menolak parameter sesi.",
    openai_realtime_service_error: "OpenAI melaporkan kesalahan layanan. Coba lagi sebentar lagi.",
  },
  "tr": {
    openai_realtime_session_expired: "OpenAI Realtime oturumunun süresi doldu.",
    openai_realtime_permission_denied: "OpenAI erişimi reddetti. Proje izinlerini ve bölgeyi kontrol edin.",
    openai_realtime_quota_exhausted: "OpenAI kotası veya kredisi tükendi. Faturalandırmayı ve kullanımı kontrol edin.",
    openai_realtime_rate_limited: "OpenAI istekleri sınırlandırdı. Bir süre bekleyip kullanım sınırlarını kontrol edin.",
    openai_realtime_model_unavailable: "İstenen OpenAI modeli veya uç noktası kullanılamıyor.",
    openai_realtime_invalid_request: "OpenAI oturum parametrelerini reddetti.",
    openai_realtime_service_error: "OpenAI bir hizmet hatası bildirdi. Kısa süre sonra tekrar deneyin.",
  },
  "pl": {
    openai_realtime_session_expired: "Sesja OpenAI Realtime wygasła.",
    openai_realtime_permission_denied: "OpenAI odmówiło dostępu. Sprawdź uprawnienia projektu i region.",
    openai_realtime_quota_exhausted: "Limit lub saldo OpenAI zostało wyczerpane. Sprawdź rozliczenia i zużycie.",
    openai_realtime_rate_limited: "OpenAI ograniczyło liczbę żądań. Poczekaj chwilę i sprawdź limity użycia.",
    openai_realtime_model_unavailable: "Żądany model lub punkt końcowy OpenAI jest niedostępny.",
    openai_realtime_invalid_request: "OpenAI odrzuciło parametry sesji.",
    openai_realtime_service_error: "OpenAI zgłosiło błąd usługi. Spróbuj ponownie za chwilę.",
  },
  "nl": {
    openai_realtime_session_expired: "De OpenAI Realtime-sessie is verlopen.",
    openai_realtime_permission_denied: "OpenAI heeft toegang geweigerd. Controleer projectmachtigingen en regio.",
    openai_realtime_quota_exhausted: "Het OpenAI-quotum of tegoed is op. Controleer facturering en gebruik.",
    openai_realtime_rate_limited: "OpenAI heeft verzoeken beperkt. Wacht even en controleer de gebruikslimieten.",
    openai_realtime_model_unavailable: "Het gevraagde OpenAI-model of eindpunt is niet beschikbaar.",
    openai_realtime_invalid_request: "OpenAI heeft de sessieparameters afgewezen.",
    openai_realtime_service_error: "OpenAI meldde een servicefout. Probeer het zo opnieuw.",
  },
  "uk": {
    openai_realtime_session_expired: "Сеанс OpenAI у реальному часі завершився.",
    openai_realtime_permission_denied: "OpenAI відмовив у доступі. Перевірте права проєкту та регіон.",
    openai_realtime_quota_exhausted: "Квоту або баланс OpenAI вичерпано. Перевірте оплату та використання.",
    openai_realtime_rate_limited: "OpenAI обмежив запити. Зачекайте й перевірте ліміти використання.",
    openai_realtime_model_unavailable: "Запитана модель або кінцева точка OpenAI недоступна.",
    openai_realtime_invalid_request: "OpenAI відхилив параметри сеансу.",
    openai_realtime_service_error: "OpenAI повідомив про помилку сервісу. Спробуйте ще раз трохи згодом.",
  },
} satisfies Record<ResolvedUiLanguage, Record<string, string>>;

type OpenAIRealtimeError = keyof typeof copy.en;

export function openAIRealtimeErrorMessage(error: string, language = effectiveUiLanguage()): string | null {
  const label = openAIRealtimeErrorCode(error);
  return label ? copy[language][label] : null;
}

export function openAIRealtimeErrorCode(error: string): OpenAIRealtimeError | undefined {
  if (error === "openai_realtime_setup_expired") return "openai_realtime_session_expired";
  if (error === "openai_realtime_service_unavailable") return "openai_realtime_service_error";
  return Object.hasOwn(copy.en, error) ? error as OpenAIRealtimeError : undefined;
}
