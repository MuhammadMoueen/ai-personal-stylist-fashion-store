from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.db.models import Q
from rest_framework import serializers

from .models import SavedAddress, UserProfile


class ProfileSerializer(serializers.ModelSerializer):
    first_name = serializers.CharField(source="user.first_name", required=False)
    last_name = serializers.CharField(source="user.last_name", required=False)
    email = serializers.EmailField(source="user.email", required=False)
    full_name = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = UserProfile
        fields = [
            "first_name",
            "last_name",
            "email",
            "full_name",
            "phone",
            "date_of_birth",
            "gender",
            "address",
            "city",
            "province",
            "postal_code",
            "body_type",
            "style_preference",
            "top_size",
            "bottom_size",
            "color_preferences",
            "avatar",
        ]
        extra_kwargs = {"avatar": {"required": False}}

    def validate_email(self, value):
        user = self.context["request"].user
        if User.objects.exclude(pk=user.pk).filter(
            Q(email__iexact=value) | Q(username__iexact=value)
        ).exists():
            raise serializers.ValidationError("This email address is already in use.")
        return value

    def update(self, instance, validated_data):
        user_data = validated_data.pop("user", {})
        user = instance.user
        for field, value in user_data.items():
            setattr(user, field, value)
        if "email" in user_data:
            user.username = user_data["email"].lower()
        if user_data:
            update_fields = set(user_data)
            if "email" in user_data:
                update_fields.add("username")
            user.save(update_fields=list(update_fields))
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save()
        return instance

    def validate_avatar(self, value):
        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError("Avatar image must be no larger than 5 MB.")
        if value.image.format not in {"JPEG", "PNG", "WEBP"}:
            raise serializers.ValidationError("Avatar must be a JPG, PNG, or WEBP image.")
        value.seek(0)
        return value

    def validate_color_preferences(self, value):
        if not isinstance(value, list) or len(value) > 12:
            raise serializers.ValidationError("Choose no more than 12 color preferences.")
        if any(
            not isinstance(color, str)
            or len(color) != 7
            or not color.startswith("#")
            or any(character not in "0123456789abcdefABCDEF" for character in color[1:])
            for color in value
        ):
            raise serializers.ValidationError("Color preferences must be hexadecimal colors.")
        return value


class SavedAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedAddress
        fields = [
            "id",
            "label",
            "full_address",
            "city",
            "province",
            "postal_code",
            "is_default",
        ]

    def create(self, validated_data):
        user = self.context["request"].user
        address = SavedAddress(**validated_data, user=user)
        with transaction.atomic():
            if address.is_default:
                SavedAddress.objects.filter(user=user, is_default=True).update(
                    is_default=False
                )
            address.save()
        return address

    def update(self, instance, validated_data):
        with transaction.atomic():
            if validated_data.get("is_default"):
                SavedAddress.objects.filter(
                    user=instance.user,
                    is_default=True,
                ).exclude(pk=instance.pk).update(is_default=False)
            return super().update(instance, validated_data)


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value):
        if User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value.lower()

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        full_name = validated_data["full_name"].strip()
        email = validated_data["email"]
        parts = full_name.split(maxsplit=1)
        user = User.objects.create_user(
            username=email,
            email=email,
            password=validated_data["password"],
            first_name=parts[0] if parts else "",
            last_name=parts[1] if len(parts) > 1 else "",
        )
        profile = user.profile
        profile.full_name = full_name
        profile.save(update_fields=["full_name"])
        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        email = attrs["email"].lower()
        matched_user = User.objects.filter(email__iexact=email).first()
        user = authenticate(
            username=matched_user.username if matched_user else email,
            password=attrs["password"],
        ) if matched_user else None
        if user is None:
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active:
            raise serializers.ValidationError("This account is inactive.")
        attrs["user"] = user
        return attrs


class ForgotPasswordRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ForgotPasswordVerifySerializer(serializers.Serializer):
    email = serializers.EmailField()
    otp = serializers.RegexField(regex=r"^\d{6}$")


class ForgotPasswordResendSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ForgotPasswordResetSerializer(serializers.Serializer):
    email = serializers.EmailField()
    reset_token = serializers.CharField(trim_whitespace=True)
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_new_password(self, value):
        validate_password(value)
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"confirm_password": "The password confirmation does not match."}
            )
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_old_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("The current password is incorrect.")
        return value

    def validate_new_password(self, value):
        validate_password(value, self.context["request"].user)
        return value

    def validate(self, attrs):
        if attrs["new_password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"confirm_password": "The password confirmation does not match."}
            )
        return attrs


class CurrentUserSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="profile.full_name", read_only=True)
    avatar = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "full_name",
            "avatar",
            "is_staff",
        ]

    def get_avatar(self, user):
        request = self.context.get("request")
        if not user.profile.avatar:
            return ""
        url = user.profile.avatar.url
        return request.build_absolute_uri(url) if request else url
