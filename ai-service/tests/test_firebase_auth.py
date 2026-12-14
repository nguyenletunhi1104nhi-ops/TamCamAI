"""Exercise real RSA/JWT verification with a local certificate, never an AI call."""

import json
import time
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.x509.oid import NameOID
from fastapi.testclient import TestClient
from google.auth import crypt, jwt
from google.auth.exceptions import TransportError

from app import app
from services.firebase_auth import require_firebase_user


class FirebaseAuthTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "local-test")])
        now = datetime.now(timezone.utc)
        certificate = (x509.CertificateBuilder().subject_name(name).issuer_name(name)
                       .public_key(key.public_key()).serial_number(x509.random_serial_number())
                       .not_valid_before(now - timedelta(days=1)).not_valid_after(now + timedelta(days=1))
                       .sign(key, hashes.SHA256()))
        cls.certificate = certificate.public_bytes(serialization.Encoding.PEM).decode()
        cls.signer = crypt.RSASigner.from_string(key.private_bytes(
            serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption()), key_id="test-key")

    def setUp(self):
        self.client = TestClient(app)
        response = type("CertificateResponse", (), {
            "status": 200, "data": json.dumps({"test-key": self.certificate}).encode()
        })()
        self.transport = patch("services.firebase_auth.certificate_transport", return_value=lambda *a, **k: response)
        self.transport.start()
        self.project = patch.dict("os.environ", {"FIREBASE_PROJECT_ID": "tamcam---ai"})
        self.project.start()

    def tearDown(self):
        self.transport.stop()
        self.project.stop()
        self.client.close()

    def token(self, **overrides):
        now = int(time.time())
        claims = {"sub": "test-user", "iss": "https://securetoken.google.com/tamcam---ai",
                  "aud": "tamcam---ai", "iat": now, "exp": now + 3600}
        return jwt.encode(self.signer, {**claims, **overrides}).decode()

    def test_every_ai_route_has_dependency(self):
        for route in app.routes:
            if route.path in {"/", "/openapi.json", "/docs", "/docs/oauth2-redirect", "/redoc"}:
                continue
            self.assertIn(require_firebase_user, [d.call for d in route.dependant.dependencies], route.path)

    def test_missing_and_malformed_credentials_rejected_before_body_validation(self):
        for path in ["/chat", "/analyze-document", "/rewrite-task-draft", "/skills", "/health?probe=ai"]:
            method = self.client.get if path.startswith(("/skills", "/health")) else self.client.post
            for headers in [{}, {"Authorization": "Basic invalid"}, {"Authorization": "Bearer invalid"}]:
                with self.subTest(path=path, headers=headers):
                    self.assertEqual(method(path, headers=headers).status_code, 401)

    def test_expiry_audience_issuer_subject_and_signature_rejected(self):
        for overrides in [{"exp": 1}, {"aud": "another-project"}, {"iss": "https://attacker.example"},
                          {"sub": ""}, {"sub": "x" * 129}, {"iat": int(time.time()) + 600}]:
            with self.subTest(overrides=overrides):
                token = self.token(**overrides)
                self.assertEqual(self.client.get("/skills", headers={"Authorization": f"Bearer {token}"}).status_code, 401)
        token = self.token()
        head, payload, signature = token.split(".")
        signature = ("A" if signature[0] != "A" else "B") + signature[1:]
        self.assertEqual(self.client.get("/skills", headers={"Authorization": f"Bearer {head}.{payload}.{signature}"}).status_code, 401)

    def test_valid_token_and_user_binding(self):
        headers = {"Authorization": f"Bearer {self.token()}"}
        self.assertEqual(self.client.get("/skills", headers=headers).status_code, 200)
        self.assertEqual(self.client.get("/health", headers=headers).status_code, 200)
        self.assertEqual(self.client.post("/analyze-document", headers=headers, json={"text": ""}).status_code, 200)
        self.assertEqual(self.client.post("/chat", headers=headers, json={"message": "hi", "userId": "someone-else"}).status_code, 403)
        # This is an authentication unit test, independent of live routing/model calls.
        with patch("app.route_request", return_value={"route": "local", "documentContext": False, "mixedIntent": False,
                                                      "reason": "auth-unit", "policyVersion": "unit"}), \
             patch("app.orchestrate_chat", side_effect=lambda payload: {"uid": payload["userId"]}):
            result = self.client.post("/chat", headers=headers, json={"message": "hi"})
        self.assertEqual(result.json()["uid"], "test-user")

    def test_verifier_network_failure_fails_closed(self):
        with patch("services.firebase_auth.verify_firebase_token", side_effect=TransportError("offline")):
            self.assertEqual(self.client.get("/skills", headers={"Authorization": f"Bearer {self.token()}"}).status_code, 503)

    def test_group_scope_rejected_before_ai_routes_without_dropping_unknown_fields(self):
        headers = {"Authorization": f"Bearer {self.token()}"}
        for path in ("/chat", "/analyze-document", "/rewrite-task-draft"):
            for scope in ({"workspaceId": "synthetic-group"}, {"contextBundle": {"workspaceId": "synthetic-group"}},
                          {"tasks": [{"scope": {"type": "group"}}]}):
                with self.subTest(path=path, scope=scope), patch("app.handle_chat") as chat_handler:
                    result = self.client.post(path, headers=headers, json={"message": "hi", **scope})
                    self.assertEqual(result.status_code, 501)
                    chat_handler.assert_not_called()
        self.assertEqual(self.client.get("/skills?workspaceId=synthetic-group", headers=headers).status_code, 501)
        self.assertEqual(self.client.get("/skills", headers={**headers, "X-TamCam-Workspace-Id": "synthetic-group"}).status_code, 501)
        self.assertEqual(self.client.post("/chat", json={"message": "hi", "workspaceId": "synthetic-group"}).status_code, 401)


if __name__ == "__main__":
    unittest.main()
