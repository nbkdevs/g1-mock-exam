FROM node:22-alpine
LABEL org.opencontainers.image.title="g1-mock-exam" \
      org.opencontainers.image.description="G1 Mock Exam Simulator: 40-question timed mock exam (20 road signs + 20 rules of the road) with section scores, plus a JSON API" \
      org.opencontainers.image.source="https://github.com/nbkdevs/g1-mock-exam" \
      org.opencontainers.image.url="https://practiceg1test.com/g1-mock-test/" \
      org.opencontainers.image.documentation="https://practiceg1test.com/g1-mock-test/" \
      org.opencontainers.image.licenses="MIT" \
      org.opencontainers.image.version="1.0.0" \
      org.opencontainers.image.vendor="G1 Practice Test"
WORKDIR /app
COPY server.js ./
COPY public ./public
ENV NODE_ENV=production PORT=8080
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
CMD ["node", "server.js"]
