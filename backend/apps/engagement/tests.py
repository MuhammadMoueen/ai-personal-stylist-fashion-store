from datetime import timedelta
from decimal import Decimal
from types import SimpleNamespace

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from apps.catalog.models import Product
from apps.payments.models import Payment

from .models import (
    Coupon,
    CouponUsage,
    Notification,
    NotificationPreference,
    NewsletterSubscription,
    ProductReview,
)
from .services import (
    calculate_coupon_discount,
    create_notification,
    create_staff_notification,
)


class EngagementAPITests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="customer@example.com",
            email="customer@example.com",
            password="StrongPass!482",
        )
        self.other_customer = User.objects.create_user(
            username="other@example.com",
            email="other@example.com",
            password="StrongPass!482",
        )
        self.admin = User.objects.create_superuser(
            username="admin@example.com",
            email="admin@example.com",
            password="StrongPass!482",
        )
        self.product = Product.objects.create(
            name="Cotton Shirt",
            sku="ENG-SHIRT-001",
            regular_price="100.00",
            stock_quantity=5,
            status=Product.Status.ACTIVE,
        )
        self.client.force_authenticate(self.customer)

    def create_coupon(self, **overrides):
        now = timezone.now()
        defaults = {
            "code": "SAVE10",
            "discount_type": Coupon.DiscountType.FIXED,
            "discount_value": Decimal("10.00"),
            "minimum_order_amount": Decimal("0.00"),
            "start_date": now - timedelta(days=1),
            "expiry_date": now + timedelta(days=1),
            "is_active": True,
            "usage_limit": 10,
            "per_customer_usage_limit": 1,
        }
        defaults.update(overrides)
        return Coupon.objects.create(**defaults)

    def add_product_to_cart(self, quantity=1):
        return self.client.post(
            "/api/v1/cart/items/",
            {"product_id": self.product.id, "quantity": quantity},
            format="json",
        )

    def test_customer_review_moderation_and_public_rating_summary(self):
        response = self.client.post(
            "/api/v1/reviews/",
            {
                "product": self.product.id,
                "rating": 5,
                "title": "Great",
                "text": "Good quality and fit.",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data["status"], ProductReview.Status.PENDING)
        self.assertFalse(response.data["verified_purchase"])
        self.assertNotIn("user", response.data)
        self.assertNotIn("customer_email", response.data)
        self.assertEqual(response.data["customer_name"], "Customer")
        review_id = response.data["id"]
        admin_notification = Notification.objects.get(
            recipient=self.admin,
            related_review_id=review_id,
        )
        self.assertEqual(admin_notification.title, "New Product Review")
        self.assertIn("5-star", admin_notification.message)
        self.assertEqual(
            admin_notification.action_url,
            f"/admin/reviews?review={review_id}",
        )
        duplicate = self.client.post(
            "/api/v1/reviews/",
            {
                "product": self.product.id,
                "rating": 4,
                "text": "A duplicate review.",
            },
            format="json",
        )
        self.assertEqual(duplicate.status_code, 400)

        self.assertEqual(self.client.get("/api/v1/reviews/").data["count"], 0)
        self.client.force_authenticate(self.admin)
        admin_reviews = self.client.get(
            "/api/v1/reviews/",
            {"search": "Great", "rating": 5},
        )
        self.assertEqual(admin_reviews.status_code, 200)
        self.assertEqual(admin_reviews.data["results"][0]["product_name"], "Cotton Shirt")
        self.assertEqual(
            admin_reviews.data["results"][0]["customer_email"],
            self.customer.email,
        )
        approved = self.client.post(f"/api/v1/reviews/{review_id}/approve/")
        self.assertEqual(approved.status_code, 200)

        public_reviews = self.client.get("/api/v1/reviews/")
        self.assertEqual(public_reviews.data["count"], 1)
        summary = self.client.get(
            f"/api/v1/products/{self.product.slug}/rating-summary/"
        )
        self.assertEqual(summary.data["average_rating"], 5.0)
        self.assertEqual(summary.data["approved_review_count"], 1)
        catalog_product = self.client.get(
            "/api/v1/products/",
            {"search": "Cotton Shirt"},
        ).data["results"][0]
        self.assertEqual(catalog_product["average_rating"], 5.0)
        self.assertEqual(catalog_product["review_count"], 1)

    def test_staff_deletion_preserves_review_notification_and_recalculates_rating(self):
        review = ProductReview.objects.create(
            product=self.product,
            user=self.customer,
            rating=4,
            text="A review to remove.",
            status=ProductReview.Status.APPROVED,
        )
        notification = Notification.objects.get(
            recipient=self.admin,
            related_review=review,
        )

        self.client.force_authenticate(self.admin)
        response = self.client.delete(f"/api/v1/reviews/{review.id}/")

        self.assertEqual(response.status_code, 204)
        self.assertFalse(ProductReview.objects.filter(pk=review.id).exists())
        notification.refresh_from_db()
        self.assertIsNone(notification.related_review)
        self.assertTrue(notification.is_read)
        self.assertEqual(notification.action_url, "/admin/reviews")
        summary = self.client.get(
            f"/api/v1/products/{self.product.slug}/rating-summary/"
        )
        self.assertEqual(summary.data["average_rating"], 0)
        self.assertEqual(summary.data["approved_review_count"], 0)

    def test_new_customer_registration_creates_staff_notification(self):
        User.objects.create_user(
            username="registered-customer@example.com",
            email="registered-customer@example.com",
        )

        self.assertTrue(
            Notification.objects.filter(
                recipient=self.admin,
                title="New Customer Registration",
            ).exists()
        )

    def test_low_stock_transition_creates_staff_notification(self):
        self.product.stock_quantity = 11
        self.product.save(update_fields=["stock_quantity"])
        self.product.stock_quantity = 10
        self.product.save(update_fields=["stock_quantity"])

        notification = Notification.objects.get(
            recipient=self.admin,
            title="Low Product Stock",
            related_product=self.product,
        )
        self.assertIn("10 item(s)", notification.message)

    def test_staff_notifications_are_not_visible_to_customers(self):
        create_staff_notification(
            Notification.Type.REVIEW,
            "New Product Review",
            "A review needs moderation.",
            related_product=self.product,
            action_url="/admin/reviews",
        )

        self.assertEqual(self.client.get("/api/v1/notifications/").data["count"], 0)
        self.client.force_authenticate(self.admin)
        notifications = self.client.get("/api/v1/notifications/")
        self.assertEqual(notifications.data["count"], 1)
        self.assertEqual(notifications.data["results"][0]["action_url"], "/admin/reviews")

    def test_customer_cannot_edit_another_customers_review(self):
        review = ProductReview.objects.create(
            product=self.product,
            user=self.other_customer,
            rating=4,
            text="A review.",
        )
        response = self.client.patch(
            f"/api/v1/reviews/{review.id}/",
            {"text": "Changed."},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_invalid_review_image_content_is_rejected(self):
        review = ProductReview.objects.create(
            product=self.product,
            user=self.customer,
            rating=4,
            text="A review.",
        )
        response = self.client.post(
            f"/api/v1/reviews/{review.id}/images/",
            {
                "image": SimpleUploadedFile(
                    "fake.jpg",
                    b"not an image",
                    content_type="image/jpeg",
                )
            },
            format="multipart",
        )
        self.assertEqual(response.status_code, 400)

    def test_coupon_validate_checkout_and_cancellation_account_for_usage(self):
        coupon = self.create_coupon()
        self.assertEqual(self.add_product_to_cart().status_code, 200)

        validation = self.client.post(
            "/api/v1/coupons/validate/",
            {"code": " save10 ", "subtotal": "0.01"},
            format="json",
        )
        self.assertEqual(validation.status_code, 200)
        self.assertEqual(validation.data["discount_amount"], "10.00")
        self.assertEqual(validation.data["total"], "90.00")

        checkout = self.client.post(
            "/api/v1/orders/checkout/",
            {
                "full_name": "Test Customer",
                "email": self.customer.email,
                "phone": "+92 300 1234567",
                "shipping_address": "Test Address",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
                "coupon_code": coupon.code,
            },
            format="json",
        )
        self.assertEqual(checkout.status_code, 201)
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.admin,
                title="New Order Received",
                related_order_id=checkout.data["id"],
            ).exists()
        )
        self.assertEqual(checkout.data["coupon_code"], coupon.code)
        self.assertEqual(checkout.data["discount_amount"], "10.00")
        coupon.refresh_from_db()
        self.assertEqual(coupon.total_usage_count, 1)
        self.assertEqual(CouponUsage.objects.count(), 1)

        cancelled = self.client.post(
            f"/api/v1/orders/{checkout.data['order_number']}/"
        )
        self.assertEqual(cancelled.status_code, 200)
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.admin,
                title="Order Status Changed",
                related_order_id=checkout.data["id"],
            ).exists()
        )
        coupon.refresh_from_db()
        self.assertEqual(coupon.total_usage_count, 0)
        self.assertFalse(CouponUsage.objects.exists())

    def test_non_admin_cannot_manage_coupons(self):
        response = self.client.get("/api/v1/admin/coupons/")
        self.assertEqual(response.status_code, 403)

    def test_notification_read_is_owner_scoped(self):
        own_notification = create_notification(
            self.customer,
            Notification.Type.ORDER,
            "Order update",
            "Your order is processing.",
            dedupe_key="order-status-customer",
        )
        other_notification = create_notification(
            self.other_customer,
            Notification.Type.ORDER,
            "Order update",
            "Another customer's order is processing.",
            dedupe_key="order-status-other",
        )

        forbidden_read = self.client.post(
            f"/api/v1/notifications/{other_notification.id}/read/"
        )
        self.assertEqual(forbidden_read.status_code, 404)

        read = self.client.post(
            f"/api/v1/notifications/{own_notification.id}/read/"
        )
        self.assertEqual(read.status_code, 200)
        self.assertTrue(read.data["is_read"])
        self.assertIsNotNone(read.data["read_at"])
        deleted = self.client.delete(
            f"/api/v1/notifications/{own_notification.id}/"
        )
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(Notification.objects.filter(pk=own_notification.id).exists())

    def test_failed_payment_releases_coupon_usage(self):
        coupon = self.create_coupon()
        self.add_product_to_cart()
        checkout = self.client.post(
            "/api/v1/orders/checkout/",
            {
                "full_name": "Test Customer",
                "email": self.customer.email,
                "phone": "+92 300 1234567",
                "shipping_address": "Test Address",
                "city": "Lahore",
                "province": "Punjab",
                "postal_code": "54000",
                "coupon_code": coupon.code,
                "payment_method": "Cash on Delivery",
            },
            format="json",
        )
        self.assertEqual(checkout.status_code, 201)
        payment = Payment.objects.get(order__order_number=checkout.data["order_number"])
        payment.status = Payment.Status.FAILED
        payment.save(update_fields=["status", "updated_at"])
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.admin,
                title="Payment Processing Failed",
                related_order_id=checkout.data["id"],
            ).exists()
        )

        coupon.refresh_from_db()
        self.assertEqual(coupon.total_usage_count, 0)
        self.assertFalse(CouponUsage.objects.filter(coupon=coupon).exists())


class EngagementServiceTests(TestCase):
    def setUp(self):
        now = timezone.now()
        self.coupon = Coupon.objects.create(
            code="ELIGIBLE",
            discount_type=Coupon.DiscountType.FIXED,
            discount_value=Decimal("50.00"),
            start_date=now - timedelta(days=1),
            expiry_date=now + timedelta(days=1),
        )
        self.eligible_product = Product.objects.create(
            name="Eligible product",
            sku="ENG-ELIGIBLE-001",
            regular_price="20.00",
            status=Product.Status.ACTIVE,
        )
        self.other_product = Product.objects.create(
            name="Other product",
            sku="ENG-OTHER-001",
            regular_price="80.00",
            status=Product.Status.ACTIVE,
        )
        self.eligible_product.refresh_from_db()
        self.other_product.refresh_from_db()
        self.coupon.applicable_products.add(self.eligible_product)

    def test_fixed_coupon_discount_cannot_exceed_eligible_product_subtotal(self):
        items = [
            SimpleNamespace(product=self.eligible_product, variant=None, quantity=1),
            SimpleNamespace(product=self.other_product, variant=None, quantity=1),
        ]
        discount, error = calculate_coupon_discount(
            self.coupon,
            Decimal("100.00"),
            items,
        )
        self.assertIsNone(error)
        self.assertEqual(discount, Decimal("20.00"))

    def test_notifications_are_private_deduplicated_and_preference_aware(self):
        recipient = User.objects.create_user(username="notify@example.com")
        other_user = User.objects.create_user(username="other-notify@example.com")
        first = create_notification(
            recipient,
            Notification.Type.ORDER,
            "Order update",
            "Order status changed.",
            dedupe_key="order-status-1",
        )
        duplicate = create_notification(
            recipient,
            Notification.Type.ORDER,
            "Different title",
            "Different message.",
            dedupe_key="order-status-1",
        )
        self.assertEqual(first.id, duplicate.id)
        self.assertEqual(Notification.objects.filter(recipient=recipient).count(), 1)

        NotificationPreference.objects.create(user=recipient, order_updates=False)
        suppressed = create_notification(
            recipient,
            Notification.Type.ORDER,
            "Another update",
            "This should be suppressed.",
            dedupe_key="order-status-2",
        )
        self.assertIsNone(suppressed)

        client = APIClient()
        client.force_authenticate(recipient)
        self.assertEqual(
            client.get("/api/v1/notifications/").data["count"],
            1,
        )
        client.force_authenticate(other_user)
        self.assertEqual(
            client.get("/api/v1/notifications/").data["count"],
            0,
        )


class NewsletterAPITests(APITestCase):
    def setUp(self):
        self.customer = User.objects.create_user(
            username="newsletter-customer@example.com",
            email="newsletter-customer@example.com",
            password="StrongPass!482",
        )
        self.admin = User.objects.create_superuser(
            username="newsletter-admin@example.com",
            email="newsletter-admin@example.com",
            password="StrongPass!482",
        )

    def test_public_signup_normalizes_duplicates_and_reactivation(self):
        response = self.client.post(
            "/api/v1/newsletter/subscribe/",
            {"email": "  STYLE@example.com  "},
            format="json",
        )
        self.assertEqual(response.status_code, 201, response.data)
        self.assertNotIn("email", response.data)
        self.assertTrue(
            Notification.objects.filter(
                recipient=self.admin,
                title="New Newsletter Subscriber",
            ).exists()
        )
        subscription = NewsletterSubscription.objects.get()
        self.assertEqual(subscription.email, "style@example.com")

        duplicate = self.client.post(
            "/api/v1/newsletter/subscribe/",
            {"email": "Style@Example.com"},
            format="json",
        )
        self.assertEqual(duplicate.status_code, 200, duplicate.data)
        self.assertEqual(NewsletterSubscription.objects.count(), 1)

        self.client.force_authenticate(self.admin)
        subscribers = self.client.get("/api/v1/admin/newsletter/subscribers/")
        self.assertEqual(subscribers.status_code, 200)
        self.assertEqual(subscribers.data["count"], 1)
        self.assertEqual(subscribers.data["results"][0]["email"], "style@example.com")

        removed = self.client.delete(
            f"/api/v1/admin/newsletter/subscribers/{subscription.id}/"
        )
        self.assertEqual(removed.status_code, 204)
        subscription.refresh_from_db()
        self.assertFalse(subscription.is_active)

        self.client.force_authenticate(None)
        reactivated = self.client.post(
            "/api/v1/newsletter/subscribe/",
            {"email": "STYLE@example.com"},
            format="json",
        )
        self.assertEqual(reactivated.status_code, 200, reactivated.data)
        subscription.refresh_from_db()
        self.assertTrue(subscription.is_active)
        self.assertEqual(NewsletterSubscription.objects.count(), 1)

    def test_invalid_emails_are_rejected_and_subscribers_are_private(self):
        invalid = self.client.post(
            "/api/v1/newsletter/subscribe/",
            {"email": "not-an-email"},
            format="json",
        )
        self.assertEqual(invalid.status_code, 400)
        self.assertEqual(NewsletterSubscription.objects.count(), 0)

        denied_anon = self.client.get("/api/v1/admin/newsletter/subscribers/")
        self.assertNotEqual(denied_anon.status_code, 200)
        self.client.force_authenticate(self.customer)
        denied_customer = self.client.get("/api/v1/admin/newsletter/subscribers/")
        self.assertEqual(denied_customer.status_code, 403)

