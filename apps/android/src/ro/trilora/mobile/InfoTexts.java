package ro.trilora.mobile;

/** Localized text for the native FAQ and Rules screens. */
public final class InfoTexts {
    private InfoTexts() {
    }

    private static final String[][] FAQ_EN = new String[][]{
        {"Registration", "Creating an account is free. Open SIGN UP / LOG IN, choose Create account, and enter a username, display name, email and password (at least six characters). You can also try the demo account andrei / trilora2009 on this server. One account works on the website and in both mobile apps."},
        {"Account management", "The account page shows your profile, email verification, role and server status. You can edit your display name, bio, location and avatar colour, or sign out. Administrators see extra tools for member verification. Passwords are stored only as salted scrypt hashes."},
        {"Uploads", "Signed-in members can upload JPEG, PNG, WebP or GIF images, MP3, M4A, OGG or WAV audio, and MP4 or WebM video up to 6 MB. Add a title, description, category and a duration for audio or video. Uploads go to the TRILORA server and appear in the feed and on your profile."},
        {"Media playback", "Open any clip to see a dark detail page with cover art, a play control, timeline, likes, views, uploader, tags, comments and similar clips. Audio and video show a timeline of their duration; images have no player. On the website, playback uses the original media URL or a timed preview."},
        {"Profiles", "Each member has a profile with a cover, round avatar, upload and follower counts, and recent uploads. Follow or unfollow members from any clip. The Friends tab lists the people you follow. Tapping a friend opens their profile."},
        {"Messaging", "Messages stay on your TRILORA server. Use the TRILORA website to read and send private messages, create posts, join groups and see notifications. The mobile apps use the same account, uploads, likes and comments."},
        {"Application installation", "The DOWNLOADS page lists Android and iOS builds. Android: download the APK, allow installation from this source if Android asks, install it, then set your TRILORA API URL in MENU -> Server settings. iOS: no signed IPA is distributed without an Apple signing identity; build the included Objective-C source on a Mac with Xcode. Never install apps from unknown sources."},
        {"Password recovery", "Open SIGN UP / LOG IN and choose Forgot your password. Enter your account email to receive a recovery token, then choose a new password. When the server runs without an email provider, the token is shown on screen for testing. Sessions on other devices stay valid until they expire."}
    };

    private static final String[][] FAQ_RO = new String[][]{
        {"Înregistrare", "Crearea unui cont este gratuită. Deschide ÎNREGISTRARE / INTRĂ ÎN CONT, alege Creează cont și completează numele de utilizator, numele afișat, emailul și parola (cel puțin șase caractere). Poți folosi și contul demo andrei / trilora2009 pe acest server. Un singur cont funcționează pe site și în ambele aplicații."},
        {"Gestionarea contului", "Pagina de cont arată profilul, verificarea emailului, rolul și starea serverului. Poți modifica numele afișat, descrierea, orașul și culoarea avatarului sau te poți deconecta. Administratorii văd instrumente suplimentare pentru verificarea membrilor. Parolele sunt salvate doar ca hash scrypt cu sare."},
        {"Încărcări", "Membrii conectați pot încărca imagini JPEG, PNG, WebP sau GIF, audio MP3, M4A, OGG sau WAV și video MP4 sau WebM de până la 6 MB. Adaugă un titlu, o descriere, o categorie și durata pentru audio sau video. Fișierele ajung pe serverul TRILORA și apar în feed și pe profilul tău."},
        {"Redare media", "Deschide orice clip pentru a vedea o pagină întunecată cu copertă, buton de redare, cronologie, aprecieri, vizualizări, autor, etichete, comentarii și clipuri similare. Audio și video au cronologie după durată; imaginile nu au player. Pe site, redarea folosește adresa originală a fișierului sau o previzualizare cronometrată."},
        {"Profiluri", "Fiecare membru are un profil cu copertă, avatar rotund, număr de încărcări și urmăritori și încărcările recente. Poți urmări sau nu mai urmări membri din orice clip. Filiala Prieteni arată persoanele pe care le urmărești. Atingerea unui prieten deschide profilul lui."},
        {"Mesagerie", "Mesajele rămân pe serverul tău TRILORA. Folosește site-ul TRILORA pentru a citi și trimite mesaje private, a crea postări, a intra în grupuri și a vedea notificări. Aplicațiile mobile folosesc același cont, aceleași încărcări, aprecieri și comentarii."},
        {"Instalarea aplicațiilor", "Pagina DESCĂRCĂRI listează versiunile pentru Android și iOS. Android: descarcă APK-ul, permite instalarea din această sursă dacă Android întreabă, instalează-l, apoi setează adresa API TRILORA în MENIU -> Setări server. iOS: nu se distribuie un IPA semnat fără identitate Apple; compilează codul Objective-C inclus pe un Mac cu Xcode. Nu instala aplicații din surse necunoscute."},
        {"Recuperarea parolei", "Deschide ÎNREGISTRARE / INTRĂ ÎN CONT și alege Ai uitat parola. Introdu emailul contului pentru a primi un token de recuperare, apoi alege o parolă nouă. Când serverul rulează fără furnizor de email, tokenul este afișat pe ecran pentru testare. Sesiunile de pe alte dispozitive rămân valide până expiră."}
    };

    private static final String[][] RULES_EN = new String[][]{
        {"1. Respect every member", "Treat other people as you want to be treated. Harassment, threats, hate speech, bullying and personal attacks are not allowed. Criticism of a clip is fine; attacks on its author are not."},
        {"2. Keep it legal and safe", "Do not upload illegal content, graphic violence, sexual content, content that exploits minors, or material that promotes self-harm or dangerous acts. Do not share malware, phishing links or stolen files."},
        {"3. Copyright and ownership", "Share only clips, music and images that you made or that you have the right to use. Give credit when it is due. Rights holders can ask for removal, and TRILORA administrators will remove reported material."},
        {"4. Privacy", "Do not publish other people's private information such as home addresses, phone numbers, documents or private messages. Your email is not shown in public profiles. Passwords are stored as salted hashes. TRILORA does not use the original Trilulilu accounts or databases."},
        {"5. No spam or abuse", "Do not flood comments or messages, send repetitive advertising, run bots, scrape the API, create fake accounts or use automated tools to inflate views, likes or followers."},
        {"6. Usernames and profiles", "Do not impersonate other people, TRILORA staff or public figures. Do not use offensive usernames, avatars or bios. Administrators can rename or remove profiles that break this rule."},
        {"7. Moderation", "Administrators can verify accounts, remove clips, posts, comments and messages, and review the audit log of moderation actions. Moderation decisions are made to protect members and the community."},
        {"8. Reporting and appeals", "If you find abusive, illegal or stolen content, report it to the TRILORA administrators with the link to the clip. If you disagree with a moderation decision, write to the administrators with your username and the details. Repeated rule breaking can lead to account suspension."}
    };

    private static final String[][] RULES_RO = new String[][]{
        {"1. Respectă fiecare membru", "Tratează oamenii așa cum vrei să fii tratat. Hărțuirea, amenințările, discursul de ură, intimidarea și atacurile personale nu sunt permise. Poți critica un clip; nu ataca autorul lui."},
        {"2. Respectă legea și siguranța", "Nu încărca conținut ilegal, violență explicită, conținut sexual, materiale care exploatează minori sau care promovează automutilarea ori fapte periculoase. Nu distribui viruși, linkuri de phishing sau fișiere furate."},
        {"3. Drepturi de autor", "Încarcă doar clipuri, muzică și imagini pe care le-ai făcut sau pe care ai dreptul să le folosești. Dă creditul cuvenit. Deținătorii de drepturi pot cere ștergerea, iar administratorii TRILORA vor elimina materialele semnalate."},
        {"4. Confidențialitate", "Nu publica informații private ale altor persoane: adrese, numere de telefon, documente sau mesaje private. Emailul tău nu apare în profilurile publice. Parolele sunt salvate ca hash cu sare. TRILORA nu folosește conturile sau bazele de date ale Trilulilu original."},
        {"5. Fără spam sau abuz", "Nu umple comentariile sau mesajele, nu trimite reclame repetitive, nu folosi roboți, nu extrage date din API, nu crea conturi false și nu folosi instrumente automatizate pentru a crește vizualizările, aprecierile sau urmăritorii."},
        {"6. Nume de utilizator și profiluri", "Nu te da drept altă persoană, personal TRILORA sau persoane publice. Nu folosi nume, avatare sau descrieri jignitoare. Administratorii pot redenumi sau elimina profilurile care încalcă această regulă."},
        {"7. Moderare", "Administratorii pot verifica conturi, elimina clipuri, postări, comentarii și mesaje și pot consulta jurnalul de audit al acțiunilor de moderare. Deciziile de moderare protejează membrii și comunitatea."},
        {"8. Semnalări și contestații", "Dacă găsești conținut abuziv, ilegal sau furat, trimite administratorilor TRILORA linkul clipului. Dacă nu ești de acord cu o decizie de moderare, scrie administratorilor cu numele de utilizator și detalii. Încălcarea repetată a regulilor poate duce la suspendarea contului."}
    };

    public static String[][] faq(boolean ro) {
        return ro ? FAQ_RO : FAQ_EN;
    }

    public static String[][] rules(boolean ro) {
        return ro ? RULES_RO : RULES_EN;
    }
}
