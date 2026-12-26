// TRILORA Setup 2.0.0 — installer and uninstaller for TRILORA Desktop.
//
// It detects the Windows version and installs the correct build:
//   - Windows 10/11 (64-bit) -> TRILORA-Windows10-11-x64.exe (Rust)
//   - Windows 7 SP1 / 8 / 8.1 (64-bit) -> TRILORA-Windows7-x64.exe (Go)
//   - Windows 7 SP1 / 8 / 8.1 (32-bit) -> TRILORA-Windows7-x86.exe (Go)
//
// Run "TRILORA-Setup.exe /uninstall" (or the installed Uninstall.exe) to remove it.
// Build with -ldflags "-X main.win7x86SHA=... -X main.win7x64SHA=... -X main.win10SHA=..."
// so setup can verify the SHA-256 of downloaded builds.
package main

import (
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

const (
	appVersion    = "2.0.0"
	releaseBucket = "https://gsgtjmlaaegvapowklgz.supabase.co/storage/v1/object/public/trilora-downloads/windows/"
)

// Set by the build script.
var (
	win7x86SHA = ""
	win7x64SHA = ""
	win10SHA   = ""
)

var (
	user32         = syscall.NewLazyDLL("user32.dll")
	pMessageBoxW   = user32.NewProc("MessageBoxW")
	ntdll          = syscall.NewLazyDLL("ntdll.dll")
	pRtlGetVersion = ntdll.NewProc("RtlGetVersion")
	advapi32       = syscall.NewLazyDLL("advapi32.dll")
	pRegCreateKey  = advapi32.NewProc("RegCreateKeyExW")
	pRegSetValue   = advapi32.NewProc("RegSetValueExW")
	pRegDeleteKey  = advapi32.NewProc("RegDeleteKeyW")
	pRegDeleteTree = advapi32.NewProc("RegDeleteTreeW")
)

type osVersionInfoW struct {
	Size         uint32
	MajorVersion uint32
	MinorVersion uint32
	BuildNumber  uint32
	PlatformID   uint32
	CSDVersion   [128]uint16
}

const (
	mbOK              = 0x00000000
	mbOKCancel        = 0x00000001
	mbIconError       = 0x00000010
	mbIconQuestion    = 0x00000020
	mbIconInformation = 0x00000040
	idOK              = 1
	hkeyCurrentUser   = 0x80000001
	keyWrite          = 0x000F003F
	regSZ             = 1
	regDWORD          = 4
)

func u16(s string) *uint16 {
	p, _ := syscall.UTF16PtrFromString(s)
	return p
}

func messageBox(text, title string, flags uintptr) int {
	pText := u16(text)
	pTitle := u16(title)
	r, _, _ := pMessageBoxW.Call(0, uintptr(unsafe.Pointer(pText)), uintptr(unsafe.Pointer(pTitle)), flags)
	return int(r)
}

func windowsVersion() (major, minor, build uint32) {
	v := osVersionInfoW{Size: uint32(unsafe.Sizeof(osVersionInfoW{}))}
	r, _, _ := pRtlGetVersion.Call(uintptr(unsafe.Pointer(&v)))
	if r != 0 { // NTSTATUS 0 == success
		return 0, 0, 0
	}
	return v.MajorVersion, v.MinorVersion, v.BuildNumber
}

func osLabel(major, minor, build uint32) string {
	if major == 10 {
		if build >= 22000 {
			return "Windows 11"
		}
		return "Windows 10"
	}
	if major == 6 {
		switch minor {
		case 3:
			return "Windows 8.1"
		case 2:
			return "Windows 8"
		case 1:
			return "Windows 7"
		}
	}
	return fmt.Sprintf("Windows %d.%d", major, minor)
}

func is64BitOS() bool {
	if os.Getenv("PROCESSOR_ARCHITEW6432") != "" {
		return true
	}
	arch := strings.ToLower(os.Getenv("PROCESSOR_ARCHITECTURE"))
	return arch == "amd64" || arch == "arm64"
}

func copyFile(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return err
	}
	defer in.Close()
	out, err := os.OpenFile(dst, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0755)
	if err != nil {
		return err
	}
	_, copyErr := io.Copy(out, in)
	closeErr := out.Close()
	if copyErr != nil {
		return copyErr
	}
	return closeErr
}

func fileSHA256(path string) (string, error) {
	f, err := os.Open(path)
	if err != nil {
		return "", err
	}
	defer f.Close()
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return "", err
	}
	return hex.EncodeToString(h.Sum(nil)), nil
}

func expectedHash(asset string) string {
	switch asset {
	case "TRILORA-Windows7-x86.exe":
		return win7x86SHA
	case "TRILORA-Windows7-x64.exe":
		return win7x64SHA
	case "TRILORA-Windows10-11-x64.exe":
		return win10SHA
	}
	return ""
}

func downloadFile(url, dst string) error {
	req, err := http.NewRequest("GET", url, nil)
	if err != nil {
		return err
	}
	req.Header.Set("User-Agent", "TRILORA-Setup/"+appVersion)
	client := &http.Client{Timeout: 10 * time.Minute}
	resp, err := client.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		return fmt.Errorf("server returned %s", resp.Status)
	}
	out, err := os.OpenFile(dst, os.O_CREATE|os.O_WRONLY|os.O_TRUNC, 0644)
	if err != nil {
		return err
	}
	_, copyErr := io.Copy(out, resp.Body)
	closeErr := out.Close()
	if copyErr != nil {
		return copyErr
	}
	return closeErr
}

// resolveSource returns the build path and a temporary path to clean up.
func resolveSource(baseDir, asset string) (string, string, error) {
	source := filepath.Join(baseDir, asset)
	temp := ""
	if _, err := os.Stat(source); err != nil {
		messageBox(
			fmt.Sprintf("The %s file is not next to setup.\n\nTRILORA Setup will download it from the official TRILORA server.\n\nClick OK and wait for the download to finish.", asset),
			"TRILORA Setup", mbOK|mbIconInformation,
		)
		url := releaseBucket + asset
		temp = filepath.Join(os.TempDir(), asset)
		if err := downloadFile(url, temp); err != nil {
			_ = os.Remove(temp)
			return "", "", fmt.Errorf(
				"Could not download %s from:\n%s\n\n%v\n\nDownload it with a browser and put it next to TRILORA-Setup.exe.",
				asset, url, err,
			)
		}
		source = temp
	}
	hash, err := fileSHA256(source)
	if err != nil {
		if temp != "" {
			_ = os.Remove(temp)
		}
		return "", "", fmt.Errorf("Could not read %s:\n%v", source, err)
	}
	expected := expectedHash(asset)
	if expected != "" && !strings.EqualFold(hash, expected) {
		if temp != "" {
			_ = os.Remove(temp)
		}
		return "", "", fmt.Errorf(
			"%s is damaged or incomplete.\n\nExpected SHA-256:\n%s\nFound:\n%s\n\nDownload the file again.",
			asset, expected, hash,
		)
	}
	return source, temp, nil
}

func psQuote(s string) string { return strings.ReplaceAll(s, "'", "''") }

func createShortcut(lnk, target, workDir, description string) {
	script := fmt.Sprintf(
		"$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut('%s'); $s.TargetPath = '%s'; $s.WorkingDirectory = '%s'; $s.Description = '%s'; $s.Save()",
		psQuote(lnk), psQuote(target), psQuote(workDir), psQuote(description),
	)
	cmd := exec.Command("powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", script)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	_ = cmd.Run()
}

func shellFolder(name string) string {
	cmd := exec.Command("powershell", "-NoProfile", "-NonInteractive", "-Command", fmt.Sprintf("[Environment]::GetFolderPath('%s')", name))
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	out, err := cmd.Output()
	if err != nil {
		return ""
	}
	return strings.TrimSpace(string(out))
}

func installDir() string {
	base := os.Getenv("LOCALAPPDATA")
	if base == "" {
		base = filepath.Join(os.Getenv("USERPROFILE"), "AppData", "Local")
	}
	return filepath.Join(base, "TRILORA")
}

func regSetString(hkey uintptr, name, value string) {
	ptr := u16(name)
	data := syscall.StringToUTF16(value)
	pRegSetValue.Call(hkey, uintptr(unsafe.Pointer(ptr)), 0, regSZ,
		uintptr(unsafe.Pointer(&data[0])), uintptr(len(data)*2))
}

func regSetDWORD(hkey uintptr, name string, value uint32) {
	ptr := u16(name)
	v := value
	pRegSetValue.Call(hkey, uintptr(unsafe.Pointer(ptr)), 0, regDWORD,
		uintptr(unsafe.Pointer(&v)), 4)
}

func registerUninstall(dir, appExe, uninstallExe string, sizeBytes uint64) {
	sub := u16(`Software\Microsoft\Windows\CurrentVersion\Uninstall\TRILORA`)
	var hkey uintptr
	var disp uint32
	r, _, _ := pRegCreateKey.Call(hkeyCurrentUser, uintptr(unsafe.Pointer(sub)), 0, 0, keyWrite, 0, uintptr(unsafe.Pointer(&hkey)), uintptr(unsafe.Pointer(&disp)))
	if r != 0 {
		return
	}
	defer syscall.CloseHandle(syscall.Handle(hkey))
	regSetString(hkey, "DisplayName", "TRILORA Desktop")
	regSetString(hkey, "DisplayVersion", appVersion)
	regSetString(hkey, "Publisher", "TRILORA")
	regSetString(hkey, "InstallLocation", dir)
	regSetString(hkey, "DisplayIcon", appExe)
	regSetString(hkey, "UninstallString", `"`+uninstallExe+`" /uninstall`)
	regSetDWORD(hkey, "EstimatedSize", uint32(sizeBytes/1024))
	regSetDWORD(hkey, "NoModify", 1)
	regSetDWORD(hkey, "NoRepair", 1)
}

func uninstall() {
	dir := installDir()
	if messageBox(
		fmt.Sprintf("Remove TRILORA Desktop %s?\n\nThis deletes the program, the shortcuts and the uninstall entry. Your TRILORA account and your settings file are kept.", appVersion),
		"TRILORA Setup", mbOKCancel|mbIconQuestion,
	) != idOK {
		return
	}
	desktop := shellFolder("Desktop")
	programs := shellFolder("Programs")
	_ = os.Remove(filepath.Join(desktop, "TRILORA.lnk"))
	_ = os.Remove(filepath.Join(programs, "TRILORA.lnk"))
	_ = os.Remove(filepath.Join(programs, "Uninstall TRILORA.lnk"))
	sub := u16(`Software\Microsoft\Windows\CurrentVersion\Uninstall\TRILORA`)
	pRegDeleteTree.Call(hkeyCurrentUser, uintptr(unsafe.Pointer(sub)))
	_ = os.Remove(filepath.Join(dir, "TRILORA.exe"))
	_ = os.Remove(filepath.Join(dir, "Uninstall.exe"))
	_ = os.Remove(dir)
	messageBox("TRILORA Desktop was removed.", "TRILORA Setup", mbOK|mbIconInformation)
}

func main() {
	for _, a := range os.Args[1:] {
		if strings.EqualFold(a, "/uninstall") || strings.EqualFold(a, "--uninstall") {
			uninstall()
			return
		}
	}

	major, minor, build := windowsVersion()
	if major == 0 {
		messageBox("Could not read the Windows version.", "TRILORA Setup", mbOK|mbIconError)
		return
	}
	name := osLabel(major, minor, build)
	versionText := fmt.Sprintf("%s (version %d.%d, build %d)", name, major, minor, build)
	sixtyFour := is64BitOS()

	var asset, engine, systems string
	if major == 10 {
		if !sixtyFour {
			messageBox(
				fmt.Sprintf("Detected %s (32-bit).\n\nThe TRILORA build for Windows 10/11 requires 64-bit Windows. Windows 10/11 32-bit is not supported.", versionText),
				"TRILORA Setup", mbOK|mbIconError,
			)
			return
		}
		asset = "TRILORA-Windows10-11-x64.exe"
		engine = "Rust"
		systems = "Windows 10/11 (64-bit)"
	} else if major == 6 && minor >= 1 && minor <= 3 {
		asset = "TRILORA-Windows7-x86.exe"
		systems = "Windows 7/8/8.1 (32-bit)"
		if sixtyFour {
			asset = "TRILORA-Windows7-x64.exe"
			systems = "Windows 7/8/8.1 (64-bit)"
		}
		engine = "Go"
	} else {
		messageBox(
			fmt.Sprintf("Detected %s.\n\nTRILORA Desktop %s supports Windows 7 SP1, 8, 8.1, 10 and 11. This Windows version is not supported.", versionText, appVersion),
			"TRILORA Setup", mbOK|mbIconError,
		)
		return
	}

	exePath, err := os.Executable()
	if err != nil {
		messageBox("Could not find the setup program path.", "TRILORA Setup", mbOK|mbIconError)
		return
	}
	baseDir := filepath.Dir(exePath)

	choice := fmt.Sprintf(
		"Detected %s.\n\nTRILORA Desktop %s will install the %s build for %s:\n%s\n\nContinue?",
		versionText, appVersion, engine, systems, asset,
	)
	if messageBox(choice, "TRILORA Setup", mbOKCancel|mbIconQuestion) != idOK {
		return
	}

	source, temp, err := resolveSource(baseDir, asset)
	if err != nil {
		messageBox(err.Error(), "TRILORA Setup", mbOK|mbIconError)
		return
	}
	if temp != "" {
		defer os.Remove(temp)
	}

	dir := installDir()
	if err := os.MkdirAll(dir, 0755); err != nil {
		messageBox(fmt.Sprintf("Could not create the install folder:\n%s\n\n%v", dir, err), "TRILORA Setup", mbOK|mbIconError)
		return
	}
	dest := filepath.Join(dir, "TRILORA.exe")
	if err := copyFile(source, dest); err != nil {
		messageBox(fmt.Sprintf("Could not install TRILORA:\n%v", err), "TRILORA Setup", mbOK|mbIconError)
		return
	}
	uninstallExe := filepath.Join(dir, "Uninstall.exe")
	if err := copyFile(exePath, uninstallExe); err != nil {
		uninstallExe = exePath
	}
	if info, err := os.Stat(dest); err == nil {
		registerUninstall(dir, dest, uninstallExe, uint64(info.Size()))
	}
	desktop := shellFolder("Desktop")
	if desktop != "" {
		createShortcut(filepath.Join(desktop, "TRILORA.lnk"), dest, dir, "TRILORA Desktop")
	}
	programs := shellFolder("Programs")
	if programs != "" {
		createShortcut(filepath.Join(programs, "TRILORA.lnk"), dest, dir, "TRILORA Desktop")
		createShortcut(filepath.Join(programs, "Uninstall TRILORA.lnk"), uninstallExe, dir, "Remove TRILORA Desktop")
	}

	done := fmt.Sprintf(
		"TRILORA Desktop %s was installed for %s.\n\nBuild: %s (%s)\nInstalled to: %s\n\nClick OK to start TRILORA.",
		appVersion, name, engine, asset, dest,
	)
	messageBox(done, "TRILORA Setup", mbOK|mbIconInformation)
	_ = exec.Command(dest).Start()
}
