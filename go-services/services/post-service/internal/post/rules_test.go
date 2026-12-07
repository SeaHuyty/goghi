package post

import (
	"fmt"
	"strings"
	"testing"

	"github.com/SeaHuyty/goghi/services/post-service/internal/image"
)

const (
	user = "8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702"
	post = "a1f0c3d2-6e5b-4a79-8c10-7d2e9b4f5a11"
)

func TestValidMusicURL(t *testing.T) {
	for url, want := range map[string]bool{
		"https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b":      true,
		"https://soundcloud.com/artist/track":                        true,
		"https://music.youtube.com/watch?v=abc":                      true,
		"https://youtu.be/abc":                                       true,
		"https://music.apple.com/us/album/x/123?i=456":               true,
		"http://open.spotify.com/track/x":                            false, // not https
		"https://evil.example.com/track/x":                           false, // host not allowed
		"https://open.spotify.com.evil.com/track/x":                  false, // lookalike host
		"https://user:pw@open.spotify.com/track/x":                   false, // credentials
		"https://open.spotify.com:8443/track/x":                      false, // custom port
		"https://open.spotify.com/":                                  false, // no track
		"javascript:alert(1)":                                        false,
		"https://open.spotify.com/track/" + strings.Repeat("a", 600): false, // too long
	} {
		if got := ValidMusicURL(url); got != want {
			t.Errorf("ValidMusicURL(%q) = %v, want %v", url, got, want)
		}
	}
}

func TestNormalize(t *testing.T) {
	music := "https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b"
	photo := []image.Input{{URL: "http://localhost:8081/uploads/A.png"}}
	cases := []struct {
		name string
		in   Input
		ok   bool
	}{
		{"caption only", Input{UserID: user, Caption: "  hello  "}, true},
		{"photo only", Input{UserID: user, Images: photo}, true},
		{"music only", Input{UserID: user, MusicURL: music}, true},
		{"plain repost", Input{UserID: user, RepostOf: post}, true},
		{"quote repost", Input{UserID: user, RepostOf: post, Caption: "this"}, true},
		{"empty post", Input{UserID: user, Caption: "   "}, false},
		{"bad author", Input{UserID: "abc", Caption: "hi"}, false},
		{"caption too long", Input{UserID: user, Caption: strings.Repeat("x", maxCaption+1)}, false},
		{"bad music host", Input{UserID: user, MusicURL: "https://example.com/x"}, false},
		{"bad repost id", Input{UserID: user, RepostOf: "nope"}, false},
		{"plain repost with music", Input{UserID: user, RepostOf: post, MusicURL: music}, false},
		{"plain repost with photo", Input{UserID: user, RepostOf: post, Images: photo}, false},
	}
	for _, c := range cases {
		in := c.in
		err := normalize(&in)
		if (err == nil) != c.ok {
			t.Errorf("%s: err = %v, want ok=%v", c.name, err, c.ok)
		}
	}

	in := Input{UserID: " " + user + " ", Caption: "  hi  ", MusicURL: " " + music + " "}
	if err := normalize(&in); err != nil || in.Caption != "hi" || in.UserID != user || in.MusicURL != music {
		t.Errorf("normalize did not trim: %+v (err %v)", in, err)
	}
}

func TestRepostTarget(t *testing.T) {
	orig := post
	if got := repostTarget("p1", "", &orig); got != orig {
		t.Errorf("reposting a plain repost should share its original, got %s", got)
	}
	if got := repostTarget("p1", "quote", &orig); got != "p1" {
		t.Errorf("reposting a quote repost should share the quote, got %s", got)
	}
	if got := repostTarget("p1", "normal post", nil); got != "p1" {
		t.Errorf("reposting a normal post should share it, got %s", got)
	}
}

func TestParseIDs(t *testing.T) {
	a, b := post, "B2E1D4C3-7F6A-4B8A-9D21-8E3FAC5B6B22"
	ids, err := ParseIDs(" " + a + ",," + b + "," + a + " ")
	if err != nil {
		t.Fatal(err)
	}
	if want := []string{a, strings.ToLower(b)}; strings.Join(ids, ",") != strings.Join(want, ",") {
		t.Fatalf("got %v, want %v", ids, want)
	}

	many := strings.TrimSuffix(strings.Repeat(post+",", 3), ",")
	if ids, err := ParseIDs(many); err != nil || len(ids) != 1 {
		t.Fatalf("duplicates: got %v, %v", ids, err)
	}

	tooMany := make([]string, maxIDs+1)
	for i := range tooMany {
		tooMany[i] = fmt.Sprintf("00000000-0000-4000-8000-%012d", i)
	}
	for name, raw := range map[string]string{
		"empty":    "",
		"commas":   ",,",
		"bad uuid": a + ",nope",
		"too many": strings.Join(tooMany, ","),
	} {
		if _, err := ParseIDs(raw); err == nil {
			t.Errorf("%s: want error", name)
		}
	}
}
