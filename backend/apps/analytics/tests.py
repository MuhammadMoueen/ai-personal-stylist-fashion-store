from datetime import timedelta
from decimal import Decimal

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.catalog.models import Product
from apps.commerce.models import Order, OrderItem
from apps.payments.models import Payment
from apps.shipping.models import Shipment, ShippingMethod


class AnalyticsAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(
            username="admin@example.com",
            email="admin@example.com",
            password="StrongPass!482",
        )
        self.customer = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass!482",
        )
        self.repeat_customer = User.objects.create_user(
            username="repeat@example.com",
            email="repeat@example.com",
            password="StrongPass!482",
        )
        self.staff = User.objects.create_user(
            username="staff@example.com",
            email="staff@example.com",
            password="StrongPass!482",
            is_staff=True,
        )
        self.product = Product.objects.create(
            name="Test Jacket",
            sku="AF-AN-001",
            regular_price="500",
            stock_quantity=5,
            status=Product.Status.ACTIVE,
        )
        self.second_product = Product.objects.create(
            name="Test Shirt",
            sku="AF-AN-002",
            regular_price="300",
            stock_quantity=0,
            status=Product.Status.ACTIVE,
        )
        self.method = ShippingMethod.objects.create(
            name="Standard",
            fee="100",
            is_active=True,
        )

        self.paid_order = self.create_order(
            self.customer,
            "1000",
            Order.Status.DELIVERED,
            Payment.Status.PAID,
        )
        self.second_paid_order = self.create_order(
            self.repeat_customer,
            "500",
            Order.Status.PROCESSING,
            Payment.Status.PAID,
        )
        self.cancelled_order = self.create_order(
            self.repeat_customer,
            "2000",
            Order.Status.CANCELLED,
            Payment.Status.CANCELLED,
        )
        self.refunded_order = self.create_order(
            self.repeat_customer,
            "300",
            Order.Status.DELIVERED,
            Payment.Status.REFUNDED,
        )

        OrderItem.objects.create(
            order=self.paid_order,
            product=self.product,
            product_name=self.product.name,
            sku=self.product.sku,
            quantity=2,
            unit_price="500",
            line_total="1000",
        )
        OrderItem.objects.create(
            order=self.second_paid_order,
            product=self.product,
            product_name=self.product.name,
            sku=self.product.sku,
            quantity=1,
            unit_price="500",
            line_total="500",
        )
        OrderItem.objects.create(
            order=self.cancelled_order,
            product=self.second_product,
            product_name=self.second_product.name,
            sku=self.second_product.sku,
            quantity=1,
            unit_price="300",
            line_total="300",
        )
        Shipment.objects.create(
            order=self.paid_order,
            shipping_method=self.method,
            status=Shipment.Status.DELIVERED,
            dispatched_at=timezone.now() - timedelta(hours=50),
            delivered_at=timezone.now() - timedelta(hours=2),
        )
        Shipment.objects.create(
            order=self.second_paid_order,
            shipping_method=self.method,
            status=Shipment.Status.SHIPPED,
        )

        self.client.force_authenticate(self.admin)

    def create_order(self, user, total, order_status, payment_status):
        order = Order.objects.create(
            user=user,
            full_name="Analytics Customer",
            email=user.email,
            phone="+923001234567",
            shipping_address="Test Address",
            city="Lahore",
            province="Punjab",
            postal_code="54000",
            country="Pakistan",
            shipping_method=self.method,
            payment_method="COD",
            subtotal=total,
            shipping_cost="0",
            total=total,
            status=order_status,
        )
        Payment.objects.create(
            order=order,
            method=Payment.Method.COD,
            amount=total,
            currency="PKR",
            status=payment_status,
        )
        return order

    def test_dashboard_uses_real_database_metrics(self):
        response = self.client.get("/api/v1/admin/analytics/overview/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_orders"], 4)
        self.assertEqual(response.data["gross_sales"], "1500.00")
        self.assertEqual(response.data["refunded_amount"], "300.00")
        self.assertEqual(response.data["net_sales"], "1200.00")
        self.assertEqual(response.data["paid_orders"], 2)
        self.assertEqual(response.data["cancelled_orders"], 1)
        self.assertEqual(response.data["out_of_stock_products"], 1)

    def test_customer_cannot_access_admin_analytics(self):
        self.client.force_authenticate(self.customer)
        response = self.client.get("/api/v1/admin/analytics/overview/")
        self.assertEqual(response.status_code, 403)

    def test_sales_invalid_and_empty_ranges(self):
        invalid = self.client.get(
            "/api/v1/admin/analytics/sales/",
            {"range": "custom", "start_date": "2026-12-10", "end_date": "2026-12-01"},
        )
        self.assertEqual(invalid.status_code, 400)

        today = timezone.localdate()
        empty = self.client.get(
            "/api/v1/admin/analytics/sales/",
            {"range": "custom", "start_date": "2000-01-01", "end_date": "2000-01-03"},
        )
        self.assertEqual(empty.status_code, 200)
        self.assertEqual(empty.data["revenue"], "0.00")
        self.assertEqual(len(empty.data["series"]), 3)
        self.assertTrue(all(point["revenue"] == "0.00" for point in empty.data["series"]))

    def test_sales_series_and_previous_period(self):
        today = timezone.localdate()
        response = self.client.get(
            "/api/v1/admin/analytics/sales/",
            {"range": "custom", "start_date": today.isoformat(), "end_date": today.isoformat()},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["revenue"], "1500.00")
        self.assertEqual(response.data["order_count"], 4)
        self.assertEqual(len(response.data["series"]), 1)

    def test_product_ranking_and_inventory_metrics(self):
        response = self.client.get(
            "/api/v1/admin/analytics/products/",
            {"range": "30d"},
        )
        self.assertEqual(response.status_code, 200)
        first = response.data["products"][0]
        self.assertEqual(first["sku"], "AF-AN-001")
        self.assertEqual(first["quantity_sold"], 3)
        self.assertEqual(first["revenue"], "1500.00")
        self.assertEqual(len(response.data["out_of_stock_products"]), 1)

    def test_customer_metrics_exclude_staff_and_admin(self):
        response = self.client.get(
            "/api/v1/admin/analytics/customers/",
            {"range": "30d"},
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_customers"], 2)
        self.assertEqual(response.data["customers_who_placed_orders"], 2)
        self.assertEqual(response.data["repeat_customers"], 0)

    def test_order_payment_and_shipping_reports(self):
        orders = self.client.get("/api/v1/admin/analytics/orders/")
        self.assertEqual(orders.status_code, 200)
        self.assertEqual(orders.data["by_status"][Order.Status.CANCELLED], 1)
        self.assertEqual(orders.data["cancellation_rate_percent"], "25.00")

        payments = self.client.get("/api/v1/admin/analytics/payments/")
        self.assertEqual(payments.status_code, 200)
        self.assertEqual(payments.data["paid_count"], 2)
        self.assertEqual(payments.data["refunded_count"], 1)
        self.assertEqual(payments.data["payment_count"], 4)

        shipping = self.client.get("/api/v1/admin/analytics/shipping/")
        self.assertEqual(shipping.status_code, 200)
        self.assertEqual(shipping.data["delivered_orders"], 1)
        self.assertEqual(shipping.data["shipped_or_in_transit_orders"], 1)
        self.assertIsNotNone(shipping.data["average_delivery_hours"])
