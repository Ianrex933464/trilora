//go:build windows

package main

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

const (
	idBtnBack   = 1001
	idBtnFwd    = 1002
	idBtnReload = 1003
	idBtnHome   = 1004
	idBtnGo     = 1005
	idBtnSearch = 1006

	idAddr   = 1010
	idSearch = 1011

	idLoginID    = 1101
	idLoginPass  = 1102
	idRegUser    = 1111
	idRegName    = 1112
	idRegEmail   = 1113
	idRegPass    = 1114
	idRegConfirm = 1115

	idPostEdit    = 1121
	idCommentEdit = 1122
	idMsgTo       = 1123
	idMsgText     = 1124
)

// Chrome layout (client pixels, below the native menu bar).
const (
	toolbarH = 36
	tabsH    = 28
	bmH      = 26
	statusH  = 22
	contentY = toolbarH + tabsH + bmH
)

type job struct {
	kind  string
	id    string
	a     string
	b     string
	c     string
	d     string
	e     string
	token string
}

type jobResult struct {
	job       job
	state     *State
	token     string
	msgKey    string
	flashArg  string
	err       error
}

type App struct {
	settings Settings
	state    *State
	token    string
	tabs     []*Tab
	active   int

	status        string
	statusErr     bool
	searchQuery   string
	busy          bool
	scrollMax     int
	clientH       int
	clientW       int
	regions       []region
	editRects     map[int]winRect
	hwnd          syscall.Handle
	addrH         syscall.Handle
	searchH       syscall.Handle
	btns          map[int]syscall.Handle
	edits         map[int]syscall.Handle
	fonts         map[int]uintptr
	menu          uintptr
	jobs          chan job
	results       chan jobResult
	workerStarted bool
}

var app = &App{
	tabs:      []*Tab{NewTab("#/")},
	active:    0,
	btns:      map[int]syscall.Handle{},
	edits:     map[int]syscall.Handle{},
	fonts:     map[int]uintptr{},
	editRects: map[int]winRect{},
	jobs:      make(chan job, 8),
	results:   make(chan jobResult, 8),
}

func wndProc(hwnd, msg, wParam, lParam uintptr) uintptr {
	switch uint32(msg) {
	case 0x0001: // WM_CREATE
		app.hwnd = syscall.Handle(hwnd)
		app.createControls()
		app.installMenu()
		app.setStatus(T(app.lang(), "status.loading"), false)
		app.startJob(job{kind: "state"})
		pSetTimer.Call(hwnd, 1, 150, 0)
		return 0
	case 0x0005: // WM_SIZE
		app.layout()
		app.repaint()
		return 0
	case 0x000F: // WM_PAINT
		app.paint(hwnd)
		return 0
	case 0x0010: // WM_CLOSE
		pDestroyWindow.Call(hwnd)
		return 0
	case 0x0002: // WM_DESTROY
		pKillTimer.Call(hwnd, 1)
		SaveSettings(app.settings)
		pPostQuitMessage.Call(0)
		return 0
	case 0x0111: // WM_COMMAND
		id := int(wParam & 0xffff)
		app.onCommand(id)
		return 0
	case 0x0201: // WM_LBUTTONDOWN
		x := int(int16(lParam & 0xffff))
		y := int(int16((lParam >> 16) & 0xffff))
		app.onClick(x, y)
		return 0
	case 0x020A: // WM_MOUSEWHEEL
		delta := int(int16((wParam >> 16) & 0xffff))
		app.scrollBy(-delta / 120 * 64)
		return 0
	case 0x0100: // WM_KEYDOWN
		switch int(wParam) {
		case 0x21: // Page Up
			app.scrollBy(-(app.clientH - contentY - statusH - 60))
		case 0x22: // Page Down
			app.scrollBy(app.clientH - contentY - statusH - 60)
		case 0x24: // Home
			app.setScroll(0)
		case 0x23: // End
			app.setScroll(app.scrollMax)
		case 0x74: // F5
			app.reload()
		}
		return 0
	case 0x0113: // WM_TIMER
		app.drainResults()
		return 0
	}
	r, _, _ := pDefWindowProcW.Call(hwnd, msg, wParam, lParam)
	return r
}

func (a *App) lang() string {
	if a.settings.Lang == "ro" {
		return "ro"
	}
	return "en"
}

func (a *App) dark() bool {
	switch a.settings.Theme {
	case "dark":
		return true
	case "light":
		return false
	}
	return systemIsDark()
}

func (a *App) activeTab() *Tab {
	if a.active < 0 || a.active >= len(a.tabs) {
		a.active = 0
		if len(a.tabs) == 0 {
			a.tabs = []*Tab{NewTab("#/")}
		}
	}
	return a.tabs[a.active]
}

func (a *App) setStatus(s string, isErr bool) {
	a.status = s
	a.statusErr = isErr
}

func (a *App) repaint() {
	if a.hwnd != 0 {
		pInvalidateRect.Call(uintptr(a.hwnd), 0, 0)
	}
}

func (a *App) font(px int, bold bool) uintptr {
	key := px * 2
	if bold {
		key++
	}
	if h, ok := a.fonts[key]; ok {
		return h
	}
	weight := uintptr(400)
	if bold {
		weight = 700
	}
	face := u16("Tahoma")
	h, _, _ := pCreateFontW.Call(
		uintptr(-px), 0, 0, 0, weight,
		0, 0, 0, 1, // DEFAULT_CHARSET
		0, 0, 5, // CLEARTYPE_QUALITY
		0, uintptr(unsafe.Pointer(face)),
	)
	a.fonts[key] = h
	return h
}

func (a *App) installMenu() {
	lang := a.lang()
	root, _, _ := pCreateMenu.Call()
	popup := func() uintptr {
		h, _, _ := pCreatePopupMenu.Call()
		return h
	}
	add := func(menu uintptr, flags uintptr, id uintptr, text string) {
		pAppendMenuW.Call(menu, flags, id, uintptr(unsafe.Pointer(u16(text))))
	}
	const mfString = 0x0000
	const mfPopup = 0x0010
	const mfSep = 0x0800

	// File
	file := popup()
	add(file, mfString, 40001, T(lang, "menu.newtab"))
	add(file, mfString, 40002, T(lang, "menu.closetab"))
	add(file, mfSep, 0, "")
	add(file, mfString, 40003, T(lang, "menu.signin"))
	add(file, mfString, 40004, T(lang, "menu.signout"))
	add(file, mfSep, 0, "")
	add(file, mfString, 40005, T(lang, "menu.exit"))
	add(root, mfPopup, file, T(lang, "menu.file"))

	// Edit
	edit := popup()
	add(edit, mfString, 40010, T(lang, "menu.copyaddr"))
	add(edit, mfString, 40011, T(lang, "menu.focussearch"))
	add(root, mfPopup, edit, T(lang, "menu.edit"))

	// View
	view := popup()
	add(view, mfString, 40020, T(lang, "menu.reload"))
	add(view, mfString, 40021, T(lang, "menu.back"))
	add(view, mfString, 40022, T(lang, "menu.forward"))
	add(view, mfString, 40023, T(lang, "menu.home"))
	add(view, mfSep, 0, "")
	theme := popup()
	add(theme, mfString, 40030, T(lang, "menu.theme.light"))
	add(theme, mfString, 40031, T(lang, "menu.theme.dark"))
	add(theme, mfString, 40032, T(lang, "menu.theme.system"))
	add(view, mfPopup, theme, T(lang, "menu.theme"))
	language := popup()
	add(language, mfString, 40034, T(lang, "menu.lang.en"))
	add(language, mfString, 40035, T(lang, "menu.lang.ro"))
	add(view, mfPopup, language, T(lang, "menu.lang"))
	add(root, mfPopup, view, T(lang, "menu.view"))

	// History
	hist := popup()
	add(hist, mfString, 40021, T(lang, "menu.back"))
	add(hist, mfString, 40022, T(lang, "menu.forward"))
	add(hist, mfSep, 0, "")
	add(hist, mfString, 40023, T(lang, "menu.home"))
	add(root, mfPopup, hist, T(lang, "menu.history"))

	// Bookmarks
	bms := popup()
	for i, b := range bookmarks {
		add(bms, mfString, uintptr(40100+i), T(lang, b.LabelKey))
	}
	add(root, mfPopup, bms, T(lang, "menu.bookmarks"))

	// Tools
	tools := popup()
	add(tools, mfString, 40040, T(lang, "menu.signin"))
	add(tools, mfString, 40041, T(lang, "menu.signout"))
	add(tools, mfSep, 0, "")
	add(tools, mfString, 40042, T(lang, "menu.settings"))
	add(tools, mfString, 40043, T(lang, "menu.site"))
	add(root, mfPopup, tools, T(lang, "menu.tools"))

	// Help
	help := popup()
	add(help, mfString, 40050, T(lang, "nav.faq"))
	add(help, mfString, 40051, T(lang, "nav.downloads"))
	add(help, mfString, 40052, T(lang, "nav.rules"))
	add(help, mfSep, 0, "")
	add(help, mfString, 40053, T(lang, "menu.about"))
	add(root, mfPopup, help, T(lang, "menu.help"))

	old := a.menu
	pSetMenu.Call(uintptr(a.hwnd), root)
	pDrawMenuBar.Call(uintptr(a.hwnd))
	a.menu = root
	if old != 0 {
		pDestroyMenu.Call(old)
	}
	// Toolbar button labels follow the language.
	for id, key := range map[int]string{
		idBtnBack: "toolbar.back", idBtnFwd: "toolbar.fwd", idBtnReload: "toolbar.reload",
		idBtnHome: "toolbar.home", idBtnGo: "toolbar.go", idBtnSearch: "toolbar.search",
	} {
		if h := a.btns[id]; h != 0 {
			pSetWindowTextW.Call(uintptr(h), uintptr(unsafe.Pointer(u16(T(lang, key)))))
		}
	}
}

func (a *App) createControls() {
	const (
		wsChild     = 0x40000000
		wsVisible   = 0x10000000
		wsTabStop   = 0x00010000
		wsVScroll   = 0x00200000
		esAutoH     = 0x0080
		esPassword  = 0x0020
		exClientEdge = 0x00000200
	)
	font := a.font(12, false)
	mk := func(class, text string, style, exStyle uintptr, id int) syscall.Handle {
		h, _, _ := pCreateWindowExW.Call(
			exStyle,
			uintptr(unsafe.Pointer(u16(class))),
			uintptr(unsafe.Pointer(u16(text))),
			style,
			0, 0, 10, 10,
			uintptr(a.hwnd), uintptr(id), 0, 0,
		)
		pSendMessageW.Call(h, 0x0030, font, 1) // WM_SETFONT
		return syscall.Handle(h)
	}
	btnStyle := uintptr(wsChild | wsVisible | wsTabStop)
	for id, key := range map[int]string{
		idBtnBack: "toolbar.back", idBtnFwd: "toolbar.fwd", idBtnReload: "toolbar.reload",
		idBtnHome: "toolbar.home", idBtnGo: "toolbar.go", idBtnSearch: "toolbar.search",
	} {
		a.btns[id] = mk("BUTTON", T(a.lang(), key), btnStyle, 0, id)
	}
	editStyle := uintptr(wsChild | wsTabStop | esAutoH)
	a.addrH = mk("EDIT", "", editStyle, exClientEdge, idAddr)
	a.searchH = mk("EDIT", "", editStyle, exClientEdge, idSearch)
	passStyle := uintptr(wsChild | wsTabStop | esAutoH | esPassword)
	a.edits[idLoginID] = mk("EDIT", "", editStyle, exClientEdge, idLoginID)
	a.edits[idLoginPass] = mk("EDIT", "", passStyle, exClientEdge, idLoginPass)
	a.edits[idRegUser] = mk("EDIT", "", editStyle, exClientEdge, idRegUser)
	a.edits[idRegName] = mk("EDIT", "", editStyle, exClientEdge, idRegName)
	a.edits[idRegEmail] = mk("EDIT", "", editStyle, exClientEdge, idRegEmail)
	a.edits[idRegPass] = mk("EDIT", "", passStyle, exClientEdge, idRegPass)
	a.edits[idRegConfirm] = mk("EDIT", "", passStyle, exClientEdge, idRegConfirm)
	a.edits[idPostEdit] = mk("EDIT", "", editStyle, exClientEdge, idPostEdit)
	a.edits[idCommentEdit] = mk("EDIT", "", editStyle, exClientEdge, idCommentEdit)
	a.edits[idMsgTo] = mk("EDIT", "", editStyle, exClientEdge, idMsgTo)
	a.edits[idMsgText] = mk("EDIT", "", editStyle, exClientEdge, idMsgText)
	_ = wsVScroll
	a.layout()
}

func (a *App) layout() {
	if a.hwnd == 0 {
		return
	}
	var rc winRect
	pGetClientRect.Call(uintptr(a.hwnd), uintptr(unsafe.Pointer(&rc)))
	w := int(rc.right)
	move := func(h syscall.Handle, x, y, cw, ch int) {
		if h != 0 {
			pMoveWindow.Call(uintptr(h), uintptr(x), uintptr(y), uintptr(cw), uintptr(ch), 1)
		}
	}
	move(a.btns[idBtnBack], 6, 4, 62, 28)
	move(a.btns[idBtnFwd], 70, 4, 74, 28)
	move(a.btns[idBtnReload], 146, 4, 64, 28)
	move(a.btns[idBtnHome], 212, 4, 58, 28)
	searchBtnW, searchW := 68, 150
	sbX := w - 8 - searchBtnW
	move(a.btns[idBtnSearch], sbX, 4, searchBtnW, 28)
	seX := sbX - 4 - searchW
	move(a.searchH, seX, 4, searchW, 26)
	move(a.btns[idBtnGo], seX-4-40, 4, 40, 28)
	addrW := seX - 4 - 40 - 8 - 274
	if addrW < 80 {
		addrW = 80
	}
	move(a.addrH, 274, 4, addrW, 26)
}

func (a *App) editH(id int) syscall.Handle { return a.edits[id] }

func (a *App) editText(id int) string {
	h, ok := a.edits[id]
	if !ok || h == 0 {
		return ""
	}
	n, _, _ := pGetWindowTextLengthW.Call(uintptr(h))
	if n == 0 {
		return ""
	}
	buf := make([]uint16, int(n)+1)
	pGetWindowTextW.Call(uintptr(h), uintptr(unsafe.Pointer(&buf[0])), uintptr(len(buf)))
	return syscall.UTF16ToString(buf)
}

func (a *App) setEditText(id int, text string) {
	if h := a.edits[id]; h != 0 {
		pSetWindowTextW.Call(uintptr(h), uintptr(unsafe.Pointer(u16(text))))
	}
}

func (a *App) clearEdit(id int) { a.setEditText(id, "") }

func (a *App) controlText(h syscall.Handle) string {
	n, _, _ := pGetWindowTextLengthW.Call(uintptr(h))
	if n == 0 {
		return ""
	}
	buf := make([]uint16, int(n)+1)
	pGetWindowTextW.Call(uintptr(h), uintptr(unsafe.Pointer(&buf[0])), uintptr(len(buf)))
	return syscall.UTF16ToString(buf)
}

func (a *App) focusControl(h syscall.Handle) {
	if h != 0 {
		pSetFocus.Call(uintptr(h))
	}
}

func (a *App) startJob(j job) {
	if a.busy {
		return
	}
	a.busy = true
	a.setStatus(T(a.lang(), "status.loading"), false)
	a.repaint()
	a.jobs <- j
}

func (a *App) ensureWorker() {
	if a.workerStarted {
		return
	}
	a.workerStarted = true
	go func() {
		for j := range a.jobs {
			a.results <- runJob(j)
		}
	}()
}

func (a *App) drainResults() {
	for {
		select {
		case res := <-a.results:
			a.onResult(res)
		default:
			return
		}
	}
}

func runJob(j job) jobResult {
	res := jobResult{job: j}
	switch j.kind {
	case "state":
		res.state, res.err = LoadState(j.token)
	case "login":
		tok, err := SignIn(j.a, j.b)
		if err != nil {
			res.err = err
			return res
		}
		res.token = tok
		res.state, res.err = LoadState(tok)
		if res.err == nil && (res.state == nil || res.state.CurrentUserID == "") {
			res.err = errKey("session")
		}
		if res.err == nil {
			res.msgKey = "signed_in"
		}
	case "register":
		tok, confirm, err := Register(j.a, j.b, j.c, j.d, j.e)
		if err != nil {
			res.err = err
			return res
		}
		if confirm {
			res.msgKey = "confirm_email"
			return res
		}
		res.token = tok
		res.state, res.err = LoadState(tok)
		if res.err == nil {
			res.msgKey = "signed_in"
		}
	case "logout":
		Logout(j.token)
		res.state, res.err = LoadState("")
	case "post":
		if res.err = AddPost(j.token, j.a); res.err == nil {
			res.msgKey = "posted"
		}
	case "like_post":
		res.err = TogglePostLike(j.token, j.id)
	case "like_media":
		res.err = ToggleMediaLike(j.token, j.id)
	case "comment":
		if res.err = AddComment(j.token, j.id, j.a); res.err == nil {
			res.msgKey = "commented"
		}
	case "follow":
		if res.err = ToggleFollow(j.token, j.a); res.err == nil {
			res.msgKey = "followed"
			res.flashArg = j.a
		}
	case "unfollow":
		if res.err = ToggleFollow(j.token, j.a); res.err == nil {
			res.msgKey = "unfollowed"
			res.flashArg = j.a
		}
	case "message":
		if res.err = SendMessage(j.token, j.a, j.b); res.err == nil {
			res.msgKey = "message_sent"
		}
	case "mark_read":
		if res.err = MarkConversationRead(j.token, j.a); res.err == nil {
			res.msgKey = "marked"
		}
	case "mark_all":
		if res.err = MarkNotificationsRead(j.token); res.err == nil {
			res.msgKey = "marked"
		}
	case "join":
		if res.err = ToggleCommunity(j.token, j.id); res.err == nil {
			res.msgKey = "joined"
		}
	case "leave":
		if res.err = ToggleCommunity(j.token, j.id); res.err == nil {
			res.msgKey = "left"
		}
	case "refresh":
		res.state, res.err = LoadState(j.token)
	default:
		res.err = errKey("generic")
	}
	if res.err == nil && res.state == nil && j.kind != "register" {
		res.state, res.err = LoadState(j.token)
	}
	return res
}

func (a *App) onResult(res jobResult) {
	a.busy = false
	lang := a.lang()
	if res.err != nil {
		a.setStatus(LocalizeError(lang, res.err), true)
		a.repaint()
		return
	}
	if res.token != "" {
		a.token = res.token
	}
	if res.state != nil {
		a.state = res.state
	}
	kind := res.job.kind
	switch kind {
	case "state", "refresh":
		a.setStatus(T(lang, "status.ready"), false)
	case "login":
		a.clearEdit(idLoginID)
		a.clearEdit(idLoginPass)
		name := ""
		if me := a.state.Me(); me != nil {
			name = me.DisplayName()
		}
		a.setStatus(TF(lang, "status.signed_in", name), false)
		if ParseLoc(a.activeTab().Route).Path == "/account" {
			a.navigate("#/")
		}
	case "register":
		a.clearEdit(idRegUser)
		a.clearEdit(idRegName)
		a.clearEdit(idRegEmail)
		a.clearEdit(idRegPass)
		a.clearEdit(idRegConfirm)
		if res.msgKey == "confirm_email" {
			a.setStatus(T(lang, "err.confirm_email"), false)
			a.navigate("#/account")
		} else {
			name := ""
			if me := a.state.Me(); me != nil {
				name = me.DisplayName()
			}
			a.setStatus(TF(lang, "status.signed_in", name), false)
			a.navigate("#/")
		}
	case "logout":
		a.token = ""
		a.setStatus(T(lang, "status.signed_out"), false)
		a.navigate("#/")
	default:
		if res.msgKey != "" {
			key := res.msgKey
			if !strings.Contains(key, ".") {
				key = "status." + key
			}
			if res.flashArg != "" {
				a.setStatus(TF(lang, key, res.flashArg), false)
			} else {
				a.setStatus(T(lang, key), false)
			}
		} else {
			a.setStatus(T(lang, "status.loaded"), false)
		}
		switch kind {
		case "post":
			a.clearEdit(idPostEdit)
		case "comment":
			a.clearEdit(idCommentEdit)
		case "message":
			a.clearEdit(idMsgText)
		}
	}
	a.scrollMax = 0
	a.repaint()
}

func (a *App) navigate(route string) {
	tab := a.activeTab()
	tab.Go(route)
	a.afterNavigate()
}

func (a *App) afterNavigate() {
	tab := a.activeTab()
	pSetWindowTextW.Call(uintptr(a.addrH), uintptr(unsafe.Pointer(u16("trilora://app"+tab.Route))))
	loc := ParseLoc(tab.Route)
	if loc.Path == "/messages" {
		if to := loc.Get("to"); to != "" {
			a.setEditText(idMsgTo, to)
		}
	}
	a.scrollMax = 0
	a.repaint()
}

func (a *App) goBack() {
	if a.activeTab().Back() {
		a.afterNavigate()
	}
}

func (a *App) goForward() {
	if a.activeTab().Forward() {
		a.afterNavigate()
	}
}

func (a *App) reload() {
	a.activeTab().Reload()
	a.startJob(job{kind: "refresh", token: a.token})
}

func (a *App) newTab() {
	if len(a.tabs) >= 8 {
		return
	}
	a.tabs = append(a.tabs, NewTab("#/"))
	a.active = len(a.tabs) - 1
	a.afterNavigate()
}

func (a *App) closeTab(index int) {
	if index < 0 || index >= len(a.tabs) {
		return
	}
	if len(a.tabs) == 1 {
		a.tabs[0] = NewTab("#/")
		a.active = 0
	} else {
		a.tabs = append(a.tabs[:index], a.tabs[index+1:]...)
		if a.active >= len(a.tabs) {
			a.active = len(a.tabs) - 1
		} else if index < a.active {
			a.active--
		}
	}
	a.afterNavigate()
}

func (a *App) scrollBy(delta int) {
	a.setScroll(a.activeTab().Scroll + delta)
}

func (a *App) setScroll(v int) {
	if v < 0 {
		v = 0
	}
	if v > a.scrollMax {
		v = a.scrollMax
	}
	if a.activeTab().Scroll != v {
		a.activeTab().Scroll = v
		a.repaint()
	}
}

func (a *App) onCommand(id int) {
	lang := a.lang()
	switch {
	case id == idBtnBack:
		a.goBack()
	case id == idBtnFwd:
		a.goForward()
	case id == idBtnReload:
		a.reload()
	case id == idBtnHome:
		a.navigate("#/")
	case id == idBtnGo:
		a.submitAddress()
	case id == idBtnSearch:
		a.submitSearch()
	case id == 40001:
		a.newTab()
	case id == 40002:
		a.closeTab(a.active)
	case id == 40003, id == 40040:
		a.navigate("#/account")
	case id == 40004, id == 40041:
		a.act("logout")
	case id == 40005:
		pDestroyWindow.Call(uintptr(a.hwnd))
	case id == 40010:
		copyClipboard(a.activeTab().Route)
		a.setStatus(a.activeTab().Route, false)
		a.repaint()
	case id == 40011:
		a.focusControl(a.searchH)
	case id == 40020:
		a.reload()
	case id == 40021:
		a.goBack()
	case id == 40022:
		a.goForward()
	case id == 40023:
		a.navigate("#/")
	case id == 40030:
		a.settings.Theme = "light"
		SaveSettings(a.settings)
		a.installMenu()
		a.setStatus(T(lang, "status.theme"), false)
		a.repaint()
	case id == 40031:
		a.settings.Theme = "dark"
		SaveSettings(a.settings)
		a.installMenu()
		a.setStatus(T(lang, "status.theme"), false)
		a.repaint()
	case id == 40032:
		a.settings.Theme = "system"
		SaveSettings(a.settings)
		a.installMenu()
		a.setStatus(T(lang, "status.theme"), false)
		a.repaint()
	case id == 40034:
		a.settings.Lang = "en"
		SaveSettings(a.settings)
		a.installMenu()
		a.setStatus(T(a.lang(), "status.lang"), false)
		a.repaint()
	case id == 40035:
		a.settings.Lang = "ro"
		SaveSettings(a.settings)
		a.installMenu()
		a.setStatus(T(a.lang(), "status.lang"), false)
		a.repaint()
	case id == 40042:
		base := os.Getenv("APPDATA")
		if base == "" {
			base, _ = os.UserHomeDir()
		}
		openURL(filepath.Join(base, "TRILORA"))
	case id == 40043:
		openURL(SiteURL)
	case id == 40050:
		a.navigate("#/faq")
	case id == 40051:
		a.navigate("#/downloads")
	case id == 40052:
		a.navigate("#/rules")
	case id == 40053:
		a.navigate("#/about")
	case id >= 40100 && id < 40100+len(bookmarks):
		a.navigate(bookmarks[id-40100].Route)
	}
}

func (a *App) submitAddress() {
	raw := strings.TrimSpace(a.controlText(a.addrH))
	kind, value := NormalizeAddress(raw)
	switch kind {
	case "route":
		a.navigate(value)
	case "url":
		openURL(value)
		a.setStatus(raw, false)
		a.repaint()
	case "search":
		a.searchQuery = value
		a.navigate("#/search")
	}
}

func (a *App) submitSearch() {
	q := strings.TrimSpace(a.controlText(a.searchH))
	if q == "" {
		a.focusControl(a.searchH)
		return
	}
	a.searchQuery = q
	a.navigate("#/search")
}

func (a *App) act(cmd string) {
	name, arg := cmd, ""
	if i := strings.Index(cmd, ":"); i >= 0 {
		name, arg = cmd[:i], cmd[i+1:]
	}
	needSignIn := func() bool {
		if a.token == "" {
			a.setStatus(T(a.lang(), "err.signin"), true)
			a.repaint()
			return false
		}
		return true
	}
	switch name {
	case "signin":
		a.startJob(job{kind: "login", a: a.editText(idLoginID), b: a.editText(idLoginPass)})
	case "register":
		a.startJob(job{
			kind: "register",
			a:    a.editText(idRegUser), b: a.editText(idRegName), c: a.editText(idRegEmail),
			d: a.editText(idRegPass), e: a.editText(idRegConfirm),
		})
	case "logout":
		if a.token != "" {
			a.startJob(job{kind: "logout", token: a.token})
		}
	case "post":
		if needSignIn() {
			a.startJob(job{kind: "post", a: a.editText(idPostEdit), token: a.token})
		}
	case "like_post":
		if needSignIn() {
			a.startJob(job{kind: "like_post", id: arg, token: a.token})
		}
	case "like_media":
		if needSignIn() {
			a.startJob(job{kind: "like_media", id: arg, token: a.token})
		}
	case "comment":
		if needSignIn() {
			a.startJob(job{kind: "comment", id: arg, a: a.editText(idCommentEdit), token: a.token})
		}
	case "follow", "unfollow":
		if needSignIn() {
			a.startJob(job{kind: name, a: arg, token: a.token})
		}
	case "join", "leave":
		if needSignIn() {
			a.startJob(job{kind: name, id: arg, token: a.token})
		}
	case "message":
		if needSignIn() {
			a.startJob(job{kind: "message", a: a.editText(idMsgTo), b: a.editText(idMsgText), token: a.token})
		}
	case "mark_read":
		if needSignIn() {
			a.startJob(job{kind: "mark_read", a: arg, token: a.token})
		}
	case "mark_all":
		if needSignIn() {
			a.startJob(job{kind: "mark_all", token: a.token})
		}
	case "refresh":
		a.startJob(job{kind: "refresh", token: a.token})
	case "newtab":
		a.newTab()
	case "closetab":
		idx := 0
		fmt.Sscanf(arg, "%d", &idx)
		a.closeTab(idx)
	case "selecttab":
		idx := 0
		fmt.Sscanf(arg, "%d", &idx)
		if idx >= 0 && idx < len(a.tabs) {
			a.active = idx
			a.afterNavigate()
		}
	case "lang_toggle":
		if a.lang() == "ro" {
			a.settings.Lang = "en"
		} else {
			a.settings.Lang = "ro"
		}
		SaveSettings(a.settings)
		a.installMenu()
		a.setStatus(T(a.lang(), "status.lang"), false)
		a.repaint()
	case "theme_cycle":
		switch a.settings.Theme {
		case "light":
			a.settings.Theme = "dark"
		case "dark":
			a.settings.Theme = "system"
		default:
			a.settings.Theme = "light"
		}
		SaveSettings(a.settings)
		a.setStatus(T(a.lang(), "status.theme"), false)
		a.repaint()
	}
}

func (a *App) onClick(x, y int) {
	for i := len(a.regions) - 1; i >= 0; i-- {
		r := a.regions[i].r
		if x >= int(r.left) && x < int(r.right) && y >= int(r.top) && y < int(r.bottom) {
			action := a.regions[i].action
			pSetFocus.Call(uintptr(a.hwnd))
			a.dispatch(action)
			return
		}
	}
}

func (a *App) dispatch(action string) {
	switch {
	case strings.HasPrefix(action, "nav:"):
		a.navigate(action[4:])
	case strings.HasPrefix(action, "ext:"):
		openURL(action[4:])
		a.setStatus(T(a.lang(), "status.ready"), false)
		a.repaint()
	case strings.HasPrefix(action, "act:"):
		a.act(action[4:])
	}
}

// onEnter handles Enter inside an edit control or the address bar.
func (a *App) onEnter(focus uintptr) bool {
	if focus == uintptr(a.addrH) {
		a.submitAddress()
		return true
	}
	if focus == uintptr(a.searchH) {
		a.submitSearch()
		return true
	}
	switch syscall.Handle(focus) {
	case a.edits[idLoginID], a.edits[idLoginPass]:
		a.act("signin")
		return true
	case a.edits[idRegUser], a.edits[idRegName], a.edits[idRegEmail], a.edits[idRegPass], a.edits[idRegConfirm]:
		a.act("register")
		return true
	case a.edits[idPostEdit]:
		a.act("post")
		return true
	case a.edits[idCommentEdit]:
		if m := a.currentMediaID(); m != "" {
			a.act("comment:" + m)
		}
		return true
	case a.edits[idMsgText]:
		a.act("message")
		return true
	case a.edits[idMsgTo]:
		a.focusControl(a.edits[idMsgText])
		return true
	}
	return false
}

func (a *App) currentMediaID() string {
	loc := ParseLoc(a.activeTab().Route)
	if loc.Path == "/media" {
		return loc.Seg(1)
	}
	return ""
}

var wndProcCallback = syscall.NewCallback(wndProc)

func main() {
	a := app
	a.settings = LoadSettings()
	a.ensureWorker()

	hInstance, _, _ := pGetModuleHandleW.Call(0)
	className := u16("TriloraLegacyWindow")
	var wc wndClassEx
	wc.cbSize = uint32(unsafe.Sizeof(wc))
	wc.style = 0x0002 // CS_HREDRAW | CS_VREDRAW? (0x0001|0x0002)
	wc.style = 0x0003
	wc.lpfnWndProc = wndProcCallback
	wc.hInstance = hInstance
	wc.hIcon, _, _ = pLoadIconW.Call(0, 32512)
	wc.hCursor, _, _ = pLoadCursorW.Call(0, 32512)
	wc.lpszClassName = className
	if r, _, _ := pRegisterClassExW.Call(uintptr(unsafe.Pointer(&wc))); r == 0 {
		messageBox(T(a.lang(), "app.title"), "Could not register the window class.", 0x10)
		return
	}

	title := "TRILORA Desktop " + AppVersion + " — Windows 7 Edition"
	hwnd, _, _ := pCreateWindowExW.Call(
		0, uintptr(unsafe.Pointer(className)), uintptr(unsafe.Pointer(u16(title))),
		0x00CF0000, // WS_OVERLAPPEDWINDOW
		0x80000000, 0x80000000, 1100, 760, // CW_USEDEFAULT
		0, 0, hInstance, 0,
	)
	if hwnd == 0 {
		messageBox(T(a.lang(), "app.title"), "Could not create the main window.", 0x10)
		return
	}
	a.hwnd = syscall.Handle(hwnd)
	pShowWindow.Call(hwnd, 5) // SW_SHOW
	pUpdateWindow.Call(hwnd)
	pSetForegroundWindow.Call(hwnd)

	var msg winMsg
	for {
		r, _, _ := pGetMessageW.Call(uintptr(unsafe.Pointer(&msg)), 0, 0, 0)
		if int32(r) <= 0 {
			break
		}
		if msg.message == 0x0100 && msg.wParam == 0x0D { // WM_KEYDOWN VK_RETURN
			focus, _, _ := pGetFocus.Call()
			if focus != 0 && a.onEnter(focus) {
				continue
			}
		}
		pTranslateMessage.Call(uintptr(unsafe.Pointer(&msg)))
		pDispatchMessageW.Call(uintptr(unsafe.Pointer(&msg)))
	}
}
