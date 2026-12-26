package main

import (
	"fmt"
	"strings"
)

// uiStrings maps a key to [English, Romanian]. Both desktop builds use the
// same keys and the same text (see desktop/shared-api/ui-strings.json).
var uiStrings = map[string][2]string{
	"app.title": {"TRILORA", "TRILORA"},

	"menu.file":           {"File", "Fișier"},
	"menu.edit":           {"Edit", "Editare"},
	"menu.view":           {"View", "Afișare"},
	"menu.history":        {"History", "Istoric"},
	"menu.bookmarks":      {"Bookmarks", "Favorite"},
	"menu.tools":          {"Tools", "Unelte"},
	"menu.help":           {"Help", "Ajutor"},
	"menu.newtab":         {"New Tab", "Filă nouă"},
	"menu.closetab":       {"Close Tab", "Închide fila"},
	"menu.signin":         {"Sign In…", "Autentificare…"},
	"menu.signout":        {"Sign Out", "Deconectare"},
	"menu.exit":           {"Exit", "Ieșire"},
	"menu.copyaddr":       {"Copy Address", "Copiază adresa"},
	"menu.focussearch":    {"Search…", "Căutare…"},
	"menu.back":           {"Back", "Înapoi"},
	"menu.forward":        {"Forward", "Înainte"},
	"menu.reload":         {"Reload", "Reîncarcă"},
	"menu.home":           {"Home", "Acasă"},
	"menu.theme":          {"Theme", "Temă"},
	"menu.theme.light":    {"Light", "Luminos"},
	"menu.theme.dark":     {"Dark", "Întunecat"},
	"menu.theme.system":   {"System", "Sistem"},
	"menu.lang":           {"Language", "Limbă"},
	"menu.lang.en":        {"English", "English"},
	"menu.lang.ro":        {"Română", "Română"},
	"menu.about":          {"About TRILORA", "Despre TRILORA"},
	"menu.site":           {"Open TRILORA Website", "Deschide site-ul TRILORA"},
	"menu.settings":       {"Open TRILORA Folder", "Deschide dosarul TRILORA"},

	"toolbar.back":   {"Back", "Înapoi"},
	"toolbar.fwd":    {"Forward", "Înainte"},
	"toolbar.reload": {"Reload", "Reîncarcă"},
	"toolbar.home":   {"Home", "Acasă"},
	"toolbar.go":     {"Go", "Mergi"},
	"toolbar.search": {"Search", "Caută"},
	"ph.address":     {"Address", "Adresă"},
	"ph.search":      {"Search TRILORA", "Caută pe TRILORA"},

	"bm.home":      {"Home", "Acasă"},
	"bm.video":     {"Video", "Video"},
	"bm.music":     {"Music", "Muzică"},
	"bm.images":    {"Images", "Imagini"},
	"bm.members":   {"Members", "Membri"},
	"bm.messages":  {"Messages", "Mesaje"},
	"bm.groups":    {"Communities", "Comunități"},
	"bm.faq":       {"FAQ", "Întrebări"},
	"bm.downloads": {"Downloads", "Descărcări"},
	"bm.rules":     {"Rules", "Reguli"},

	"nav.home":          {"Home", "Acasă"},
	"nav.video":         {"Video", "Video"},
	"nav.music":         {"Music", "Muzică"},
	"nav.images":        {"Images", "Imagini"},
	"nav.members":       {"Members", "Membri"},
	"nav.messages":      {"Messages", "Mesaje"},
	"nav.groups":        {"Communities", "Comunități"},
	"nav.notifications": {"Notifications", "Notificări"},
	"nav.faq":           {"FAQ", "Întrebări"},
	"nav.downloads":     {"Downloads", "Descărcări"},
	"nav.rules":         {"Rules", "Reguli"},
	"nav.account":       {"Account", "Cont"},
	"nav.search":        {"Search", "Căutare"},
	"nav.profile":       {"Profile", "Profil"},

	"status.loading":        {"Loading…", "Se încarcă…"},
	"status.ready":          {"Done", "Gata"},
	"status.signed":         {"Signed in as @%s", "Conectat ca @%s"},
	"status.guest":          {"Not signed in", "Neconectat"},
	"status.posted":         {"Post published.", "Postarea a fost publicată."},
	"status.commented":      {"Comment posted.", "Comentariul a fost trimis."},
	"status.followed":       {"You follow @%s", "Urmărești @%s"},
	"status.unfollowed":     {"You no longer follow @%s", "Nu mai urmărești @%s"},
	"status.joined":         {"Joined community.", "Te-ai alăturat comunității."},
	"status.left":           {"Left community.", "Ai părăsit comunitatea."},
	"status.message_sent":   {"Message sent.", "Mesajul a fost trimis."},
	"status.marked":         {"Marked as read.", "Marcat ca citit."},
	"status.signed_in":      {"Welcome, %s!", "Bine ai venit, %s!"},
	"status.signed_out":     {"Signed out.", "Te-ai deconectat."},
	"status.account_created": {"Account created.", "Contul a fost creat."},
	"status.loaded":         {"Data updated.", "Date actualizate."},
	"status.theme":          {"Theme changed.", "Tema a fost schimbată."},
	"status.lang":           {"Language changed.", "Limba a fost schimbată."},

	"err.bad_credentials":   {"Wrong username or password.", "Nume de utilizator sau parolă greșită."},
	"err.in_use":            {"That email or username is already in use.", "Acest email sau nume de utilizator este deja folosit."},
	"err.username_taken":    {"That username is already taken.", "Acest nume de utilizator este deja luat."},
	"err.rate_limit":        {"Too many attempts. Try again in a few minutes.", "Prea multe încercări. Încearcă din nou peste câteva minute."},
	"err.signin":            {"Sign in to continue.", "Autentifică-te pentru a continua."},
	"err.network":           {"Network error. Check your internet connection.", "Eroare de rețea. Verifică conexiunea la internet."},
	"err.server":            {"Server error (%s).", "Eroare de server (%s)."},
	"err.generic":           {"Unknown error.", "Eroare necunoscută."},
	"err.session":           {"The server did not return a session.", "Serverul nu a trimis o sesiune."},
	"err.unexpected":        {"The server returned an unexpected response.", "Serverul a trimis un răspuns neașteptat."},
	"err.fields":            {"Fill in all required fields.", "Completează toate câmpurile obligatorii."},
	"err.username_rule":     {"Use 3–20 letters, numbers or underscores for the username.", "Folosește 3–20 de litere, cifre sau linii de subliniere pentru numele de utilizator."},
	"err.email_rule":        {"Enter a valid email address.", "Introdu o adresă de email validă."},
	"err.pass_short":        {"Password must have at least 6 characters.", "Parola trebuie să aibă cel puțin 6 caractere."},
	"err.pass_match":        {"Passwords do not match.", "Parolele nu coincid."},
	"err.login_fields":      {"Enter your username or email and your password.", "Introdu numele de utilizator sau emailul și parola."},
	"err.confirm_email":     {"Account created. Check your email to confirm it, then sign in.", "Cont creat. Verifică emailul pentru confirmare, apoi autentifică-te."},
	"err.post_empty":        {"Write something first.", "Scrie mai întâi ceva."},
	"err.comment_empty":     {"Write a comment first.", "Scrie mai întâi un comentariu."},
	"err.message_empty":     {"Write a message first.", "Scrie mai întâi un mesaj."},
	"err.recipient_required": {"Enter the username of the person you want to write to.", "Introdu numele de utilizator al persoanei căreia îi scrii."},
	"err.follow_self":       {"You cannot follow yourself.", "Nu te poți urmări pe tine."},
	"err.message_self":      {"You cannot message yourself.", "Nu îți poți trimite mesaje."},
	"err.profile_not_found": {"Profile not found.", "Profilul nu a fost găsit."},

	"common.like":         {"Like", "Îmi place"},
	"common.unlike":       {"Unlike", "Nu-mi mai place"},
	"common.likes":        {"likes", "aprecieri"},
	"common.send":         {"Send", "Trimite"},
	"common.post":         {"Post", "Publică"},
	"common.follow":       {"Follow", "Urmărește"},
	"common.unfollow":     {"Unfollow", "Nu mai urmări"},
	"common.join":         {"Join", "Alătură-te"},
	"common.leave":        {"Leave", "Părăsește"},
	"common.signin":       {"Sign in", "Autentificare"},
	"common.signout":      {"Sign out", "Deconectare"},
	"common.register":     {"Create account", "Creează cont"},
	"common.open":         {"Open in browser", "Deschide în browser"},
	"common.members":      {"members", "membri"},
	"common.views":        {"views", "vizualizări"},
	"common.by":           {"by", "de"},
	"common.joined":       {"Joined", "Înscris"},
	"common.back_home":    {"Back to Home", "Înapoi la Acasă"},
	"common.back_members": {"Back to Members", "Înapoi la Membri"},
	"common.mark_read":    {"Mark as read", "Marchează ca citit"},
	"common.mark_all":     {"Mark all as read", "Marchează tot ca citit"},
	"common.posts":        {"Posts", "Postări"},
	"common.followers":    {"Followers", "Urmăritori"},
	"common.following":    {"Following", "Urmărești"},
	"common.about":        {"About", "Despre"},
	"common.browse":       {"Browse", "Navighează"},
	"common.community":    {"Community", "Comunitate"},

	"home.title":             {"Home", "Acasă"},
	"home.sub":               {"Welcome to TRILORA, the classic social network.", "Bine ai venit pe TRILORA, rețeaua socială clasică."},
	"home.feed":              {"Latest posts", "Ultimele postări"},
	"home.composer":          {"Share something with the community", "Împărtășește ceva cu comunitatea"},
	"home.composer_ph":       {"What's on your mind?", "La ce te gândești?"},
	"home.guest_post":        {"Sign in to post, like and comment.", "Autentifică-te pentru a publica, aprecia și comenta."},
	"home.empty":             {"No posts yet. Write the first one!", "Încă nu există postări. Scrie prima!"},
	"home.welcome_title":     {"Welcome, %s!", "Bine ai venit, %s!"},
	"home.welcome_guest":     {"Welcome to TRILORA", "Bine ai venit pe TRILORA"},
	"home.welcome_guest_text": {"Join the community to post, comment, follow members and send messages.", "Alătură-te comunității pentru a publica, comenta, urmări membri și trimite mesaje."},
	"home.about_text":        {"TRILORA is a classic social network for videos, music, images and friends.", "TRILORA este o rețea socială clasică pentru videoclipuri, muzică, imagini și prieteni."},
	"home.stat_members":      {"Members", "Membri"},
	"home.stat_posts":        {"Posts", "Postări"},
	"home.stat_media":        {"Media items", "Elemente media"},

	"video.title":  {"Video", "Video"},
	"video.sub":    {"Videos shared by the TRILORA community", "Videoclipuri împărtășite de comunitatea TRILORA"},
	"video.empty":  {"No videos yet.", "Încă nu există videoclipuri."},
	"music.title":  {"Music", "Muzică"},
	"music.sub":    {"Music shared by the TRILORA community", "Muzică împărtășită de comunitatea TRILORA"},
	"music.empty":  {"No music yet.", "Încă nu există muzică."},
	"images.title": {"Images", "Imagini"},
	"images.sub":   {"Images shared by the TRILORA community", "Imagini împărtășite de comunitatea TRILORA"},
	"images.empty": {"No images yet.", "Încă nu există imagini."},

	"media.title":         {"Media", "Media"},
	"media.type.video":    {"VIDEO", "VIDEO"},
	"media.type.music":    {"MUSIC", "MUZICĂ"},
	"media.type.image":    {"IMAGE", "IMAGINE"},
	"media.description":   {"Description", "Descriere"},
	"media.no_file":       {"This item has no file link.", "Acest element nu are un link de fișier."},
	"media.comment_ph":    {"Write a comment…", "Scrie un comentariu…"},
	"media.guest_comment": {"Sign in to comment.", "Autentifică-te pentru a comenta."},
	"media.no_comments":   {"No comments yet.", "Încă nu există comentarii."},
	"media.category":      {"Category", "Categorie"},
	"media.comments":      {"Comments", "Comentarii"},

	"page.not_found":      {"Page not found", "Pagina nu a fost găsită"},
	"page.not_found_text": {"There is no TRILORA page at this address:", "Nu există nicio pagină TRILORA la această adresă:"},

	"common.download": {"Download", "Descarcă"},
	"messages.you":    {"You", "Tu"},

	"members.title":  {"Members", "Membri"},
	"members.sub":    {"People on TRILORA", "Oameni pe TRILORA"},
	"members.empty":  {"No members found.", "Nu s-a găsit niciun membru."},
	"members.view":   {"View profile", "Vezi profilul"},

	"profile.member_since": {"Member since", "Membru din"},
	"profile.send_message": {"Send message", "Trimite mesaj"},
	"profile.self":         {"This is you.", "Acesta ești tu."},
	"profile.no_posts":     {"No posts yet.", "Încă nu există postări."},
	"profile.not_found":    {"Profile not found.", "Profilul nu a fost găsit."},
	"profile.bio":          {"No bio yet.", "Încă nu există o descriere."},

	"messages.title":         {"Messages", "Mesaje"},
	"messages.sub":           {"Private conversations", "Conversații private"},
	"messages.guest":         {"Sign in to read and send messages.", "Autentifică-te pentru a citi și trimite mesaje."},
	"messages.conversations": {"Conversations", "Conversații"},
	"messages.empty":         {"No conversations yet.", "Încă nu există conversații."},
	"messages.recipient":     {"To (username)", "Către (nume de utilizator)"},
	"messages.recipient_ph":  {"Username", "Nume de utilizator"},
	"messages.message_ph":    {"Write a message…", "Scrie un mesaj…"},
	"messages.pick":          {"Pick a conversation or write to a member.", "Alege o conversație sau scrie unui membru."},
	"messages.with":          {"Conversation with %s", "Conversație cu %s"},
	"messages.unread":        {"unread", "necitite"},
	"messages.none_with":     {"No messages with this member yet.", "Încă nu există mesaje cu acest membru."},

	"groups.title": {"Communities", "Comunități"},
	"groups.sub":   {"Groups on TRILORA", "Grupuri pe TRILORA"},
	"groups.empty": {"No communities yet.", "Încă nu există comunități."},

	"notifications.title": {"Notifications", "Notificări"},
	"notifications.empty": {"No notifications yet.", "Încă nu există notificări."},
	"notifications.guest": {"Sign in to see notifications.", "Autentifică-te pentru a vedea notificările."},

	"search.title":  {"Search", "Căutare"},
	"search.results": {"Results for \u201c%s\u201d", "Rezultate pentru „%s”"},
	"search.empty":  {"No results.", "Niciun rezultat."},
	"search.hint":   {"Type a word in the search box and press Enter or click Search.", "Scrie un cuvânt în caseta de căutare și apasă Enter sau Caută."},
	"search.people": {"People", "Persoane"},
	"search.posts":  {"Posts", "Postări"},
	"search.media":  {"Media", "Media"},

	"faq.title":       {"Frequently asked questions", "Întrebări frecvente"},
	"downloads.title": {"Downloads", "Descărcări"},
	"downloads.sub":   {"Official TRILORA Desktop builds for Windows.", "Versiunile oficiale TRILORA Desktop pentru Windows."},
	"downloads.note":  {"Builds open in your browser. Install TRILORA Setup, or download a portable EXE and run it directly.", "Versiunile se deschid în browser. Instalează TRILORA Setup sau descarcă un EXE portabil și rulează-l direct."},
	"downloads.page":  {"Open the downloads page", "Deschide pagina de descărcări"},
	"downloads.setup": {"TRILORA Setup (all versions)", "TRILORA Setup (toate versiunile)"},
	"downloads.win7x86": {"Windows 7/8/8.1 — 32-bit (Go)", "Windows 7/8/8.1 — 32 biți (Go)"},
	"downloads.win7x64": {"Windows 7/8/8.1 — 64-bit (Go)", "Windows 7/8/8.1 — 64 biți (Go)"},
	"downloads.win10": {"Windows 10/11 — 64-bit (Rust)", "Windows 10/11 — 64 biți (Rust)"},

	"rules.title": {"Community rules", "Reguli ale comunității"},

	"account.signin":       {"Sign in to TRILORA", "Autentificare pe TRILORA"},
	"account.register":     {"Create your account", "Creează-ți contul"},
	"account.identifier":   {"Username or email", "Nume de utilizator sau email"},
	"account.username":     {"Username", "Nume de utilizator"},
	"account.name":         {"Display name", "Nume afișat"},
	"account.email":        {"Email", "Email"},
	"account.password":     {"Password", "Parolă"},
	"account.confirm":      {"Confirm password", "Confirmă parola"},
	"account.no_account":   {"New to TRILORA? Create an account", "Ești nou pe TRILORA? Creează un cont"},
	"account.have_account": {"Already a member? Sign in", "Ai deja cont? Autentifică-te"},
	"account.signed_in":    {"You are signed in as %s (@%s).", "Ești autentificat ca %s (@%s)."},
	"account.view_profile": {"View my profile", "Vezi profilul meu"},

	"about.title":   {"About TRILORA Desktop", "Despre TRILORA Desktop"},
	"about.go":      {"TRILORA Desktop %s — classic browser edition for Windows 7, 8 and 8.1. Built with Go.", "TRILORA Desktop %s — ediția clasică de browser pentru Windows 7, 8 și 8.1. Construită cu Go."},
	"about.rust":    {"TRILORA Desktop %s — classic browser edition for Windows 10 and 11. Built with Rust.", "TRILORA Desktop %s — ediția clasică de browser pentru Windows 10 și 11. Construită cu Rust."},
	"about.backend": {"Backend: official TRILORA server (Supabase).", "Backend: serverul oficial TRILORA (Supabase)."},
	"about.note":    {"No WebView2 or browser engine is used. Pages are drawn with native Windows controls.", "Nu se folosește WebView2 sau un motor de browser. Paginile sunt desenate cu controale native Windows."},

	"theme.light":  {"Light", "Luminos"},
	"theme.dark":   {"Dark", "Întunecat"},
	"theme.system": {"System", "Sistem"},
}

// T returns the UI string for a key in the given language.
func T(lang, key string) string {
	v, ok := uiStrings[key]
	if !ok {
		return key
	}
	if lang == "ro" {
		return v[1]
	}
	return v[0]
}

// TF formats a UI string with arguments.
func TF(lang, key string, args ...any) string {
	return fmt.Sprintf(T(lang, key), args...)
}

// LocalizeError converts an API error into text in the selected language.
func LocalizeError(lang string, err error) string {
	if err == nil {
		return ""
	}
	if ae, ok := err.(*apiErr); ok {
		if ae.Key != "" {
			if ae.Key == "server" {
				return TF(lang, "err.server", ae.Msg)
			}
			if _, found := uiStrings["err."+ae.Key]; found {
				return T(lang, "err."+ae.Key)
			}
			if ae.Msg != "" {
				return ae.Msg
			}
		}
		if ae.Msg != "" {
			return ae.Msg
		}
	}
	return err.Error()
}

type faqEntry struct{ Q, A [2]string }

func faqEntries(lang string) []faqEntry {
	_ = lang
	all := []faqEntry{
		{
			Q: [2]string{"What is TRILORA?", "Ce este TRILORA?"},
			A: [2]string{"TRILORA is a social network for sharing videos, music, images and posts with friends.", "TRILORA este o rețea socială pentru a împărtăși videoclipuri, muzică, imagini și postări cu prietenii."},
		},
		{
			Q: [2]string{"Do I need an account?", "Am nevoie de cont?"},
			A: [2]string{"You can browse without an account. Sign in to post, like, comment, follow members and send messages.", "Poți naviga fără cont. Autentifică-te pentru a publica, aprecia, comenta, urmări membri și trimite mesaje."},
		},
		{
			Q: [2]string{"Which Windows versions are supported?", "Ce versiuni de Windows sunt acceptate?"},
			A: [2]string{"The Go build is for Windows 7 SP1, 8 and 8.1 (32-bit and 64-bit). The Rust build is for Windows 10 and 11 (64-bit).", "Versiunea Go este pentru Windows 7 SP1, 8 și 8.1 (32 și 64 biți). Versiunea Rust este pentru Windows 10 și 11 (64 biți)."},
		},
		{
			Q: [2]string{"Does the desktop app use a browser engine?", "Aplicația desktop folosește un motor de browser?"},
			A: [2]string{"No. TRILORA Desktop draws its classic browser interface with native Windows controls and talks directly to the TRILORA server.", "Nu. TRILORA Desktop își desenează interfața clasică de browser cu controale native Windows și comunică direct cu serverul TRILORA."},
		},
		{
			Q: [2]string{"Why do pages look different from the website?", "De ce paginile arată diferit față de site?"},
			A: [2]string{"The desktop app renders TRILORA pages in a native 2009 browser style so it can run on Windows 7 without WebView2.", "Aplicația desktop redă paginile TRILORA într-un stil nativ de browser din 2009, ca să ruleze pe Windows 7 fără WebView2."},
		},
	}
	return all
}

func faqText(e faqEntry, lang string) (string, string) {
	if lang == "ro" {
		return e.Q[1], e.A[1]
	}
	return e.Q[0], e.A[0]
}

func ruleList(lang string) []string {
	if lang == "ro" {
		return []string{
			"Fii respectuos. Fără insulte, amenințări sau hărțuire.",
			"Publică doar conținut pe care ai dreptul să îl distribui.",
			"Fără spam, înșelătorii sau linkuri periculoase.",
			"Fără conținut pentru adulți, violență sau ură.",
			"Raportează problemele echipei TRILORA.",
			"Protejează-ți parola și nu o împărtăși nimănui.",
		}
	}
	return []string{
		"Be respectful. No insults, threats or harassment.",
		"Post only content that you have the right to share.",
		"No spam, scams or dangerous links.",
		"No adult content, violence or hate.",
		"Report problems to the TRILORA team.",
		"Protect your password and never share it.",
	}
}

func downloadEntries(lang string) []struct {
	LabelKey string
	File     string
} {
	return []struct {
		LabelKey string
		File     string
	}{
		{"downloads.setup", "TRILORA-Setup.exe"},
		{"downloads.win7x86", "TRILORA-Windows7-x86.exe"},
		{"downloads.win7x64", "TRILORA-Windows7-x64.exe"},
		{"downloads.win10", "TRILORA-Windows10-11-x64.exe"},
	}
}

func truncate(s string, max int) string {
	r := []rune(strings.TrimSpace(s))
	if len(r) <= max {
		return string(r)
	}
	if max <= 1 {
		return ""
	}
	return string(r[:max-1]) + "…"
}
