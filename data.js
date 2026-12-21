/* =====================================================
   WEKA URL NA PUBLISHABLE KEY YAKO YA SUPABASE HAPA CHINI
   ===================================================== */
const SUPABASE_URL = "https://anormvvtutqaeinanopn.supabase.co";
const SUPABASE_KEY = "sb_publishable_wsLUE0yGapOLy-N-Hwfgww_hCgTDNsg";

const db = (window.supabase && SUPABASE_URL.startsWith("http") && !SUPABASE_KEY.includes("WEKA_"))
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
let dbState = db ? "connecting" : "local";

const K = { lang:"sms_l4", set:"sms_s4", pho:"sms_p4", stf:"sms_f4", std:"sms_d4", msg:"sms_m4", tod:"sms_t4" };
const load = (k, d) => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

let schoolSettings = load(K.set, { name:"Shule ya Sekondari Mfano", sub:"Mfumo wa Kidijitali wa Usimamizi wa Shule", phone:"+255 700 000 000", email:"info@shulemfano.ac.tz", address:"S.L.P 1234, Dar es Salaam", headId:"mkuu@shule.ac.tz", headPass:"admin123" });
let savedPhotos = load(K.pho, { mkuu:null, staff:null });
let staffList = load(K.stf, [
  { id:"STF-01", name:"Mwl. Rehema Kassim", role:"Class Teacher Form I (A)", pass:"staff123" },
  { id:"STF-02", name:"Mwl. Emanuel Kileo", role:"Class Teacher Form II (A)", pass:"staff123" },
  { id:"STF-03", name:"Mwl. Beatrice Ndege", role:"Class Teacher Form III (A)", pass:"staff123" },
  { id:"STF-04", name:"Mwl. Daudi Nyerere", role:"Class Teacher Form IV (A)", pass:"staff123" }
]);
let studentList = load(K.std, [
  { id:1, name:"Amina Juma", form:"Form I", stream:"A", parentPhone:"0754100100", status:"Attended" },
  { id:2, name:"Baraka John", form:"Form I", stream:"A", parentPhone:"0754100101", status:"Attended" },
  { id:3, name:"Grace Emmanuel", form:"Form I", stream:"A", parentPhone:"0754100102", status:"Absent" },
  { id:4, name:"Neema Lucas", form:"Form I", stream:"B", parentPhone:"0754100103", status:"Ruhusa" },
  { id:5, name:"Daniel Paulo", form:"Form II", stream:"A", parentPhone:"0754200100", status:"Attended" },
  { id:6, name:"Ibrahim Musa", form:"Form II", stream:"B", parentPhone:"0754200102", status:"Ruhusa" },
  { id:7, name:"Kelvin Peter", form:"Form III", stream:"A", parentPhone:"0754300100", status:"Attended" },
  { id:8, name:"Zainab Ally", form:"Form III", stream:"B", parentPhone:"0754300102", status:"Attended" },
  { id:9, name:"Fatuma Hassan", form:"Form IV", stream:"A", parentPhone:"0754400100", status:"Attended" },
  { id:10, name:"Joseph Elias", form:"Form IV", stream:"B", parentPhone:"0754400101", status:"Attended" }
]);
let sentMessages = load(K.msg, [
  { targetType:"mzazi", to:"Wazazi Wote", title:"Kikao cha Wazazi", body:"Kikao kitafanyika Jumamosi saa 3:00 asubuhi.", time:"Mfano" },
  { targetType:"staff", to:"Walimu Wote", title:"Kikao cha Taaluma", body:"Wasilisheni alama kabla ya Ijumaa.", time:"Mfano" }
]);
let todReports = load(K.tod, [
  { id:1, date:"2026-12-17", teacher:"Mwl. Godfrey Mushi", cleanliness:"95%", discipline:"Nzuri", incidents:"Hakuna tukio baya.", notes:"Mfereji wa maabara unahitaji matengenezo.", approved:false },
  { id:2, date:"2026-12-16", teacher:"Mwl. Grace Mwamba", cleanliness:"90%", discipline:"Nzuri", incidents:"Mwanafunzi 1 alipelekwa zahanati.", notes:"Usafi ulikamilika.", approved:true }
]);

const subjectsData = {
  mock: [{s:"Mathematics",a:"64%",g:"C"},{s:"English",a:"73%",g:"B"},{s:"Kiswahili",a:"79%",g:"B+"},{s:"Biology",a:"68%",g:"C+"},{s:"Chemistry",a:"61%",g:"C"},{s:"Physics",a:"58%",g:"C"}],
  joints: [{s:"Mathematics",a:"69%",g:"B"},{s:"English",a:"75%",g:"B+"},{s:"Kiswahili",a:"82%",g:"A"},{s:"Biology",a:"71%",g:"B"},{s:"Chemistry",a:"66%",g:"C+"},{s:"Physics",a:"63%",g:"C"}],
  terminal: [{s:"Mathematics",a:"70%",g:"B"},{s:"English",a:"76%",g:"B+"},{s:"Kiswahili",a:"81%",g:"A"},{s:"Biology",a:"73%",g:"B"},{s:"Chemistry",a:"68%",g:"C+"},{s:"Physics",a:"64%",g:"C"}]
};
const nectaData = {
  "Form Two": { "2025":{name:"FTNA",pass:"98.1%",d:[52,61,32,10,3]}, "2024":{name:"FTNA",pass:"96.6%",d:[45,56,33,10,5]}, "2023":{name:"FTNA",pass:"95.0%",d:[40,50,31,12,7]} },
  "Form Four": { "2025":{name:"CSEE",pass:"96.5%",d:[44,53,31,12,5]}, "2024":{name:"CSEE",pass:"94.9%",d:[38,49,32,12,7]}, "2023":{name:"CSEE",pass:"93.2%",d:[34,45,30,14,9]} }
};
const classTeachers = { "Form I-A":"Mwl. Rehema Kassim","Form I-B":"Mwl. Hassan Juma","Form II-A":"Mwl. Emanuel Kileo","Form II-B":"Mwl. Gloria Peter","Form III-A":"Mwl. Beatrice Ndege","Form III-B":"Mwl. Frank Mollel","Form IV-A":"Mwl. Daudi Nyerere","Form IV-B":"Mwl. Sophia Rashid" };

const T = {
  sw:{code:"SW",m1:"1. Chagua Lugha",m2:"2. Kuhusiana Nasi",m3:"3. Mawasiliano",m4:"4. Privacy Policy",fa:"Kuhusiana Nasi",fc:"Mawasiliano",fp:"Privacy Policy",wt:"Karibu Kwenye Mfumo wa Shule",ws:"Pata taarifa za shule kwa urahisi.",eb:"Ingia Kwenye Mfumo",bk:"← Rudi",pt:"Chagua Nafasi Yako",ps:"Bonyeza chaguo lako kuingia",r1:"1. Mkuu wa Shule",r2:"2. Staff Members",r3:"3. Mzazi",out:"← Toka",hint:"Bonyeza duara kuweka picha ya sura yako",tech:"Mfumo wa Usimamizi wa Shule • Cloud v2.2",pl:"Nenosiri (Password)",pp:"Weka nenosiri",sh:"Onyesha",hd:"Ficha",lb:"Ingia Sasa",err:"Namba au Nenosiri si sahihi!",db:"← Rudi Dashibodi",s1:"Wanafunzi",s2:"Staff",s3:"Mahudhurio",hdng:"Huduma Kuu za Mkuu wa Shule",u:"1. Ujumbe",ud:"Kwa Mzazi au Teacher",ta:"2. Taaluma",tad:"Ndani (Mock/Joints) & National",td:"3. T.O.D Report",tdd:"Ripoti ya Mwalimu wa Zamu",at:"4. Class Attendance",atd:"Form I-IV, Mwalimu & Tarehe",rg:"5. Usajili",rgd:"Ongeza wanafunzi & walimu",st:"6. Mipangilio & Fedha",std:"Jina la shule, mawasiliano & ada",som:"Taarifa Kutoka kwa Mkuu",pnt:"Matangazo & Ujumbe kwa Wazazi",roles:{mkuu:{b:"Mkuu wa Shule",c:"#0f2942",s:"Head of the School Portal",l:"Namba ya Kazi / Email"},staff:{b:"Staff Members",c:"#0d9488",s:"Staff Portal",l:"Staff ID"}}},
  en:{code:"EN",m1:"1. Select Language",m2:"2. About Us",m3:"3. Contact Us",m4:"4. Privacy Policy",fa:"About Us",fc:"Contact Us",fp:"Privacy Policy",wt:"Welcome to the School Portal",ws:"Access school records and updates easily.",eb:"Enter Portal",bk:"← Back",pt:"Choose Your Role",ps:"Tap your option to sign in",r1:"1. Head of School",r2:"2. Staff Members",r3:"3. Parent",out:"← Exit",hint:"Tap circle to upload photo",tech:"School Management Portal • Cloud v2.2",pl:"Password",pp:"Enter password",sh:"Show",hd:"Hide",lb:"Sign In",err:"Invalid ID or Password!",db:"← Dashboard",s1:"Students",s2:"Staff",s3:"Attendance",hdng:"Head of School Services",u:"1. Messages",ud:"To Parents or Teachers",ta:"2. Academics",tad:"Internal (Mock/Joints) & National",td:"3. T.O.D Report",tdd:"Teacher on Duty reports",at:"4. Class Attendance",atd:"Form I-IV, Teacher & Date",rg:"5. Registration",rgd:"Add students & staff",st:"6. Settings & Finance",std:"School info, password & fees",som:"Messages from Head",pnt:"Notices for Parents",roles:{mkuu:{b:"Head of School",c:"#0f2942",s:"Head of the School Portal",l:"Staff ID / Email"},staff:{b:"Staff Members",c:"#0d9488",s:"Staff Portal",l:"Staff ID"}}},
  fr:{code:"FR",m1:"1. Choisir la langue",m2:"2. À propos",m3:"3. Contact",m4:"4. Confidentialité",fa:"À propos",fc:"Contact",fp:"Confidentialité",wt:"Bienvenue sur le Portail",ws:"Accédez facilement aux informations scolaires.",eb:"Accéder au Portail",bk:"← Retour",pt:"Choisissez votre profil",ps:"Appuyez pour continuer",r1:"1. Directeur d'école",r2:"2. Staff Members",r3:"3. Parent",out:"← Quitter",hint:"Appuyez pour votre photo",tech:"Portail Scolaire • Cloud v2.2",pl:"Mot de passe",pp:"Mot de passe",sh:"Afficher",hd:"Masquer",lb:"Se connecter",err:"Identifiant ou mot de passe incorrect !",db:"← Tableau de bord",s1:"Élèves",s2:"Personnel",s3:"Présence",hdng:"Services du Directeur",u:"1. Messages",ud:"Parents ou Enseignants",ta:"2. Académique",tad:"Internes & National",td:"3. Rapport T.O.D",tdd:"Rapport journalier",at:"4. Présence",atd:"Form I-IV, Prof & Date",rg:"5. Inscriptions",rgd:"Élèves et staff",st:"6. Paramètres & Finances",std:"Infos école & frais",som:"Messages de la Direction",pnt:"Annonces pour les Parents",roles:{mkuu:{b:"Directeur",c:"#0f2942",s:"Head of the School Portal",l:"Matricule / E-mail"},staff:{b:"Staff Members",c:"#0d9488",s:"Staff Portal",l:"ID Enseignant"}}},
  ar:{code:"AR",m1:"1. اختر اللغة",m2:"2. من نحن",m3:"3. اتصل بنا",m4:"4. الخصوصية",fa:"من نحن",fc:"اتصل بنا",fp:"الخصوصية",wt:"مرحباً بكم في بوابة المدرسة",ws:"تابع بيانات المدرسة بسهولة.",eb:"الدخول إلى النظام",bk:"رجوع →",pt:"اختر صفتك",ps:"اضغط للدخول",r1:"1. مدير المدرسة",r2:"2. الموظفون",r3:"3. ولي الأمر",out:"← خروج",hint:"اضغط لإضافة صورتك",tech:"بوابة إدارة المدرسة • Cloud 2.2",pl:"كلمة المرور",pp:"أدخل كلمة المرور",sh:"إظهار",hd:"إخفاء",lb:"تسجيل الدخول",err:"بيانات الدخول غير صحيحة!",db:"← الرئيسية",s1:"الطلاب",s2:"الموظفون",s3:"الحضور",hdng:"خدمات مدير المدرسة",u:"1. الرسائل",ud:"للأهل أو المعلمين",ta:"2. الأكاديمية",tad:"الداخلية والوطنية",td:"3. تقرير T.O.D",tdd:"تقرير المناوب",at:"4. حضور الفصول",atd:"الفصول، المعلم والتاريخ",rg:"5. التسجيل",rgd:"طلاب ومعلمون",st:"6. الإعدادات والمالية",std:"بيانات المدرسة والرسوم",som:"رسائل المدير",pnt:"إعلانات لأولياء الأمور",roles:{mkuu:{b:"مدير المدرسة",c:"#0f2942",s:"Head of the School Portal",l:"الرقم الوظيفي"},staff:{b:"الموظفون",c:"#0d9488",s:"Staff Portal",l:"رقم المعلم"}}}
};