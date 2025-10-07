# Windows Setup Guide

Special instructions for Windows users 🪟

---

## ✅ Prerequisites

### 1. Install Node.js

Download and install from: https://nodejs.org/

Verify installation:
```powershell
node --version
npm --version
```

### 2. Install Docker Desktop for Windows

Download from: https://www.docker.com/products/docker-desktop/

**Important**:
- Enable WSL 2 backend
- Ensure virtualization is enabled in BIOS
- Docker Desktop must be running

Verify installation:
```powershell
docker --version
docker-compose --version
```

---

## 🚀 Quick Start (Windows)

### Step 1: Open PowerShell or Command Prompt

```powershell
# Navigate to project directory
cd "C:\Users\surya\OneDrive\Desktop\Lawsikho POC Self Projects\RabbitMQ\MessageQueues"
```

### Step 2: Start RabbitMQ

```powershell
docker-compose up -d
```

Wait 10-15 seconds for RabbitMQ to start completely.

### Step 3: Install Dependencies

```powershell
npm install
```

### Step 4: Start Producer

Open a new PowerShell window:
```powershell
cd "C:\Users\surya\OneDrive\Desktop\Lawsikho POC Self Projects\RabbitMQ\MessageQueues"
npm run producer
```

### Step 5: Start Consumer

Open another PowerShell window:
```powershell
cd "C:\Users\surya\OneDrive\Desktop\Lawsikho POC Self Projects\RabbitMQ\MessageQueues"
npm run consumer-manual
```

### Step 6: Send Test Messages

Open another PowerShell window and use one of these methods:

#### Method A: Using the test script
```powershell
npm run test-messages
```

#### Method B: Using PowerShell's Invoke-RestMethod
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/send" -Method POST -ContentType "application/json" -Body '{"message": "Hello from Windows!"}'
```

#### Method C: Using curl (if installed)
```powershell
curl -X POST http://localhost:3000/send -H "Content-Type: application/json" -d "{\"message\": \"Hello World\"}"
```

---

## 🖥️ Windows-Specific Commands

### Managing Docker Containers

```powershell
# List running containers
docker ps

# Stop RabbitMQ
docker-compose down

# Restart RabbitMQ
docker-compose restart

# View logs
docker logs rabbitmq_message_queue

# Remove container and volumes
docker-compose down -v
```

### Running Multiple Terminals

**Option 1: Windows Terminal** (Recommended)
- Install from Microsoft Store
- Open multiple tabs easily
- Better experience than CMD

**Option 2: PowerShell**
- Open multiple PowerShell windows
- One for producer, one for consumer, one for testing

**Option 3: VS Code Terminal**
- Open VS Code in project folder
- Use split terminal feature (Ctrl + Shift + 5)

---

## 📡 Testing with PowerShell

### Send Single Message
```powershell
$body = @{
    message = "Hello from PowerShell"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/send" `
    -Method POST `
    -ContentType "application/json" `
    -Body $body
```

### Send Batch Messages
```powershell
$body = @{
    count = 10
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/send-batch" `
    -Method POST `
    -ContentType "application/json" `
    -Body $body
```

### Send Persistent Message
```powershell
$body = @{
    message = "Important persistent message"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3000/send-persistent" `
    -Method POST `
    -ContentType "application/json" `
    -Body $body
```

### Health Check
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/health"
```

---

## 🔧 Troubleshooting Windows Issues

### Issue 1: "docker-compose: command not found"

**Solution 1**: Use `docker compose` (no hyphen) instead
```powershell
docker compose up -d
docker compose down
```

**Solution 2**: Ensure Docker Desktop is running
- Open Docker Desktop application
- Wait for it to fully start

### Issue 2: "Port 3000 is already in use"

**Find what's using the port**:
```powershell
netstat -ano | findstr :3000
```

**Kill the process**:
```powershell
# Get PID from above command, then:
taskkill /PID <PID> /F
```

**Or use a different port**:
```powershell
$env:PRODUCER_PORT=3001
npm run producer
```

### Issue 3: "Cannot connect to Docker daemon"

**Solutions**:
1. Start Docker Desktop
2. Restart Docker Desktop
3. Check if virtualization is enabled:
   ```powershell
   systeminfo
   # Look for "Hyper-V Requirements"
   ```

### Issue 4: Line Ending Issues (CRLF vs LF)

If you see errors about line endings:
```powershell
# Configure git to handle line endings
git config --global core.autocrlf true
```

### Issue 5: Permission Denied

**Run PowerShell as Administrator**:
1. Right-click PowerShell
2. Select "Run as Administrator"

### Issue 6: Firewall Blocking Ports

**Allow through Windows Firewall**:
1. Open Windows Defender Firewall
2. Click "Allow an app through firewall"
3. Allow Node.js and Docker

---

## 📂 File Paths on Windows

**Use quotes for paths with spaces**:
```powershell
cd "C:\Users\surya\OneDrive\Desktop\Lawsikho POC Self Projects\RabbitMQ\MessageQueues"
```

**Or use tab completion**:
```powershell
cd C:\Users\surya\[TAB]
```

---

## 🎯 Recommended Windows Tools

### 1. **Windows Terminal**
- Better than CMD/PowerShell
- Multiple tabs
- Modern UI
- Install from Microsoft Store

### 2. **VS Code**
- Best editor for JavaScript/Node.js
- Built-in terminal
- Git integration
- Download: https://code.visualstudio.com/

### 3. **Postman** (Optional)
- GUI for testing APIs
- Better than curl for beginners
- Download: https://www.postman.com/downloads/

### 4. **Docker Desktop**
- Essential for running RabbitMQ
- Includes Docker Compose
- Download: https://www.docker.com/products/docker-desktop/

---

## 🖱️ Quick Access with VS Code

### Open Project in VS Code
```powershell
cd "C:\Users\surya\OneDrive\Desktop\Lawsikho POC Self Projects\RabbitMQ\MessageQueues"
code .
```

### Use VS Code Terminal
1. Open VS Code
2. Press `` Ctrl + ` `` to open terminal
3. Run commands directly in VS Code

### Split Terminal
1. Click split icon in terminal
2. Run producer in one, consumer in another
3. No need for multiple windows!

---

## 🚦 Step-by-Step First Run (Complete)

### 1. Open Windows Terminal or PowerShell
```powershell
# Navigate to project
cd "C:\Users\surya\OneDrive\Desktop\Lawsikho POC Self Projects\RabbitMQ\MessageQueues"
```

### 2. Start Docker Desktop
- Open Docker Desktop app
- Wait for "Docker is running" status

### 3. Start RabbitMQ
```powershell
docker-compose up -d
# Wait 10-15 seconds
```

### 4. Verify RabbitMQ is Running
```powershell
docker ps
# Should show rabbitmq_message_queue
```

### 5. Install Node Modules
```powershell
npm install
```

### 6. Open 3 Terminal Windows/Tabs

**Terminal 1 - Producer**:
```powershell
npm run producer
```

**Terminal 2 - Consumer**:
```powershell
npm run consumer-manual
```

**Terminal 3 - Test**:
```powershell
npm run test-messages
```

### 7. Open RabbitMQ UI in Browser
```
http://localhost:15672
Username: admin
Password: admin123
```

### 8. Watch the Magic!
- Terminal 1 shows messages sent
- Terminal 2 shows messages received
- RabbitMQ UI shows queue activity

---

## 💾 PowerShell Aliases (Optional)

Create a PowerShell profile for shortcuts:

```powershell
# Open PowerShell profile
notepad $PROFILE

# Add these aliases:
function Start-Producer { npm run producer }
function Start-ConsumerManual { npm run consumer-manual }
function Start-ConsumerAuto { npm run consumer-auto }
function Send-TestMessages { npm run test-messages }
function Start-RabbitMQ { docker-compose up -d }
function Stop-RabbitMQ { docker-compose down }

Set-Alias prod Start-Producer
Set-Alias cons Start-ConsumerManual
Set-Alias test Send-TestMessages
Set-Alias rmq-up Start-RabbitMQ
Set-Alias rmq-down Stop-RabbitMQ

# Save and restart PowerShell
# Now you can use: prod, cons, test, rmq-up, rmq-down
```

---

## 🎨 Pretty Output in PowerShell

### Install posh-git (Optional)
```powershell
Install-Module posh-git -Scope CurrentUser
```

### Colorize Output (Built-in)
PowerShell already colorizes output, but you can enhance:
```powershell
# In PowerShell profile
$PSStyle.OutputRendering = 'Host'
```

---

## 📋 Complete Command Reference (Windows)

### Docker Commands
```powershell
docker-compose up -d              # Start RabbitMQ
docker-compose down               # Stop RabbitMQ
docker-compose restart            # Restart RabbitMQ
docker ps                         # List containers
docker logs rabbitmq_message_queue  # View logs
docker-compose down -v            # Remove volumes
```

### NPM Commands
```powershell
npm install                       # Install dependencies
npm run producer                  # Start producer
npm run consumer-manual           # Start manual ACK consumer
npm run consumer-auto             # Start auto ACK consumer
npm run consumer-nack             # Start NACK consumer
npm run consumer-persistent       # Start persistent consumer
npm run test-messages             # Send test messages
```

### Testing Commands (PowerShell)
```powershell
# Send message
Invoke-RestMethod -Uri "http://localhost:3000/send" -Method POST -ContentType "application/json" -Body '{"message":"test"}'

# Health check
Invoke-RestMethod -Uri "http://localhost:3000/health"

# Batch send
Invoke-RestMethod -Uri "http://localhost:3000/send-batch" -Method POST -ContentType "application/json" -Body '{"count":5}'
```

---

## 🎓 Recommended Learning Setup

1. **Main Monitor**: VS Code with split terminal
   - Left: Code files
   - Bottom-left terminal: Producer
   - Bottom-right terminal: Consumer

2. **Second Monitor** (if available):
   - Left: RabbitMQ Management UI
   - Right: Documentation (README.md)

3. **Single Monitor**:
   - VS Code with split terminal
   - Browser with RabbitMQ UI in separate window
   - Alt+Tab to switch

---

## 🔥 Pro Windows Tips

### 1. Use Windows Terminal Profiles
Create custom profiles for each service:
```json
// In Windows Terminal settings
{
  "name": "RabbitMQ Producer",
  "commandline": "powershell.exe -NoExit -Command cd 'C:\\Users\\surya\\OneDrive\\Desktop\\Lawsikho POC Self Projects\\RabbitMQ\\MessageQueues'; npm run producer"
}
```

### 2. Create Batch Files
Create `start-all.bat`:
```batch
@echo off
start "RabbitMQ" cmd /k "docker-compose up -d"
timeout /t 15
start "Producer" cmd /k "npm run producer"
timeout /t 5
start "Consumer" cmd /k "npm run consumer-manual"
```

### 3. Use Environment Variables
```powershell
# Set environment variable
$env:PRODUCER_PORT = "3001"
npm run producer
```

---

## ✅ Verification Checklist

Before you start, verify:

- ✅ Docker Desktop installed and running
- ✅ Node.js installed (v14+)
- ✅ Project downloaded/cloned
- ✅ PowerShell or Windows Terminal available
- ✅ Port 3000, 5672, 15672 available

Test each:
```powershell
docker --version          # Should show version
node --version            # Should show v14 or higher
npm --version             # Should show version
```

---

## 🎉 You're Ready!

Everything is set up for Windows. Now follow the **QUICK_START.md** guide!

**Remember**: Use PowerShell commands from this guide instead of bash commands from other guides.

---

**Happy Learning on Windows!** 🪟🚀

