"""A saved Telegram session must not log the web caller in by phone number alone."""
import asyncio
import re
import unittest

from telegram_client import TelegramManager


class AuthorizedClient:
    def __init__(self):
        self.messages = []
        self.code_requests = 0

    def is_connected(self):
        return True

    async def connect(self):
        return None

    async def is_user_authorized(self):
        return True

    async def send_code_request(self, phone):
        self.code_requests += 1
        raise AssertionError("stored session must not skip straight to a web login")

    async def send_message(self, entity, text):
        self.messages.append((entity, text))


class FreshClient:
    def __init__(self):
        self.code_requests = 0

    def is_connected(self):
        return True

    async def connect(self):
        return None

    async def is_user_authorized(self):
        return False

    async def send_code_request(self, phone):
        self.code_requests += 1

        class Sent:
            phone_code_hash = "tg-hash"
            type = type("SentCodeTypeApp", (), {})()
            next_type = None
            timeout = None

        return Sent()


class ExistingSessionLoginTest(unittest.TestCase):
    def test_saved_session_asks_for_a_code_instead_of_issuing_a_web_login(self):
        async def run():
            fake = AuthorizedClient()
            manager = TelegramManager("user-1")
            manager.client = fake
            result = await manager.send_code("+15550001111")
            self.assertFalse(result["is_authenticated"])
            self.assertNotEqual(result["phone_code_hash"], "ALREADY_AUTHENTICATED")
            self.assertEqual(fake.code_requests, 0)
            self.assertEqual(fake.messages[0][0], "me")
            code = re.search(r"(\d{6})", fake.messages[0][1]).group(1)
            self.assertNotIn(code, str(result))

            with self.assertRaises(Exception):
                await manager.verify_code("+15550001111", "000000", result["phone_code_hash"])
            self.assertTrue(
                await manager.verify_code("+15550001111", code, result["phone_code_hash"])
            )
            with self.assertRaises(Exception):
                await manager.verify_code("+15550001111", code, result["phone_code_hash"])

        asyncio.run(run())

    def test_new_telegram_user_still_uses_the_normal_code_request(self):
        async def run():
            fake = FreshClient()
            manager = TelegramManager("user-2")
            manager.client = fake
            result = await manager.send_code("+15550002222")
            self.assertFalse(result["is_authenticated"])
            self.assertEqual(result["phone_code_hash"], "tg-hash")
            self.assertEqual(fake.code_requests, 1)

        asyncio.run(run())


if __name__ == "__main__":
    unittest.main()
