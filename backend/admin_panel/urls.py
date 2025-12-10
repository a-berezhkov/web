from django.urls import path
from admin_panel import views

app_name = 'admin_panel'

urlpatterns = [
    path('', views.admin_login, name='admin_login'),
    path('login/', views.admin_login, name='admin_login'),
    path('videos/', views.video_list, name='video_list'),
    path('videos/<uuid:video_id>/status/', views.change_video_status, name='change_video_status'),
]

