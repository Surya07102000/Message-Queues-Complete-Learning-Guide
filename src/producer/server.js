require('dotenv').config();
const express = require('express');
const { connect, close } = require('../config/rabbitmq');

const app = express();
app.use(express.json());

const PORT = process.env.PRODUCER_PORT || 3000;
const QUEUE_NAME = process.env.QUEUE_NAME || 'task_queue';
const PERSISTENT_QUEUE = process.env.PERSISTENT_QUEUE || 'persistent_task_queue';

let channel = null;

/**
 * Initialize RabbitMQ Connection
 */
async function initializeRabbitMQ() {
    try {
        const { channel: ch } = await connect();
        channel = ch;

        // Declare queues
        // Non-durable queue (messages lost if RabbitMQ restarts)
        await channel.assertQueue(QUEUE_NAME, { durable: false });

        // Durable queue (messages persisted to disk)
        await channel.assertQueue(PERSISTENT_QUEUE, { durable: true });

        console.log(`✅ Queues declared: ${QUEUE_NAME}, ${PERSISTENT_QUEUE}`);
    } catch (error) {
        console.error('Failed to initialize RabbitMQ:', error.message);
        process.exit(1);
    }
}

/**
 * POST /send - Send a regular message
 * Body: { message: string, priority: number (optional) }
 */
app.post('/send', async (req, res) => {
    try {
        const { message, priority = 0 } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        const messageData = {
            content: message,
            timestamp: new Date().toISOString(),
            priority,
            id: Date.now()
        };

        // Send to non-durable queue
        channel.sendToQueue(
            QUEUE_NAME,
            Buffer.from(JSON.stringify(messageData)),
            {
                // Message options
                contentType: 'application/json',
                priority: priority
            }
        );

        console.log(`📤 Sent message to ${QUEUE_NAME}:`, messageData);

        res.status(200).json({
            success: true,
            message: 'Message sent successfully',
            data: messageData,
            queue: QUEUE_NAME
        });
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ error: 'Failed to send message' });
    }
});

/**
 * POST /send-persistent - Send a persistent message
 * Body: { message: string }
 */
app.post('/send-persistent', async (req, res) => {
    try {
        const { message } = req.body;

        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        const messageData = {
            content: message,
            timestamp: new Date().toISOString(),
            id: Date.now(),
            persistent: true
        };

        // Send persistent message
        channel.sendToQueue(
            PERSISTENT_QUEUE,
            Buffer.from(JSON.stringify(messageData)),
            {
                persistent: true, // Mark message as persistent
                contentType: 'application/json'
            }
        );

        console.log(`📤 Sent persistent message to ${PERSISTENT_QUEUE}:`, messageData);

        res.status(200).json({
            success: true,
            message: 'Persistent message sent successfully',
            data: messageData,
            queue: PERSISTENT_QUEUE
        });
    } catch (error) {
        console.error('Error sending persistent message:', error);
        res.status(500).json({ error: 'Failed to send persistent message' });
    }
});

/**
 * POST /send-batch - Send multiple messages at once
 * Body: { messages: string[], count: number (optional) }
 */
app.post('/send-batch', async (req, res) => {
    try {
        const { messages, count = 10 } = req.body;
        const sentMessages = [];

        if (messages && Array.isArray(messages)) {
            // Send custom messages
            messages.forEach((msg, index) => {
                const messageData = {
                    content: msg,
                    timestamp: new Date().toISOString(),
                    id: Date.now() + index,
                    batchIndex: index
                };

                channel.sendToQueue(
                    QUEUE_NAME,
                    Buffer.from(JSON.stringify(messageData)),
                    { contentType: 'application/json' }
                );

                sentMessages.push(messageData);
            });
        } else {
            // Send default batch
            for (let i = 0; i < count; i++) {
                const messageData = {
                    content: `Batch message ${i + 1}`,
                    timestamp: new Date().toISOString(),
                    id: Date.now() + i,
                    batchIndex: i
                };

                channel.sendToQueue(
                    QUEUE_NAME,
                    Buffer.from(JSON.stringify(messageData)),
                    { contentType: 'application/json' }
                );

                sentMessages.push(messageData);
            }
        }

        console.log(`📤 Sent ${sentMessages.length} messages in batch`);

        res.status(200).json({
            success: true,
            message: `Sent ${sentMessages.length} messages successfully`,
            count: sentMessages.length,
            queue: QUEUE_NAME
        });
    } catch (error) {
        console.error('Error sending batch messages:', error);
        res.status(500).json({ error: 'Failed to send batch messages' });
    }
});

/**
 * GET /health - Health check endpoint
 */
app.get('/health', (req, res) => {
    const isHealthy = channel !== null;
    res.status(isHealthy ? 200 : 503).json({
        status: isHealthy ? 'healthy' : 'unhealthy',
        rabbitMQ: isHealthy ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
    });
});

/**
 * GET / - Welcome endpoint
 */
app.get('/', (req, res) => {
    res.json({
        message: 'Message Queue Producer API',
        endpoints: {
            'POST /send': 'Send a regular message',
            'POST /send-persistent': 'Send a persistent message',
            'POST /send-batch': 'Send multiple messages',
            'GET /health': 'Health check'
        },
        queues: {
            regular: QUEUE_NAME,
            persistent: PERSISTENT_QUEUE
        }
    });
});

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n🛑 Shutting down producer...');
    await close();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('\n🛑 Shutting down producer...');
    await close();
    process.exit(0);
});

// Start server
async function start() {
    await initializeRabbitMQ();
    
    app.listen(PORT, () => {
        console.log(`\n🚀 Producer server running on http://localhost:${PORT}`);
        console.log(`📊 RabbitMQ Management UI: http://localhost:15672`);
        console.log(`   Username: admin, Password: admin123\n`);
    });
}

start().catch(console.error);

