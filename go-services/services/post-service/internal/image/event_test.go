package image

import (
	"encoding/json"
	"testing"
)

func TestAddedEvent(t *testing.T) {
	e := AddedEvent("user", []Image{{ID: "a", PostID: "p", URL: "ua"}, {ID: "b", PostID: "p", URL: "ub"}})
	if e.Type != "image.added" || e.RecipientID != "" {
		t.Fatalf("unexpected event: %+v", e)
	}
	// search-service reads these JSON names.
	raw, _ := json.Marshal(e)
	var got struct {
		PostID string `json:"post_id"`
		Images []struct{ ID, URL string }
	}
	if err := json.Unmarshal(raw, &got); err != nil {
		t.Fatal(err)
	}
	if got.PostID != "p" || len(got.Images) != 2 || got.Images[1].ID != "b" || got.Images[1].URL != "ub" {
		t.Fatalf("unexpected JSON: %s", raw)
	}
}
