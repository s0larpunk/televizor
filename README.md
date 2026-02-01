# Telegram Feed Aggregator

A modern web application that allows you to aggregate messages from multiple Telegram channels into custom feed channels. View your aggregated feeds directly in the Telegram app while managing your feed configurations through a beautiful web interface.

✨ **Vibecoded using [Antigravity](https://antigravity.dev)** ✨

This project represents one of the first open-source applications built predominantly using **vibecoding** techniques. We welcome any feedback, comments, or contributions to help refine this new development workflow and improve the application!

## Features

- 🔐 **Secure Authentication**: Login with your Telegram account (phone number + OTP, 2FA supported)
- 📱 **Phone-Compatible UI**: Responsive design that works perfectly on mobile devices
- 📡 **Real-time Forwarding**: Messages are automatically forwarded from source channels to your feed channel
- 🎯 **Multiple Feeds**: Create and manage multiple feed configurations
- ⚡ **No Media Storage**: Messages are forwarded directly within Telegram - no server storage required
- 🎨 **Modern UI**: Beautiful dark theme with smooth animations

## Architecture

### Backend (Python + FastAPI + Telethon)
- RESTful API for authentication, channel management, and feed configuration
- Background worker that listens to source channels and forwards messages
- Session-based authentication with secure cookie storage
- JSON file-based persistence for feed configurations

### Frontend (Next.js + React + TypeScript)
- Server-side rendering for optimal performance
- Responsive design with mobile-first approach
- Real-time feed management interface
- Multi-step feed creation wizard

## Prerequisites

- **Python 3.8+**
- **Node.js 18+**
- **Telegram API Credentials** (get from https://my.telegram.org)

## Setup Instructions

### 1. Get Telegram API Credentials

1. Go to https://my.telegram.org
2. Log in with your phone number
3. Click on "API development tools"
4. Create a new application
5. Note down your `api_id` and `api_hash`

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install fastapi uvicorn telethon python-dotenv

# Create .env file
cp .env.example .env

# Edit .env and add your Telegram credentials
# TELEGRAM_API_ID=your_api_id
# TELEGRAM_API_HASH=your_api_hash
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# The frontend is already configured to proxy API requests to the backend
```

### 4. Running the Application

**Terminal 1 - Backend:**
```bash
cd backend
source venv/bin/activate
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000

## Usage

### 1. Login
1. Open http://localhost:3000
2. Enter your phone number (with country code, e.g., +1234567890)
3. Enter the verification code sent to your Telegram app
4. If you have 2FA enabled, enter your password

### 2. Create a Feed
1. Click "Create New Feed"
2. **Step 1**: Select source channels (the channels you want to aggregate)
3. **Step 2**: Choose or create a destination channel (where messages will be forwarded)
4. **Step 3**: Name your feed
5. Click "Create Feed"

### 3. Manage Feeds
- **Start/Pause**: Toggle feed activity
- **Delete**: Remove a feed configuration
- **View**: See source and destination channels for each feed

### 4. View Your Feed
Open the Telegram app and navigate to your destination channel to see the aggregated messages!

## Project Structure

```
telegram_feed/
├── backend/
│   ├── main.py              # FastAPI application with all endpoints
│   ├── telegram_client.py   # Telethon client manager
│   ├── feed_manager.py      # Feed configuration persistence
│   ├── feed_worker.py       # Background message forwarding worker
│   ├── models.py            # Pydantic models
│   ├── config.py            # Configuration loader
│   ├── .env.example         # Environment variables template
│   └── sessions/            # Telegram session files (auto-created)
│
└── frontend/
    ├── app/
    │   ├── page.tsx         # Login page
    │   ├── dashboard/
    │   │   └── page.tsx     # Dashboard with feed management
    │   ├── layout.tsx       # Root layout
    │   └── globals.css      # Global styles
    ├── lib/
    │   └── api.ts           # API client
    └── next.config.ts       # Next.js configuration
```

## API Endpoints

### Authentication
- `POST /api/auth/send-code` - Send verification code
- `POST /api/auth/verify-code` - Verify code and login
- `POST /api/auth/verify-password` - Verify 2FA password
- `GET /api/auth/status` - Check authentication status
- `POST /api/auth/logout` - Logout

### Channels
- `GET /api/channels/list` - List user's channels
- `POST /api/channels/create` - Create new channel

### Feeds
- `GET /api/feeds/list` - List all feeds
- `POST /api/feeds/create` - Create new feed
- `PUT /api/feeds/{feed_id}` - Update feed
- `DELETE /api/feeds/{feed_id}` - Delete feed
- `POST /api/feeds/{feed_id}/toggle` - Start/stop feed

## Security Notes

- Session files are stored locally in `backend/sessions/`
- Cookies are HTTP-only and use SameSite protection
- Never commit `.env` or session files to version control
- In production, use Redis for session storage instead of in-memory storage

## Troubleshooting

### "Not authenticated" errors
- Make sure you've completed the login flow
- Check that cookies are enabled in your browser
- Try logging out and logging in again

### Messages not forwarding
- Verify the feed is marked as "Active"
- Check that you have permission to read from source channels
- Ensure you're an admin of the destination channel
- Check backend logs for errors

### Backend won't start
- Verify Python dependencies are installed
- Check that `.env` file has valid Telegram credentials
- Ensure port 8000 is not in use

## Future Enhancements

- [ ] Message filtering (by keyword, media type, etc.)
- [ ] Scheduled feed activation
- [ ] Feed analytics and statistics
- [ ] Export/import feed configurations
- [ ] Multi-user support with database
- [ ] Docker deployment

## License

GNU General Public License v3.0

## Privacy & Security

We take privacy seriously. This project is designed with data minimization in mind:

- **No Message Storage**: Messages are not stored on our servers. The application acts as a real-time relay, forwarding messages directly from source to destination via the Telegram API.
- **Log Redaction**: Sensitive information (such as phone numbers) is redacted in application logs to prevent accidental exposure.
- **Direct Forwarding**: Authenticated sessions are used strictly for the purpose of forwarding messages based on your configured feeds.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
