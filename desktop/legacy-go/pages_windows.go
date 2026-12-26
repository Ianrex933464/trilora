//go:build windows

package main

import (
	"fmt"
	"net/url"
	"strings"
)

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}

func sectionKeyForMedia(kind string) (titleKey, route string) {
	switch kind {
	case "video":
		return "video.title", "#/video"
	case "music":
		return "music.title", "#/music"
	default:
		return "images.title", "#/images"
	}
}

// SiteHeader draws the classic TRILORA page header and returns the next y.
func (c *Canvas) SiteHeader() int {
	pad := 14
	w1 := c.app.measureText("TRILO", 26, true)
	c.Text(pad, 8, 160, 34, "TRILO", 26, c.th.brandGreen, true, dtLeft| dtSingleLine|dtVCenter)
	c.Text(pad+w1, 8, 160, 34, "RA", 26, c.th.brandPink, true, dtLeft|dtSingleLine|dtVCenter)

	rx := c.vw - pad
	me := c.app.state.Me()
	if me != nil {
		so := T(c.lang, "common.signout")
		wSO := c.app.measureText(so, 11, true)
		rx -= wSO
		c.LinkColor(rx, 18, so, "act:logout", 11, true, c.th.link)
		rx -= 14
		name := truncate(me.DisplayName()+" (@"+me.Username+")", 26)
		wN := c.app.measureText(name, 11, true)
		rx -= wN
		c.LinkColor(rx, 18, name, "nav:#/profile/"+me.Username, 11, true, c.th.link)
	} else {
		ca := T(c.lang, "common.register")
		wCA := c.app.measureText(ca, 11, true)
		rx -= wCA
		c.LinkColor(rx, 18, ca, "nav:#/account?register=1", 11, true, c.th.link)
		rx -= 14
		si := T(c.lang, "common.signin")
		wSI := c.app.measureText(si, 11, true)
		rx -= wSI
		c.LinkColor(rx, 18, si, "nav:#/account", 11, true, c.th.link)
	}

	x := pad
	items := []struct{ key, route string }{
		{"nav.home", "#/"}, {"nav.video", "#/video"}, {"nav.music", "#/music"}, {"nav.images", "#/images"},
		{"nav.members", "#/members"}, {"nav.groups", "#/communities"}, {"nav.messages", "#/messages"}, {"nav.notifications", "#/notifications"},
	}
	cur := c.app.activeTab().Route
	for _, it := range items {
		label := T(c.lang, it.key)
		w := c.app.measureText(label, 12, false) + 16
		if x+w > c.vw-pad-4 {
			break
		}
		active := cur == it.route
		c.NavLink(x, 52, label, "nav:"+it.route, 12, active)
		x += w
	}
	c.Fill(pad, 76, c.vw-2*pad, 1, c.th.panelBorder)
	return 88
}

func (a *App) paintPage(c *Canvas, loc Loc, width int) int {
	switch loc.Path {
	case "/":
		return c.pageHome()
	case "/video":
		return c.pageMediaList("video")
	case "/music":
		return c.pageMediaList("music")
	case "/images":
		return c.pageMediaList("image")
	case "/media":
		return c.pageMediaDetail(loc.Seg(1))
	case "/members":
		return c.pageMembers()
	case "/profile":
		return c.pageProfile(loc.Seg(1))
	case "/messages":
		return c.pageMessages(loc)
	case "/communities":
		return c.pageGroups()
	case "/notifications":
		return c.pageNotifications()
	case "/search":
		return c.pageSearch()
	case "/faq":
		return c.pageFaq()
	case "/downloads":
		return c.pageDownloads()
	case "/rules":
		return c.pageRules()
	case "/about":
		return c.pageAbout()
	case "/account":
		return c.pageAccount(loc)
	}
	return c.pageNotFound(loc.Path)
}

func (c *Canvas) state() *State {
	if c.app.state == nil {
		return &State{}
	}
	return c.app.state
}

func (c *Canvas) postCard(x, y, w int, p *Post) int {
	t := c.state()
	u := t.UserByID(p.UserID)
	name, uname, color := "Unknown", "unknown", c.th.accent
	if u != nil {
		name = u.DisplayName()
		uname = u.Username
		color = parseHexColor(u.Color, c.th.accent)
	}
	body := p.Text.Pick(c.lang)
	textX := x + 66
	textW := w - 82
	bodyH := c.app.measureWrapped(c.hdc, body, 13, false, textW)
	cardH := 50 + bodyH + 16
	c.Panel(x, y, w, cardH)
	c.Circle(x+14, y+14, 40, color)
	c.Text(x+14, y+24, 40, 24, initialOf(name), 16, rgb(255, 255, 255), true, dtCenter|dtSingleLine)
	if u != nil {
		c.Link(textX, y+9, name, "nav:#/profile/"+uname, 13, true)
	} else {
		c.Text(textX, y+9, textW, 20, name, 13, c.th.heading, true, dtLeft|dtSingleLine)
	}
	nw := c.app.measureText(name, 13, true)
	c.Text(textX+nw+8, y+11, textW-nw-8, 17, "@"+uname+" · "+formatDate(p.CreatedAt), 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)

	me := t.CurrentUserID
	liked := me != "" && hasID(p.Likes, me)
	label := fmt.Sprintf("%s (%d)", T(c.lang, "common.like"), len(p.Likes))
	col := c.th.link
	if liked {
		label = fmt.Sprintf("%s (%d)", T(c.lang, "common.unlike"), len(p.Likes))
		col = c.th.brandPink
	}
	lw := c.app.measureText(label, 11, true)
	c.LinkColor(x+w-12-lw, y+10, label, "act:like_post:"+p.ID, 11, true, col)
	c.TextWrap(textX, y+42, textW, body, 13, c.th.text, false)
	return cardH + 10
}

func (c *Canvas) mediaRow(x, y, w int, m *Media) int {
	t := c.state()
	c.Panel(x, y, w, 86)
	boxCol := c.th.accent
	if m.Type == "music" {
		boxCol = rgb(123, 63, 168)
	} else if m.Type == "image" {
		boxCol = rgb(31, 137, 108)
	}
	c.Fill(x+12, y+12, 104, 62, boxCol)
	c.Fill(x+12, y+12, 104, 2, lighten(boxCol, 50))
	c.Text(x+12, y+34, 104, 18, T(c.lang, "media.type."+m.Type), 11, rgb(255, 255, 255), true, dtCenter|dtSingleLine)
	c.addRegion(x+12, y+12, 104, 62, "nav:#/media/"+m.ID)

	tx := x + 128
	tw := w - 140
	title := truncate(m.Title.Pick(c.lang), 90)
	c.LinkColor(tx, y+9, title, "nav:#/media/"+m.ID, 14, true, c.th.heading)
	meta := ""
	if u := t.UserByID(m.UserID); u != nil {
		meta = "@" + u.Username + " · "
	}
	if m.Category != "" {
		meta += m.Category + " · "
	}
	meta += fmt.Sprintf("%d %s · %d %s", m.Views, T(c.lang, "common.views"), len(m.Likes), T(c.lang, "common.likes"))
	c.Text(tx, y+31, tw, 16, meta, 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	desc := truncate(m.Description.Pick(c.lang), 130)
	if desc == "" {
		desc = " "
	}
	c.Text(tx, y+49, tw, 16, desc, 11, c.th.text, false, dtLeft|dtSingleLine|dtEndEllipsis)
	c.Text(tx, y+66, tw, 14, formatDate(m.CreatedAt), 10, c.th.muted, false, dtLeft|dtSingleLine)
	return 86 + 8
}

func (c *Canvas) memberRow(x, y, w int, u *User, showFollow bool) int {
	t := c.state()
	c.Panel(x, y, w, 74)
	c.Avatar(x+14, y+16, 42, u)
	nx := x + 68
	nameW := c.app.measureText(u.DisplayName(), 13, true)
	c.Link(nx, y+11, u.DisplayName(), "nav:#/profile/"+u.Username, 13, true)
	meta := "@" + u.Username
	if u.Tagline != "" {
		meta += " · " + u.Tagline
	}
	rightReserve := 190
	c.Text(nx+nameW+8, y+13, w-68-nameW-8-rightReserve, 16, meta, 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	sub := fmt.Sprintf("%d %s · %d %s", len(u.Followers), T(c.lang, "common.followers"), len(u.Following), T(c.lang, "common.following"))
	c.Text(nx, y+31, w-rightReserve, 16, sub, 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	bio := truncate(u.Bio.Pick(c.lang), 100)
	if bio == "" {
		bio = T(c.lang, "profile.bio")
	}
	c.Text(nx, y+49, w-68-rightReserve, 16, bio, 11, c.th.text, false, dtLeft|dtSingleLine|dtEndEllipsis)
	if showFollow && t.CurrentUserID != "" && t.CurrentUserID != u.ID {
		following := hasID(u.Followers, t.CurrentUserID)
		label := T(c.lang, "common.follow")
		action := "act:follow:" + u.Username
		if following {
			label = T(c.lang, "common.unfollow")
			action = "act:unfollow:" + u.Username
		}
		c.Button(x+w-112, y+24, 100, 26, label, action, !following)
	} else {
		label := T(c.lang, "members.view")
		lw := c.app.measureText(label, 11, false)
		c.Link(x+w-12-lw, y+28, label, "nav:#/profile/"+u.Username, 11, false)
	}
	return 74 + 8
}

func (c *Canvas) emptyPanel(x, y, w int, text string) int {
	c.Panel(x, y, w, 56)
	c.Text(x+14, y+19, w-28, 20, text, 12, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	return 56 + 10
}

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------

func (c *Canvas) pageHome() int {
	t := c.state()
	top := c.SiteHeader()
	pad := 14
	width := c.vw - 2*pad
	hasSide := width >= 780
	mainW := width
	sidebar := 250
	if hasSide {
		mainW = width - sidebar - 14
	}
	x := pad
	y := top
	me := t.Me()

	c.Text(x, y, mainW, 28, T(c.lang, "home.title"), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 28
	c.Text(x, y, mainW, 18, T(c.lang, "home.sub"), 12, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	y += 28

	if me != nil {
		c.Panel(x, y, mainW, 94)
		c.Text(x+12, y+8, mainW-24, 18, T(c.lang, "home.composer"), 12, c.th.heading, true, dtLeft|dtSingleLine)
		c.Input(idPostEdit, x+12, y+32, mainW-12-12-84-8, 24)
		c.Button(x+mainW-12-84, y+30, 84, 28, T(c.lang, "common.post"), "act:post", true)
		c.Text(x+12, y+66, mainW-24, 16, T(c.lang, "home.composer_ph"), 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
		y += 94 + 12
	} else {
		c.Panel(x, y, mainW, 64)
		c.Text(x+12, y+11, mainW-24, 18, T(c.lang, "home.guest_post"), 12, c.th.text, false, dtLeft|dtSingleLine|dtEndEllipsis)
		si := T(c.lang, "common.signin")
		c.Link(x+12, y+35, si, "nav:#/account", 12, true)
		c.Link(x+12+c.app.measureText(si, 12, true)+20, y+35, T(c.lang, "common.register"), "nav:#/account?register=1", 12, true)
		y += 64 + 12
	}

	c.Text(x, y, mainW, 22, T(c.lang, "home.feed"), 15, c.th.heading, true, dtLeft|dtSingleLine)
	c.Fill(x, y+26, mainW, 1, c.th.panelBorder)
	y += 36
	shown := 0
	for i := range t.Posts {
		if shown >= 30 {
			break
		}
		y += c.postCard(x, y, mainW, &t.Posts[i])
		shown++
	}
	if shown == 0 {
		y += c.emptyPanel(x, y, mainW, T(c.lang, "home.empty"))
	}

	bottom := y
	if hasSide {
		sx := pad + mainW + 14
		sy := top
		// Welcome panel.
		if me != nil {
			c.Panel(sx, sy, sidebar, 104)
			c.Avatar(sx+12, sy+14, 44, me)
			title := TF(c.lang, "home.welcome_title", me.DisplayName())
			c.Text(sx+66, sy+12, sidebar-74, 20, title, 13, c.th.heading, true, dtLeft|dtSingleLine|dtEndEllipsis)
			c.Text(sx+66, sy+32, sidebar-74, 16, "@"+me.Username, 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
			c.Link(sx+12, sy+70, T(c.lang, "nav.profile"), "nav:#/profile/"+me.Username, 11, true)
			c.Link(sx+12+c.app.measureText(T(c.lang, "nav.profile"), 11, true)+14, sy+70, T(c.lang, "nav.account"), "nav:#/account", 11, true)
			sy += 104 + 12
		} else {
			txt := T(c.lang, "home.welcome_guest_text")
			txtH := c.app.measureWrapped(c.hdc, txt, 11, false, sidebar-24)
			c.Panel(sx, sy, sidebar, 54+txtH+40)
			c.Text(sx+12, sy+10, sidebar-24, 18, T(c.lang, "home.welcome_guest"), 13, c.th.heading, true, dtLeft|dtSingleLine|dtEndEllipsis)
			c.TextWrap(sx+12, sy+30, sidebar-24, txt, 11, c.th.text, false)
			c.Button(sx+12, sy+30+txtH+8, 90, 26, T(c.lang, "common.signin"), "nav:#/account", true)
			c.Button(sx+110, sy+30+txtH+8, sidebar-122, 26, T(c.lang, "common.register"), "nav:#/account?register=1", false)
			sy += 54 + txtH + 40 + 12
		}
		// Community stats.
		c.Panel(sx, sy, sidebar, 102)
		c.Text(sx+12, sy+9, sidebar-24, 18, T(c.lang, "common.community"), 12, c.th.heading, true, dtLeft|dtSingleLine)
		stat := func(i int, label string, n int) {
			ry := sy + 32 + i*22
			c.Text(sx+12, ry, sidebar-70, 16, label, 11, c.th.muted, false, dtLeft|dtSingleLine)
			txt := fmt.Sprintf("%d", n)
			c.Text(sx+sidebar-68, ry, 56, 16, txt, 11, c.th.heading, true, dtRight|dtSingleLine)
			c.Fill(sx+12, ry+18, sidebar-24, 1, c.th.panelBorder)
		}
		stat(0, T(c.lang, "home.stat_members"), len(t.Users))
		stat(1, T(c.lang, "home.stat_posts"), len(t.Posts))
		stat(2, T(c.lang, "home.stat_media"), len(t.Media))
		sy += 102 + 12
		// Browse links.
		browse := []struct{ key, route string }{
			{"nav.video", "#/video"}, {"nav.music", "#/music"}, {"nav.images", "#/images"},
			{"nav.members", "#/members"}, {"nav.groups", "#/communities"}, {"nav.messages", "#/messages"},
			{"nav.notifications", "#/notifications"}, {"nav.faq", "#/faq"}, {"nav.downloads", "#/downloads"},
			{"nav.rules", "#/rules"},
		}
		pH := 34 + len(browse)*21 + 8
		c.Panel(sx, sy, sidebar, pH)
		c.Text(sx+12, sy+9, sidebar-24, 18, T(c.lang, "common.browse"), 12, c.th.heading, true, dtLeft|dtSingleLine)
		for i, b := range browse {
			c.Link(sx+12, sy+31+i*21, T(c.lang, b.key), "nav:"+b.route, 11, true)
		}
		sy += pH + 12
		// About panel.
		about := T(c.lang, "home.about_text")
		aH := c.app.measureWrapped(c.hdc, about, 11, false, sidebar-24)
		c.Panel(sx, sy, sidebar, 34+aH+12)
		c.Text(sx+12, sy+9, sidebar-24, 18, T(c.lang, "common.about"), 12, c.th.heading, true, dtLeft|dtSingleLine)
		c.TextWrap(sx+12, sy+31, sidebar-24, about, 11, c.th.text, false)
		sy += 34 + aH + 12
		bottom = maxInt(bottom, sy)
	}
	return bottom + 24
}

// ---------------------------------------------------------------------------
// Media lists and detail
// ---------------------------------------------------------------------------

func (c *Canvas) pageMediaList(kind string) int {
	t := c.state()
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	titleKey, _ := sectionKeyForMedia(kind)
	c.Text(pad, y, w, 28, T(c.lang, titleKey), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 28
	c.Text(pad, y, w, 18, T(c.lang, titleKey+".sub"), 12, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	y += 26
	shown := 0
	for i := range t.Media {
		m := &t.Media[i]
		if m.Type != kind {
			continue
		}
		y += c.mediaRow(pad, y, w, m)
		shown++
	}
	if shown == 0 {
		y += c.emptyPanel(pad, y, w, T(c.lang, titleKey+".empty"))
	}
	return y + 24
}

func (c *Canvas) pageMediaDetail(id string) int {
	t := c.state()
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	m := t.MediaByID(id)
	if m == nil {
		return y + c.emptyPanel(pad, y, w, T(c.lang, "page.not_found")) + 24
	}
	titleKey, route := sectionKeyForMedia(m.Type)
	c.Link(pad, y, "< "+T(c.lang, titleKey), "nav:"+route, 11, true)
	y += 24
	c.Text(pad, y, w, 30, truncate(m.Title.Pick(c.lang), 110), 20, c.th.heading, true, dtLeft|dtSingleLine|dtEndEllipsis)
	y += 32
	metaX := pad
	if u := t.UserByID(m.UserID); u != nil {
		label := T(c.lang, "common.by") + " @" + u.Username
		metaX += c.Link(metaX, y, label, "nav:#/profile/"+u.Username, 11, true) + 8
	}
	rest := ""
	if m.Category != "" {
		rest += m.Category + " · "
	}
	rest += fmt.Sprintf("%d %s · %s", m.Views, T(c.lang, "common.views"), formatDate(m.CreatedAt))
	c.Text(metaX, y, w-(metaX-pad), 17, rest, 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	y += 26

	desc := strings.TrimSpace(m.Description.Pick(c.lang))
	if desc == "" {
		desc = "—"
	}
	descH := c.app.measureWrapped(c.hdc, desc, 13, false, w-28)
	panelH := 34 + descH + 10 + 32 + 14
	c.Panel(pad, y, w, panelH)
	c.Text(pad+14, y+9, w-28, 18, T(c.lang, "media.description"), 12, c.th.heading, true, dtLeft|dtSingleLine)
	c.TextWrap(pad+14, y+31, w-28, desc, 13, c.th.text, false)
	by := y + 31 + descH + 10
	if strings.TrimSpace(m.FileURL) != "" {
		c.Button(pad+14, by, 160, 28, T(c.lang, "common.open"), "ext:"+m.FileURL, false)
	} else {
		c.Text(pad+14, by+6, w-320, 18, T(c.lang, "media.no_file"), 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	}
	me := t.CurrentUserID
	liked := me != "" && hasID(m.Likes, me)
	likeLabel := fmt.Sprintf("%s (%d)", T(c.lang, "common.like"), len(m.Likes))
	if liked {
		likeLabel = fmt.Sprintf("%s (%d)", T(c.lang, "common.unlike"), len(m.Likes))
	}
	c.Button(pad+w-14-140, by, 140, 28, likeLabel, "act:like_media:"+m.ID, !liked)
	y += panelH + 16

	comments := make([]*Comment, 0, 8)
	for i := range t.Comments {
		if t.Comments[i].MediaID == m.ID {
			comments = append(comments, &t.Comments[i])
		}
	}
	c.Text(pad, y, w, 22, fmt.Sprintf("%s (%d)", T(c.lang, "media.comments"), len(comments)), 15, c.th.heading, true, dtLeft|dtSingleLine)
	c.Fill(pad, y+26, w, 1, c.th.panelBorder)
	y += 36
	if me != "" {
		c.Input(idCommentEdit, pad, y, w-110, 24)
		c.Button(pad+w-102, y-2, 102, 28, T(c.lang, "common.send"), "act:comment:"+m.ID, true)
		y += 38
	} else {
		c.Text(pad, y+4, w-110, 18, T(c.lang, "media.guest_comment"), 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
		c.Link(pad+w-100, y+4, T(c.lang, "common.signin"), "nav:#/account", 11, true)
		y += 34
	}
	if len(comments) == 0 {
		c.Text(pad, y, w, 18, T(c.lang, "media.no_comments"), 11, c.th.muted, false, dtLeft|dtSingleLine)
		y += 28
	}
	for _, cm := range comments {
		cu := t.UserByID(cm.UserID)
		name := "Unknown"
		if cu != nil {
			name = cu.DisplayName()
		}
		body := cm.Text.Pick(c.lang)
		bodyH := c.app.measureWrapped(c.hdc, body, 12, false, w-70)
		c.Avatar(pad, y, 28, cu)
		nw := c.app.measureText(name, 12, true)
		if cu != nil {
			c.Link(pad+38, y+1, name, "nav:#/profile/"+cu.Username, 12, true)
		} else {
			c.Text(pad+38, y+1, nw, 18, name, 12, c.th.heading, true, dtLeft|dtSingleLine)
		}
		c.Text(pad+38+nw+8, y+3, w-70-nw-8, 16, "· "+formatDate(cm.CreatedAt), 10, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
		c.TextWrap(pad+38, y+20, w-70, body, 12, c.th.text, false)
		y += 20 + bodyH + 10
		c.Fill(pad, y-6, w, 1, c.th.panelBorder)
	}
	return y + 24
}

// ---------------------------------------------------------------------------
// Members and profile
// ---------------------------------------------------------------------------

func (c *Canvas) pageMembers() int {
	t := c.state()
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	c.Text(pad, y, w, 28, T(c.lang, "members.title"), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 28
	c.Text(pad, y, w, 18, T(c.lang, "members.sub"), 12, c.th.muted, false, dtLeft|dtSingleLine)
	y += 26
	if len(t.Users) == 0 {
		y += c.emptyPanel(pad, y, w, T(c.lang, "members.empty"))
	}
	for i := range t.Users {
		y += c.memberRow(pad, y, w, &t.Users[i], true)
	}
	return y + 24
}

func (c *Canvas) pageProfile(username string) int {
	t := c.state()
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	c.Link(pad, y, "< "+T(c.lang, "common.back_members"), "nav:#/members", 11, true)
	y += 24
	u := t.UserByUsername(username)
	if u == nil {
		return y + c.emptyPanel(pad, y, w, T(c.lang, "profile.not_found")) + 24
	}
	me := t.Me()
	color := parseHexColor(u.Color, c.th.accent)
	bio := strings.TrimSpace(u.Bio.Pick(c.lang))
	if bio == "" {
		bio = T(c.lang, "profile.bio")
	}
	nx := pad + 92
	textW := w - 106
	bioH := c.app.measureWrapped(c.hdc, bio, 12, false, textW)
	cardH := 62 + bioH + 8 + 18 + 18
	c.Panel(pad, y, w, cardH)
	c.Fill(pad+1, y+1, w-2, 5, color)
	c.Avatar(pad+14, y+18, 64, u)
	name := u.DisplayName()
	nameW := c.app.measureText(name, 18, true)
	c.Text(nx, y+14, textW, 26, name, 18, c.th.heading, true, dtLeft|dtSingleLine|dtEndEllipsis)
	badgeX := nx + nameW + 10
	if u.VIP {
		c.Fill(badgeX, y+19, 34, 16, c.th.brandPink)
		c.Text(badgeX, y+20, 34, 14, "VIP", 10, rgb(255, 255, 255), true, dtCenter|dtSingleLine)
		badgeX += 40
	}
	if u.Verified {
		c.Fill(badgeX, y+19, 58, 16, c.th.accent)
		c.Text(badgeX, y+20, 58, 14, "VERIFIED", 9, rgb(255, 255, 255), true, dtCenter|dtSingleLine)
	}
	handle := "@" + u.Username
	if u.Tagline != "" {
		handle += " · " + u.Tagline
	}
	c.Text(nx, y+42, textW, 18, truncate(handle, 90), 12, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	c.TextWrap(nx, y+64, textW, bio, 12, c.th.text, false)
	postsCount := 0
	for i := range t.Posts {
		if t.Posts[i].UserID == u.ID {
			postsCount++
		}
	}
	meta := ""
	if u.Location != "" {
		meta = u.Location + " · "
	}
	meta += T(c.lang, "profile.member_since") + " " + u.Joined
	meta += fmt.Sprintf(" · %d %s · %d %s · %d %s", postsCount, T(c.lang, "common.posts"), len(u.Followers), T(c.lang, "common.followers"), len(u.Following), T(c.lang, "common.following"))
	c.Text(nx, y+66+bioH+6, textW, 18, meta, 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	y += cardH + 12

	// Action buttons.
	if me != nil && me.ID != u.ID {
		following := hasID(u.Followers, me.ID)
		label := T(c.lang, "common.follow")
		action := "act:follow:" + u.Username
		if following {
			label = T(c.lang, "common.unfollow")
			action = "act:unfollow:" + u.Username
		}
		c.Button(pad, y, 110, 28, label, action, !following)
		c.Button(pad+118, y, 130, 28, T(c.lang, "profile.send_message"), "nav:#/messages?to="+url.QueryEscape(u.Username), true)
	} else if me != nil {
		c.Text(pad, y+6, 300, 18, T(c.lang, "profile.self"), 12, c.th.muted, false, dtLeft|dtSingleLine)
	} else {
		c.Link(pad, y+6, T(c.lang, "common.signin"), "nav:#/account", 11, true)
		c.Text(pad+c.app.measureText(T(c.lang, "common.signin"), 11, true)+8, y+6, 240, 18, "· "+T(c.lang, "home.guest_post"), 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	}
	y += 44

	c.Text(pad, y, w, 22, T(c.lang, "common.posts"), 15, c.th.heading, true, dtLeft|dtSingleLine)
	c.Fill(pad, y+26, w, 1, c.th.panelBorder)
	y += 36
	shown := 0
	for i := range t.Posts {
		if t.Posts[i].UserID == u.ID {
			y += c.postCard(pad, y, w, &t.Posts[i])
			shown++
		}
	}
	if shown == 0 {
		c.Text(pad, y, w, 18, T(c.lang, "profile.no_posts"), 12, c.th.muted, false, dtLeft|dtSingleLine)
		y += 28
	}
	return y + 24
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

func (c *Canvas) pageMessages(loc Loc) int {
	t := c.state()
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	c.Text(pad, y, w, 28, T(c.lang, "messages.title"), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 28
	c.Text(pad, y, w, 18, T(c.lang, "messages.sub"), 12, c.th.muted, false, dtLeft|dtSingleLine)
	y += 28
	me := t.Me()
	if me == nil {
		c.Panel(pad, y, w, 86)
		c.Text(pad+14, y+14, w-28, 20, T(c.lang, "messages.guest"), 12, c.th.text, false, dtLeft|dtSingleLine|dtEndEllipsis)
		c.Button(pad+14, y+44, 110, 28, T(c.lang, "common.signin"), "nav:#/account", true)
		return y + 86 + 24
	}

	type conv struct {
		other  *User
		count  int
		unread int
	}
	convs := map[string]*conv{}
	for i := range t.Messages {
		m := &t.Messages[i]
		otherID := ""
		if m.From == me.ID {
			otherID = m.To
		} else if m.To == me.ID {
			otherID = m.From
		} else {
			continue
		}
		cv := convs[otherID]
		if cv == nil {
			cv = &conv{other: t.UserByID(otherID)}
			convs[otherID] = cv
		}
		cv.count++
		if m.To == me.ID && !m.Read {
			cv.unread++
		}
	}
	leftW := 220
	if w < 720 {
		leftW = 180
	}
	rightX := pad + leftW + 12
	rightW := w - leftW - 12
	to := loc.Get("to")
	other := t.UserByUsername(to)

	c.Text(pad, y, leftW, 18, T(c.lang, "messages.conversations"), 12, c.th.heading, true, dtLeft|dtSingleLine)
	ly := y + 24
	if len(convs) == 0 {
		c.Text(pad, ly, leftW, 34, T(c.lang, "messages.empty"), 11, c.th.muted, false, dtLeft|dtWordBreak)
		ly += 44
	}
	for i := range t.Users {
		u := &t.Users[i]
		cv := convs[u.ID]
		if cv == nil {
			continue
		}
		active := other != nil && other.ID == u.ID
		if active {
			c.Fill(pad, ly, leftW, 46, c.th.tabIdle)
			c.Border(pad, ly, leftW, 46, c.th.panelBorder)
		} else {
			c.Panel(pad, ly, leftW, 46)
		}
		c.Avatar(pad+8, ly+8, 30, u)
		c.Text(pad+46, ly+6, leftW-54, 16, truncate(u.DisplayName(), 22), 12, c.th.heading, true, dtLeft|dtSingleLine|dtEndEllipsis)
		sub := "@" + u.Username
		if cv.unread > 0 {
			sub = fmt.Sprintf("%d %s", cv.unread, T(c.lang, "messages.unread"))
		}
		c.Text(pad+46, ly+24, leftW-54, 15, sub, 10, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
		c.addRegion(pad, ly, leftW, 46, "nav:#/messages?to="+url.QueryEscape(u.Username))
		ly += 50
	}

	ry := y
	if to == "" {
		c.Panel(rightX, ry, rightW, 60)
		c.Text(rightX+14, ry+20, rightW-28, 20, T(c.lang, "messages.pick"), 12, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
		ry += 70
	} else {
		title := TF(c.lang, "messages.with", "@"+to)
		if other != nil {
			title = TF(c.lang, "messages.with", other.DisplayName())
		}
		c.Text(rightX, ry, rightW-140, 22, title, 15, c.th.heading, true, dtLeft|dtSingleLine|dtEndEllipsis)
		unread := 0
		if other != nil {
			for i := range t.Messages {
				m := &t.Messages[i]
				if m.From == other.ID && m.To == me.ID && !m.Read {
					unread++
				}
			}
		}
		if unread > 0 {
			c.Button(rightX+rightW-130, ry-2, 130, 26, T(c.lang, "common.mark_read"), "act:mark_read:"+to, false)
		}
		ry += 30
		c.Text(rightX, ry, rightW, 16, T(c.lang, "messages.recipient"), 11, c.th.muted, false, dtLeft|dtSingleLine)
		ry += 18
		c.Input(idMsgTo, rightX, ry, 150, 24)
		c.Input(idMsgText, rightX+160, ry, rightW-160-96-8, 24)
		c.Button(rightX+rightW-92, ry-2, 92, 28, T(c.lang, "common.send"), "act:message", true)
		ry += 38
		if other == nil {
			c.Text(rightX, ry, rightW, 18, T(c.lang, "profile.not_found"), 12, c.th.muted, false, dtLeft|dtSingleLine)
			ry += 28
		} else {
			shown := 0
			for i := range t.Messages {
				m := &t.Messages[i]
				fromMe := m.From == me.ID
				fromOther := m.From == other.ID
				if !((fromMe && m.To == other.ID) || (fromOther && m.To == me.ID)) {
					continue
				}
				body := m.Text.Pick(c.lang)
				bodyH := c.app.measureWrapped(c.hdc, body, 12, false, rightW-28)
				h := 26 + bodyH + 12
				c.Panel(rightX, ry, rightW, h)
				who := other.DisplayName()
				if fromMe {
					who = T(c.lang, "messages.you")
				}
				c.Text(rightX+12, ry+6, rightW-24, 15, who+"  ·  "+formatDate(m.CreatedAt), 10, c.th.muted, true, dtLeft|dtSingleLine|dtEndEllipsis)
				c.TextWrap(rightX+12, ry+22, rightW-24, body, 12, c.th.text, false)
				ry += h + 6
				shown++
			}
			if shown == 0 {
				c.Text(rightX, ry+4, rightW, 18, T(c.lang, "messages.none_with"), 12, c.th.muted, false, dtLeft|dtSingleLine)
				ry += 30
			}
		}
	}
	return maxInt(ly, ry) + 24
}

// ---------------------------------------------------------------------------
// Communities, notifications, search
// ---------------------------------------------------------------------------

func (c *Canvas) pageGroups() int {
	t := c.state()
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	c.Text(pad, y, w, 28, T(c.lang, "groups.title"), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 28
	c.Text(pad, y, w, 18, T(c.lang, "groups.sub"), 12, c.th.muted, false, dtLeft|dtSingleLine)
	y += 26
	me := t.CurrentUserID
	if len(t.Groups) == 0 {
		y += c.emptyPanel(pad, y, w, T(c.lang, "groups.empty"))
	}
	for i := range t.Groups {
		g := &t.Groups[i]
		c.Panel(pad, y, w, 86)
		desc := truncate(g.Description.Pick(c.lang), 120)
		if desc == "" {
			desc = " "
		}
		c.Text(pad+14, y+10, w-160, 20, truncate(g.Name.Pick(c.lang), 60), 14, c.th.heading, true, dtLeft|dtSingleLine|dtEndEllipsis)
		c.Text(pad+14, y+32, w-160, 16, desc, 11, c.th.text, false, dtLeft|dtSingleLine|dtEndEllipsis)
		count := g.MemberCount
		if count < len(g.Members) {
			count = len(g.Members)
		}
		meta := ""
		if cat := g.Category.Pick(c.lang); cat != "" {
			meta = cat + " · "
		}
		meta += fmt.Sprintf("%d %s", count, T(c.lang, "common.members"))
		c.Text(pad+14, y+56, w-160, 16, meta, 11, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
		if me != "" {
			joined := hasID(g.Members, me)
			label := T(c.lang, "common.join")
			action := "act:join:" + g.ID
			if joined {
				label = T(c.lang, "common.leave")
				action = "act:leave:" + g.ID
			}
			c.Button(pad+w-122, y+28, 108, 28, label, action, !joined)
		} else {
			label := T(c.lang, "common.signin")
			lw := c.app.measureText(label, 11, false)
			c.Link(pad+w-14-lw, y+34, label, "nav:#/account", 11, false)
		}
		y += 86 + 8
	}
	return y + 24
}

func (c *Canvas) pageNotifications() int {
	t := c.state()
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	c.Text(pad, y, w, 28, T(c.lang, "notifications.title"), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 30
	me := t.Me()
	if me == nil {
		c.Panel(pad, y, w, 70)
		c.Text(pad+14, y+13, w-28, 20, T(c.lang, "notifications.guest"), 12, c.th.text, false, dtLeft|dtSingleLine)
		c.Link(pad+14, y+38, T(c.lang, "common.signin"), "nav:#/account", 12, true)
		return y + 70 + 24
	}
	unread := 0
	for i := range t.Notifications {
		if !t.Notifications[i].Read {
			unread++
		}
	}
	if unread > 0 {
		c.Button(pad+w-180, y-6, 180, 26, T(c.lang, "common.mark_all"), "act:mark_all", false)
	}
	if len(t.Notifications) == 0 {
		y += c.emptyPanel(pad, y, w, T(c.lang, "notifications.empty"))
	}
	for i := range t.Notifications {
		n := &t.Notifications[i]
		body := n.Text.Pick(c.lang)
		bodyH := c.app.measureWrapped(c.hdc, body, 12, false, w-100)
		h := 32 + bodyH + 12
		c.Panel(pad, y, w, h)
		if !n.Read {
			c.Fill(pad+8, y+14, 6, 6, c.th.brandPink)
		}
		c.Text(pad+18, y+10, 24, 18, "•", 13, c.th.heading, true, dtLeft|dtSingleLine)
		weight := false
		if !n.Read {
			weight = true
		}
		c.TextWrap(pad+42, y+9, w-100, body, 12, c.th.text, weight)
		c.Text(pad+42, y+h-20, w-160, 14, formatDate(n.CreatedAt), 10, c.th.muted, false, dtLeft|dtSingleLine)
		if n.Href != "" {
			kind, value := NormalizeAddress(n.Href)
			action := ""
			if kind == "route" {
				action = "nav:" + value
			} else if kind == "url" {
				action = "ext:" + value
			}
			if action != "" {
				label := T(c.lang, "common.open")
				lw := c.app.measureText(label, 11, false)
				c.Link(pad+w-14-lw, y+h-22, label, action, 11, false)
			}
		}
		y += h + 8
	}
	return y + 24
}

func (c *Canvas) pageSearch() int {
	t := c.state()
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	q := strings.TrimSpace(c.app.searchQuery)
	if q == "" {
		c.Text(pad, y, w, 28, T(c.lang, "search.title"), 20, c.th.heading, true, dtLeft|dtSingleLine)
		y += 34
		y += c.emptyPanel(pad, y, w, T(c.lang, "search.hint"))
		return y + 24
	}
	c.Text(pad, y, w, 28, truncate(TF(c.lang, "search.results", q), 80), 20, c.th.heading, true, dtLeft|dtSingleLine|dtEndEllipsis)
	y += 34
	users, posts, media := SearchState(t, q)
	if len(users) == 0 && len(posts) == 0 && len(media) == 0 {
		y += c.emptyPanel(pad, y, w, T(c.lang, "search.empty"))
		return y + 24
	}
	if len(users) > 0 {
		c.Text(pad, y, w, 20, T(c.lang, "search.people"), 14, c.th.heading, true, dtLeft|dtSingleLine)
		y += 28
		for _, u := range users {
			y += c.memberRow(pad, y, w, u, true)
		}
		y += 8
	}
	if len(media) > 0 {
		c.Text(pad, y, w, 20, T(c.lang, "search.media"), 14, c.th.heading, true, dtLeft|dtSingleLine)
		y += 28
		for _, m := range media {
			y += c.mediaRow(pad, y, w, m)
		}
		y += 8
	}
	if len(posts) > 0 {
		c.Text(pad, y, w, 20, T(c.lang, "search.posts"), 14, c.th.heading, true, dtLeft|dtSingleLine)
		y += 28
		for _, p := range posts {
			y += c.postCard(pad, y, w, p)
		}
	}
	return y + 24
}

// ---------------------------------------------------------------------------
// Static pages
// ---------------------------------------------------------------------------

func (c *Canvas) pageFaq() int {
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	c.Text(pad, y, w, 28, T(c.lang, "faq.title"), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 36
	for _, e := range faqEntries(c.lang) {
		q, a := faqText(e, c.lang)
		c.Text(pad, y, w, 20, q, 13, c.th.heading, true, dtLeft|dtSingleLine)
		y += 22
		y += c.TextWrap(pad, y, w, a, 12, c.th.text, false) + 16
	}
	return y + 24
}

func (c *Canvas) pageDownloads() int {
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	c.Text(pad, y, w, 28, T(c.lang, "downloads.title"), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 28
	c.Text(pad, y, w, 18, T(c.lang, "downloads.sub"), 12, c.th.muted, false, dtLeft|dtSingleLine)
	y += 22
	y += c.TextWrap(pad, y, w, T(c.lang, "downloads.note"), 12, c.th.text, false) + 16
	for _, e := range downloadEntries(c.lang) {
		c.Panel(pad, y, w, 66)
		c.Text(pad+14, y+10, w-160, 20, T(c.lang, e.LabelKey), 13, c.th.heading, true, dtLeft|dtSingleLine)
		c.Text(pad+14, y+34, w-160, 16, e.File, 11, c.th.muted, false, dtLeft|dtSingleLine)
		c.Button(pad+w-124, y+19, 110, 28, T(c.lang, "common.download"), "ext:"+DownloadBase+e.File, true)
		y += 66 + 8
	}
	y += 8
	c.Button(pad, y, 240, 30, T(c.lang, "downloads.page"), "ext:"+SiteURL+"#/downloads", false)
	y += 30
	return y + 24
}

func (c *Canvas) pageRules() int {
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	c.Text(pad, y, w, 28, T(c.lang, "rules.title"), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 36
	for i, r := range ruleList(c.lang) {
		line := fmt.Sprintf("%d. %s", i+1, r)
		y += c.TextWrap(pad, y, w, line, 12, c.th.text, false) + 10
	}
	return y + 24
}

func (c *Canvas) pageAbout() int {
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	c.Text(pad, y, w, 28, T(c.lang, "about.title"), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 36
	lines := []string{
		TF(c.lang, "about.go", AppVersion),
		T(c.lang, "about.backend"),
		T(c.lang, "about.note"),
	}
	for _, l := range lines {
		y += c.TextWrap(pad, y, w, l, 12, c.th.text, false) + 12
	}
	c.Button(pad, y, 220, 30, T(c.lang, "menu.site"), "ext:"+SiteURL, false)
	y += 30
	return y + 24
}

func (c *Canvas) pageAccount(loc Loc) int {
	t := c.state()
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	me := t.Me()
	if me != nil {
		c.Text(pad, y, w, 28, T(c.lang, "nav.account"), 20, c.th.heading, true, dtLeft|dtSingleLine)
		y += 36
		c.Panel(pad, y, w, 128)
		c.Avatar(pad+14, y+16, 52, me)
		c.Text(pad+80, y+18, w-96, 22, me.DisplayName(), 15, c.th.heading, true, dtLeft|dtSingleLine|dtEndEllipsis)
		c.Text(pad+80, y+42, w-96, 18, TF(c.lang, "account.signed_in", me.DisplayName(), me.Username), 12, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
		c.Button(pad+80, y+78, 150, 28, T(c.lang, "account.view_profile"), "nav:#/profile/"+me.Username, false)
		c.Button(pad+238, y+78, 120, 28, T(c.lang, "nav.notifications"), "nav:#/notifications", false)
		c.Button(pad+366, y+78, 104, 28, T(c.lang, "common.signout"), "act:logout", true)
		return y + 128 + 24
	}
	register := loc.Get("register") == "1"
	formW := 420
	if formW > w-20 {
		formW = w - 20
	}
	fx := pad + (w-formW)/2
	titleKey := "account.signin"
	if register {
		titleKey = "account.register"
	}
	c.Text(fx, y+6, formW, 30, T(c.lang, titleKey), 18, c.th.heading, true, dtLeft|dtSingleLine)
	y += 44
	field := func(label string, id int) {
		c.Text(fx, y, formW, 16, label, 11, c.th.muted, false, dtLeft|dtSingleLine)
		c.Input(id, fx, y+18, formW, 24)
		y += 52
	}
	if !register {
		field(T(c.lang, "account.identifier"), idLoginID)
		field(T(c.lang, "account.password"), idLoginPass)
		c.Button(fx, y+2, formW, 30, T(c.lang, "common.signin"), "act:signin", true)
		y += 46
		c.Link(fx, y, T(c.lang, "account.no_account"), "nav:#/account?register=1", 12, true)
		y += 24
	} else {
		field(T(c.lang, "account.username"), idRegUser)
		field(T(c.lang, "account.name"), idRegName)
		field(T(c.lang, "account.email"), idRegEmail)
		field(T(c.lang, "account.password"), idRegPass)
		field(T(c.lang, "account.confirm"), idRegConfirm)
		c.Button(fx, y+2, formW, 30, T(c.lang, "common.register"), "act:register", true)
		y += 46
		c.Link(fx, y, T(c.lang, "account.have_account"), "nav:#/account", 12, true)
		y += 24
	}
	return y + 24
}

func (c *Canvas) pageNotFound(path string) int {
	y := c.SiteHeader()
	pad := 14
	w := c.vw - 2*pad
	c.Text(pad, y, w, 28, T(c.lang, "page.not_found"), 20, c.th.heading, true, dtLeft|dtSingleLine)
	y += 34
	c.Text(pad, y, w, 18, T(c.lang, "page.not_found_text")+" "+path, 12, c.th.muted, false, dtLeft|dtSingleLine|dtEndEllipsis)
	y += 28
	c.Link(pad, y, T(c.lang, "common.back_home"), "nav:#/", 12, true)
	return y + 40
}
