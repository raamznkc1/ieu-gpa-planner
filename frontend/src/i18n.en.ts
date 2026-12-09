// İngilizce çeviriler: anahtar, arayüzdeki Türkçe metnin kendisidir (bkz. i18n.ts).
// Yeni bir t('...') eklediğinde karşılığını buraya yaz; i18n.test.ts eksik olanı yakalar.
export const EN: Record<string, string> = {
  // --- Genel ---
  'GNO Planlayıcı': 'GPA Planner',
  'İEÜ öğrencileri için': 'For IUE students',
  GNO: 'CGPA',
  DNO: 'GPA',
  AKTS: 'ECTS',
  '{n} AKTS': '{n} ECTS',
  '{n}. dönem': 'Semester {n}',
  '{n}. Dönem': 'Semester {n}',
  '{n} dönem': '{n} {n|semester|semesters}',
  '{n} ders': '{n} {n|course|courses}',
  ' ve ': ' and ',
  ek: 'extra',
  Dönem: 'Semester',
  Ders: 'Course',
  Kod: 'Code',
  Not: 'Grade',
  Durum: 'Status',
  'Durum · Not': 'Status · Grade',
  İşlemler: 'Actions',
  Ekle: 'Add',
  Sil: 'Delete',
  Kaydet: 'Save',
  Vazgeç: 'Cancel',
  İptal: 'Cancel',
  Kapat: 'Close',
  Değiştir: 'Change',
  Kaldır: 'Remove',
  Ara: 'Search',
  Sayfa: 'Page',
  Belirtilmedi: 'Not set',
  belirtilmedi: 'not provided',
  'Yükleniyor…': 'Loading…',
  'Sunucuya ulaşılamadı': 'Could not reach the server',
  'Sunucuya ulaşılamadı. Biraz sonra tekrar dene.': 'Could not reach the server. Please try again shortly.',
  'Beklenmeyen bir hata oluştu': 'An unexpected error occurred',
  'Veriler yüklenemedi': 'Could not load your data',
  'Bölümler yüklenemedi': 'Could not load departments',
  'İstek başarısız ({status})': 'Request failed ({status})',
  'İsteğe bağlı': 'Optional',
  'isteğe bağlı': 'optional',

  // --- Sayfalar ve menü ---
  'Genel Bakış': 'Overview',
  Dönemlerim: 'My Semesters',
  'Hedef GNO': 'Target CGPA',
  'Not Simülasyonu': 'Grade Simulator',
  'Mezuniyet Takibi': 'Graduation Tracker',
  'Transkript Yükle': 'Import Transcript',
  Ayarlar: 'Settings',
  Profil: 'Profile',
  'Geri bildirimler': 'Feedback',
  Yönetim: 'Admin',
  'Sitenin kullanımı ve gelen geri bildirimler.': 'Site usage and incoming feedback.',
  'Kullanım, son 30 gün': 'Usage, last 30 days',
  'Yalnızca günlük toplam sayılar; çerez, IP adresi ya da kişi bilgisi tutulmaz.':
    'Daily totals only; no cookies, IP addresses or personal data are stored.',
  'İstatistikler yüklenemedi': 'Could not load the statistics',
  'Grafikte gösterilen': 'Shown in the chart',
  '{metric}, son 30 gün': '{metric}, last 30 days',
  'Günlük tekil ziyaretçi': 'Daily unique visitors',
  'Her gün ayrı sayılır; 30 günün toplamı.': 'Counted separately each day; total of 30 days.',
  'Sayfa görüntüleme': 'Page views',
  'Aynı kişi aynı sayfada günde bir kez.': 'Same person, same page: once a day.',
  'Yeni kayıt': 'New sign-ups',
  'E-postası doğrulanan hesaplar.': 'Accounts with a verified email.',
  'Transkript yükleme': 'Transcript imports',
  'Kullanıcı başına günde bir kez.': 'Once per user per day.',
  'Hedef belirleme': 'Targets set',
  'Kayıt olmadan deneme': 'Tries without signing up',
  'Açılan misafir oturumları.': 'Guest sessions started.',
  Gün: 'Day',
  'En çok görüntülenen sayfalar': 'Most viewed pages',
  'Henüz görüntüleme yok.': 'No views yet.',
  'Tanıtım sayfası': 'Landing page',
  Gizlilik: 'Privacy',
  "Transkript PDF'in yalnızca tarayıcında okunur, sunucuya gönderilmez.":
    "Your transcript PDF is read only in your browser and never uploaded.",
  "Sitenin ne kadar kullanıldığını görmek için yalnızca günlük toplam sayılar tutulur: sayfa görüntüleme (sayfa adına göre), günlük tekil ziyaretçi, yeni kayıt, kayıt olmadan deneme, transkript yükleme ve hedef belirleme.":
    "To see how much the site is used, only daily totals are kept: page views (by page name), daily unique visitors, new sign-ups, tries without signing up, transcript imports and targets set.",
  'Kayıt olmadan denerken girdiğin notlar geçici bir misafir hesabında tutulur ve 24 saat kullanılmazsa silinir.':
    'Grades you enter while trying without signing up are kept in a temporary guest account and deleted after 24 hours of inactivity.',
  // --- Misafir (kayıt olmadan deneme) ---
  'Kayıt olmadan dene': 'Try without signing up',
  'Ücretsiz kayıt ol': 'Sign up for free',
  'Kayıt olmadan bölümünü seç, notlarını gir': 'Pick your department and enter your grades without signing up',
  'GNO’nu ve hedefini anında gör': 'See your CGPA and target instantly',
  'Kalıcı saklamak ve transkript yüklemek için ücretsiz kayıt ol':
    'Sign up for free to keep your data and upload your transcript',
  'Kayıt olmadan kullanıyorsun. Girdiğin notlar bu sekmeyi kapatınca silinir. Bir dahaki girişinde görmek ve transkript yüklemek için ücretsiz kayıt ol, 1 dakika sürer.':
    "You're using the app without an account. The grades you enter are lost when you close this tab. Sign up for free to see them next time and upload your transcript; it takes a minute.",
  'Bunun için ücretsiz kayıt ol': 'Sign up for free to use this',
  'Transkript yüklemek ve notlarını kalıcı saklamak için ücretsiz kayıt ol. Şimdiye kadar girdiğin notlar yeni hesabına taşınır.':
    'Sign up for free to upload your transcript and keep your grades. The grades you entered so far move to your new account.',
  'Hesap ayarları için ücretsiz kayıt ol. Şimdiye kadar girdiğin notlar yeni hesabına taşınır.':
    'Sign up for free for account settings. The grades you entered so far move to your new account.',

  'Bu işlem için ücretsiz kayıt olman gerekiyor': 'You need a free account for this',
  "Çerez kullanılmaz; IP adresin, tarayıcı bilgin ya da hesabın bu sayılarla birlikte saklanmaz. Aynı kişinin tekrar sayılmaması için bunlar o güne özel rastgele bir anahtarla özetlenip yalnızca bellekte tutulur ve gün bitince silinir.":
    "No cookies are used; your IP address, browser details or account are not stored with these numbers. So that the same person is not counted twice, they are hashed with a random key for that day, kept only in memory and deleted when the day ends.",
  "Tarayıcında \"Do Not Track\" ya da Global Privacy Control açıksa sayaca hiçbir şey gönderilmez.":
    "If \"Do Not Track\" or Global Privacy Control is on in your browser, nothing is sent to the counter.",
  'Ana menü': 'Main menu',
  Araçlar: 'Tools',
  Diğer: 'Other',
  'Hedef belirle': 'Set a target',
  "Ulaşmak istediğin GNO'yu yaz; ne kadar kaldığını burada gör.": 'Enter the CGPA you want to reach and track how far you are.',
  'Hedefine ulaştın': 'Target reached',
  'Hedef GNO: {gpa}': 'Target CGPA: {gpa}',
  'Hedefine {gap} kaldı': '{gap} to your target',
  'Şu an: {gpa}': 'Now: {gpa}',
  'Hedefe ilerleme': 'Progress toward target',
  'Planı gör': 'See the plan',
  Menü: 'Menu',
  'Menüyü aç': 'Open menu',
  'Menüyü kapat': 'Close menu',
  'Profil ve çıkış': 'Profile and sign out',
  Tema: 'Theme',
  'Açık mod': 'Light mode',
  'Koyu mod': 'Dark mode',
  'Bölümü / müfredatı değiştir': 'Change department / curriculum',
  '{code} müfredatı': '{code} curriculum',
  'Ders veya sayfa ara (Ctrl K)': 'Search courses or pages (Ctrl K)',
  'Ders veya kod ara': 'Search course or code',
  'Ders kodu, ders adı ya da sayfa': 'Course code, course name or page',
  'Ders kodu, ders adı ya da sayfa…': 'Course code, course name or page…',
  Sonuçlar: 'Results',
  'Sonuç yok': 'No results',
  'Uygulamayı yükle': 'Install the app',
  "Alttaki Paylaş düğmesine dokun, sonra Ana Ekrana Ekle'yi seç.":
    'Tap the Share button at the bottom, then choose Add to Home Screen.',
  "Adres çubuğundaki Paylaş düğmesine dokun, sonra Ana Ekrana Ekle'yi seç.":
    'Tap the Share button in the address bar, then choose Add to Home Screen.',
  "Menüden Dosya → Dock'a Ekle'yi seç.": 'From the menu, choose File → Add to Dock.',
  "Menüden (⋮) Yükle / Ana ekrana ekle'yi seç.": 'From the menu (⋮), choose Install / Add to Home screen.',

  // --- Alt bilgi ve geri bildirim ---
  '{name} tarafından geliştirildi': 'Built by {name}',
  'Öneri / Hata bildir': 'Suggest / Report a bug',
  "Bu site İzmir Ekonomi Üniversitesi'nin resmi sitesi değildir. Hesaplamalar bilgi amaçlıdır; resmi not durumun için öğrenci bilgi sistemine bak.":
    'This is not an official Izmir University of Economics website. Calculations are for information only; check the student information system for your official grades.',
  '💡 Öneri': '💡 Suggestion',
  '🐞 Hata': '🐞 Bug',
  '💬 Diğer': '💬 Other',
  Tür: 'Type',
  Mesaj: 'Message',
  'Mesaj boş olamaz': 'Message cannot be empty',
  'Ne önerirsin ya da ne ters gitti?': 'What do you suggest, or what went wrong?',
  'İletişim e-postası': 'Contact email',
  'Cevap almak istersen': 'If you would like a reply',
  'Web siteniz': 'Your website',
  Gönder: 'Send',
  'Gönderiliyor…': 'Sending…',
  '"Öneri / Hata bildir" formundan gelen mesajlar, en yeniler önce.':
    'Messages from the "Suggest / Report a bug" form, newest first.',
  'Türe göre süz': 'Filter by type',
  Tümü: 'All',
  'Henüz mesaj yok.': 'No messages yet.',
  Mesajlar: 'Messages',
  'Mesajlar yüklenemedi': 'Could not load messages',
  'Bu mesaj silinsin mi?': 'Delete this message?',
  Silinemedi: 'Could not delete',
  'İletişim:': 'Contact:',

  // --- Giriş, kayıt, şifre ---
  'Giriş yap': 'Sign in',
  'Kayıt ol': 'Sign up',
  Hesap: 'Account',
  'Ücretsiz başla': 'Get started free',
  'Ortalamanı planla': 'Plan your GPA',
  "Bölümünü seç, notlarını gir, GNO'nu gör; “ya şu notları alırsam?” diye dene.":
    'Pick your department, enter your grades, see your CGPA, and try out “what if I get these grades?”.',
  'E-posta': 'Email',
  Şifre: 'Password',
  'Şifremi unuttum': 'Forgot password',
  'Hesap oluştur': 'Create account',
  'Şifre gücü:': 'Password strength:',
  sağlandı: 'met',
  eksik: 'missing',
  'En az 8 karakter': 'At least 8 characters',
  'En az bir harf': 'At least one letter',
  'En az bir rakam': 'At least one digit',
  Zayıf: 'Weak',
  Orta: 'Fair',
  İyi: 'Good',
  Güçlü: 'Strong',
  'E-postanı doğrula': 'Verify your email',
  '{email} adresine 6 haneli bir kod gönderdik. Kod 10 dakika geçerli.':
    'We sent a 6-digit code to {email}. The code is valid for 10 minutes.',
  'Girişe dön': 'Back to sign in',
  'Doğrulama kodu': 'Verification code',
  'Doğrula ve giriş yap': 'Verify and sign in',
  'Kod gelmedi mi?': "Didn't get the code?",
  'Kod gelmedi mi? Gereksiz klasörüne de bak.': "Didn't get the code? Check your spam folder too.",
  'Tekrar gönder ({n} sn)': 'Resend ({n} s)',
  'Kodu tekrar gönder': 'Resend code',
  'Geliştirme ortamı: e-postalar gerçekten gönderilmez,':
    'Development environment: emails are not really sent; they appear',
  "Mailpit'te (localhost:8025)": 'in Mailpit (localhost:8025)',
  'görünür.': 'instead.',
  'Şifreni mi unuttun?': 'Forgot your password?',
  'E-postanı yaz; kayıtlıysa şifreni sıfırlaman için bir kod gönderelim.':
    "Enter your email; if it's registered, we'll send you a code to reset your password.",
  'Sıfırlama kodu gönder': 'Send reset code',
  'Yeni şifre belirle': 'Set a new password',
  '{email} adresine gelen kodu ve yeni şifreni gir. Şifren değişince diğer cihazlardaki oturumların kapanır.':
    'Enter the code sent to {email} and your new password. Changing your password signs you out on other devices.',
  'Sıfırlama kodu': 'Reset code',
  'Yeni şifre': 'New password',
  'Şifreyi değiştir ve giriş yap': 'Change password and sign in',

  // --- Profil ---
  Adın: 'Your name',
  'Ad soyad': 'Full name',
  'ör. Ayşe Kaya': 'e.g. Jane Doe',
  'Adın kaydedildi.': 'Your name was saved.',
  'Adın silindi.': 'Your name was removed.',
  'İsteğe bağlı. Yalnızca sana görünür: selamlamada ve menüde kullanılır.':
    'Optional. Only you can see it: it is used in the greeting and the menu.',
  'Şifre değiştir': 'Change password',
  'Şifren değişince diğer cihazlardaki oturumların kapanır; bu cihazda açık kalır.':
    'Changing your password signs you out on other devices; you stay signed in on this one.',
  'Mevcut şifre': 'Current password',
  'Şifren değişti. Diğer cihazlardaki oturumlar kapatıldı.':
    'Your password was changed. Other devices were signed out.',
  'Şifreyi değiştir': 'Change password',
  Oturum: 'Session',
  'Çıkış yap': 'Sign out',
  'Bu cihaz dahil her yerden çıkılsın mı?': 'Sign out everywhere, including this device?',
  'Evet, hepsinden çık': 'Yes, sign out everywhere',
  'Tüm cihazlardan çık': 'Sign out of all devices',
  'Telefonunda ya da ortak bir bilgisayarda açık kalan oturumların varsa "Tüm cihazlardan çık" hepsini kapatır.':
    'If you are still signed in on your phone or a shared computer, "Sign out of all devices" ends all those sessions.',

  // --- Tanıtım sayfası ---
  "İEÜ GNO Planlayıcı · Transkriptini yükle, GNO'nu saniyede gör":
    'IUE GPA Planner · Upload your transcript, see your CGPA in seconds',
  'İEÜ öğrencileri için · ücretsiz': 'For IUE students · free',
  'Transkriptini yükle,': 'Upload your transcript,',
  'GNO’nu saniyede gör.': 'see your CGPA in seconds.',
  'Dönem ortalamaların, hedef GNO’n ve mezuniyete kalan derslerin tek ekranda. İzmir Ekonomi Üniversitesi’nin müfredatı ve not kurallarıyla.':
    "Your semester GPAs, target CGPA and the courses left until graduation on one screen, using Izmir University of Economics' curricula and grading rules.",
  'Transkript cihazından çıkmaz': 'Your transcript never leaves your device',
  'Kurulum yok': 'Nothing to install',
  'Telefonda da çalışır': 'Works on your phone',
  "Genel Bakış ekranı: GNO 3,20, son dönemin DNO'su, tamamlanan ve kalan AKTS kartları, ortalama gelişimi grafiği ve mezuniyet ilerlemesi":
    "Overview screen: CGPA 3.20, last semester's GPA, completed and remaining ECTS cards, a GPA trend chart and graduation progress",
  'Ortalamanı tahmin etme, hesapla': "Don't guess your GPA, calculate it",
  'Excel tablolarına ve elle hesaba gerek yok.': 'No spreadsheets or manual math needed.',
  'Transkriptten tek adımda': 'From transcript in one step',
  "OBS'den indirdiğin transkript PDF'ini bırak; dersler, notlar ve dönemler planına yerleşsin, GNO'n transkriptle karşılaştırılsın.":
    'Drop the transcript PDF you downloaded from OBS; courses, grades and semesters fill your plan, and your CGPA is checked against the transcript.',
  'Ulaşmak istediğin ortalamayı yaz; bu dönem ve mezuniyete kadar hangi ortalamayı, yaklaşık hangi harf notunu tutturman gerektiğini gör.':
    'Enter the CGPA you want to reach and see which average, and roughly which letter grade, you need this semester and until graduation.',
  'Mezuniyet takibi': 'Graduation tracking',
  'Tamamladığın ve kalan AKTS, tahmini mezuniyet dönemi ve müfredatında henüz tamamlanmamış dersler tek listede.':
    'Completed and remaining ECTS, your estimated graduation term and the curriculum courses you still need, in one list.',
  'Gizlilik önce': 'Privacy first',
  'Transkript PDF’in tarayıcında okunur, sunucuya hiç gönderilmez. Verilerini yalnızca sen görürsün.':
    'Your transcript PDF is read in your browser and never sent to the server. Only you can see your data.',
  'Uygulamadan görüntüler': 'Screenshots',
  'Hedef GNO ekranı: 3,50 hedefi için bu dönem ve mezuniyete kadar gereken ortalama':
    'Target CGPA screen: the average needed this semester and until graduation for a 3.50 target',
  'hedefe ulaşmak için gereken ortalama ve harf notu.': 'the average and letter grade you need to hit your target.',
  'Mezuniyet Takibi ekranı: mezuniyet ilerlemesi, tamamlanan ve eksik ders sayıları, dönem dönem eksik dersler':
    'Graduation Tracker screen: graduation progress, completed and missing course counts, missing courses by semester',
  'eksik dersler ve tahmini mezuniyet.': 'missing courses and estimated graduation.',
  'Telefonda Genel Bakış ekranı': 'Overview screen on a phone',
  'Telefonda da aynı kolaylık.': 'Just as easy on your phone.',
  'Üç adımda hazır': 'Ready in three steps',
  'Bölümünü seç': 'Pick your department',
  'Mühendislik Fakültesi’nin 11 bölümü; 8 dönemlik dersler resmi müfredattan gelir.':
    'All 11 departments of the Faculty of Engineering; the 8 semesters of courses come from the official curriculum.',
  'Notlarını getir': 'Bring in your grades',
  'Transkriptini yükle ya da her ders için "Aldım / Alıyorum" seçip notunu gir.':
    'Upload your transcript, or mark each course "Taken / In progress" and enter your grade.',
  'Planını gör': 'See your plan',
  'DNO, GNO, hedefler ve mezuniyet durumu İEÜ kurallarıyla anında hesaplanır.':
    'GPA, CGPA, targets and graduation status are calculated instantly with IUE rules.',
  'Bu dönemin sonunda GNO’n kaç olacak?': 'What will your CGPA be at the end of this semester?',
  'Hesap aç, transkriptini yükle; bir dakikada öğren.':
    'Create an account, upload your transcript, and find out in a minute.',

  // --- Genel Bakış ---
  Merhaba: 'Hello',
  'Merhaba {name}': 'Hello {name}',
  Öneri: 'Tip',
  'Simülasyonda dene': 'Try it in the simulator',
  'Tekrar alınabilecek dersler': 'Courses you could retake',
  "{from} aldığın {code} dersini tekrar alıp {to} ile geçersen GNO'n {gpa} olur. En çok etki eden ders bu.":
    'Retake {code}, where you got {from}, and pass it with {to}: your CGPA becomes {gpa}. This course has the biggest impact.',
  'Tekrar alman gereken düşük notlu ders yok. Bir hedef GNO belirle; her dönem hangi ortalamayı yapman gerektiğini gösterelim.':
    'No low grades to retake. Set a target CGPA and we will show the average you need each semester.',
  'Bu dönem {n} ders alıyorsun.': 'You are taking {n} {n|course|courses} this semester.',
  ', bu dönem gereken ortalamayı burada gör.': ' to see the average you need this semester.',
  'Hedefine ulaşmak için ortalama {average} yapman yeterli.': 'An average of {average} is enough to reach your target.',
  "Hedefin güvende: hangi notu alırsan al GNO'n {target} altına düşmez.":
    'Your target is safe: whatever grades you get, your CGPA stays at or above {target}.',
  "Hepsi AA olsa bile bu dönem sonunda GNO'n en fazla {best} olur; hedefine sonraki dönemlerde yaklaşırsın.":
    'Even with all AAs your CGPA would be at most {best} this semester; you can close the gap in later semesters.',
  'Akademik durumun tek bakışta. Notlarını girdikçe her şey kendiliğinden güncellenir.':
    'Your academic standing at a glance. Everything updates as you enter your grades.',
  'Genel not ortalaması': 'Cumulative grade point average',
  'Genel not ortalaması (GNO)': 'Cumulative GPA (CGPA)',
  'Önceki dönem sonu: {gpa}': 'End of previous semester: {gpa}',
  'Notlarını girdikçe hesaplanır': 'Calculated as you enter your grades',
  "Son dönemin DNO'su": "Last semester's GPA",
  'Henüz notlu dönem yok': 'No graded semester yet',
  'Tamamlanan AKTS': 'Completed ECTS',
  "Mezuniyetin {percent}'si": '{percent} of graduation',
  'Bu dönem {n} AKTS alıyorsun': 'Taking {n} ECTS this semester',
  'Bu dönem ders seçilmedi': 'No courses selected this semester',
  'Ortalama gelişimi': 'GPA trend',
  'Gösterilen ortalama': 'Average shown',
  'En iyi': 'Best',
  Devam: 'Ongoing',
  Aktif: 'Active',
  '{n} AKTS alınıyor': '{n} ECTS in progress',
  'Tümünü gör': 'See all',
  'Hızlı işlemler': 'Quick actions',
  'Hedef GNO belirle': 'Set a target CGPA',
  'Hangi ortalama gerekiyor?': 'What average do you need?',
  'Bölüm, müfredat ve başlangıç yılı': 'Department, curriculum and start year',
  'Not simülasyonu': 'Grade simulator',
  'Ya şu notları alırsam?': 'What if I get these grades?',
  'Transkript yükle': 'Import transcript',
  'Notları PDF’ten al': 'Get grades from the PDF',
  'Ders ekle': 'Add course',
  'Seçmeli ya da ek ders': 'Elective or extra course',
  'Eksik dersler': 'Missing courses',

  // --- Grafik ---
  'dönem ortalaması': 'semester average',
  'o döneme kadarki genel': 'cumulative up to that semester',
  'Dönemlere göre {series} grafiği. {ends}. Değerler için sağ/sol ok tuşları.':
    '{series} chart by semester. {ends}. Use the left/right arrow keys for values.',
  'Son {name} {value}': 'Latest {name} {value}',
  'Tablo olarak göster': 'Show as table',

  // --- Mezuniyet ---
  'Mezuniyet ilerlemesi': 'Graduation progress',
  '{done} / {total} AKTS tamamlandı, {current} AKTS bu dönem alınıyor':
    '{done} / {total} ECTS completed, {current} ECTS in progress this semester',
  Tamamlanan: 'Completed',
  'Bu dönem alınan': 'This semester',
  Kalan: 'Remaining',
  'Tahmini mezuniyet': 'Estimated graduation',
  Tamamlandı: 'Completed',
  '{n}. dönem sonu': 'End of semester {n}',
  'Eksik derslerini gör': 'See your missing courses',
  'Müfredatındaki derslerden hangileri tamam, hangileri eksik?':
    'Which of your curriculum courses are done, and which are missing?',
  'Müfredat dersleri': 'Curriculum courses',
  'Tamamlanan ders': 'Completed courses',
  'Devam eden ders': 'In progress',
  'Eksik ders': 'Missing courses',
  'Müfredattaki {n} dersten. Seçmeli ve havuz yerleri ayrı birer ders sayılır.':
    'Out of {n} curriculum courses. Each elective and pool slot counts as one course.',
  'Tamamlanmamış dersler': 'Courses not yet completed',
  'Henüz alınmamış: {n} AKTS': 'Not taken yet: {n} ECTS',
  'Müfredatındaki bütün dersler tamam!': 'Every course in your curriculum is done!',
  'Döneme git': 'Go to semester',
  Alıyorsun: 'In progress',
  'Tekrar alınmalı': 'Must retake',
  Alınmadı: 'Not taken',
  Zorunlu: 'Compulsory',
  Seçmeli: 'Elective',
  Havuz: 'Pool',

  // --- Hedef GNO ---
  'Mezuniyet sınırı': 'Graduation minimum',
  Onur: 'Honors',
  'Yüksek onur': 'High honors',
  "Ulaşmak istediğin GNO'yu yaz; bu dönem ve mezuniyete kadar hangi ortalamayı tutturman gerektiğini gör.":
    'Enter the CGPA you want to reach and see the average you need this semester and until graduation.',
  Hedef: 'Target',
  'Şu anki GNO:': 'Current CGPA:',
  'Hazır hedefler': 'Preset targets',
  '0 ile 4 arasında bir sayı yaz (ör. {example}).': 'Enter a number between 0 and 4 (e.g. {example}).',
  'Hesap yaklaşıktır: tekrar alınan derslerde yeni not eskisinin yerine geçer, S/W gibi notlar ortalamaya girmez.':
    'This is an estimate: for retaken courses the new grade replaces the old one, and grades like S/W do not count toward the average.',
  'Bu dönem': 'This semester',
  'Bu dönem aldığın derslerin': 'Your courses this semester',
  'Mezuniyete kadar': 'Until graduation',
  'Kalan bütün derslerin': 'All your remaining courses',
  '{scope} ortalaması en az {average} olmalı; yani derslerin ortalama {letter} ya da üstü.':
    '{scope} must average at least {average}, i.e. {letter} or better on average.',
  'Hedef güvende': 'Target secured',
  "Hangi notu alırsan al GNO'n hedefin altına düşmez.":
    'Whatever grades you get, your CGPA will not drop below the target.',
  Yetmiyor: 'Out of reach',
  'Hepsinden AA alsan bile GNO en fazla {best} olur.':
    'Even with AA in every course, your CGPA would be at most {best}.',
  'Bu dönem "Alıyorum" olarak işaretlenmiş ders yok.': 'No courses are marked "In progress" this semester.',
  "Dönemlerim'den seç": 'Choose them in My Semesters',
  'Mezuniyet için gereken AKTS tamam': 'You have all the ECTS needed to graduate',

  // --- Dönemler ve dersler ---
  'Her ders için "Aldım", "Alıyorum" ya da "Almadım" seç, aldığın derslerin notunu gir.':
    'Mark each course "Taken", "In progress" or "Not taken", and enter grades for the courses you took.',
  Aldım: 'Taken',
  Alıyorum: 'In progress',
  Almadım: 'Not taken',
  '{code} bu dönemden silinsin mi?': 'Remove {code} from this semester?',
  'Ek dönem ekle ({n}. dönem)': 'Add an extra semester (semester {n})',
  '{n}. yıl Güz': 'Year {n} Fall',
  '{n}. yıl Bahar': 'Year {n} Spring',
  '{taken}/{total} ders alındı': '{taken}/{total} courses taken',
  'Dönem not ortalaması': 'Semester GPA',
  'Bu dönemde ders yok.': 'No courses in this semester.',
  '{n}. döneme ders ekle': 'Add a course to semester {n}',
  '{n}. dönem için müfredatta ara': 'Search the curriculum for semester {n}',
  'Müfredatta ara (kod ya da ad)': 'Search the curriculum (code or name)',
  'ya da elle yaz:': 'or type it in:',
  'Kod (SE 115)': 'Code (SE 115)',
  'Ders kodu': 'Course code',
  'Ders adı': 'Course name',
  'Ders ara (kod ya da ad)': 'Search courses (code or name)',
  '{code} durumu': '{code} status',
  '{code} notu': '{code} grade',
  'Tekrar al': 'Retake',
  '{code} hangi dönemde tekrar alınacak': 'Semester to retake {code} in',
  '{code} sil': 'Delete {code}',
  '{n}. dönemde alındı': 'Taken in semester {n}',
  '{n}. dönemde alınıyor': 'In progress in semester {n}',
  '{n}. dönemde tekrar alındı': 'Retaken in semester {n}',
  '{n}. dönemde tekrar alınıyor': 'Being retaken in semester {n}',
  'Ders seç': 'Choose course',
  'Seçimi kaldır': 'Clear choice',
  '{label} için elle ders yaz': 'Type a course for {label}',
  '{label} yerine alınan dersin kodu': 'Code of the course taken for {label}',
  '{label} yerine alınan dersin adı': 'Name of the course taken for {label}',
  "{label} yerine alınan dersin AKTS'si": 'ECTS of the course taken for {label}',
  '{label} için ders seç': 'Choose a course for {label}',
  '{pool} içinde ara': 'Search {pool}',
  'Alınan dersi ara': 'Search for the course you took',
  'Listede yok, elle yaz': 'Not listed? Type it in',
  'Ortalamaya girer': 'Counts toward GPA',
  'Ortalamaya girmez': 'Does not count toward GPA',

  // --- Simülasyon ---
  "Alacağın ya da tekrar alacağın derslerden beklediğin notları gir, GNO'nun ne olacağını gör.":
    'Enter the grades you expect in courses you will take or retake, and see what your CGPA would be.',
  'Alacağın ya da tekrar alacağın dersleri ve beklediğin notu gir. Daha önce aldığın bir dersi girersen eski notun yerine geçer. Hiçbir şey kaydedilmez.':
    'Enter the courses you will take or retake and the grade you expect. If you enter a course you already took, it replaces the old grade. Nothing is saved.',
  'Şu an aldığım {n} dersi ekle': 'Add the {n} {n|course|courses} I am taking now',
  'Kod (MATH 153)': 'Code (MATH 153)',
  '{n}. ders kodu': 'Course {n} code',
  '{n}. ders AKTS': 'Course {n} ECTS',
  '{n}. ders notu': 'Course {n} grade',
  Satır: 'Row',
  Hesapla: 'Calculate',
  Hesaplanamadı: 'Could not calculate',
  'GNO şu olur:': 'Your CGPA would be:',
  'şu an {gpa}': 'currently {gpa}',

  // --- Ayarlar ---
  'Bölümün, müfredatın ve planla ilgili tercihlerin.': 'Your department, curriculum and plan preferences.',
  'Bölüm ve müfredat': 'Department and curriculum',
  'Şu an:': 'Current:',
  'Başlangıç yılı': 'Start year',
  '1. dönemine (hazırlık hariç) hangi akademik yılda başladın? Dönemlerin yanında "2023-24 Güz" gibi yazar ve tahmini mezuniyet yıl olarak gösterilir.':
    'In which academic year did you start your first semester (excluding prep)? Semesters are then labelled like "Fall 2023-24" and your estimated graduation is shown as a year.',
  Bölüm: 'Department',
  'Müfredat yılı': 'Curriculum year',
  'Planımı oluştur': 'Create my plan',
  'Bölüm ya da müfredat değişirse plandaki tüm ders durumları ve notlar silinir. Devam edilsin mi?':
    'Changing the department or curriculum deletes all course statuses and grades in your plan. Continue?',
  'Bölümünü ve müfredat yılını seç; 8 dönemlik dersler otomatik gelsin. Sonra her ders için "Aldım", "Alıyorum" ya da "Almadım" seçip notlarını gir.':
    'Pick your department and curriculum year to load 8 semesters of courses. Then mark each course "Taken", "In progress" or "Not taken" and enter your grades.',
  '2025 ve sonrası': '2025 and later',
  '2025 öncesi (2020–2024)': 'Before 2025 (2020–2024)',

  // --- Transkript ---
  "OBS'den indirdiğin transkript PDF'inden dersler ve notlar plana otomatik işlenir.":
    'Courses and grades from the transcript PDF you downloaded from OBS are added to your plan automatically.',
  'Transkriptten notları al': 'Get grades from your transcript',
  "OBS'den indirdiğin transkript PDF'ini yükle; dersler ve notlar önce önizlenir, onaylarsan plana işlenir.":
    'Upload the transcript PDF you downloaded from OBS; courses and grades are previewed first and added to your plan only if you confirm.',
  'Transkriptin cihazından çıkmaz.': 'Your transcript never leaves your device.',
  'PDF tarayıcında okunur; sunucuya yalnızca ders kodu, adı, AKTS, dönem ve not gider. Dosya hiçbir yerde saklanmaz.':
    'The PDF is read in your browser; only course code, name, ECTS, semester and grade are sent to the server. The file is not stored anywhere.',
  '{n} ders plana işlendi.': '{n} {n|course was|courses were} added to your plan.',
  'Okunuyor…': 'Reading…',
  'PDF seç': 'Choose PDF',
  'ya da dosyayı buraya sürükle': 'or drag the file here',
  'Lütfen PDF dosyası seç.': 'Please choose a PDF file.',
  "Bu dosya okunamadı. OBS'den indirdiğin transkript PDF'ini seç.":
    'This file could not be read. Choose the transcript PDF you downloaded from OBS.',
  "Bu PDF'te ders bulunamadı. İEÜ OBS transkriptini yüklediğinden emin ol.":
    'No courses were found in this PDF. Make sure you uploaded your IUE OBS transcript.',
  'GNO tutuyor: transkript ve uygulama {gpa}': 'CGPA matches: transcript and app both {gpa}',
  "GNO farklı: transkriptte {transcript}, uygulamanın hesabı {app}. Önizlemede derslerin yerini ve notlarını kontrol et; planda transkriptte olmayan notlu dersler de GNO'yu etkiler.":
    'CGPA differs: {transcript} on the transcript, {app} calculated by the app. Check course placements and grades in the preview; graded courses in your plan that are not on the transcript also affect the CGPA.',
  'Transkriptteki program ("{program}") seçili bölümünle ("{department}") aynı değil. Doğru bölümü seçtiğinden emin ol.':
    'The program on the transcript ("{program}") does not match your selected department ("{department}"). Make sure you picked the right department.',
  '{n} dersin mevcut notu ya da durumu değişecek (aşağıda sarıyla işaretli).':
    'The current grade or status of {n} {n|course|courses} will change (highlighted in yellow below).',
  'Bazı satırlar plana işlenmeyecek:': 'Some rows will not be added to your plan:',
  'Transkript önizlemesi': 'Transcript preview',
  'Plana işle ({n} ders)': 'Add to plan ({n} {n|course|courses})',
  'İşleniyor…': 'Saving…',
  'müfredatta {n}. dönem': 'semester {n} in curriculum',
  'Zorunlu ders': 'Compulsory course',
  'Zorunlu: {code} yerine': 'Compulsory: in place of {code}',
  '2. yabancı dil': '2nd foreign language',
  'Tekrar (ekstra satır)': 'Retake (extra row)',
  'Ekstra ders': 'Extra course',
  '"{code}" satırı okunamadı': 'row "{code}" could not be read',
  '{code} dersinin notu tanınmadı ("{grade}")': 'grade of {code} not recognized ("{grade}")',
  'Transkript {n} dönemden uzun; plan en fazla {n} dönem tutabilir.':
    'The transcript is longer than {n} semesters; a plan can hold at most {n} semesters.',

  // --- Sunucu mesajları (sabit olanlar; değişkenliler i18n.ts'te kalıpla çevrilir) ---
  'AKTS en az 1 olmalı': 'ECTS must be at least 1',
  'AKTS en fazla 30 olabilir': 'ECTS can be at most 30',
  'AKTS zorunludur': 'ECTS is required',
  'Bu sayfaya erişimin yok': "You don't have access to this page",
  'Bölüm seçilmeli': 'Choose a department',
  'Ders adı boş olamaz': 'Course name cannot be empty',
  'Ders adı en fazla 150 karakter olabilir': 'Course name can be at most 150 characters',
  'Ders kodu boş olamaz': 'Course code cannot be empty',
  'Ders kodu en fazla 20 karakter olabilir': 'Course code can be at most 20 characters',
  'Ders listesi zorunludur': 'Course list is required',
  'Durum zorunludur': 'Status is required',
  'Dönem en az 1 olmalı': 'Semester must be at least 1',
  'Dönem en az 2 olmalı': 'Semester must be at least 2',
  'Dönem zorunludur': 'Semester is required',
  'E-posta boş olamaz': 'Email cannot be empty',
  'E-posta veya şifre hatalı': 'Incorrect email or password',
  'E-posta çok uzun': 'Email is too long',
  'En az bir ders girilmeli': 'Enter at least one course',
  'Geçerli bir e-posta girin': 'Enter a valid email address',
  'Giriş yapmanız gerekiyor': 'You need to sign in',
  'Henüz bölüm ve müfredat seçilmedi': 'No department and curriculum selected yet',
  'Kod 6 haneli olmalı': 'The code must have 6 digits',
  'Kod boş olamaz': 'Code cannot be empty',
  'Mesaj bulunamadı': 'Message not found',
  'Mevcut şifre boş olamaz': 'Current password cannot be empty',
  'Mevcut şifre hatalı': 'Current password is incorrect',
  'Müfredat dersleri silinemez; "Almadım" olarak işaretleyebilirsiniz':
    'Curriculum courses cannot be deleted; you can mark them "Not taken"',
  'Müfredat dosyaları okunamadı': 'Could not read the curriculum files',
  'Müfredat yılı seçilmeli': 'Choose a curriculum year',
  'Not zorunludur': 'Grade is required',
  'Oturum geçersiz, lütfen tekrar giriş yapın': 'Your session is invalid, please sign in again',
  'Tekrar, dersin alındığı dönemden sonraki bir döneme eklenmeli':
    'A retake must be added to a semester after the one the course was taken in',
  'Transkriptte 1 ile 150 arasında ders olmalı': 'A transcript must contain between 1 and 150 courses',
  'Tür seçin': 'Choose a type',
  'Yalnızca FF, FD, NA, W, DD ya da DC notlu dersler tekrar alınabilir':
    'Only courses graded FF, FD, NA, W, DD or DC can be retaken',
  "Zorunlu müfredat dersinin kodu, adı ve AKTS'si değiştirilemez":
    'The code, name and ECTS of a compulsory curriculum course cannot be changed',
  'Şifre 8 ile 72 karakter arasında olmalı': 'Password must be between 8 and 72 characters',
  'Şifre boş olamaz': 'Password cannot be empty',
  'Şifre en az bir harf ve bir rakam içermeli': 'Password must contain at least one letter and one digit',
  'Şifre en fazla 72 karakter olabilir': 'Password can be at most 72 characters',
  'E-posta adresin henüz doğrulanmadı. E-postana gelen kodu gir.':
    "Your email address isn't verified yet. Enter the code we emailed you.",
  'Kod hatalı ya da süresi dolmuş. Tekrar dene ya da yeni kod iste.':
    'The code is wrong or has expired. Try again or request a new code.',
  'Doğrulama kodunu e-postana gönderdik. Kod 10 dakika geçerli.':
    'We emailed you a verification code. It is valid for 10 minutes.',
  'Hesabın doğrulanmayı bekliyorsa e-postana yeni bir kod gönderdik.':
    'If your account is awaiting verification, we sent a new code to your email.',
  'Bu e-posta kayıtlıysa şifre sıfırlama kodu gönderildi. Gelen kutunu (ve gereksiz klasörünü) kontrol et.':
    'If this email is registered, a password reset code has been sent. Check your inbox (and spam folder).',
  'Teşekkürler! Mesajın bize ulaştı.': 'Thank you! We received your message.',
  'Gönderilen veri geçersiz': 'The submitted data is invalid',
  'Şifre geçersiz': 'Invalid password',

  // --- Genel Bakış: sağ sütun ---
  'Bu dönem aldıkların': 'Your courses this semester',
  'Bu dönem aldığın ders yok. Dönemlerim sayfasında dersleri "Alıyorum" olarak işaretle.':
    'You are not taking any courses this semester. Mark courses as "Taking" on the Semesters page.',
  'Hedef notlarını seç; kayıtlı notların değişmez.': 'Pick your target grades; your saved grades stay the same.',
  '{code} hedef notu': '{code} target grade',
  'Dönem sonu tahmini': 'End-of-semester estimate',
  '{diff} şimdiye göre': '{diff} vs now',
  'Dönem sonu tahmini GNO': 'Projected end-of-semester CGPA',
  'Bu dönem aldığın ders yok': 'No courses this semester',
  'Tekrar alman gereken düşük notlu ders yok.': 'You have no low-graded courses to retake.',
  "Hedefine ulaşmak için bu dönem en az {average} ortalama gerekiyor; en çok AKTS'li derslerine odaklan.":
    'To reach your target you need an average of at least {average} this semester; focus on your highest-ECTS courses.',
  "GNO'nu en çok en yüksek AKTS'li derslerin etkiler; önce onlara odaklan.":
    'Your highest-ECTS courses affect your CGPA the most; focus on them first.',
  "En çok AKTS'li dersler": 'Highest-ECTS courses',
  'bir harf: {gpa} GNO': 'one letter: {gpa} CGPA',
  Mezuniyet: 'Graduation',
  "Ulaşmak istediğin GNO'yu yaz; bu dönem hangi ortalamayı yapman gerektiğini gör.":
    'Enter the CGPA you want to reach and see the average you need this semester.',
  'Bu dönem aldığın ders yok; mezuniyete kadar gereken ortalamayı Hedef GNO sayfasında gör.':
    'You are not taking any courses this semester; see the average you need until graduation on the Target CGPA page.',
  'Bu dönem en az {average} ortalama yapman gerekiyor. Şu anki seçimlerinle {dno} çıkıyor.':
    'You need an average of at least {average} this semester. Your current picks give {dno}.',
  'Seçimlerin hedefe ne kadar yakın': 'How close your picks are to the target',
  '{n} AKTS tamam': '{n} ECTS done',
  '{n} AKTS kaldı': '{n} ECTS left',
  'Tahmini: {term}': 'Estimated: {term}',
  // --- Bölüm seçildikten sonra ---
  'Notlarını nasıl girmek istersin?': 'How would you like to enter your grades?',
  'Notlarımı elle gireceğim': "I'll enter my grades myself",
  'Dönemler sayfasında her ders için durumunu ve notunu seç.':
    'Pick the status and grade of each course on the Semesters page.',
  "OBS'den indirdiğin transkript PDF'inden notların otomatik gelsin.":
    'Fill in your grades automatically from the transcript PDF you downloaded from OBS.',
  // --- Transkripti kaldır / planı sıfırla ---
  'Transkripti kaldır': 'Remove transcript',
  'Planı sıfırla': 'Reset plan',
  'Transkripti geri al': 'Undo the transcript',
  'Notları temizle': 'Clear grades',
  'Plana işlenmiş transkript yok.': 'No transcript has been imported into the plan.',
  'Transkriptten gelen dersler ve notlar plandan kaldırılsın mı? Elle girdiğin notlar kalır. Bu işlem geri alınamaz.':
    'Remove the courses and grades that came from the transcript? Grades you entered yourself stay. This cannot be undone.',
  'Plandaki tüm notlar ve eklediğin dersler silinip plan müfredatın boş haline döndürülsün mü? Bu işlem geri alınamaz.':
    'Delete all grades and added courses and return the plan to the empty curriculum? This cannot be undone.',
  'Transkripti kaldırınca ondan gelen notlar silinir; elle girdiğin notlar kalır. Planı sıfırlamak her şeyi siler.':
    'Removing the transcript deletes the grades it brought in; grades you entered yourself stay. Resetting the plan deletes everything.',
  'Mezuniyet: {percent} tamamlandı, {taking} AKTS alınıyor, {left} AKTS kaldı':
    'Graduation: {percent} done, {taking} ECTS in progress, {left} ECTS left',
};
