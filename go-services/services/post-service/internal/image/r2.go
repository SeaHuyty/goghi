package image

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/s3"
)

type ObjectStore interface {
	Put(ctx context.Context, key, contentType string, body []byte) error
}

type R2Config struct {
	AccountID, AccessKeyID, SecretAccessKey, Bucket, PublicURL string
}

var r2Env = []string{"R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_URL"}

func R2ConfigFromEnv(getenv func(string) string) (cfg R2Config, ok bool, err error) {
	vals := make([]string, len(r2Env))
	var missing []string
	for i, k := range r2Env {
		vals[i] = strings.TrimSpace(getenv(k))
		if vals[i] == "" {
			missing = append(missing, k)
		}
	}
	if len(missing) == len(r2Env) {
		return cfg, false, nil
	}
	if len(missing) > 0 {
		return cfg, false, fmt.Errorf("R2 storage is half configured, missing: %s", strings.Join(missing, ", "))
	}
	cfg = R2Config{vals[0], vals[1], vals[2], vals[3], strings.TrimRight(vals[4], "/")}
	if !strings.HasPrefix(cfg.PublicURL, "https://") {
		return cfg, false, errors.New("R2_PUBLIC_URL must start with https://")
	}
	return cfg, true, nil
}

type R2Store struct {
	client *s3.Client
	bucket string
}

func NewR2Store(cfg R2Config) *R2Store {
	client := s3.New(s3.Options{
		Region:                     "auto",
		BaseEndpoint:               aws.String("https://" + cfg.AccountID + ".r2.cloudflarestorage.com"),
		Credentials:                credentials.NewStaticCredentialsProvider(cfg.AccessKeyID, cfg.SecretAccessKey, ""),
		RequestChecksumCalculation: aws.RequestChecksumCalculationWhenRequired,
		ResponseChecksumValidation: aws.ResponseChecksumValidationWhenRequired,
	})
	return &R2Store{client: client, bucket: cfg.Bucket}
}

func (s *R2Store) Put(ctx context.Context, key, contentType string, body []byte) error {
	_, err := s.client.PutObject(ctx, &s3.PutObjectInput{
		Bucket:        aws.String(s.bucket),
		Key:           aws.String(key),
		Body:          bytes.NewReader(body),
		ContentLength: aws.Int64(int64(len(body))),
		ContentType:   aws.String(contentType),
		CacheControl:  aws.String("public, max-age=31536000, immutable"),
	})
	return err
}
