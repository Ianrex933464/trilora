//go:build windows

package main

import (
	"strconv"
	"strings"
	"syscall"
	"unsafe"
)

var (
	user32   = syscall.NewLazyDLL("user32.dll")
	gdi32    = syscall.NewLazyDLL("gdi32.dll")
	shell32  = syscall.NewLazyDLL("shell32.dll")
	kernel32 = syscall.NewLazyDLL("kernel32.dll")
	advapi32 = syscall.NewLazyDLL("advapi32.dll")
)

var (
	pRegisterClassExW     = user32.NewProc("RegisterClassExW")
	pCreateWindowExW      = user32.NewProc("CreateWindowExW")
	pDefWindowProcW       = user32.NewProc("DefWindowProcW")
	pShowWindow           = user32.NewProc("ShowWindow")
	pUpdateWindow         = user32.NewProc("UpdateWindow")
	pGetMessageW          = user32.NewProc("GetMessageW")
	pTranslateMessage     = user32.NewProc("TranslateMessage")
	pDispatchMessageW     = user32.NewProc("DispatchMessageW")
	pPostQuitMessage      = user32.NewProc("PostQuitMessage")
	pSendMessageW         = user32.NewProc("SendMessageW")
	pPostMessageW         = user32.NewProc("PostMessageW")
	pSetWindowTextW       = user32.NewProc("SetWindowTextW")
	pGetWindowTextW       = user32.NewProc("GetWindowTextW")
	pGetWindowTextLengthW = user32.NewProc("GetWindowTextLengthW")
	pMessageBoxW          = user32.NewProc("MessageBoxW")
	pLoadIconW            = user32.NewProc("LoadIconW")
	pLoadCursorW          = user32.NewProc("LoadCursorW")
	pDestroyWindow        = user32.NewProc("DestroyWindow")
	pGetClientRect        = user32.NewProc("GetClientRect")
	pInvalidateRect       = user32.NewProc("InvalidateRect")
	pBeginPaint           = user32.NewProc("BeginPaint")
	pEndPaint             = user32.NewProc("EndPaint")
	pFillRect             = user32.NewProc("FillRect")
	pMoveWindow           = user32.NewProc("MoveWindow")
	pSetFocus             = user32.NewProc("SetFocus")
	pGetFocus             = user32.NewProc("GetFocus")
	pSetTimer             = user32.NewProc("SetTimer")
	pKillTimer            = user32.NewProc("KillTimer")
	pSetMenu              = user32.NewProc("SetMenu")
	pCreateMenu           = user32.NewProc("CreateMenu")
	pCreatePopupMenu      = user32.NewProc("CreatePopupMenu")
	pAppendMenuW          = user32.NewProc("AppendMenuW")
	pDrawMenuBar          = user32.NewProc("DrawMenuBar")
	pDestroyMenu          = user32.NewProc("DestroyMenu")
	pSetForegroundWindow  = user32.NewProc("SetForegroundWindow")
	pGetSystemMetrics     = user32.NewProc("GetSystemMetrics")
	pOpenClipboard        = user32.NewProc("OpenClipboard")
	pEmptyClipboard       = user32.NewProc("EmptyClipboard")
	pSetClipboardData     = user32.NewProc("SetClipboardData")
	pCloseClipboard       = user32.NewProc("CloseClipboard")
	pDrawTextW            = user32.NewProc("DrawTextW")
	pGetDC                = user32.NewProc("GetDC")
	pReleaseDC            = user32.NewProc("ReleaseDC")
	pSaveDC               = gdi32.NewProc("SaveDC")
	pRestoreDC            = gdi32.NewProc("RestoreDC")
	pIntersectClipRect    = gdi32.NewProc("IntersectClipRect")
	pCreateSolidBrush     = gdi32.NewProc("CreateSolidBrush")
	pDeleteObject         = gdi32.NewProc("DeleteObject")
	pSelectObject         = gdi32.NewProc("SelectObject")
	pSetBkMode            = gdi32.NewProc("SetBkMode")
	pSetTextColor         = gdi32.NewProc("SetTextColor")
	pCreateFontW          = gdi32.NewProc("CreateFontW")
	pRoundRect            = gdi32.NewProc("RoundRect")
	pEllipse              = gdi32.NewProc("Ellipse")
	pGetTextExtentPoint32 = gdi32.NewProc("GetTextExtentPoint32W")
	pGetStockObject       = gdi32.NewProc("GetStockObject")
	pShellExecuteW        = shell32.NewProc("ShellExecuteW")
	pGlobalAlloc          = kernel32.NewProc("GlobalAlloc")
	pGlobalLock           = kernel32.NewProc("GlobalLock")
	pGlobalUnlock         = kernel32.NewProc("GlobalUnlock")
	pGetModuleHandleW     = kernel32.NewProc("GetModuleHandleW")
	pRegOpenKeyExW        = advapi32.NewProc("RegOpenKeyExW")
	pRegQueryValueExW     = advapi32.NewProc("RegQueryValueExW")
	pRegCloseKey          = advapi32.NewProc("RegCloseKey")
)

type wndClassEx struct {
	cbSize        uint32
	style         uint32
	lpfnWndProc   uintptr
	cbClsExtra    int32
	cbWndExtra    int32
	hInstance     uintptr
	hIcon         uintptr
	hCursor       uintptr
	hbrBackground uintptr
	lpszMenuName  *uint16
	lpszClassName *uint16
	hIconSm       uintptr
}

type winPoint struct {
	x, y int32
}

type winRect struct {
	left, top, right, bottom int32
}

type winMsg struct {
	hwnd     uintptr
	message  uint32
	wParam   uintptr
	lParam   uintptr
	time     uint32
	pt       winPoint
	lPrivate uint32
}

type paintStruct struct {
	hdc         uintptr
	fErase      int32
	rcPaint     winRect
	fRestore    int32
	fIncUpdate  int32
	rgbReserved [32]byte
}

type winSize struct {
	cx, cy int32
}

func u16(s string) *uint16 {
	p, _ := syscall.UTF16PtrFromString(s)
	return p
}

func rgb(r, g, b int) uintptr {
	return uintptr(r&0xff) | uintptr(g&0xff)<<8 | uintptr(b&0xff)<<16
}

func parseHexColor(s string, fallback uintptr) uintptr {
	s = strings.TrimPrefix(strings.TrimSpace(s), "#")
	if len(s) != 6 {
		return fallback
	}
	v, err := strconv.ParseUint(s, 16, 32)
	if err != nil {
		return fallback
	}
	return rgb(int((v>>16)&0xff), int((v>>8)&0xff), int(v&0xff))
}

func openURL(url string) {
	verb := u16("open")
	target := u16(url)
	pShellExecuteW.Call(0, uintptr(unsafe.Pointer(verb)), uintptr(unsafe.Pointer(target)), 0, 0, 1)
}

func ptrFromUintptr(p uintptr) unsafe.Pointer {
	return *(*unsafe.Pointer)(unsafe.Pointer(&p))
}

func copyClipboard(text string) {
	utf16, err := syscall.UTF16FromString(text)
	if err != nil {
		return
	}
	if ok, _, _ := pOpenClipboard.Call(0); ok == 0 {
		return
	}
	defer pCloseClipboard.Call()
	pEmptyClipboard.Call()
	size := uintptr(len(utf16) * 2)
	hmem, _, _ := pGlobalAlloc.Call(0x0002, size) // GMEM_MOVEABLE
	if hmem == 0 {
		return
	}
	ptr, _, _ := pGlobalLock.Call(hmem)
	if ptr == 0 {
		return
	}
	dst := unsafe.Slice((*uint16)(ptrFromUintptr(ptr)), len(utf16))
	copy(dst, utf16)
	pGlobalUnlock.Call(hmem)
	pSetClipboardData.Call(13, hmem) // CF_UNICODETEXT
}

// systemIsDark reports whether Windows is set to the dark app theme.
func systemIsDark() bool {
	const hkeyCurrentUser = 0x80000001
	var hkey uintptr
	sub := u16(`Software\Microsoft\Windows\CurrentVersion\Themes\Personalize`)
	if r, _, _ := pRegOpenKeyExW.Call(hkeyCurrentUser, uintptr(unsafe.Pointer(sub)), 0, 0x20019, uintptr(unsafe.Pointer(&hkey))); r != 0 {
		return false
	}
	defer pRegCloseKey.Call(hkey)
	name := u16("AppsUseLightTheme")
	var val uint32
	var typ uint32
	size := uint32(4)
	r, _, _ := pRegQueryValueExW.Call(hkey, uintptr(unsafe.Pointer(name)), 0, uintptr(unsafe.Pointer(&typ)), uintptr(unsafe.Pointer(&val)), uintptr(unsafe.Pointer(&size)))
	if r != 0 {
		return false
	}
	return val == 0
}

func messageBox(title, text string, flags uintptr) {
	t := u16(title)
	m := u16(text)
	pMessageBoxW.Call(0, uintptr(unsafe.Pointer(m)), uintptr(unsafe.Pointer(t)), flags)
}
