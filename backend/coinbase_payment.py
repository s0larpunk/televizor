"""
Coinbase Commerce Payment Integration Module

Handles payment processing using Coinbase Commerce.
"""

import logging
import time
import requests
import hmac
import hashlib
import json
from typing import Dict, Any, Optional

import config
import admin_notifier

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Coinbase Commerce occasionally returns 5xx (the API has been flaky since
# Coinbase started winding down Commerce in 2024). Retry transient errors
# a few times with exponential backoff before giving up and notifying.
_RETRY_STATUSES = {500, 502, 503, 504}
_MAX_ATTEMPTS = 3
_BASE_BACKOFF_SECONDS = 1.0
_REQUEST_TIMEOUT = 10.0

class CoinbasePaymentService:
    """Service for handling Coinbase Commerce payments"""
    
    API_URL = "https://api.commerce.coinbase.com"
    
    def __init__(self):
        self.api_key = getattr(config, 'COINBASE_API_KEY', None)
        self.webhook_secret = getattr(config, 'COINBASE_WEBHOOK_SECRET', None)
        
        if not self.api_key:
            logger.warning("Coinbase API key not configured")
            
    def create_charge(
        self,
        name: str,
        description: str,
        pricing_type: str = "fixed_price",
        local_price: Dict[str, str] = None,
        metadata: Dict[str, str] = None,
        redirect_url: str = None,
        cancel_url: str = None
    ) -> Dict[str, Any]:
        """
        Create a Coinbase Commerce charge
        
        Args:
            name: Product name
            description: Product description
            pricing_type: Pricing type (fixed_price or no_price)
            local_price: Dict with 'amount' and 'currency' (e.g. {'amount': '10.00', 'currency': 'USD'})
            metadata: Custom metadata
            redirect_url: URL to redirect after success
            cancel_url: URL to redirect after cancel
            
        Returns:
            dict: Charge data including hosted_url
        """
        if not self.api_key:
            raise Exception("Coinbase API key not configured")
            
        headers = {
            "Content-Type": "application/json",
            "X-CC-Api-Key": self.api_key,
            "X-CC-Version": "2018-03-22"
        }
        
        payload = {
            "name": name,
            "description": description,
            "pricing_type": pricing_type,
            "metadata": metadata or {},
        }
        
        if local_price:
            payload["local_price"] = local_price
            
        if redirect_url:
            payload["redirect_url"] = redirect_url
            
        if cancel_url:
            payload["cancel_url"] = cancel_url
            
        last_exc: Optional[Exception] = None
        last_status: Optional[int] = None
        last_body: Optional[str] = None

        # Retry on 5xx + connection errors. Coinbase Commerce has been
        # unreliable since their wind-down announcement; transient blips
        # often resolve within seconds. We do NOT retry on 4xx — those
        # indicate a config or input issue that won't fix itself.
        for attempt in range(1, _MAX_ATTEMPTS + 1):
            try:
                response = requests.post(
                    f"{self.API_URL}/charges",
                    headers=headers,
                    json=payload,
                    timeout=_REQUEST_TIMEOUT,
                )
                if response.status_code in _RETRY_STATUSES and attempt < _MAX_ATTEMPTS:
                    last_status = response.status_code
                    last_body = response.text[:500]
                    backoff = _BASE_BACKOFF_SECONDS * (2 ** (attempt - 1))
                    logger.warning(
                        "Coinbase %s on attempt %s/%s; retrying in %.1fs",
                        response.status_code, attempt, _MAX_ATTEMPTS, backoff,
                    )
                    time.sleep(backoff)
                    continue
                response.raise_for_status()
                data = response.json()
                return data.get("data", {})

            except requests.exceptions.RequestException as e:
                last_exc = e
                last_status = getattr(getattr(e, "response", None), "status_code", None)
                last_body = getattr(getattr(e, "response", None), "text", "")[:500]
                # Connection errors get retried too; HTTP 4xx errors raised
                # by raise_for_status above will land here with status set —
                # if it's a 4xx, don't retry, fail fast.
                if last_status and 400 <= last_status < 500:
                    break
                if attempt < _MAX_ATTEMPTS:
                    backoff = _BASE_BACKOFF_SECONDS * (2 ** (attempt - 1))
                    logger.warning(
                        "Coinbase request failed on attempt %s/%s (%s); retrying in %.1fs",
                        attempt, _MAX_ATTEMPTS, e, backoff,
                    )
                    time.sleep(backoff)
                    continue

        # All attempts failed. Log + page admin chat (deduped).
        summary = (
            f"{last_status} from commerce.coinbase.com"
            if last_status else f"network: {type(last_exc).__name__ if last_exc else 'unknown'}"
        )
        detail_lines = [
            f"endpoint: POST {self.API_URL}/charges",
            f"attempts: {_MAX_ATTEMPTS}",
        ]
        if last_status:
            detail_lines.append(f"status: {last_status}")
        if last_body:
            detail_lines.append(f"body: {last_body}")
        if last_exc:
            detail_lines.append(f"exception: {last_exc}")
        admin_notifier.notify_error(
            category="coinbase",
            summary=summary,
            detail="\n".join(detail_lines),
            user_phone=(metadata or {}).get("user_phone"),
        )
        logger.error(
            "Coinbase create_charge failed after %s attempts: status=%s exc=%s",
            _MAX_ATTEMPTS, last_status, last_exc,
        )
        raise Exception(f"Coinbase API error: {summary}")

    def verify_webhook_signature(self, payload: bytes, signature: str) -> bool:
        """
        Verify webhook signature
        
        Args:
            payload: Raw request body
            signature: X-CC-Webhook-Signature header value
            
        Returns:
            bool: True if valid
        """
        if not self.webhook_secret:
            logger.warning("Coinbase webhook secret not configured, skipping verification")
            return True
            
        try:
            mac = hmac.new(
                self.webhook_secret.encode('utf-8'),
                payload,
                hashlib.sha256
            )
            expected_signature = mac.hexdigest()
            return hmac.compare_digest(expected_signature, signature)
        except Exception as e:
            logger.error(f"Error verifying signature: {e}")
            return False

# Global instance
coinbase_service = CoinbasePaymentService()
