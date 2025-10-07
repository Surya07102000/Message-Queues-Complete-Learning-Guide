# Architecture & Visual Guides

## 🏗️ System Architecture

### Complete System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Message Queue System                        │
└─────────────────────────────────────────────────────────────────────┘

┌──────────────┐                                        ┌──────────────┐
│              │                                        │              │
│   Producer   │                                        │   Consumer   │
│  (Express    │                                        │  (Worker)    │
│   Server)    │                                        │              │
│              │                                        │              │
│   Port 3000  │                                        │  Multiple    │
│              │                                        │  Instances   │
└──────┬───────┘                                        └──────▲───────┘
       │                                                       │
       │ 1. Send Message                                      │ 5. Deliver
       │                                                       │
       ▼                                                       │
┌─────────────────────────────────────────────────────────────────────┐
│                          RabbitMQ Broker                            │
│                                                                     │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────┐    │
│  │   Exchange   │      │    Queue     │      │   Exchange   │    │
│  │   (Direct/   │─────▶│              │      │   (Fanout)   │    │
│  │   Fanout/    │      │  Messages    │      │              │    │
│  │   Topic)     │      │   [FIFO]     │      └──────────────┘    │
│  └──────────────┘      └──────────────┘                           │
│                                                                     │
│  Management UI: http://localhost:15672                             │
│  AMQP Port: 5672                                                   │
└─────────────────────────────────────────────────────────────────────┘
       │                      │
       │ 2. Store            │ 3. Persist (optional)
       ▼                      ▼
   [Memory]              [Disk Storage]
```

---

## 📊 Message Flow Diagrams

### 1. Basic Message Flow (Manual ACK)

```
Step 1: Producer sends message
┌──────────┐
│ Producer │──┐
└──────────┘  │
              │ {"message": "Hello"}
              ▼
         ┌─────────┐
         │  Queue  │
         │ [Msg 1] │
         └─────────┘

Step 2: Consumer receives (but message stays in queue)
         ┌─────────┐
         │  Queue  │
         │ [Msg 1] │ ────▶ (Delivered but not removed)
         └─────────┘                │
                                    ▼
                              ┌──────────┐
                              │ Consumer │
                              │Processing│
                              └──────────┘

Step 3: Consumer processes
                              ┌──────────┐
                              │ Consumer │
                              │ Working  │ ⚙️
                              └──────────┘

Step 4: Consumer sends ACK
         ┌─────────┐          ┌──────────┐
         │  Queue  │  ◀────── │ Consumer │
         │ [Msg 1] │   ACK!   │   Done   │
         └─────────┘          └──────────┘

Step 5: Message removed from queue
         ┌─────────┐
         │  Queue  │
         │  Empty  │ ✅
         └─────────┘
```

### 2. Auto-ACK Flow (Risky!)

```
Step 1 & 2: Message delivered AND removed immediately
┌──────────┐     ┌─────────┐     ┌──────────┐
│ Producer │────▶│  Queue  │────▶│ Consumer │
└──────────┘     │ [Empty] │     │Received! │
                 └─────────┘     └──────────┘
                      ▲
                      │ Immediately removed! ⚠️
                      │
Step 3: Consumer processes
                              ┌──────────┐
                              │ Consumer │
                              │Processing│ ⚙️
                              └──────────┘

⚠️  IF CRASH HERE: Message is LOST!
```

### 3. NACK & Requeue Flow

```
Step 1-2: Normal delivery
         ┌─────────┐          ┌──────────┐
         │  Queue  │─────────▶│ Consumer │
         │ [Msg 1] │          └──────────┘
         └─────────┘

Step 3: Processing fails
                              ┌──────────┐
                              │ Consumer │
                              │   ❌      │
                              └──────────┘

Step 4: NACK with requeue
         ┌─────────┐          ┌──────────┐
         │  Queue  │  ◀────── │ Consumer │
         │ [Msg 1] │   NACK   │          │
         │ (back)  │ requeue  └──────────┘
         └─────────┘

Step 5: Message redelivered (to same or different consumer)
         ┌─────────┐          ┌──────────┐
         │  Queue  │─────────▶│ Consumer │
         │ [Msg 1] │  Retry!  │    2     │
         └─────────┘          └──────────┘
```

### 4. Dead Letter Queue Flow

```
Attempt 1-3: Failed processing with requeue
         ┌─────────┐          ┌──────────┐
         │  Queue  │◀────────▶│ Consumer │
         │ [Msg 1] │  NACK    │   ❌      │
         └─────────┘  x3       └──────────┘

After Max Retries: Send to DLQ
         ┌─────────┐
         │  Queue  │
         │  Empty  │
         └─────────┘
              │
              │ Move to DLQ
              ▼
         ┌─────────┐
         │   DLQ   │
         │ [Msg 1] │ 💀
         │ (Failed)│
         └─────────┘
```

---

## 🎯 Pattern Architectures

### Pattern 1: Work Queue (Load Balancing)

```
                          Round-Robin Distribution
┌──────────┐                                        ┌──────────┐
│          │              ┌─────────────┐          │ Consumer │
│ Producer │─────────────▶│    Queue    │─────────▶│    1     │
│          │              │             │          └──────────┘
└──────────┘              │ [Msg1, Msg2 │
                          │  Msg3, Msg4]│          ┌──────────┐
                          │             │─────────▶│ Consumer │
                          │             │          │    2     │
                          │             │          └──────────┘
                          │             │
                          │             │          ┌──────────┐
                          │             │─────────▶│ Consumer │
                          │             │          │    3     │
                          └─────────────┘          └──────────┘

Features:
• Each message to ONE consumer
• Automatic load balancing
• Horizontal scaling
• Fair dispatch with prefetch(1)
```

### Pattern 2: Publish-Subscribe (Fanout)

```
                             Broadcast to ALL
┌──────────┐              ┌────────────┐
│          │              │   Fanout   │          ┌─────────┐
│Publisher │─────────────▶│  Exchange  │─────────▶│ Queue 1 │──▶ Sub 1
│          │              │            │          └─────────┘
└──────────┘              │            │
                          │            │          ┌─────────┐
                          │            │─────────▶│ Queue 2 │──▶ Sub 2
                          │            │          └─────────┘
                          │            │
                          │            │          ┌─────────┐
                          │            │─────────▶│ Queue 3 │──▶ Sub 3
                          └────────────┘          └─────────┘

Features:
• Same message to ALL subscribers
• Each subscriber has own queue
• Broadcasting
• Event notification
```

### Pattern 3: Routing (Direct Exchange)

```
                         Route by Exact Key Match
┌──────────┐              ┌────────────┐
│          │─key="error"─▶│   Direct   │          ┌─────────┐
│Publisher │              │  Exchange  │─"error"─▶│ Queue 1 │──▶ Error Handler
│          │─key="info"──▶│            │          └─────────┘
└──────────┘              │            │
                          │            │          ┌─────────┐
                          │            │─"info"──▶│ Queue 2 │──▶ Logger
                          │            │          └─────────┘
                          │            │
                          │            │          ┌─────────┐
                          │            │─"warn"──▶│ Queue 3 │──▶ Alert Service
                          └────────────┘          └─────────┘

Features:
• Route by routing key
• Exact match
• Selective consumption
• Multiple bindings per queue
```

### Pattern 4: Topics (Pattern Matching)

```
                      Route by Pattern Matching
┌──────────┐              ┌────────────┐
│          │─"user.login"─▶│   Topic    │
│Publisher │              │  Exchange  │          ┌─────────┐
│          │─"user.signup"│            │─"user.*"─▶│ Queue 1 │──▶ User Service
└──────────┘              │            │          └─────────┘
             "order.new"─▶│            │
                          │            │          ┌─────────┐
                          │            │─"*.login"─▶│Queue 2 │──▶ Auth Service
                          │            │          └─────────┘
                          │            │
                          │            │          ┌─────────┐
                          │            │───"#"───▶│ Queue 3 │──▶ Analytics
                          └────────────┘          └─────────┘

Features:
• Pattern-based routing
• Wildcards: * (one word), # (zero or more words)
• Complex routing logic
• Flexible subscriptions
```

---

## 🔄 Acknowledgement State Diagram

```
                    ┌─────────────────────┐
                    │   Message Sent      │
                    │    to Consumer      │
                    └──────────┬──────────┘
                               │
                    ┌──────────▼──────────┐
                    │  Is Auto-ACK?       │
                    └──────────┬──────────┘
                               │
                ┌──────────────┴──────────────┐
                │                             │
           Yes  │                             │  No
                ▼                             ▼
    ┌────────────────────┐       ┌────────────────────┐
    │ Immediately        │       │ Mark as            │
    │ Remove from Queue  │       │ "Unacknowledged"   │
    └────────────────────┘       └──────────┬─────────┘
                │                            │
                ▼                            ▼
    ┌────────────────────┐       ┌────────────────────┐
    │ Consumer           │       │ Consumer           │
    │ Processes          │       │ Processes          │
    └────────────────────┘       └──────────┬─────────┘
                │                            │
                ▼                 ┌──────────┴─────────┐
    ┌────────────────────┐        │                    │
    │ ❌ If Crash:        │        │                    │
    │ Message LOST!      │     Success              Failure
    └────────────────────┘        │                    │
                                  ▼                    ▼
                      ┌────────────────┐   ┌────────────────────┐
                      │  Send ACK ✅    │   │  NACK/Reject?      │
                      │                │   └──────────┬─────────┘
                      │ Remove from    │              │
                      │ Queue          │   ┌──────────┴─────────┐
                      └────────────────┘   │                    │
                                        Requeue            Don't Requeue
                                           │                    │
                                           ▼                    ▼
                              ┌────────────────────┐ ┌────────────────┐
                              │ Back to Queue      │ │ Send to DLQ    │
                              │ for Retry          │ │ (Dead Letter)  │
                              └────────────────────┘ └────────────────┘
```

---

## 🛡️ Reliability Levels

```
┌─────────────────────────────────────────────────────────────────┐
│                    Reliability Spectrum                         │
└─────────────────────────────────────────────────────────────────┘

Lowest ──────────────────────────────────────────────────▶ Highest

┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│ Auto-ACK │  │Manual-ACK│  │Manual-ACK│  │  + DLQ   │  │  + Txn   │
│Transient │  │Transient │  │Persistent│  │  + TTL   │  │+ Confirm │
│   ❌❌❌   │  │   ⚠️⚠️⚠️   │  │   🛡️🛡️🛡️   │  │  🛡️🛡️🛡️   │  │  🛡️🛡️🛡️   │
└──────────┘  └──────────┘  └──────────┘  └──────────┘  └──────────┘
   Fastest       Fast         Medium         Slower        Slowest
```

---

## 📈 Scaling Strategies

### Vertical Scaling (Single Consumer)

```
Before:                    After:
┌──────────┐              ┌──────────┐
│ Consumer │              │ Consumer │
│ 1 Core   │      ──▶     │ 4 Cores  │
│ 2GB RAM  │              │ 8GB RAM  │
└──────────┘              └──────────┘
```

### Horizontal Scaling (Multiple Consumers)

```
Before:                    After:
┌──────────┐              ┌──────────┐
│ Consumer │              │Consumer 1│
│    1     │      ──▶     ├──────────┤
└──────────┘              │Consumer 2│
                          ├──────────┤
    Queue                 │Consumer 3│
  [100 msgs]              ├──────────┤
                          │Consumer 4│
                          └──────────┘
                             Queue
                           [10 msgs]
  Processing              10x faster!
```

---

## 🎭 Failure Scenarios

### Scenario 1: Consumer Crash (Auto-ACK)

```
Time 0: Message delivered
  Queue: []
  Consumer: [Msg1] ✅ ACK'd immediately

Time 1: Consumer crashes
  Consumer: 💥 CRASH
  Message: LOST FOREVER ❌
```

### Scenario 2: Consumer Crash (Manual-ACK)

```
Time 0: Message delivered
  Queue: [Msg1] (marked unacked)
  Consumer: [Msg1] (processing)

Time 1: Consumer crashes
  Consumer: 💥 CRASH
  Queue: [Msg1] (still there!)

Time 2: RabbitMQ redelivers
  Queue: [Msg1] ──▶ Consumer2 ✅
  Message: RECOVERED!
```

### Scenario 3: RabbitMQ Crash (Transient)

```
Time 0: Messages in queue
  Queue (Memory): [Msg1, Msg2, Msg3]

Time 1: RabbitMQ crashes
  RabbitMQ: 💥 CRASH

Time 2: RabbitMQ restarts
  Queue: [] EMPTY
  Messages: LOST ❌
```

### Scenario 4: RabbitMQ Crash (Persistent)

```
Time 0: Messages in queue
  Queue (Disk): [Msg1, Msg2, Msg3]

Time 1: RabbitMQ crashes
  RabbitMQ: 💥 CRASH

Time 2: RabbitMQ restarts
  Queue: [Msg1, Msg2, Msg3]
  Messages: RECOVERED ✅
```

---

## 🔍 Monitoring Dashboard View

```
┌─────────────────────────────────────────────────────────────────┐
│               RabbitMQ Management UI (localhost:15672)          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Queues                                                         │
│  ┌───────────────┬─────────┬──────────┬──────────┬─────────┐  │
│  │ Name          │ Ready   │ Unacked  │ Total    │ Consume │  │
│  ├───────────────┼─────────┼──────────┼──────────┼─────────┤  │
│  │ task_queue    │   127   │    3     │   130    │   5     │  │
│  │ persistent_   │    45   │    1     │    46    │   2     │  │
│  │ task_queue_dlq│    12   │    0     │    12    │   0     │  │
│  └───────────────┴─────────┴──────────┴──────────┴─────────┘  │
│                                                                 │
│  Message Rates                                                  │
│  Incoming: 150 msg/s  │  Outgoing: 148 msg/s                   │
│                                                                 │
│  Connections: 7       │  Channels: 15                          │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🎯 Decision Tree: Which Pattern to Use?

```
Start: Need to send messages?
          │
          ▼
    [One receiver or many?]
          │
    ┌─────┴─────┐
    │           │
   One         Many
    │           │
    │           ▼
    │     [Same message to all?]
    │           │
    │     ┌─────┴─────┐
    │    Yes          No
    │     │            │
    │     │            ▼
    │     │      [Routing logic?]
    │     │            │
    │     │      ┌─────┴─────┐
    │     │   Simple      Complex
    │     │     │            │
    ▼     ▼     ▼            ▼
[Work  [Pub-  [Direct   [Topic
Queue]  Sub]  Exchange] Exchange]
```

---

**This visual guide complements the main README.md!** 🎨

