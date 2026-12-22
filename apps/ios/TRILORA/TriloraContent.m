#import "TriloraContent.h"

static NSDictionary *TRSection(NSString *title, NSString *body) {
    return [NSDictionary dictionaryWithObjectsAndKeys:title, @"title", body, @"body", nil];
}

NSArray *TRFaqSections(BOOL ro) {
    if (ro) {
        return [NSArray arrayWithObjects:
            TRSection(@"Înregistrare", @"Crearea unui cont este gratuită. Deschide ÎNREGISTRARE / INTRĂ ÎN CONT, alege Creează cont și completează numele de utilizator, numele afișat, emailul și parola (cel puțin șase caractere). Poți folosi și contul demo andrei / trilora2009. Un singur cont funcționează pe site și în ambele aplicații."),
            TRSection(@"Gestionarea contului", @"Pagina de cont arată profilul, verificarea emailului, rolul și starea serverului. Poți modifica numele afișat, descrierea, orașul și culoarea avatarului sau te poți deconecta. Administratorii văd instrumente suplimentare pentru membri. Parolele sunt salvate doar ca hash scrypt cu sare."),
            TRSection(@"Încărcări", @"Membrii conectați pot încărca imagini JPEG, PNG, WebP sau GIF, audio MP3, M4A, OGG sau WAV și video MP4 sau WebM de până la 6 MB. Adaugă titlu, descriere, categorie și durată pentru audio sau video. Fișierele ajung pe serverul TRILORA și apar în feed și pe profil."),
            TRSection(@"Redare media", @"Deschide orice clip pentru o pagină întunecată cu copertă, buton de redare, cronologie, aprecieri, vizualizări, autor, etichete, comentarii și clipuri similare. Audio și video au cronologie după durată; imaginile nu au player."),
            TRSection(@"Profiluri", @"Fiecare membru are un profil cu copertă, avatar rotund, număr de încărcări și urmăritori și încărcările recente. Poți urmări sau nu mai urmări membri din orice clip. Filiala Prieteni arată persoanele pe care le urmărești."),
            TRSection(@"Mesagerie", @"Mesajele rămân pe serverul tău TRILORA. Folosește site-ul TRILORA pentru mesaje private, postări, grupuri și notificări. Aplicațiile mobile folosesc același cont, aceleași încărcări, aprecieri, comentarii și urmăriri."),
            TRSection(@"Instalarea aplicațiilor", @"Pagina DESCĂRCĂRI listează versiunile pentru Android și iOS. Android: descarcă APK-ul, permite instalarea din această sursă dacă Android întreabă, instalează-l, apoi setează adresa API TRILORA în Meniu -> Setări server. iOS: nu se distribuie un IPA semnat fără identitate Apple; compilează codul Objective-C inclus pe un Mac cu Xcode. Nu instala aplicații din surse necunoscute."),
            TRSection(@"Recuperarea parolei", @"Deschide ÎNREGISTRARE / INTRĂ ÎN CONT și alege Ai uitat parola. Introdu emailul contului pentru un token de recuperare, apoi alege o parolă nouă. Când serverul rulează fără furnizor de email, tokenul este afișat pe ecran pentru testare."),
            nil];
    }
    return [NSArray arrayWithObjects:
        TRSection(@"Registration", @"Creating an account is free. Open SIGN UP / LOG IN, choose Create account, and enter a username, display name, email and password (at least six characters). You can also try the demo account andrei / trilora2009. One account works on the website and in both mobile apps."),
        TRSection(@"Account management", @"The account page shows your profile, email verification, role and server status. You can edit your display name, bio, location and avatar colour, or sign out. Administrators see extra member tools. Passwords are stored only as salted scrypt hashes."),
        TRSection(@"Uploads", @"Signed-in members can upload JPEG, PNG, WebP or GIF images, MP3, M4A, OGG or WAV audio, and MP4 or WebM video up to 6 MB. Add a title, description, category and a duration for audio or video. Uploads go to the TRILORA server and appear in the feed and on your profile."),
        TRSection(@"Media playback", @"Open any clip to see a dark detail page with cover art, play control, timeline, likes, views, uploader, tags, comments and similar clips. Audio and video show a timeline of their duration; images have no player."),
        TRSection(@"Profiles", @"Each member has a profile with a cover, round avatar, upload and follower counts, and recent uploads. Follow or unfollow members from any clip. The Friends tab lists the people you follow."),
        TRSection(@"Messaging", @"Messages stay on your TRILORA server. Use the TRILORA website for private messages, posts, groups and notifications. The mobile apps use the same account, uploads, likes, comments and follows."),
        TRSection(@"Application installation", @"The DOWNLOADS page lists Android and iOS builds. Android: download the APK, allow installation from this source if Android asks, install it, then set your TRILORA API URL in Menu -> Server settings. iOS: no signed IPA is distributed without an Apple signing identity; build the included Objective-C source on a Mac with Xcode. Never install apps from unknown sources."),
        TRSection(@"Password recovery", @"Open SIGN UP / LOG IN and choose Forgot your password. Enter your account email to receive a recovery token, then choose a new password. When the server runs without an email provider, the token is shown on screen for testing."),
        nil];
}

NSArray *TRRulesSections(BOOL ro) {
    if (ro) {
        return [NSArray arrayWithObjects:
            TRSection(@"1. Respectă fiecare membru", @"Tratează oamenii așa cum vrei să fii tratat. Hărțuirea, amenințările, discursul de ură, intimidarea și atacurile personale nu sunt permise."),
            TRSection(@"2. Respectă legea și siguranța", @"Nu încărca conținut ilegal, violență explicită, conținut sexual, materiale care exploatează minori sau care promovează automutilarea ori fapte periculoase. Nu distribui viruși, phishing sau fișiere furate."),
            TRSection(@"3. Drepturi de autor", @"Încarcă doar clipuri, muzică și imagini pe care le-ai făcut sau pe care ai dreptul să le folosești. Dă creditul cuvenit. Deținătorii de drepturi pot cere ștergerea, iar administratorii vor elimina materialele semnalate."),
            TRSection(@"4. Confidențialitate", @"Nu publica informații private ale altor persoane: adrese, telefoane, documente sau mesaje private. Emailul tău nu apare în profilurile publice. Parolele sunt hash-uri cu sare. TRILORA nu folosește conturile sau bazele de date Trilulilu original."),
            TRSection(@"5. Fără spam sau abuz", @"Nu umple comentariile sau mesajele, nu trimite reclame repetitive, nu folosi roboți, nu extrage date din API, nu crea conturi false și nu folosi instrumente automatizate pentru vizualizări, aprecieri sau urmăritori."),
            TRSection(@"6. Nume și profiluri", @"Nu te da drept altă persoană, personal TRILORA sau persoane publice. Nu folosi nume, avatare sau descrieri jignitoare. Administratorii pot redenumi sau elimina profilurile care încalcă regula."),
            TRSection(@"7. Moderare", @"Administratorii pot verifica conturi, elimina clipuri, postări, comentarii și mesaje și pot consulta jurnalul de audit. Deciziile de moderare protejează membrii și comunitatea."),
            TRSection(@"8. Semnalări și contestații", @"Dacă găsești conținut abuziv, ilegal sau furat, trimite administratorilor linkul clipului. Dacă nu ești de acord cu o decizie, scrie administratorilor cu numele de utilizator și detalii. Încălcarea repetată poate duce la suspendarea contului."),
            nil];
    }
    return [NSArray arrayWithObjects:
        TRSection(@"1. Respect every member", @"Treat other people as you want to be treated. Harassment, threats, hate speech, bullying and personal attacks are not allowed. Criticism of a clip is fine; attacks on its author are not."),
        TRSection(@"2. Keep it legal and safe", @"Do not upload illegal content, graphic violence, sexual content, material that exploits minors, or content that promotes self-harm or dangerous acts. Do not share malware, phishing links or stolen files."),
        TRSection(@"3. Copyright and ownership", @"Share only clips, music and images that you made or that you have the right to use. Give credit when it is due. Rights holders can ask for removal, and TRILORA administrators will remove reported material."),
        TRSection(@"4. Privacy", @"Do not publish other people's private information such as addresses, phone numbers, documents or private messages. Your email is not shown in public profiles. Passwords are stored as salted hashes. TRILORA does not use the original Trilulilu accounts or databases."),
        TRSection(@"5. No spam or abuse", @"Do not flood comments or messages, send repetitive advertising, run bots, scrape the API, create fake accounts or use automated tools to inflate views, likes or followers."),
        TRSection(@"6. Usernames and profiles", @"Do not impersonate other people, TRILORA staff or public figures. Do not use offensive usernames, avatars or bios. Administrators can rename or remove profiles that break this rule."),
        TRSection(@"7. Moderation", @"Administrators can verify accounts, remove clips, posts, comments and messages, and review the audit log of moderation actions. Moderation decisions protect members and the community."),
        TRSection(@"8. Reporting and appeals", @"If you find abusive, illegal or stolen content, report it to the TRILORA administrators with the link to the clip. If you disagree with a moderation decision, write to the administrators with your username and details. Repeated rule breaking can lead to account suspension."),
        nil];
}
