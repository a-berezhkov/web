from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from django.db.models import Q, Sum
from django.conf import settings
import requests

from core.models import User, Video, Donation
from api.serializers import (
    UserRegistrationSerializer, UserSerializer, VideoListSerializer,
    VideoDetailSerializer, VideoCreateSerializer, VideoUpdateSerializer,
    DonationSerializer, DonationCreateSerializer
)
from api.pagination import CustomPagination, ChannelPagination


def validation_error_response(serializer):
    """Helper function to format validation errors"""
    return Response({
        'message': 'Validation error',
        'code': 422,
        'errors': {k: [str(v[0])] if isinstance(v, list) else [str(v)] for k, v in serializer.errors.items()}
    }, status=422)


@api_view(['POST'])
@permission_classes([AllowAny])
def registration(request):
    """User registration endpoint"""
    serializer = UserRegistrationSerializer(data=request.data)
    if serializer.is_valid():
        user = serializer.save()
        token, created = Token.objects.get_or_create(user=user)
        
        user_serializer = UserSerializer(user, context={'request': request})
        return Response({
            'data': {
                'user': user_serializer.data,
                'credentials': {
                    'token': token.key
                }
            }
        }, status=status.HTTP_201_CREATED)
    
    return validation_error_response(serializer)


@api_view(['POST'])
@permission_classes([AllowAny])
def authorization(request):
    """User authorization endpoint"""
    email = request.data.get('email')
    password = request.data.get('password')
    
    if not email or not password:
        errors = {}
        if not email:
            errors['email'] = ['This field is required.']
        if not password:
            errors['password'] = ['This field is required.']
        return Response({
            'message': 'Validation error',
            'code': 422,
            'errors': errors
        }, status=422)
    
    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return Response({
            'message': 'unauthorized',
            'code': 401
        }, status=status.HTTP_401_UNAUTHORIZED)
    
    if not user.check_password(password):
        return Response({
            'message': 'unauthorized',
            'code': 401
        }, status=status.HTTP_401_UNAUTHORIZED)
    
    token, created = Token.objects.get_or_create(user=user)
    return Response({
        'credentials': {
            'token': token.key
        }
    }, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def logout(request):
    """Logout endpoint - invalidate token"""
    try:
        token = Token.objects.get(user=request.user)
        token.delete()
    except Token.DoesNotExist:
        pass
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    """Get current user info"""
    user = request.user
    
    # Get all videos
    videos = Video.objects.filter(author=user)
    count_videos = videos.count()
    count_views = videos.aggregate(total=Sum('views'))['total'] or 0
    
    # Get successful donations
    donations = Donation.objects.filter(recipient=user, status='success')
    
    video_serializer = VideoListSerializer(videos, many=True, context={'request': request})
    donation_serializer = DonationSerializer(donations, many=True)
    
    videos_data = []
    for i, video in enumerate(videos):
        video_data = video_serializer.data[i].copy()
        video_data['status'] = video.status
        videos_data.append(video_data)
    
    return Response({
        'data': {
            'profile': {
                'nickname': user.nickname,
                'avatar': request.build_absolute_uri(user.avatar.url) if user.avatar else None,
                'count_videos': count_videos,
                'count_views': count_views,
                'balance': float(user.balance)
            },
            'videos': videos_data,
            'donations': donation_serializer.data
        }
    }, status=status.HTTP_200_OK)


@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def channel_view(request, nickname):
    """Channel detail (GET) or support author (POST)"""
    if request.method == 'GET':
        try:
            user = User.objects.get(nickname=nickname)
        except User.DoesNotExist:
            return Response({
                'message': 'Not Found',
                'code': 404
            }, status=status.HTTP_404_NOT_FOUND)
        
        videos = Video.objects.filter(author=user, status='approved')
        count_videos = videos.count()
        count_views = videos.aggregate(total=Sum('views'))['total'] or 0
        
        paginator = ChannelPagination()
        paginated_videos = paginator.paginate_queryset(videos, request)
        video_serializer = VideoListSerializer(paginated_videos, many=True, context={'request': request})
        
        return Response({
            'data': {
                'profile': {
                    'nickname': user.nickname,
                    'avatar': request.build_absolute_uri(user.avatar.url) if user.avatar else None,
                    'count_videos': count_videos,
                    'count_views': count_views
                },
                'videos': video_serializer.data,
                'per_page': paginator.page_size,
                'current_page': paginator.page.number,
                'last_page': paginator.page.paginator.num_pages
            }
        }, status=status.HTTP_200_OK)
    
    # POST - support author
    if not request.user.is_authenticated:
        return Response({
            'message': 'unauthorized',
            'code': 401
        }, status=status.HTTP_401_UNAUTHORIZED)
    
    try:
        recipient = User.objects.get(nickname=nickname)
    except User.DoesNotExist:
        return Response({
            'message': 'Not Found',
            'code': 404
        }, status=status.HTTP_404_NOT_FOUND)
    
    serializer = DonationCreateSerializer(data=request.data)
    if not serializer.is_valid():
        return validation_error_response(serializer)
    
    donation_sum = serializer.validated_data['sum']
    webhook_url = request.build_absolute_uri('/api-rtub/payment-webhook')
    
    try:
        payment_response = requests.post(
            settings.PAYMENT_SERVICE_URL,
            json={'sum': float(donation_sum), 'webhook_url': webhook_url},
            timeout=10
        )
        
        if payment_response.status_code == 200:
            payment_data = payment_response.json()
            Donation.objects.create(
                donater=request.user,
                recipient=recipient,
                sum=donation_sum,
                status='pending',
                payment_id=payment_data.get('payment_id')
            )
            return Response({'pay_url': payment_data.get('pay_url')}, status=status.HTTP_200_OK)
        else:
            return Response({'message': 'Payment service error', 'code': 500}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
    except requests.RequestException:
        return Response({'message': 'Payment service unavailable', 'code': 500}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@api_view(['GET', 'POST'])
@permission_classes([AllowAny])
def video_list_view(request):
    """List videos (GET) or create video (POST)"""
    if request.method == 'GET':
        videos = Video.objects.filter(status='approved')
        
        query = request.query_params.get('query')
        if query:
            videos = videos.filter(Q(name__icontains=query) | Q(author__nickname__icontains=query))
        
        min_views = request.query_params.get('min_views')
        if min_views:
            try:
                videos = videos.filter(views__gte=int(min_views))
            except ValueError:
                pass
        
        max_views = request.query_params.get('max_views')
        if max_views:
            try:
                videos = videos.filter(views__lte=int(max_views))
            except ValueError:
                pass
        
        sort = request.query_params.get('sort')
        if sort == 'asc':
            videos = videos.order_by('views')
        elif sort == 'desc':
            videos = videos.order_by('-views')
        else:
            videos = videos.order_by('-created_at')
        
        paginator = CustomPagination()
        paginated_videos = paginator.paginate_queryset(videos, request)
        serializer = VideoListSerializer(paginated_videos, many=True, context={'request': request})
        
        return Response({
            'data': {
                'videos': serializer.data,
                'per_page': paginator.page_size,
                'current_page': paginator.page.number,
                'last_page': paginator.page.paginator.num_pages
            }
        }, status=status.HTTP_200_OK)
    
    # POST - create video
    if not request.user.is_authenticated:
        return Response({
            'message': 'unauthorized',
            'code': 401
        }, status=status.HTTP_401_UNAUTHORIZED)
    
    serializer = VideoCreateSerializer(data=request.data, context={'request': request})
    if serializer.is_valid():
        video = serializer.save()
        response_serializer = VideoDetailSerializer(video, context={'request': request})
        return Response({'data': response_serializer.data}, status=status.HTTP_201_CREATED)
    
    return validation_error_response(serializer)


@api_view(['GET', 'PATCH', 'DELETE'])
@permission_classes([AllowAny])
def video_detail_view(request, video_id):
    """Get video (GET), update video (PATCH), or delete video (DELETE)"""
    try:
        video = Video.objects.get(id=video_id)
    except Video.DoesNotExist:
        return Response({
            'message': 'Not Found',
            'code': 404
        }, status=status.HTTP_404_NOT_FOUND)
    
    if request.method == 'GET':
        # Allow owner to view their own video even if not approved
        is_owner = request.user.is_authenticated and video.author == request.user
        
        if video.status != 'approved' and not is_owner:
            return Response({
                'message': 'Not Found',
                'code': 404
            }, status=status.HTTP_404_NOT_FOUND)
        
        # Only increment views for approved videos viewed by non-owners
        if video.status == 'approved' and not is_owner:
            video.views += 1
            video.save(update_fields=['views'])
        
        serializer = VideoDetailSerializer(video, context={'request': request})
        return Response({'data': {'video': serializer.data}}, status=status.HTTP_200_OK)
    
    # PATCH or DELETE require authentication
    if not request.user.is_authenticated:
        return Response({
            'message': 'unauthorized',
            'code': 401
        }, status=status.HTTP_401_UNAUTHORIZED)
    
    if video.author != request.user:
        return Response({
            'message': 'GET OUT!!!',
            'code': 403
        }, status=status.HTTP_403_FORBIDDEN)
    
    if request.method == 'PATCH':
        serializer = VideoUpdateSerializer(video, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            video = serializer.save()
            response_serializer = VideoDetailSerializer(video, context={'request': request})
            return Response({'data': response_serializer.data}, status=status.HTTP_201_CREATED)
        return validation_error_response(serializer)
    
    # DELETE
    if video.preview:
        video.preview.delete(save=False)
    if video.video:
        video.video.delete(save=False)
    video.delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


@api_view(['POST'])
@permission_classes([AllowAny])
def payment_webhook(request):
    """Payment webhook endpoint"""
    payment_id = request.data.get('payment_id')
    payment_status = request.data.get('status')
    
    if not payment_id or not payment_status:
        return Response(status=status.HTTP_204_NO_CONTENT)
    
    try:
        donation = Donation.objects.get(payment_id=payment_id)
        donation.status = payment_status
        
        if payment_status == 'success':
            # Calculate amount after 5% commission
            commission = donation.sum * 0.05
            amount_to_receive = donation.sum - commission
            
            # Update recipient balance
            donation.recipient.balance += amount_to_receive
            donation.recipient.save(update_fields=['balance'])
        
        donation.save()
    except Donation.DoesNotExist:
        pass
    
    return Response(status=status.HTTP_204_NO_CONTENT)


