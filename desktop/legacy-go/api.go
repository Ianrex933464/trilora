package main

import (
	"crypto/tls"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

// Shared TRILORA backend constants. The publishable key is a public client key.
const (
	SupabaseURL  = "https://gsgtjmlaaegvapowklgz.supabase.co"
	APIKey       = "sb_publishable_IEWiOrrPh44vCDyKGwZpIg_QUir0CT0"
	AppVersion   = "2.0.0"
	SiteURL      = "https://ianrex933464.github.io/trilora-social/"
	DownloadBase = SiteURL + "downloads/windows/"
	UserAgentGo  = "TRILORA-Desktop/2.0.0 (Go; Windows 7/8/8.1)"
)

// The Go app uses its own TLS stack (crypto/tls), not the Windows Schannel
// defaults, so Windows 7 SP1 can negotiate TLS 1.2 with ECDHE-GCM.
var httpClient = &http.Client{
	Timeout: 30 * time.Second,
	Transport: &http.Transport{
		TLSClientConfig: &tls.Config{MinVersion: tls.VersionTLS12},
		Proxy:           http.ProxyFromEnvironment,
	},
}

// Text is a bilingual server string: {"en": "...", "ro": "..."}.
type Text struct {
	En string `json:"en"`
	Ro string `json:"ro"`
}

// UnmarshalJSON accepts both {"en","ro"} objects and plain strings.
func (t *Text) UnmarshalJSON(b []byte) error {
	var s string
	if json.Unmarshal(b, &s) == nil {
		*t = Text{En: s, Ro: s}
		return nil
	}
	var raw struct {
		En string `json:"en"`
		Ro string `json:"ro"`
	}
	if json.Unmarshal(b, &raw) != nil {
		*t = Text{}
		return nil
	}
	*t = Text{En: raw.En, Ro: raw.Ro}
	return nil
}

func (t Text) Pick(lang string) string {
	if lang == "ro" {
		if s := strings.TrimSpace(t.Ro); s != "" {
			return s
		}
	}
	if s := strings.TrimSpace(t.En); s != "" {
		return s
	}
	return strings.TrimSpace(t.Ro)
}

type User struct {
	ID        string   `json:"id"`
	Username  string   `json:"username"`
	Name      string   `json:"name"`
	Bio       Text     `json:"bio"`
	Color     string   `json:"color"`
	Location  string   `json:"location"`
	Joined    string   `json:"joined"`
	Verified  bool     `json:"verified"`
	Role      string   `json:"role"`
	VIP       bool     `json:"vip"`
	AvatarURL string   `json:"avatar_url"`
	BannerURL string   `json:"banner_url"`
	Tagline   string   `json:"tagline"`
	Followers []string `json:"followers"`
	Following []string `json:"following"`
}

func (u *User) DisplayName() string {
	if u == nil {
		return ""
	}
	if strings.TrimSpace(u.Name) != "" {
		return u.Name
	}
	return u.Username
}

type Post struct {
	ID        string   `json:"id"`
	UserID    string   `json:"userId"`
	Text      Text     `json:"text"`
	CreatedAt string   `json:"createdAt"`
	Likes     []string `json:"likes"`
}

type Media struct {
	ID          string   `json:"id"`
	Type        string   `json:"type"`
	Title       Text     `json:"title"`
	Description Text     `json:"description"`
	UserID      string   `json:"userId"`
	Category    string   `json:"category"`
	Thumb       string   `json:"thumb"`
	FileURL     string   `json:"fileUrl"`
	MimeType    string   `json:"mimeType"`
	Duration    float64  `json:"duration"`
	Views       int      `json:"views"`
	Tags        []string `json:"tags"`
	Featured    bool     `json:"featured"`
	CreatedAt   string   `json:"createdAt"`
	Likes       []string `json:"likes"`
}

type Comment struct {
	ID        string `json:"id"`
	MediaID   string `json:"mediaId"`
	UserID    string `json:"userId"`
	Text      Text   `json:"text"`
	CreatedAt string `json:"createdAt"`
}

type Message struct {
	ID        string `json:"id"`
	From      string `json:"from"`
	To        string `json:"to"`
	Text      Text   `json:"text"`
	Read      bool   `json:"read"`
	CreatedAt string `json:"createdAt"`
}

type Group struct {
	ID          string   `json:"id"`
	Name        Text     `json:"name"`
	Description Text     `json:"description"`
	Thumb       string   `json:"thumb"`
	Category    Text     `json:"category"`
	Members     []string `json:"members"`
	MemberCount int      `json:"memberCount"`
}

type Notification struct {
	ID        string `json:"id"`
	Icon      string `json:"icon"`
	Text      Text   `json:"text"`
	Href      string `json:"href"`
	Read      bool   `json:"read"`
	CreatedAt string `json:"createdAt"`
}

type State struct {
	Users         []User         `json:"users"`
	Media         []Media        `json:"media"`
	Posts         []Post         `json:"posts"`
	Comments      []Comment      `json:"comments"`
	Messages      []Message      `json:"messages"`
	Groups        []Group        `json:"groups"`
	Notifications []Notification `json:"notifications"`
	CurrentUserID string         `json:"currentUserId"`
}

func (s *State) UserByID(id string) *User {
	if s == nil {
		return nil
	}
	for i := range s.Users {
		if s.Users[i].ID == id {
			return &s.Users[i]
		}
	}
	return nil
}

func (s *State) UserByUsername(name string) *User {
	if s == nil {
		return nil
	}
	for i := range s.Users {
		if strings.EqualFold(s.Users[i].Username, strings.TrimSpace(name)) {
			return &s.Users[i]
		}
	}
	return nil
}

func (s *State) Me() *User {
	if s == nil || s.CurrentUserID == "" {
		return nil
	}
	return s.UserByID(s.CurrentUserID)
}

func (s *State) MediaByID(id string) *Media {
	if s == nil {
		return nil
	}
	for i := range s.Media {
		if s.Media[i].ID == id {
			return &s.Media[i]
		}
	}
	return nil
}

func (s *State) GroupByID(id string) *Group {
	if s == nil {
		return nil
	}
	for i := range s.Groups {
		if s.Groups[i].ID == id {
			return &s.Groups[i]
		}
	}
	return nil
}

func hasID(ids []string, id string) bool {
	for _, v := range ids {
		if v == id {
			return true
		}
	}
	return false
}

// apiErr carries a translation key and the raw server message.
type apiErr struct {
	Key string
	Msg string
}

func (e *apiErr) Error() string {
	if e.Key != "" {
		return e.Key
	}
	return e.Msg
}

func errKey(key string) error { return &apiErr{Key: key} }

func errorFrom(status int, text string) error {
	message, code := "", ""
	var obj map[string]any
	if json.Unmarshal([]byte(text), &obj) == nil {
		for _, k := range []string{"msg", "message", "error_description", "error"} {
			if v, ok := obj[k].(string); ok && v != "" {
				message = v
				break
			}
		}
		if v, ok := obj["code"].(string); ok {
			code = v
		}
	}
	low := strings.ToLower(message)
	switch {
	case strings.Contains(low, "invalid login credentials"):
		return errKey("bad_credentials")
	case strings.Contains(low, "user already registered") || strings.Contains(low, "already been registered"):
		return &apiErr{Key: "in_use", Msg: message}
	case strings.Contains(low, "database error saving new user"):
		return errKey("username_taken")
	case strings.Contains(low, "rate limit") || strings.Contains(low, "too many") || status == 429:
		return errKey("rate_limit")
	case code == "42501" || strings.Contains(low, "sign in to continue"):
		return errKey("signin")
	case code == "P0002" || strings.Contains(low, "profile not found"):
		return errKey("profile_not_found")
	case strings.Contains(low, "cannot follow yourself"):
		return errKey("follow_self")
	case strings.Contains(low, "cannot message yourself"):
		return errKey("message_self")
	case code == "P0001" && strings.Contains(low, "write something"):
		return errKey("post_empty")
	case code == "P0001" && strings.Contains(low, "write a comment"):
		return errKey("comment_empty")
	case code == "P0001" && strings.Contains(low, "write a message"):
		return errKey("message_empty")
	case message != "":
		return &apiErr{Msg: message}
	case status != 0:
		return &apiErr{Key: "server", Msg: fmt.Sprintf("%d", status)}
	}
	return errKey("generic")
}

func doHTTP(method, path, body, bearer string) (int, string, error) {
	var rdr io.Reader
	if body != "" {
		rdr = strings.NewReader(body)
	}
	req, err := http.NewRequest(method, SupabaseURL+path, rdr)
	if err != nil {
		return 0, "", errKey("network")
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("apikey", APIKey)
	req.Header.Set("User-Agent", UserAgentGo)
	if body != "" {
		req.Header.Set("Content-Type", "application/json")
	}
	if bearer != "" {
		req.Header.Set("Authorization", "Bearer "+bearer)
	}
	resp, err := httpClient.Do(req)
	if err != nil {
		return 0, "", errKey("network")
	}
	defer resp.Body.Close()
	data, err := io.ReadAll(io.LimitReader(resp.Body, 8*1024*1024))
	if err != nil {
		return resp.StatusCode, "", errKey("network")
	}
	return resp.StatusCode, string(data), nil
}

func rpcCall(name string, args map[string]any, token string) (json.RawMessage, error) {
	if args == nil {
		args = map[string]any{}
	}
	body, _ := json.Marshal(args)
	status, text, err := doHTTP("POST", "/rest/v1/rpc/"+name, string(body), token)
	if err != nil {
		return nil, err
	}
	if status >= 400 {
		return nil, errorFrom(status, text)
	}
	return json.RawMessage(text), nil
}

func LoadState(token string) (*State, error) {
	raw, err := rpcCall("app_state", map[string]any{}, token)
	if err != nil {
		return nil, err
	}
	var st State
	if err := json.Unmarshal(raw, &st); err != nil {
		return nil, errKey("unexpected")
	}
	return &st, nil
}

// SignIn resolves a username to an email, then asks Supabase Auth for a token.
func SignIn(identifier, password string) (string, error) {
	identifier = strings.TrimSpace(identifier)
	if identifier == "" || password == "" {
		return "", errKey("login_fields")
	}
	email := identifier
	if !strings.Contains(identifier, "@") {
		raw, err := rpcCall("resolve_login_email", map[string]any{"p_identifier": identifier}, "")
		if err != nil {
			if ae, ok := err.(*apiErr); ok && ae.Msg == "" {
				// resolve_login_email returns null for unknown usernames
				// on some deployments; treat a missing profile as bad credentials.
				return "", errKey("bad_credentials")
			}
			return "", err
		}
		var resolved string
		if json.Unmarshal(raw, &resolved) != nil || resolved == "" {
			return "", errKey("bad_credentials")
		}
		email = resolved
	}
	body, _ := json.Marshal(map[string]string{"email": strings.ToLower(email), "password": password})
	status, text, err := doHTTP("POST", "/auth/v1/token?grant_type=password", string(body), "")
	if err != nil {
		return "", err
	}
	if status >= 400 {
		if status >= 400 && status < 500 {
			return "", errKey("bad_credentials")
		}
		return "", errorFrom(status, text)
	}
	var auth struct {
		AccessToken string `json:"access_token"`
	}
	if json.Unmarshal([]byte(text), &auth) != nil || auth.AccessToken == "" {
		return "", errKey("session")
	}
	return auth.AccessToken, nil
}

func validateRegistration(username, name, email, password, confirm string) error {
	if username == "" || name == "" || email == "" || password == "" {
		return errKey("fields")
	}
	if len(username) < 3 || len(username) > 20 || strings.Trim(username, "abcdefghijklmnopqrstuvwxyz0123456789_") != "" {
		return errKey("username_rule")
	}
	if !strings.Contains(email, "@") || !strings.Contains(email, ".") {
		return errKey("email_rule")
	}
	if len(password) < 6 {
		return errKey("pass_short")
	}
	if password != confirm {
		return errKey("pass_match")
	}
	return nil
}

// Register creates a Supabase Auth account. If email confirmation is required,
// it returns confirm=true and an empty token.
func Register(username, name, email, password, confirm string) (token string, confirmNeeded bool, err error) {
	username = strings.ToLower(strings.TrimSpace(username))
	name = strings.TrimSpace(name)
	email = strings.ToLower(strings.TrimSpace(email))
	if err := validateRegistration(username, name, email, password, confirm); err != nil {
		return "", false, err
	}
	body, _ := json.Marshal(map[string]any{
		"email":    email,
		"password": password,
		"data":     map[string]string{"username": username, "name": name},
	})
	status, text, err := doHTTP("POST", "/auth/v1/signup", string(body), "")
	if err != nil {
		return "", false, err
	}
	if status >= 400 {
		return "", false, errorFrom(status, text)
	}
	var auth struct {
		AccessToken string `json:"access_token"`
	}
	if json.Unmarshal([]byte(text), &auth) != nil || auth.AccessToken == "" {
		return "", true, nil
	}
	return auth.AccessToken, false, nil
}

func Logout(token string) {
	if token == "" {
		return
	}
	_, _, _ = doHTTP("POST", "/auth/v1/logout", "", token)
}

func AddPost(token, text string) error {
	text = strings.TrimSpace(text)
	if text == "" {
		return errKey("post_empty")
	}
	_, err := rpcCall("trilora_add_post", map[string]any{"p_text": text}, token)
	return err
}

func TogglePostLike(token, postID string) error {
	_, err := rpcCall("trilora_toggle_post_like", map[string]any{"p_post_id": postID}, token)
	return err
}

func ToggleMediaLike(token, mediaID string) error {
	_, err := rpcCall("trilora_toggle_media_like", map[string]any{"p_media_id": mediaID}, token)
	return err
}

func AddComment(token, mediaID, text string) error {
	text = strings.TrimSpace(text)
	if text == "" {
		return errKey("comment_empty")
	}
	_, err := rpcCall("trilora_add_comment", map[string]any{"p_media_id": mediaID, "p_text": text}, token)
	return err
}

func ToggleFollow(token, username string) error {
	_, err := rpcCall("trilora_toggle_follow", map[string]any{"p_username": username}, token)
	return err
}

func SendMessage(token, recipient, text string) error {
	recipient = strings.TrimSpace(recipient)
	text = strings.TrimSpace(text)
	if recipient == "" {
		return errKey("recipient_required")
	}
	if text == "" {
		return errKey("message_empty")
	}
	_, err := rpcCall("trilora_send_message", map[string]any{"p_recipient_username": recipient, "p_text": text}, token)
	return err
}

func MarkConversationRead(token, otherUsername string) error {
	_, err := rpcCall("trilora_mark_conversation_read", map[string]any{"p_other_username": otherUsername}, token)
	return err
}

func MarkNotificationsRead(token string) error {
	_, err := rpcCall("trilora_mark_notifications_read", map[string]any{"p_id": nil}, token)
	return err
}

func ToggleCommunity(token, groupID string) error {
	_, err := rpcCall("trilora_toggle_community", map[string]any{"p_community_id": groupID}, token)
	return err
}
