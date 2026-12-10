from django.contrib.auth.models import User
from rest_framework.test import APITestCase

from apps.catalog.models import Product, ProductImage, ProductVariant
from apps.payments.models import Payment

from .models import Order


class CommerceAPITests(APITestCase):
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
        self.product = Product.objects.create(
            name="Cotton Shirt",
            sku="AF-SHIRT-001",
            regular_price="3000",
            sale_price="2500",
            colors=["Navy"],
            sizes=["M"],
            stock_quantity=3,
            status=Product.Status.ACTIVE,
        )
        self.client.force_authenticate(self.customer)

    def test_cart_add_update_clear_and_stock_validation(self):
        add = self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": self.product.id,
                "size": "M",
                "color": "Navy",
                "quantity": 2,
            },
            format="json",
        )
        self.assertEqual(add.status_code, 200)
        item_id = add.data["items"][0]["id"]

        subtotal = add.data["subtotal"]
        self.assertEqual(str(subtotal), "5000.00")

        update = self.client.patch(
            f"/api/v1/cart/items/{item_id}/",
            {"quantity": 4},
            format="json",
        )
        self.assertEqual(update.status_code, 400)

        clear = self.client.post("/api/v1/cart/clear/")
        self.assertEqual(clear.status_code, 200)
        self.assertEqual(clear.data["items"], [])

    def test_untracked_catalog_stock_allows_checkout_without_inventing_quantity(self):
        untracked_product = Product.objects.create(
            name="Untracked Catalog Product",
            sku="AF-UNTRACKED-001",
            regular_price="1200",
            stock_quantity=0,
            stock_is_tracked=False,
            status=Product.Status.ACTIVE,
        )
        added = self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": untracked_product.id,
                "quantity": 4,
            },
            format="json",
        )
        self.assertEqual(added.status_code, 200, added.data)

        checkout = self.client.post(
            "/api/v1/orders/checkout/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "phone": "+92 300 1234567",
                "shipping_address": "Test Address",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
            },
            format="json",
        )
        self.assertEqual(checkout.status_code, 201, checkout.data)
        untracked_product.refresh_from_db()
        self.assertEqual(untracked_product.stock_quantity, 0)
        self.assertEqual(checkout.data["items"][0]["quantity"], 4)

        cancelled = self.client.post(
            f"/api/v1/orders/{checkout.data['order_number']}/",
        )
        self.assertEqual(cancelled.status_code, 200, cancelled.data)
        untracked_product.refresh_from_db()
        self.assertEqual(untracked_product.stock_quantity, 0)

    def test_cart_response_includes_product_image_metadata(self):
        ProductImage.objects.create(
            product=self.product,
            image="",
            alt_text="Cotton shirt front",
        )
        response = self.client.post(
            "/api/v1/cart/items/",
            {"product_id": self.product.id, "size": "M", "color": "Navy"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        item = response.data["items"][0]
        self.assertIsNone(item["product_image_url"])
        self.assertEqual(item["product_image_alt"], "Cotton shirt front")

    def test_variant_selection_stock_price_and_image_are_used_in_cart(self):
        image = ProductImage.objects.create(
            product=self.product,
            image="catalog/navy-shirt.webp",
            alt_text="Navy medium shirt",
        )
        variant = ProductVariant.objects.create(
            product=self.product,
            size="M",
            color="Navy",
            sku="AF-SHIRT-NAVY-M",
            stock_quantity=2,
            additional_price="500",
            image=image,
        )

        without_variant = self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": self.product.id,
                "size": "M",
                "color": "Navy",
            },
            format="json",
        )
        self.assertEqual(without_variant.status_code, 400)

        wrong_size = self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": self.product.id,
                "variant_id": variant.id,
                "size": "L",
                "color": "Navy",
            },
            format="json",
        )
        self.assertEqual(wrong_size.status_code, 400)

        out_of_stock = self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": self.product.id,
                "variant_id": variant.id,
                "size": "M",
                "color": "Navy",
                "quantity": 3,
            },
            format="json",
        )
        self.assertEqual(out_of_stock.status_code, 400)

        added = self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": self.product.id,
                "variant_id": variant.id,
                "size": "M",
                "color": "Navy",
                "quantity": 2,
            },
            format="json",
        )
        self.assertEqual(added.status_code, 200)
        item = added.data["items"][0]
        self.assertEqual(item["variant"], variant.id)
        self.assertEqual(item["product_image_alt"], "Navy medium shirt")
        self.assertEqual(str(item["effective_unit_price"]), "3000.00")

    def test_checkout_inventory_and_idempotency(self):
        self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": self.product.id,
                "size": "M",
                "color": "Navy",
                "quantity": 2,
            },
            format="json",
        )
        payload = {
            "full_name": "Test Customer",
            "email": "customer@example.com",
            "phone": "+92 300 1234567",
            "shipping_address": "Test Address",
            "city": "Lahore",
            "province": "Punjab",
            "postal_code": "54000",
            "payment_method": "Cash on Delivery",
            "shipping_cost": "0",
            "idempotency_key": "checkout-key-1",
        }
        checkout = self.client.post("/api/v1/orders/checkout/", payload, format="json")
        self.assertEqual(checkout.status_code, 201)
        order_number = checkout.data["order_number"]
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 1)

        repeat = self.client.post("/api/v1/orders/checkout/", payload, format="json")
        self.assertEqual(repeat.status_code, 200)
        self.assertEqual(repeat.data["order_number"], order_number)
        self.assertEqual(Order.objects.filter(user=self.customer).count(), 1)

    def test_checkout_keeps_variant_selection_and_decrements_variant_stock(self):
        variant = ProductVariant.objects.create(
            product=self.product,
            size="M",
            color="Navy",
            sku="AF-SHIRT-NAVY-M",
            stock_quantity=3,
            additional_price="500",
        )
        self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": self.product.id,
                "variant_id": variant.id,
                "size": "M",
                "color": "Navy",
                "quantity": 2,
            },
            format="json",
        )
        checkout = self.client.post(
            "/api/v1/orders/checkout/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "phone": "+92 300 1234567",
                "shipping_address": "Test Address",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
                "payment_method": "Cash on Delivery",
            },
            format="json",
        )

        self.assertEqual(checkout.status_code, 201)
        order_item = checkout.data["items"][0]
        self.assertEqual(order_item["variant"], variant.id)
        self.assertEqual(order_item["size"], "M")
        self.assertEqual(order_item["color"], "Navy")
        self.assertEqual(order_item["quantity"], 2)
        self.assertEqual(str(order_item["unit_price"]), "3000.00")
        variant.refresh_from_db()
        self.product.refresh_from_db()
        self.assertEqual(variant.stock_quantity, 1)
        self.assertEqual(self.product.stock_quantity, 3)

    def test_checkout_creates_pending_cod_payment_and_clears_cart(self):
        self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": self.product.id,
                "size": "M",
                "color": "Navy",
                "quantity": 1,
            },
            format="json",
        )
        checkout = self.client.post(
            "/api/v1/orders/checkout/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "phone": "+92 300 1234567",
                "shipping_address": "Test Address",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
                "payment_method": "Cash on Delivery",
            },
            format="json",
        )

        self.assertEqual(checkout.status_code, 201)
        order = Order.objects.get(order_number=checkout.data["order_number"])
        payment = Payment.objects.get(order=order)
        self.assertEqual(payment.method, Payment.Method.COD)
        self.assertEqual(payment.status, Payment.Status.PENDING)
        self.assertNotEqual(payment.status, Payment.Status.PAID)
        self.assertEqual(order.payment_method, "Cash on Delivery")
        self.assertFalse(payment.inventory_reserved)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 2)
        cart = self.client.get("/api/v1/cart/")
        self.assertEqual(cart.data["items"], [])

    def test_checkout_rejects_safepay_without_creating_an_order(self):
        self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": self.product.id,
                "size": "M",
                "color": "Navy",
                "quantity": 1,
            },
            format="json",
        )
        checkout = self.client.post(
            "/api/v1/orders/checkout/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "phone": "+92 300 1234567",
                "shipping_address": "Test Address",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
                "payment_method": "Safepay",
            },
            format="json",
        )
        self.assertEqual(checkout.status_code, 400)
        self.assertEqual(Order.objects.filter(user=self.customer).count(), 0)
        self.assertEqual(len(self.client.get("/api/v1/cart/").data["items"]), 1)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 3)

    def test_cancellation_releases_stock_for_historical_processing_payment(self):
        self.client.post(
            "/api/v1/cart/items/",
            {
                "product_id": self.product.id,
                "size": "M",
                "color": "Navy",
                "quantity": 1,
            },
            format="json",
        )
        checkout = self.client.post(
            "/api/v1/orders/checkout/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "phone": "+92 300 1234567",
                "shipping_address": "Test Address",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
                "payment_method": "Cash on Delivery",
            },
            format="json",
        )
        order_number = checkout.data["order_number"]
        payment = Payment.objects.get(order__order_number=order_number)
        payment.method = Payment.Method.SAFEPAY
        payment.status = Payment.Status.PROCESSING
        payment.provider_session_id = "track-active"
        payment.inventory_reserved = True
        payment.save(
            update_fields=[
                "method",
                "status",
                "provider_session_id",
                "inventory_reserved",
            ]
        )
        order = Order.objects.get(order_number=order_number)
        order.payment_method = "Safepay"
        order.save(update_fields=["payment_method"])

        cancelled = self.client.post(f"/api/v1/orders/{order_number}/")
        self.assertEqual(cancelled.status_code, 200)
        payment.refresh_from_db()
        self.product.refresh_from_db()
        self.assertEqual(payment.status, Payment.Status.CANCELLED)
        self.assertFalse(payment.inventory_reserved)
        self.assertEqual(self.product.stock_quantity, 3)

    def test_customer_can_cancel_pending_order_and_inventory_is_restored(self):
        self.client.post(
            "/api/v1/cart/items/",
            {"product_id": self.product.id, "size": "M", "color": "Navy", "quantity": 1},
            format="json",
        )
        checkout = self.client.post(
            "/api/v1/orders/checkout/",
            {
                "full_name": "Test Customer",
                "email": "customer@example.com",
                "phone": "+92 300 1234567",
                "shipping_address": "Test Address",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
            },
            format="json",
        )
        cancel = self.client.post(
            f"/api/v1/orders/{checkout.data['order_number']}/",
        )
        self.assertEqual(cancel.status_code, 200)
        self.assertEqual(cancel.data["status"], "Cancelled")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 3)

    def test_admin_restrictions_customer_access_and_status_update(self):
        customer_response = self.client.get("/api/v1/admin/customers/")
        self.assertEqual(customer_response.status_code, 403)
        customer_orders = self.client.get("/api/v1/admin/orders/")
        self.assertEqual(customer_orders.status_code, 403)

        self.client.force_authenticate(self.admin)
        customers = self.client.get("/api/v1/admin/customers/")
        self.assertEqual(customers.status_code, 200)

        order = Order.objects.create(
            user=self.customer,
            full_name="Test Customer",
            email="customer@example.com",
            phone="+92",
            shipping_address="Address",
            city="Lahore",
            province="Punjab",
            postal_code="54000",
        )
        status_response = self.client.patch(
            f"/api/v1/admin/orders/{order.id}/status/",
            {"status": "Processing"},
            format="json",
        )
        self.assertEqual(status_response.status_code, 200)
        self.assertEqual(status_response.data["status"], "Processing")
        orders = self.client.get("/api/v1/admin/orders/?page_size=100")
        self.assertEqual(orders.status_code, 200)
        self.assertEqual(orders.data["results"][0]["order_number"], order.order_number)

    def test_admin_customer_crud_persists(self):
        self.client.force_authenticate(self.admin)
        created = self.client.post(
            "/api/v1/admin/customers/",
            {
                "full_name": "Persistent Customer",
                "email": "persistent@example.com",
                "phone": "+92 300 9999999",
                "is_active": True,
            },
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        customer_id = created.data["id"]

        updated = self.client.patch(
            f"/api/v1/admin/customers/{customer_id}/",
            {
                "full_name": "Updated Customer",
                "phone": "+92 300 1111111",
                "is_active": False,
            },
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["full_name"], "Updated Customer")
        self.assertFalse(updated.data["is_active"])

        deleted = self.client.delete(f"/api/v1/admin/customers/{customer_id}/")
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(User.objects.filter(pk=customer_id).exists())

    def test_pending_order_can_be_approved_or_rejected(self):
        self.client.force_authenticate(self.admin)
        approved = Order.objects.create(
            user=self.customer,
            full_name="Approved Customer",
            email="approved@example.com",
            phone="+92",
            shipping_address="Address",
            city="Lahore",
            province="Punjab",
            postal_code="54000",
        )
        approved_response = self.client.patch(
            f"/api/v1/admin/orders/{approved.id}/status/",
            {"status": "Approved"},
            format="json",
        )
        self.assertEqual(approved_response.status_code, 200)
        approved.refresh_from_db()
        self.assertEqual(approved.status, "Approved")

        rejected = Order.objects.create(
            user=self.customer,
            full_name="Rejected Customer",
            email="rejected@example.com",
            phone="+92",
            shipping_address="Address",
            city="Lahore",
            province="Punjab",
            postal_code="54000",
        )
        rejected_response = self.client.patch(
            f"/api/v1/admin/orders/{rejected.id}/status/",
            {"status": "Rejected"},
            format="json",
        )
        self.assertEqual(rejected_response.status_code, 200)
        rejected.refresh_from_db()
        self.assertEqual(rejected.status, "Rejected")

    def test_invalid_order_status_transition_is_rejected(self):
        self.client.force_authenticate(self.admin)
        order = Order.objects.create(
            user=self.customer,
            full_name="Test Customer",
            email="customer@example.com",
            phone="+92",
            shipping_address="Address",
            city="Lahore",
            province="Punjab",
            postal_code="54000",
        )
        order.status = Order.Status.DELIVERED
        order.save(update_fields=["status"])
        response = self.client.patch(
            f"/api/v1/admin/orders/{order.id}/status/",
            {"status": "Rejected"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
