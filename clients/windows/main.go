//go:build windows

package main

import (
	_ "embed"
	"github.com/lxn/win"
	"github.com/wailsapp/go-webview2/pkg/edge"
	wv "github.com/wailsapp/go-webview2/pkg/webview2"
	"github.com/wailsapp/go-webview2/webviewloader"
	"golang.org/x/sys/windows"
	"os"
	"path/filepath"
	"runtime"
	"syscall"
	"unsafe"
)

//go:embed dist/index.html
var offline string

//go:embed dist/base.txt
var base string

const title = "Luxor STEM School Clubs"
const openPage = win.WM_APP + 10

var hwnd, back win.HWND
var view *edge.Chromium
var ready, external bool
var pending string
var native *wv.ICoreWebView2
var onStart *wv.ICoreWebView2NavigationStartingEventHandler
var onPopup *wv.ICoreWebView2NewWindowRequestedEventHandler

func utf(s string) *uint16 { v, _ := windows.UTF16PtrFromString(s); return v }
func fail(msg string)      { win.MessageBox(hwnd, utf(msg), utf(title), win.MB_ICONERROR); os.Exit(1) }
func dispatch(uri string)  { pending = uri; win.PostMessage(hwnd, openPage, 0, 0) }
func resize() {
	if !ready {
		return
	}
	var r win.RECT
	win.GetClientRect(hwnd, &r)
	if external {
		win.MoveWindow(back, 0, 0, r.Right, 40, true)
	}
	if r.Bottom > 40 && r.Right > 0 {
		view.Resize()
	}
}
func toolbar(host string) {
	external = host != ""
	if external {
		txt := utf("‹  Return to Luxor STEM     •     " + host)
		win.SendMessage(back, win.WM_SETTEXT, 0, uintptr(unsafe.Pointer(txt)))
		runtime.KeepAlive(txt)
		win.ShowWindow(back, win.SW_SHOW)
		view.SetPadding(edge.Rect{Top: 40})
	} else {
		win.ShowWindow(back, win.SW_HIDE)
		view.SetPadding(edge.Rect{})
	}
	resize()
}

// Call the COM URI getter with an LPWSTR* out parameter. The generated
// wrappers in go-webview2 v1.0.23 pass a nil LPWSTR for these two getters.
func readURI(proc wv.ComProc, obj unsafe.Pointer) string {
	var value *uint16
	hr, _, _ := proc.Call(uintptr(obj), uintptr(unsafe.Pointer(&value)))
	if hr != 0 || value == nil {
		return ""
	}
	defer windows.CoTaskMemFree(unsafe.Pointer(value))
	return windows.UTF16PtrToString(value)
}

type events struct{ *edge.Chromium }

func (e *events) NavigationStarting(_ *wv.ICoreWebView2, a *wv.ICoreWebView2NavigationStartingEventArgs) uintptr {
	raw := readURI(a.Vtbl.GetUri, unsafe.Pointer(a))
	kind, host := destination(raw, base)
	if kind == blocked || kind == library {
		a.Vtbl.PutCancel.Call(uintptr(unsafe.Pointer(a)), 1)
		if kind == library {
			dispatch("offline")
		}
		return 0
	}
	toolbar(host)
	return 0
}
func (e *events) NewWindowRequested(_ *wv.ICoreWebView2, a *wv.ICoreWebView2NewWindowRequestedEventArgs) uintptr {
	a.Vtbl.PutHandled.Call(uintptr(unsafe.Pointer(a)), 1)
	raw := readURI(a.Vtbl.GetUri, unsafe.Pointer(a))
	kind, _ := destination(raw, base)
	gesture, _ := a.GetIsUserInitiated()
	if gesture && (kind == school || kind == webLink) && raw != "about:blank" {
		dispatch(raw)
	}
	return 0
}
func windowProc(h win.HWND, m uint32, w, l uintptr) uintptr {
	switch m {
	case win.WM_SIZE:
		resize()
		return 0
	case win.WM_SETFOCUS:
		if ready {
			view.Focus()
		}
		return 0
	case win.WM_GETMINMAXINFO:
		limits := (*win.MINMAXINFO)(unsafe.Pointer(l))
		limits.PtMinTrackSize = win.POINT{X: 390, Y: 560}
		return 0
	case win.WM_COMMAND:
		if win.HWND(l) == back && ready {
			dispatch(base + "/?app=windows#resources")
			return 0
		}
	case openPage:
		target := pending
		pending = ""
		if target == "offline" {
			toolbar("")
			view.NavigateToString(offline)
		} else if target != "" {
			view.Navigate(target)
		}
		return 0
	case win.WM_DESTROY:
		if ready {
			ready = false
			view.ShuttingDown()
			(*wv.ICoreWebView2Controller)(unsafe.Pointer(view.GetController())).Close()
		}
		win.PostQuitMessage(0)
		return 0
	}
	return win.DefWindowProc(h, m, w, l)
}

func main() {
	// The edge package initializes COM on the main OS thread.
	if v, err := webviewloader.GetAvailableCoreWebView2BrowserVersionString(""); err != nil || v == "" {
		fail("Microsoft Edge WebView2 Runtime is required. Install the Evergreen x64 runtime and reopen Luxor STEM.")
	}
	instance := win.GetModuleHandle(nil)
	name := utf("LuxorSTEMClubsDesktop")
	icon := win.LoadIcon(instance, win.MAKEINTRESOURCE(1))
	class := win.WNDCLASSEX{HInstance: instance, LpszClassName: name, LpfnWndProc: syscall.NewCallback(windowProc), HIcon: icon, HIconSm: icon, HCursor: win.LoadCursor(0, win.MAKEINTRESOURCE(win.IDC_ARROW)), HbrBackground: win.HBRUSH(win.GetStockObject(win.BLACK_BRUSH))}
	class.CbSize = uint32(unsafe.Sizeof(class))
	if win.RegisterClassEx(&class) == 0 {
		fail("Could not register the application window.")
	}
	sw, sh := win.GetSystemMetrics(win.SM_CXSCREEN), win.GetSystemMetrics(win.SM_CYSCREEN)
	width, height := min(int32(1320), sw*9/10), min(int32(910), sh*9/10)
	hwnd = win.CreateWindowEx(0, name, utf(title), win.WS_OVERLAPPEDWINDOW|win.WS_CLIPCHILDREN, (sw-width)/2, (sh-height)/2, width, height, 0, 0, instance, nil)
	if hwnd == 0 {
		fail("Could not create the application window.")
	}
	back = win.CreateWindowEx(0, utf("BUTTON"), utf("Return to Luxor STEM"), win.WS_CHILD|win.WS_TABSTOP, 0, 0, width, 40, hwnd, 1, instance, nil)
	dark := int32(1)
	windows.NewLazySystemDLL("dwmapi.dll").NewProc("DwmSetWindowAttribute").Call(uintptr(hwnd), 20, uintptr(unsafe.Pointer(&dark)), 4)
	engine := edge.NewChromium()
	view = engine
	engine.DataPath = filepath.Join(os.Getenv("LOCALAPPDATA"), "LuxorSTEMClubs", "Profile")
	engine.SetErrorCallback(func(error) {
		fail("WebView2 could not start or stopped responding. Please update the runtime and reopen Luxor STEM.")
	})
	engine.SetGlobalPermission(edge.CoreWebView2PermissionStateDeny)
	engine.NavigationCompletedCallback = func(_ *edge.ICoreWebView2, raw *edge.ICoreWebView2NavigationCompletedEventArgs) {
		args := (*wv.ICoreWebView2NavigationCompletedEventArgs)(unsafe.Pointer(raw))
		ok, err := args.GetIsSuccess()
		code, _ := args.GetWebErrorStatus()
		if err == nil && !ok && code != wv.COREWEBVIEW2_WEB_ERROR_STATUS_OPERATION_CANCELED && !external {
			dispatch("offline")
		}
	}
	if !engine.Embed(uintptr(hwnd)) {
		fail("Unable to start WebView2.")
	}
	c, err := engine.GetController().GetCoreWebView2()
	if err != nil || c == nil {
		fail("Unable to connect to WebView2.")
	}
	native = (*wv.ICoreWebView2)(unsafe.Pointer(c))
	handlers := &events{engine}
	onStart = wv.NewICoreWebView2NavigationStartingEventHandler(handlers)
	onPopup = wv.NewICoreWebView2NewWindowRequestedEventHandler(handlers)
	if _, err = native.AddNavigationStarting(onStart); err != nil {
		fail("Unable to configure navigation.")
	}
	if _, err = native.AddNewWindowRequested(onPopup); err != nil {
		fail("Unable to configure linked pages.")
	}
	prefs, err := engine.GetSettings()
	if err != nil {
		fail("Could not load browser preferences.")
	}
	prefs.PutAreDevToolsEnabled(false)
	prefs.PutAreDefaultContextMenusEnabled(false)
	prefs.PutIsStatusBarEnabled(false)
	prefs.PutIsWebMessageEnabled(false)
	engine.SetBackgroundColour(7, 9, 23, 255)
	ready = true
	win.ShowWindow(hwnd, win.SW_SHOW)
	win.UpdateWindow(hwnd)
	resize()
	engine.Navigate(base + "/?app=windows")
	engine.Focus()
	var msg win.MSG
	for win.GetMessage(&msg, 0, 0, 0) > 0 {
		win.TranslateMessage(&msg)
		win.DispatchMessage(&msg)
	}
}
