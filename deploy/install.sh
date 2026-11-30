#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

die() { printf '安装失败：%s\n' "$*" >&2; exit 1; }

command -v docker >/dev/null || die "请先安装 Docker：https://docs.docker.com/engine/install/"
docker compose version >/dev/null 2>&1 || die "请安装 Docker Compose 插件"
docker info >/dev/null 2>&1 || die "Docker 引擎未运行，或当前用户无权访问"

rand() { od -An -N "$1" -tx1 /dev/urandom | tr -d ' \n'; }
env_line() { printf "%s='%s'\n" "$1" "${2//\'/\\\'}"; }

if [[ -f .env ]]; then
  printf '沿用当前目录的 .env。\n'
else
  DOMAIN=${DOMAIN:-}
  SITE_NAME=${SITE_NAME:-}
  if [[ -t 0 ]]; then
    [[ -n "$SITE_NAME" ]] || read -r -p '站名（留空用「我的博客」）：' SITE_NAME || true
    [[ -n "$DOMAIN" ]] || read -r -p '域名（留空在本机预览）：' DOMAIN || true
  fi
  SITE_NAME=${SITE_NAME:-我的博客}
  [[ ! "$SITE_NAME" =~ [[:cntrl:]] ]] || die "站名须为单行文本"

  if [[ -n "$DOMAIN" ]]; then
    domain_pattern='^([[:alnum:]]([[:alnum:]-]{0,61}[[:alnum:]])?\.)+[a-zA-Z]([[:alnum:]-]{0,61}[[:alnum:]])?$'
    [[ "$DOMAIN" =~ $domain_pattern && "${#DOMAIN}" -le 253 ]] || die "域名仅填主机名，如 blog.example.com"
    site_address=$DOMAIN
    site_url="https://$DOMAIN"
    bind_host=0.0.0.0
    http_port=80
    https_port=443
    secure_cookie=true
  else
    site_address=:80
    bind_host=127.0.0.1
    http_port=${LOCAL_HTTP_PORT:-8080}
    https_port=${LOCAL_HTTPS_PORT:-8443}
    for port in "$http_port" "$https_port"; do
      [[ "$port" =~ ^[1-9][0-9]{0,4}$ && "$port" -le 65535 ]] || die "本地端口须在 1–65535"
    done
    [[ "$http_port" != "$https_port" ]] || die "两个本地端口须不同"
    site_url="http://127.0.0.1:$http_port"
    secure_cookie=false
  fi

  admin_password="$(rand 16)"
  session_password="$(rand 32)"
  postgres_password="$(rand 24)"
  [[ -n "$admin_password" && -n "$session_password" && -n "$postgres_password" ]] || die "无法生成随机密码"
  (
    umask 077
    set -o noclobber
    while IFS= read -r line; do
      case "$line" in
        SITE_ADDRESS=*) env_line SITE_ADDRESS "$site_address" ;;
        NUXT_PUBLIC_SITE_URL=*) env_line NUXT_PUBLIC_SITE_URL "$site_url" ;;
        NUXT_PUBLIC_SITE_NAME=*) env_line NUXT_PUBLIC_SITE_NAME "$SITE_NAME" ;;
        BIND_HOST=*) env_line BIND_HOST "$bind_host" ;;
        HTTP_PORT=*) env_line HTTP_PORT "$http_port" ;;
        HTTPS_PORT=*) env_line HTTPS_PORT "$https_port" ;;
        NUXT_SESSION_COOKIE_SECURE=*) env_line NUXT_SESSION_COOKIE_SECURE "$secure_cookie" ;;
        NUXT_ADMIN_PASSWORD=*) env_line NUXT_ADMIN_PASSWORD "$admin_password" ;;
        NUXT_SESSION_PASSWORD=*) env_line NUXT_SESSION_PASSWORD "$session_password" ;;
        POSTGRES_PASSWORD=*) env_line POSTGRES_PASSWORD "$postgres_password" ;;
        NPM_REGISTRY=*) env_line NPM_REGISTRY "${NPM_REGISTRY:-https://registry.npmjs.org}" ;;
        *) printf '%s\n' "$line" ;;
      esac
    done < .env.example > .env
  )
  printf '已创建 .env，内含随机生成的凭据。\n'
fi

mkdir -p data/media data/backups
case "$(uname -s)" in
  Linux)
    case "$(id -u)" in
      0) chown 1000:1000 data/media ;;
      1000) ;;
      *) sudo chown 1000:1000 data/media || die "无法为容器用户 UID 1000 配置媒体目录" ;;
    esac
    ;;
esac

docker compose up -d --build --wait --wait-timeout 180
printf '站点已启动。后台地址：'
docker compose exec -T web node -p 'new URL("/admin", process.env.NUXT_PUBLIC_SITE_URL).href'
printf '管理员账户和密码保存在当前目录的 .env。\n'
