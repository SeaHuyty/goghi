package post

import (
	"errors"
	"fmt"
	"net/url"
	"strings"

	"github.com/SeaHuyty/goghi/services/post-service/internal/common"
)

// musicHosts are the services whose track links can be attached to a post.
// The frontend turns these links into the services' official embedded players.
var musicHosts = map[string]bool{
	"open.spotify.com":  true,
	"soundcloud.com":    true,
	"on.soundcloud.com": true,
	"music.youtube.com": true,
	"www.youtube.com":   true,
	"youtube.com":       true,
	"youtu.be":          true,
	"music.apple.com":   true,
	"www.deezer.com":    true,
	"deezer.com":        true,
}

// ValidMusicURL reports whether raw is an https link to a supported music service.
func ValidMusicURL(raw string) bool {
	if len(raw) > 500 {
		return false
	}
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "https" || u.User != nil || u.Path == "" || u.Path == "/" {
		return false
	}
	return musicHosts[strings.ToLower(u.Hostname())] && u.Port() == ""
}

// normalize trims the input and checks the rules that need no database:
// a valid author, a caption within the limit, a supported music link, a valid repost id,
// and something to show (caption, images, music or a repost).
func normalize(in *Input) error {
	in.Caption = strings.TrimSpace(in.Caption)
	in.UserID = strings.TrimSpace(in.UserID)
	in.MusicURL = strings.TrimSpace(in.MusicURL)
	in.RepostOf = strings.TrimSpace(in.RepostOf)

	if !common.ValidUUID(in.UserID) || len(in.Caption) > maxCaption {
		return common.ErrInvalidInput
	}
	if in.MusicURL != "" && !ValidMusicURL(in.MusicURL) {
		return common.ErrInvalidInput
	}
	if in.RepostOf != "" && !common.ValidUUID(in.RepostOf) {
		return common.ErrInvalidInput
	}
	if in.Caption == "" && len(in.Images) == 0 && in.MusicURL == "" && in.RepostOf == "" {
		return common.ErrInvalidInput
	}
	// A plain repost (no caption) shares the post as it is: no new images or music.
	if in.RepostOf != "" && in.Caption == "" && (len(in.Images) > 0 || in.MusicURL != "") {
		return common.ErrInvalidInput
	}
	return nil
}

// repostTarget picks the post a repost should point at: reposting a plain repost
// shares its original instead, so chains never form. Quote reposts are shared as they are.
func repostTarget(id, caption string, repostOf *string) string {
	if caption == "" && repostOf != nil {
		return *repostOf
	}
	return id
}

// ParseIDs splits ?ids=a,b,c into lowercase post ids, dropping duplicates and keeping the order.
func ParseIDs(raw string) ([]string, error) {
	ids := []string{}
	seen := map[string]bool{}
	for _, part := range strings.Split(raw, ",") {
		id := strings.ToLower(strings.TrimSpace(part))
		if id == "" || seen[id] {
			continue
		}
		if !common.ValidUUID(id) {
			return nil, errors.New("invalid ids parameter")
		}
		seen[id] = true
		ids = append(ids, id)
	}
	if len(ids) == 0 {
		return nil, errors.New("ids is required")
	}
	if len(ids) > maxIDs {
		return nil, fmt.Errorf("at most %d ids", maxIDs)
	}
	return ids, nil
}
