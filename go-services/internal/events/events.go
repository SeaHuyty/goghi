package events

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"os"
	"time"

	"github.com/nats-io/nats.go"
	"github.com/nats-io/nats.go/jetstream"
)

const (
	PostLiked       = "post.liked"
	PostCommented   = "post.commented"
	CommentReplied  = "comment.replied"
	UserFollowed    = "user.followed"
	PostReposted    = "post.reposted"
	ImageAdded      = "image.added"
	StreamName      = "GOGHI_EVENTS"
	subjectPrefix   = "events."
	streamSubjects  = subjectPrefix + ">"
	streamRetention = 7 * 24 * time.Hour
)

type Event struct {
	ID          string    `json:"id"`
	Type        string    `json:"type"`
	OccurredAt  time.Time `json:"occurred_at"`
	ActorID     string    `json:"actor_id"`
	RecipientID string    `json:"recipient_id"`
	PostID      string    `json:"post_id,omitempty"`
	CommentID   string    `json:"comment_id,omitempty"`
	Images      []Image   `json:"images,omitempty"`
}

// Image is one photo of an ImageAdded event. search-service embeds it for text search.
type Image struct {
	ID  string `json:"id"`
	URL string `json:"url"`
}

func Subject(eventType string) string { return subjectPrefix + eventType }

func New(eventType, actorID, recipientID string) Event {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	return Event{
		ID:          hex.EncodeToString(b),
		Type:        eventType,
		OccurredAt:  time.Now().UTC(),
		ActorID:     actorID,
		RecipientID: recipientID,
	}
}

type Publisher interface {
	Publish(ctx context.Context, e Event)
}

type Noop struct{}

func (Noop) Publish(context.Context, Event) {}

func Connect(ctx context.Context, service string) (*nats.Conn, jetstream.JetStream, error) {
	url := os.Getenv("NATS_URL")
	if url == "" {
		return nil, nil, nil
	}
	nc, err := nats.Connect(url,
		nats.Name(service),
		nats.MaxReconnects(-1),
		nats.RetryOnFailedConnect(true),
		nats.ReconnectWait(2*time.Second),
	)
	if err != nil {
		return nil, nil, fmt.Errorf("connect to NATS: %w", err)
	}
	js, err := jetstream.New(nc)
	if err != nil {
		nc.Close()
		return nil, nil, err
	}
	if err := ensureStream(ctx, js); err != nil {
		nc.Close()
		return nil, nil, err
	}
	return nc, js, nil
}

func ensureStream(ctx context.Context, js jetstream.JetStream) error {
	cfg := jetstream.StreamConfig{
		Name:       StreamName,
		Subjects:   []string{streamSubjects},
		Storage:    jetstream.FileStorage,
		MaxAge:     streamRetention,
		Duplicates: 2 * time.Minute,
	}
	var err error
	for attempt := 0; attempt < 15; attempt++ {
		c, cancel := context.WithTimeout(ctx, 5*time.Second)
		_, err = js.CreateOrUpdateStream(c, cfg)
		cancel()
		if err == nil {
			return nil
		}
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-time.After(2 * time.Second):
		}
	}
	return fmt.Errorf("create stream %s: %w", StreamName, err)
}

type JetStreamPublisher struct {
	js     jetstream.JetStream
	logger *slog.Logger
}

func NewPublisher(js jetstream.JetStream, logger *slog.Logger) *JetStreamPublisher {
	return &JetStreamPublisher{js: js, logger: logger}
}

func (p *JetStreamPublisher) Publish(ctx context.Context, e Event) {
	data, err := json.Marshal(e)
	if err != nil {
		p.logger.Error("encode event", "type", e.Type, "error", err)
		return
	}
	c, cancel := context.WithTimeout(context.WithoutCancel(ctx), 3*time.Second)
	defer cancel()
	if _, err := p.js.Publish(c, Subject(e.Type), data, jetstream.WithMsgID(e.ID)); err != nil {
		p.logger.Error("publish event", "type", e.Type, "event_id", e.ID, "error", err)
		return
	}
	p.logger.Debug("published event", "type", e.Type, "event_id", e.ID)
}

func PublisherFromEnv(ctx context.Context, service string, logger *slog.Logger) (Publisher, func(), error) {
	nc, js, err := Connect(ctx, service)
	if err != nil {
		return nil, func() {}, err
	}
	if nc == nil {
		logger.Warn("NATS_URL not set: events will not be published")
		return Noop{}, func() {}, nil
	}
	return NewPublisher(js, logger), func() { _ = nc.Drain() }, nil
}

var ErrSkip = errors.New("skip event")

func Consume(ctx context.Context, js jetstream.JetStream, durable string, logger *slog.Logger,
	handle func(context.Context, Event) error) (jetstream.ConsumeContext, error) {
	cons, err := js.CreateOrUpdateConsumer(ctx, StreamName, jetstream.ConsumerConfig{
		Durable:       durable,
		AckPolicy:     jetstream.AckExplicitPolicy,
		FilterSubject: streamSubjects,
		MaxDeliver:    10,
		AckWait:       30 * time.Second,
	})
	if err != nil {
		return nil, fmt.Errorf("create consumer %s: %w", durable, err)
	}
	return cons.Consume(func(msg jetstream.Msg) {
		var e Event
		if err := json.Unmarshal(msg.Data(), &e); err != nil || e.ID == "" || e.Type == "" {
			logger.Error("dropping malformed event", "subject", msg.Subject(), "error", err)
			_ = msg.Term()
			return
		}
		c, cancel := context.WithTimeout(ctx, 10*time.Second)
		err := handle(c, e)
		cancel()
		switch {
		case err == nil, errors.Is(err, ErrSkip):
			_ = msg.Ack()
		default:
			logger.Error("handle event, will retry", "type", e.Type, "event_id", e.ID, "error", err)
			_ = msg.NakWithDelay(5 * time.Second)
		}
	})
}
