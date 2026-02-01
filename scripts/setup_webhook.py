#!/usr/bin/env python3
"""
Script to set up Telegram Webhook for localhost testing.
Usage: python3 setup_webhook.py <ngrok_url>
Example: python3 setup_webhook.py https://abc-123.ngrok-free.app
"""

import sys
import os
import requests
from pathlib import Path

# Add backend directory to path to import config
backend_dir = Path(__file__).parent.parent / "backend"
sys.path.append(str(backend_dir))

from dotenv import load_dotenv
load_dotenv(backend_dir / ".env")

def setup_webhook(ngrok_url):
    bot_token = os.getenv("TELEGRAM_BOT_TOKEN")
    webhook_secret = os.getenv("TELEGRAM_WEBHOOK_SECRET")
    
    if not bot_token:
        print("Error: TELEGRAM_BOT_TOKEN not found in .env")
        return
        
    if not webhook_secret:
        print("Error: TELEGRAM_WEBHOOK_SECRET not found in .env")
        return
        
    # Ensure URL has no trailing slash
    ngrok_url = ngrok_url.rstrip("/")
    webhook_url = f"{ngrok_url}/api/payment/webhook"
    
    print(f"Setting webhook to: {webhook_url}")
    print(f"Using secret token: {webhook_secret[:5]}...{webhook_secret[-5:]}")
    
    api_url = f"https://api.telegram.org/bot{bot_token}/setWebhook"
    
    data = {
        "url": webhook_url,
        "secret_token": webhook_secret,
        "allowed_updates": ["pre_checkout_query", "message"]
    }
    
    try:
        response = requests.post(api_url, json=data)
        result = response.json()
        
        if result.get("ok"):
            print("\n✅ Webhook set successfully!")
            print(f"Response: {result}")
            print("\nNext steps:")
            print("1. Ensure your backend is running: uvicorn main:app --reload")
            print("2. Ensure ngrok is pointing to port 8000: ngrok http 8000")
            print("3. Test payment in your bot")
        else:
            print("\n❌ Failed to set webhook")
            print(f"Error: {result}")
            
    except Exception as e:
        print(f"\n❌ Error connecting to Telegram API: {e}")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        print("Usage: python3 setup_webhook.py <ngrok_url>")
        print("Example: python3 setup_webhook.py https://abc-123.ngrok-free.app")
        sys.exit(1)
        
    ngrok_url = sys.argv[1]
    if not ngrok_url.startswith("https://"):
        print("Error: URL must start with https://")
        sys.exit(1)
        
    setup_webhook(ngrok_url)
