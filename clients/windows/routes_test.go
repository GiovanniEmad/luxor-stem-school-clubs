package main

import "testing"

func TestDestinations(t *testing.T) {
	const base = "https://clubs.example"
	for s, want := range map[string]route{
		base + "/?app=windows#clubs/math": school, base + "/api?resource=x": school,
		base + "/__offline": library, "about:blank": school,
		"https://clubs.example.other.org/": webLink, "https://example.org/": webLink,
		"file:///C:/read": blocked, "mailto:a@b": blocked, "http://clubs.example": blocked,
		"https://clubs.example@other.org": blocked, "intent://": blocked, "javascript:void(0)": blocked,
	} {
		if got, _ := destination(s, base); got != want {
			t.Errorf("unexpected target for %s", s)
		}
	}
}
