# The page reader (reader/server.js): a headless Chromium that opens one web page for the API.
# It holds no secrets and no data, publishes no port, and only the API can reach it.
FROM node:22.23.4-alpine
RUN apk add --no-cache chromium nss freetype harfbuzz ttf-freefont font-noto-arabic font-noto-thai font-noto-bengali font-noto-devanagari ca-certificates \
 && addgroup -S reader && adduser -S -G reader -h /home/reader reader
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server.js guard.js ./
ENV CHROMIUM_PATH=/usr/bin/chromium PORT=3100 NODE_ENV=production HOME=/tmp XDG_CONFIG_HOME=/tmp/.config XDG_CACHE_HOME=/tmp/.cache
USER reader
EXPOSE 3100
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:3100/health || exit 1
CMD ["node", "server.js"]
