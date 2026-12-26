package main

import (
	"net/url"
	"os"
	"path/filepath"
	"strings"
)

// Settings are stored in %APPDATA%\TRILORA\settings.ini.
type Settings struct {
	Lang  string // "en" or "ro"
	Theme string // "light", "dark" or "system"
}

func defaultSettings() Settings { return Settings{Lang: "en", Theme: "light"} }

func settingsPath() string {
	base := os.Getenv("APPDATA")
	if base == "" {
		home, _ := os.UserHomeDir()
		base = filepath.Join(home, ".config")
	}
	return filepath.Join(base, "TRILORA", "settings.ini")
}

func LoadSettings() Settings {
	s := defaultSettings()
	data, err := os.ReadFile(settingsPath())
	if err != nil {
		return s
	}
	for _, line := range strings.Split(string(data), "\n") {
		kv := strings.SplitN(strings.TrimSpace(line), "=", 2)
		if len(kv) != 2 {
			continue
		}
		switch strings.TrimSpace(kv[0]) {
		case "lang":
			if v := strings.TrimSpace(kv[1]); v == "ro" || v == "en" {
				s.Lang = v
			}
		case "theme":
			if v := strings.TrimSpace(kv[1]); v == "light" || v == "dark" || v == "system" {
				s.Theme = v
			}
		}
	}
	return s
}

func SaveSettings(s Settings) {
	path := settingsPath()
	if os.MkdirAll(filepath.Dir(path), 0700) != nil {
		return
	}
	_ = os.WriteFile(path, []byte("lang="+s.Lang+"\r\ntheme="+s.Theme+"\r\n"), 0600)
}

// Loc is a parsed in-app location: "#/media/abc?to=x".
type Loc struct {
	Path  string
	Query map[string]string
}

func ParseLoc(route string) Loc {
	route = strings.TrimSpace(route)
	route = strings.TrimPrefix(route, "#")
	if i := strings.Index(route, "?"); i >= 0 {
		q := route[i+1:]
		route = route[:i]
		loc := Loc{Path: normalizePath(route), Query: map[string]string{}}
		if vals, err := url.ParseQuery(q); err == nil {
			for k, v := range vals {
				if len(v) > 0 {
					loc.Query[k] = v[0]
				}
			}
		}
		return loc
	}
	return Loc{Path: normalizePath(route), Query: map[string]string{}}
}

func normalizePath(p string) string {
	p = strings.TrimSpace(p)
	if p == "" || p == "/" {
		return "/"
	}
	if !strings.HasPrefix(p, "/") {
		p = "/" + p
	}
	for strings.Contains(p, "//") {
		p = strings.ReplaceAll(p, "//", "/")
	}
	if len(p) > 1 {
		p = strings.TrimRight(p, "/")
	}
	return p
}

func (l Loc) String() string {
	s := "#" + l.Path
	if len(l.Query) > 0 {
		vals := url.Values{}
		for k, v := range l.Query {
			vals.Set(k, v)
		}
		s += "?" + vals.Encode()
	}
	return s
}

func (l Loc) Get(key string) string {
	if l.Query == nil {
		return ""
	}
	return l.Query[key]
}

func (l Loc) Seg(n int) string {
	parts := strings.Split(strings.Trim(l.Path, "/"), "/")
	if n < len(parts) && parts[0] != "" {
		return parts[n]
	}
	return ""
}

// NormalizeAddress converts address-bar input into an in-app route, an
// external URL, or a search query.
// Returns kind: "route", "url" or "search".
func NormalizeAddress(input string) (kind, value string) {
	in := strings.TrimSpace(input)
	if in == "" {
		return "route", "#/"
	}
	low := strings.ToLower(in)
	if strings.HasPrefix(low, "http://") || strings.HasPrefix(low, "https://") {
		if i := strings.Index(in, "#/"); i >= 0 && strings.Contains(low, "trilora") {
			return "route", "#" + in[i+1:]
		}
		if strings.Contains(low, "trilora-social") || strings.Contains(low, "trilora.local") {
			return "route", "#/"
		}
		return "url", in
	}
	if strings.HasPrefix(low, "trilora://") {
		rest := in[len("trilora://"):]
		if rest == "" || rest == "home" {
			return "route", "#/"
		}
		if strings.HasPrefix(rest, "#") {
			return "route", rest
		}
		return "route", "#/" + strings.TrimLeft(rest, "/")
	}
	if strings.HasPrefix(in, "#/") {
		return "route", in
	}
	if strings.HasPrefix(in, "/") {
		return "route", "#" + in
	}
	k := strings.ToLower(in)
	if strings.Contains(in, " ") || strings.Contains(in, ".") {
		return "search", in
	}
	switch k {
	case "home":
		return "route", "#/"
	case "video", "music", "images", "members", "messages", "communities", "groups", "faq", "downloads", "rules", "notifications", "account", "search":
		if k == "groups" {
			k = "communities"
		}
		return "route", "#/" + k
	}
	if strings.Contains(k, "/") {
		return "route", "#/" + k
	}
	return "search", in
}

// Tab keeps per-tab navigation history and scroll position.
type Tab struct {
	Route   string
	History []string
	Index   int
	Scroll  int
}

func NewTab(route string) *Tab {
	if route == "" {
		route = "#/"
	}
	return &Tab{Route: route, History: []string{route}, Index: 0}
}

func (t *Tab) Go(route string) {
	if route == "" {
		route = "#/"
	}
	t.Route = route
	if t.Index >= 0 && t.Index < len(t.History) && t.History[t.Index] == route {
		t.Scroll = 0
		return
	}
	if t.Index+1 < len(t.History) {
		t.History = t.History[:t.Index+1]
	}
	t.History = append(t.History, route)
	if len(t.History) > 60 {
		t.History = t.History[len(t.History)-60:]
	}
	t.Index = len(t.History) - 1
	t.Scroll = 0
}

func (t *Tab) Back() bool {
	if t.Index <= 0 {
		return false
	}
	t.Index--
	t.Route = t.History[t.Index]
	t.Scroll = 0
	return true
}

func (t *Tab) Forward() bool {
	if t.Index < 0 || t.Index+1 >= len(t.History) {
		return false
	}
	t.Index++
	t.Route = t.History[t.Index]
	t.Scroll = 0
	return true
}

func (t *Tab) Reload() { t.Scroll = 0 }

type Bookmark struct {
	LabelKey string
	Route    string
}

var bookmarks = []Bookmark{
	{"bm.home", "#/"},
	{"bm.video", "#/video"},
	{"bm.music", "#/music"},
	{"bm.images", "#/images"},
	{"bm.members", "#/members"},
	{"bm.messages", "#/messages"},
	{"bm.groups", "#/communities"},
	{"bm.faq", "#/faq"},
	{"bm.downloads", "#/downloads"},
	{"bm.rules", "#/rules"},
}

func routeTitleKey(route string) string {
	loc := ParseLoc(route)
	switch loc.Path {
	case "/":
		return "home.title"
	case "/video":
		return "video.title"
	case "/music":
		return "music.title"
	case "/images":
		return "images.title"
	case "/members":
		return "members.title"
	case "/messages":
		return "messages.title"
	case "/communities":
		return "groups.title"
	case "/notifications":
		return "notifications.title"
	case "/faq":
		return "faq.title"
	case "/downloads":
		return "downloads.title"
	case "/rules":
		return "rules.title"
	case "/account":
		if loc.Get("register") == "1" {
			return "account.register"
		}
		return "account.signin"
	case "/search":
		return "search.title"
	case "/media":
		return "media.title"
	case "/profile":
		if u := loc.Seg(1); u != "" {
			return "@" + u
		}
		return "nav.profile"
	case "/about":
		return "about.title"
	default:
		return "app.title"
	}
}

// SearchState filters people, posts and media locally on the loaded state.
func SearchState(st *State, q string) (users []*User, posts []*Post, media []*Media) {
	q = strings.ToLower(strings.TrimSpace(q))
	if st == nil || q == "" {
		return nil, nil, nil
	}
	for i := range st.Users {
		u := &st.Users[i]
		hay := strings.ToLower(strings.Join([]string{u.Username, u.Name, u.Tagline, u.Bio.En, u.Bio.Ro, u.Location}, " "))
		if strings.Contains(hay, q) {
			users = append(users, u)
		}
	}
	for i := range st.Posts {
		p := &st.Posts[i]
		if strings.Contains(strings.ToLower(p.Text.En+" "+p.Text.Ro), q) {
			posts = append(posts, p)
		}
	}
	for i := range st.Media {
		m := &st.Media[i]
		hay := strings.ToLower(strings.Join([]string{m.Title.En, m.Title.Ro, m.Description.En, m.Description.Ro, m.Category, strings.Join(m.Tags, " ")}, " "))
		if strings.Contains(hay, q) {
			media = append(media, m)
		}
	}
	return
}
