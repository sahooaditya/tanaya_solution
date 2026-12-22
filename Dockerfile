FROM node:22-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM dependencies AS build
COPY . .
ARG WORKSPHERE_API_URL=http://backend:4000
ENV WORKSPHERE_API_URL=$WORKSPHERE_API_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 \
    && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV WORKSPHERE_PYTHON=python3
ENV PYTHONPATH=/app/processing/src
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/processing/src ./processing/src
COPY --from=build /app/processing/samples ./processing/samples
RUN mkdir -p processing/reports
EXPOSE 3000
CMD ["node", "server.js"]
