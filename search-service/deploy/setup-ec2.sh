#!/usr/bin/env bash
set -euo pipefail

REPO_URL=${REPO_URL:-https://github.com/SeaHuyty/goghi.git}
APP_DIR=${APP_DIR:-$HOME/goghi}
SWAP_SIZE=${SWAP_SIZE:-2G}

if ! command -v docker >/dev/null; then
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l "$SWAP_SIZE" /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab >/dev/null
fi

if [ -d "$APP_DIR/.git" ]; then
  git -C "$APP_DIR" pull --ff-only
else
  git clone --depth 1 "$REPO_URL" "$APP_DIR"
fi

cd "$APP_DIR/search-service/deploy"
if [ ! -f .env ]; then
  echo "Next: put your .env in $PWD (see .env.example), then run:"
  echo "  cd $PWD && sudo docker compose up -d --build"
  exit 0
fi

sudo docker compose up -d --build
sudo docker compose ps
