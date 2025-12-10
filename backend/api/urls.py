from django.urls import path
from api import views

urlpatterns = [
    path('registration', views.registration, name='registration'),
    path('authorization', views.authorization, name='authorization'),
    path('logout', views.logout, name='logout'),
    path('me', views.me, name='me'),
    path('channels/<str:nickname>', views.channel_view, name='channel-detail'),
    path('videos', views.video_list_view, name='video-list'),
    path('videos/<uuid:video_id>', views.video_detail_view, name='video-detail'),
    path('payment-webhook', views.payment_webhook, name='payment-webhook'),
]

