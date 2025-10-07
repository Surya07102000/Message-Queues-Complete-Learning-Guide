# Message Queue Cheat Sheet

Quick reference for common operations and concepts.

---

## 🚀 Quick Start Commands

```bash
# Start RabbitMQ
docker-compose up -d

# Install dependencies
npm install

# Start Producer
npm run producer

# Start Consumers (choose one)
npm run consumer-auto        # Auto acknowledgement
npm run consumer-manual      # Manual acknowledgement (recommended)
npm run consumer-nack        # NACK/retry demo
npm run consumer-persistent  # Persistent messages

# Send test messages
npm run test-messages

# Stop RabbitMQ
docker-compose down
```

---

## 📡 API Endpoints

### Send Message
```bash
POST http://localhost:3000/send
Content-Type: application/json

{
  "message": "Your message here",
  "priority": 5  // optional, 0-10
}
```

### Send Persistent Message
```bash
POST http://localhost:3000/send-persistent
Content-Type: application/json

{
  "message": "Important message"
}
```

### Send Batch
```bash
POST http://localhost:3000/send-batch
Content-Type: application/json

{
  "count": 10  // number of messages
}
# OR
{
  "messages": ["msg1", "msg2", "msg3"]
}
```

### Health Check
```bash
GET http://localhost:3000/health
```

---

## 🔧 RabbitMQ Connection

```javascript
const amqp = require('amqplib');

// Connect
const connection = await amqp.connect('amqp://localhost:5672');
const channel = await connection.createChannel();

// Close
await channel.close();
await connection.close();
```

---

## 📮 Queue Operations

### Declare Queue
```javascript
// Transient queue (lost on restart)
await channel.assertQueue('queue_name', { durable: false });

// Durable queue (survives restart)
await channel.assertQueue('queue_name', { durable: true });

// Exclusive queue (auto-deleted)
await channel.assertQueue('', { exclusive: true });

// With options
await channel.assertQueue('queue_name', {
    durable: true,
    maxLength: 1000,
    messageTtl: 60000,
    deadLetterExchange: 'dlx',
    maxPriority: 10
});
```

### Send Message
```javascript
// Basic
channel.sendToQueue('queue_name', Buffer.from('message'));

// With JSON
const data = { userId: 123, action: 'signup' };
channel.sendToQueue('queue_name', Buffer.from(JSON.stringify(data)));

// With options
channel.sendToQueue('queue_name', Buffer.from('message'), {
    persistent: true,      // Survive broker restart
    priority: 5,           // Priority (0-10)
    expiration: '60000',   // TTL in ms
    contentType: 'application/json',
    correlationId: 'abc-123'
});
```

### Consume Messages
```javascript
// Auto-ACK (risky)
channel.consume('queue_name', (msg) => {
    console.log(msg.content.toString());
}, { noAck: true });

// Manual-ACK (safe)
channel.consume('queue_name', async (msg) => {
    try {
        await processMessage(msg);
        channel.ack(msg);  // Acknowledge success
    } catch (error) {
        channel.nack(msg, false, true);  // Requeue on failure
    }
}, { noAck: false });
```

---

## ✅ Acknowledgements

```javascript
// Acknowledge (success)
channel.ack(msg);

// Negative acknowledge - requeue
channel.nack(msg, false, true);   // (msg, allUpTo, requeue)

// Negative acknowledge - don't requeue (send to DLQ)
channel.nack(msg, false, false);

// Reject single message
channel.reject(msg, true);   // (msg, requeue)

// Acknowledge multiple messages
channel.ack(msg, true);  // Ack all up to this delivery tag
```

---

## 🔀 Exchanges

### Declare Exchange
```javascript
// Fanout (broadcast)
await channel.assertExchange('logs', 'fanout', { durable: true });

// Direct (exact routing key)
await channel.assertExchange('tasks', 'direct', { durable: true });

// Topic (pattern matching)
await channel.assertExchange('events', 'topic', { durable: true });

// Headers (route by headers)
await channel.assertExchange('headers_ex', 'headers', { durable: true });
```

### Publish to Exchange
```javascript
// Fanout
channel.publish('logs', '', Buffer.from('log message'));

// Direct
channel.publish('tasks', 'email', Buffer.from('send email'));

// Topic
channel.publish('events', 'user.signup', Buffer.from('user data'));

// With options
channel.publish('exchange', 'routing.key', Buffer.from('message'), {
    persistent: true,
    contentType: 'application/json'
});
```

### Bind Queue to Exchange
```javascript
// Simple binding
await channel.bindQueue('queue_name', 'exchange_name', 'routing_key');

// Fanout (no routing key needed)
await channel.bindQueue('queue_name', 'fanout_exchange', '');

// Topic with pattern
await channel.bindQueue('queue_name', 'topic_exchange', 'user.*');
await channel.bindQueue('queue_name', 'topic_exchange', '#');

// Unbind
await channel.unbindQueue('queue_name', 'exchange_name', 'routing_key');
```

---

## ⚙️ Advanced Options

### Prefetch (QoS)
```javascript
// Fair dispatch
channel.prefetch(1);   // One message at a time
channel.prefetch(10);  // Ten messages at a time
```

### Dead Letter Exchange
```javascript
// Setup DLX
await channel.assertExchange('dlx', 'direct', { durable: true });
await channel.assertQueue('dead_letter_queue', { durable: true });
await channel.bindQueue('dead_letter_queue', 'dlx', 'failed');

// Configure main queue with DLX
await channel.assertQueue('main_queue', {
    durable: true,
    deadLetterExchange: 'dlx',
    deadLetterRoutingKey: 'failed'
});
```

### Priority Queue
```javascript
// Enable priorities (0-10)
await channel.assertQueue('priority_queue', { maxPriority: 10 });

// Send with priority
channel.sendToQueue('priority_queue', Buffer.from('urgent!'), {
    priority: 9
});
```

### Message TTL
```javascript
// Per message
channel.sendToQueue('queue', Buffer.from('msg'), {
    expiration: '60000'  // 60 seconds
});

// Per queue
await channel.assertQueue('queue', {
    messageTtl: 60000
});
```

---

## 🔍 Monitoring

### Check Queue Status
```javascript
const queueInfo = await channel.checkQueue('queue_name');
console.log('Messages:', queueInfo.messageCount);
console.log('Consumers:', queueInfo.consumerCount);
```

### RabbitMQ Management UI
- URL: http://localhost:15672
- Username: `admin`
- Password: `admin123`

**Key metrics to watch:**
- Queue length (ready messages)
- Unacknowledged messages
- Consumer count
- Message rates (in/out)

---

## 🎯 Common Patterns

### Work Queue
```javascript
// Producer
channel.sendToQueue('tasks', Buffer.from('work item'));

// Multiple consumers
channel.prefetch(1);
channel.consume('tasks', worker, { noAck: false });
```

### Pub-Sub
```javascript
// Publisher
channel.assertExchange('news', 'fanout');
channel.publish('news', '', Buffer.from('breaking news'));

// Subscriber
const q = await channel.assertQueue('', { exclusive: true });
await channel.bindQueue(q.queue, 'news', '');
channel.consume(q.queue, handleNews);
```

### Routing
```javascript
// Publisher
channel.assertExchange('logs', 'direct');
channel.publish('logs', 'error', Buffer.from('error message'));

// Consumer
await channel.bindQueue('error_queue', 'logs', 'error');
await channel.bindQueue('all_queue', 'logs', 'info');
await channel.bindQueue('all_queue', 'logs', 'warning');
```

### Topics
```javascript
// Publisher
channel.assertExchange('events', 'topic');
channel.publish('events', 'user.signup.email', Buffer.from('data'));

// Consumer with wildcards
await channel.bindQueue('user_queue', 'events', 'user.*');
await channel.bindQueue('email_queue', 'events', '*.*.email');
await channel.bindQueue('all_queue', 'events', '#');
```

---

## 🛡️ Best Practices

### ✅ DO:
```javascript
// Use manual ACK
channel.consume(queue, handler, { noAck: false });

// Set prefetch for fair distribution
channel.prefetch(1);

// Use persistent messages for important data
channel.sendToQueue(queue, msg, { persistent: true });

// Declare durable queues
channel.assertQueue(queue, { durable: true });

// Handle errors gracefully
try {
    await process(msg);
    channel.ack(msg);
} catch (error) {
    channel.nack(msg, false, true);
}

// Close connections gracefully
process.on('SIGINT', async () => {
    await channel.close();
    await connection.close();
});
```

### ❌ DON'T:
```javascript
// Don't use auto-ACK in production
channel.consume(queue, handler, { noAck: true });  // ❌

// Don't forget to acknowledge
channel.consume(queue, (msg) => {
    process(msg);
    // Missing channel.ack(msg)!  ❌
}, { noAck: false });

// Don't block the event loop
channel.consume(queue, (msg) => {
    while(true) { /* ... */ }  // ❌
    channel.ack(msg);
}, { noAck: false });

// Don't leave connections open
// Always close on exit  ❌
```

---

## 📊 Configuration Comparison

| Feature | Development | Production |
|---------|-------------|------------|
| **ACK Mode** | Auto (faster testing) | Manual (reliable) |
| **Queue Durability** | false (transient) | true (durable) |
| **Message Persistence** | false (memory) | true (disk) |
| **Prefetch** | High (10-100) | Low (1-10) |
| **Dead Letter Queue** | Optional | Recommended |
| **Monitoring** | Optional | Essential |
| **Retries** | Limited | With exponential backoff |

---

## 🐛 Troubleshooting

### Connection Issues
```javascript
// Check connection
connection.on('error', (err) => {
    console.error('Connection error:', err);
});

connection.on('close', () => {
    console.log('Connection closed');
    // Implement reconnection logic
});
```

### Messages Not Consumed
1. Check if consumer is running
2. Verify queue name matches
3. Check RabbitMQ UI for queue status
4. Ensure no errors in consumer logs

### Messages Lost
- Use `durable: true` for queues
- Use `persistent: true` for messages
- Use `noAck: false` for manual ACK
- Check Dead Letter Queue

---

## 🧪 Testing Commands

```bash
# Send single message
curl -X POST http://localhost:3000/send \
  -H "Content-Type: application/json" \
  -d '{"message": "test"}'

# Send 100 messages
curl -X POST http://localhost:3000/send-batch \
  -H "Content-Type: application/json" \
  -d '{"count": 100}'

# Check health
curl http://localhost:3000/health

# View RabbitMQ logs
docker logs rabbitmq_message_queue

# Restart RabbitMQ (test persistence)
docker restart rabbitmq_message_queue
```

---

## 📚 Quick Reference URLs

- **Producer API**: http://localhost:3000
- **RabbitMQ UI**: http://localhost:15672
- **RabbitMQ Docs**: https://www.rabbitmq.com/documentation.html
- **amqplib Docs**: https://amqp-node.github.io/amqplib/

---

**Print this out and keep it handy!** 📄

