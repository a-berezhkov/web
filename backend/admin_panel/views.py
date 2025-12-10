from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from django.core.paginator import Paginator
from functools import wraps
from core.models import User, Video


def admin_required(view_func):
    """Decorator to require admin access"""
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.is_authenticated or not request.user.is_admin:
            return redirect('admin_panel:admin_login')
        return view_func(request, *args, **kwargs)
    return wrapper


def admin_login(request):
    """Admin login view"""
    if request.user.is_authenticated and request.user.is_admin:
        return redirect('admin_panel:video_list')
    
    error_message = None
    field_errors = {}
    
    if request.method == 'POST':
        email = request.POST.get('email', '').strip()
        password = request.POST.get('password', '')
        
        # Validation
        if not email:
            field_errors['email'] = 'Это поле обязательно для заполнения'
        if not password:
            field_errors['password'] = 'Это поле обязательно для заполнения'
        
        if not field_errors:
            try:
                user = User.objects.get(email=email)
                if user.check_password(password) and user.is_admin:
                    login(request, user, backend='core.backends.EmailAuthBackend')
                    return redirect('admin_panel:video_list')
                else:
                    error_message = 'Неверный email или пароль'
            except User.DoesNotExist:
                error_message = 'Неверный email или пароль'
        else:
            error_message = 'Пожалуйста, исправьте ошибки в форме'
    
    return render(request, 'admin_panel/login.html', {
        'error_message': error_message,
        'field_errors': field_errors
    })


@login_required
@admin_required
def video_list(request):
    """Video moderation list view"""
    videos = Video.objects.filter(status='moderation').order_by('-created_at')
    
    # Search
    search_query = request.GET.get('search', '')
    if search_query:
        videos = videos.filter(name__icontains=search_query)
    
    # Pagination
    paginator = Paginator(videos, 10)
    page_number = request.GET.get('page', 1)
    page_obj = paginator.get_page(page_number)
    
    return render(request, 'admin_panel/video_list.html', {
        'videos': page_obj,
        'search_query': search_query,
        'paginator': paginator
    })


@login_required
@admin_required
def change_video_status(request, video_id):
    """Change video status (approved/rejected)"""
    if request.method == 'POST':
        video = get_object_or_404(Video, id=video_id)
        new_status = request.POST.get('status')
        
        if new_status in ['approved', 'rejected']:
            video.status = new_status
            video.save()
    
    return redirect('admin_panel:video_list')
