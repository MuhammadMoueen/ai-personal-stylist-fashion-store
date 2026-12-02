from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from apps.commerce.models import Order

from .models import Shipment, ShippingMethod


class ShippingAPITests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass!482",
        )
        self.other = User.objects.create_user(
            username="other@example.com",
            email="other@example.com",
            password="StrongPass!482",
        )
        self.admin = User.objects.create_superuser(
            username="admin@example.com",
            email="admin@example.com",
            password="StrongPass!482",
        )
        self.method = ShippingMethod.objects.create(
            name="Standard",
            fee="250",
            estimated_delivery="3-5 business days",
            is_active=True,
            minimum_order_amount="0",
            free_shipping_threshold="5000",
        )
        self.inactive = ShippingMethod.objects.create(
            name="Express",
            fee="500",
            is_active=False,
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
            shipping_method=self.method,
            total="1000",
        )
        self.shipment = Shipment.objects.create(
            order=self.order,
            shipping_method=self.method,
            status=Shipment.Status.PENDING,
        )

    def test_public_methods_hide_inactive_and_calculate_fee(self):
        public = self.client.get("/api/v1/shipping-methods/")
        self.assertEqual(public.status_code, 200)
        names = [item["name"] for item in public.data["results"]]
        self.assertIn("Standard", names)
        self.assertNotIn("Express", names)

        low = self.client.post(
            "/api/v1/shipping/calculate/",
            {"subtotal": "1000", "shipping_method_id": self.method.id},
            format="json",
        )
        self.assertEqual(low.status_code, 200)
        self.assertEqual(low.data["shipping_fee"], "250.00")

        high = self.client.post(
            "/api/v1/shipping/calculate/",
            {"subtotal": "6000", "shipping_method_id": self.method.id},
            format="json",
        )
        self.assertEqual(high.status_code, 200)
        self.assertEqual(high.data["shipping_fee"], "0")

        inactive = self.client.post(
            "/api/v1/shipping/calculate/",
            {"subtotal": "1000", "shipping_method_id": self.inactive.id},
            format="json",
        )
        self.assertEqual(inactive.status_code, 400)

    def test_customer_shipment_ownership(self):
        self.client.force_authenticate(self.customer)
        own = self.client.get(f"/api/v1/orders/{self.order.order_number}/shipment/")
        self.assertEqual(own.status_code, 200)

        self.client.force_authenticate(self.other)
        denied = self.client.get(f"/api/v1/orders/{self.order.order_number}/shipment/")
        self.assertEqual(denied.status_code, 404)

    def test_admin_can_update_shipment_tracking_and_reject_invalid_transition(self):
        self.client.force_authenticate(self.admin)
        response = self.client.patch(
            f"/api/v1/admin/shipments/{self.shipment.id}/",
            {
                "status": "Packed",
                "tracking_number": "TRACK-123",
                "courier_name": "Test Courier",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.shipment.refresh_from_db()
        self.assertEqual(self.shipment.status, "Packed")

        invalid = self.client.patch(
            f"/api/v1/admin/shipments/{self.shipment.id}/",
            {"status": "Delivered"},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)

    def test_shipment_delivered_updates_order_status(self):
        self.shipment.status = Shipment.Status.SHIPPED
        self.shipment.save(update_fields=["status"])
        self.client.force_authenticate(self.admin)
        response = self.client.patch(
            f"/api/v1/admin/shipments/{self.shipment.id}/",
            {
                "status": "In Transit",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        response = self.client.patch(
            f"/api/v1/admin/shipments/{self.shipment.id}/",
            {
                "status": "Delivered",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.order.refresh_from_db()
        self.assertEqual(self.order.status, Order.Status.DELIVERED)
