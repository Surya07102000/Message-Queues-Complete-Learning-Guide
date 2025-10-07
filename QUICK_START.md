# Quick Start Guide

Get up and running in 5 minutes! 🚀

## Step 1: Start RabbitMQ

```bash
docker-compose up -d
```

Wait 10 seconds for RabbitMQ to fully start.

## Step 2: Install Dependencies

```bash
npm install
```

## Step 3: Start Producer (Terminal 1)

```bash
npm run producer
```

You should see:
```
✅ Successfully connected to RabbitMQ
🚀 Producer server running on http://localhost:3000
```

## Step 4: Start Consumer (Terminal 2)

```bash
npm run consumer-manual
```

You should see:
```
✅ Successfully connected to RabbitMQ
📬 Waiting for messages in queue: task_queue
```

## Step 5: Send a Test Message (Terminal 3)

### Option A: Using the test script
```bash
npm run test-messages
```

### Option B: Using curl
```bash
curl -X POST http://localhost:3000/send \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello, Message Queue!"}'
```

### Option C: Using PowerShell (Windows)
```powershell
Invoke-RestMethod -Uri http://localhost:3000/send -Method POST -ContentType "application/json" -Body '{"message": "Hello, Message Queue!"}'
```

## Step 6: Watch the Magic! ✨

**In Producer Terminal**:
```
📤 Sent message to task_queue: Hello, Message Queue!
```

**In Consumer Terminal**:
```
📨 Received message (MANUAL-ACK)
   Content: Hello, Message Queue!
⚙️  Processing message...
✅ Message acknowledged
```

---

## Next Steps

### Compare Auto vs Manual ACK

**Terminal 2** (Stop previous consumer with Ctrl+C):
```bash
npm run consumer-auto
```

**Terminal 3** - Send message:
```bash
curl -X POST http://localhost:3000/send \
  -H "Content-Type: application/json" \
  -d '{"message": "Test auto-ack"}'
```

**Experiment**: Kill the consumer (Ctrl+C) immediately after receiving the message but before processing completes.

- **Auto-ACK**: Message is LOST (already acknowledged)
- **Manual-ACK**: Message is redelivered when consumer restarts

### Try Batch Messages

```bash
curl -X POST http://localhost:3000/send-batch \
  -H "Content-Type: application/json" \
  -d '{"count": 10}'
```

### Try Competing Consumers (Load Balancing)

```bash
node src/examples/competing-consumers.js
```

Then send batch messages and watch load balancing in action!

---

## Verify RabbitMQ Management UI

Open in browser: http://localhost:15672

- Username: `admin`
- Password: `admin123`

Navigate to **Queues** tab to see:
- Queue names
- Message counts
- Consumer connections
- Message rates

---

## Stopping Everything

```bash
# Stop Docker containers
docker-compose down

# Stop consumers/producer
Ctrl+C in each terminal
```

---

## Troubleshooting

### "Cannot connect to RabbitMQ"

```bash
# Check if RabbitMQ is running
docker ps

# View logs
docker logs rabbitmq_message_queue

# Restart
docker-compose restart
```

### "Port 3000 already in use"

Change port in `.env` file (if it exists) or:
```bash
PRODUCER_PORT=3001 npm run producer
```

### "npm install fails"

Make sure you have Node.js v14+ installed:
```bash
node --version
```

---

## Common Commands Reference

| Command | Description |
|---------|-------------|
| `npm run producer` | Start API server |
| `npm run consumer-auto` | Auto-acknowledgement consumer |
| `npm run consumer-manual` | Manual-acknowledgement consumer |
| `npm run consumer-nack` | NACK/retry consumer |
| `npm run consumer-persistent` | Persistent messages consumer |
| `npm run test-messages` | Send test messages |
| `docker-compose up -d` | Start RabbitMQ |
| `docker-compose down` | Stop RabbitMQ |
| `docker logs rabbitmq_message_queue` | View RabbitMQ logs |

---

**Now you're ready! Read the full [README.md](README.md) for in-depth explanations.** 📚

