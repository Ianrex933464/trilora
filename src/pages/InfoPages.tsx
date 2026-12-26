import { useEffect, useState, type ReactNode } from 'react';
import { apiRequest, assetUrl, type ReleaseEntry, type ReleasesPayload } from '../api';
import { useStore } from '../store';
import type { Locale } from '../types';
import { Icon, type IconName } from '../components/Icons';
import { PixelPal } from '../components/ui';

type Bi = { en: string; ro: string };
const pick = (value: Bi, locale: Locale): string => value[locale];

function InfoHero({ title, kicker, subtitle, icon, variant = 'green' }: { title: string; kicker: ReactNode; subtitle: string; icon: IconName; variant?: 'green' | 'pink' | 'blue' }) {
  return (
    <div className="page-hero info-hero">
      <div className="page-hero-text">
        <div className="breadcrumb">{kicker}</div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="info-hero-side" aria-hidden="true">
        <span className="info-hero-icon"><Icon name={icon} size={30} /></span>
        <span className="page-hero-pal"><PixelPal variant={variant} /></span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// FAQ
// ---------------------------------------------------------------------------
interface FaqSection {
  id: string;
  icon: IconName;
  title: Bi;
  items: { q: Bi; a: Bi }[];
}

const FAQ: FaqSection[] = [
  {
    id: 'registration',
    icon: 'user',
    title: { en: 'Registration', ro: 'Înregistrare' },
    items: [
      {
        q: { en: 'How do I create a TRILORA account?', ro: 'Cum îmi creez un cont TRILORA?' },
        a: {
          en: 'Open the SIGN UP / LOG IN tab. Fill in a username (3–20 letters, numbers or underscores), a display name, a valid email address and a password of at least 6 characters. Press “Create account”. You are signed in at once and taken to the community homepage.',
          ro: 'Deschide tabul ÎNREGISTRARE / INTRARE. Completează un nume de utilizator (3–20 litere, cifre sau liniuțe), un nume afișat, o adresă de email validă și o parolă de cel puțin 6 caractere. Apasă „Creează cont”. Intri imediat în cont și ajungi pe prima pagină a comunității.',
        },
      },
      {
        q: { en: 'Why do I need to verify my email?', ro: 'De ce trebuie să îmi verific emailul?' },
        a: {
          en: 'Verification proves that the address belongs to you and lets you recover the account later. After registration the account shows “not verified”. Open the account page and press “Verify now” or “Send verification link”. This server has no mail provider connected, so it shows the verification token directly on the account page. With real email delivery enabled, the same token is sent by email.',
          ro: 'Verificarea dovedește că adresa îți aparține și te ajută să recuperezi contul mai târziu. După înregistrare contul apare „neverificat”. Deschide pagina contului și apasă „Verifică acum” sau „Trimite linkul de verificare”. Serverul nu are un furnizor de email conectat, așa că afișează tokenul direct pe pagina contului. Cu livrare reală de email, același token ajunge pe email.',
        },
      },
      {
        q: { en: 'Is the demo account a normal account?', ro: 'Contul demo este un cont normal?' },
        a: {
          en: 'The demo account (andrei / trilora2009) is a real account in the TRILORA database. It is also the first administrator so that you can try the admin tools. The server operator can disable demo login and remove demo accounts before a public launch.',
          ro: 'Contul demo (andrei / trilora2009) este un cont real în baza de date TRILORA. Este și primul administrator, ca să poți încerca uneltele de administrare. Operatorul serverului poate opri intrarea demo și poate șterge conturile demo înainte de lansarea publică.',
        },
      },
    ],
  },
  {
    id: 'account',
    icon: 'lock',
    title: { en: 'Account management', ro: 'Administrarea contului' },
    items: [
      {
        q: { en: 'How do I change my name, bio or profile colour?', ro: 'Cum schimb numele, descrierea sau culoarea profilului?' },
        a: {
          en: 'Sign in and open SIGN UP / LOG IN. The account page shows “Profile settings”: display name, location, a short bio in English and Romanian, and a profile colour. Press “Save profile”. The change is stored on the TRILORA server and appears on all your devices.',
          ro: 'Intră în cont și deschide ÎNREGISTRARE / INTRARE. Pagina contului are „Setările profilului”: nume afișat, localitate, o descriere scurtă în engleză și română și culoarea profilului. Apasă „Salvează profilul”. Schimbarea se salvează pe serverul TRILORA și apare pe toate dispozitivele tale.',
        },
      },
      {
        q: { en: 'How do sessions work?', ro: 'Cum funcționează sesiunile?' },
        a: {
          en: 'Signing in gives you a private session token stored on your device. The token is valid for 30 days by default and is sent with API requests as a Bearer token. “Sign out” ends that session on the server. The browser stores only the token and your language and theme; accounts and posts are not kept in browser storage.',
          ro: 'Intrarea în cont îți dă un token de sesiune privat, salvat pe dispozitiv. Tokenul este valid 30 de zile implicit și este trimis către API ca token Bearer. „Ieși din cont” încheie sesiunea pe server. Browserul păstrează doar tokenul și limba și tema aleasă; conturile și postările nu sunt ținute în stocarea browserului.',
        },
      },
      {
        q: { en: 'How do I delete or deactivate an account?', ro: 'Cum șterg sau dezactivez un cont?' },
        a: {
          en: 'Self-service deletion is not enabled in this release. Ask the TRILORA administrator of your server to remove the account and its data, or use the admin endpoints on your own server. Moderation and account removal follow the RULES page.',
          ro: 'Ștergerea automată nu este activată în această versiune. Cere administratorului serverului TRILORA să șteargă contul și datele lui sau folosește endpointurile de administrare de pe serverul tău. Moderarea și ștergerea conturilor urmează pagina REGULI.',
        },
      },
    ],
  },
  {
    id: 'recovery',
    icon: 'mail',
    title: { en: 'Password recovery', ro: 'Recuperarea parolei' },
    items: [
      {
        q: { en: 'I forgot my password. What do I do?', ro: 'Mi-am uitat parola. Ce fac?' },
        a: {
          en: 'Open SIGN UP / LOG IN and choose “Recover account”. Enter the email address used for the account. A one-hour reset token is created. With email delivery connected you receive a link; on this demo server the token appears directly in the reset form. Enter a new password and sign in with it.',
          ro: 'Deschide ÎNREGISTRARE / INTRARE și alege „Recuperează contul”. Introdu adresa de email folosită la cont. Se creează un token de resetare valabil o oră. Cu livrare de email conectată primești un link; pe acest server demo tokenul apare direct în formularul de resetare. Introdu o parolă nouă și intră în cont cu ea.',
        },
      },
      {
        q: { en: 'What happens after a password reset?', ro: 'Ce se întâmplă după resetarea parolei?' },
        a: {
          en: 'All existing sessions for that account are closed, so any device that was signed in must sign in again. The old password stops working immediately. Reset tokens can be used only once and expire after one hour.',
          ro: 'Toate sesiunile existente pentru acel cont se închid, deci orice dispozitiv conectat trebuie să intre din nou în cont. Parola veche nu mai funcționează imediat. Tokenurile de resetare pot fi folosite o singură dată și expiră după o oră.',
        },
      },
    ],
  },
  {
    id: 'uploads',
    icon: 'upload',
    title: { en: 'Uploads', ro: 'Încărcări' },
    items: [
      {
        q: { en: 'What can I upload?', ro: 'Ce pot încărca?' },
        a: {
          en: 'You can publish three types of content: video, music and images. The website upload form asks for a type, title, description, category, duration for video or music, and a cover image. The API and mobile app also accept real files up to 6 MB: JPEG, PNG, WebP or GIF for images; MP3, M4A, OGG or WAV for music; MP4 or WebM for video.',
          ro: 'Poți publica trei tipuri de conținut: video, muzică și imagini. Formularul de pe site cere tipul, titlul, descrierea, categoria, durata pentru video sau muzică și o imagine de copertă. API-ul și aplicația mobilă acceptă și fișiere reale de până la 6 MB: JPEG, PNG, WebP sau GIF pentru imagini; MP3, M4A, OGG sau WAV pentru muzică; MP4 sau WebM pentru video.',
        },
      },
      {
        q: { en: 'Where are my uploads stored?', ro: 'Unde sunt salvate încărcările mele?' },
        a: {
          en: 'On the TRILORA server. Metadata goes into the TRILORA database and uploaded files go into the server uploads folder. Both the website and the Android app read them back through the same API, so an upload made on one device appears on the others after the next refresh.',
          ro: 'Pe serverul TRILORA. Metadatele ajung în baza de date TRILORA, iar fișierele încărcate în folderul de uploads al serverului. Atât site-ul, cât și aplicația Android le citesc prin același API, deci o încărcare făcută de pe un dispozitiv apare pe celelalte la următoarea reîmprospătare.',
        },
      },
      {
        q: { en: 'Can I upload anything I find online?', ro: 'Pot încărca orice găsesc online?' },
        a: {
          en: 'No. Upload only clips, music and photos that you made or that you have permission to share. Copyright, privacy and safety rules are listed on the RULES page. Moderators can remove content that breaks the rules.',
          ro: 'Nu. Încarcă doar clipuri, muzică și fotografii făcute de tine sau pe care ai permisiunea să le distribui. Regulile de drept de autor, confidențialitate și siguranță sunt pe pagina REGULI. Moderatorii pot elimina conținutul care încalcă regulile.',
        },
      },
    ],
  },
  {
    id: 'playback',
    icon: 'play',
    title: { en: 'Media playback', ro: 'Redarea conținutului' },
    items: [
      {
        q: { en: 'How do I play a video or a song?', ro: 'Cum redau un video sau o piesă?' },
        a: {
          en: 'Open a video or music page and press the big play button. On the website, music and videos are added to the Quick list bar at the bottom, where you can pause, seek, skip or clear items. The Android app opens the dark player page with a timeline, title, uploader, likes and similar clips.',
          ro: 'Deschide pagina unui video sau a unei piese și apasă butonul mare de redare. Pe site, muzica și videoclipurile se adaugă în bara Lista rapidă de jos, unde poți pune pauză, căuta în cronologie, sări sau șterge elemente. Aplicația Android deschide pagina întunecată a playerului cu cronologie, titlu, autor, aprecieri și clipuri similare.',
        },
      },
      {
        q: { en: 'Why do seed clips show a simulated timeline?', ro: 'De ce clipurile demo au o cronologie simulată?' },
        a: {
          en: 'The seeded catalogue uses freely licensed photos as covers and does not ship the original Trilulilu media files. The timeline is simulated so the player can be tested without streaming copyrighted material. Files uploaded through the API are available through the media endpoints for clients that can play them.',
          ro: 'Catalogul inițial folosește fotografii cu licență liberă pe post de coperte și nu include fișierele media originale Trilulilu. Cronologia este simulată ca playerul să poată fi testat fără a transmite material protejat. Fișierele încărcate prin API sunt disponibile prin endpointurile media pentru clienții care le pot reda.',
        },
      },
    ],
  },
  {
    id: 'profiles',
    icon: 'users',
    title: { en: 'Profiles and following', ro: 'Profiluri și urmăriri' },
    items: [
      {
        q: { en: 'What is on my profile?', ro: 'Ce apare pe profilul meu?' },
        a: {
          en: 'Your profile shows your avatar, display name, VIP badge if you have one, location, join date, bio, follower and following counts, uploads, likes and posts. Tabs at the top of your profile separate the lists.',
          ro: 'Profilul tău arată avatarul, numele afișat, insigna VIP dacă o ai, localitatea, data înscrierii, descrierea, numărul de urmăritori și de persoane urmărite, încărcările, aprecierile și postările. Taburile din partea de sus a profilului separă listele.',
        },
      },
      {
        q: { en: 'How do followers work?', ro: 'Cum funcționează urmăritorii?' },
        a: {
          en: 'Press “Follow” on another member’s profile or uploader box. Their uploads and posts appear in your Friends activity feed on the homepage, and you appear in their follower list. Press “Following” to stop. You cannot follow yourself.',
          ro: 'Apasă „Urmărește” pe profilul altui membru sau lângă autorul unei încărcări. Încărcările și postările lui apar în fila Prieteni de pe prima pagină, iar tu apari în lista lui de urmăritori. Apasă „Urmărești” ca să te oprești. Nu te poți urmări pe tine.',
        },
      },
    ],
  },
  {
    id: 'messages',
    icon: 'message',
    title: { en: 'Messaging and notifications', ro: 'Mesagerie și notificări' },
    items: [
      {
        q: { en: 'How do private messages work?', ro: 'Cum funcționează mesajele private?' },
        a: {
          en: 'Open MESSAGES or the “Message” button on a member’s profile. Each conversation is one-to-one. Unread messages show a counter in the header. Opening a conversation marks its incoming messages as read on the server, so the same state appears on every device where you sign in.',
          ro: 'Deschide MESAJ sau butonul „Mesaj” de pe profilul unui membru. Fiecare conversație este unu-la-unu. Mesajele necitite au un contor în antet. Deschiderea unei conversații marchează mesajele primite ca citite pe server, deci aceeași stare apare pe fiecare dispozitiv unde intri în cont.',
        },
      },
      {
        q: { en: 'What do notifications show?', ro: 'Ce arată notificările?' },
        a: {
          en: 'The bell shows uploads, comments, new followers and new messages. Press “Mark all read” to clear the counter, or open a notification to go to its page.',
          ro: 'Clopoțelul arată încărcări, comentarii, urmăritori noi și mesaje noi. Apasă „Marchează toate citite” ca să golești contorul sau deschide o notificare ca să mergi la pagina ei.',
        },
      },
    ],
  },
  {
    id: 'apps',
    icon: 'globe',
    title: { en: 'Application installation', ro: 'Instalarea aplicațiilor' },
    items: [
      {
        q: { en: 'How do I install TRILORA on Android?', ro: 'Cum instalez TRILORA pe Android?' },
        a: {
          en: 'Open the DOWNLOADS tab and download the official TRILORA APK when the button is shown. On the phone, open the downloaded file and allow installation from this source if Android asks. The app runs on Android 4.0 (API 14) and newer. It always connects to the official TRILORA server, and the server cannot be changed in the app.',
          ro: 'Deschide tabul DESCĂRCĂRI și descarcă APK-ul oficial TRILORA când butonul este afișat. Pe telefon, deschide fișierul descărcat și permite instalarea din această sursă dacă Android întreabă. Aplicația rulează pe Android 4.0 (API 14) și mai nou. Se conectează mereu la serverul oficial TRILORA, iar serverul nu poate fi schimbat din aplicație.',
        },
      },
      {
        q: { en: 'How do I install TRILORA on Windows?', ro: 'Cum instalez TRILORA pe Windows?' },
        a: {
          en: 'Open the DOWNLOADS tab and download TRILORA-Setup.exe. TRILORA Setup detects your Windows version and architecture: Windows 10/11 (64-bit) gets the Rust build (TRILORA-Windows10-11-x64.exe), Windows 7 SP1, 8 and 8.1 get the Go build (TRILORA-Windows7-x86.exe or TRILORA-Windows7-x64.exe). Keep the internet connection on if the chosen build is not next to setup; setup downloads it from the official TRILORA server and checks its SHA-256. You can also download a single EXE or the ZIP bundle from the same page. The desktop apps are native Win32 programs with a classic 2009 browser-style interface; they were compiled, but they have not yet been run on a real Windows machine in the build environment.',
          ro: 'Deschide tabul DESCĂRCĂRI și descarcă TRILORA-Setup.exe. TRILORA Setup detectează versiunea și arhitectura Windows: Windows 10/11 (64-bit) primește versiunea Rust (TRILORA-Windows10-11-x64.exe), iar Windows 7 SP1, 8 și 8.1 primesc versiunea Go (TRILORA-Windows7-x86.exe sau TRILORA-Windows7-x64.exe). Păstrează conexiunea la internet pornită dacă versiunea potrivită nu este lângă setup; setup o descarcă de pe serverul oficial TRILORA și verifică SHA-256. Poți descărca și un singur EXE sau arhiva ZIP de pe aceeași pagină. Aplicațiile desktop sunt programe Win32 native cu o interfață clasică de browser din 2009; au fost compilate, dar nu au fost încă rulate pe un Windows real în mediul de compilare.',
        },
      },
      {
        q: { en: 'How do I install TRILORA on a Samsung Smart TV from 2013?', ro: 'Cum instalez TRILORA pe un Samsung Smart TV din 2013?' },
        a: {
          en: 'Open the DOWNLOADS tab and download TRILORA_USB.zip. Format a USB flash drive as FAT32 and extract the ZIP to the USB root; the TRILORA folder must be at the root. On the TV, open Smart Hub → Apps → More Apps, insert the USB stick and select TRILORA. The USB stick is only for the app; the TV connects to the TRILORA server for videos, music and images. USB loading is not an official Samsung install path, so some firmware versions may not show the app. Only 2013 F-series (Orsay) TVs are supported.',
          ro: 'Deschide tabul DESCĂRCĂRI și descarcă TRILORA_USB.zip. Formatează un stick USB ca FAT32 și extrage arhiva ZIP în rădăcina stickului; folderul TRILORA trebuie să fie în rădăcină. Pe televizor, deschide Smart Hub → Apps → More Apps, introdu stickul USB și alege TRILORA. Stickul USB este doar pentru aplicație; televizorul se conectează la serverul TRILORA pentru videoclipuri, muzică și imagini. Încărcarea de pe USB nu este o metodă oficială Samsung, deci unele versiuni de firmware pot să nu afișeze aplicația. Sunt acceptate doar televizoarele F-series Orsay din 2013.',
        },
      },
      {
        q: { en: 'Is there an iPhone or iPad app?', ro: 'Există o aplicație pentru iPhone sau iPad?' },
        a: {
          en: 'No signed IPA is offered right now, because an IPA needs macOS with Xcode and an Apple signing certificate. On a jailbroken iPhone, iPad or iPod touch with iOS 5 or newer, use Cydia: add the source https://ianrex933464.github.io/trilora-social/repo/ and install the TRILORA package. It adds a Home Screen icon that opens TRILORA in full screen. On a normal device, open the website in Safari and choose Add to Home Screen.',
          ro: 'Momentan nu este oferit niciun IPA semnat, deoarece un IPA are nevoie de macOS cu Xcode și de un certificat Apple. Pe un iPhone, iPad sau iPod touch cu jailbreak și iOS 5 sau mai nou, folosește Cydia: adaugă sursa https://ianrex933464.github.io/trilora-social/repo/ și instalează pachetul TRILORA. Adaugă o pictogramă pe ecranul principal care deschide TRILORA pe tot ecranul. Pe un dispozitiv normal, deschide site-ul în Safari și alege Add to Home Screen.',
        },
      },
      {
        q: { en: 'Why does the app say “Cannot reach the TRILORA server”?', ro: 'De ce spune aplicația „Serverul TRILORA nu răspunde”?' },
        a: {
          en: 'The app cannot connect to the official TRILORA server. Check that the phone has internet and try again. Android 4.0 devices need TLS support for HTTPS; if an old device cannot finish a secure connection, use a server with TLS 1.2 support or update the device.',
          ro: 'Aplicația nu se poate conecta la serverul oficial TRILORA. Verifică dacă telefonul are internet și încearcă din nou. Dispozitivele Android 4.0 au nevoie de suport TLS pentru HTTPS; dacă un dispozitiv vechi nu poate termina conexiunea securizată, folosește un server cu suport TLS 1.2 sau actualizează dispozitivul.',
        },
      },
    ],
  },
];

export function FAQPage() {
  const { locale, t } = useStore();
  return (
    <div className="sheet info-sheet faq-sheet">
      <InfoHero
        title={locale === 'en' ? 'Frequently asked questions' : 'Întrebări frecvente'}
        kicker={<><a href="#/">{t('nav.home')}</a><span aria-hidden="true">/</span><span>FAQ</span></>}
        subtitle={locale === 'en' ? 'Registration, accounts, uploads, playback, profiles, messages, apps and password recovery — answered for the TRILORA server.' : 'Înregistrare, conturi, încărcări, redare, profiluri, mesaje, aplicații și recuperarea parolei — cu răspunsuri pentru serverul TRILORA.'}
        icon="info"
        variant="blue"
      />
      <div className="info-layout">
        <main className="info-main">
          {FAQ.map((section) => (
            <section className="info-card faq-section" id={`faq-${section.id}`} key={section.id}>
              <div className="info-card-head">
                <span className="info-card-icon"><Icon name={section.icon} size={18} /></span>
                <h2>{pick(section.title, locale)}</h2>
              </div>
              <div className="faq-list">
                {section.items.map((item) => (
                  <details className="faq-item" key={item.q.en}>
                    <summary>{pick(item.q, locale)}</summary>
                    <p>{pick(item.a, locale)}</p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </main>
        <aside className="sidebar info-aside">
          <section className="side-box">
            <div className="side-box-head side-head-grey"><h2>{locale === 'en' ? 'On this page' : 'Pe această pagină'}</h2></div>
            <ul className="info-jump-list">
              {FAQ.map((section) => (
                <li key={section.id}><a href={`#faq-${section.id}`}>{pick(section.title, locale)}</a></li>
              ))}
            </ul>
          </section>
          <section className="side-box info-links-box">
            <div className="side-box-head side-head-green"><h2>{locale === 'en' ? 'Quick links' : 'Linkuri rapide'}</h2></div>
            <div className="info-link-list">
              <a href="#/account"><Icon name="user" size={12} /> {locale === 'en' ? 'Create account or sign in' : 'Creează cont sau intră în cont'}</a>
              <a href="#/downloads"><Icon name="upload" size={12} /> {locale === 'en' ? 'Download apps' : 'Descarcă aplicațiile'}</a>
              <a href="#/rules"><Icon name="lock" size={12} /> {locale === 'en' ? 'Community rules' : 'Regulile comunității'}</a>
              <a href="#/help"><Icon name="info" size={12} /> {locale === 'en' ? 'Classic help page' : 'Pagina clasică de ajutor'}</a>
            </div>
          </section>
          <section className="side-box faq-tip-box">
            <div className="side-box-head side-head-pink"><h2>{locale === 'en' ? 'Demo account' : 'Cont demo'}</h2></div>
            <p>{locale === 'en' ? 'Try the TRILORA server with username andrei and password trilora2009, or create your own account. The same account works on the website and the Android app.' : 'Încearcă serverul TRILORA cu utilizatorul andrei și parola trilora2009 sau creează-ți un cont. Același cont funcționează pe site și în aplicația Android.'}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Rules
// ---------------------------------------------------------------------------
interface RuleSection {
  icon: IconName;
  title: Bi;
  intro?: Bi;
  items: Bi[];
}

const RULES: RuleSection[] = [
  {
    icon: 'users',
    title: { en: '1. Respect the community', ro: '1. Respectă comunitatea' },
    intro: {
      en: 'TRILORA is a public community for video, music and images. Every member has the right to take part without being attacked.',
      ro: 'TRILORA este o comunitate publică pentru video, muzică și imagini. Fiecare membru are dreptul să participe fără să fie atacat.',
    },
    items: [
      { en: 'No threats, harassment, bullying or hate speech about a person or a group.', ro: 'Fără amenințări, hărțuire, intimidare sau discurs de ură despre o persoană sau un grup.' },
      { en: 'No impersonation of another member, a moderator or TRILORA staff.', ro: 'Fără imitarea altui membru, a unui moderator sau a echipei TRILORA.' },
      { en: 'Criticise the work, not the person. Keep arguments about clips and songs civil.', ro: 'Comentează lucrarea, nu persoana. Păstrează discuțiile despre clipuri și piese civilizate.' },
      { en: 'Do not publish someone else’s private information: address, phone number, email, documents or photos without consent.', ro: 'Nu publica informații private ale altcuiva: adresă, telefon, email, documente sau fotografii fără acord.' },
    ],
  },
  {
    icon: 'upload',
    title: { en: '2. Acceptable media', ro: '2. Conținut acceptat' },
    items: [
      { en: 'No content that is illegal in Romania or in the country where the server is operated.', ro: 'Fără conținut ilegal în România sau în țara unde este operat serverul.' },
      { en: 'No sexual content involving minors, no promotion of self-harm, no instructions for violence or weapons.', ro: 'Fără conținut sexual cu minori, fără promovarea autovătămării, fără instrucțiuni de violență sau arme.' },
      { en: 'No malware, phishing links, scams, pyramid schemes or deceptive downloads.', ro: 'Fără malware, linkuri de phishing, escrocherii, scheme piramidale sau descărcări înșelătoare.' },
      { en: 'No spam: repeated uploads, mass messages, fake views, automated likes or advertising floods.', ro: 'Fără spam: încărcări repetate, mesaje în masă, vizualizări false, aprecieri automate sau reclame în exces.' },
      { en: 'Mark uploads correctly. Do not put misleading titles, covers or tags on a clip.', ro: 'Alege corect categoria și descrierea. Nu pune titluri, coperte sau etichete înșelătoare pe un clip.' },
    ],
  },
  {
    icon: 'lock',
    title: { en: '3. Privacy and personal data', ro: '3. Confidențialitate și date personale' },
    items: [
      { en: 'Your email address is used for sign-in and account recovery. It is never shown on your public profile.', ro: 'Adresa de email este folosită pentru intrarea în cont și recuperarea contului. Nu este afișată niciodată pe profilul public.' },
      { en: 'Passwords are stored as salted hashes. TRILORA staff never ask for your password in a message or comment.', ro: 'Parolele sunt salvate ca hash cu sare. Echipa TRILORA nu cere niciodată parola într-un mesaj sau comentariu.' },
      { en: 'Private messages are visible only to the two participants in normal use. The server administrator can access stored data for safety, legal requests or abuse investigations.', ro: 'Mesajele private sunt vizibile doar pentru cei doi participanți în folosirea normală. Administratorul serverului poate accesa datele salvate pentru siguranță, cerințe legale sau investigarea abuzurilor.' },
      { en: 'Do not upload photos of other people, especially children, without their permission.', ro: 'Nu încărca fotografii ale altor persoane, în special ale copiilor, fără permisiunea lor.' },
      { en: 'The website stores your session token, language and theme in this browser. It does not use third-party advertising trackers.', ro: 'Site-ul păstrează în acest browser tokenul de sesiune, limba și tema. Nu folosește urmăritori publicitari de la terți.' },
    ],
  },
  {
    icon: 'music',
    title: { en: '4. Copyright and ownership', ro: '4. Drepturi de autor și proprietate' },
    intro: {
      en: 'Upload only content you created, or content you have the right to share. You keep ownership of your uploads and give TRILORA permission to host and display them on this service.',
      ro: 'Încarcă doar conținut creat de tine sau pe care ai dreptul să îl distribui. Păstrezi proprietatea asupra încărcărilor tale și dai TRILORA permisiunea să le găzduiască și să le afișeze în acest serviciu.',
    },
    items: [
      { en: 'No full songs, films, TV shows or paid content copied from other sites without permission.', ro: 'Fără piese întregi, filme, emisiuni TV sau conținut plătit copiat de pe alte site-uri fără permisiune.' },
      { en: 'Give credit when you use a friend’s photo or a band’s demo with their agreement.', ro: 'Dă credit când folosești fotografia unui prieten sau demo-ul unei formații cu acordul lor.' },
      { en: 'Rights holders can send a takedown request to the server administrator with the link, proof of ownership and a contact address. Valid requests are handled quickly and the upload is removed.', ro: 'Deținătorii de drepturi pot trimite o cerere de eliminare administratorului serverului, cu linkul, dovada proprietății și o adresă de contact. Cererile valide sunt tratate rapid, iar încărcarea este ștearsă.' },
      { en: 'Repeat infringers lose upload and account access. Counter-notices may be sent by the uploader with proof of permission.', ro: 'Cei care încalcă repetat drepturile pierd dreptul de a încărca și accesul la cont. Contestările pot fi trimise de autor cu dovada permisiunii.' },
      { en: 'TRILORA is an independent project. It is not affiliated with, endorsed by or connected to the original Trilulilu service. All TRILORA branding and content are new.', ro: 'TRILORA este un proiect independent. Nu este afiliat, aprobat sau conectat cu serviciul original Trilulilu. Toată identitatea și conținutul TRILORA sunt noi.' },
    ],
  },
  {
    icon: 'message',
    title: { en: '5. Comments and private messages', ro: '5. Comentarii și mesaje private' },
    items: [
      { en: 'No unsolicited advertising, chain messages or repeated copy-paste in comments and private messages.', ro: 'Fără reclame nesolicitate, mesaje în lanț sau copiere repetată în comentarii și mesaje private.' },
      { en: 'Do not use messages to threaten, blackmail or pressure another member.', ro: 'Nu folosi mesajele pentru a amenința, șantaja sau presa alt membru.' },
      { en: 'If someone messages you in a way that breaks these rules, keep the message and contact the administrator.', ro: 'Dacă cineva îți scrie într-un mod care încalcă aceste reguli, păstrează mesajul și contactează administratorul.' },
    ],
  },
  {
    icon: 'lock',
    title: { en: '6. Moderation and enforcement', ro: '6. Moderare și aplicarea regulilor' },
    items: [
      { en: 'Moderators may edit or remove any upload, comment, post or profile detail that breaks these rules.', ro: 'Moderatorii pot modifica sau elimina orice încărcare, comentariu, postare sau detaliu de profil care încalcă aceste reguli.' },
      { en: 'The usual steps are: a warning, removal of the item, temporary limits on posting or messaging, then suspension or a permanent ban for serious or repeated abuse.', ro: 'Pașii obișnuiți sunt: un avertisment, eliminarea elementului, limitări temporare ale postărilor sau mesajelor, apoi suspendare sau interdicție permanentă pentru abuz grav sau repetat.' },
      { en: 'Illegal content and threats are removed immediately and may be reported to the authorities.', ro: 'Conținutul ilegal și amenințările se elimină imediat și pot fi raportate autorităților.' },
      { en: 'An appeal can be sent to the administrator of the server. Include the account name, the link and a short explanation. Decisions are reviewed within a reasonable time.', ro: 'O contestație poate fi trimisă administratorului serverului. Include numele contului, linkul și o explicație scurtă. Deciziile sunt analizate într-un timp rezonabil.' },
      { en: 'Server administrators can use the admin API to check accounts, uploads and the audit log.', ro: 'Administratorii serverului pot folosi API-ul de administrare pentru a verifica conturile, încărcările și jurnalul de audit.' },
    ],
  },
  {
    icon: 'info',
    title: { en: '7. Changes to these rules', ro: '7. Modificări ale acestor reguli' },
    items: [
      { en: 'These rules may be updated when the community or the law requires it. The version history is kept with the mobile releases and in the repository.', ro: 'Aceste reguli pot fi actualizate când comunitatea sau legea o cer. Istoricul versiunilor este păstrat împreună cu versiunile aplicațiilor și în depozit.' },
      { en: 'By creating an account or uploading content you accept the current rules. If you do not agree, do not use the service.', ro: 'Prin crearea unui cont sau prin încărcarea de conținut accepți regulile actuale. Dacă nu ești de acord, nu folosi serviciul.' },
    ],
  },
];

export function RulesPage() {
  const { locale, t } = useStore();
  const lastUpdated = locale === 'en' ? 'Last updated: 21 December 2026' : 'Ultima actualizare: 21 decembrie 2026';
  return (
    <div className="sheet info-sheet rules-sheet">
      <InfoHero
        title={locale === 'en' ? 'Community rules' : 'Regulile comunității'}
        kicker={<><a href="#/">{t('nav.home')}</a><span aria-hidden="true">/</span><span>{t('topnav.rules')}</span></>}
        subtitle={locale === 'en' ? 'What is welcome on TRILORA, what is not, how privacy works and how moderators enforce the rules.' : 'Ce este binevenit pe TRILORA, ce nu este permis, cum funcționează confidențialitatea și cum aplică moderatorii regulile.'}
        icon="lock"
        variant="pink"
      />
      <div className="rules-banner">
        <strong>{locale === 'en' ? 'The short version' : 'Pe scurt'}</strong>
        <span>{locale === 'en' ? 'Be decent. Upload only what you own. Protect privacy. No spam or illegal content. Reports and appeals go to the server administrator.' : 'Fii decent. Încarcă doar ce îți aparține. Protejează intimitatea. Fără spam sau conținut ilegal. Raportările și contestațiile merg la administratorul serverului.'}</span>
        <em>{lastUpdated}</em>
      </div>
      <div className="rules-grid">
        {RULES.map((section) => (
          <section className="info-card rule-card" key={section.title.en}>
            <div className="info-card-head">
              <span className="info-card-icon"><Icon name={section.icon} size={18} /></span>
              <h2>{pick(section.title, locale)}</h2>
            </div>
            {section.intro && <p className="rule-intro">{pick(section.intro, locale)}</p>}
            <ul>
              {section.items.map((item) => (
                <li key={item.en}>{pick(item, locale)}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className="rules-footer">
        <span>{locale === 'en' ? 'Questions about a moderation decision, copyright or privacy? Contact the administrator of the TRILORA server that hosts your account.' : 'Întrebări despre o decizie de moderare, drepturi de autor sau confidențialitate? Contactează administratorul serverului TRILORA care găzduiește contul tău.'}</span>
        <div className="rules-footer-actions">
          <a className="btn btn-primary btn-small" href="#/faq"><Icon name="info" size={12} /> {locale === 'en' ? 'Read the FAQ' : 'Citește întrebările frecvente'}</a>
          <a className="btn btn-ghost btn-small" href="#/account"><Icon name="user" size={12} /> {locale === 'en' ? 'Account access' : 'Acces cont'}</a>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Downloads
// ---------------------------------------------------------------------------
function formatBytes(bytes: number | null | undefined, locale: Locale): string {
  if (bytes === null || bytes === undefined || Number.isNaN(Number(bytes))) return locale === 'en' ? 'Not available' : 'Indisponibil';
  const value = Number(bytes);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

function formatReleaseDate(value: string | null | undefined, locale: Locale): string {
  if (!value) return locale === 'en' ? 'No release date yet' : 'Fără dată de lansare';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(locale === 'ro' ? 'ro-RO' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}

function ReleaseRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="release-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function PlatformCard({
  entry,
  kind,
  locale,
}: {
  entry: ReleaseEntry | null;
  kind: 'android' | 'ios';
  locale: Locale;
}) {
  const isAndroid = kind === 'android';
  const canDownload = Boolean(entry && entry.available && (entry.url || entry.downloadUrl));
  const downloadHref = entry && canDownload ? (entry.url ? assetUrl(entry.url) : (entry.downloadUrl || '#')) : '#';
  const platformTitle = isAndroid ? 'Android' : 'iOS';
  if (!entry) {
    return (
      <section className="info-card download-card">
        <div className="info-card-head">
          <span className="info-card-icon"><Icon name={isAndroid ? 'video' : 'globe'} size={18} /></span>
          <h2>TRILORA for {platformTitle}</h2>
        </div>
        <p>{locale === 'en' ? 'Release information is not available. Check that the TRILORA API server is running.' : 'Informațiile despre versiune nu sunt disponibile. Verifică dacă serverul API TRILORA rulează.'}</p>
      </section>
    );
  }
  return (
    <section className={`info-card download-card download-${kind}`}>
      <div className="download-card-head">
        <div className="info-card-head">
          <span className="info-card-icon"><Icon name={isAndroid ? 'video' : 'globe'} size={18} /></span>
          <div>
            <h2>{locale === 'en' ? `TRILORA for ${isAndroid ? 'Android' : 'iOS'}` : `TRILORA pentru ${isAndroid ? 'Android' : 'iOS'}`}</h2>
            <span className={`release-state ${canDownload ? 'is-ready' : 'is-pending'}`}>
              {canDownload
                ? locale === 'en' ? 'Official build available' : 'Versiune oficială disponibilă'
                : locale === 'en' ? 'No downloadable build yet' : 'Încă nu există o versiune de descărcat'}
            </span>
          </div>
        </div>
        <span className="release-version">v{entry.version}</span>
      </div>

      <p className="download-lead">
        {isAndroid
          ? locale === 'en'
            ? 'The native TRILORA Android application. It uses the same TRILORA accounts, uploads, likes, comments and follows as this website. Messaging, groups, notifications and full account tools stay on the website with the same account.'
            : 'Aplicația nativă TRILORA pentru Android. Folosește aceleași conturi TRILORA, încărcări, aprecieri, comentarii și urmăriri ca acest site. Mesageria, grupurile, notificările și instrumentele complete de cont rămân pe site cu același cont.'
          : locale === 'en'
            ? 'The iOS 5+ Objective-C edition is built from source for older iPhones and iPads. A signed IPA is only offered here when a valid, tested file exists.'
            : 'Ediția iOS 5+ în Objective-C se compilează din sursă pentru iPhone și iPad mai vechi. Un IPA semnat este oferit aici doar când există un fișier valid și testat.'}
      </p>

      {canDownload ? (
        <div className="download-cta">
          <a className="btn btn-pink btn-big download-button" href={downloadHref} download>
            <Icon name="upload" size={15} />
            {isAndroid
              ? locale === 'en' ? 'Download TRILORA APK' : 'Descarcă APK-ul TRILORA'
              : locale === 'en' ? 'Download TRILORA IPA' : 'Descarcă IPA-ul TRILORA'}
          </a>
          <span>{entry.fileName} · {formatBytes(entry.sizeBytes, locale)}</span>
        </div>
      ) : (
        <div className="download-unavailable" role="status">
          <strong>{locale === 'en' ? 'Download button hidden' : 'Butonul de descărcare este ascuns'}</strong>
          <p>
            {isAndroid
              ? locale === 'en'
                ? 'The APK is only linked when the tested build file is present on this server. See the build instructions in docs/BUILD_ANDROID.md.'
                : 'APK-ul este afișat doar când fișierul testat există pe acest server. Vezi instrucțiunile de compilare din docs/BUILD_ANDROID.md.'
              : pick(
                  {
                    en: entry.reason || 'No signed IPA is available yet. A jailbroken iOS 5+ device can install the TRILORA Home Screen package from Cydia instead.',
                    ro: 'Nu există încă un IPA semnat. Un dispozitiv iOS 5+ cu jailbreak poate instala pachetul TRILORA pentru ecranul principal din Cydia.',
                  },
                  locale,
                )}
          </p>
          {!isAndroid && entry.sourceUrl && (
            <a className="btn btn-small btn-ghost" href={entry.sourceUrl} target="_blank" rel="noreferrer">
              <Icon name="globe" size={12} /> {locale === 'en' ? 'Open iOS source folder' : 'Deschide sursa iOS'}
            </a>
          )}
        </div>
      )}

      <dl className="release-facts">
        <ReleaseRow label={locale === 'en' ? 'Application version' : 'Versiunea aplicației'}>{entry.version}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'File' : 'Fișier'}>{entry.fileName || (locale === 'en' ? 'Not built yet' : 'Încă necompilat')}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'File size' : 'Mărimea fișierului'}>{formatBytes(entry.sizeBytes, locale)}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Release date' : 'Data lansării'}>{formatReleaseDate(entry.releasedAt, locale)}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Supported systems' : 'Sisteme acceptate'}>{isAndroid ? (locale === 'en' ? 'Android 4.0 (API 14) and newer' : 'Android 4.0 (API 14) și mai nou') : (locale === 'en' ? 'iOS 5.0 and newer' : 'iOS 5.0 și mai nou')}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Package / bundle' : 'Pachet / bundle'}>{isAndroid ? 'ro.trilora.mobile' : 'ro.trilora.mobile'}</ReleaseRow>
        {entry.sha256 && (
          <ReleaseRow label="SHA-256"><code className="release-hash">{entry.sha256}</code></ReleaseRow>
        )}
      </dl>

      {Array.isArray(entry.instructions) && entry.instructions.length > 0 && (
        <div className="download-instructions">
          <h3>{locale === 'en' ? 'Installation instructions' : 'Instrucțiuni de instalare'}</h3>
          <ol>
            {entry.instructions.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      {!isAndroid && (
        <div className="cydia-install">
          <h3>{locale === 'en' ? 'Jailbroken iPhone or iPad (iOS 5+): TRILORA repo for Cydia, Sileo and Zebra' : 'iPhone sau iPad cu jailbreak (iOS 5+): depozitul TRILORA pentru Cydia, Sileo și Zebra'}</h3>
          <p>
            {locale === 'en'
              ? 'Add the TRILORA repo in Cydia, Sileo or Zebra and install the TRILORA tweak package. The tweak downloads the TRILORA app to the device and adds a Home Screen icon. The icon opens the app in full screen. Requires iOS 5.0 or newer. Without jailbreak, open the website in Safari and choose Add to Home Screen.'
              : 'Adaugă depozitul TRILORA în Cydia, Sileo sau Zebra și instalează pachetul TRILORA. Pachetul descarcă aplicația TRILORA pe dispozitiv și adaugă o pictogramă pe ecranul principal. Pictograma deschide aplicația pe tot ecranul. Cere iOS 5.0 sau mai nou. Fără jailbreak, deschide site-ul în Safari și alege Add to Home Screen.'}
          </p>
          <code className="cydia-repo-url">https://ianrex933464.github.io/trilora-social/repo/</code>
          <div className="cydia-links">
            <a className="btn btn-small btn-primary" href="https://ianrex933464.github.io/trilora-social/repo/" target="_blank" rel="noreferrer">
              <Icon name="globe" size={12} /> {locale === 'en' ? 'Open TRILORA repo page' : 'Deschide pagina depozitului TRILORA'}
            </a>
            <a className="btn btn-small btn-ghost" href="https://ianrex933464.github.io/trilora-social/repo/debs/com.trilora.webclip_1.0.0_iphoneos-arm.deb" target="_blank" rel="noreferrer">
              <Icon name="upload" size={12} /> {locale === 'en' ? 'Direct .deb download' : 'Descărcare directă .deb'}
            </a>
          </div>
        </div>
      )}

      {!isAndroid && (
        <div className="signing-note">
          <h3>{locale === 'en' ? 'Signing and installation requirements' : 'Cerințe de semnare și instalare'}</h3>
          <ul>
            <li>{locale === 'en' ? 'A Mac with Xcode and the iOS SDK is required to compile and sign the app.' : 'Este necesar un Mac cu Xcode și iOS SDK pentru a compila și semna aplicația.'}</li>
            <li>{locale === 'en' ? 'An Apple Developer account, signing certificate and provisioning profile (or an enterprise or ad-hoc distribution profile) are required for installation on a device.' : 'Este necesar un cont Apple Developer, certificat de semnare și profil de provisioning (sau un profil de distribuție enterprise ori ad-hoc) pentru instalarea pe un dispozitiv.'}</li>
            <li>{locale === 'en' ? 'Unsigned IPA files and apps without a matching provisioning profile do not install on stock iOS devices.' : 'Fișierele IPA nesemnate și aplicațiile fără un profil de provisioning potrivit nu se instalează pe dispozitive iOS normale.'}</li>
            <li>{locale === 'en' ? 'The iOS 5+ source uses UIKit and NSURLConnection, not Swift or newer-only frameworks. It was not compiled on the Linux build machine.' : 'Sursa iOS 5+ folosește UIKit și NSURLConnection, nu Swift sau cadre disponibile doar pe versiuni noi. Nu a fost compilată pe mașina Linux de compilare.'}</li>
          </ul>
        </div>
      )}

      {Array.isArray(entry.notes) && entry.notes.length > 0 && (
        <div className="download-instructions">
          <h3>{locale === 'en' ? 'Release notes' : 'Note de versiune'}</h3>
          <ul>
            {entry.notes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function windowsDownloadTitle(name: string, locale: Locale): string {
  if (name === 'TRILORA-Windows10-11-x64.exe') return locale === 'en' ? 'Windows 10/11 (64-bit) - Rust build' : 'Windows 10/11 (64 biți) - versiunea Rust';
  if (name === 'TRILORA-Windows7-x64.exe') return locale === 'en' ? 'Windows 7/8/8.1 (64-bit) - Go build' : 'Windows 7/8/8.1 (64 biți) - versiunea Go';
  if (name === 'TRILORA-Windows7-x86.exe') return locale === 'en' ? 'Windows 7/8/8.1 (32-bit) - Go build' : 'Windows 7/8/8.1 (32 biți) - versiunea Go';
  if (name.toLowerCase().endsWith('.zip')) return locale === 'en' ? 'ZIP bundle - setup and all builds' : 'Arhiva ZIP - setup și toate versiunile';
  return name;
}

function WindowsCard({ entry, locale }: { entry: ReleaseEntry | null; locale: Locale }) {
  const canDownload = Boolean(entry && entry.available && (entry.downloadUrl || entry.url));
  if (!entry) {
    return (
      <section className="info-card download-card download-windows">
        <div className="info-card-head">
          <span className="info-card-icon"><Icon name="globe" size={18} /></span>
          <h2>TRILORA for Windows</h2>
        </div>
        <p>{locale === 'en' ? 'Windows release information is not available yet.' : 'Informațiile despre versiunea pentru Windows nu sunt disponibile încă.'}</p>
      </section>
    );
  }
  const downloads = entry.extraDownloads ?? [];
  const downloadHref = entry.downloadUrl || entry.url || '#';
  return (
    <section className="info-card download-card download-windows">
      <div className="download-card-head">
        <div className="info-card-head">
          <span className="info-card-icon"><Icon name="globe" size={18} /></span>
          <div>
            <h2>{locale === 'en' ? 'TRILORA for Windows' : 'TRILORA pentru Windows'}</h2>
            <span className={`release-state ${canDownload ? 'is-ready' : 'is-pending'}`}>
              {canDownload
                ? locale === 'en' ? 'Official build available' : 'Versiune oficială disponibilă'
                : locale === 'en' ? 'No downloadable build yet' : 'Încă nu există o versiune de descărcat'}
            </span>
          </div>
        </div>
        <span className="release-version">v{entry.version}</span>
      </div>

      <p className="download-lead">
        {locale === 'en'
          ? 'Native Win32 desktop apps with a classic 2009 browser-style interface (menus, toolbar, address bar, tabs, bookmarks, status bar) and the real TRILORA feed, media, comments, likes, follows, messages, communities and notifications. Windows 7 SP1, 8 and 8.1 get the Go build (32-bit or 64-bit); Windows 10/11 (64-bit) get the Rust build. TRILORA Setup detects the Windows version and installs the right one. No WebView2 or browser engine is used. Compiled for 2.0.0; runtime on Windows has not yet been verified in the build environment.'
          : 'Aplicații desktop Win32 native cu o interfață clasică de browser din 2009 (meniuri, bară de instrumente, bară de adrese, file, favorite, bară de stare) și feedul, media, comentariile, aprecierile, urmăririle, mesajele, comunitățile și notificările reale TRILORA. Windows 7 SP1, 8 și 8.1 primesc versiunea Go (32 sau 64 biți); Windows 10/11 (64 biți) primesc versiunea Rust. TRILORA Setup detectează versiunea de Windows și o instalează pe cea potrivită. Nu se folosește WebView2 sau un motor de browser. Compilate pentru 2.0.0; rularea pe Windows nu a fost încă verificată în mediul de compilare.'}
      </p>

      {canDownload ? (
        <>
          <div className="download-cta">
            <a className="btn btn-pink btn-big download-button" href={downloadHref} download>
              <Icon name="upload" size={15} />
              {locale === 'en' ? 'Download TRILORA Setup' : 'Descarcă TRILORA Setup'}
            </a>
            <span>{entry.fileName} · {formatBytes(entry.sizeBytes, locale)} · {locale === 'en' ? 'chooses the correct build automatically' : 'alege automat versiunea potrivită'}</span>
          </div>
          {downloads.length > 0 && (
            <div className="windows-extra-downloads">
              {downloads.map((item) => (
                <a key={item.url} href={item.url} target="_blank" rel="noreferrer">
                  <strong><Icon name="upload" size={12} /> {windowsDownloadTitle(item.name, locale)}</strong>
                  <span>{item.name} · {formatBytes(item.sizeBytes, locale)}</span>
                </a>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="download-unavailable" role="status">
          <strong>{locale === 'en' ? 'Download button hidden' : 'Butonul de descărcare este ascuns'}</strong>
          <p>{locale === 'en' ? 'The Windows setup and builds are not published yet.' : 'Setup-ul și versiunile pentru Windows nu sunt încă publicate.'}</p>
        </div>
      )}

      <dl className="release-facts">
        <ReleaseRow label={locale === 'en' ? 'Application version' : 'Versiunea aplicației'}>{entry.version}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Setup file' : 'Fișier setup'}>{entry.fileName || (locale === 'en' ? 'Not built yet' : 'Încă necompilat')}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Setup size' : 'Mărimea setup-ului'}>{formatBytes(entry.sizeBytes, locale)}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Release date' : 'Data lansării'}>{formatReleaseDate(entry.releasedAt, locale)}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Supported systems' : 'Sisteme acceptate'}>{entry.minOs || (locale === 'en' ? 'Windows 7 SP1, 8, 8.1, 10 and 11' : 'Windows 7 SP1, 8, 8.1, 10 și 11')}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Builds' : 'Versiuni'}>{locale === 'en' ? 'Rust (Windows 10/11 x64) and Go 1.20 (Windows 7 SP1/8/8.1 x86 + x64)' : 'Rust (Windows 10/11 x64) și Go 1.20 (Windows 7 SP1/8/8.1 x86 + x64)'}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Verification status' : 'Stare verificare'}>{locale === 'en' ? 'Compiled and logic-tested; not yet run on a real Windows installation' : 'Compilate și testate logic; încă nerulate pe un Windows real'}</ReleaseRow>
        {entry.sha256 && (
          <ReleaseRow label="SHA-256 (setup)"><code className="release-hash">{entry.sha256}</code></ReleaseRow>
        )}
      </dl>

      {Array.isArray(entry.instructions) && entry.instructions.length > 0 && (
        <div className="download-instructions">
          <h3>{locale === 'en' ? 'Installation instructions' : 'Instrucțiuni de instalare'}</h3>
          <ol>
            {entry.instructions.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </div>
      )}

      {Array.isArray(entry.notes) && entry.notes.length > 0 && (
        <div className="download-instructions">
          <h3>{locale === 'en' ? 'Release notes' : 'Note de versiune'}</h3>
          <ul>
            {entry.notes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export // Samsung Smart TV 2013 (Orsay) USB package. Keep this in sync with
// smart-tv/samsung-2013/config.xml, dist/TRILORA_USB.zip and
// public/downloads/TRILORA_USB.zip.
const SMART_TV_PACKAGE = {
  version: '1.1.0',
  fileName: 'TRILORA_USB.zip',
  sizeBytes: 261204,
  sha256: '657c4853b164750b381018df32663ea4251e9fc2f4da0f010481b57d5f084499',
  releasedAt: '2026-12-26',
  href: 'downloads/TRILORA_USB.zip',
  guide: 'https://github.com/Ianrex933464/trilora-social/blob/main/smart-tv/samsung-2013/docs/TUTORIAL.md',
};

function SmartTvCard({ locale }: { locale: Locale }) {
  return (
    <section className="info-card download-card download-smarttv">
      <div className="download-card-head">
        <div className="info-card-head">
          <span className="info-card-icon"><Icon name="video" size={18} /></span>
          <div>
            <h2>{locale === 'en' ? 'TRILORA for Samsung Smart TV (2013)' : 'TRILORA pentru Samsung Smart TV (2013)'}</h2>
            <span className="release-state is-ready">
              {locale === 'en' ? 'USB package available' : 'Pachet USB disponibil'}
            </span>
          </div>
        </div>
        <span className="release-version">v{SMART_TV_PACKAGE.version}</span>
      </div>

      <p className="download-lead">
        {locale === 'en'
          ? 'For 2013 Samsung Smart TV F-series models (Orsay platform). Copy the package to a FAT32 USB stick, insert it in the TV and open TRILORA from Smart Hub. The USB stick is only for the app; videos, music and images come from the TRILORA server.'
          : 'Pentru televizoarele Samsung Smart TV F-series din 2013 (platforma Orsay). Copiază pachetul pe un stick USB FAT32, introdu-l în televizor și deschide TRILORA din Smart Hub. Stickul USB este doar pentru aplicație; videoclipurile, muzica și imaginile vin de pe serverul TRILORA.'}
      </p>

      <div className="download-cta">
        <a className="btn btn-pink btn-big download-button" href={SMART_TV_PACKAGE.href} download>
          <Icon name="upload" size={15} />
          {locale === 'en' ? 'Download USB package (ZIP)' : 'Descarcă pachetul USB (ZIP)'}
        </a>
        <span>{SMART_TV_PACKAGE.fileName} · {formatBytes(SMART_TV_PACKAGE.sizeBytes, locale)}</span>
      </div>

      <dl className="release-facts">
        <ReleaseRow label={locale === 'en' ? 'Application version' : 'Versiunea aplicației'}>{SMART_TV_PACKAGE.version}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'File' : 'Fișier'}>{SMART_TV_PACKAGE.fileName}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'File size' : 'Mărimea fișierului'}>{formatBytes(SMART_TV_PACKAGE.sizeBytes, locale)}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Release date' : 'Data lansării'}>{formatReleaseDate(SMART_TV_PACKAGE.releasedAt, locale)}</ReleaseRow>
        <ReleaseRow label={locale === 'en' ? 'Supported systems' : 'Sisteme acceptate'}>{locale === 'en' ? 'Samsung Smart TV 2013 F-series (Orsay), USB flash drive (FAT32)' : 'Samsung Smart TV 2013 F-series (Orsay), stick USB (FAT32)'}</ReleaseRow>
        <ReleaseRow label="SHA-256"><code className="release-hash">{SMART_TV_PACKAGE.sha256}</code></ReleaseRow>
      </dl>

      <div className="download-instructions">
        <h3>{locale === 'en' ? 'Installation' : 'Instalare'}</h3>
        <ol>
          <li>{locale === 'en' ? 'Format a USB flash drive as FAT32.' : 'Formatează un stick USB ca FAT32.'}</li>
          <li>{locale === 'en' ? 'Extract the ZIP to the USB root. The folder TRILORA must be at the root.' : 'Extrage arhiva ZIP în rădăcina stickului. Folderul TRILORA trebuie să fie în rădăcină.'}</li>
          <li>{locale === 'en' ? 'On the TV: Smart Hub → Apps → More Apps. Insert the USB stick and open TRILORA.' : 'Pe televizor: Smart Hub → Apps → More Apps. Introdu stickul USB și deschide TRILORA.'}</li>
        </ol>
      </div>

      <div className="signing-note">
        <h3>{locale === 'en' ? 'Good to know' : 'De știut'}</h3>
        <ul>
          <li>{locale === 'en' ? 'Only 2013 F-series Orsay TVs are supported. Tizen TVs (2015 and newer) use other apps.' : 'Sunt acceptate doar televizoarele F-series Orsay din 2013. Televizoarele Tizen (2015 și mai noi) folosesc alte aplicații.'}</li>
          <li>{locale === 'en' ? 'USB loading is not an official Samsung install path. Some firmware versions may not load the app. No root or firmware change is used.' : 'Încărcarea de pe USB nu este o metodă oficială Samsung. Unele versiuni de firmware pot să nu încarce aplicația. Nu se folosește root sau modificarea firmware-ului.'}</li>
          <li><a href={SMART_TV_PACKAGE.guide} target="_blank" rel="noreferrer">{locale === 'en' ? 'Open the USB tutorial (pictures)' : 'Deschide tutorialul USB (cu poze)'}</a></li>
        </ul>
      </div>
    </section>
  );
}

export function DownloadsPage() {
  const { locale, t } = useStore();
  const [data, setData] = useState<ReleasesPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest<ReleasesPayload>('/releases', { auth: false })
      .then((payload) => {
        if (!active) return;
        setData(payload);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'release.error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="sheet info-sheet downloads-sheet">
      <InfoHero
        title={locale === 'en' ? 'Download TRILORA' : 'Descarcă TRILORA'}
        kicker={<><a href="#/">{t('nav.home')}</a><span aria-hidden="true">/</span><span>{t('topnav.downloads')}</span></>}
        subtitle={locale === 'en' ? 'Official applications for Android, iOS, Windows and 2013 Samsung Smart TV (USB). A download button appears only when a valid build is published on this server.' : 'Aplicațiile oficiale pentru Android, iOS, Windows și Samsung Smart TV 2013 (USB). Un buton de descărcare apare doar când pe acest server este publicată o versiune validă.'}
        icon="globe"
        variant="green"
      />

      <div className="download-api-note">
        <span><Icon name="info" size={13} /></span>
        <div>
          <strong>{locale === 'en' ? 'One TRILORA account on every device' : 'Un cont TRILORA pe orice dispozitiv'}</strong>
          <p>
            {locale === 'en'
              ? 'The website, Android app and Windows apps talk directly to the same TRILORA Supabase project (https://gsgtjmlaaegvapowklgz.supabase.co). The apps are locked to this server and cannot be changed. Only the public publishable key is used in client code; the secret key stays private. The old Trilulilu servers are never used.'
              : 'Site-ul, aplicația Android și aplicațiile Windows comunică direct cu același proiect Supabase TRILORA (https://gsgtjmlaaegvapowklgz.supabase.co). Aplicațiile sunt blocate pe acest server și nu se pot schimba. În codul clientului se folosește doar cheia publică publishable; cheia secretă rămâne privată. Servere vechi Trilulilu nu sunt folosite niciodată.'}
          </p>
        </div>
      </div>

      {loading && (
        <div className="download-loading">
          <span className="spinner" aria-hidden="true" />
          {locale === 'en' ? 'Loading release information from the TRILORA server…' : 'Se încarcă informațiile despre versiuni de pe serverul TRILORA…'}
        </div>
      )}

      {!loading && error && (
        <div className="download-unavailable" role="alert">
          <strong>{locale === 'en' ? 'Cannot load releases' : 'Nu pot încărca versiunile'}</strong>
          <p>{locale === 'en' ? 'The TRILORA API did not answer, so no download buttons are shown. Start the API server and reload this page.' : 'API-ul TRILORA nu a răspuns, deci nu sunt afișate butoane de descărcare. Pornește serverul API și reîncarcă pagina.'}</p>
          <code>{error}</code>
        </div>
      )}

      {!loading && !error && data && (
        <>
          <div className="download-grid">
            <WindowsCard entry={data.windows} locale={locale} />
            <PlatformCard entry={data.android} kind="android" locale={locale} />
            <PlatformCard entry={data.ios} kind="ios" locale={locale} />
            <SmartTvCard locale={locale} />
          </div>

          <section className="info-card release-history">
            <div className="info-card-head">
              <span className="info-card-icon"><Icon name="list" size={18} /></span>
              <h2>{locale === 'en' ? 'Version history and release notes' : 'Istoricul versiunilor și note de versiune'}</h2>
            </div>
            {data.history.length === 0 && <p>{locale === 'en' ? 'No releases have been published yet.' : 'Nu a fost publicată încă nicio versiune.'}</p>}
            <div className="history-list">
              {data.history.map((release) => (
                <article className="history-item" key={`${release.version}-${release.releasedAt}`}>
                  <div className="history-head">
                    <strong>TRILORA v{release.version}</strong>
                    <span className="history-date">{formatReleaseDate(release.releasedAt, locale)}</span>
                    <span className="history-platforms">{release.platforms.join(' · ')}</span>
                  </div>
                  <ul>
                    {release.notes.map((note, index) => (
                      <li key={index}>{note}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        </>
      )}

      <div className="rules-footer">
        <span>{locale === 'en' ? 'Read the FAQ for installation help, or check the RULES page before you upload and share.' : 'Citește întrebările frecvente pentru ajutor la instalare sau verifică pagina REGULI înainte să încarci și să distribui.'}</span>
        <div className="rules-footer-actions">
          <a className="btn btn-small btn-primary" href="#/faq"><Icon name="info" size={12} /> FAQ</a>
          <a className="btn btn-small btn-ghost" href="#/rules"><Icon name="lock" size={12} /> {t('topnav.rules')}</a>
        </div>
      </div>
    </div>
  );
}
