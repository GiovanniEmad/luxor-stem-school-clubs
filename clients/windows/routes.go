package main

import "net/url"

type route int

const (
	blocked route = iota
	school
	library
	webLink
)

func destination(raw, origin string) (route, string) {
	if raw == "about:blank" {
		return school, ""
	}
	u, e := url.Parse(raw)
	if e != nil || u.Scheme != "https" || u.User != nil || u.Hostname() == "" {
		return blocked, ""
	}
	if "https://"+u.Host == origin {
		if u.Path == "/__offline" {
			return library, ""
		}
		return school, ""
	}
	return webLink, u.Hostname()
}
