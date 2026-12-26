//go:build windows

package main

import (
	"fmt"
	"strings"
	"syscall"
	"unsafe"
)

type rectI struct {
	x, y, w, h int
}

type region struct {
	r      winRect
	action string
}

type themeColors struct {
	chromeTop, chromeBottom, chromeBar, chromeBorder uintptr
	tabActive, tabIdle, tabActiveText, tabIdleText   uintptr
	page, panel, panelBorder, text, muted, heading   uintptr
	link, visited                                    uintptr
	btnFace, btnBorder, btnText                      uintptr
	accent, accentText, accentEdge                   uintptr
	brandGreen, brandPink                           uintptr
	statusBg, errorText                              uintptr
}

func themeFor(dark bool) *themeColors {
	if dark {
		return &themeColors{
			chromeTop: rgb(38, 50, 63), chromeBottom: rgb(26, 35, 45), chromeBar: rgb(33, 44, 56), chromeBorder: rgb(12, 17, 23),
			tabActive: rgb(45, 59, 75), tabIdle: rgb(24, 33, 43), tabActiveText: rgb(230, 238, 246), tabIdleText: rgb(180, 196, 212),
			page: rgb(19, 28, 37), panel: rgb(27, 39, 51), panelBorder: rgb(51, 70, 90), text: rgb(230, 238, 246), muted: rgb(157, 176, 195), heading: rgb(191, 216, 240),
			link: rgb(124, 192, 255), visited: rgb(208, 168, 255),
			btnFace: rgb(42, 57, 72), btnBorder: rgb(74, 96, 118), btnText: rgb(230, 238, 246),
			accent: rgb(60, 127, 196), accentText: rgb(255, 255, 255), accentEdge: rgb(28, 72, 120),
			brandGreen: rgb(143, 190, 50), brandPink: rgb(232, 76, 150),
			statusBg: rgb(26, 35, 45), errorText: rgb(255, 150, 150),
		}
	}
	return &themeColors{
		chromeTop: rgb(233, 239, 247), chromeBottom: rgb(198, 212, 230), chromeBar: rgb(226, 232, 240), chromeBorder: rgb(143, 163, 184),
		tabActive: rgb(255, 255, 255), tabIdle: rgb(213, 223, 236), tabActiveText: rgb(16, 58, 99), tabIdleText: rgb(42, 59, 76),
		page: rgb(255, 255, 255), panel: rgb(245, 248, 252), panelBorder: rgb(184, 199, 217), text: rgb(27, 37, 48), muted: rgb(85, 103, 122), heading: rgb(20, 61, 102),
		link: rgb(6, 69, 173), visited: rgb(85, 26, 139),
		btnFace: rgb(220, 227, 236), btnBorder: rgb(143, 163, 184), btnText: rgb(20, 33, 46),
		accent: rgb(46, 111, 183), accentText: rgb(255, 255, 255), accentEdge: rgb(29, 78, 132),
		brandGreen: rgb(127, 181, 24), brandPink: rgb(216, 28, 127),
		statusBg: rgb(226, 232, 240), errorText: rgb(176, 0, 32),
	}
}

const (
	dtLeft        = 0x0000
	dtCenter      = 0x0001
	dtRight       = 0x0002
	dtVCenter     = 0x0004
	dtWordBreak   = 0x0010
	dtSingleLine  = 0x0020
	dtNoPrefix    = 0x0800
	dtUnderline   = 0x2000
	dtCalcRect    = 0x0400
	dtEndEllipsis = 0x8000
)

func fillRect(hdc uintptr, x, y, w, h int, color uintptr) {
	if w <= 0 || h <= 0 {
		return
	}
	r := winRect{int32(x), int32(y), int32(x + w), int32(y + h)}
	br, _, _ := pCreateSolidBrush.Call(color)
	pFillRect.Call(hdc, uintptr(unsafe.Pointer(&r)), br)
	pDeleteObject.Call(br)
}

func lighten(color uintptr, amount int) uintptr {
	r := int(color&0xff) + amount
	g := int((color>>8)&0xff) + amount
	b := int((color>>16)&0xff) + amount
	if r > 255 {
		r = 255
	}
	if g > 255 {
		g = 255
	}
	if b > 255 {
		b = 255
	}
	return rgb(r, g, b)
}

func vGradient(hdc uintptr, x, y, w, h int, top, bottom uintptr) {
	if h <= 0 || w <= 0 {
		return
	}
	tr, tg, tb := int(top&0xff), int((top>>8)&0xff), int((top>>16)&0xff)
	br, bg, bb := int(bottom&0xff), int((bottom>>8)&0xff), int((bottom>>16)&0xff)
	for i := 0; i < h; i++ {
		r, g, b := tr, tg, tb
		if h > 1 {
			r = tr + (br-tr)*i/(h-1)
			g = tg + (bg-tg)*i/(h-1)
			b = tb + (bb-tb)*i/(h-1)
		}
		fillRect(hdc, x, y+i, w, 1, rgb(r, g, b))
	}
}

func (a *App) measureText(s string, px int, bold bool) int {
	dc, _, _ := pGetDC.Call(0)
	if dc == 0 {
		return len(s) * px / 2
	}
	font := a.font(px, bold)
	old, _, _ := pSelectObject.Call(dc, font)
	utf := syscall.StringToUTF16(s)
	if len(utf) > 0 {
		utf = utf[:len(utf)-1]
	}
	var sz winSize
	pGetTextExtentPoint32.Call(dc, uintptr(unsafe.Pointer(&utf[0])), uintptr(len(utf)), uintptr(unsafe.Pointer(&sz)))
	pSelectObject.Call(dc, old)
	pReleaseDC.Call(0, dc)
	if sz.cx < 0 {
		return 0
	}
	return int(sz.cx)
}

func (a *App) drawText(hdc uintptr, s string, x, y, w, h, px int, color uintptr, bold bool, format uintptr) {
	if w <= 0 || h <= 0 || s == "" {
		return
	}
	font := a.font(px, bold)
	old, _, _ := pSelectObject.Call(hdc, font)
	pSetBkMode.Call(hdc, 1)
	pSetTextColor.Call(hdc, color)
	r := winRect{int32(x), int32(y), int32(x + w), int32(y + h)}
	txt := syscall.StringToUTF16(s)
	pDrawTextW.Call(hdc, uintptr(unsafe.Pointer(&txt[0])), uintptr(len(txt)-1), uintptr(unsafe.Pointer(&r)), format)
	pSelectObject.Call(hdc, old)
}

func (a *App) measureWrapped(hdc uintptr, s string, px int, bold bool, w int) int {
	if s == "" || w <= 0 {
		return 0
	}
	font := a.font(px, bold)
	old, _, _ := pSelectObject.Call(hdc, font)
	r := winRect{0, 0, int32(w), 0}
	txt := syscall.StringToUTF16(s)
	pDrawTextW.Call(hdc, uintptr(unsafe.Pointer(&txt[0])), uintptr(len(txt)-1), uintptr(unsafe.Pointer(&r)), dtCalcRect|dtWordBreak|dtNoPrefix)
	pSelectObject.Call(hdc, old)
	return int(r.bottom-r.top) + 2
}

type Canvas struct {
	hdc    uintptr
	app    *App
	th     *themeColors
	lang   string
	vy     int
	vw     int
	vh     int
	scroll int
}

func (c *Canvas) absY(local int) int { return c.vy - c.scroll + local }

func (c *Canvas) addRegion(x, y, w, h int, action string) {
	top := c.absY(y)
	bottom := top + h
	vt, vb := c.vy, c.vy+c.vh
	if bottom <= vt || top >= vb {
		return
	}
	if top < vt {
		top = vt
	}
	if bottom > vb {
		bottom = vb
	}
	c.app.regions = append(c.app.regions, region{r: winRect{int32(x), int32(top), int32(x + w), int32(bottom)}, action: action})
}

func (c *Canvas) Fill(x, y, w, h int, color uintptr) {
	fillRect(c.hdc, x, c.absY(y), w, h, color)
}

func (c *Canvas) Border(x, y, w, h int, color uintptr) {
	c.Fill(x, y, w, 1, color)
	c.Fill(x, y+h-1, w, 1, color)
	c.Fill(x, y, 1, h, color)
	c.Fill(x+w-1, y, 1, h, color)
}

func (c *Canvas) Panel(x, y, w, h int) {
	c.Fill(x, y, w, h, c.th.panel)
	c.Border(x, y, w, h, c.th.panelBorder)
}

func (c *Canvas) Circle(x, y, size int, color uintptr) {
	br, _, _ := pCreateSolidBrush.Call(color)
	oldBr, _, _ := pSelectObject.Call(c.hdc, br)
	oldPen, _, _ := pSelectObject.Call(c.hdc, 8) // NULL_PEN stock object
	top := c.absY(y)
	pEllipse.Call(c.hdc, uintptr(x), uintptr(top), uintptr(x+size), uintptr(top+size))
	pSelectObject.Call(c.hdc, oldPen)
	pSelectObject.Call(c.hdc, oldBr)
	pDeleteObject.Call(br)
}

func (c *Canvas) Text(x, y, w, h int, s string, px int, color uintptr, bold bool, format uintptr) {
	c.app.drawText(c.hdc, s, x, c.absY(y), w, h, px, color, bold, format|dtNoPrefix)
}

func (c *Canvas) TextWrap(x, y, w int, s string, px int, color uintptr, bold bool) int {
	h := c.app.measureWrapped(c.hdc, s, px, bold, w)
	if h > 0 {
		c.app.drawText(c.hdc, s, x, c.absY(y), w, h, px, color, bold, dtWordBreak|dtNoPrefix)
	}
	return h
}

// LinkColor draws an underlined link and registers its click region.
func (c *Canvas) LinkColor(x, y int, s, action string, px int, bold bool, color uintptr) int {
	w := c.app.measureText(s, px, bold) + 2
	c.app.drawText(c.hdc, s, x, c.absY(y), w+2, px+8, px, color, bold, dtSingleLine|dtUnderline|dtNoPrefix)
	c.addRegion(x-1, y-2, w+4, px+10, action)
	return w
}

func (c *Canvas) Link(x, y int, s, action string, px int, bold bool) int {
	return c.LinkColor(x, y, s, action, px, bold, c.th.link)
}

// NavLink draws a plain (not underlined) navigation link.
func (c *Canvas) NavLink(x, y int, s, action string, px int, bold bool) int {
	w := c.app.measureText(s, px, bold) + 2
	col := c.th.link
	if bold {
		col = c.th.heading
	}
	c.app.drawText(c.hdc, s, x, c.absY(y), w+2, px+8, px, col, bold, dtSingleLine|dtNoPrefix)
	c.addRegion(x-2, y-3, w+4, px+10, action)
	return w
}

func (c *Canvas) Button(x, y, w, h int, label, action string, primary bool) {
	base, edge, txt := c.th.btnFace, c.th.btnBorder, c.th.btnText
	if primary {
		base, edge, txt = c.th.accent, c.th.accentEdge, c.th.accentText
	}
	c.Fill(x, y, w, h, base)
	c.Fill(x+1, y+1, w-2, 1, lighten(base, 38))
	c.Fill(x, y+h-1, w, 1, edge)
	c.Fill(x, y, 1, h, edge)
	c.Fill(x+w-1, y, 1, h, edge)
	c.app.drawText(c.hdc, label, x, c.absY(y), w, h, 12, txt, primary, dtCenter|dtSingleLine|dtVCenter|dtNoPrefix|dtEndEllipsis)
	c.addRegion(x, y, w, h, action)
}

// Input records where a native EDIT control must be placed on this page.
func (c *Canvas) Input(id, x, y, w, h int) {
	c.app.editRects[id] = winRect{int32(x), int32(y), int32(x + w), int32(y + h)}
}

func (c *Canvas) Avatar(x, y, size int, u *User) {
	color := c.th.accent
	initial := "?"
	if u != nil {
		color = parseHexColor(u.Color, c.th.accent)
		initial = initialOf(u.DisplayName())
	}
	c.Circle(x, y, size, color)
	c.Text(x, y+size/5, size, size-size/5, initial, size/2, rgb(255, 255, 255), true, dtCenter|dtSingleLine)
}

func initialOf(name string) string {
	for _, r := range strings.TrimSpace(name) {
		return strings.ToUpper(string(r))
	}
	return "?"
}

func formatDate(s string) string {
	if len(s) >= 16 {
		return strings.Replace(s[:16], "T", " ", 1)
	}
	return s
}

func (a *App) addClientRegion(x, y, w, h int, action string) {
	a.regions = append(a.regions, region{r: winRect{int32(x), int32(y), int32(x + w), int32(y + h)}, action: action})
}

func paintChrome(hdc uintptr, W, H int, th *themeColors, lang string) {
	a := app
	// Toolbar background.
	vGradient(hdc, 0, 0, W, toolbarH, th.chromeTop, th.chromeBottom)
	fillRect(hdc, 0, toolbarH-1, W, 1, th.chromeBorder)

	// Tabs bar.
	fillRect(hdc, 0, toolbarH, W, tabsH, th.chromeBar)
	fillRect(hdc, 0, toolbarH+tabsH-1, W, 1, th.chromeBorder)
	x := 6
	for i, t := range a.tabs {
		title := truncate(T(lang, routeTitleKey(t.Route)), 24)
		active := i == a.active
		tw := a.measureText(title, 12, active) + 46
		if tw < 100 {
			tw = 100
		}
		if x+tw > W-34 {
			break
		}
		if active {
			fillRect(hdc, x, toolbarH+3, tw, tabsH-3, th.tabActive)
			fillRect(hdc, x, toolbarH+3, tw, 2, th.accent)
			fillRect(hdc, x, toolbarH+3, 1, tabsH-3, th.chromeBorder)
			fillRect(hdc, x+tw-1, toolbarH+3, 1, tabsH-3, th.chromeBorder)
		} else {
			fillRect(hdc, x, toolbarH+6, tw, tabsH-6, th.tabIdle)
			fillRect(hdc, x, toolbarH+6, tw, 1, th.chromeBorder)
		}
		col := th.tabIdleText
		if active {
			col = th.tabActiveText
		}
		a.drawText(hdc, title, x+10, toolbarH+8, tw-32, 18, 12, col, active, dtLeft|dtSingleLine|dtVCenter|dtEndEllipsis|dtNoPrefix)
		cx := x + tw - 22
		a.drawText(hdc, "x", cx, toolbarH+8, 18, 16, 11, th.muted, false, dtCenter|dtSingleLine|dtVCenter|dtNoPrefix)
		a.addClientRegion(cx, toolbarH+5, 18, 20, fmt.Sprintf("act:closetab:%d", i))
		a.addClientRegion(x, toolbarH+3, tw, tabsH-3, fmt.Sprintf("act:selecttab:%d", i))
		x += tw + 2
	}
	a.drawText(hdc, "+", x+2, toolbarH+7, 24, 18, 15, th.text, true, dtCenter|dtSingleLine|dtVCenter|dtNoPrefix)
	a.addClientRegion(x, toolbarH+4, 26, 22, "act:newtab")

	// Bookmarks bar.
	bmY := toolbarH + tabsH
	fillRect(hdc, 0, bmY, W, bmH, th.chromeBar)
	fillRect(hdc, 0, bmY+bmH-1, W, 1, th.chromeBorder)
	bx := 8
	curPath := ParseLoc(a.activeTab().Route).Path
	for _, b := range bookmarks {
		label := T(lang, b.LabelKey)
		bw := a.measureText(label, 11, false) + 14
		if bx+bw > W-8 {
			break
		}
		col := th.link
		if curPath == strings.TrimPrefix(b.Route, "#") {
			col = th.heading
		}
		a.drawText(hdc, label, bx+7, bmY+5, bw-14, 16, 11, col, false, dtLeft|dtSingleLine|dtVCenter|dtNoPrefix)
		a.addClientRegion(bx, bmY+2, bw, bmH-4, "nav:"+b.Route)
		bx += bw
	}

	// Status bar.
	sy := H - statusH
	fillRect(hdc, 0, sy, W, statusH, th.statusBg)
	fillRect(hdc, 0, sy, W, 1, th.chromeBorder)
	col := th.text
	if a.statusErr {
		col = th.errorText
	}
	a.drawText(hdc, a.status, 8, sy+3, W-330, 16, 11, col, false, dtLeft|dtSingleLine|dtVCenter|dtEndEllipsis|dtNoPrefix)
	rx := W - 8
	seg := func(text, action string, color uintptr) {
		tw := a.measureText(text, 11, false) + 2
		rx -= tw
		a.drawText(hdc, text, rx, sy+3, tw+2, 16, 11, color, false, dtRight|dtSingleLine|dtVCenter|dtNoPrefix)
		if action != "" {
			a.addClientRegion(rx-2, sy+2, tw+4, statusH-4, action)
		}
		rx -= 8
		// separator
		rx -= 6
		a.drawText(hdc, "|", rx, sy+3, 6, 16, 11, th.muted, false, dtCenter|dtSingleLine|dtVCenter|dtNoPrefix)
		rx -= 2
	}
	ver := "TRILORA Desktop " + AppVersion
	vw := a.measureText(ver, 11, false)
	rx -= vw
	a.drawText(hdc, ver, rx, sy+3, vw+2, 16, 11, th.muted, false, dtLeft|dtSingleLine|dtVCenter|dtNoPrefix)
	rx -= 8
	langLabel := "RO"
	if lang == "ro" {
		langLabel = "EN"
	}
	seg(langLabel, "act:lang_toggle", th.link)
	seg(T(lang, "theme."+a.settings.Theme), "act:theme_cycle", th.link)
}

func paintScrollbar(hdc uintptr, W, H int, th *themeColors, contentH, vh, scroll int) {
	if contentH <= vh || vh <= 0 {
		return
	}
	x := W - 16
	fillRect(hdc, x, contentY, 16, vh, th.chromeBar)
	fillRect(hdc, x, contentY, 1, vh, th.chromeBorder)
	thumbH := vh * vh / contentH
	if thumbH < 26 {
		thumbH = 26
	}
	maxScroll := contentH - vh
	thumbY := contentY
	if maxScroll > 0 {
		thumbY += (vh - thumbH) * scroll / maxScroll
	}
	fillRect(hdc, x+3, thumbY, 10, thumbH, th.tabIdle)
	fillRect(hdc, x+3, thumbY, 10, 1, th.chromeBorder)
	fillRect(hdc, x+3, thumbY+thumbH-1, 10, 1, th.chromeBorder)
	fillRect(hdc, x+3, thumbY, 1, thumbH, th.chromeBorder)
	fillRect(hdc, x+12, thumbY, 1, thumbH, th.chromeBorder)
}

func (a *App) clampScroll() {
	t := a.activeTab()
	if t.Scroll < 0 {
		t.Scroll = 0
	}
	if t.Scroll > a.scrollMax {
		t.Scroll = a.scrollMax
	}
}

func (a *App) placeInputs(H int) {
	windowTop := contentY
	windowBottom := H - statusH
	visible := map[int]bool{}
	scroll := a.activeTab().Scroll
	for id, r := range a.editRects {
		h := a.edits[id]
		if h == 0 {
			continue
		}
		w := int(r.right - r.left)
		ht := int(r.bottom - r.top)
		lx := int(r.left)
		ly := contentY - scroll + int(r.top)
		if ly >= windowTop && ly+ht <= windowBottom && lx+w <= a.clientW-16 {
			pMoveWindow.Call(uintptr(h), uintptr(lx), uintptr(ly), uintptr(w), uintptr(ht), 1)
			pShowWindow.Call(uintptr(h), 5) // SW_SHOW
			visible[id] = true
			// Keep the system background white; native EDIT controls use classic colors.
		}
	}
	for id, h := range a.edits {
		if !visible[id] {
			pShowWindow.Call(uintptr(h), 0) // SW_HIDE
		}
	}
}

func (a *App) paint(hwnd uintptr) {
	var ps paintStruct
	hdc, _, _ := pBeginPaint.Call(hwnd, uintptr(unsafe.Pointer(&ps)))
	if hdc == 0 {
		return
	}
	var rc winRect
	pGetClientRect.Call(hwnd, uintptr(unsafe.Pointer(&rc)))
	W, H := int(rc.right), int(rc.bottom)
	a.clientH = H
	a.clientW = W
	a.regions = a.regions[:0]
	a.editRects = map[int]winRect{}
	if W < 240 || H < 220 {
		pEndPaint.Call(hwnd, uintptr(unsafe.Pointer(&ps)))
		return
	}
	lang := a.lang()
	th := themeFor(a.dark())
	fillRect(hdc, 0, 0, W, H, th.page)
	paintChrome(hdc, W, H, th, lang)
	a.clampScroll()
	tab := a.activeTab()
	vw := W - 16
	vh := H - contentY - statusH
	c := &Canvas{hdc: hdc, app: a, th: th, lang: lang, vy: contentY, vw: vw, vh: vh, scroll: tab.Scroll}
	pSaveDC.Call(hdc)
	pIntersectClipRect.Call(hdc, 0, contentY, uintptr(vw), uintptr(H-statusH))
	contentH := a.paintPage(c, ParseLoc(tab.Route), vw)
	pRestoreDC.Call(hdc, ^uintptr(0))
	if contentH > vh {
		a.scrollMax = contentH - vh
	} else {
		a.scrollMax = 0
	}
	if tab.Scroll > a.scrollMax {
		tab.Scroll = a.scrollMax
		c.scroll = tab.Scroll
	}
	paintScrollbar(hdc, W, H, th, contentH, vh, tab.Scroll)
	a.placeInputs(H)
	pEndPaint.Call(hwnd, uintptr(unsafe.Pointer(&ps)))
}

func pFocusInvalidHack() {}

var _ = syscall.Handle(0)
