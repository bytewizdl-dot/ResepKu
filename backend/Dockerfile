# Build stage
FROM golang:1.23-alpine AS builder
WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /resepku-server ./cmd/server
RUN CGO_ENABLED=0 GOOS=linux go build -o /resepku-seed ./cmd/seed

# Runtime stage
FROM alpine:3.21
WORKDIR /app
RUN apk add --no-cache ca-certificates tzdata

COPY --from=builder /resepku-server /app/resepku-server
COPY --from=builder /resepku-seed /app/resepku-seed
COPY migrations /app/migrations

EXPOSE 8080
CMD ["/app/resepku-server"]
