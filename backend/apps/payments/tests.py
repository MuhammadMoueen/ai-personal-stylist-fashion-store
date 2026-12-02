from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from apps.commerce.models import Order

from .models import Payment, PaymentWebhookEvent


class PaymentIntegrationRemovalTests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass!482",
        )
        self.admin = User.objects.create_superuser(
            username="admin@example.com",
            email="admin@example.com",
            password="StrongPass!482",
        )
        self.order = Order.objects.create(
            user=self.customer,
            full_name="Test Customer",
            email="customer@example.com",
            phone="+923001234567",
            shipping_address="Test Address",
            city="Lahore",
            province="Punjab",
            postal_code="54000",
            country="Pakistan",
            payment_method="Safepay",
            subtotal="1000",
            shipping_cost="0",
            total="1000",
        )
        self.payment = Payment.objects.create(
            order=self.order,
            method=Payment.Method.SAFEPAY,
            amount="1000",
            currency="PKR",
            status=Payment.Status.PENDING,
            provider_session_id="historical-session",
            provider_checkout_url="https://example.test/legacy-checkout",
        )
        self.webhook_event = PaymentWebhookEvent.objects.create(
            event_id="historical-event",
            event_type="payment.pending",
            payment=self.payment,
            payload={"order_id": self.order.order_number},
        )

    def test_customer_payment_and_gateway_endpoints_are_removed(self):
        self.client.force_authenticate(self.customer)
        endpoints = [
            ("/api/v1/payments/methods/", "get"),
            (f"/api/v1/orders/{self.order.order_number}/payment/", "get"),
            (f"/api/v1/orders/{self.order.order_number}/payment/initiate/", "post"),
            (f"/api/v1/orders/{self.order.order_number}/payment/cancel/", "post"),
            ("/api/v1/payments/webhooks/safepay/", "post"),
            ("/api/v1/admin/payments/", "get"),
        ]

        for endpoint, method in endpoints:
            with self.subTest(endpoint=endpoint):
                response = getattr(self.client, method)(endpoint, data={}, format="json")
                self.assertEqual(response.status_code, 404)

    def test_django_admin_still_displays_preserved_payment_history(self):
        self.client.force_login(self.admin)
        payment_admin = self.client.get("/admin/payments/payment/")
        webhook_admin = self.client.get("/admin/payments/paymentwebhookevent/")

        self.assertEqual(payment_admin.status_code, 200)
        self.assertContains(payment_admin, "Safepay")
        self.assertEqual(webhook_admin.status_code, 200)
        self.assertContains(webhook_admin, "historical-event")
        self.payment.refresh_from_db()
        self.webhook_event.refresh_from_db()
        self.assertEqual(self.payment.status, Payment.Status.PENDING)
        self.assertEqual(self.payment.provider_session_id, "historical-session")
        self.assertEqual(self.webhook_event.event_id, "historical-event")
