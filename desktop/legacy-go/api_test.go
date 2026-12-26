package main

import (
	"os"
	"strings"
	"testing"
)

func TestNormalizeAddress(t *testing.T) {
	cases := []struct {
		in, kind, val string
	}{
		{"", "route", "#/"},
		{"#/video", "route", "#/video"},
		{"/members", "route", "#/members"},
		{"trilora://messages", "route", "#/messages"},
		{"home", "route", "#/"},
		{"music", "route", "#/music"},
		{"https://ianrex933464.github.io/trilora-social/#/downloads", "route", "#/downloads"},
		{"https://example.com/page", "url", "https://example.com/page"},
		{"funny cats", "search", "funny cats"},
		{"something", "search", "something"},
	}
	for _, c := range cases {
		kind, val := NormalizeAddress(c.in)
		if kind != c.kind || val != c.val {
			t.Errorf("NormalizeAddress(%q) = (%q, %q), want (%q, %q)", c.in, kind, val, c.kind, c.val)
		}
	}
}

func TestLocAndTabHistory(t *testing.T) {
	loc := ParseLoc("#/messages?to=ana")
	if loc.Path != "/messages" || loc.Get("to") != "ana" {
		t.Fatalf("unexpected loc: %+v", loc)
	}
	if loc.String() != "#/messages?to=ana" {
		t.Fatalf("unexpected string: %s", loc.String())
	}
	if ParseLoc("#/media/abc").Seg(1) != "abc" {
		t.Fatal("media id not parsed")
	}
	tab := NewTab("#/")
	tab.Go("#/video")
	tab.Go("#/music")
	if !tab.Back() || tab.Route != "#/video" {
		t.Fatal("back failed")
	}
	if !tab.Forward() || tab.Route != "#/music" {
		t.Fatal("forward failed")
	}
	tab.Go("#/members")
	if tab.Forward() {
		t.Fatal("forward history must be dropped after a new navigation")
	}
	if got := routeTitleKey("#/account?register=1"); got != "account.register" {
		t.Fatalf("title key = %s", got)
	}
}

func TestStringsHaveBothLanguages(t *testing.T) {
	for key, v := range uiStrings {
		if strings.TrimSpace(v[0]) == "" || strings.TrimSpace(v[1]) == "" {
			t.Errorf("string %q is missing a translation", key)
		}
	}
	if T("ro", "menu.file") != "Fișier" {
		t.Errorf("Romanian diacritics not kept: %q", T("ro", "menu.file"))
	}
}

func TestTextPick(t *testing.T) {
	var txt Text
	if err := txt.UnmarshalJSON([]byte(`{"en":"Hello","ro":"Salut"}`)); err != nil {
		t.Fatal(err)
	}
	if txt.Pick("ro") != "Salut" || txt.Pick("en") != "Hello" {
		t.Fatal("bilingual pick failed")
	}
	if err := txt.UnmarshalJSON([]byte(`"Plain"`)); err != nil || txt.Pick("ro") != "Plain" {
		t.Fatal("plain string fallback failed")
	}
}

func TestSearchState(t *testing.T) {
	st := &State{
		Users: []User{{ID: "u1", Username: "ana", Name: "Ana Pop", Tagline: "muzică"}},
		Posts: []Post{{ID: "p1", UserID: "u1", Text: Text{En: "Hello world", Ro: "Salut lume"}}},
		Media: []Media{{ID: "m1", UserID: "u1", Type: "video", Title: Text{En: "Funny cat", Ro: "Pisică amuzantă"}}},
	}
	u, p, m := SearchState(st, "ana")
	if len(u) != 1 || len(p) != 0 || len(m) != 0 {
		t.Fatalf("user search failed: %d %d %d", len(u), len(p), len(m))
	}
	u, p, m = SearchState(st, "lume")
	if len(u) != 0 || len(p) != 1 || len(m) != 0 {
		t.Fatalf("post search failed: %d %d %d", len(u), len(p), len(m))
	}
	u, p, m = SearchState(st, "PISIC")
	if len(u) != 0 || len(p) != 0 || len(m) != 1 {
		t.Fatalf("media search failed: %d %d %d", len(u), len(p), len(m))
	}
}

func TestLocalizeError(t *testing.T) {
	if got := LocalizeError("ro", errKey("network")); got != "Eroare de rețea. Verifică conexiunea la internet." {
		t.Fatalf("unexpected: %s", got)
	}
	if got := LocalizeError("en", &apiErr{Msg: "Profile not found."}); got != "Profile not found." {
		t.Fatalf("raw message lost: %s", got)
	}
}

// TestLiveBackend talks to the real TRILORA server when TRILORA_LIVE=1.
func TestLiveBackend(t *testing.T) {
	if os.Getenv("TRILORA_LIVE") != "1" {
		t.Skip("set TRILORA_LIVE=1 to run the live backend check")
	}
	st, err := LoadState("")
	if err != nil {
		t.Fatalf("app_state failed: %v", err)
	}
	if len(st.Users) == 0 || len(st.Posts) == 0 {
		t.Fatalf("expected public data from the real server, got %d users, %d posts", len(st.Users), len(st.Posts))
	}
	t.Logf("live app_state: %d users, %d posts, %d media, %d groups", len(st.Users), len(st.Posts), len(st.Media), len(st.Groups))
	// A signed-out RPC must be refused with the sign-in error key.
	err = AddPost("", "hello")
	ae, ok := err.(*apiErr)
	if !ok || ae.Key != "signin" {
		t.Fatalf("expected sign-in error, got %v", err)
	}
}
