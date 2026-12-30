// Package main generates application metadata for a single-file Windows build.
package main

import (
	"github.com/tc-hib/winres"
	"github.com/tc-hib/winres/version"
	"image/png"
	"os"
)

func check(err error) {
	if err != nil {
		panic(err)
	}
}
func main() {
	f, err := os.Open("dist-icon.png")
	check(err)
	defer f.Close()
	image, err := png.Decode(f)
	check(err)
	icon, err := winres.NewIconFromResizedImage(image, []int{16, 24, 32, 48, 64, 128, 256})
	check(err)
	r := winres.ResourceSet{}
	check(r.SetIcon(winres.ID(1), icon))
	info := version.Info{}
	info.SetFileVersion("2.0.0.0")
	info.SetProductVersion("2.0.0.0")
	for _, key := range []string{version.ProductName, version.FileDescription} {
		check(info.Set(0x409, key, "Luxor STEM School Clubs"))
	}
	r.SetVersionInfo(info)
	r.SetManifest(winres.AppManifest{Compatibility: winres.Win10AndAbove, DPIAwareness: winres.DPIPerMonitorV2, UseCommonControlsV6: true})
	out, err := os.Create("app_windows_amd64.syso")
	check(err)
	defer out.Close()
	check(r.WriteObject(out, winres.ArchAMD64))
}
