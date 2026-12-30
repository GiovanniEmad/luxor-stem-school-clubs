//go:build windows

package main

import (
	_ "embed"
	"github.com/jchv/go-webview2"
	"regexp"
	"syscall"
	"unsafe"
)

//go:embed dist/index.html
var page string

//go:embed dist/base.txt
var base string
var route = regexp.MustCompile(`^(home|resources|events|clubs/[a-z0-9-]+)$`)

func launch(path string) bool {
	if !route.MatchString(path) {
		return false
	}
	target, _ := syscall.UTF16PtrFromString(base + "/#" + path)
	action, _ := syscall.UTF16PtrFromString("open")
	ret, _, _ := syscall.NewLazyDLL("shell32.dll").NewProc("ShellExecuteW").Call(0, uintptr(unsafe.Pointer(action)), uintptr(unsafe.Pointer(target)), 0, 0, 1)
	return ret > 32
}
func main() {
	w := webview2.NewWithOptions(webview2.WebViewOptions{Debug: false, AutoFocus: true, WindowOptions: webview2.WindowOptions{Title: "Luxor STEM School Clubs", Width: 1060, Height: 810, Center: true}})
	if w == nil {
		launch("home")
		return
	}
	defer w.Destroy()
	w.SetSize(370, 560, webview2.HintMin)
	if err := w.Bind("openClub", launch); err != nil {
		launch("home")
		return
	}
	w.SetHtml(page)
	w.Run()
}
