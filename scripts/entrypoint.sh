#!/bin/sh
set -e

# Run Prisma generate at startup
echo "Generating Prisma client..."
npx prisma generate

# Start both the Next.js server and the worker
echo "Starting services..."
node src/workers/index.ts &
WORKER_PID=$!

# Wait for worker to start
sleep 1

# Start the Next.js server
node server.js &
SERVER_PID=$!

# Handle shutdown
trap "kill $WORKER_PID $SERVER_PID; exit 0" SIGTERM SIGINT

wait -n $SERVER_PID $WORKER_PID
