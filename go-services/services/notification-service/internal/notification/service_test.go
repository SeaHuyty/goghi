package notification

import (
	"testing"

	"github.com/SeaHuyty/goghi/internal/events"
)

const (
	alice = "3f2a9c1e-7b64-4d8a-9e21-5c0a1b7d4e01"
	bob   = "8d41b6f0-2c97-4a3e-b5d8-0e6f93a1c702"
	post  = "a1f0c3d2-6e5b-4a79-8c10-7d2e9b4f5a11"
)

func TestShouldStore(t *testing.T) {
	liked := events.New(events.PostLiked, alice, bob)
	liked.PostID = post

	self := events.New(events.PostLiked, bob, bob)
	unknown := events.New("post.deleted", alice, bob)
	badID := events.New(events.UserFollowed, "nope", bob)
	badPost := events.New(events.PostLiked, alice, bob)
	badPost.PostID = "1; DROP TABLE"

	cases := map[string]struct {
		e    events.Event
		want bool
	}{
		"like on someone else's post": {liked, true},
		"follow":                      {events.New(events.UserFollowed, alice, bob), true},
		"own action":                  {self, false},
		"unknown type":                {unknown, false},
		"bad actor id":                {badID, false},
		"bad post id":                 {badPost, false},
	}
	for name, tc := range cases {
		if got := ShouldStore(tc.e); got != tc.want {
			t.Errorf("%s: ShouldStore = %v, want %v", name, got, tc.want)
		}
	}
}
