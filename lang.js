/* High Quality: Arabic / English switch.
   The site is written in Arabic. In English mode every Arabic phrase on the page
   (text, placeholders, server messages, confirm dialogs) is swapped for its English
   version from the dictionary below, and the layout flips to left-to-right.
   Anything not in the dictionary (player names, notes) stays as typed. */
(function () {
  const EN = {
    // ---- server messages ----
    'طلبك لسه مستني موافقة مدير الأكاديمية ⏳': 'Your request is still waiting for the academy manager\'s approval ⏳',
    'طلب الحساب ده اترفض. كلم إدارة الأكاديمية': 'This account request was declined. Please contact the academy.',
    'الحساب موقوف، كلم إدارة الأكاديمية': 'This account is suspended. Please contact the academy.',
    'الـ ID أو كلمة السر غلط': 'Wrong ID or password',
    'اكتب الـ ID وكلمة السر': 'Enter your ID and password',
    'اللعيب مش موجود': 'Player not found',
    'الباقة دي مش موجودة': 'This package does not exist',
    'الكود ده مش مسجل لأي لعيب:': 'This code does not belong to any player:',
    'اكتب اسمك واسم المستخدم': 'Enter your name and a username',
    'اسم المستخدم بالإنجليزي أو أرقام بس، من غير مسافات': 'Username must be English letters or numbers, no spaces',
    'اسم المستخدم ماينفعش يبدأ بـ': 'Username can\'t start with',
    'كلمة السر 6 حروف على الأقل': 'Password must be at least 6 characters',
    'اسم المستخدم ده موجود، اختار اسم تاني': 'This username is taken, choose another one',
    'اسم المستخدم ده موجود': 'This username is taken',
    'الطلب ده مش موجود': 'This request no longer exists',
    'كلمة السر الحالية غلط': 'Current password is wrong',
    'كلمة السر الجديدة 6 حروف على الأقل': 'New password must be at least 6 characters',
    'الموافقة على الكباتن لصاحب الأكاديمية بس': 'Only the academy owner can approve coaches',
    'صيغة الصورة مش مدعومة': 'Image format not supported',
    'الصورة كبيرة، جرب صورة تانية': 'Image too large, try another one',
    'سجل دخول تاني': 'please log in again',
    'مش مسموح لك بالصفحة دي': 'You are not allowed to open this page',
    'طلب غير معروف': 'Unknown request',
    'حساب المدير موجود بالفعل': 'The manager account already exists',
    'اكتب اسم مستخدم وكلمة سر 6 حروف على الأقل': 'Enter a username and a password of at least 6 characters',
    'اسم اللعيب مطلوب': 'Player name is required',
    'كلمة السر لازم تبقى 4 حروف على الأقل': 'Password must be at least 4 characters',
    'اكتب رقم موبايل صحيح (11 رقم)': 'Enter a valid mobile number (11 digits)',

    // ---- positions / branches / packages ----
    'ضارب (Outside)': 'Outside hitter', 'معد (Setter)': 'Setter', 'بلوكر (Middle)': 'Middle blocker',
    'ضارب مقابل (Opposite)': 'Opposite', 'ليبرو (Libero)': 'Libero',
    'ضارب مقابل': 'Opposite', 'ضارب': 'Outside hitter', 'معد': 'Setter', 'بلوكر': 'Middle blocker', 'ليبرو': 'Libero',
    'لسه بيتحدد': 'Not decided yet', 'المركز مش متحدد': 'Position not set',
    'مصر الجديدة': 'Heliopolis', 'المنيل': 'El Manial', 'مدينة نصر': 'Nasr City', 'كل الفروع': 'All branches',
    '4 تمرينات': '4 sessions', '8 تمرينات': '8 sessions',

    // ---- long sentences ----
    'املا بياناتك، والطلب هيروح لصاحب الأكاديمية. أول ما يوافق تقدر تدخل بنفس اسم المستخدم وكلمة السر.': 'Fill in your details and the request goes to the academy owner. Once approved, log in with the same username and password.',
    'طلبك وصل لصاحب الأكاديمية. أول ما يوافق، ادخل بنفس اسم المستخدم وكلمة السر اللي كتبتهم.': 'Your request reached the academy owner. Once approved, log in with the username and password you chose.',
    'الحساب ده هو اللي هيضيف اللعيبة ويسجل الحضور. احفظ البيانات كويس.': 'This account adds players and records attendance. Keep these details safe.',
    'يوم ماجاش التمرين. نتمنى يكون بخير ونشوفه في التمرينة الجاية': 'days without coming to training. We hope all is well and to see them at the next session',
    'مكتبة الكاميرا مش متاحة، استخدم كاميرا الموبايل أو اكتب الـ': 'Camera library unavailable, use the phone camera or type the',
    'ابعت اللينك ده لأي لعيب جديد. أول ما يملاه هيظهر عندك في': 'Send this link to any new player. As soon as they fill it in they appear under',
    '، هيفتح الموقع ويسجل الحضور لوحده طالما إنت مسجل دخول.': ', it opens the site and records attendance automatically while you are logged in.',
    'لعيب جديد لسه ماوصلتلهمش بياناتهم. افتح كل واحد ودوس': 'new players haven\'t received their login yet. Open each one and press',
    'قرّب الموبايل من الكود وخلي الصورة واضحة وجرب تاني': 'Move the phone closer to the code, keep it sharp and try again',
    'ممكن كمان تفتح كاميرا الموبايل العادية وتصوّر الـ': 'You can also open the normal phone camera and scan the ',
    'هتتعمل كلمة سر جديدة للعيب، والقديمة هتبطل. تكمل؟': 'A new password will be created and the old one will stop working. Continue?',
    'ابعت البيانات دي للعيب. كلمة السر مش هتظهر تاني.': 'Send these details to the player. The password won\'t be shown again.',
    'مفيش اتصال بالسيرفر، اتأكد من النت وجرب تاني': 'No connection to the server, check the internet and try again',
    'مفيش رصيد تمرينات. اختار الباقة اللي دفعها:': 'No sessions left. Choose the package they paid for:',
    'الكاميرا المباشرة مش شغالة هنا، استخدم زرار': 'Live camera doesn\'t work here, use the button',
    'تمرينة من غير دفع (هتتخصم من الباقة الأول)': 'unpaid sessions (deducted from the package first)',
    'سجّل دخول المدرب علشان يتسجل حضور اللعيب': 'Coach login needed to record the player\'s attendance',
    'يقدر يدخل دلوقتي ويتحكم في كل الفروع.': 'They can log in now and manage all branches.',
    'مكتبة قراءة الكود مش متاحة، اكتب الـ': 'QR reader unavailable, type the',
    'كلمة السر (سيبها فاضية تتعمل لوحدها)': 'Password (leave empty to generate one)',
    'لعيب جديد، لسه ماوصلتلوش بياناته.': 'New player, hasn\'t received login details yet.',
    'اعرض الكود ده للكوتش أول ما توصل': 'Show this code to the coach when you arrive',
    'للكرة الطائرة. حبينا نطمن على': 'Volleyball. We wanted to check on',
    'كلمة السر (6 حروف على الأقل)': 'Password (at least 6 characters)',
    'السلام عليكم، معاكم أكاديمية': 'Hello, this is',
    'انتهت الجلسة، سجل دخول تاني': 'Session expired, please log in again',
    'اسم المستخدم (بالإنجليزي)': 'Username (English letters)',
    'أول مرة؟ اعمل حساب المدير': 'First time? Create the manager account',
    'تاريخ الانضمام للأكاديمية': 'Date joined the academy',
    'اتنسخت، ابعتها على واتساب': 'Copied, send it on WhatsApp',
    'ادخل من هنا باسم المستخدم': 'Log in here with the username',
    'كل البيانات محفوظة في ملف': 'All data is saved in your file',
    'وكلمة السر اللي اخترتها:': 'and the password you chose:',
    'الفورم لسه ماتعملش. شغّل': 'The form isn\'t created yet. Run',
    'لعيب جديد؟ سجّل بياناتك': 'New player? Register here',
    'أكاديمية الكرة الطائرة': 'Volleyball Academy',
    'متسجل النهارده قبل كده': 'Already checked in today',
    'دي آخر تمرينة في رصيده': 'This was the last session in their balance',
    'المرة الجاية لازم يدفع': 'they must pay next time',
    'مفيش حد غايب الفترة دي': 'Nobody has been absent in this period',
    'تغيير كلمة السر بتاعتي': 'Change my password',
    'كابتن جديد؟ اطلب حساب': 'New coach? Request an account',
    'لسه ماحضرش ولا تمرينة': 'Hasn\'t attended any session yet',
    'أهلاً بيك في أكاديمية': 'Welcome to',
    'ده حسابك في أكاديمية': 'This is your account at',
    'سجّل بياناتك من هنا:': 'Register here:',
    'لسه مفيش لعيبة. دوس': 'No players yet. Press',
    'مش قادر أقرا الصورة': 'Can\'t read the image',
    'تقدر تفتحه أو تنزله': 'You can open it or download it as',
    'رجوع لتسجيل الدخول': 'Back to login',
    'مش قادر أقرا الكود': 'Can\'t read the code',
    'ابحث بالاسم أو الـ': 'Search by name or',
    'فورم تسجيل اللعيبة': 'Player registration form',
    'حضور اللعيبة بالـ': 'Player attendance by',
    'تمرينة من غير دفع': 'unpaid sessions',
    'مفيش طلبات جديدة.': 'No new requests.',
    'إضافة مدرب / مدير': 'Add coach / manager',
    'كلمة السر الحالية': 'Current password',
    'كلمة السر الجديدة': 'New password',
    'مثال: كابتن أحمد': 'e.g. Coach Ahmed',
    'آخر حضور قبل كده': 'Previous attendance',
    'تمرينات الشهر ده': 'Sessions this month',
    'إجمالي التمرينات': 'Total sessions',
    'تليفون ولي الأمر': 'Parent\'s phone',
    'أو اسم المستخدم': 'or username',
    'انضم للأكاديمية': 'Joined',
    'طلب حساب كابتن': 'Coach account request',
    'اتسجلوا دلوقتي': 'Registered now',
    'لسه محدش اتسجل': 'Nobody checked in yet',
    'للكرة الطائرة:': 'Volleyball:',
    'افتح ملفه والـ': 'Open their profile and the',
    'الرصيد الحالي:': 'Current balance:',
    'ترفض الطلب ده؟': 'Decline this request?',
    'جاري التحميل…': 'Loading…',
    'كاميرا مباشرة': 'Live camera',
    'متسجل قبل كده': 'Checked in before',
    'أول تمرينة له': 'First session',
    'تاريخ الميلاد': 'Date of birth',
    'اقفل الكاميرا': 'Close camera',
    'كلمة سر جديدة': 'New password',
    'تواريخ الحضور': 'Attendance dates',
    'لسه مفيش حضور': 'No attendance yet',
    'الاسم بالكامل': 'Full name',
    'تليفون اللعيب': 'Player\'s phone',
    'حفظ التعديلات': 'Save changes',
    'ابعتها واتساب': 'Send on WhatsApp',
    'انسخ الرسالة:': 'Copy the message:',
    'اللي ماجوش من': 'Absent for',
    'ابعتله واتساب': 'Send on WhatsApp',
    'طلبات الكباتن': 'Coach requests',
    'للكرة الطائرة': 'Volleyball',
    'تسجيل الدخول': 'Log in',
    'معندكش حساب؟': 'Don\'t have an account?',
    'رقم الموبايل': 'Mobile number',
    'إنشاء الحساب': 'Create account',
    'تسجيل الحضور': 'Check-in',
    'الحساب موقوف': 'Account suspended',
    'الملف الكامل': 'Full profile',
    'إيقاف الحساب': 'Suspend account',
    'تفعيل الحساب': 'Activate account',
    'تعديل بيانات': 'Edit details of',
    'إضافة اللعيب': 'Add player',
    'اتضاف اللعيب': 'Player added',
    'انسخ الرسالة': 'Copy message',
    'تنبيه الغياب': 'Absence alert',
    'ابعته واتساب': 'Send on WhatsApp',
    'الطلب اتبعت': 'Request sent',
    'أو اكتب الـ': 'Or type the',
    'بقرا الكود…': 'Reading the code…',
    'اتسجل حضوره': 'Checked in',
    'اطبع الكارت': 'Print card',
    'صورة اللعيب': 'Player photo',
    'اختار الفرع': 'Choose branch',
    'رقم اللعيب:': 'Player number:',
    'شحن باقة لـ': 'Add package for',
    'ج) — الرصيد': 'EGP) — balance',
    'أهلاً كابتن': 'Hello Coach',
    'اتوافق عليه': 'Approved',
    'افتح الفورم': 'Open form',
    'ابعت الطلب': 'Send request',
    'صوّر الكود': 'Scan the code',
    'جاري تسجيل': 'Recording',
    'وقت الحضور': 'Check-in time',
    'ابعتله الـ': 'Send them the',
    'وكلمة السر': 'and password',
    'مفيش نتايج': 'No results',
    'رقم القميص': 'Jersey number',
    'الطول (سم)': 'Height (cm)',
    'كلمة السر:': 'Password:',
    'في أي وقت.': 'any time.',
    'مفيش رصيد': 'No balance',
    'كلمة السر': 'Password',
    'الإعدادات': 'Settings',
    'ولي الأمر': 'Parent',
    'في الرصيد': 'left in balance',
    'لعيب جديد': 'New player',
    'أو المركز': 'or position',
    'المدفوعات': 'Payments',
    'مثال: تحت': 'e.g. Under',
    'تحت': 'Under',
    'بقى كابتن': 'is now a coach',
    'النهارده': 'Today',
    'مش متسجل': 'not checked in',
    'حضور يوم': 'Attendance on',
    'الكل حضر': 'Everyone attended',
    'الشهر ده': 'This month',
    'آخر حضور': 'Last attendance',
    'المجموعة': 'Group',
    'شحن باقة': 'Add package',
    'حسابك في': 'Your account at',
    'حصل خطأ': 'Something went wrong',
    'الإتنين': 'Mon', 'التلات': 'Tue', 'الأربع': 'Wed', 'الخميس': 'Thu', 'الجمعة': 'Fri', 'الأحد': 'Sun', 'السبت': 'Sat',
    'تمرينات': 'sessions',
    'المدرب:': 'Coach:',
    'اللعيبة': 'Players',
    'ملاحظات': 'Notes',
    'تليفونه': 'Phone',
    'الموقع:': 'Website:',
    'أو أكتر': 'or more',
    '، بقاله': ', it has been',
    'تمرينة': 'session',
    'الغياب': 'Absences',
    'مادفعش': 'Not paid',
    'اتحصّل': 'Collected',
    'المركز': 'Position',
    'واتساب': 'WhatsApp',
    'موافقة': 'Approve',
    'اتفعّل': 'is activated',
    'بعلامة': 'marked',
    'مرة من': 'once from',
    'اتغيرت': 'Changed',
    'لحظة…': 'One moment…',
    'مثال:': 'e.g.',
    'الاسم': 'Name',
    'أو 1)': 'or 1)',
    'الطول': 'Height',
    'فاضله': 'Has',
    'اتسجل': 'Recorded',
    'حضروا': 'Present',
    'غابوا': 'Absent',
    'دفعة)': 'payments)',
    'موقوف': 'Suspended',
    'الفرع': 'Branch',
    'بتاعك': 'of yours',
    'تعديل': 'Edit',
    'اتحفظ': 'Saved',
    'أهلاً': 'Hello',
    'اترفض': 'Declined',
    'إضافة': 'Add',
    'تغيير': 'Change',
    'اتضاف': 'Added',
    'خروج': 'Log out',
    'رصيد': 'Balance',
    'دخول': 'Log in',
    'اسمك': 'Your name',
    'سكان': 'Scan',
    'سجّل': 'Record',
    'دافع': 'Paid',
    'جديد': 'new',
    'عليه': 'Owes',
    'رجوع': 'Back',
    'أيام': 'days',
    'تمام': 'OK',
    'الكل': 'All',
    'إجمالي': 'Total',
    'الـ': 'the',
    'رقم': 'No.',
    'يوم': 'days',
    'رفض': 'Decline',
    'سم': 'cm',
    'ج)': 'EGP)',
    'ج': 'EGP'
  };

  const KEY = 'hq_lang';
  let lang = 'ar';
  try { lang = localStorage.getItem(KEY) === 'en' ? 'en' : 'ar'; } catch (e) {}
  window.HQ_LANG = lang;

  const AR = '؀-ۿ';
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const keys = Object.keys(EN).sort((a, b) => b.length - a.length);
  const RE = new RegExp('(?<![' + AR + '])(' + keys.map(esc).join('|') + ')(?![' + AR + '])', 'g');
  const tr = s => (s && /[؀-ۿ]/.test(s)) ? s.replace(RE, m => EN[m]) : s;
  window.hqT = tr;

  function walk(root) {
    if (root.nodeType === 3) { const v = tr(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; return; }
    if (root.nodeType !== 1 || root.tagName === 'SCRIPT' || root.tagName === 'STYLE') return;
    ['placeholder', 'title', 'aria-label', 'alt'].forEach(a => {
      const v = root.getAttribute && root.getAttribute(a);
      if (v) { const t = tr(v); if (t !== v) root.setAttribute(a, t); }
    });
    if ((root.tagName === 'INPUT' && (root.type === 'button' || root.type === 'submit'))) root.value = tr(root.value);
    for (let c = root.firstChild; c; c = c.nextSibling) walk(c);
  }

  window.setLang = function (l) {
    try { localStorage.setItem(KEY, l); } catch (e) {}
    location.reload();
  };

  // little switch button, injected next to "log out" and on the login screen
  function addSwitch() {
    if (document.getElementById('langBtn')) return;
    const b = document.createElement('button');
    b.id = 'langBtn'; b.type = 'button'; b.className = 'langbtn';
    b.textContent = lang === 'en' ? 'عربي' : 'English';
    b.setAttribute('data-notr', '1');
    b.onclick = () => window.setLang(lang === 'en' ? 'ar' : 'en');
    document.body.appendChild(b);
  }

  document.addEventListener('DOMContentLoaded', function () {
    addSwitch();
    if (lang !== 'en') return;
    document.documentElement.lang = 'en';
    document.documentElement.dir = 'ltr';
    document.title = 'High Quality — Volleyball Academy';
    walk(document.body);
    const btn = document.getElementById('langBtn'); if (btn) btn.textContent = 'عربي';
    new MutationObserver(list => {
      list.forEach(m => {
        if (m.type === 'characterData') walk(m.target);
        else if (m.type === 'attributes') walk(m.target);
        else m.addedNodes.forEach(n => { if (!(n.id === 'langBtn')) walk(n); });
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title'] });
    const c = window.confirm; window.confirm = m => c(tr(m));
    const a = window.alert; window.alert = m => a(tr(m));
  });
})();
