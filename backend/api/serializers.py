from rest_framework import serializers
from core.models import User, Video, Donation
from core.utils import get_unique_nickname, add_nickname_overlay
from datetime import date
from dateutil.relativedelta import relativedelta
import re


def get_file_url(obj, field_name, request):
    """Helper function to get file URL"""
    field = getattr(obj, field_name, None)
    if not field:
        return None
    if request:
        return request.build_absolute_uri(field.url)
    return field.url


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True)
    avatar = serializers.ImageField(required=False, allow_null=True)
    birthdate = serializers.DateField(
        input_formats=['%d-%m-%Y', '%Y-%m-%d'],  # Поддержка DD-MM-YYYY и ISO формата
        required=True
    )
    
    class Meta:
        model = User
        fields = ('nickname', 'email', 'password', 'avatar', 'birthdate')
    
    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("Email already exists")
        return value
    
    def validate_nickname(self, value):
        if value and len(value) < 3:
            raise serializers.ValidationError("Nickname must be at least 3 characters")
        if value and User.objects.filter(nickname=value).exists():
            raise serializers.ValidationError("Nickname already exists")
        return value
    
    def validate_password(self, value):
        if len(value) < 3:
            raise serializers.ValidationError("Password must be at least 3 characters")
        if not re.search(r'[0-9]', value):
            raise serializers.ValidationError("Password must contain at least 1 digit")
        if not re.search(r'[a-z]', value):
            raise serializers.ValidationError("Password must contain at least 1 lowercase letter")
        if not re.search(r'[A-Z]', value):
            raise serializers.ValidationError("Password must contain at least 1 uppercase letter")
        return value
    
    def validate_birthdate(self, value):
        today = date.today()
        age = relativedelta(today, value).years
        if age < 18:
            raise serializers.ValidationError("User must be at least 18 years old")
        return value
    
    def validate_avatar(self, value):
        if value:
            if value.size > 2.5 * 1024 * 1024:  # 2.5 MB
                raise serializers.ValidationError("Avatar size must be less than 2.5 MB")
            if not value.name.lower().endswith('.png'):
                raise serializers.ValidationError("Avatar must be a PNG file")
        return value
    
    def create(self, validated_data):
        # Generate nickname if not provided
        if not validated_data.get('nickname'):
            existing_nicknames = set(User.objects.values_list('nickname', flat=True).exclude(nickname__isnull=True))
            validated_data['nickname'] = get_unique_nickname(existing_nicknames)
        
        password = validated_data.pop('password')
        user = User.objects.create(**validated_data)
        user.set_password(password)
        user.save()
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('nickname', 'email', 'avatar')
    
    def to_representation(self, instance):
        data = super().to_representation(instance)
        if data.get('avatar'):
            request = self.context.get('request')
            data['avatar'] = get_file_url(instance, 'avatar', request)
        return data


class VideoListSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source='author.nickname', read_only=True)
    
    class Meta:
        model = Video
        fields = ('id', 'name', 'preview', 'author', 'views', 'created_at', 'updated_at')
    
    def to_representation(self, instance):
        data = super().to_representation(instance)
        data['preview'] = get_file_url(instance, 'preview', self.context.get('request'))
        # Convert datetime to date format
        if data.get('created_at'):
            data['created_at'] = instance.created_at.date().strftime('%Y-%m-%d')
        if data.get('updated_at'):
            data['updated_at'] = instance.updated_at.date().strftime('%Y-%m-%d')
        return data


class VideoDetailSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source='author.nickname', read_only=True)
    
    class Meta:
        model = Video
        fields = ('id', 'name', 'description', 'preview', 'video', 'views', 'author', 'created_at', 'updated_at')
    
    def to_representation(self, instance):
        data = super().to_representation(instance)
        request = self.context.get('request')
        data['preview'] = get_file_url(instance, 'preview', request)
        data['video'] = get_file_url(instance, 'video', request)
        # Convert datetime to date format
        if data.get('created_at'):
            data['created_at'] = instance.created_at.date().strftime('%Y-%m-%d')
        if data.get('updated_at'):
            data['updated_at'] = instance.updated_at.date().strftime('%Y-%m-%d')
        return data


class VideoCreateSerializer(serializers.ModelSerializer):
    preview = serializers.ImageField(required=False, allow_null=True)
    video = serializers.FileField(required=True)
    
    class Meta:
        model = Video
        fields = ('name', 'description', 'preview', 'video')
    
    def validate_name(self, value):
        if len(value) < 3 or len(value) > 255:
            raise serializers.ValidationError("Name must be between 3 and 255 characters")
        return value
    
    def validate_description(self, value):
        if value and len(value) < 10:
            raise serializers.ValidationError("Description must be at least 10 characters if provided")
        return value
    
    def validate_preview(self, value):
        if not value:
            return value
        if value.size > 2.5 * 1024 * 1024:
            raise serializers.ValidationError("Preview size must be less than 2.5 MB")
        if not value.name.lower().endswith(('.png', '.jpg', '.jpeg')):
            raise serializers.ValidationError("Preview must be PNG or JPG")
        return value
    
    def validate_video(self, value):
        if value.size > 4 * 1024 * 1024:
            raise serializers.ValidationError("Video size must be less than 4 MB")
        if not value.name.lower().endswith('.mp4'):
            raise serializers.ValidationError("Video must be MP4 format")
        return value
    
    def create(self, validated_data):
        user = self.context['request'].user
        preview = validated_data.get('preview')
        
        # Add nickname overlay to preview if provided
        if preview and user.nickname:
            preview = add_nickname_overlay(preview, user.nickname)
            validated_data['preview'] = preview
        
        video = Video.objects.create(
            author=user,
            status='moderation',
            **validated_data
        )
        return video


class VideoUpdateSerializer(serializers.ModelSerializer):
    preview = serializers.ImageField(required=False, allow_null=True)
    video = serializers.FileField(required=False, allow_null=True)
    
    class Meta:
        model = Video
        fields = ('name', 'description', 'preview', 'video')
    
    def validate_name(self, value):
        if value and (len(value) < 3 or len(value) > 255):
            raise serializers.ValidationError("Name must be between 3 and 255 characters")
        return value
    
    def validate_description(self, value):
        if value and len(value) < 10:
            raise serializers.ValidationError("Description must be at least 10 characters if provided")
        return value
    
    def validate_preview(self, value):
        if not value:
            return value
        if value.size > 2.5 * 1024 * 1024:
            raise serializers.ValidationError("Preview size must be less than 2.5 MB")
        if not value.name.lower().endswith(('.png', '.jpg', '.jpeg')):
            raise serializers.ValidationError("Preview must be PNG or JPG")
        return value
    
    def validate_video(self, value):
        if not value:
            return value
        if value.size > 4 * 1024 * 1024:
            raise serializers.ValidationError("Video size must be less than 4 MB")
        if not value.name.lower().endswith('.mp4'):
            raise serializers.ValidationError("Video must be MP4 format")
        return value
    
    def update(self, instance, validated_data):
        user = self.context['request'].user
        
        # Delete old files if new ones are provided
        if 'preview' in validated_data and instance.preview:
            instance.preview.delete(save=False)
        if 'video' in validated_data and instance.video:
            instance.video.delete(save=False)
        
        # Add nickname overlay to preview if provided
        preview = validated_data.get('preview')
        if preview and user.nickname:
            preview = add_nickname_overlay(preview, user.nickname)
            validated_data['preview'] = preview
        
        # Change status to moderation on update
        validated_data['status'] = 'moderation'
        
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class DonationSerializer(serializers.ModelSerializer):
    donater = serializers.CharField(source='donater.nickname', read_only=True)
    
    class Meta:
        model = Donation
        fields = ('sum', 'donater')


class DonationCreateSerializer(serializers.Serializer):
    sum = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=10)

