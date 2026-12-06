import threading
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from google.auth.exceptions import TransportError
from services.firebase_auth import BoundedCertificateTransport

URL = "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com"


class CertificateDeadlineTests(unittest.TestCase):
    def test_slow_network_is_bounded_and_concurrent_callers_share_one_fetch(self):
        release, started = threading.Event(), threading.Event()
        calls = []

        def fetch(*args, **kwargs):
            calls.append(1)
            started.set()
            release.wait(3)
            return "public certificate response"

        transport = BoundedCertificateTransport(fetch, timeout_seconds=0.05)
        try:
            with ThreadPoolExecutor(max_workers=2) as callers:
                begin = time.monotonic()
                one = callers.submit(transport, URL)
                self.assertTrue(started.wait(1))
                two = callers.submit(transport, URL)
                for result in (one, two):
                    with self.assertRaises(TransportError):
                        result.result(timeout=1)
                self.assertLess(time.monotonic() - begin, 1)
            self.assertEqual(len(calls), 1)
            release.set()
            self.assertEqual(transport.pending.result(timeout=1), "public certificate response")
            self.assertEqual(transport(URL), "public certificate response")
        finally:
            release.set()
            transport.executor.shutdown(wait=True)

    def test_transport_cannot_send_private_data_or_contact_another_endpoint(self):
        calls = []
        transport = BoundedCertificateTransport(lambda *args, **kwargs: calls.append(1))
        try:
            for url, kwargs in [("https://attacker.example", {}), (URL, {"body": "private"}), (URL, {"method": "POST"})]:
                with self.assertRaises(TransportError):
                    transport(url, **kwargs)
            self.assertEqual(calls, [])
        finally:
            transport.executor.shutdown(wait=True)
