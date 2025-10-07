# Hands-On Exercises

Practice what you've learned with these exercises! 🎯

---

## 🎓 Beginner Exercises

### Exercise 1: Send Your First Message

**Goal**: Send a message and consume it successfully.

**Steps**:
1. Start RabbitMQ: `docker-compose up -d`
2. Start producer: `npm run producer`
3. Start consumer: `npm run consumer-manual`
4. Send a message:
```bash
curl -X POST http://localhost:3000/send \
  -H "Content-Type: application/json" \
  -d '{"message": "My first message!"}'
```

**Expected**: Consumer receives and processes the message.

**Verify**: Check both terminal outputs for message flow.

---

### Exercise 2: Compare Auto vs Manual ACK

**Goal**: Understand the difference between acknowledgement modes.

**Steps**:
1. Start producer
2. Start auto-ack consumer: `npm run consumer-auto`
3. Send a message
4. **Immediately** press Ctrl+C to kill consumer during processing
5. Restart consumer - **Message is LOST** ❌

Now try with manual-ack:
1. Start manual-ack consumer: `npm run consumer-manual`
2. Send a message
3. **Immediately** press Ctrl+C to kill consumer
4. Restart consumer - **Message is REDELIVERED** ✅

**Question**: Why is manual-ack safer?

---

### Exercise 3: Load Balancing

**Goal**: See how work is distributed across consumers.

**Steps**:
1. Start producer
2. Start competing consumers: `node src/examples/competing-consumers.js`
3. Send batch: `npm run test-messages`
4. Watch how messages are distributed

**Question**: Which consumer gets more messages and why?

---

## 🚀 Intermediate Exercises

### Exercise 4: Message Persistence

**Goal**: Ensure messages survive RabbitMQ restarts.

**Steps**:
1. Send 10 persistent messages:
```bash
for i in {1..10}; do
  curl -X POST http://localhost:3000/send-persistent \
    -H "Content-Type: application/json" \
    -d "{\"message\": \"Persistent message $i\"}"
done
```
2. **Don't start any consumer yet**
3. Check RabbitMQ UI - you should see 10 messages in `persistent_task_queue`
4. Restart RabbitMQ: `docker restart rabbitmq_message_queue`
5. Check UI again - **Messages still there!** ✅
6. Start consumer: `npm run consumer-persistent`
7. Watch messages being processed

**Bonus**: Try the same with non-persistent messages (they'll be lost on restart).

---

### Exercise 5: Implement Retry Logic

**Goal**: Build a consumer that retries failed messages.

**Steps**:
1. Start the NACK consumer: `npm run consumer-nack`
2. Send some messages
3. Watch how failed messages are retried
4. After 3 attempts, they go to Dead Letter Queue

**Task**: Check the DLQ in RabbitMQ UI and see failed messages.

**Bonus**: Write a script to reprocess messages from DLQ.

---

### Exercise 6: Pub-Sub Pattern

**Goal**: Broadcast messages to multiple subscribers.

**Steps**:
1. Run pub-sub example: `node src/examples/pubsub-example.js`
2. Observe how the same message reaches all subscribers
3. Each subscriber has its own queue

**Task**: Modify the code to add a 4th subscriber that only logs ERROR messages.

---

## 💪 Advanced Exercises

### Exercise 7: Build a Task Queue System

**Goal**: Create a real-world task processing system.

**Requirements**:
- Producer API that accepts different task types (email, sms, report)
- Consumers specialized for each task type
- Use routing (Direct Exchange)
- Implement retry logic with DLQ

**Starter Code**:
```javascript
// Producer
channel.assertExchange('tasks', 'direct', { durable: true });

// Send email task
channel.publish('tasks', 'email', Buffer.from(JSON.stringify({
    type: 'email',
    to: 'user@example.com',
    subject: 'Hello'
})));

// Consumer for emails only
await channel.bindQueue('email_queue', 'tasks', 'email');
```

**Bonus**: Add priority handling for urgent tasks.

---

### Exercise 8: Build a Logging System

**Goal**: Create a centralized logging system.

**Requirements**:
- Multiple services send logs to central exchange
- Different log levels: DEBUG, INFO, WARNING, ERROR
- Use Topic Exchange
- Some consumers get all logs, some only errors

**Routing Keys Pattern**:
- `service.level` (e.g., `api.error`, `database.warning`)

**Tasks**:
1. Create a publisher that sends logs with different levels
2. Create a consumer for all ERROR logs (`*.error`)
3. Create a consumer for all logs from specific service (`api.*`)
4. Create a consumer for all logs (`#`)

---

### Exercise 9: Implement RPC Pattern

**Goal**: Build a Request-Reply system.

**Requirements**:
- Client sends request with `replyTo` queue
- Server processes and replies
- Use `correlationId` to match requests/responses

**Example Flow**:
```
Client → [Request Queue] → Server
       ← [Reply Queue]   ←
```

**Starter Code**:
```javascript
// Client
const correlationId = generateUUID();
const replyQueue = await channel.assertQueue('', { exclusive: true });

channel.sendToQueue('rpc_queue', Buffer.from('5'), {
    correlationId: correlationId,
    replyTo: replyQueue.queue
});

channel.consume(replyQueue.queue, (msg) => {
    if (msg.properties.correlationId === correlationId) {
        console.log('Response:', msg.content.toString());
    }
});

// Server
channel.consume('rpc_queue', (msg) => {
    const n = parseInt(msg.content.toString());
    const result = fibonacci(n);
    
    channel.sendToQueue(msg.properties.replyTo, 
        Buffer.from(result.toString()), {
        correlationId: msg.properties.correlationId
    });
    
    channel.ack(msg);
});
```

---

### Exercise 10: Build a Distributed System

**Goal**: Create a microservices architecture.

**Services**:
1. **API Gateway**: Receives HTTP requests
2. **Auth Service**: Handles authentication
3. **Email Service**: Sends emails
4. **Notification Service**: Sends push notifications
5. **Analytics Service**: Logs all events

**Requirements**:
- Use Pub-Sub for events (fanout exchange)
- Use Work Queue for tasks (direct exchange)
- Implement idempotency (handle duplicate messages)
- Add monitoring

**Architecture**:
```
API Gateway → [Events Exchange (Fanout)] → Auth Service
                                        → Analytics Service
                                        → Audit Service

API Gateway → [Tasks Exchange (Direct)] → Email Queue → Email Service
                                       → SMS Queue → SMS Service
```

---

## 🔬 Experiment Ideas

### Experiment 1: Performance Testing

**Goal**: Measure throughput under different configurations.

**Test Cases**:
1. Auto-ACK vs Manual-ACK
2. Persistent vs Transient messages
3. Prefetch(1) vs Prefetch(100)
4. 1 Consumer vs 10 Consumers

**Measure**:
- Messages per second
- Latency (time from send to process)
- Memory usage

---

### Experiment 2: Failure Recovery

**Goal**: Test system resilience.

**Scenarios**:
1. Kill consumer during processing
2. Kill RabbitMQ during processing
3. Network disconnection
4. Disk full (for persistent messages)

**Questions**:
- Are messages lost?
- How long does recovery take?
- Are there duplicates?

---

### Experiment 3: Scaling

**Goal**: Find the optimal consumer count.

**Test**:
1. Send 10,000 messages
2. Process with 1, 2, 5, 10, 20 consumers
3. Measure total processing time

**Expected**: Processing time decreases with more consumers (up to a point).

**Find**: The point of diminishing returns.

---

## 🎯 Challenge Projects

### Challenge 1: Email Service with Queue

**Requirements**:
- REST API to send emails
- Queue emails for background processing
- Retry failed sends (with exponential backoff)
- Rate limiting (max 10 emails/second)
- Priority queue (VIP users get priority)

---

### Challenge 2: Image Processing Pipeline

**Requirements**:
- Upload image via API
- Queue processing tasks:
  1. Resize (multiple sizes)
  2. Compress
  3. Add watermark
  4. Generate thumbnail
- Use multiple queues for parallel processing
- Notify when complete

---

### Challenge 3: Real-Time Notification System

**Requirements**:
- Multiple event types (user signup, order placed, payment received)
- Multiple notification channels (email, SMS, push, webhook)
- Each event can trigger multiple notifications
- Use Topic Exchange for flexible routing
- Implement delivery tracking

---

### Challenge 4: Distributed Task Scheduler

**Requirements**:
- Schedule tasks for future execution
- Support recurring tasks (cron-like)
- Distribute tasks across workers
- Handle worker failures
- Provide status API

**Hint**: Use message TTL and Dead Letter Exchange.

---

## 📝 Solution Checklist

For each exercise, ensure:

- ✅ Code is well-commented
- ✅ Error handling implemented
- ✅ Graceful shutdown (close connections)
- ✅ Logging added (for debugging)
- ✅ Manual ACK used (unless testing auto-ack)
- ✅ Prefetch configured appropriately
- ✅ Persistent messages for important data
- ✅ Dead Letter Queue for failed messages
- ✅ Tests written (optional but recommended)
- ✅ Documentation updated

---

## 🏆 Bonus Challenges

1. **Add Monitoring**: Integrate with Prometheus/Grafana
2. **Add Tracing**: Implement distributed tracing
3. **Add Authentication**: Secure RabbitMQ with SSL/TLS
4. **Add Dashboard**: Build a web UI to monitor queues
5. **Add Alerts**: Send alerts when queue length exceeds threshold
6. **Add Metrics**: Track message processing times
7. **Add Tests**: Write integration tests

---

## 📚 Learning Path

**Week 1**: Exercises 1-3 (Basics)
**Week 2**: Exercises 4-6 (Intermediate)
**Week 3**: Exercises 7-9 (Advanced)
**Week 4**: Exercise 10 + Experiments
**Week 5+**: Challenge Projects

---

## 🎓 Quiz Yourself

After completing exercises, test your understanding:

1. What's the difference between auto-ack and manual-ack?
2. When should you use persistent messages?
3. What is prefetch and why is it important?
4. Explain the difference between exchanges and queues.
5. What happens to messages when a consumer crashes?
6. How do you ensure exactly-once delivery?
7. What is a Dead Letter Queue used for?
8. When should you use fanout vs direct vs topic exchange?
9. How does RabbitMQ achieve high availability?
10. What are the trade-offs between reliability and performance?

---

**Good luck with your exercises!** 💪

**Tip**: Don't just copy-paste. Type the code yourself and experiment with modifications!

